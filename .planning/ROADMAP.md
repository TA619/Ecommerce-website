# Roadmap: Supply Chain E-Commerce Recovery & PQC Hardening

## Overview

Recover, secure, and modernize the 3-tier Supply Chain E-Commerce platform across 5 structured phases: first establishing clean repo layout, Python `.venv`, and DB abstraction; then integrating NIST Post-Quantum Cryptography (`ML-KEM-768` + `ML-DSA-65`) and JWT RBAC; then fixing core backend commerce/checkout bugs with a full `pytest` suite; then rebuilding the frontend on Vite + Tailwind v3 with a modern UI; and finally running E2E browser verification and pushing sequential clean commits to GitHub.

## Phases

- [x] **Phase 1: Repo Hygiene, Python Environment & DB Layer** - Organize root layout, `.gitignore`, `.venv`, clean `requirements.txt`, `config.py`, `db.py` (`mongomock-motor` + `MONGO_URL`), and `seed.py`.
- [x] **Phase 2: Post-Quantum Cryptography & JWT Auth** - Implement `ML-KEM-768` + `AES-256-GCM` envelope encryption, `ML-DSA-65` JWT & receipt signing, and role/ownership guards.
- [x] **Phase 3: Backend Logic Fixes, Dual Checkout & API Tests** - Fix `matched_count`, atomic retailer purchase, server-side checkout pricing/splitting, idempotent fulfillment, and pass `pytest`.
- [x] **Phase 4: Vite Migration & Modern UI Redesign** - Configure Vite + Tailwind v3, strip telemetry, wire JWT Axios client, and rebuild Auth + all 3 role dashboards.
- [x] **Phase 5: E2E Verification, Documentation & GitHub Push** - Verify live app flows in browser, update `README.md`, and push clean sequential commits to `origin/main`.

## Phase Details

### Phase 1: Repo Hygiene, Python Environment & DB Layer
**Goal**: Clean repo structure, reproducible Python 3.14 environment, and zero-setup MongoDB abstraction.
**Depends on**: Nothing (first phase)
**Requirements**: ENV-01, ENV-02, DB-01
**Success Criteria**:
  1. Root contains `backend/`, `frontend/`, `decision.md`, `README.md`, `.gitignore`, `.planning/`.
  2. `backend/.venv` installs cleanly with zero errors on Python 3.14.2.
  3. `db.py` connects seamlessly to `mongomock-motor` (`memory://`) or real MongoDB via `MONGO_URL`, and `seed.py` populates demo accounts/products.
**Plans**: 1 plan (`01-01`)

### Phase 2: Post-Quantum Cryptography & JWT Auth
**Goal**: Quantum-resistant encryption and stateless JWT authentication with role/ownership enforcement.
**Depends on**: Phase 1
**Requirements**: PQC-01, PQC-02, AUTH-01
**Success Criteria**:
  1. `ML-KEM-768` + `AES-256-GCM` encrypts and decrypts sensitive checkout/order metadata envelopes.
  2. `ML-DSA-65` signs and verifies JWT access tokens and order receipts; tampered tokens fail with `401`.
  3. Protected routes derive user ID from the verified JWT and reject unauthorized roles (`403`).
**Plans**: 1 plan (`02-01`)

### Phase 3: Backend Logic Fixes, Dual Checkout & API Tests
**Goal**: Bug-free supply chain state transitions, dual-mode checkout, and automated backend tests.
**Depends on**: Phase 2
**Requirements**: FLOW-01, FLOW-02, FLOW-03, FLOW-04, PAY-01, VER-01
**Success Criteria**:
  1. Unchanged `PUT` updates return `200`, not `404`.
  2. Retailer purchase atomically decrements wholesaler stock, records the purchase order, and upserts retailer inventory.
  3. Customer checkout validates stock, computes server-side prices, splits multi-retailer carts, and supports both Instant Mock/COD and Stripe Test Mode.
  4. `pytest` passes all unit & integration tests.
**Plans**: 1 plan (`03-01`)

### Phase 4: Vite Migration & Modern UI Redesign
**Goal**: Fast, telemetry-free Vite + Tailwind v3 frontend with a cohesive, modern UI across all roles.
**Depends on**: Phase 3
**Requirements**: UI-01, UI-02, UI-03
**Success Criteria**:
  1. `npm run build` succeeds cleanly with zero Emergent/PostHog/rrweb scripts.
  2. Axios interceptor sends PQC JWT Bearer tokens and handles `401` logouts.
  3. Auth page and Wholesaler, Retailer, and Customer dashboards render cleanly with controlled modals, order status progression, dual checkout, and PQC badge.
**Plans**: 1 plan (`04-01`)

### Phase 5: E2E Verification, Documentation & GitHub Push
**Goal**: Verified full-stack running app, updated documentation, and sequential clean Git history on GitHub.
**Depends on**: Phase 4
**Requirements**: VER-02, GIT-01
**Success Criteria**:
  1. Live backend + frontend pass browser E2E verification across Wholesaler, Retailer, and Customer flows.
  2. `README.md` documents architecture, PQC design, and setup commands.
  3. Sequential clean commits are pushed to `origin/main`.
**Plans**: 1 plan (`05-01`)

## Progress

| Phase | Plans Complete | Status | Completed |
|-------|----------------|--------|-----------|
| 1. Repo Hygiene, Python Environment & DB Layer | 1/1 | Complete | 2026-12-04 |
| 2. Post-Quantum Cryptography & JWT Auth | 1/1 | Complete | 2026-12-04 |
| 3. Backend Logic Fixes, Dual Checkout & API Tests | 1/1 | Complete | 2026-12-04 |
| 4. Vite Migration & Modern UI Redesign | 1/1 | Complete | 2026-12-04 |
| 5. E2E Verification, Documentation & GitHub Push | 1/1 | Complete | 2026-12-04 |
