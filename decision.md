# Architecture & Engineering Decisions (`decision.md`)

> **Purpose:** Interview-ready Architecture Decision Record (ADR) for the **Supply Chain E-Commerce Platform** (`backend/` and `frontend/`). Each entry documents the problem, options evaluated, final choice, trade-offs, and a concise **30-second interview explanation**.

---

## Quick Interview Cheat Sheet

| ID | Area | Chosen Decision | Core Interview Takeaway ("Why?") |
|----|------|-----------------|----------------------------------|
| **D-01** | Frontend Build Tooling | **Vite + Tailwind CSS v3** | CRA/webpack (`react-scripts`) is deprecated and breaks on Node 24; Vite gives instant HMR, native ESM builds, and clean `@/` aliases. |
| **D-02** | Database Strategy | **`mongomock-motor` + `MONGO_URL` Abstraction** | Zero-setup local dev (`memory://`) with the exact Motor async API, swappable to MongoDB Community/Atlas via a single `.env` change. |
| **D-03** | Python Runtime & Deps | **Isolated `.venv` + Minimal `requirements.txt`** | Replaced a 124-package container freeze with 10 explicit runtime deps compatible with Python 3.14, eliminating unused bloat and native build errors. |
| **D-04** | Payment / Checkout | **Dual Mode (Stripe Test + Local Mock/COD)** | Preserves production-style Stripe Checkout while allowing full E2E order testing locally without external keys or webhook tunnels. |
| **D-05** | Auth & Authorization | **JWT (`HS256`) + Role/Ownership Guards** | Prevents ID-spoofing (previously `wholesaler_id`/`retailer_id` came from query params) by deriving identity and role from signed Bearer tokens. |
| **D-06** | UI & Telemetry Cleanup | **Strip Telemetry + Rebuild Modern UI** | Removed third-party tracking (`emergent.sh`, `rrweb`, hardcoded PostHog), pruned unused boilerplate, and redesigned role-specific UX workflows. |
| **D-07** | Correctness & Data Integrity | **Fix 7 Backend/Frontend Logic Bugs** | Closed multi-retailer checkout, client-trusted pricing, webhook/polling race conditions, false 404s, and non-atomic purchase bugs. |
| **D-08** | Repo Hygiene & Seeding | **`.gitignore`, `.env.example`, and `seed.py`** | Keeps secrets/caches out of Git and makes onboarding/testing reproducible in one command. |
| **D-09** | Post-Quantum Cryptography | **ML-KEM-768 (FIPS 203) + ML-DSA-65 (FIPS 204) + AES-256-GCM** | Protects against "Harvest Now, Decrypt Later" quantum attacks using NIST PQC standards for both data encryption and JWT/receipt signatures. |

---

## Detailed Decisions & Trade-Offs

### D-01: Frontend Bundler & Build Tooling
- **Problem:** The frontend had `src/` components and `public/index.html` using `@/` path aliases, Tailwind v3 theme tokens (`border-border`, `bg-background`), and `process.env.REACT_APP_BACKEND_URL`, but no `package.json`, `tailwind.config.js`, or bundler config. Local Node is `v24.18.0`.
- **Options Considered:**
  1. **Option A — Migrate to Vite + Tailwind CSS v3 *(Chosen)*:** Standard `vite.config.js` with `@/` alias, `/api` dev proxy, `tailwind.config.js`, and `import.meta.env`.
  2. **Option B — Restore Create React App + CRACO (`react-scripts` + `@craco/craco`):** Keep `REACT_APP_*` env vars and `.js` JSX files unchanged.
- **Why We Chose Option A (Interview Answer):**
  > *"Create React App is officially deprecated and struggles with peer dependencies and `webpack-dev-server` compatibility on modern Node 24. Migrating to Vite gave us sub-second HMR, cleaner Tailwind v3 integration, a built-in `/api` dev proxy that avoids CORS friction locally, and smaller production bundles—at the minor cost of updating `.js` entry files to `.jsx` and `REACT_APP_*` env references to `VITE_*`."*

---

### D-02: Database Backend Strategy
- **Problem:** `backend/server.py` uses `motor` (`AsyncIOMotorClient`) for MongoDB (`users`, `wholesaler_products`, `retailer_inventory`, `orders`, `payment_transactions`), but no local `mongod` service was installed.
- **Options Considered:**
  1. **Option A — Local MongoDB Community Server:** Install MongoDB locally (`mongodb://localhost:27017`).
  2. **Option B — MongoDB Atlas Cloud:** Free-tier cloud cluster (`mongodb+srv://...`).
  3. **Option C — Embedded `mongomock-motor` in Dev + Config-Driven Real MongoDB *(Chosen)*:** Abstract the DB client factory so `MONGO_URL=memory://` uses `mongomock_motor.AsyncMongoMockClient` (with startup seeding), while `mongodb://` or `mongodb+srv://` uses real `AsyncIOMotorClient`.
  4. **Option D — Rewrite to SQLite:** Replace all Motor queries with SQLAlchemy/`aiosqlite`.
- **Why We Chose Option C (Interview Answer):**
  > *"Rewriting 687 lines of document-model queries to SQLite would add migration risk without helping the core app, while requiring every developer or reviewer to install MongoDB locally slows onboarding. Using `mongomock-motor` behind a `MONGO_URL` environment switch keeps the exact async Motor interface—so anyone can run the full stack locally with zero external dependencies, and switching to MongoDB Atlas or a Docker Mongo container in production is a one-line `.env` change."*
- **Trade-Off Accepted:** In-memory data resets on server restart unless backed by a seed script (`seed.py`) or pointed at a persistent MongoDB URI.

---

### D-03: Backend Python Environment & Dependencies
- **Problem:** `backend/requirements.txt` was a 124-package `pip freeze` from a cloud container (containing unrelated LLM/data libraries like `litellm`, `openai`, `pandas`, `numpy`) with older pins (`fastapi==0.110.1`, `uvicorn==0.25.0`, `pymongo==4.5.0`) that risk wheel/build failures on Python `3.14.2`.
- **Options Considered:**
  1. **Option A — Dedicated `.venv` + Minimal Runtime `requirements.txt` *(Chosen)*:** Pin only direct dependencies (`fastapi`, `uvicorn[standard]`, `motor`, `pymongo`, `mongomock-motor`, `python-dotenv`, `pydantic`, `bcrypt`, `PyJWT`, `stripe`) compatible with Python 3.14.
  2. **Option B — Force-install all 124 frozen packages** (or downgrade system Python to 3.11/3.12).
- **Why We Chose Option A (Interview Answer):**
  > *"Treating a full container `pip freeze` as `requirements.txt` creates brittle builds across Python versions and bloats environments with unused libraries. Isolating a clean `.venv` with only direct runtime dependencies ensures reproducible installs on Python 3.14, faster CI/CD builds, and a smaller security surface area."*

---

### D-04: Payment & Checkout Architecture
- **Problem:** Customer checkout originally only called Stripe Checkout (`stripe.checkout.Session.create`), which fails if `STRIPE_API_KEY` is missing and requires external redirects/webhooks to complete an order.
- **Options Considered:**
  1. **Option A — Dual Mode: Stripe Test Mode + Local Mock/COD Checkout Fallback *(Chosen)*:** Support Stripe Checkout when `STRIPE_API_KEY` is configured, plus an instant Mock/Cash-on-Delivery checkout endpoint/flow for local development.
  2. **Option B — Stripe Test Mode Only:** Require Stripe API keys and Stripe CLI webhook forwarding for any checkout test.
- **Why We Chose Option A (Interview Answer):**
  > *"In a multi-role supply chain app, testing the full Wholesaler → Retailer → Customer lifecycle shouldn't be blocked by external payment credentials. Keeping real Stripe Checkout alongside a server-validated local/COD fallback lets us verify inventory deduction, order generation, and revenue metrics offline while preserving Stripe compatibility for production."*

---

### D-05: Authentication & Role-Based Authorization
- **Problem:** Originally `/api/auth/login` returned user details to `localStorage`, and protected routes accepted raw `wholesaler_id`, `retailer_id`, or `customer_id` query/path parameters with zero token verification. Any client could impersonate another user or delete another seller's products.
- **Options Considered:**
  1. **Option A — Defer Auth to Later:** Keep raw ID parameters during initial bring-up and add auth afterward.
  2. **Option B — Implement JWT (`HS256`) + Role/Ownership Guards Immediately *(Chosen)*:** Issue signed JWTs on `/api/auth/login` (and `/api/auth/register`), validate `Authorization: Bearer <token>` via FastAPI `Depends(get_current_user)`, derive actor IDs from `token.sub` instead of query params, enforce `require_role(...)` + ownership checks on mutations, and wire an Axios interceptor on the frontend (with auto-logout on `401`).
- **Why We Chose Option B (Interview Answer):**
  > *"Passing `wholesaler_id` or `customer_id` in query parameters is an IDOR (Insecure Direct Object Reference) vulnerability. Implementing stateless JWT auth (`PyJWT` + `bcrypt`) right away guarantees that every protected route derives user identity and role (`wholesaler`, `retailer`, `customer`) from a verified cryptographic token, while remaining stateless and horizontally scalable."*
- **Trade-Off Accepted:** Stateless JWTs cannot be revoked individually before expiration unless a token blocklist or short expiry + refresh token flow is added later.

---

### D-06: Telemetry Removal & Frontend UI Redesign
- **Problem:** `public/index.html` embedded external Emergent platform scripts (`assets.emergent.sh`, `rrweb`, and a hardcoded `posthog` analytics key), `components/ui/` contained 47 mostly unused shadcn files, and the original UI lacked order-status controls, image fallbacks, controlled dialogs, and visual polish.
- **Options Considered:**
  1. **Option A — Strip Telemetry Only:** Keep existing UI layout and all 47 unused files.
  2. **Option B — Strip Telemetry & Prune Unused Files:** Minimal cleanup only.
  3. **Option C — Strip Telemetry, Prune Unused Boilerplate & Build a New, Better UI *(Chosen)*:** Remove all third-party tracking scripts, keep only needed UI primitives, and redesign the Auth page and all 3 role dashboards with cohesive visual hierarchy, responsive layouts, controlled modals, and full workflow controls.
- **Why We Chose Option C (Interview Answer):**
  > *"Leaving third-party session recorders (`rrweb`) and hardcoded analytics keys in a repo leaks telemetry and hurts load performance. Beyond cleaning that up, rebuilding the UI turned a generic template into an intentional, role-aware supply chain experience with proper state feedback, margin visibility for retailers, order-lifecycle actions, and responsive cart/checkout UX."*

---

### D-07: Core Backend & Frontend Bug Fixes (Data Integrity)
During code inspection, 7 correctness bugs were identified and scoped for immediate fix:

| # | Bug Found in Original Code | Root Cause | Fix & Engineering Rationale |
|---|----------------------------|------------|-----------------------------|
| 1 | **False 404 on unchanged `PUT` updates** (`server.py:219, 376, 457`) | Checked `result.modified_count == 0` instead of `matched_count == 0` | Check `matched_count == 0` — an idempotent `PUT` with identical fields is valid (`200 OK`), not `404`. |
| 2 | **Client-trusted prices & multi-retailer checkout bug** (`server.py:472, 573`) | Trusted `item['price']` from request body; assigned whole order to `order_items[0].retailer_id` | Compute prices/totals server-side from `db.retailer_inventory`, validate stock upfront, and split multi-retailer carts into one order per retailer. |
| 3 | **Webhook vs. Polling race condition** (`server.py:545, 634`) | `stripe_webhook` marked `payment_status='paid'` without creating the `Order`, causing `get_checkout_status` to return early and skip order creation & stock decrement | Extract a shared **idempotent fulfillment helper** (guarded by atomic status transition / `order_created` flag) invoked by both webhook and polling. |
| 4 | **Non-atomic retailer purchase flow** (`RetailerDashboard.jsx:65-88`) | Frontend fired two independent `POST`s (`/retailer/purchase` then `/retailer/inventory`) and didn't refresh wholesaler stock | Combine purchase + inventory upsert into one atomic backend operation (or server-side orchestration) and refresh all dashboard queries on completion. |
| 5 | **Uncontrolled Edit Inventory Dialog** (`RetailerDashboard.jsx:323`) | Uncontrolled `<Dialog>` rendered inside `.map()` sharing `editInventory` state | Lift to a single controlled `<Dialog open={Boolean(editInventory)}>` outside the loop. |
| 6 | **Missing Order Status Controls** | Backend had `PUT /orders/{id}/status`, UI had CSS badges, but no buttons/selects | Add status-progression controls (`confirmed` → `shipped` → `delivered`) with seller ownership enforcement. |
| 7 | **CORS & Missing Env Crash** (`server.py:19, 680`) | `allow_origins=['*']` with `allow_credentials=True` (rejected by browsers), and raw `os.environ['MONGO_URL']` `KeyError` | Read explicit origins from `CORS_ORIGINS` and provide clear config defaults/validation on startup. |

- **Why Fix All 7 Together (Interview Answer):**
  > *"Shipping a working UI on top of race conditions or client-trusted pricing creates silent data corruption (negative stock, missing orders after payment, or broken multi-vendor carts). Fixing server-authoritative pricing, idempotent order fulfillment, and CORS/state handling alongside bring-up ensures end-to-end correctness."*

---

### D-08: Repository Hygiene & Reproducible Seeding
- **Problem:** `__pycache__` was untracked in Git, no `.gitignore` or `.env.example` existed, and fresh environments started completely empty.
- **Chosen Option:** Add root `.gitignore`, `.env.example` templates for both backend and frontend, and a `seed.py` script (plus dev auto-seed option for `memory://`) creating ready-to-test Wholesaler, Retailer, and Customer accounts.
- **Why We Chose This (Interview Answer):**
  > *"Anyone cloning the repo should be able to configure env vars from `.env.example`, boot both servers, and test the entire 3-tier supply chain in under two minutes without manually registering three accounts first."*

---

### D-09: Post-Quantum Cryptography (PQC) for Encryption & Token Signing
- **Problem:** Classical asymmetric algorithms (RSA, ECDSA/Ed25519, ECDH) are vulnerable to Shor's algorithm on future cryptographically relevant quantum computers, creating "Harvest Now, Decrypt Later" risk for stored order/payment metadata and forgeable tokens.
- **Options Considered:**
  1. **Option A — Classical TLS/HS256/RSA Only:** Standard HMAC-SHA256 JWTs and no PQC envelope encryption.
  2. **Option B — Pure-Python Educational PQC (`kyber-py` / `dilithium-py`):** Non-constant-time reference implementations (explicitly marked unsafe for production).
  3. **Option C — NIST-Standardized PQC via Compiled Bindings (`cryptography` / `pqcrypto`): ML-KEM-768 + AES-256-GCM & ML-DSA-65 *(Chosen)*:**
     - **Confidentiality (Encryption at Rest):** **ML-KEM-768 (NIST FIPS 203)** key encapsulation paired with **HKDF-SHA256** and **AES-256-GCM** authenticated encryption (`AESCipher`) to seal sensitive checkout/payment/order metadata envelopes.
     - **Authenticity (JWT & Order Receipts):** **ML-DSA-65 (NIST FIPS 204)** post-quantum digital signatures for signing/verifying JWT access tokens (`alg: ML-DSA-65`) and order integrity receipts.
     - **Passwords:** **bcrypt** (symmetric/hash-based password hashing, resistant to Shor's algorithm).
- **Why We Chose Option C (Interview Answer):**
  > *"RSA and ECC are broken by Shor's algorithm, so we adopted NIST's finalized 2024 PQC standards: **ML-KEM-768 (FIPS 203)** for key encapsulation combined with **AES-256-GCM** (which retains 128-bit post-quantum security even under Grover's algorithm) to encrypt sensitive transaction envelopes, and **ML-DSA-65 (FIPS 204)** to sign JWTs and order receipts. We avoided pure-Python educational PQC libraries because they aren't constant-time, and instead used compiled C/Rust-backed bindings."*
- **Trade-Off Accepted:** ML-DSA-65 signatures (~3.3 KB) and ML-KEM-768 ciphertexts (~1.1 KB) are larger than classical ECDSA/ECDH payloads, slightly increasing `Authorization` header and DB envelope sizes in exchange for quantum resistance.

---

## Decision Log History

| Date | Decision ID | Change | Author |
|------|-------------|--------|--------|
| 2026-12-04 | D-01 to D-08 | Initial decision options documented from codebase audit | Antigravity |
| 2026-12-04 | D-05 | Accepted Option B: Implement JWT authentication and role/ownership guards immediately | User / Antigravity |
| 2026-12-04 | D-01, D-02, D-04, D-06 | Finalized Vite + Tailwind v3, `mongomock-motor` + `MONGO_URL` support, Dual checkout, and New & Better UI redesign | User / Antigravity |
| 2026-12-04 | D-03, D-07, D-08 | Adopted recommended options for Python `.venv`, full bug-fix scope, and repo hygiene/seeding | Antigravity |
| 2026-12-04 | All | Reformatted `decision.md` into an interview-ready ADR with trade-offs and spoken explanations | Antigravity |
| 2026-12-04 | D-09 | Added Post-Quantum Cryptography (ML-KEM-768 + AES-256-GCM encryption & ML-DSA-65 JWT/receipt signing) and reorganized `OOPS_LAST_FINAL/` to root | User / Antigravity |
