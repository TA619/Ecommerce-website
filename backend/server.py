"""FastAPI application for the Supply Chain E-Commerce Platform."""

from collections import defaultdict
from contextlib import asynccontextmanager
from datetime import datetime, timezone
import json
import logging
import re
from typing import Any, Dict, List, Optional

from fastapi import APIRouter, Depends, FastAPI, HTTPException, Request, status
from starlette.middleware.cors import CORSMiddleware
import stripe

from auth import get_current_user, hash_password, require_role, verify_password
from config import settings
from db import close_db, get_db, ping_db
from models import (
    AuthTokenResponse,
    CreateCheckoutRequest,
    MockCheckoutRequest,
    Order,
    PaymentTransaction,
    RetailerInventory,
    RetailerInventoryUpdate,
    RetailerPurchaseRequest,
    UpdateOrderStatus,
    UserLogin,
    UserPublic,
    UserRegister,
    WholesalerProduct,
    WholesalerProductCreate,
)
from pqc_crypto import (
    create_pqc_jwt,
    decrypt_envelope,
    encrypt_envelope,
    get_pqc_metadata,
    sign_receipt,
    verify_receipt,
)
from seed import seed_demo_data

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s - %(name)s - %(levelname)s - %(message)s",
)
logger = logging.getLogger(__name__)


@asynccontextmanager
async def lifespan(app: FastAPI):
    db = get_db()
    if settings.is_memory_db and settings.seed_on_memory_start:
        seed_result = await seed_demo_data(db)
        logger.info("Memory DB startup seed: %s", seed_result)
    yield
    close_db()


app = FastAPI(
    title="Supply Chain E-Commerce API",
    version="2.0.0",
    lifespan=lifespan,
)
api_router = APIRouter(prefix="/api")


def _parse_dt(doc: Dict[str, Any]) -> Dict[str, Any]:
    if isinstance(doc.get("created_at"), str):
        doc["created_at"] = datetime.fromisoformat(doc["created_at"])
    return doc


def _build_order_security_fields(order_payload: Dict[str, Any]) -> tuple[str, Dict[str, Any]]:
    receipt_core = {
        "order_id": order_payload["id"],
        "buyer_id": order_payload["buyer_id"],
        "seller_id": order_payload["seller_id"],
        "total_amount": order_payload["total_amount"],
        "items": order_payload["items"],
    }
    signature = sign_receipt(receipt_core)
    envelope = encrypt_envelope(
        {
            "order_id": order_payload["id"],
            "buyer_name": order_payload["buyer_name"],
            "seller_name": order_payload["seller_name"],
            "total_amount": order_payload["total_amount"],
            "payment_method": order_payload["payment_method"],
            "items": order_payload["items"],
        }
    )
    return signature, envelope


async def _validate_and_price_cart(db: Any, cart_items: List[Any]) -> tuple[List[Dict[str, Any]], float]:
    """Validate stock and resolve authoritative prices from retailer_inventory."""
    resolved_items: List[Dict[str, Any]] = []
    total_amount = 0.0

    for raw_item in cart_items:
        inv = await db.retailer_inventory.find_one({"id": raw_item.product_id}, {"_id": 0})
        if not inv:
            raise HTTPException(status_code=404, detail=f"Product {raw_item.product_id} not found")
        if inv["stock"] < raw_item.quantity:
            raise HTTPException(
                status_code=400,
                detail=f"Insufficient stock for {inv['product_name']}. Available: {inv['stock']}",
            )
        line_price = float(inv["customer_price"])
        total_amount += line_price * raw_item.quantity
        resolved_items.append(
            {
                "product_id": inv["id"],
                "product_name": inv["product_name"],
                "quantity": raw_item.quantity,
                "price": line_price,
                "retailer_id": inv["retailer_id"],
                "retailer_name": inv["retailer_name"],
            }
        )

    return resolved_items, round(total_amount, 2)


async def _fulfill_customer_orders(
    db: Any,
    customer: Dict[str, Any],
    resolved_items: List[Dict[str, Any]],
    payment_method: str,
    shipping_note: Optional[str] = None,
) -> List[Dict[str, Any]]:
    """Atomically decrement inventory and split multi-retailer carts into per-retailer orders."""
    decremented: List[tuple[str, int]] = []
    try:
        for item in resolved_items:
            res = await db.retailer_inventory.update_one(
                {"id": item["product_id"], "stock": {"$gte": item["quantity"]}},
                {"$inc": {"stock": -item["quantity"]}},
            )
            if res.matched_count == 0:
                raise HTTPException(
                    status_code=400,
                    detail=f"Insufficient stock for {item['product_name']}",
                )
            decremented.append((item["product_id"], item["quantity"]))
    except Exception:
        for prod_id, qty in decremented:
            await db.retailer_inventory.update_one({"id": prod_id}, {"$inc": {"stock": qty}})
        raise

    grouped: Dict[str, List[Dict[str, Any]]] = defaultdict(list)
    for item in resolved_items:
        grouped[item["retailer_id"]].append(item)

    created_orders: List[Dict[str, Any]] = []
    for retailer_id, items in grouped.items():
        retailer = await db.users.find_one({"id": retailer_id}, {"_id": 0})
        seller_name = retailer["name"] if retailer else items[0].get("retailer_name", "Unknown")
        order_total = round(sum(i["price"] * i["quantity"] for i in items), 2)

        order_obj = Order(
            order_type="customer_purchase",
            buyer_id=customer["id"],
            buyer_name=customer["name"],
            seller_id=retailer_id,
            seller_name=seller_name,
            items=items,
            total_amount=order_total,
            status="confirmed",
            payment_method=payment_method,
        )
        order_doc = order_obj.model_dump()
        order_doc["created_at"] = order_doc["created_at"].isoformat()
        sig, env = _build_order_security_fields(
            {**order_doc, "shipping_note": shipping_note or ""}
        )
        order_doc["pqc_receipt_signature"] = sig
        order_doc["pqc_encrypted_envelope"] = env

        await db.orders.insert_one(dict(order_doc))
        created_orders.append(_parse_dt(dict(order_doc)))

    return created_orders


async def _fulfill_stripe_session(db: Any, session_id: str) -> Dict[str, Any]:
    """Idempotently mark a Stripe PaymentTransaction paid and create its orders once."""
    claim = await db.payment_transactions.update_one(
        {"session_id": session_id, "fulfilled": False},
        {"$set": {"fulfilled": True, "payment_status": "paid"}},
    )
    payment_tx = await db.payment_transactions.find_one({"session_id": session_id}, {"_id": 0})
    if not payment_tx:
        raise HTTPException(status_code=404, detail="Payment transaction not found")

    if claim.modified_count == 1:
        customer = await db.users.find_one({"id": payment_tx["customer_id"]}, {"_id": 0})
        if not customer:
            customer = {"id": payment_tx["customer_id"], "name": payment_tx["customer_name"]}
        orders = await _fulfill_customer_orders(
            db,
            customer,
            payment_tx["order_items"],
            payment_method="stripe",
        )
        order_ids = [o["id"] for o in orders]
        await db.payment_transactions.update_one(
            {"session_id": session_id},
            {"$set": {"order_ids": order_ids}},
        )
        payment_tx["order_ids"] = order_ids

    return payment_tx


# ============ Health & Post-Quantum Security Routes ============


@api_router.get("/health")
async def health_check():
    db_mode = await ping_db()
    return {
        "status": "ok",
        "database": db_mode,
        "pqc_enabled": True,
        "payment_mode": settings.payment_mode,
    }


@api_router.get("/security/pqc-info")
async def pqc_info():
    return get_pqc_metadata()


@api_router.post("/security/pqc-verify-order/{order_id}")
async def verify_order_pqc(order_id: str, current_user: Dict[str, Any] = Depends(get_current_user)):
    db = get_db()
    order = await db.orders.find_one({"id": order_id}, {"_id": 0})
    if not order:
        raise HTTPException(status_code=404, detail="Order not found")

    if current_user["id"] not in {order["buyer_id"], order["seller_id"]}:
        raise HTTPException(status_code=403, detail="Not authorized to inspect this order")

    receipt_core = {
        "order_id": order["id"],
        "buyer_id": order["buyer_id"],
        "seller_id": order["seller_id"],
        "total_amount": order["total_amount"],
        "items": order["items"],
    }
    signature_valid = bool(
        order.get("pqc_receipt_signature")
        and verify_receipt(receipt_core, order["pqc_receipt_signature"])
    )
    decrypted_envelope = (
        decrypt_envelope(order["pqc_encrypted_envelope"])
        if order.get("pqc_encrypted_envelope")
        else None
    )

    return {
        "order_id": order["id"],
        "signature_valid": signature_valid,
        "signature_alg": "ML-DSA-65 (NIST FIPS 204)",
        "kem_alg": "ML-KEM-768 + AES-256-GCM (NIST FIPS 203)",
        "decrypted_envelope": decrypted_envelope,
    }


# ============ Auth Routes ============


@api_router.post("/auth/register", response_model=AuthTokenResponse)
async def register(user_data: UserRegister):
    db = get_db()
    email = user_data.email.strip().lower()
    existing_user = await db.users.find_one({"email": email}, {"_id": 0})
    if existing_user:
        raise HTTPException(status_code=400, detail="Email already registered")

    user_obj = UserPublic(
        email=email,
        name=user_data.name.strip(),
        role=user_data.role,
        city=user_data.city.strip(),
    )
    doc = user_obj.model_dump()
    doc["created_at"] = doc["created_at"].isoformat()
    doc["password"] = hash_password(user_data.password)

    await db.users.insert_one(dict(doc))
    token = create_pqc_jwt(doc)
    return AuthTokenResponse(access_token=token, algorithm="ML-DSA-65", user=user_obj)


@api_router.post("/auth/login", response_model=AuthTokenResponse)
async def login(credentials: UserLogin):
    db = get_db()
    email = credentials.email.strip().lower()
    user = await db.users.find_one({"email": email}, {"_id": 0})

    if not user or not verify_password(credentials.password, user["password"]):
        raise HTTPException(status_code=401, detail="Invalid credentials")

    user.pop("password", None)
    _parse_dt(user)
    user_obj = UserPublic(**user)
    token = create_pqc_jwt(user)
    return AuthTokenResponse(access_token=token, algorithm="ML-DSA-65", user=user_obj)


@api_router.get("/auth/me", response_model=UserPublic)
async def get_me(current_user: Dict[str, Any] = Depends(get_current_user)):
    _parse_dt(current_user)
    return UserPublic(**current_user)


# ============ Wholesaler Routes ============


@api_router.post("/wholesaler/products", response_model=WholesalerProduct)
async def create_wholesaler_product(
    product_data: WholesalerProductCreate,
    current_user: Dict[str, Any] = Depends(require_role("wholesaler")),
):
    db = get_db()
    product_obj = WholesalerProduct(
        wholesaler_id=current_user["id"],
        wholesaler_name=current_user["name"],
        **product_data.model_dump(),
    )
    doc = product_obj.model_dump()
    doc["created_at"] = doc["created_at"].isoformat()

    await db.wholesaler_products.insert_one(dict(doc))
    return product_obj


@api_router.get("/wholesaler/products", response_model=List[WholesalerProduct])
async def get_wholesaler_products(
    wholesaler_id: Optional[str] = None,
    current_user: Dict[str, Any] = Depends(require_role("wholesaler", "retailer")),
):
    db = get_db()
    if current_user["role"] == "wholesaler" and wholesaler_id is None:
        query: Dict[str, Any] = {"wholesaler_id": current_user["id"]}
    elif wholesaler_id:
        query = {"wholesaler_id": wholesaler_id}
    else:
        query = {}

    products = await db.wholesaler_products.find(query, {"_id": 0}).to_list(1000)
    return [_parse_dt(p) for p in products]


@api_router.put("/wholesaler/products/{product_id}")
async def update_wholesaler_product(
    product_id: str,
    product_data: WholesalerProductCreate,
    current_user: Dict[str, Any] = Depends(require_role("wholesaler")),
):
    db = get_db()
    result = await db.wholesaler_products.update_one(
        {"id": product_id, "wholesaler_id": current_user["id"]},
        {"$set": product_data.model_dump()},
    )
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Product not found")
    return {"message": "Product updated successfully"}


@api_router.delete("/wholesaler/products/{product_id}")
async def delete_wholesaler_product(
    product_id: str,
    current_user: Dict[str, Any] = Depends(require_role("wholesaler")),
):
    db = get_db()
    result = await db.wholesaler_products.delete_one(
        {"id": product_id, "wholesaler_id": current_user["id"]}
    )
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Product not found")
    return {"message": "Product deleted successfully"}


@api_router.get("/wholesaler/orders", response_model=List[Order])
async def get_wholesaler_orders(
    current_user: Dict[str, Any] = Depends(require_role("wholesaler")),
):
    db = get_db()
    orders = await db.orders.find(
        {"seller_id": current_user["id"], "order_type": "retailer_purchase"},
        {"_id": 0},
    ).to_list(1000)
    return [_parse_dt(o) for o in orders]


# ============ Retailer Routes ============


@api_router.post("/retailer/purchase")
async def retailer_purchase_from_wholesaler(
    purchase_data: RetailerPurchaseRequest,
    current_user: Dict[str, Any] = Depends(require_role("retailer")),
):
    """Atomically decrement wholesaler stock, record purchase order, and upsert retailer inventory."""
    db = get_db()
    wholesaler_product = await db.wholesaler_products.find_one(
        {"id": purchase_data.wholesaler_product_id}, {"_id": 0}
    )
    if not wholesaler_product:
        raise HTTPException(status_code=404, detail="Wholesaler product not found")

    if purchase_data.customer_price < wholesaler_product["price"]:
        raise HTTPException(
            status_code=400,
            detail=f"Customer price must be at least wholesale price (${wholesaler_product['price']})",
        )

    stock_update = await db.wholesaler_products.update_one(
        {"id": purchase_data.wholesaler_product_id, "stock": {"$gte": purchase_data.quantity}},
        {"$inc": {"stock": -purchase_data.quantity}},
    )
    if stock_update.matched_count == 0:
        raise HTTPException(
            status_code=400,
            detail=f"Insufficient stock for {wholesaler_product['name']}. Available: {wholesaler_product['stock']}",
        )

    unit_price = float(wholesaler_product["price"])
    total_amount = round(unit_price * purchase_data.quantity, 2)
    items = [
        {
            "product_id": wholesaler_product["id"],
            "product_name": wholesaler_product["name"],
            "quantity": purchase_data.quantity,
            "price": unit_price,
            "wholesaler_id": wholesaler_product["wholesaler_id"],
        }
    ]
    order_obj = Order(
        order_type="retailer_purchase",
        buyer_id=current_user["id"],
        buyer_name=current_user["name"],
        seller_id=wholesaler_product["wholesaler_id"],
        seller_name=wholesaler_product["wholesaler_name"],
        items=items,
        total_amount=total_amount,
        status="confirmed",
        payment_method="b2b_direct",
    )
    order_doc = order_obj.model_dump()
    order_doc["created_at"] = order_doc["created_at"].isoformat()
    sig, env = _build_order_security_fields(order_doc)
    order_doc["pqc_receipt_signature"] = sig
    order_doc["pqc_encrypted_envelope"] = env
    await db.orders.insert_one(order_doc)

    existing_inv = await db.retailer_inventory.find_one(
        {
            "retailer_id": current_user["id"],
            "wholesaler_product_id": purchase_data.wholesaler_product_id,
        },
        {"_id": 0},
    )
    if existing_inv:
        new_stock = existing_inv["stock"] + purchase_data.quantity
        await db.retailer_inventory.update_one(
            {"id": existing_inv["id"]},
            {
                "$set": {
                    "stock": new_stock,
                    "customer_price": purchase_data.customer_price,
                    "wholesale_price": unit_price,
                }
            },
        )
        existing_inv["stock"] = new_stock
        existing_inv["customer_price"] = purchase_data.customer_price
        existing_inv["wholesale_price"] = unit_price
        inv_result = _parse_dt(existing_inv)
    else:
        inv_obj = RetailerInventory(
            retailer_id=current_user["id"],
            retailer_name=current_user["name"],
            retailer_city=current_user["city"],
            wholesaler_product_id=wholesaler_product["id"],
            product_name=wholesaler_product["name"],
            product_description=wholesaler_product["description"],
            product_category=wholesaler_product["category"],
            product_image_url=wholesaler_product["image_url"],
            wholesale_price=unit_price,
            customer_price=purchase_data.customer_price,
            stock=purchase_data.quantity,
        )
        inv_doc = inv_obj.model_dump()
        inv_doc["created_at"] = inv_doc["created_at"].isoformat()
        await db.retailer_inventory.insert_one(dict(inv_doc))
        inv_result = _parse_dt(inv_doc)

    return {
        "message": "Purchase order completed and inventory updated",
        "order_id": order_obj.id,
        "inventory_item": inv_result,
    }


@api_router.get("/retailer/inventory", response_model=List[RetailerInventory])
async def get_retailer_inventory(
    current_user: Dict[str, Any] = Depends(require_role("retailer")),
):
    db = get_db()
    inventory = await db.retailer_inventory.find(
        {"retailer_id": current_user["id"]}, {"_id": 0}
    ).to_list(1000)
    return [_parse_dt(item) for item in inventory]


@api_router.put("/retailer/inventory/{inventory_id}")
async def update_retailer_inventory(
    inventory_id: str,
    payload: RetailerInventoryUpdate,
    current_user: Dict[str, Any] = Depends(require_role("retailer")),
):
    db = get_db()
    result = await db.retailer_inventory.update_one(
        {"id": inventory_id, "retailer_id": current_user["id"]},
        {"$set": {"customer_price": payload.customer_price, "stock": payload.stock}},
    )
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Inventory item not found")
    return {"message": "Inventory updated successfully"}


@api_router.delete("/retailer/inventory/{inventory_id}")
async def delete_retailer_inventory(
    inventory_id: str,
    current_user: Dict[str, Any] = Depends(require_role("retailer")),
):
    db = get_db()
    result = await db.retailer_inventory.delete_one(
        {"id": inventory_id, "retailer_id": current_user["id"]}
    )
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Inventory item not found")
    return {"message": "Inventory item deleted successfully"}


@api_router.get("/retailer/orders/purchases", response_model=List[Order])
async def get_retailer_purchase_orders(
    current_user: Dict[str, Any] = Depends(require_role("retailer")),
):
    db = get_db()
    orders = await db.orders.find(
        {"buyer_id": current_user["id"], "order_type": "retailer_purchase"},
        {"_id": 0},
    ).to_list(1000)
    return [_parse_dt(o) for o in orders]


@api_router.get("/retailer/orders/sales", response_model=List[Order])
async def get_retailer_sales_orders(
    current_user: Dict[str, Any] = Depends(require_role("retailer")),
):
    db = get_db()
    orders = await db.orders.find(
        {"seller_id": current_user["id"], "order_type": "customer_purchase"},
        {"_id": 0},
    ).to_list(1000)
    return [_parse_dt(o) for o in orders]


# ============ Customer Routes ============


@api_router.get("/customer/products", response_model=List[RetailerInventory])
async def get_customer_products(
    city: Optional[str] = None,
    category: Optional[str] = None,
    current_user: Dict[str, Any] = Depends(require_role("customer")),
):
    db = get_db()
    query: Dict[str, Any] = {"stock": {"$gt": 0}}
    if city and city.lower() != "all":
        query["retailer_city"] = {"$regex": f"^{re.escape(city.strip())}$", "$options": "i"}
    if category and category.lower() != "all":
        query["product_category"] = category

    products = await db.retailer_inventory.find(query, {"_id": 0}).to_list(1000)
    return [_parse_dt(p) for p in products]


@api_router.get("/customer/orders", response_model=List[Order])
async def get_customer_orders(
    current_user: Dict[str, Any] = Depends(require_role("customer")),
):
    db = get_db()
    orders = await db.orders.find(
        {"buyer_id": current_user["id"], "order_type": "customer_purchase"},
        {"_id": 0},
    ).to_list(1000)
    return [_parse_dt(o) for o in orders]


# ============ Order Management ============


@api_router.put("/orders/{order_id}/status")
async def update_order_status(
    order_id: str,
    status_data: UpdateOrderStatus,
    current_user: Dict[str, Any] = Depends(require_role("wholesaler", "retailer")),
):
    db = get_db()
    result = await db.orders.update_one(
        {"id": order_id, "seller_id": current_user["id"]},
        {"$set": {"status": status_data.status}},
    )
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Order not found")
    return {"message": "Order status updated successfully", "status": status_data.status}


# ============ Payment Routes (Dual Mode: PQC Mock/COD + Stripe) ============


@api_router.post("/payments/mock-checkout")
async def mock_checkout(
    request: MockCheckoutRequest,
    current_user: Dict[str, Any] = Depends(require_role("customer")),
):
    if settings.payment_mode not in {"dual", "mock"}:
        raise HTTPException(status_code=403, detail="Local mock checkout is disabled")

    db = get_db()
    resolved_items, total_amount = await _validate_and_price_cart(db, request.cart_items)
    orders = await _fulfill_customer_orders(
        db,
        current_user,
        resolved_items,
        payment_method=request.payment_method,
        shipping_note=request.shipping_note,
    )

    tx = PaymentTransaction(
        session_id=f"local_{orders[0]['id']}",
        customer_id=current_user["id"],
        customer_name=current_user["name"],
        order_items=resolved_items,
        amount=total_amount,
        currency="usd",
        payment_status="paid",
        fulfilled=True,
        order_ids=[o["id"] for o in orders],
        metadata={"mode": request.payment_method, "pqc": "ML-KEM-768+ML-DSA-65"},
        pqc_encrypted_envelope=encrypt_envelope(
            {
                "customer_id": current_user["id"],
                "amount": total_amount,
                "order_ids": [o["id"] for o in orders],
                "payment_method": request.payment_method,
            }
        ),
    )
    tx_doc = tx.model_dump()
    tx_doc["created_at"] = tx_doc["created_at"].isoformat()
    await db.payment_transactions.insert_one(dict(tx_doc))

    return {
        "payment_status": "paid",
        "payment_id": tx.id,
        "total_amount": total_amount,
        "orders": orders,
    }


@api_router.post("/payments/create-checkout")
async def create_checkout_session(
    request: CreateCheckoutRequest,
    current_user: Dict[str, Any] = Depends(require_role("customer")),
):
    if settings.payment_mode not in {"dual", "stripe"}:
        raise HTTPException(status_code=403, detail="Stripe checkout is disabled")
    if not settings.stripe_api_key:
        raise HTTPException(
            status_code=400,
            detail="STRIPE_API_KEY is not configured. Use Instant / COD Checkout or configure Stripe test keys.",
        )

    db = get_db()
    resolved_items, total_amount = await _validate_and_price_cart(db, request.cart_items)
    stripe.api_key = settings.stripe_api_key

    host_url = request.origin_url.rstrip("/")
    success_url = f"{host_url}/customer?payment=success&session_id={{CHECKOUT_SESSION_ID}}"
    cancel_url = f"{host_url}/customer?payment=cancelled"
    metadata = {
        "customer_id": current_user["id"],
        "customer_name": current_user["name"],
        "order_type": "customer_purchase",
    }

    try:
        checkout_session = stripe.checkout.Session.create(
            payment_method_types=["card"],
            line_items=[
                {
                    "price_data": {
                        "currency": "usd",
                        "product_data": {
                            "name": f"Order for {current_user['name']}",
                            "description": f"{len(resolved_items)} items",
                        },
                        "unit_amount": int(round(total_amount * 100)),
                    },
                    "quantity": 1,
                }
            ],
            mode="payment",
            success_url=success_url,
            cancel_url=cancel_url,
            metadata=metadata,
        )

        tx = PaymentTransaction(
            session_id=checkout_session.id,
            customer_id=current_user["id"],
            customer_name=current_user["name"],
            order_items=resolved_items,
            amount=total_amount,
            currency="usd",
            payment_status="initiated",
            fulfilled=False,
            metadata=metadata,
            pqc_encrypted_envelope=encrypt_envelope(
                {
                    "session_id": checkout_session.id,
                    "customer_id": current_user["id"],
                    "amount": total_amount,
                    "items": resolved_items,
                }
            ),
        )
        tx_doc = tx.model_dump()
        tx_doc["created_at"] = tx_doc["created_at"].isoformat()
        await db.payment_transactions.insert_one(dict(tx_doc))
        return {"url": checkout_session.url, "session_id": checkout_session.id}
    except stripe.StripeError as exc:
        logger.error("Stripe error: %s", exc)
        raise HTTPException(status_code=400, detail=str(exc)) from exc


@api_router.get("/payments/checkout-status/{session_id}")
async def get_checkout_status(
    session_id: str,
    current_user: Dict[str, Any] = Depends(require_role("customer")),
):
    db = get_db()
    payment_tx = await db.payment_transactions.find_one(
        {"session_id": session_id, "customer_id": current_user["id"]}, {"_id": 0}
    )
    if not payment_tx:
        raise HTTPException(status_code=404, detail="Payment transaction not found")

    if payment_tx.get("fulfilled") or payment_tx["payment_status"] in {"paid", "failed", "expired"}:
        return payment_tx

    if not settings.stripe_api_key:
        raise HTTPException(status_code=400, detail="STRIPE_API_KEY is not configured")
    stripe.api_key = settings.stripe_api_key

    try:
        checkout_session = stripe.checkout.Session.retrieve(session_id)
        if checkout_session.payment_status == "paid":
            updated_tx = await _fulfill_stripe_session(db, session_id)
            updated_tx["status"] = checkout_session.status
            return updated_tx

        new_status = "failed" if checkout_session.payment_status == "unpaid" else "initiated"
        await db.payment_transactions.update_one(
            {"session_id": session_id},
            {"$set": {"payment_status": new_status, "status": checkout_session.status}},
        )
        payment_tx["payment_status"] = new_status
        payment_tx["status"] = checkout_session.status
        return payment_tx
    except stripe.StripeError as exc:
        logger.error("Stripe error: %s", exc)
        raise HTTPException(status_code=400, detail=str(exc)) from exc


@api_router.post("/webhook/stripe")
async def stripe_webhook(request: Request):
    body = await request.body()
    signature = request.headers.get("Stripe-Signature")
    stripe.api_key = settings.stripe_api_key
    webhook_secret = settings.stripe_webhook_secret

    try:
        if webhook_secret:
            event = stripe.Webhook.construct_event(body, signature, webhook_secret)
        else:
            event = json.loads(body)

        db = get_db()
        if event["type"] == "checkout.session.completed":
            session_id = event["data"]["object"]["id"]
            await _fulfill_stripe_session(db, session_id)
        elif event["type"] == "checkout.session.expired":
            session_id = event["data"]["object"]["id"]
            await db.payment_transactions.update_one(
                {"session_id": session_id, "fulfilled": False},
                {"$set": {"payment_status": "expired", "event_type": event["type"]}},
            )
        return {"status": "success"}
    except stripe.SignatureVerificationError as exc:
        logger.error("Webhook signature verification failed: %s", exc)
        raise HTTPException(status_code=400, detail="Invalid signature") from exc
    except Exception as exc:
        logger.error("Webhook error: %s", exc)
        raise HTTPException(status_code=400, detail=str(exc)) from exc


# ============ General Routes ============


@api_router.get("/cities")
async def get_cities():
    db = get_db()
    cities = await db.retailer_inventory.distinct("retailer_city")
    if not cities:
        cities = await db.users.distinct("city")
    return sorted({c for c in cities if c})


@api_router.get("/categories")
async def get_categories():
    db = get_db()
    categories = await db.retailer_inventory.distinct("product_category")
    return sorted({c for c in categories if c})


app.include_router(api_router)
app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=settings.cors_origins,
    allow_methods=["*"],
    allow_headers=["*"],
)
