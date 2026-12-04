"""Database client abstraction supporting mongomock-motor (dev) and Motor (MongoDB)."""

from typing import Any, Optional
from motor.motor_asyncio import AsyncIOMotorClient
from mongomock_motor import AsyncMongoMockClient

from config import settings

_client: Optional[Any] = None


def get_client() -> Any:
    """Return a singleton async MongoDB client based on MONGO_URL."""
    global _client
    if _client is None:
        if settings.is_memory_db:
            _client = AsyncMongoMockClient()
        else:
            _client = AsyncIOMotorClient(settings.mongo_url)
    return _client


def get_db() -> Any:
    """Return the configured application database handle."""
    return get_client()[settings.db_name]


def reset_memory_client() -> None:
    """Reset the in-memory client (used by automated tests)."""
    global _client
    _client = None


async def ping_db() -> str:
    """Verify database connectivity and return active backend mode."""
    db = get_db()
    if settings.is_memory_db:
        await db.users.count_documents({})
        return "mongomock-motor"
    await get_client().admin.command("ping")
    return "mongodb"


def close_db() -> None:
    """Close database client on application shutdown."""
    global _client
    if _client is not None and not settings.is_memory_db:
        _client.close()
    _client = None
