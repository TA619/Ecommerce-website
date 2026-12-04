"""Idempotent development seed script for Supply Chain E-Commerce."""

import asyncio
from datetime import datetime, timezone
import uuid
import bcrypt

from db import get_db


def _hash_pw(password: str) -> str:
    return bcrypt.hashpw(password.encode("utf-8"), bcrypt.gensalt()).decode("utf-8")


async def seed_demo_data(db=None) -> dict:
    """Populate demo users, wholesale products, and retailer inventory if absent."""
    target_db = db if db is not None else get_db()

    if await target_db.users.count_documents({}) > 0:
        return {"seeded": False, "reason": "database already populated"}

    now_iso = datetime.now(timezone.utc).isoformat()

    wholesaler_id = str(uuid.uuid4())
    retailer_mumbai_id = str(uuid.uuid4())
    retailer_delhi_id = str(uuid.uuid4())
    customer_id = str(uuid.uuid4())

    users = [
        {
            "id": wholesaler_id,
            "email": "wholesaler@supply.dev",
            "name": "Apex Global Wholesale",
            "role": "wholesaler",
            "city": "Mumbai",
            "password": _hash_pw("Demo@1234"),
            "created_at": now_iso,
        },
        {
            "id": retailer_mumbai_id,
            "email": "retailer@supply.dev",
            "name": "Metro Mart Mumbai",
            "role": "retailer",
            "city": "Mumbai",
            "password": _hash_pw("Demo@1234"),
            "created_at": now_iso,
        },
        {
            "id": retailer_delhi_id,
            "email": "delhi.retail@supply.dev",
            "name": "Capital Goods Hub",
            "role": "retailer",
            "city": "Delhi",
            "password": _hash_pw("Demo@1234"),
            "created_at": now_iso,
        },
        {
            "id": customer_id,
            "email": "customer@supply.dev",
            "name": "Aarav Sharma",
            "role": "customer",
            "city": "Mumbai",
            "password": _hash_pw("Demo@1234"),
            "created_at": now_iso,
        },
    ]
    await target_db.users.insert_many(users)

    products = [
        {
            "id": str(uuid.uuid4()),
            "wholesaler_id": wholesaler_id,
            "wholesaler_name": "Apex Global Wholesale",
            "name": "ProAudio Wireless ANC Headphones",
            "description": "Studio-grade active noise cancelling over-ear headphones with 40h battery.",
            "category": "Electronics",
            "price": 75.0,
            "stock": 120,
            "image_url": "https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=800&q=80",
            "created_at": now_iso,
        },
        {
            "id": str(uuid.uuid4()),
            "wholesaler_id": wholesaler_id,
            "wholesaler_name": "Apex Global Wholesale",
            "name": "ErgoMech Mechanical Keyboard",
            "description": "Hot-swappable aluminum mechanical keyboard with tactile switches.",
            "category": "Accessories",
            "price": 58.0,
            "stock": 85,
            "image_url": "https://images.unsplash.com/photo-1587829741301-dc798b83add3?auto=format&fit=crop&w=800&q=80",
            "created_at": now_iso,
        },
        {
            "id": str(uuid.uuid4()),
            "wholesaler_id": wholesaler_id,
            "wholesaler_name": "Apex Global Wholesale",
            "name": "AeroBrew Pour-Over Kettle",
            "description": "Precision gooseneck electric kettle with PID temperature control.",
            "category": "Home & Living",
            "price": 42.0,
            "stock": 60,
            "image_url": "https://images.unsplash.com/photo-1517668808822-9ebb02f2a0e6?auto=format&fit=crop&w=800&q=80",
            "created_at": now_iso,
        },
        {
            "id": str(uuid.uuid4()),
            "wholesaler_id": wholesaler_id,
            "wholesaler_name": "Apex Global Wholesale",
            "name": "ChronoFit Smart Watch",
            "description": "AMOLED fitness smartwatch with dual-band GPS and 10-day battery.",
            "category": "Wearables",
            "price": 95.0,
            "stock": 50,
            "image_url": "https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=800&q=80",
            "created_at": now_iso,
        },
    ]
    await target_db.wholesaler_products.insert_many(products)

    inventory = [
        {
            "id": str(uuid.uuid4()),
            "retailer_id": retailer_mumbai_id,
            "retailer_name": "Metro Mart Mumbai",
            "retailer_city": "Mumbai",
            "wholesaler_product_id": products[0]["id"],
            "product_name": products[0]["name"],
            "product_description": products[0]["description"],
            "product_category": products[0]["category"],
            "product_image_url": products[0]["image_url"],
            "wholesale_price": products[0]["price"],
            "customer_price": 119.0,
            "stock": 25,
            "created_at": now_iso,
        },
        {
            "id": str(uuid.uuid4()),
            "retailer_id": retailer_mumbai_id,
            "retailer_name": "Metro Mart Mumbai",
            "retailer_city": "Mumbai",
            "wholesaler_product_id": products[1]["id"],
            "product_name": products[1]["name"],
            "product_description": products[1]["description"],
            "product_category": products[1]["category"],
            "product_image_url": products[1]["image_url"],
            "wholesale_price": products[1]["price"],
            "customer_price": 89.0,
            "stock": 18,
            "created_at": now_iso,
        },
        {
            "id": str(uuid.uuid4()),
            "retailer_id": retailer_delhi_id,
            "retailer_name": "Capital Goods Hub",
            "retailer_city": "Delhi",
            "wholesaler_product_id": products[2]["id"],
            "product_name": products[2]["name"],
            "product_description": products[2]["description"],
            "product_category": products[2]["category"],
            "product_image_url": products[2]["image_url"],
            "wholesale_price": products[2]["price"],
            "customer_price": 69.0,
            "stock": 20,
            "created_at": now_iso,
        },
        {
            "id": str(uuid.uuid4()),
            "retailer_id": retailer_delhi_id,
            "retailer_name": "Capital Goods Hub",
            "retailer_city": "Delhi",
            "wholesaler_product_id": products[3]["id"],
            "product_name": products[3]["name"],
            "product_description": products[3]["description"],
            "product_category": products[3]["category"],
            "product_image_url": products[3]["image_url"],
            "wholesale_price": products[3]["price"],
            "customer_price": 149.0,
            "stock": 12,
            "created_at": now_iso,
        },
    ]
    await target_db.retailer_inventory.insert_many(inventory)

    return {
        "seeded": True,
        "users": len(users),
        "wholesaler_products": len(products),
        "retailer_inventory": len(inventory),
    }


if __name__ == "__main__":
    result = asyncio.run(seed_demo_data())
    print(result)
