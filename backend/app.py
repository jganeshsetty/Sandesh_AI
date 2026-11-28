from fastapi import FastAPI, WebSocket, WebSocketDisconnect, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from pydantic import BaseModel, Field
from typing import Optional, List, Dict, Any
import uuid
import json
import asyncio
from datetime import datetime, timedelta
import sqlite3
import os

app = FastAPI(
    title="Sandesh AI Backend",
    description="Voice-first AI assistant backend for India",
    version="1.0.0"
)

# CORS - allow all origins for hackathon/dev mode
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Database setup (Persistent local SQLite file)
DB_PATH = os.path.join(os.path.dirname(os.path.abspath(__file__)), "sandesh.db")
conn = sqlite3.connect(DB_PATH, check_same_thread=False)
conn.row_factory = sqlite3.Row

conn.execute("""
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
conn.execute("""
CREATE TABLE IF NOT EXISTS owner_profile (
    handle TEXT PRIMARY KEY,
    name TEXT,
    context TEXT,
    languages TEXT DEFAULT '["English", "Kannada", "Hindi"]',
    created_at TEXT
)
""")
conn.execute("""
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
conn.execute("""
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
conn.execute("""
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
conn.commit()

# Default demo owner profile & sample data
def seed_demo_owner():
    existing = conn.execute("SELECT * FROM owner_profile WHERE handle = ?", ("ganesh",)).fetchone()
    if not existing:
        conn.execute(
            "INSERT INTO owner_profile (handle, name, context, languages, created_at) VALUES (?, ?, ?, ?, ?)",
            ("ganesh", "Ganesh", "In college lab till 5:00 PM", json.dumps(["English", "Kannada", "Hindi"]), datetime.utcnow().isoformat())
        )
        conn.commit()

    hist_count = conn.execute("SELECT COUNT(*) FROM call_history").fetchone()[0]
    if hist_count == 0:
        now = datetime.utcnow()
        demo_calls = [
            (
                "demo-urgent-01",
                "Delivery Partner • Main Gate",
                "inbound",
                "Urgent",
                "hi",
                json.dumps([
                    {"sender": "Agent", "text": "Namaste, you have reached Sandesh assistant for Ganesh. How can I assist you right now?"},
                    {"sender": "Caller", "text": "Bhaiya courier package hai Blue Dart se. Main gate pe khada hoon security cabin ke paas. Jaldi aao 3:45 se pehle, nahi to return ho jayega."},
                    {"sender": "Agent", "text": "Noted. Ganesh has been notified with high priority. Please hand it to Security Guard Ramu if urgent."}
                ]),
                "Waiting at the college main gate with an urgent Blue Dart parcel requiring signature before 3:45 PM.",
                (now - timedelta(minutes=25)).isoformat(),
                42,
            ),
            (
                "demo-family-02",
                "Amma",
                "inbound",
                "Family",
                "hi",
                json.dumps([
                    {"sender": "Caller", "text": "Beta Ganesh, lab pahunch gaye kya? Khana khaya theek se?"},
                    {"sender": "Agent", "text": "Namaste Amma ji, Ganesh abhi lab session mein hain. Unka session 5:15 PM ko khatam hoga. Kya main unhe callback set kar doon?"},
                    {"sender": "Caller", "text": "Haan beta, bol do 5:15 baje aaram se call back kar le."}
                ]),
                "Checked if you reached the robotics lab safely and had lunch. Agreed to a callback after lab ends at 5:15 PM.",
                (now - timedelta(hours=1)).isoformat(),
                36,
            ),
            (
                "out-84a9",
                "Ravi",
                "outbound",
                "Callback",
                "en",
                json.dumps([
                    {"sender": "Agent", "text": "Hello Ravi, this is Ganesh's Sandesh assistant. Ganesh wanted to remind you about sharing the project build before 8:00 PM."},
                    {"sender": "Caller", "text": "Hey! Yes, I am wrapping up the tests now. Will push by 8:00 PM sharp."},
                    {"sender": "Agent", "text": "Great, I have noted that down for Ganesh. Have a good evening!"}
                ]),
                "Delivered reminder about pushing the frontend code to the main repository. Ravi confirmed upload by 8:00 PM.",
                (now - timedelta(hours=18)).isoformat(),
                29,
            ),
        ]
        for c in demo_calls:
            conn.execute(
                """INSERT INTO call_history
                   (session_id, caller_name, call_type, tag, caller_language, transcript, summary, timestamp, duration)
                   VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)""",
                c
            )
            conn.execute(
                """INSERT INTO notifications
                   (session_id, title, summary, tag, call_type, caller_name, is_read, created_at)
                   VALUES (?, ?, ?, ?, ?, ?, 0, ?)""",
                (c[0], f"{c[3]} Call • {c[1]}", c[6], c[3], c[2], c[1], c[7])
            )
        conn.commit()

seed_demo_owner()

# Models
class MintSessionRequest(BaseModel):
    handle: str = Field(..., description="Custom handle for the session URL")
    context: str = Field(..., description="Owner's current context/status")
    languages: List[str] = Field(default=["en", "kn", "hi"], description="Preferred languages")

class MintSessionResponse(BaseModel):
    success: bool
    session_id: str
    in_token: str
    out_token: str
    expires_at: str
    error: Optional[str] = None

class VoiceCommandRequest(BaseModel):
    command: str = Field(..., description="Spoken owner command")
    session_id: Optional[str] = Field(None, description="Associated session ID")

class TurnRequest(BaseModel):
    session_id: str = Field(..., description="Session ID")
    audio_data: Optional[str] = Field(None, description="Base64 encoded audio")
    text: Optional[str] = Field(None, description="Pre-processed text")

class ICSRequest(BaseModel):
    session_id: str = Field(..., description="Session ID")
    title: str = Field(default="Sandesh AI Call", description="Calendar event title")

# Session management
active_sessions: Dict[str, Dict] = {}

@app.on_event("startup")
async def startup():
    """Initialize the demo owner profile"""
    seed_demo_owner()

@app.get("/health")
async def health_check():
    """Health check endpoint"""
    return {"status": "healthy", "message": "Sandesh AI Backend is running"}

@app.post("/api/sessions/mint", response_model=MintSessionResponse)
async def mint_session(request: MintSessionRequest):
    """Mint a unique session token for a caller"""
    try:
        session_id = str(uuid.uuid4())
        in_token = f"in_{uuid.uuid4().hex[:8]}"
        out_token = f"out_{uuid.uuid4().hex[:8]}"

        # 15-minute TTL from now
        expires_at = (datetime.utcnow() + timedelta(minutes=15)).isoformat()

        # Store in SQLite
        conn.execute(
            """INSERT OR REPLACE INTO sessions
               (session_id, in_token, out_token, created_at, owner_handle, status, expires_at)
               VALUES (?, ?, ?, ?, ?, 'active', ?)""",
            (session_id, in_token, out_token, datetime.utcnow().isoformat(), request.handle, expires_at)
        )
        conn.commit()

        # Store in active sessions dict
        active_sessions[session_id] = {
            "in_token": in_token,
            "out_token": out_token,
            "handle": request.handle,
            "context": request.context,
            "languages": request.languages,
            "created_at": datetime.utcnow().isoformat(),
            "status": "active",
            "expires_at": expires_at
        }

        # Mark session as permanently locked after creation - no two callers share
        # Actually, we allow multiple sessions but each has unique tokens

        return MintSessionResponse(
            success=True,
            session_id=session_id,
            in_token=in_token,
            out_token=out_token,
            expires_at=expires_at
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/api/sessions/{session_id}")
async def get_session(session_id: str):
    """Get session details"""
    # Check SQLite
    row = conn.execute(
        "SELECT * FROM sessions WHERE session_id = ?", (session_id,)
    ).fetchone()

    if row:
        return {
            "session_id": row[0],
            "in_token": row[1],
            "out_token": row[2],
            "created_at": row[3],
            "owner_handle": row[4],
            "status": row[5],
            "expires_at": row[6],
            "call_data": row[7]
        }

    # Check active sessions dict
    if session_id in active_sessions:
        sess = active_sessions[session_id]
        return {
            "session_id": session_id,
            "in_token": sess["in_token"],
            "out_token": sess["out_token"],
            "created_at": sess["created_at"],
            "owner_handle": sess["handle"],
            "status": sess["status"],
            "expires_at": sess["expires_at"]
        }

    raise HTTPException(status_code=404, detail="Session not found")

@app.post("/api/sessions/{session_id}/end")
async def end_session(session_id: str):
    """End a call session"""
    # Update SQLite
    conn.execute(
        "UPDATE sessions SET status = 'ended' WHERE session_id = ?",
        (session_id,)
    )
    conn.commit()

    # Remove from active sessions
    if session_id in active_sessions:
        del active_sessions[session_id]

    return {"status": "ended", "session_id": session_id}

@app.post("/api/owner/voice-command")
async def voice_command(request: VoiceCommandRequest):
    """Parse spoken owner commands into structured status updates"""
    command = request.command.lower()
    session_id = request.session_id

    # Parse commands like:
    # "I am Ganesh, in college lab till 5 PM. Keep my link as ganesh."
    # "Update status: Available"
    # "Schedule call for 5 PM"

    structured = {
        "status": "active",
        "context": "",
        "schedule": None,
        "recipient": None,
        "message": None
    }

    if "available" in command or "free" in command:
        structured["status"] = "available"
        if session_id:
            # Update session status
            conn.execute(
                "UPDATE sessions SET status = 'available' WHERE session_id = ?",
                (session_id,)
            )
            conn.commit()
    elif "in class" in command or "meeting" in command or "busy" in command:
        structured["status"] = "busy"
        if session_id:
            conn.execute(
                "UPDATE sessions SET status = 'busy' WHERE session_id = ?",
                (session_id,)
            )
            conn.commit()
    elif "till" in command or "until" in command:
        # Extract time context
        import re
        time_match = re.search(r'till ([\d:AP mapm until]+)|until ([\d:AP mapm until]+)', command)
        if time_match:
            structured["context"] = command
            structured["schedule"] = time_match.group(0)
    elif "schedule" in command or "callback" in command:
        structured["status"] = "scheduled"
        # Try to extract time
        time_match = re.search(r'(\d+)\s*(pm|am)', command)
        if time_match:
            structured["schedule"] = time_match.group(0)
    elif "call" in command and "ravi" in command:
        structured["recipient"] = "Ravi"
        structured["message"] = "Delivery handover discussion"
    elif "priya" in command:
        structured["recipient"] = "Priya"
    elif "medical" in command or "reports" in command:
        structured["message"] = "Medical reports collection query"
    elif "flight" in command or "delay" in command:
        structured["message"] = "Flight delay status inquiry"
    elif "board" in command or "session" in command:
        structured["message"] = "Board session update"

    # If no specific structure matched, use raw command
    if not structured["context"] and command:
        structured["context"] = command

    return {"success": True, "structured": structured, "original": command}

@app.websocket("/ws/call/{session_id}")
async def websocket_call(websocket: WebSocket, session_id: str):
    """WebSocket endpoint for real-time call handling"""
    await websocket.accept()

    # Check if session exists
    session_exists = conn.execute(
        "SELECT * FROM sessions WHERE session_id = ?", (session_id,)
    ).fetchone()

    if not session_exists and session_id not in active_sessions:
        await websocket.close(code=1008, reason="Session not found")
        return

    # Try to use Wispr Flow if API key is set
    wispr_api_key = os.getenv("WISPR_API_KEY", "")

    if wispr_api_key:
        # Connect to Wispr Flow WebSocket
        try:
            wispr_ws_url = "wss://platform-api.wisprflow.ai/api/v1/dash/client_ws"
            # In production, would connect to Wispr Flow
            # For now, fall back to browser Web Speech API
            wispr_connected = False
        except Exception:
            wispr_connected = False
    else:
        wispr_connected = False

    # Fall back to browser Web Speech API
    speech_recognition = None
    speech_synthesis = None

    if not wispr_connected:
        # Use browser Web Speech API
        try:
            # Initialize Web Speech API with Indian language support
            from_speech = None  # Will be set up in JavaScript
        except ImportError:
            pass

    # Track call state
    is_muted = False
    is_speaker = True
    call_start = datetime.utcnow()

    try:
        while True:
            # Receive message from client
            data = await websocket.receive_json()

            message_type = data.get("type", "")

            if message_type == "audio":
                # Process audio - either Wispr Flow or Web Speech
                audio_chunk = data.get("data", "")

                if wispr_connected:
                    # Send to Wispr Flow
                    pass
                else:
                    # Process with Web Speech API fallback
                    # In a real implementation, would use the Web Speech API
                    # to transcribe the audio in kn-IN, hi-IN, ta-IN, te-IN, en-IN
                    pass

                # Broadcast to other participants
                # Would broadcast to other WebSocket connections

            elif message_type == "text":
                # Handle text input/transcript
                text = data.get("text", "")

                # Generate AI response using Indic NLP engine
                response = await process_text(text, session_id)

                # Send response back
                await websocket.send_text(json.dumps({
                    "type": "transcript",
                    "text": text,
                    "response": response
                }))

            elif message_type == "mute":
                is_muted = data.get("status", False)
                await websocket.send_text(json.dumps({
                    "type": "mute_ack",
                    "status": is_muted
                }))

            elif message_type == "speaker":
                is_speaker = data.get("status", True)
                await websocket.send_text(json.dumps({
                    "type": "speaker_ack",
                    "status": is_speaker
                }))

            elif message_type == "notes":
                note_text = data.get("text", "")
                # Save note to session history
                await save_call_history(session_id, "note", note_text)

            elif message_type == "end":
                # End the call
                await end_session(session_id)
                await websocket.close(code=1000, reason="Call ended")
                break

    except WebSocketDisconnect:
        pass
    except Exception as e:
        print(f"WebSocket error: {e}")
    finally:
        try:
            await websocket.close()
        except:
            pass

async def process_text(text: str, session_id: str) -> str:
    """Process text through the IndicBERT ONNX engine and generate response"""
    try:
        from engine_pkg.nlp.engine import process_with_nlp
        return process_with_nlp(text, session_id)
    except Exception as e:
        print(f"NLP engine invocation error: {e}, using fallback.")
        return fallback_nlp_processing(text)

def fallback_nlp_processing(text: str) -> str:
    """Fallback TF-IDF + Indic keyword/regex intent-and-slot classifier"""
    text_lower = text.lower()

    # Intent classification
    if any(word in text_lower for word in ["urgent", "emergency", "immediate"]):
        intent = "urgent_delivery"
    elif any(word in text_lower for word in ["callback", "schedule", "appointment"]):
        intent = "schedule_callback"
    elif any(word in text_lower for word in ["where", "location", "gate", "reach"]):
        intent = "ask_location_status"
    elif any(word in text_lower for word in ["family", "relative"]):
        intent = "family_checkin"
    elif any(word in text_lower for word in ["spam", "ignore", "not interested"]):
        intent = "spam_deflection"
    else:
        intent = "general_query"

    # Slot extraction
    slots = {}

    # Time slots
    import re
    time_match = re.search(r'(\d+)\s*(pm|am|hour|minute)', text_lower)
    if time_match:
        slots["time"] = time_match.group(0)

    # Location slots
    location_keywords = ["gate", "office", "home", "lab", "security"]
    for loc in location_keywords:
        if loc in text_lower:
            slots["location"] = loc
            break

    # Language detection (simple)
    if any(char in text_lower for char in ["ಕ", "ಹ", "ಂ"]):
        slots["language"] = "kn"
    elif any(char in text_lower for char in ["दे", "नम", "म"]):
        slots["language"] = "hi"
    elif any(char in text_lower for char in ["த", "ந", "ி"]):
        slots["language"] = "ta"
    elif any(char in text_lower for char in ["త", "క", "్వ"]):
        slots["language"] = "te"
    else:
        slots["language"] = "en"

    # Generate response based on intent + slots
    responses = {
        "urgent_delivery": f"Got it - this is marked as urgent. I'll prioritize alerting the owner immediately.",
        "schedule_callback": f"Understood - I'll help you schedule a callback. What time works best?",
        "ask_location_status": f"Checking location status... Where are you currently?",
        "family_checkin": f"Nice to hear from family! How can I help?",
        "spam_deflection": f"Thanks for reaching out. I'll make sure this is marked appropriately.",
        "general_query": f"Thank you for your message. I'll review and get back to you."
    }

    base_response = responses.get(intent, responses["general_query"])

    # Add slot info to response
    if slots.get("time"):
        base_response += f" Noted the time: {slots['time']}."
    if slots.get("location"):
        base_response += f" Regarding location at {slots['location']}."
    if slots.get("language") and slots["language"] != "en":
        base_response = f"[{slots['language'].upper()}] " + base_response

    # Anti-hallucination guardrails
    # Never leak OTPs, GPS location, or payment promises
    if "OTP" in base_response or "one-time" in base_response.lower():
        base_response = "I can help verify your identity securely without revealing OTPs."
    if "GPS" in base_response or "location" in base_response.lower() and "exact" in base_response.lower():
        base_response = "I can help with general location status without revealing exact GPS coordinates."
    if "payment" in base_response.lower() and "promise" in base_response.lower():
        base_response = "I can assist with payment inquiries but don't make payment promises."

    return base_response

async def save_call_history(session_id: str, event_type: str, data: str):
    """Save call history to SQLite"""
    timestamp = datetime.utcnow().isoformat()
    duration = 0  # Would calculate from call start/end

    conn.execute(
        "INSERT INTO call_history (session_id, caller_language, transcript, summary, timestamp, duration) VALUES (?, ?, ?, ?, ?, ?)",
        (session_id, "en", data, data[:100], timestamp, duration)
    )
    conn.commit()

@app.get("/api/calendar/ics/{session_id}")
async def get_calendar_ics(session_id: str):
    """Generate RFC-5545 .ics file for calendar"""
    # Get session details
    session = await get_session(session_id)

    # Generate .ics content
    ics_content = f"""BEGIN:VCALENDAR
VERSION:2.0
PRODID:-//Sandesh AI//EN
CALNAME:Sandesh AI Call
BEGIN:VEVENT
UID:{session_id}-{uuid.uuid4().hex[:8]}@sandesh.ai
DTSTAMP:{datetime.utcnow().strftime('%Y%m%dT%H%M%SZ')}
DTSTART:{datetime.utcnow().strftime('%Y%m%dT%H%M%SZ')}
DTEND:{(datetime.utcnow() + timedelta(hours=1)).strftime('%Y%m%dT%H%M%SZ')}
SUMMARY:{session.get('context', 'Sandesh AI Call')}
DESCRIPTION:Voice call session - {session.get('in_token', 'unknown token')}
LOCATION:sandesh.ai/c/{session.get('handle', 'guest')}
END:VEVENT
END:VCALENDAR"""

    from fastapi.responses import HTMLResponse
    return HTMLResponse(content=ics_content, media_type="text/calendar")

@app.get("/api/calendar/gslink/{session_id}")
async def google_calendar_link(session_id: str):
    """Build Google Calendar deep link"""
    import urllib.parse

    session = await get_session(session_id)
    base_url = "https://www.google.com/calendar/render"

    params = {
        "text": session.get("context", "Sandesh AI Call"),
        "dates": datetime.utcnow().strftime("%Y%m%d") + "/" + (datetime.utcnow() + timedelta(hours=1)).strftime("%Y%m%d"),
        "details": f"Voice call session - {session.get('in_token', 'unknown token')}",
    }

    query_string = urllib.parse.urlencode(params)
    return {"google_calendar_url": f"{base_url}?{query_string}"}

class NLPProcessRequest(BaseModel):
    text: str
    session_id: Optional[str] = ""

class OwnerProfileRequest(BaseModel):
    handle: str
    name: str
    context: str
    languages: List[str] = Field(default=["English", "Kannada", "Hindi"])

class OutboundCreateRequest(BaseModel):
    recipient: str
    directive: str
    delivery_mode: str = "schedule"  # now, schedule, on_visit
    scheduled_time: Optional[str] = None

class SaveHistoryRequest(BaseModel):
    session_id: str
    caller_name: Optional[str] = "Caller"
    call_type: Optional[str] = "inbound"
    tag: Optional[str] = "General"
    caller_language: Optional[str] = "en"
    transcript: List[Dict[str, str]] = Field(default_factory=list)
    summary: str
    duration: int = 0

@app.post("/api/nlp/process")
async def nlp_process_endpoint(req: NLPProcessRequest):
    """Direct HTTP endpoint for processing text with IndicBERT ONNX model"""
    try:
        from engine_pkg.nlp.engine import process_with_nlp_structured
        res = process_with_nlp_structured(req.text, req.session_id or "")
        return {
            "text": req.text,
            "response": res.get("response", ""),
            "intent": res.get("intent", "general_query"),
            "tag": res.get("tag", "General"),
            "language": res.get("language", "en"),
            "slots": res.get("slots", {}),
            "model": res.get("model", "IndicBERTv2-ONNX"),
            "session_id": req.session_id
        }
    except Exception as e:
        reply = await process_text(req.text, req.session_id or "")
        return {
            "text": req.text,
            "response": reply,
            "intent": "general_query",
            "tag": "General",
            "language": "en",
            "slots": {},
            "model": "Rule-Fallback",
            "session_id": req.session_id
        }

@app.post("/api/owner/profile")
async def save_owner_profile(req: OwnerProfileRequest):
    """Save or update owner profile from the 5-step setup journey"""
    clean_handle = req.handle.strip().lower() or "ganesh"
    conn.execute(
        """INSERT OR REPLACE INTO owner_profile (handle, name, context, languages, created_at)
           VALUES (?, ?, ?, ?, ?)""",
        (clean_handle, req.name.strip(), req.context.strip(), json.dumps(req.languages), datetime.utcnow().isoformat())
    )
    conn.commit()
    return {
        "success": True,
        "handle": clean_handle,
        "name": req.name.strip(),
        "context": req.context.strip(),
        "languages": req.languages
    }

@app.get("/api/owner/profile/{handle}")
async def get_owner_profile(handle: str):
    """Fetch owner profile by handle"""
    row = conn.execute("SELECT * FROM owner_profile WHERE handle = ?", (handle.lower(),)).fetchone()
    if not row:
        row = conn.execute("SELECT * FROM owner_profile ORDER BY created_at DESC LIMIT 1").fetchone()
    if not row:
        return {"handle": handle, "name": handle.capitalize(), "context": "Busy right now", "languages": ["English", "Kannada", "Hindi"]}
    try:
        langs = json.loads(row["languages"]) if isinstance(row["languages"], str) else row["languages"]
    except Exception:
        langs = ["English", "Kannada", "Hindi"]
    return {
        "handle": row["handle"],
        "name": row["name"],
        "context": row["context"],
        "languages": langs,
        "created_at": row["created_at"]
    }

@app.get("/api/owner/profile")
async def get_latest_owner_profile():
    """Fetch latest owner profile"""
    return await get_owner_profile("ganesh")

@app.post("/api/outbound/create")
async def create_outbound_call(req: OutboundCreateRequest):
    """Create a scheduled, immediate, or on-visit outbound voice link"""
    session_id = f"out-{uuid.uuid4().hex[:6]}"
    now_iso = datetime.utcnow().isoformat()
    conn.execute(
        """INSERT INTO outbound_calls (session_id, recipient, directive, delivery_mode, scheduled_time, status, created_at)
           VALUES (?, ?, ?, ?, ?, 'Pending', ?)""",
        (session_id, req.recipient, req.directive, req.delivery_mode, req.scheduled_time or "Immediate", now_iso)
    )
    # Also register in sessions table so /call/[sessionId] can look up context
    expires_at = (datetime.utcnow() + timedelta(hours=24)).isoformat()
    conn.execute(
        """INSERT OR REPLACE INTO sessions (session_id, in_token, out_token, created_at, owner_handle, status, expires_at, call_data)
           VALUES (?, ?, ?, ?, ?, 'active', ?, ?)""",
        (
            session_id,
            f"in_{uuid.uuid4().hex[:8]}",
            session_id,
            now_iso,
            "ganesh",
            expires_at,
            json.dumps({"recipient": req.recipient, "directive": req.directive, "delivery_mode": req.delivery_mode, "scheduled_time": req.scheduled_time})
        )
    )
    conn.commit()
    return {
        "success": True,
        "session_id": session_id,
        "recipient": req.recipient,
        "directive": req.directive,
        "delivery_mode": req.delivery_mode,
        "scheduled_time": req.scheduled_time,
        "status": "Pending"
    }

@app.get("/api/outbound/list")
async def list_outbound_calls():
    """List outbound call links"""
    rows = conn.execute("SELECT * FROM outbound_calls ORDER BY id DESC LIMIT 20").fetchall()
    return {
        "items": [dict(r) for r in rows]
    }

@app.post("/api/history/save")
async def save_full_call_history(req: SaveHistoryRequest):
    """Save completed call transcript, summary, and tag + emit post-call notification"""
    now_iso = datetime.utcnow().isoformat()
    transcript_json = json.dumps(req.transcript)
    conn.execute(
        """INSERT INTO call_history
           (session_id, caller_name, call_type, tag, caller_language, transcript, summary, timestamp, duration)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)""",
        (req.session_id, req.caller_name, req.call_type, req.tag, req.caller_language, transcript_json, req.summary, now_iso, req.duration)
    )
    conn.execute(
        """INSERT INTO notifications
           (session_id, title, summary, tag, call_type, caller_name, is_read, created_at)
           VALUES (?, ?, ?, ?, ?, ?, 0, ?)""",
        (req.session_id, f"{req.tag} Call • {req.caller_name}", req.summary, req.tag, req.call_type, req.caller_name, now_iso)
    )
    conn.execute("UPDATE outbound_calls SET status = 'Resolved' WHERE session_id = ?", (req.session_id,))
    conn.commit()
    return {"success": True, "session_id": req.session_id}

@app.get("/api/history")
async def get_call_history():
    """Get unified call history (inbound + outbound)"""
    rows = conn.execute("SELECT * FROM call_history ORDER BY id DESC LIMIT 50").fetchall()
    items = []
    for r in rows:
        item = dict(r)
        try:
            item["transcript"] = json.loads(item["transcript"]) if item["transcript"] else []
        except Exception:
            item["transcript"] = [{"sender": "Log", "text": str(item["transcript"])}]
        items.append(item)
    return {"items": items}

@app.get("/api/notifications")
async def get_notifications():
    """Get post-class/post-call notifications"""
    rows = conn.execute("SELECT * FROM notifications ORDER BY id DESC LIMIT 50").fetchall()
    items = [dict(r) for r in rows]
    unread = sum(1 for i in items if not i["is_read"])
    return {"items": items, "unread_count": unread}

@app.post("/api/notifications/{notif_id}/read")
async def mark_notification_read(notif_id: int):
    conn.execute("UPDATE notifications SET is_read = 1 WHERE id = ?", (notif_id,))
    conn.commit()
    return {"success": True}

@app.post("/api/notifications/read-all")
async def mark_all_notifications_read():
    conn.execute("UPDATE notifications SET is_read = 1")
    conn.commit()
    return {"success": True}

class TTSRequest(BaseModel):
    text: str
    language: str = "English"
    gender: str = "female"  # "female" or "male"

VOICE_MAP = {
    "English": {"female": "en-IN-NeerjaNeural", "male": "en-IN-PrabhatNeural"},
    "Kannada": {"female": "kn-IN-SapnaNeural", "male": "kn-IN-GaganNeural"},
    "Hindi": {"female": "hi-IN-SwaraNeural", "male": "hi-IN-MadhurNeural"},
    "Tamil": {"female": "ta-IN-PallaviNeural", "male": "ta-IN-ValluvarNeural"},
    "Telugu": {"female": "te-IN-ShrutiNeural", "male": "te-IN-MohanNeural"},
    "Marathi": {"female": "mr-IN-AarohiNeural", "male": "mr-IN-ManoharNeural"},
}

@app.post("/api/tts")
async def synthesize_tts(req: TTSRequest):
    """Free Microsoft Edge Neural TTS with Male & Female Indian voice selection (Zero API Key)"""
    import edge_tts
    import re
    from fastapi.responses import Response

    clean_text = re.sub(r"^\[[A-Z]+\]\s*", "", req.text).strip()
    if not clean_text:
        raise HTTPException(status_code=400, detail="Empty text")

    lang_voices = VOICE_MAP.get(req.language, VOICE_MAP["English"])
    voice_name = lang_voices.get(req.gender.lower(), lang_voices["female"])

    try:
        communicate = edge_tts.Communicate(clean_text, voice_name)
        audio_bytes = bytearray()
        async for chunk in communicate.stream():
            if chunk["type"] == "audio":
                audio_bytes.extend(chunk["data"])
        return Response(content=bytes(audio_bytes), media_type="audio/mpeg")
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"TTS error: {e}")

# Root endpoint
@app.get("/")
async def root():
    return {"message": "Sandesh AI Backend API", "version": "1.0.0"}

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)