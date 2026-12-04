# NexusChain — Supply Chain E-Commerce Platform

A three-tier Supply Chain E-Commerce application connecting **Wholesalers**, **Retailers**, and **Customers**, secured with **NIST Post-Quantum Cryptography (`ML-KEM-768` + `ML-DSA-65`)** and stateless JWT RBAC.

> Engineering trade-offs and interview explanations are documented in [decision.md](./decision.md).

---

## Architecture Overview

- **Backend (`backend/`):** FastAPI + Pydantic v2 + async MongoDB (`mongomock-motor` by default via `MONGO_URL=memory://`, or any MongoDB / Atlas URI).
- **Post-Quantum Security (`backend/pqc_crypto.py`):**
  - **JWT & Order Receipts:** Signed and verified using **ML-DSA-65 (NIST FIPS 204)**.
  - **Confidentiality at Rest:** Order and payment envelopes are encrypted using **ML-KEM-768 (NIST FIPS 203)** key encapsulation + **HKDF-SHA256** + **AES-256-GCM**.
  - **Passwords:** Hashed with **bcrypt**.
- **Frontend (`frontend/`):** React 18, Vite, Tailwind CSS v3, Radix UI, Lucide icons, and Axios with automatic Bearer token injection and `401` session handling.
- **Checkout (`backend/server.py`):** Dual mode supporting **Instant PQC / COD Mock Checkout** locally and **Stripe Test Mode** when `STRIPE_API_KEY` is configured.

---

## Quick Start (Windows PowerShell)

### 1. Backend Setup
```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
Copy-Item .env.example .env
uvicorn server:app --reload --port 8000
```

> With `MONGO_URL=memory://` and `SEED_ON_MEMORY_START=true`, demo users and sample products are seeded automatically on startup.

### 2. Frontend Setup
```powershell
cd frontend
npm install
Copy-Item .env.example .env
npm run dev
```
Open `http://localhost:5173`. Vite proxies `/api/*` directly to `http://127.0.0.1:8000`.

---

## Demo Accounts (Password: `Demo@1234`)

| Role | Email | City |
|------|-------|------|
| Wholesaler | `wholesaler@supply.dev` | Mumbai |
| Retailer | `retailer@supply.dev` | Mumbai |
| Retailer | `delhi.retail@supply.dev` | Delhi |
| Customer | `customer@supply.dev` | Mumbai |

---

## Verification & Tests

- **Backend test suite (`pytest`):**
  ```powershell
  backend\.venv\Scripts\python.exe -m pytest backend\tests -v
  ```
- **Frontend production build:**
  ```powershell
  cd frontend; npm run build
  ```
