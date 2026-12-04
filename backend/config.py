"""Application configuration loaded from backend/.env."""

from dataclasses import dataclass
from pathlib import Path
import os
from dotenv import load_dotenv

BACKEND_DIR = Path(__file__).resolve().parent
load_dotenv(BACKEND_DIR / ".env")


@dataclass(frozen=True)
class Settings:
    mongo_url: str
    db_name: str
    cors_origins: list[str]
    jwt_expire_minutes: int
    pqc_key_dir: Path
    payment_mode: str
    stripe_api_key: str
    stripe_webhook_secret: str
    seed_on_memory_start: bool

    @property
    def is_memory_db(self) -> bool:
        return self.mongo_url.startswith("memory://")


def load_settings() -> Settings:
    raw_origins = os.environ.get(
        "CORS_ORIGINS", "http://localhost:5173,http://127.0.0.1:5173"
    )
    cors_origins = [origin.strip() for origin in raw_origins.split(",") if origin.strip()]

    key_dir_raw = os.environ.get("PQC_KEY_DIR", ".keys")
    key_dir = Path(key_dir_raw)
    if not key_dir.is_absolute():
        key_dir = BACKEND_DIR / key_dir

    return Settings(
        mongo_url=os.environ.get("MONGO_URL", "memory://"),
        db_name=os.environ.get("DB_NAME", "supply_chain_db"),
        cors_origins=cors_origins,
        jwt_expire_minutes=int(os.environ.get("JWT_EXPIRE_MINUTES", "1440")),
        pqc_key_dir=key_dir,
        payment_mode=os.environ.get("PAYMENT_MODE", "dual").lower(),
        stripe_api_key=os.environ.get("STRIPE_API_KEY", ""),
        stripe_webhook_secret=os.environ.get("STRIPE_WEBHOOK_SECRET", ""),
        seed_on_memory_start=os.environ.get("SEED_ON_MEMORY_START", "true").lower()
        in {"1", "true", "yes"},
    )


settings = load_settings()
