"""
Sandesh AI - Dual Persistence Store (MongoDB Atlas Cloud + SQLite Fallback)
===========================================================================

Automatically connects to MongoDB Atlas when MONGODB_URI is configured.
Falls back seamlessly to local SQLite (sandesh.db) for zero-secret local dev.
"""

import os
import json
import sqlite3
from datetime import datetime, timedelta
from typing import Optional, List, Dict, Any

try:
    from dotenv import load_dotenv
    load_dotenv()
except ImportError:
    pass

try:
    from pymongo import MongoClient, DESCENDING
    PYMONGO_AVAILABLE = True
except ImportError:
    MongoClient = None
    DESCENDING = -1
    PYMONGO_AVAILABLE = False


class SandeshStore:
    def __init__(self):
        self.mongodb_uri = os.getenv("MONGODB_URI", "").strip()
        self.use_mongo = False
        self.mongo_db = None
        self.conn = None

        if self.mongodb_uri and PYMONGO_AVAILABLE:
            try:
                client = MongoClient(self.mongodb_uri, serverSelectionTimeoutMS=5000)
                client.admin.command("ping")
                self.mongo_db = client.get_default_database() if client.get_default_database() is not None else client["sandesh_ai"]
                self.use_mongo = True
                print("✓ Connected to MongoDB Cloud (Atlas)")
            except Exception as e:
                print(f"Warning: MongoDB connection failed ({e}), falling back to SQLite.")
                self.use_mongo = False

        if not self.use_mongo:
            db_path = os.path.join(os.path.dirname(os.path.abspath(__file__)), "sandesh.db")
            self.conn = sqlite3.connect(db_path, check_same_thread=False)
            self.conn.row_factory = sqlite3.Row
            self._init_sqlite_tables()
            print(f"✓ Using local SQLite store at {db_path}")

        self.seed_demo_data()

    def _init_sqlite_tables(self):
        self.conn.execute("""
        CREATE TABLE IF NOT EXISTS sessions (
            session_id TEXT PRIMARY KEY,
            in_token TEXT UNIQUE,
            out_token TEXT UNIQUE,
            created_at TEXT,
            owner_handle TEXT,
            status TEXT DEFAULT 'active',
            expires_at TEXT,
            call_data TEXT
        )
        """)
        self.conn.execute("""
        CREATE TABLE IF NOT EXISTS owner_profile (
            handle TEXT PRIMARY KEY,
            name TEXT,
            context TEXT,
            languages TEXT DEFAULT '["English", "Kannada", "Hindi"]',
            created_at TEXT
        )
        """)
        self.conn.execute("""
        CREATE TABLE IF NOT EXISTS call_history (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            session_id TEXT,
            caller_name TEXT DEFAULT 'Caller',
            call_type TEXT DEFAULT 'inbound',
            tag TEXT DEFAULT 'General',
            caller_language TEXT DEFAULT 'en',
            transcript TEXT,
            summary TEXT,
            timestamp TEXT,
            duration INTEGER DEFAULT 0
        )
        """)
        self.conn.execute("""
        CREATE TABLE IF NOT EXISTS outbound_calls (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            session_id TEXT UNIQUE,
            recipient TEXT,
            directive TEXT,
            delivery_mode TEXT,
            scheduled_time TEXT,
            status TEXT DEFAULT 'Pending',
            created_at TEXT
        )
        """)
        self.conn.execute("""
        CREATE TABLE IF NOT EXISTS notifications (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            session_id TEXT,
            title TEXT,
            summary TEXT,
            tag TEXT DEFAULT 'General',
            call_type TEXT DEFAULT 'inbound',
            caller_name TEXT DEFAULT 'Caller',
            is_read INTEGER DEFAULT 0,
            created_at TEXT
        )
        """)
        self.conn.commit()

    def seed_demo_data(self):
        now = datetime.utcnow()
        if self.use_mongo:
            if not self.mongo_db["owner_profile"].find_one({"handle": "ganesh"}):
                self.mongo_db["owner_profile"].insert_one({
                    "handle": "ganesh",
                    "name": "Ganesh",
                    "context": "In college lab till 5:00 PM",
                    "languages": ["English", "Kannada", "Hindi"],
                    "created_at": now.isoformat(),
                })
            if self.mongo_db["call_history"].count_documents({}) == 0:
                self._insert_demo_calls_mongo(now)
        else:
            existing = self.conn.execute("SELECT * FROM owner_profile WHERE handle = ?", ("ganesh",)).fetchone()
            if not existing:
                self.conn.execute(
                    "INSERT INTO owner_profile (handle, name, context, languages, created_at) VALUES (?, ?, ?, ?, ?)",
                    ("ganesh", "Ganesh", "In college lab till 5:00 PM", json.dumps(["English", "Kannada", "Hindi"]), now.isoformat()),
                )
                self.conn.commit()
            hist_count = self.conn.execute("SELECT COUNT(*) FROM call_history").fetchone()[0]
            if hist_count == 0:
                self._insert_demo_calls_sqlite(now)

    def _demo_records(self, now: datetime) -> List[Dict[str, Any]]:
        return [
            {
                "session_id": "demo-urgent-01",
                "caller_name": "Delivery Partner • Main Gate",
                "call_type": "inbound",
                "tag": "Urgent",
                "caller_language": "hi",
                "transcript": [
                    {"sender": "Agent", "text": "Namaste, you have reached Sandesh assistant for Ganesh. How can I assist you right now?"},
                    {"sender": "Caller", "text": "Bhaiya courier package hai Blue Dart se. Main gate pe khada hoon security cabin ke paas."},
                    {"sender": "Agent", "text": "Noted. Ganesh has been notified with high priority."},
                ],
                "summary": "Waiting at the college main gate with an urgent Blue Dart parcel requiring signature before 3:45 PM.",
                "timestamp": (now - timedelta(minutes=25)).isoformat(),
                "duration": 42,
            },
            {
                "session_id": "demo-family-02",
                "caller_name": "Amma",
                "call_type": "inbound",
                "tag": "Family",
                "caller_language": "hi",
                "transcript": [
                    {"sender": "Caller", "text": "Beta Ganesh, lab pahunch gaye kya? Khana khaya theek se?"},
                    {"sender": "Agent", "text": "Namaste Amma ji, Ganesh abhi lab session mein hain. Kya main callback set kar doon?"},
                    {"sender": "Caller", "text": "Haan beta, bol do 5:15 baje call back kar le."},
                ],
                "summary": "Checked if you reached the robotics lab safely and had lunch. Agreed to a callback after lab ends at 5:15 PM.",
                "timestamp": (now - timedelta(hours=1)).isoformat(),
                "duration": 36,
            },
            {
                "session_id": "out-84a9",
                "caller_name": "Ravi",
                "call_type": "outbound",
                "tag": "Callback",
                "caller_language": "en",
                "transcript": [
                    {"sender": "Agent", "text": "Hello Ravi, Ganesh wanted to remind you about sharing the project build before 8:00 PM."},
                    {"sender": "Caller", "text": "Hey! Yes, wrapping up tests now. Will push by 8:00 PM sharp."},
                ],
                "summary": "Delivered reminder about pushing the frontend code to the main repository. Ravi confirmed upload by 8:00 PM.",
                "timestamp": (now - timedelta(hours=18)).isoformat(),
                "duration": 29,
            },
        ]

    def _insert_demo_calls_mongo(self, now: datetime):
        for idx, c in enumerate(self._demo_records(now), start=1):
            self.mongo_db["call_history"].insert_one({**c, "id": idx})
            self.mongo_db["notifications"].insert_one({
                "id": idx,
                "session_id": c["session_id"],
                "title": f"{c['tag']} Call • {c['caller_name']}",
                "summary": c["summary"],
                "tag": c["tag"],
                "call_type": c["call_type"],
                "caller_name": c["caller_name"],
                "is_read": 0,
                "created_at": c["timestamp"],
            })

    def _insert_demo_calls_sqlite(self, now: datetime):
        for c in self._demo_records(now):
            self.conn.execute(
                """INSERT INTO call_history
                   (session_id, caller_name, call_type, tag, caller_language, transcript, summary, timestamp, duration)
                   VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)""",
                (c["session_id"], c["caller_name"], c["call_type"], c["tag"], c["caller_language"], json.dumps(c["transcript"]), c["summary"], c["timestamp"], c["duration"]),
            )
            self.conn.execute(
                """INSERT INTO notifications
                   (session_id, title, summary, tag, call_type, caller_name, is_read, created_at)
                   VALUES (?, ?, ?, ?, ?, ?, 0, ?)""",
                (c["session_id"], f"{c['tag']} Call • {c['caller_name']}", c["summary"], c["tag"], c["call_type"], c["caller_name"], c["timestamp"]),
            )
        self.conn.commit()

    # ---------- Owner Profile ----------
    def save_owner_profile(self, handle: str, name: str, context: str, languages: List[str]) -> Dict[str, Any]:
        clean_handle = handle.strip().lower() or "ganesh"
        now_iso = datetime.utcnow().isoformat()
        doc = {
            "handle": clean_handle,
            "name": name.strip(),
            "context": context.strip(),
            "languages": languages,
            "created_at": now_iso,
        }
        if self.use_mongo:
            self.mongo_db["owner_profile"].update_one({"handle": clean_handle}, {"$set": doc}, upsert=True)
        else:
            self.conn.execute(
                """INSERT OR REPLACE INTO owner_profile (handle, name, context, languages, created_at)
                   VALUES (?, ?, ?, ?, ?)""",
                (clean_handle, doc["name"], doc["context"], json.dumps(languages), now_iso),
            )
            self.conn.commit()
        return {"success": True, **doc}

    def get_owner_profile(self, handle: str = "ganesh") -> Dict[str, Any]:
        if self.use_mongo:
            row = self.mongo_db["owner_profile"].find_one({"handle": handle.lower()}, {"_id": 0})
            if not row:
                row = self.mongo_db["owner_profile"].find_one({}, {"_id": 0}, sort=[("created_at", DESCENDING)])
            if row:
                return row
        else:
            row = self.conn.execute("SELECT * FROM owner_profile WHERE handle = ?", (handle.lower(),)).fetchone()
            if not row:
                row = self.conn.execute("SELECT * FROM owner_profile ORDER BY created_at DESC LIMIT 1").fetchone()
            if row:
                try:
                    langs = json.loads(row["languages"]) if isinstance(row["languages"], str) else row["languages"]
                except Exception:
                    langs = ["English", "Kannada", "Hindi"]
                return {
                    "handle": row["handle"],
                    "name": row["name"],
                    "context": row["context"],
                    "languages": langs,
                    "created_at": row["created_at"],
                }
        return {"handle": handle, "name": handle.capitalize(), "context": "Busy right now", "languages": ["English", "Kannada", "Hindi"]}

    # ---------- Sessions ----------
    def save_session(self, session_id: str, in_token: str, out_token: str, handle: str, expires_at: str, call_data: Optional[Dict[str, Any]] = None):
        now_iso = datetime.utcnow().isoformat()
        if self.use_mongo:
            self.mongo_db["sessions"].update_one(
                {"session_id": session_id},
                {"$set": {
                    "session_id": session_id,
                    "in_token": in_token,
                    "out_token": out_token,
                    "created_at": now_iso,
                    "owner_handle": handle,
                    "status": "active",
                    "expires_at": expires_at,
                    "call_data": call_data,
                }},
                upsert=True,
            )
        else:
            self.conn.execute(
                """INSERT OR REPLACE INTO sessions
                   (session_id, in_token, out_token, created_at, owner_handle, status, expires_at, call_data)
                   VALUES (?, ?, ?, ?, ?, 'active', ?, ?)""",
                (session_id, in_token, out_token, now_iso, handle, expires_at, json.dumps(call_data) if call_data else None),
            )
            self.conn.commit()

    def get_session(self, session_id: str) -> Optional[Dict[str, Any]]:
        if self.use_mongo:
            return self.mongo_db["sessions"].find_one({"session_id": session_id}, {"_id": 0})
        row = self.conn.execute("SELECT * FROM sessions WHERE session_id = ?", (session_id,)).fetchone()
        return dict(row) if row else None

    def update_session_status(self, session_id: str, status: str):
        if self.use_mongo:
            self.mongo_db["sessions"].update_one({"session_id": session_id}, {"$set": {"status": status}})
        else:
            self.conn.execute("UPDATE sessions SET status = ? WHERE session_id = ?", (status, session_id))
            self.conn.commit()

    # ---------- Outbound Calls ----------
    def create_outbound_call(self, session_id: str, recipient: str, directive: str, delivery_mode: str, scheduled_time: str) -> Dict[str, Any]:
        now_iso = datetime.utcnow().isoformat()
        doc = {
            "session_id": session_id,
            "recipient": recipient,
            "directive": directive,
            "delivery_mode": delivery_mode,
            "scheduled_time": scheduled_time,
            "status": "Pending",
            "created_at": now_iso,
        }
        if self.use_mongo:
            next_id = self.mongo_db["outbound_calls"].count_documents({}) + 1
            self.mongo_db["outbound_calls"].insert_one({**doc, "id": next_id})
        else:
            self.conn.execute(
                """INSERT INTO outbound_calls (session_id, recipient, directive, delivery_mode, scheduled_time, status, created_at)
                   VALUES (?, ?, ?, ?, ?, 'Pending', ?)""",
                (session_id, recipient, directive, delivery_mode, scheduled_time, now_iso),
            )
            self.conn.commit()
        return doc

    def list_outbound_calls(self) -> List[Dict[str, Any]]:
        if self.use_mongo:
            return list(self.mongo_db["outbound_calls"].find({}, {"_id": 0}).sort("created_at", DESCENDING).limit(20))
        rows = self.conn.execute("SELECT * FROM outbound_calls ORDER BY id DESC LIMIT 20").fetchall()
        return [dict(r) for r in rows]

    # ---------- Call History & Notifications ----------
    def save_call_history_and_notify(
        self,
        session_id: str,
        caller_name: str,
        call_type: str,
        tag: str,
        caller_language: str,
        transcript: List[Dict[str, str]],
        summary: str,
        duration: int,
    ):
        now_iso = datetime.utcnow().isoformat()
        if self.use_mongo:
            next_h_id = self.mongo_db["call_history"].count_documents({}) + 1
            self.mongo_db["call_history"].insert_one({
                "id": next_h_id,
                "session_id": session_id,
                "caller_name": caller_name,
                "call_type": call_type,
                "tag": tag,
                "caller_language": caller_language,
                "transcript": transcript,
                "summary": summary,
                "timestamp": now_iso,
                "duration": duration,
            })
            next_n_id = self.mongo_db["notifications"].count_documents({}) + 1
            self.mongo_db["notifications"].insert_one({
                "id": next_n_id,
                "session_id": session_id,
                "title": f"{tag} Call • {caller_name}",
                "summary": summary,
                "tag": tag,
                "call_type": call_type,
                "caller_name": caller_name,
                "is_read": 0,
                "created_at": now_iso,
            })
            self.mongo_db["outbound_calls"].update_one({"session_id": session_id}, {"$set": {"status": "Resolved"}})
        else:
            self.conn.execute(
                """INSERT INTO call_history
                   (session_id, caller_name, call_type, tag, caller_language, transcript, summary, timestamp, duration)
                   VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)""",
                (session_id, caller_name, call_type, tag, caller_language, json.dumps(transcript), summary, now_iso, duration),
            )
            self.conn.execute(
                """INSERT INTO notifications
                   (session_id, title, summary, tag, call_type, caller_name, is_read, created_at)
                   VALUES (?, ?, ?, ?, ?, ?, 0, ?)""",
                (session_id, f"{tag} Call • {caller_name}", summary, tag, call_type, caller_name, now_iso),
            )
            self.conn.execute("UPDATE outbound_calls SET status = 'Resolved' WHERE session_id = ?", (session_id,))
            self.conn.commit()

    def get_call_history(self) -> List[Dict[str, Any]]:
        if self.use_mongo:
            return list(self.mongo_db["call_history"].find({}, {"_id": 0}).sort("timestamp", DESCENDING).limit(50))
        rows = self.conn.execute("SELECT * FROM call_history ORDER BY id DESC LIMIT 50").fetchall()
        items = []
        for r in rows:
            item = dict(r)
            try:
                item["transcript"] = json.loads(item["transcript"]) if isinstance(item["transcript"], str) else item["transcript"]
            except Exception:
                item["transcript"] = [{"sender": "Log", "text": str(item["transcript"])}]
            items.append(item)
        return items

    def get_notifications(self) -> Dict[str, Any]:
        if self.use_mongo:
            items = list(self.mongo_db["notifications"].find({}, {"_id": 0}).sort("created_at", DESCENDING).limit(50))
        else:
            rows = self.conn.execute("SELECT * FROM notifications ORDER BY id DESC LIMIT 50").fetchall()
            items = [dict(r) for r in rows]
        unread = sum(1 for i in items if not i.get("is_read"))
        return {"items": items, "unread_count": unread}

    def mark_notification_read(self, notif_id: int):
        if self.use_mongo:
            self.mongo_db["notifications"].update_one({"id": notif_id}, {"$set": {"is_read": 1}})
        else:
            self.conn.execute("UPDATE notifications SET is_read = 1 WHERE id = ?", (notif_id,))
            self.conn.commit()

    def mark_all_notifications_read(self):
        if self.use_mongo:
            self.mongo_db["notifications"].update_many({}, {"$set": {"is_read": 1}})
        else:
            self.conn.execute("UPDATE notifications SET is_read = 1")
            self.conn.commit()


store = SandeshStore()
