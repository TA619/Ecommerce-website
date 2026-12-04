# Supply Chain E-Commerce Platform

## What This Is

A 3-tier Supply Chain & E-Commerce platform connecting **Wholesalers**, **Retailers**, and **Customers** across cities. Wholesalers publish wholesale catalogs and fulfill retailer bulk orders; Retailers purchase wholesale inventory, set retail margins, and fulfill customer orders; Customers filter local/cross-city retail listings and check out through a dual-mode payment flow protected by Post-Quantum Cryptography.

## Core Value

End-to-end 3-role supply chain commerce (Wholesaler → Retailer → Customer) with atomic inventory integrity, stateless post-quantum JWT authentication, and zero-friction local execution.

## Requirements

### Validated

(None yet — completing recovery milestone to validate)

### Active

- [ ] **ENV-01**: Reorganized repository layout (`backend/`, `frontend/`, `decision.md`, `.gitignore`, `.env.example`)
- [ ] **DB-01**: Config-driven MongoDB client supporting zero-setup `mongomock-motor` (`memory://`) and real MongoDB/Atlas via `MONGO_URL`, plus reproducible `seed.py`
- [ ] **PQC-01**: NIST FIPS 203 (`ML-KEM-768`) + `AES-256-GCM` hybrid post-quantum encryption for sensitive transaction/order metadata envelopes
- [ ] **PQC-02**: NIST FIPS 204 (`ML-DSA-65`) post-quantum digital signatures for JWT access tokens and order integrity receipts
- [ ] **AUTH-01**: Role-based JWT authentication (`wholesaler`, `retailer`, `customer`), `GET /api/auth/me`, and strict ownership checks on all protected routes
- [ ] **FLOW-01**: Atomic retailer purchase + inventory upsert, `matched_count` PUT fixes, server-authoritative pricing, multi-retailer cart splitting, idempotent order fulfillment, and order status progression
- [ ] **PAY-01**: Dual-mode customer checkout (Stripe Test Mode + Local Mock/COD instant checkout)
- [ ] **UI-01**: Vite + Tailwind CSS v3 frontend with Emergent/PostHog/rrweb telemetry removed and a redesigned, modern, responsive UI across Auth and all 3 role dashboards
- [ ] **VER-01**: Automated `pytest` suite, clean `vite build`, live end-to-end browser verification, and sequential clean Git commits pushed to GitHub

### Out of Scope

- Production Kubernetes/Docker Swarm deployment manifests — out of scope for local recovery milestone
- Legacy CRA/CRACO Webpack build pipeline — replaced by Vite (`D-01`)

## Context

- Brownfield recovery of `OOPS_LAST_FINAL/` exported from an Emergent environment.
- Engineering decisions and interview rationales are recorded in `decision.md` (`D-01` through `D-09`).
- Target runtime: Windows with Python `3.14.2` and Node `v24.18.0`.

## Constraints

- **Security**: Post-quantum cryptography (ML-KEM-768 + ML-DSA-65) and JWT Bearer auth (`D-05`, `D-09`).
- **Tooling**: Vite + Tailwind CSS v3 for Node 24 compatibility (`D-01`).
- **Database**: `mongomock-motor` default (`memory://`) with seamless `MONGO_URL` switch (`D-02`).

## Key Decisions

| Decision | Rationale | Outcome |
|----------|-----------|---------|
| Vite + Tailwind CSS v3 (`D-01`) | CRA breaks/deprecates on Node 24; Vite gives fast HMR and `/api` proxy | Accepted |
| `mongomock-motor` + `MONGO_URL` (`D-02`) | Zero-setup local dev with exact async Motor API | Accepted |
| Dual Checkout (`D-04`) | Allows offline E2E checkout while keeping Stripe Test Mode | Accepted |
| JWT + Role Guards (`D-05`) | Prevents IDOR spoofing of `wholesaler_id` / `retailer_id` / `customer_id` | Accepted |
| New UI + Telemetry Removal (`D-06`) | Strips external trackers and upgrades UX, modals, and order controls | Accepted |
| PQC ML-KEM-768 + ML-DSA-65 (`D-09`) | Quantum-resistant data-at-rest envelopes and JWT/receipt signatures | Accepted |

---
*Last updated: 2026-12-04 after GSD initialization*
