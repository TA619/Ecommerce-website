"""Automated backend test suite for PQC security, JWT RBAC, and supply-chain flows."""

import sys
from pathlib import Path

from fastapi.testclient import TestClient
import pytest

BACKEND_DIR = Path(__file__).resolve().parents[1]
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

from db import reset_memory_client  # noqa: E402
from pqc_crypto import create_pqc_jwt, decrypt_envelope, encrypt_envelope, verify_pqc_jwt  # noqa: E402
from server import app  # noqa: E402


@pytest.fixture()
def client():
    reset_memory_client()
    with TestClient(app) as test_client:
        yield test_client


def _auth_header(token: str) -> dict:
    return {"Authorization": f"Bearer {token}"}


def _register_and_login(client: TestClient, email: str, role: str, city: str, name: str) -> tuple[str, dict]:
    res = client.post(
        "/api/auth/register",
        json={
            "email": email,
            "password": "Password@123",
            "name": name,
            "role": role,
            "city": city,
        },
    )
    assert res.status_code == 200, res.text
    data = res.json()
    assert data["algorithm"] == "ML-DSA-65"
    assert data["token_type"] == "bearer"
    return data["access_token"], data["user"]


def test_health_and_pqc_info(client: TestClient):
    health = client.get("/api/health")
    assert health.status_code == 200
    assert health.json()["status"] == "ok"
    assert health.json()["pqc_enabled"] is True

    pqc = client.get("/api/security/pqc-info")
    assert pqc.status_code == 200
    body = pqc.json()
    assert body["kem"]["algorithm"] == "ML-KEM-768"
    assert body["signature"]["algorithm"] == "ML-DSA-65"


def test_pqc_crypto_tamper_and_expiry():
    env = encrypt_envelope({"order_id": "ord-1", "total": 99.5})
    assert env["alg"].startswith("ML-KEM-768")
    assert decrypt_envelope(env)["total"] == 99.5

    tok = create_pqc_jwt(
        {"id": "u1", "email": "u1@test.dev", "role": "customer", "name": "Test", "city": "Mumbai"}
    )
    claims = verify_pqc_jwt(tok)
    assert claims["sub"] == "u1"

    parts = tok.split(".")
    tampered = f"{parts[0]}.{parts[1]}.{'A' * 16}"
    with pytest.raises(ValueError):
        verify_pqc_jwt(tampered)

    expired = create_pqc_jwt(
        {"id": "u1", "email": "u1@test.dev", "role": "customer", "name": "Test", "city": "Mumbai"},
        expires_minutes=-1,
    )
    with pytest.raises(ValueError, match="expired"):
        verify_pqc_jwt(expired)


def test_auth_rbac_and_guards(client: TestClient):
    assert client.get("/api/auth/me").status_code == 401
    assert client.get("/api/auth/me", headers=_auth_header("bad.token.sig")).status_code == 401

    cust_token, cust_user = _register_and_login(
        client, "cust1@test.dev", "customer", "Mumbai", "Customer One"
    )
    me = client.get("/api/auth/me", headers=_auth_header(cust_token))
    assert me.status_code == 200
    assert me.json()["id"] == cust_user["id"]

    # Customer cannot create wholesaler products
    forbidden = client.post(
        "/api/wholesaler/products",
        headers=_auth_header(cust_token),
        json={
            "name": "Unauthorized Item",
            "description": "Should fail",
            "category": "Electronics",
            "price": 10.0,
            "stock": 5,
            "image_url": "https://example.com/a.jpg",
        },
    )
    assert forbidden.status_code == 403


def test_full_supply_chain_multi_retailer_and_pqc_verification(client: TestClient):
    w_token, _ = _register_and_login(client, "w1@test.dev", "wholesaler", "Mumbai", "Wholesale Co")
    r1_token, r1_user = _register_and_login(client, "r1@test.dev", "retailer", "Mumbai", "Retail One")
    r2_token, r2_user = _register_and_login(client, "r2@test.dev", "retailer", "Delhi", "Retail Two")
    c_token, _ = _register_and_login(client, "c1@test.dev", "customer", "Mumbai", "Buyer One")

    # Wholesaler creates 2 products
    p1 = client.post(
        "/api/wholesaler/products",
        headers=_auth_header(w_token),
        json={
            "name": "Widget Alpha",
            "description": "Industrial widget",
            "category": "Hardware",
            "price": 20.0,
            "stock": 50,
            "image_url": "https://example.com/w1.jpg",
        },
    ).json()
    p2 = client.post(
        "/api/wholesaler/products",
        headers=_auth_header(w_token),
        json={
            "name": "Widget Beta",
            "description": "Precision widget",
            "category": "Hardware",
            "price": 30.0,
            "stock": 40,
            "image_url": "https://example.com/w2.jpg",
        },
    ).json()

    # Unchanged PUT must return 200 (matched_count fix), not 404
    unchanged = client.put(
        f"/api/wholesaler/products/{p1['id']}",
        headers=_auth_header(w_token),
        json={
            "name": "Widget Alpha",
            "description": "Industrial widget",
            "category": "Hardware",
            "price": 20.0,
            "stock": 50,
            "image_url": "https://example.com/w1.jpg",
        },
    )
    assert unchanged.status_code == 200

    # Both retailers purchase atomically
    buy1 = client.post(
        "/api/retailer/purchase",
        headers=_auth_header(r1_token),
        json={"wholesaler_product_id": p1["id"], "quantity": 10, "customer_price": 35.0},
    )
    assert buy1.status_code == 200
    inv1 = buy1.json()["inventory_item"]

    buy2 = client.post(
        "/api/retailer/purchase",
        headers=_auth_header(r2_token),
        json={"wholesaler_product_id": p2["id"], "quantity": 5, "customer_price": 50.0},
    )
    assert buy2.status_code == 200
    inv2 = buy2.json()["inventory_item"]

    # Verify wholesaler stock decremented
    w_prods = {p["id"]: p for p in client.get("/api/wholesaler/products", headers=_auth_header(w_token)).json()}
    assert w_prods[p1["id"]]["stock"] == 40
    assert w_prods[p2["id"]]["stock"] == 35

    # Unchanged inventory PUT returns 200
    inv_put = client.put(
        f"/api/retailer/inventory/{inv1['id']}",
        headers=_auth_header(r1_token),
        json={"customer_price": 35.0, "stock": 10},
    )
    assert inv_put.status_code == 200

    # Customer checks out multi-retailer cart (2 items from 2 different retailers)
    checkout = client.post(
        "/api/payments/mock-checkout",
        headers=_auth_header(c_token),
        json={
            "cart_items": [
                {"product_id": inv1["id"], "quantity": 2},
                {"product_id": inv2["id"], "quantity": 3},
            ],
            "payment_method": "pqc_mock",
        },
    )
    assert checkout.status_code == 200, checkout.text
    checkout_body = checkout.json()
    assert checkout_body["payment_status"] == "paid"
    assert checkout_body["total_amount"] == 2 * 35.0 + 3 * 50.0
    assert len(checkout_body["orders"]) == 2
    seller_ids = {o["seller_id"] for o in checkout_body["orders"]}
    assert seller_ids == {r1_user["id"], r2_user["id"]}

    # Verify inventory decremented accurately
    r1_inv = {i["id"]: i for i in client.get("/api/retailer/inventory", headers=_auth_header(r1_token)).json()}
    assert r1_inv[inv1["id"]]["stock"] == 8

    # Verify PQC receipt signature and ML-KEM-768 envelope decryption on customer order
    first_order = checkout_body["orders"][0]
    pqc_verify = client.post(
        f"/api/security/pqc-verify-order/{first_order['id']}",
        headers=_auth_header(c_token),
    )
    assert pqc_verify.status_code == 200
    v_data = pqc_verify.json()
    assert v_data["signature_valid"] is True
    assert v_data["decrypted_envelope"]["order_id"] == first_order["id"]

    # Seller updates order status; another seller gets 404
    r1_order = next(o for o in checkout_body["orders"] if o["seller_id"] == r1_user["id"])
    bad_status = client.put(
        f"/api/orders/{r1_order['id']}/status",
        headers=_auth_header(r2_token),
        json={"status": "shipped"},
    )
    assert bad_status.status_code == 404

    ok_status = client.put(
        f"/api/orders/{r1_order['id']}/status",
        headers=_auth_header(r1_token),
        json={"status": "shipped"},
    )
    assert ok_status.status_code == 200
    assert ok_status.json()["status"] == "shipped"
