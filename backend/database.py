import os
import json
import sqlite3
import uuid
import threading
from datetime import datetime, timezone
from dotenv import load_dotenv

load_dotenv()

MONGO_URI = os.getenv("MONGO_URI", "mongodb://localhost:27017").strip()
MONGO_DB_NAME = os.getenv("MONGO_DB_NAME", "shield_agent_db").strip()
SQLITE_DB_PATH = os.getenv("SHIELD_SQLITE_PATH") or os.path.join(
    os.path.dirname(__file__), "shield_agent.db"
)
FALLBACK_JSON_PATH = os.getenv("SHIELD_DATA_FILE") or os.path.join(
    os.path.dirname(__file__), "shield_db_fallback.json"
)

# Guard SQLite writes across FastAPI's sync thread-pool.
_STORE_LOCK = threading.RLock()
_MONGO_CLIENT = None
_MONGO_DB = None
_SQLITE_READY = False
_DB_STATUS = {
    "engine": "uninitialized",
    "reachable": False,
    "database": "",
    "checked_at": None,
    "error": None,
}

COLLECTION_NAMES = ("users", "projects", "evaluations", "chats")


def _matches(item: dict, query: dict) -> bool:
    return all(item.get(k) == v for k, v in query.items())


def _connect_sqlite() -> sqlite3.Connection:
    parent = os.path.dirname(os.path.abspath(SQLITE_DB_PATH))
    if parent:
        os.makedirs(parent, exist_ok=True)
    conn = sqlite3.connect(SQLITE_DB_PATH, timeout=15.0, check_same_thread=False)
    conn.execute("PRAGMA journal_mode=WAL;")
    conn.execute("PRAGMA synchronous=NORMAL;")
    return conn


def _init_sqlite_schema_and_migrate() -> None:
    """Creates the SQLite schema, verifies reachability with SELECT 1, and imports legacy JSON data once."""
    global _SQLITE_READY
    with _STORE_LOCK:
        conn = _connect_sqlite()
        try:
            conn.execute(
                """
                CREATE TABLE IF NOT EXISTS shield_documents (
                    collection TEXT NOT NULL,
                    doc_id TEXT NOT NULL,
                    payload TEXT NOT NULL,
                    updated_at TEXT NOT NULL,
                    PRIMARY KEY (collection, doc_id)
                )
                """
            )
            conn.execute("SELECT 1").fetchone()

            # One-time migration from legacy shield_db_fallback.json if SQLite is empty
            row_count = conn.execute("SELECT COUNT(*) FROM shield_documents").fetchone()[0]
            if row_count == 0 and os.path.isfile(FALLBACK_JSON_PATH):
                try:
                    with open(FALLBACK_JSON_PATH, "r", encoding="utf-8") as f:
                        legacy = json.load(f)
                    if isinstance(legacy, dict):
                        now_iso = datetime.now(timezone.utc).isoformat()
                        for col_name, items in legacy.items():
                            if not isinstance(items, list):
                                continue
                            for item in items:
                                if not isinstance(item, dict):
                                    continue
                                doc = dict(item)
                                doc_id = str(doc.get("id") or doc.get("_id") or uuid.uuid4().hex[:8])
                                doc["id"] = doc_id
                                doc["_id"] = doc_id
                                conn.execute(
                                    """
                                    INSERT OR REPLACE INTO shield_documents (collection, doc_id, payload, updated_at)
                                    VALUES (?, ?, ?, ?)
                                    """,
                                    (col_name, doc_id, json.dumps(doc, default=str), now_iso),
                                )
                except Exception as exc:
                    print(f"[SHIELD DB] Legacy JSON migration warning: {exc}")

            conn.commit()
            _SQLITE_READY = True
        finally:
            conn.close()


class ResilientCollection:
    """
    Uses PyMongo MongoDB when MongoDB (local or Atlas) is reachable,
    and automatically uses a verified SQLite database (backend/shield_agent.db)
    when MongoDB is unavailable so the app always has reliable persistent storage.
    """

    def __init__(self, name: str, mongo_db=None):
        self.name = name
        self.mongo_db = mongo_db

    def _use_mongo(self) -> bool:
        return self.mongo_db is not None

    def _sqlite_all(self) -> list:
        with _STORE_LOCK:
            if not _SQLITE_READY:
                _init_sqlite_schema_and_migrate()
            conn = _connect_sqlite()
            try:
                rows = conn.execute(
                    "SELECT payload FROM shield_documents WHERE collection = ? ORDER BY rowid ASC",
                    (self.name,),
                ).fetchall()
                out = []
                for (raw,) in rows:
                    try:
                        out.append(json.loads(raw))
                    except Exception:
                        continue
                return out
            finally:
                conn.close()

    def find(self, query: dict = None) -> list:
        query = query or {}
        if self._use_mongo():
            try:
                docs = list(self.mongo_db[self.name].find(query))
                for d in docs:
                    d["_id"] = str(d["_id"])
                return docs
            except Exception:
                pass
        items = self._sqlite_all()
        return [item for item in items if _matches(item, query)]

    def find_one(self, query: dict) -> dict | None:
        if self._use_mongo():
            try:
                doc = self.mongo_db[self.name].find_one(query)
                if doc:
                    doc["_id"] = str(doc["_id"])
                return doc
            except Exception:
                pass
        matches = self.find(query)
        return matches[0] if matches else None

    def insert_one(self, doc: dict) -> dict:
        doc = dict(doc)
        if "id" not in doc:
            doc["id"] = str(uuid.uuid4())[:8]
        if "created_at" not in doc:
            doc["created_at"] = datetime.now(timezone.utc).isoformat()
        if self._use_mongo():
            try:
                res = self.mongo_db[self.name].insert_one(dict(doc))
                doc["_id"] = str(res.inserted_id)
                return doc
            except Exception:
                pass
        with _STORE_LOCK:
            if not _SQLITE_READY:
                _init_sqlite_schema_and_migrate()
            doc_id = str(doc["id"])
            doc["_id"] = doc_id
            now_iso = datetime.now(timezone.utc).isoformat()
            conn = _connect_sqlite()
            try:
                conn.execute(
                    """
                    INSERT OR REPLACE INTO shield_documents (collection, doc_id, payload, updated_at)
                    VALUES (?, ?, ?, ?)
                    """,
                    (self.name, doc_id, json.dumps(doc, default=str), now_iso),
                )
                conn.commit()
            finally:
                conn.close()
        return doc

    def update_one(self, query: dict, update_fields: dict) -> dict | None:
        update_fields = {k: v for k, v in update_fields.items() if k != "_id"}
        if self._use_mongo():
            try:
                self.mongo_db[self.name].update_one(query, {"$set": update_fields})
                return self.find_one(query)
            except Exception:
                pass
        with _STORE_LOCK:
            if not _SQLITE_READY:
                _init_sqlite_schema_and_migrate()
            conn = _connect_sqlite()
            try:
                rows = conn.execute(
                    "SELECT doc_id, payload FROM shield_documents WHERE collection = ? ORDER BY rowid ASC",
                    (self.name,),
                ).fetchall()
                updated = None
                now_iso = datetime.now(timezone.utc).isoformat()
                for doc_id, raw in rows:
                    try:
                        item = json.loads(raw)
                    except Exception:
                        continue
                    if _matches(item, query):
                        item.update(update_fields)
                        item["id"] = str(item.get("id") or doc_id)
                        item["_id"] = item["id"]
                        conn.execute(
                            """
                            UPDATE shield_documents
                            SET doc_id = ?, payload = ?, updated_at = ?
                            WHERE collection = ? AND doc_id = ?
                            """,
                            (item["id"], json.dumps(item, default=str), now_iso, self.name, doc_id),
                        )
                        conn.commit()
                        updated = item
                        break
                return updated
            finally:
                conn.close()

    def delete_one(self, query: dict) -> bool:
        if self._use_mongo():
            try:
                res = self.mongo_db[self.name].delete_one(query)
                return res.deleted_count > 0
            except Exception:
                pass
        with _STORE_LOCK:
            if not _SQLITE_READY:
                _init_sqlite_schema_and_migrate()
            conn = _connect_sqlite()
            try:
                rows = conn.execute(
                    "SELECT doc_id, payload FROM shield_documents WHERE collection = ? ORDER BY rowid ASC",
                    (self.name,),
                ).fetchall()
                for doc_id, raw in rows:
                    try:
                        item = json.loads(raw)
                    except Exception:
                        continue
                    if _matches(item, query):
                        conn.execute(
                            "DELETE FROM shield_documents WHERE collection = ? AND doc_id = ?",
                            (self.name, doc_id),
                        )
                        conn.commit()
                        return True
                return False
            finally:
                conn.close()

    def delete_many(self, query: dict) -> int:
        if self._use_mongo():
            try:
                res = self.mongo_db[self.name].delete_many(query)
                return res.deleted_count
            except Exception:
                pass
        with _STORE_LOCK:
            if not _SQLITE_READY:
                _init_sqlite_schema_and_migrate()
            conn = _connect_sqlite()
            try:
                rows = conn.execute(
                    "SELECT doc_id, payload FROM shield_documents WHERE collection = ?",
                    (self.name,),
                ).fetchall()
                to_delete = []
                for doc_id, raw in rows:
                    try:
                        item = json.loads(raw)
                    except Exception:
                        continue
                    if _matches(item, query):
                        to_delete.append(doc_id)
                for doc_id in to_delete:
                    conn.execute(
                        "DELETE FROM shield_documents WHERE collection = ? AND doc_id = ?",
                        (self.name, doc_id),
                    )
                if to_delete:
                    conn.commit()
                return len(to_delete)
            finally:
                conn.close()


_IS_REMOTE_MONGO = bool(
    MONGO_URI
    and not MONGO_URI.startswith("mongodb://localhost")
    and not MONGO_URI.startswith("mongodb://127.0.0.1")
)
USE_MONGO = os.getenv("SHIELD_USE_MONGO", "false").lower() == "true" or _IS_REMOTE_MONGO

db_collections: dict[str, ResilientCollection] = {
    name: ResilientCollection(name, None) for name in COLLECTION_NAMES
}


def initialize_and_verify_database(force: bool = False) -> dict:
    """
    Initializes the database connection on backend startup and confirms that
    MongoDB (primary) or SQLite (local persistent fallback) is reachable before serving requests.
    """
    global _MONGO_CLIENT, _MONGO_DB, _DB_STATUS
    if not force and _DB_STATUS.get("reachable"):
        live = check_database_health()
        if live.get("reachable"):
            return live
    now_iso = datetime.now(timezone.utc).isoformat()
    mongo_db = None
    mongo_error = None

    if USE_MONGO:
        try:
            from pymongo import MongoClient
            timeout_ms = 5000 if _IS_REMOTE_MONGO else 1500
            client = MongoClient(MONGO_URI, serverSelectionTimeoutMS=timeout_ms)
            client.admin.command("ping")
            _MONGO_CLIENT = client
            mongo_db = client[MONGO_DB_NAME]
            _MONGO_DB = mongo_db
            for col in db_collections.values():
                col.mongo_db = mongo_db
            _DB_STATUS = {
                "engine": "mongodb",
                "reachable": True,
                "database": MONGO_DB_NAME,
                "checked_at": now_iso,
                "error": None,
            }
            print(f"[SHIELD DB] Verified MongoDB connection ('{MONGO_DB_NAME}').")
            return dict(_DB_STATUS)
        except Exception as exc:
            mongo_error = f"{type(exc).__name__}"
            _MONGO_DB = None

    # Fallback to verified SQLite database
    try:
        _init_sqlite_schema_and_migrate()
        for col in db_collections.values():
            col.mongo_db = None
        _DB_STATUS = {
            "engine": "sqlite",
            "reachable": True,
            "database": os.path.basename(SQLITE_DB_PATH),
            "checked_at": now_iso,
            "error": None,
        }
        if mongo_error:
            print(
                f"[SHIELD DB] MongoDB not reachable ({mongo_error}); "
                f"initialized & verified SQLite database at '{SQLITE_DB_PATH}'."
            )
        else:
            print(f"[SHIELD DB] Initialized & verified SQLite database at '{SQLITE_DB_PATH}'.")
        return dict(_DB_STATUS)
    except Exception as exc:
        _DB_STATUS = {
            "engine": "none",
            "reachable": False,
            "database": "",
            "checked_at": now_iso,
            "error": str(exc),
        }
        raise RuntimeError(f"Database initialization failed (neither MongoDB nor SQLite reachable): {exc}") from exc


def check_database_health() -> dict:
    """Runs a live reachability probe against the active database engine (MongoDB ping or SQLite SELECT 1)."""
    now_iso = datetime.now(timezone.utc).isoformat()
    if _MONGO_CLIENT is not None and _MONGO_DB is not None:
        try:
            _MONGO_CLIENT.admin.command("ping")
            return {
                "engine": "mongodb",
                "reachable": True,
                "database": MONGO_DB_NAME,
                "checked_at": now_iso,
            }
        except Exception as exc:
            return {
                "engine": "mongodb",
                "reachable": False,
                "database": MONGO_DB_NAME,
                "checked_at": now_iso,
                "error": type(exc).__name__,
            }
    try:
        conn = _connect_sqlite()
        try:
            conn.execute("SELECT 1").fetchone()
        finally:
            conn.close()
        return {
            "engine": "sqlite",
            "reachable": True,
            "database": os.path.basename(SQLITE_DB_PATH),
            "checked_at": now_iso,
        }
    except Exception as exc:
        return {
            "engine": "sqlite",
            "reachable": False,
            "database": os.path.basename(SQLITE_DB_PATH),
            "checked_at": now_iso,
            "error": str(exc),
        }


# Ensure collections are initialized if imported outside lifespan (e.g., direct CLI scripts/tests)
initialize_and_verify_database()
