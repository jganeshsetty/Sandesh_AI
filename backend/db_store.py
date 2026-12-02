"""
Sandesh AI - Multi-Tenant Persistence Store (MongoDB Atlas + SQLite Fallback)
=============================================================================

Automatically connects to MongoDB Atlas when MONGODB_URI is configured.
Falls back seamlessly to local SQLite (sandesh.db) for zero-secret local dev.
Enforces strict user_id isolation on all workspace collections/tables.
"""

import os
import json
import uuid
import sqlite3
from datetime import datetime, timedelta
from typing import Optional, List, Dict, Any

try:
    from dotenv import load_dotenv
    load_dotenv()
except ImportError:
    pass

try:
    from pymongo import MongoClient, DESCENDING, ASCENDING
    PYMONGO_AVAILABLE = True
except ImportError:
    MongoClient = None
    DESCENDING = -1
    ASCENDING = 1
    PYMONGO_AVAILABLE = False

from passlib.context import CryptContext

_pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")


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
                default_db = client.get_default_database()
                self.mongo_db = default_db if default_db is not None else client["sandesh_ai"]
                self.use_mongo = True
                self._ensure_mongo_indexes()
                print("✓ Connected to MongoDB Cloud (Atlas) with multi-tenant indexes")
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

    def _ensure_mongo_indexes(self):
        self.mongo_db["users"].create_index([("email", ASCENDING)], unique=True)
        self.mongo_db["users"].create_index([("handle", ASCENDING)], unique=True)
        self.mongo_db["users"].create_index([("id", ASCENDING)], unique=True)
        self.mongo_db["settings"].create_index([("user_id", ASCENDING)], unique=True)
        self.mongo_db["settings"].create_index([("handle", ASCENDING)])
        self.mongo_db["sessions"].create_index([("user_id", ASCENDING)])
        self.mongo_db["sessions"].create_index([("session_id", ASCENDING)], unique=True)
        self.mongo_db["call_history"].create_index([("user_id", ASCENDING)])
        self.mongo_db["outbound_calls"].create_index([("user_id", ASCENDING)])
        self.mongo_db["notifications"].create_index([("user_id", ASCENDING)])

    def _init_sqlite_tables(self):
        self.conn.execute("""
        CREATE TABLE IF NOT EXISTS users (
            id TEXT PRIMARY KEY,
            name TEXT NOT NULL,
            email TEXT UNIQUE NOT NULL,
            password_hash TEXT NOT NULL,
            handle TEXT UNIQUE NOT NULL,
            is_demo INTEGER DEFAULT 0,
            created_at TEXT
        )
        """)
        self.conn.execute("""
        CREATE TABLE IF NOT EXISTS settings (
            user_id TEXT PRIMARY KEY,
            handle TEXT NOT NULL,
            assistant_name TEXT NOT NULL,
            greeting TEXT NOT NULL,
            busy_status TEXT NOT NULL,
            voice_gender TEXT DEFAULT 'female',
            language TEXT DEFAULT 'English',
            languages TEXT DEFAULT '["English", "Kannada", "Hindi"]',
            rules TEXT DEFAULT 'Alert me immediately for emergencies or family.',
            updated_at TEXT
        )
        """)
        self.conn.execute("""
        CREATE TABLE IF NOT EXISTS sessions (
            session_id TEXT PRIMARY KEY,
            user_id TEXT DEFAULT '',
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
            user_id TEXT DEFAULT '',
            name TEXT,
            context TEXT,
            languages TEXT DEFAULT '["English", "Kannada", "Hindi"]',
            created_at TEXT
        )
        """)
        self.conn.execute("""
        CREATE TABLE IF NOT EXISTS call_history (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            user_id TEXT DEFAULT '',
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
            user_id TEXT DEFAULT '',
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
            user_id TEXT DEFAULT '',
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

        # Migrate older local SQLite tables if user_id column was missing
        for tbl in ("sessions", "owner_profile", "call_history", "outbound_calls", "notifications"):
            cols = [r[1] for r in self.conn.execute(f"PRAGMA table_info({tbl})").fetchall()]
            if "user_id" not in cols:
                self.conn.execute(f"ALTER TABLE {tbl} ADD COLUMN user_id TEXT DEFAULT ''")
        self.conn.commit()

    # ---------- Demo Seeding ----------
    def seed_demo_data(self):
        now = datetime.utcnow()
        demo_email = "demo@sandesh.ai"
        demo_user = self.get_user_by_email(demo_email)

        if not demo_user:
            demo_id = "demo-user-001"
            demo_hash = _pwd_context.hash("Demo@1234")
            demo_user = {
                "id": demo_id,
                "name": "Ganesh (Demo)",
                "email": demo_email,
                "password_hash": demo_hash,
                "handle": "demo",
                "is_demo": True,
                "created_at": now.isoformat(),
            }
            if self.use_mongo:
                self.mongo_db["users"].update_one({"id": demo_id}, {"$set": demo_user}, upsert=True)
            else:
                self.conn.execute(
                    """INSERT OR IGNORE INTO users (id, name, email, password_hash, handle, is_demo, created_at)
                       VALUES (?, ?, ?, ?, ?, 1, ?)""",
                    (demo_id, demo_user["name"], demo_email, demo_hash, "demo", now.isoformat()),
                )
                self.conn.commit()
        else:
            demo_id = demo_user["id"]

        # Seed default settings for demo user
        if not self.get_settings(demo_id):
            self.upsert_settings(
                user_id=demo_id,
                handle="demo",
                assistant_name="Ganesh's Sandesh Assistant",
                greeting="Namaste! Ganesh is currently in college lab till 5:00 PM. How can I help you?",
                busy_status="In college lab till 5:00 PM",
                voice_gender="female",
                language="English",
                languages=["English", "Kannada", "Hindi"],
                rules="Alert immediately for Emergency, Urgent Delivery, or Family check-ins.",
            )

        # Seed sample call history & notifications scoped to demo_id if none exist
        existing_hist = self.get_call_history(user_id=demo_id)
        if len(existing_hist) == 0:
            for c in self._demo_records(now):
                self.save_call_history_and_notify(
                    user_id=demo_id,
                    session_id=c["session_id"],
                    caller_name=c["caller_name"],
                    call_type=c["call_type"],
                    tag=c["tag"],
                    caller_language=c["caller_language"],
                    transcript=c["transcript"],
                    summary=c["summary"],
                    duration=c["duration"],
                    timestamp_override=c["timestamp"],
                )

    def _demo_records(self, now: datetime) -> List[Dict[str, Any]]:
        return [
            {
                "session_id": "demo-urgent-01",
                "caller_name": "Delivery Partner • Main Gate",
                "call_type": "inbound",
                "tag": "Urgent",
                "caller_language": "hi",
                "transcript": [
                    {"sender": "Assistant", "text": "Namaste! Ganesh is currently in college lab till 5:00 PM. How can I help you?"},
                    {"sender": "Caller", "text": "Bhaiya courier package hai Blue Dart se. Main gate pe khada hoon security cabin ke paas."},
                    {"sender": "Assistant", "text": "Noted. Ganesh has been notified with high priority."},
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
                    {"sender": "Assistant", "text": "Namaste Amma ji, Ganesh abhi lab session mein hain. Kya main callback set kar doon?"},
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
                    {"sender": "Assistant", "text": "Hello Ravi, Ganesh wanted to remind you about sharing the project build before 8:00 PM."},
                    {"sender": "Caller", "text": "Hey! Yes, wrapping up tests now. Will push by 8:00 PM sharp."},
                ],
                "summary": "Delivered reminder about pushing the frontend code to the main repository. Ravi confirmed upload by 8:00 PM.",
                "timestamp": (now - timedelta(hours=18)).isoformat(),
                "duration": 29,
            },
        ]

    # ---------- Users ----------
    def _sanitize_user(self, doc: Optional[Dict[str, Any]]) -> Optional[Dict[str, Any]]:
        if not doc:
            return None
        return {
            "id": doc["id"],
            "name": doc["name"],
            "email": doc["email"],
            "handle": doc["handle"],
            "is_demo": bool(doc.get("is_demo", False)),
            "created_at": doc.get("created_at", ""),
        }

    def get_user_by_email(self, email: str) -> Optional[Dict[str, Any]]:
        email_clean = email.strip().lower()
        if self.use_mongo:
            return self.mongo_db["users"].find_one({"email": email_clean}, {"_id": 0})
        row = self.conn.execute("SELECT * FROM users WHERE email = ?", (email_clean,)).fetchone()
        if row:
            d = dict(row)
            d["is_demo"] = bool(d.get("is_demo", 0))
            return d
        return None

    def get_user_by_id(self, user_id: str) -> Optional[Dict[str, Any]]:
        if self.use_mongo:
            doc = self.mongo_db["users"].find_one({"id": user_id}, {"_id": 0})
            return self._sanitize_user(doc)
        row = self.conn.execute("SELECT * FROM users WHERE id = ?", (user_id,)).fetchone()
        return self._sanitize_user(dict(row)) if row else None

    def get_user_by_handle(self, handle: str) -> Optional[Dict[str, Any]]:
        clean = handle.strip().lower()
        if self.use_mongo:
            doc = self.mongo_db["users"].find_one({"handle": clean}, {"_id": 0})
            return self._sanitize_user(doc)
        row = self.conn.execute("SELECT * FROM users WHERE handle = ?", (clean,)).fetchone()
        return self._sanitize_user(dict(row)) if row else None

    def create_user(self, name: str, email: str, password_hash: str, handle: str) -> Dict[str, Any]:
        user_id = f"usr-{uuid.uuid4().hex[:10]}"
        now_iso = datetime.utcnow().isoformat()
        clean_email = email.strip().lower()
        clean_handle = handle.strip().lower()

        doc = {
            "id": user_id,
            "name": name.strip(),
            "email": clean_email,
            "password_hash": password_hash,
            "handle": clean_handle,
            "is_demo": False,
            "created_at": now_iso,
        }
        if self.use_mongo:
            self.mongo_db["users"].insert_one(doc)
        else:
            self.conn.execute(
                """INSERT INTO users (id, name, email, password_hash, handle, is_demo, created_at)
                   VALUES (?, ?, ?, ?, ?, 0, ?)""",
                (user_id, doc["name"], clean_email, password_hash, clean_handle, now_iso),
            )
            self.conn.commit()

        # Initialize default settings for the new user
        self.upsert_settings(
            user_id=user_id,
            handle=clean_handle,
            assistant_name=f"{doc['name']}'s Assistant",
            greeting=f"Namaste! You have reached {doc['name']}'s Sandesh AI assistant. How can I help you?",
            busy_status="Busy right now — please leave a message or schedule a callback",
            voice_gender="female",
            language="English",
            languages=["English", "Kannada", "Hindi"],
            rules="Alert immediately for Emergency, Urgent Delivery, or Family calls.",
        )
        return self._sanitize_user(doc)  # type: ignore

    # ---------- User Settings ----------
    def get_settings(self, user_id: str) -> Optional[Dict[str, Any]]:
        if self.use_mongo:
            return self.mongo_db["settings"].find_one({"user_id": user_id}, {"_id": 0})
        row = self.conn.execute("SELECT * FROM settings WHERE user_id = ?", (user_id,)).fetchone()
        if not row:
            return None
        d = dict(row)
        try:
            d["languages"] = json.loads(d["languages"]) if isinstance(d["languages"], str) else d["languages"]
        except Exception:
            d["languages"] = ["English", "Kannada", "Hindi"]
        return d

    def upsert_settings(
        self,
        user_id: str,
        handle: str,
        assistant_name: str,
        greeting: str,
        busy_status: str,
        voice_gender: str = "female",
        language: str = "English",
        languages: Optional[List[str]] = None,
        rules: str = "",
    ) -> Dict[str, Any]:
        now_iso = datetime.utcnow().isoformat()
        langs = languages or ["English", "Kannada", "Hindi"]
        doc = {
            "user_id": user_id,
            "handle": handle.strip().lower(),
            "assistant_name": assistant_name.strip(),
            "greeting": greeting.strip(),
            "busy_status": busy_status.strip(),
            "voice_gender": voice_gender,
            "language": language,
            "languages": langs,
            "rules": rules.strip(),
            "updated_at": now_iso,
        }
        if self.use_mongo:
            self.mongo_db["settings"].update_one({"user_id": user_id}, {"$set": doc}, upsert=True)
        else:
            self.conn.execute(
                """INSERT OR REPLACE INTO settings
                   (user_id, handle, assistant_name, greeting, busy_status, voice_gender, language, languages, rules, updated_at)
                   VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)""",
                (user_id, doc["handle"], doc["assistant_name"], doc["greeting"], doc["busy_status"], doc["voice_gender"], doc["language"], json.dumps(langs), doc["rules"], now_iso),
            )
            self.conn.commit()
        return doc

    # ---------- Owner Profile (Scoped to user_id) ----------
    def save_owner_profile(self, user_id: str, handle: str, name: str, context: str, languages: List[str]) -> Dict[str, Any]:
        clean_handle = handle.strip().lower() or "demo"
        existing_settings = self.get_settings(user_id)
        self.upsert_settings(
            user_id=user_id,
            handle=clean_handle,
            assistant_name=f"{name.strip()}'s Assistant",
            greeting=f"Namaste! {name.strip()} is currently {context.strip()}. How can I help you?",
            busy_status=context.strip(),
            voice_gender=(existing_settings or {}).get("voice_gender", "female"),
            language=(existing_settings or {}).get("language", "English"),
            languages=languages,
            rules=(existing_settings or {}).get("rules", "Alert immediately for urgent matters."),
        )
        # Keep user's handle synced if non-demo and handle isn't taken by someone else
        user = self.get_user_by_id(user_id)
        if user and not user.get("is_demo"):
            owner_of_handle = self.get_user_by_handle(clean_handle)
            if not owner_of_handle or owner_of_handle["id"] == user_id:
                if self.use_mongo:
                    self.mongo_db["users"].update_one({"id": user_id}, {"$set": {"handle": clean_handle, "name": name.strip()}})
                else:
                    self.conn.execute("UPDATE users SET handle = ?, name = ? WHERE id = ?", (clean_handle, name.strip(), user_id))
                    self.conn.commit()
        return {"success": True, "user_id": user_id, "handle": clean_handle, "name": name.strip(), "context": context.strip(), "languages": languages}

    def get_owner_profile(self, user_id: str) -> Dict[str, Any]:
        user = self.get_user_by_id(user_id)
        settings = self.get_settings(user_id)
        if user and settings:
            return {
                "user_id": user_id,
                "handle": settings.get("handle") or user["handle"],
                "name": user["name"],
                "context": settings.get("busy_status", "Busy right now"),
                "languages": settings.get("languages", ["English", "Kannada", "Hindi"]),
            }
        return {"user_id": user_id, "handle": "demo", "name": "Demo User", "context": "Busy right now", "languages": ["English", "Kannada", "Hindi"]}

    # ---------- Public Caller Lookup (Zero sensitive data) ----------
    def get_public_caller_config(self, handle_or_session: str) -> Optional[Dict[str, Any]]:
        key = handle_or_session.strip()
        # 1. Check if it matches an outbound/minted session_id
        sess = self.get_session(key)
        if sess:
            uid = sess.get("user_id") or ""
            settings = self.get_settings(uid) if uid else None
            user = self.get_user_by_id(uid) if uid else None
            cd = sess.get("call_data")
            if isinstance(cd, str):
                try:
                    cd = json.loads(cd)
                except Exception:
                    cd = {}
            cd = cd or {}
            host_name = (user or {}).get("name") or (sess.get("owner_handle") or "Host").capitalize()
            directive = cd.get("directive")
            recipient = cd.get("recipient")
            greeting = (
                f"Namaste{f' {recipient}' if recipient else ''}! {directive}"
                if directive
                else (settings or {}).get("greeting") or f"Namaste! You have reached {host_name}'s Sandesh AI assistant."
            )
            return {
                "handle": (settings or {}).get("handle") or sess.get("owner_handle") or key,
                "session_id": sess["session_id"],
                "host_name": host_name,
                "assistant_name": (settings or {}).get("assistant_name") or f"{host_name}'s AI Assistant",
                "greeting": greeting,
                "busy_status": (settings or {}).get("busy_status", "Busy right now"),
                "voice_gender": (settings or {}).get("voice_gender", "female"),
                "language": (settings or {}).get("language", "English"),
                "languages": (settings or {}).get("languages", ["English", "Kannada", "Hindi"]),
                "call_type": "outbound" if key.startswith("out-") or directive else "inbound",
                "directive": directive or "",
            }

        # 2. Check if it matches a user's handle
        user = self.get_user_by_handle(key.lower())
        if user:
            settings = self.get_settings(user["id"]) or {}
            return {
                "handle": user["handle"],
                "session_id": None,
                "host_name": user["name"],
                "assistant_name": settings.get("assistant_name") or f"{user['name']}'s AI Assistant",
                "greeting": settings.get("greeting") or f"Namaste! {user['name']} is currently {settings.get('busy_status', 'busy')}. How can I help?",
                "busy_status": settings.get("busy_status", "Busy right now"),
                "voice_gender": settings.get("voice_gender", "female"),
                "language": settings.get("language", "English"),
                "languages": settings.get("languages", ["English", "Kannada", "Hindi"]),
                "call_type": "inbound",
                "directive": "",
            }
        return None

    def get_host_context_for_handle_or_session(self, handle_or_session: str) -> Dict[str, str]:
        cfg = self.get_public_caller_config(handle_or_session)
        if cfg:
            return {"busy_status": cfg.get("busy_status", "Busy right now"), "host_name": cfg.get("host_name", "Host")}
        return {"busy_status": "Busy right now", "host_name": "Host"}

    # ---------- Sessions ----------
    def save_session(
        self,
        session_id: str,
        in_token: str,
        out_token: str,
        handle: str,
        expires_at: str,
        user_id: str = "",
        call_data: Optional[Dict[str, Any]] = None,
    ):
        now_iso = datetime.utcnow().isoformat()
        if self.use_mongo:
            self.mongo_db["sessions"].update_one(
                {"session_id": session_id},
                {"$set": {
                    "session_id": session_id,
                    "user_id": user_id,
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
                   (session_id, user_id, in_token, out_token, created_at, owner_handle, status, expires_at, call_data)
                   VALUES (?, ?, ?, ?, ?, ?, 'active', ?, ?)""",
                (session_id, user_id, in_token, out_token, now_iso, handle, expires_at, json.dumps(call_data) if call_data else None),
            )
            self.conn.commit()

    def get_session(self, session_id: str) -> Optional[Dict[str, Any]]:
        if self.use_mongo:
            return self.mongo_db["sessions"].find_one({"session_id": session_id}, {"_id": 0})
        row = self.conn.execute("SELECT * FROM sessions WHERE session_id = ?", (session_id,)).fetchone()
        return dict(row) if row else None

    def update_session_status(self, session_id: str, status: str, user_id: Optional[str] = None):
        if self.use_mongo:
            q: Dict[str, Any] = {"session_id": session_id}
            if user_id:
                q["user_id"] = user_id
            self.mongo_db["sessions"].update_one(q, {"$set": {"status": status}})
        else:
            if user_id:
                self.conn.execute("UPDATE sessions SET status = ? WHERE session_id = ? AND user_id = ?", (status, session_id, user_id))
            else:
                self.conn.execute("UPDATE sessions SET status = ? WHERE session_id = ?", (status, session_id))
            self.conn.commit()

    # ---------- Outbound Calls (Scoped to user_id) ----------
    def create_outbound_call(self, user_id: str, session_id: str, recipient: str, directive: str, delivery_mode: str, scheduled_time: str) -> Dict[str, Any]:
        now_iso = datetime.utcnow().isoformat()
        doc = {
            "user_id": user_id,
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
                """INSERT INTO outbound_calls (user_id, session_id, recipient, directive, delivery_mode, scheduled_time, status, created_at)
                   VALUES (?, ?, ?, ?, ?, ?, 'Pending', ?)""",
                (user_id, session_id, recipient, directive, delivery_mode, scheduled_time, now_iso),
            )
            self.conn.commit()
        return doc

    def list_outbound_calls(self, user_id: str) -> List[Dict[str, Any]]:
        if self.use_mongo:
            return list(self.mongo_db["outbound_calls"].find({"user_id": user_id}, {"_id": 0}).sort("created_at", DESCENDING).limit(20))
        rows = self.conn.execute("SELECT * FROM outbound_calls WHERE user_id = ? ORDER BY id DESC LIMIT 20", (user_id,)).fetchall()
        return [dict(r) for r in rows]

    # ---------- Call History & Notifications (Scoped to user_id) ----------
    def save_call_history_and_notify(
        self,
        user_id: str,
        session_id: str,
        caller_name: str,
        call_type: str,
        tag: str,
        caller_language: str,
        transcript: List[Dict[str, str]],
        summary: str,
        duration: int,
        timestamp_override: Optional[str] = None,
    ):
        now_iso = timestamp_override or datetime.utcnow().isoformat()
        if self.use_mongo:
            next_h_id = self.mongo_db["call_history"].count_documents({}) + 1
            self.mongo_db["call_history"].insert_one({
                "id": next_h_id,
                "user_id": user_id,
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
                "user_id": user_id,
                "session_id": session_id,
                "title": f"{tag} Call • {caller_name}",
                "summary": summary,
                "tag": tag,
                "call_type": call_type,
                "caller_name": caller_name,
                "is_read": 0,
                "created_at": now_iso,
            })
            self.mongo_db["outbound_calls"].update_one({"session_id": session_id, "user_id": user_id}, {"$set": {"status": "Resolved"}})
        else:
            self.conn.execute(
                """INSERT INTO call_history
                   (user_id, session_id, caller_name, call_type, tag, caller_language, transcript, summary, timestamp, duration)
                   VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)""",
                (user_id, session_id, caller_name, call_type, tag, caller_language, json.dumps(transcript), summary, now_iso, duration),
            )
            self.conn.execute(
                """INSERT INTO notifications
                   (user_id, session_id, title, summary, tag, call_type, caller_name, is_read, created_at)
                   VALUES (?, ?, ?, ?, ?, ?, ?, 0, ?)""",
                (user_id, session_id, f"{tag} Call • {caller_name}", summary, tag, call_type, caller_name, now_iso),
            )
            self.conn.execute("UPDATE outbound_calls SET status = 'Resolved' WHERE session_id = ? AND user_id = ?", (session_id, user_id))
            self.conn.commit()

    def save_public_caller_message(
        self,
        handle_or_session: str,
        caller_name: str,
        tag: str,
        caller_language: str,
        transcript: List[Dict[str, str]],
        summary: str,
        duration: int,
    ) -> bool:
        key = handle_or_session.strip()
        user_id = ""
        call_type = "inbound"
        sess = self.get_session(key)
        if sess and sess.get("user_id"):
            user_id = sess["user_id"]
            if key.startswith("out-"):
                call_type = "outbound"
        else:
            user = self.get_user_by_handle(key.lower())
            if user:
                user_id = user["id"]

        if not user_id:
            return False

        self.save_call_history_and_notify(
            user_id=user_id,
            session_id=key,
            caller_name=caller_name or "Voice Caller",
            call_type=call_type,
            tag=tag or "General",
            caller_language=caller_language or "en",
            transcript=transcript,
            summary=summary,
            duration=duration,
        )
        return True

    def get_call_history(self, user_id: str) -> List[Dict[str, Any]]:
        if self.use_mongo:
            return list(self.mongo_db["call_history"].find({"user_id": user_id}, {"_id": 0}).sort("timestamp", DESCENDING).limit(50))
        rows = self.conn.execute("SELECT * FROM call_history WHERE user_id = ? ORDER BY id DESC LIMIT 50", (user_id,)).fetchall()
        items = []
        for r in rows:
            item = dict(r)
            try:
                item["transcript"] = json.loads(item["transcript"]) if isinstance(item["transcript"], str) else item["transcript"]
            except Exception:
                item["transcript"] = [{"sender": "Log", "text": str(item["transcript"])}]
            items.append(item)
        return items

    def get_notifications(self, user_id: str) -> Dict[str, Any]:
        if self.use_mongo:
            items = list(self.mongo_db["notifications"].find({"user_id": user_id}, {"_id": 0}).sort("created_at", DESCENDING).limit(50))
        else:
            rows = self.conn.execute("SELECT * FROM notifications WHERE user_id = ? ORDER BY id DESC LIMIT 50", (user_id,)).fetchall()
            items = [dict(r) for r in rows]
        unread = sum(1 for i in items if not i.get("is_read"))
        return {"items": items, "unread_count": unread}

    def mark_notification_read(self, user_id: str, notif_id: int):
        if self.use_mongo:
            self.mongo_db["notifications"].update_one({"id": notif_id, "user_id": user_id}, {"$set": {"is_read": 1}})
        else:
            self.conn.execute("UPDATE notifications SET is_read = 1 WHERE id = ? AND user_id = ?", (notif_id, user_id))
            self.conn.commit()

    def mark_all_notifications_read(self, user_id: str):
        if self.use_mongo:
            self.mongo_db["notifications"].update_many({"user_id": user_id}, {"$set": {"is_read": 1}})
        else:
            self.conn.execute("UPDATE notifications SET is_read = 1 WHERE user_id = ?", (user_id,))
            self.conn.commit()


store = SandeshStore()
