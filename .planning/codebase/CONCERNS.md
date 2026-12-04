# Codebase Concerns & Fixes Scoped

1. Missing `package.json`, bundler config, Tailwind config, `.env` files, and Python `.venv`.
2. `server.py`: `modified_count == 0` false 404s, client-trusted checkout pricing, multi-retailer cart loss, webhook vs polling race condition, `allow_origins=['*']` with `allow_credentials=True`, missing JWT/role guards.
3. `RetailerDashboard.jsx`: non-atomic 2-request purchase, missing wholesaler stock refresh, uncontrolled Edit Dialog inside `.map()`.
4. `public/index.html`: Emergent/rrweb/PostHog telemetry scripts.
5. Cryptography upgrade: Add NIST Post-Quantum Cryptography (`ML-KEM-768` + `AES-256-GCM` & `ML-DSA-65`).
