# Requirements: Supply Chain E-Commerce Recovery

**Defined:** 2026-12-04
**Core Value:** End-to-end 3-role supply chain commerce with atomic inventory integrity, post-quantum JWT/encryption security, and a modern Vite + Tailwind UI.

## v1 Requirements

### Environment & Repository
- [ ] **ENV-01**: Clean root structure (`backend/`, `frontend/`, `decision.md`, `README.md`, `.gitignore`)
- [ ] **ENV-02**: Isolated Python `.venv` with minimal Python 3.14–compatible `requirements.txt` and `.env.example` templates
- [ ] **DB-01**: Config-driven DB factory (`mongomock-motor` for `memory://`, `AsyncIOMotorClient` for `mongodb://`/`mongodb+srv://`) + `seed.py`

### Post-Quantum Security & Auth
- [ ] **PQC-01**: `ML-KEM-768` (FIPS 203) + `HKDF-SHA256` + `AES-256-GCM` encryption/decryption of sensitive order/payment envelopes
- [ ] **PQC-02**: `ML-DSA-65` (FIPS 204) signing & verification for JWT access tokens and order receipts
- [ ] **AUTH-01**: `/api/auth/register`, `/api/auth/login`, `/api/auth/me` with `bcrypt` password hashing and `HTTPBearer` role/ownership enforcement

### Core Commerce & Bug Fixes
- [ ] **FLOW-01**: Fix `matched_count == 0` checks on all `PUT` routes
- [ ] **FLOW-02**: Atomic `POST /api/retailer/purchase` updating wholesaler stock, order record, and retailer inventory together
- [ ] **FLOW-03**: Server-authoritative checkout pricing, stock validation, multi-retailer order splitting, and idempotent fulfillment across webhook & polling
- [ ] **FLOW-04**: Order status update endpoints (`confirmed` -> `shipped` -> `delivered` / `cancelled`) with seller ownership enforcement
- [ ] **PAY-01**: Dual-mode checkout supporting both Stripe Test Mode and Local Instant/COD Mock Checkout

### Frontend & UI Redesign
- [ ] **UI-01**: Vite + Tailwind CSS v3 build setup with Emergent/PostHog/rrweb telemetry removed and unused shadcn bloat pruned
- [ ] **UI-02**: Axios client with automatic `Authorization: Bearer` header and `401` auto-logout
- [ ] **UI-03**: Redesigned `AuthPage`, `WholesalerDashboard`, `RetailerDashboard`, and `CustomerDashboard` with controlled modals, order-status controls, PQC security status indicator, and dual-mode cart drawer

### Verification & Git Hygiene
- [ ] **VER-01**: `pytest` suite passing for PQC, JWT auth, RBAC, and full commerce flows
- [ ] **VER-02**: Clean `npm run build` and live browser E2E verification across all 3 roles
- [ ] **GIT-01**: Sequential, logical commits pushed cleanly to `origin/main`

## Traceability

| Requirement | Phase | Status |
|-------------|-------|--------|
| ENV-01, ENV-02, DB-01 | Phase 1 | In Progress |
| PQC-01, PQC-02, AUTH-01 | Phase 2 | Pending |
| FLOW-01, FLOW-02, FLOW-03, FLOW-04, PAY-01, VER-01 | Phase 3 | Pending |
| UI-01, UI-02, UI-03 | Phase 4 | Pending |
| VER-02, GIT-01 | Phase 5 | Pending |

**Coverage:**
- v1 requirements: 17 total
- Mapped to phases: 17
- Unmapped: 0
