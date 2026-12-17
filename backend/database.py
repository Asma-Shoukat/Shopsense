"""MongoDB connection logic (kept separate from the rest of the app)."""
from pymongo import ASCENDING, MongoClient
from pymongo.database import Database

import config

_client: MongoClient | None = None


def get_client() -> MongoClient:
    global _client
    if _client is None:
        _client = MongoClient(config.MONGO_URI, serverSelectionTimeoutMS=5000)
    return _client


def get_db() -> Database:
    """FastAPI dependency that returns the database object."""
    return get_client()[config.MONGO_DB_NAME]


def init_db(db: Database) -> None:
    """Create indexes. Safe to call many times."""
    db.users.create_index([("email", ASCENDING)], unique=True)
    db.predictions.create_index([("user_id", ASCENDING), ("created_at", -1)])
    db.metrics.create_index([("model_name", ASCENDING)], unique=True)
