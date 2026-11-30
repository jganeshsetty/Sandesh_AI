from fastapi import FastAPI, WebSocket, WebSocketDisconnect, HTTPException, UploadFile, File, Form
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import HTMLResponse, Response
from pydantic import BaseModel, Field
from typing import Optional, List, Dict, Any
import uuid
import json
import re
import os
import urllib.parse
from datetime import datetime, timedelta
import httpx

try:
    from dotenv import load_dotenv
    load_dotenv()
except ImportError:
    pass

from db_store import store

app = FastAPI(
    title="Sandesh AI Backend",
    description="Voice-first AI assistant backend for India",
    version="1.0.0"
)

# CORS - allow Vercel frontend and local dev origins
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# In-memory cache of active sessions
active_sessions: Dict[str, Dict] = {}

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

class NLPProcessRequest(BaseModel):
    text: str
    session_id: Optional[str] = ""
    owner_context: Optional[str] = ""
    language: Optional[str] = ""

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

class TTSRequest(BaseModel):
    text: str
    language: str = "English"
    gender: str = "female"

VOICE_MAP = {
    "English": {"female": "en-IN-NeerjaNeural", "male": "en-IN-PrabhatNeural"},
    "en": {"female": "en-IN-NeerjaNeural", "male": "en-IN-PrabhatNeural"},
    "Kannada": {"female": "kn-IN-SapnaNeural", "male": "kn-IN-GaganNeural"},
    "kn": {"female": "kn-IN-SapnaNeural", "male": "kn-IN-GaganNeural"},
    "Hindi": {"female": "hi-IN-SwaraNeural", "male": "hi-IN-MadhurNeural"},
    "hi": {"female": "hi-IN-SwaraNeural", "male": "hi-IN-MadhurNeural"},
    "Tamil": {"female": "ta-IN-PallaviNeural", "male": "ta-IN-ValluvarNeural"},
    "ta": {"female": "ta-IN-PallaviNeural", "male": "ta-IN-ValluvarNeural"},
    "Telugu": {"female": "te-IN-ShrutiNeural", "male": "te-IN-MohanNeural"},
    "te": {"female": "te-IN-ShrutiNeural", "male": "te-IN-MohanNeural"},
    "Marathi": {"female": "mr-IN-AarohiNeural", "male": "mr-IN-ManoharNeural"},
    "mr": {"female": "mr-IN-AarohiNeural", "male": "mr-IN-ManoharNeural"},
}

@app.on_event("startup")
async def startup():
    store.seed_demo_data()

@app.get("/health")
async def health_check():
    return {
        "status": "healthy",
        "message": "Sandesh AI Backend is running",
        "database": "mongodb" if store.use_mongo else "sqlite",
    }

@app.post("/api/sessions/mint", response_model=MintSessionResponse)
async def mint_session(request: MintSessionRequest):
    try:
        session_id = str(uuid.uuid4())
        in_token = f"in_{uuid.uuid4().hex[:8]}"
        out_token = f"out_{uuid.uuid4().hex[:8]}"
        expires_at = (datetime.utcnow() + timedelta(minutes=15)).isoformat()

        store.save_session(session_id, in_token, out_token, request.handle, expires_at)

        active_sessions[session_id] = {
            "in_token": in_token,
            "out_token": out_token,
            "handle": request.handle,
            "context": request.context,
            "languages": request.languages,
            "created_at": datetime.utcnow().isoformat(),
            "status": "active",
            "expires_at": expires_at,
        }

        return MintSessionResponse(
            success=True,
            session_id=session_id,
            in_token=in_token,
            out_token=out_token,
            expires_at=expires_at,
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/api/sessions/{session_id}")
async def get_session(session_id: str):
    sess = store.get_session(session_id)
    if sess:
        return sess
    if session_id in active_sessions:
        s = active_sessions[session_id]
        return {"session_id": session_id, "owner_handle": s["handle"], **s}
    raise HTTPException(status_code=404, detail="Session not found")

@app.post("/api/sessions/{session_id}/end")
async def end_session(session_id: str):
    store.update_session_status(session_id, "ended")
    if session_id in active_sessions:
        del active_sessions[session_id]
    return {"status": "ended", "session_id": session_id}

@app.post("/api/owner/voice-command")
async def voice_command(request: VoiceCommandRequest):
    command = request.command.lower()
    session_id = request.session_id
    structured: Dict[str, Any] = {
        "status": "active",
        "context": "",
        "schedule": None,
        "recipient": None,
        "message": None,
    }

    if "available" in command or "free" in command:
        structured["status"] = "available"
        if session_id:
            store.update_session_status(session_id, "available")
    elif "in class" in command or "meeting" in command or "busy" in command:
        structured["status"] = "busy"
        if session_id:
            store.update_session_status(session_id, "busy")
    elif "till" in command or "until" in command:
        time_match = re.search(r"till ([\d:apm\s]+)|until ([\d:apm\s]+)", command)
        if time_match:
            structured["context"] = command
            structured["schedule"] = time_match.group(0)
    elif "schedule" in command or "callback" in command:
        structured["status"] = "scheduled"
        time_match = re.search(r"(\d+)\s*(pm|am)", command)
        if time_match:
            structured["schedule"] = time_match.group(0)

    if not structured["context"] and command:
        structured["context"] = command

    return {"success": True, "structured": structured, "original": command}

@app.websocket("/ws/call/{session_id}")
async def websocket_call(websocket: WebSocket, session_id: str):
    await websocket.accept()
    if not store.get_session(session_id) and session_id not in active_sessions:
        await websocket.close(code=1008, reason="Session not found")
        return

    try:
        while True:
            data = await websocket.receive_json()
            message_type = data.get("type", "")
            if message_type == "text":
                text = data.get("text", "")
                response = await process_text(text, session_id)
                await websocket.send_text(json.dumps({
                    "type": "transcript",
                    "text": text,
                    "response": response,
                }))
            elif message_type == "mute":
                await websocket.send_text(json.dumps({"type": "mute_ack", "status": data.get("status", False)}))
            elif message_type == "speaker":
                await websocket.send_text(json.dumps({"type": "speaker_ack", "status": data.get("status", True)}))
            elif message_type == "end":
                await end_session(session_id)
                await websocket.close(code=1000, reason="Call ended")
                break
    except WebSocketDisconnect:
        pass
    except Exception as e:
        print(f"WebSocket error: {e}")

async def process_text(text: str, session_id: str) -> str:
    try:
        from engine_pkg.nlp.engine import process_with_nlp
        return process_with_nlp(text, session_id)
    except Exception as e:
        print(f"NLP engine invocation error: {e}, using fallback.")
        return fallback_nlp_processing(text)

def fallback_nlp_processing(text: str) -> str:
    text_lower = text.lower()
    if any(word in text_lower for word in ["urgent", "emergency", "immediate"]):
        return "Got it - this is marked as urgent. I'll prioritize alerting the owner immediately."
    if any(word in text_lower for word in ["callback", "schedule", "appointment"]):
        return "Understood - I'll help you schedule a callback. What time works best?"
    if any(word in text_lower for word in ["where", "location", "gate", "reach"]):
        return "Checking location status... Where are you currently?"
    if any(word in text_lower for word in ["family", "relative", "mom", "dad"]):
        return "Nice to hear from family! How can I help?"
    if any(word in text_lower for word in ["spam", "ignore", "not interested"]):
        return "Thanks for reaching out. I'll make sure this is marked appropriately."
    return "Thank you for your message. I'll review and get back to you."

@app.post("/api/stt/transcribe")
async def transcribe_audio(
    audio: UploadFile = File(...),
    language: str = Form("auto"),
):
    """
    Fast Multilingual STT endpoint with zero local GPU/RAM overhead.
    Primary: Groq whisper-large-v3-turbo (<300ms)
    Secondary: Hugging Face Serverless Inference API
    Returns 503 if both keys are missing or fail so frontend falls back to Browser Web Speech API.
    """
    audio_bytes = await audio.read()
    if not audio_bytes:
        raise HTTPException(status_code=400, detail="Empty audio upload")

    lang_code = (language or "auto").strip().lower()
    groq_key = os.getenv("GROQ_API_KEY", "").strip()
    hf_token = os.getenv("HF_TOKEN", "").strip()

    # 1. Primary: Groq Whisper Large v3 Turbo
    if groq_key:
        try:
            async with httpx.AsyncClient(timeout=20.0) as client:
                files = {
                    "file": (audio.filename or "audio.webm", audio_bytes, audio.content_type or "audio/webm"),
                }
                data: Dict[str, Any] = {"model": "whisper-large-v3-turbo"}
                if lang_code and lang_code != "auto":
                    data["language"] = lang_code

                resp = await client.post(
                    "https://api.groq.com/openai/v1/audio/transcriptions",
                    headers={"Authorization": f"Bearer {groq_key}"},
                    data=data,
                    files=files,
                )
                if resp.status_code == 200:
                    payload = resp.json()
                    text = (payload.get("text") or "").strip()
                    if text:
                        return {"text": text, "provider": "groq"}
        except Exception as e:
            print(f"Groq STT error: {e}")

    # 2. Secondary: Hugging Face Inference API
    if hf_token:
        hf_urls = [
            "https://router.huggingface.co/hf-inference/models/openai/whisper-large-v3-turbo",
            "https://api-inference.huggingface.co/models/openai/whisper-large-v3-turbo",
        ]
        for hf_url in hf_urls:
            try:
                async with httpx.AsyncClient(timeout=25.0) as client:
                    resp = await client.post(
                        hf_url,
                        headers={
                            "Authorization": f"Bearer {hf_token}",
                            "Content-Type": audio.content_type or "audio/webm",
                        },
                        content=audio_bytes,
                    )
                    if resp.status_code == 200:
                        payload = resp.json()
                        text = (payload.get("text") or "").strip() if isinstance(payload, dict) else ""
                        if text:
                            return {"text": text, "provider": "huggingface"}
            except Exception as e:
                print(f"HF STT error ({hf_url}): {e}")

    raise HTTPException(
        status_code=503,
        detail="Cloud STT unavailable (GROQ_API_KEY/HF_TOKEN not set or failed); use Browser Web Speech fallback.",
    )


def _clean_filler_fallback(raw_text: str) -> str:
    cleaned = re.sub(r"\b(um+|uh+|ah+|erm+|like|matlab|andre)\b", "", raw_text, flags=re.IGNORECASE)
    cleaned = re.sub(r"\s{2,}", " ", cleaned).strip(" ,.-")
    return cleaned or raw_text.strip()


def _parse_llm_json(content: str) -> Optional[Dict[str, Any]]:
    if not content:
        return None
    text = content.strip()
    if text.startswith("```"):
        text = re.sub(r"^```(?:json)?\s*", "", text)
        text = re.sub(r"\s*```$", "", text)
    try:
        data = json.loads(text)
        if isinstance(data, dict):
            return data
    except Exception:
        match = re.search(r"\{.*\}", text, flags=re.DOTALL)
        if match:
            try:
                data = json.loads(match.group(0))
                if isinstance(data, dict):
                    return data
            except Exception:
                pass
    return None


async def generate_wispr_llm_response(
    raw_transcript: str,
    detected_tag: str,
    owner_context: str,
    language: str,
    fallback_reply: str,
) -> Dict[str, Any]:
    """
    Single structured JSON LLM call (Groq llama-3.3-70b-versatile primary, HF Qwen2.5-7B-Instruct fallback)
    producing cleaned_transcript, caller_reply, and 2 summary_bullets.
    """
    groq_key = os.getenv("GROQ_API_KEY", "").strip()
    hf_token = os.getenv("HF_TOKEN", "").strip()

    system_prompt = (
        "You are Sandesh AI, a polite, concise multilingual Indian voice assistant.\n"
        "Given raw speech transcript, detected urgency tag, owner's busy context, and caller language, "
        "return STRICT JSON ONLY with exactly these 3 keys:\n"
        '1. "cleaned_transcript": Wispr-Flow-style post-processed speech — remove filler words ("um", "uh", "like", "matlab", "andre"), '
        "resolve mid-sentence self-corrections (e.g. 'reach by 5... actually no, 6 PM' -> 'I will reach by 6 PM.'), "
        "fix punctuation, and preserve natural Indian English / Hinglish / regional phrasing.\n"
        '2. "caller_reply": A natural, polite, guardrail-safe spoken response in the caller\'s language '
        "(never reveal OTPs, exact GPS coordinates, or make payment promises).\n"
        '3. "summary_bullets": An array of exactly 2 concise, action-oriented summary bullets for the owner.'
    )

    user_prompt = json.dumps({
        "raw_transcript": raw_transcript,
        "detected_tag": detected_tag,
        "owner_context": owner_context or "Busy right now",
        "language": language or "English",
    })

    # 1. Primary: Groq llama-3.3-70b-versatile
    if groq_key:
        try:
            async with httpx.AsyncClient(timeout=15.0) as client:
                resp = await client.post(
                    "https://api.groq.com/openai/v1/chat/completions",
                    headers={"Authorization": f"Bearer {groq_key}", "Content-Type": "application/json"},
                    json={
                        "model": "llama-3.3-70b-versatile",
                        "temperature": 0.3,
                        "response_format": {"type": "json_object"},
                        "messages": [
                            {"role": "system", "content": system_prompt},
                            {"role": "user", "content": user_prompt},
                        ],
                    },
                )
                if resp.status_code == 200:
                    content = resp.json()["choices"][0]["message"]["content"]
                    parsed = _parse_llm_json(content)
                    if parsed and parsed.get("caller_reply"):
                        bullets = parsed.get("summary_bullets")
                        if not isinstance(bullets, list) or len(bullets) == 0:
                            bullets = [f"[{detected_tag}] {parsed.get('cleaned_transcript', raw_transcript)}", f"Replied in {language or 'English'}."]
                        return {
                            "cleaned_transcript": str(parsed.get("cleaned_transcript") or raw_transcript),
                            "caller_reply": str(parsed["caller_reply"]),
                            "summary_bullets": [str(b) for b in bullets[:2]],
                            "llm_provider": "groq",
                        }
        except Exception as e:
            print(f"Groq LLM error: {e}")

    # 2. Secondary: Hugging Face Router (Qwen/Qwen2.5-7B-Instruct)
    if hf_token:
        try:
            async with httpx.AsyncClient(timeout=20.0) as client:
                resp = await client.post(
                    "https://router.huggingface.co/v1/chat/completions",
                    headers={"Authorization": f"Bearer {hf_token}", "Content-Type": "application/json"},
                    json={
                        "model": "Qwen/Qwen2.5-7B-Instruct",
                        "temperature": 0.3,
                        "messages": [
                            {"role": "system", "content": system_prompt},
                            {"role": "user", "content": user_prompt},
                        ],
                    },
                )
                if resp.status_code == 200:
                    content = resp.json()["choices"][0]["message"]["content"]
                    parsed = _parse_llm_json(content)
                    if parsed and parsed.get("caller_reply"):
                        bullets = parsed.get("summary_bullets")
                        if not isinstance(bullets, list) or len(bullets) == 0:
                            bullets = [f"[{detected_tag}] {parsed.get('cleaned_transcript', raw_transcript)}", f"Replied in {language or 'English'}."]
                        return {
                            "cleaned_transcript": str(parsed.get("cleaned_transcript") or raw_transcript),
                            "caller_reply": str(parsed["caller_reply"]),
                            "summary_bullets": [str(b) for b in bullets[:2]],
                            "llm_provider": "huggingface",
                        }
        except Exception as e:
            print(f"HF LLM error: {e}")

    # 3. Deterministic Local Fallback
    cleaned_local = _clean_filler_fallback(raw_transcript)
    return {
        "cleaned_transcript": cleaned_local,
        "caller_reply": fallback_reply,
        "summary_bullets": [
            f"[{detected_tag}] Caller said: {cleaned_local}",
            "Assistant acknowledged and logged for post-class summary.",
        ],
        "llm_provider": "local-fallback",
    }


@app.post("/api/nlp/process")
async def nlp_process_endpoint(req: NLPProcessRequest):
    # Resolve owner context if not provided
    owner_context = (req.owner_context or "").strip()
    if not owner_context:
        try:
            sess = store.get_session(req.session_id or "") if req.session_id else None
            handle = sess.get("owner_handle", "ganesh") if sess else "ganesh"
            prof = store.get_owner_profile(handle)
            owner_context = prof.get("context", "Busy right now")
        except Exception:
            owner_context = "Busy right now"

    try:
        from engine_pkg.nlp.engine import process_with_nlp_structured
        res = process_with_nlp_structured(req.text, req.session_id or "")
        intent = res.get("intent", "general_query")
        tag = res.get("tag", "General")
        detected_lang = req.language or res.get("language", "en")
        slots = res.get("slots", {})
        model_used = res.get("model", "IndicBERTv2-ONNX")
        fallback_reply = res.get("response", "")
    except Exception:
        intent = "general_query"
        tag = "General"
        detected_lang = req.language or "en"
        slots = {}
        model_used = "Rule-Fallback"
        fallback_reply = await process_text(req.text, req.session_id or "")

    llm_out = await generate_wispr_llm_response(
        raw_transcript=req.text,
        detected_tag=tag,
        owner_context=owner_context,
        language=detected_lang,
        fallback_reply=fallback_reply,
    )

    return {
        "text": req.text,
        "raw_transcript": req.text,
        "cleaned_transcript": llm_out["cleaned_transcript"],
        "response": llm_out["caller_reply"],
        "caller_reply": llm_out["caller_reply"],
        "summary_bullets": llm_out["summary_bullets"],
        "intent": intent,
        "tag": tag,
        "language": detected_lang,
        "slots": slots,
        "model": model_used,
        "llm_provider": llm_out["llm_provider"],
        "session_id": req.session_id,
    }

@app.post("/api/owner/profile")
async def save_owner_profile(req: OwnerProfileRequest):
    return store.save_owner_profile(req.handle, req.name, req.context, req.languages)

@app.get("/api/owner/profile/{handle}")
async def get_owner_profile(handle: str):
    return store.get_owner_profile(handle)

@app.get("/api/owner/profile")
async def get_latest_owner_profile():
    return store.get_owner_profile("ganesh")

@app.post("/api/outbound/create")
async def create_outbound_call(req: OutboundCreateRequest):
    session_id = f"out-{uuid.uuid4().hex[:6]}"
    sched = req.scheduled_time or "Immediate"
    item = store.create_outbound_call(session_id, req.recipient, req.directive, req.delivery_mode, sched)
    expires_at = (datetime.utcnow() + timedelta(hours=24)).isoformat()
    store.save_session(
        session_id,
        f"in_{uuid.uuid4().hex[:8]}",
        session_id,
        "ganesh",
        expires_at,
        call_data={"recipient": req.recipient, "directive": req.directive, "delivery_mode": req.delivery_mode, "scheduled_time": sched},
    )
    return {"success": True, **item}

@app.get("/api/outbound/list")
async def list_outbound_calls():
    return {"items": store.list_outbound_calls()}

@app.post("/api/history/save")
async def save_full_call_history(req: SaveHistoryRequest):
    store.save_call_history_and_notify(
        req.session_id,
        req.caller_name or "Caller",
        req.call_type or "inbound",
        req.tag or "General",
        req.caller_language or "en",
        req.transcript,
        req.summary,
        req.duration,
    )
    return {"success": True, "session_id": req.session_id}

@app.get("/api/history")
async def get_call_history():
    return {"items": store.get_call_history()}

@app.get("/api/notifications")
async def get_notifications():
    return store.get_notifications()

@app.post("/api/notifications/{notif_id}/read")
async def mark_notification_read(notif_id: int):
    store.mark_notification_read(notif_id)
    return {"success": True}

@app.post("/api/notifications/read-all")
async def mark_all_notifications_read():
    store.mark_all_notifications_read()
    return {"success": True}

@app.get("/api/calendar/ics/{session_id}")
async def get_calendar_ics(session_id: str):
    session = await get_session(session_id)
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
LOCATION:sandesh.ai/c/{session.get('owner_handle', 'guest')}
END:VEVENT
END:VCALENDAR"""
    return HTMLResponse(content=ics_content, media_type="text/calendar")

@app.get("/api/calendar/gslink/{session_id}")
async def google_calendar_link(session_id: str):
    session = await get_session(session_id)
    base_url = "https://www.google.com/calendar/render"
    params = {
        "text": session.get("context", "Sandesh AI Call"),
        "dates": datetime.utcnow().strftime("%Y%m%d") + "/" + (datetime.utcnow() + timedelta(hours=1)).strftime("%Y%m%d"),
        "details": f"Voice call session - {session.get('in_token', 'unknown token')}",
    }
    return {"google_calendar_url": f"{base_url}?{urllib.parse.urlencode(params)}"}

@app.post("/api/tts")
async def synthesize_tts(req: TTSRequest):
    """Free Microsoft Edge Neural TTS with Male & Female Indian voice selection"""
    import edge_tts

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

@app.get("/")
async def root():
    return {
        "message": "Sandesh AI Backend API",
        "version": "1.0.0",
        "database": "mongodb" if store.use_mongo else "sqlite",
    }

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=int(os.getenv("PORT", 8000)))
