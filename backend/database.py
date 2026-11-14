import os
import json
import uuid
import threading
from datetime import datetime, timezone
from dotenv import load_dotenv

load_dotenv()

MONGO_URI = os.getenv("MONGO_URI", "mongodb://localhost:27017")
MONGO_DB_NAME = os.getenv("MONGO_DB_NAME", "shield_agent_db")
FALLBACK_JSON_PATH = os.path.join(os.path.dirname(__file__), "shield_db_fallback.json")

# FastAPI runs sync endpoints in a thread-pool, so the JSON fallback store is guarded by a lock.
_STORE_LOCK = threading.RLock()


def _matches(item: dict, query: dict) -> bool:
    return all(item.get(k) == v for k, v in query.items())


class ResilientCollection:
    """
    Uses PyMongo MongoDB collection when MongoDB is running locally or on Atlas,
    and transparently falls back to a local JSON store if MongoDB isn't reachable yet
    so the app works out-of-the-box and syncs cleanly with MongoDB Compass.
    """

    def __init__(self, name: str, mongo_db):
        self.name = name
        self.mongo_db = mongo_db

    def _use_mongo(self) -> bool:
        return self.mongo_db is not None

    def _read_store(self) -> dict:
        if not os.path.exists(FALLBACK_JSON_PATH):
            return {}
        try:
            with open(FALLBACK_JSON_PATH, "r", encoding="utf-8") as f:
                return json.load(f)
        except Exception:
            return {}

    def _write_store(self, data: dict):
        import time
        serialized = json.dumps(data, indent=2, default=str)
        if os.path.exists(FALLBACK_JSON_PATH):
            try:
                with open(FALLBACK_JSON_PATH, "r", encoding="utf-8") as existing_f:
                    if existing_f.read() == serialized:
                        return
            except Exception:
                pass
        tmp_path = FALLBACK_JSON_PATH + ".tmp"
        for attempt in range(3):
            try:
                with open(tmp_path, "w", encoding="utf-8") as f:
                    f.write(serialized)
                os.replace(tmp_path, FALLBACK_JSON_PATH)
                return
            except PermissionError:
                time.sleep(0.05 * (attempt + 1))
        try:
            with open(FALLBACK_JSON_PATH, "w", encoding="utf-8") as f:
                f.write(serialized)
        except Exception:
            pass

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
        with _STORE_LOCK:
            store = self._read_store()
        items = store.get(self.name, [])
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
            store = self._read_store()
            col = store.get(self.name, [])
            doc["_id"] = doc["id"]
            col.append(doc)
            store[self.name] = col
            self._write_store(store)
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
            store = self._read_store()
            col = store.get(self.name, [])
            updated = None
            for idx, item in enumerate(col):
                if _matches(item, query):
                    col[idx].update(update_fields)
                    updated = col[idx]
                    break
            store[self.name] = col
            self._write_store(store)
        return updated

    def delete_one(self, query: dict) -> bool:
        if self._use_mongo():
            try:
                res = self.mongo_db[self.name].delete_one(query)
                return res.deleted_count > 0
            except Exception:
                pass
        with _STORE_LOCK:
            store = self._read_store()
            col = store.get(self.name, [])
            deleted = False
            new_col = []
            for item in col:
                if not deleted and _matches(item, query):
                    deleted = True
                    continue
                new_col.append(item)
            store[self.name] = new_col
            self._write_store(store)
        return deleted

    def delete_many(self, query: dict) -> int:
        if self._use_mongo():
            try:
                res = self.mongo_db[self.name].delete_many(query)
                return res.deleted_count
            except Exception:
                pass
        with _STORE_LOCK:
            store = self._read_store()
            col = store.get(self.name, [])
            new_col = [item for item in col if not _matches(item, query)]
            removed = len(col) - len(new_col)
            store[self.name] = new_col
            self._write_store(store)
        return removed


USE_MONGO = os.getenv("SHIELD_USE_MONGO", "false").lower() == "true"


def init_database():
    mongo_db = None
    if USE_MONGO:
        try:
            from pymongo import MongoClient
            client = MongoClient(MONGO_URI, serverSelectionTimeoutMS=1500)
            client.admin.command("ping")
            mongo_db = client[MONGO_DB_NAME]
            print(f"[SHIELD DB] Connected to MongoDB at {MONGO_URI} ({MONGO_DB_NAME})")
        except Exception:
            print("[SHIELD DB] MongoDB daemon not detected on port 27017; using resilient local JSON collection store.")
    else:
        print("[SHIELD DB] Using resilient local JSON collection store.")

    return {
        "users": ResilientCollection("users", mongo_db),
        "projects": ResilientCollection("projects", mongo_db),
        "evaluations": ResilientCollection("evaluations", mongo_db),
        "chats": ResilientCollection("chats", mongo_db),
    }


db_collections = init_database()
