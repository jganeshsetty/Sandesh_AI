# Sandesh AI — Voice-First Call Assistant for India

**Sandesh AI** is a multilingual, voice-first call assistant that handles missed calls and scheduled voice conversations in **English, Kannada, Hindi, Tamil, Telugu, and Marathi** — with **zero phone numbers required** and **no app installation** for callers.

Built for **Scaler × Wispr Flow ("India Runs on Voice")**.

---

## Why Sandesh AI?

In India, traditional voicemail is rarely used, yet missed calls during classes, labs, meetings, or commutes often involve urgent deliveries, family check-ins, or important callbacks. Sandesh AI replaces missed-call dead ends with a **private, phone-style AI voice room** accessible via a single link.

---

## Core Workflows

### 1. Informational Landing Page (`/`)
- Explains what Sandesh AI does, how it works, how to set it up, and how to use it daily.
- Features smooth-scrolling section navigation (`Project Info`, `Features`, `How It Works`, `How to Setup`, `How to Use`, `FAQ`) with **two dedicated entry options**:

### 2. Option 1 — Setup Calling Message (`/setup`)
- **5-Step Voice-First Journey** (asks each question aloud using Web Speech TTS and captures answers via Web Speech STT, with a **"Continue Manually"** toggle at every step):
  1. **Your Name** *(no phone number collected)*
  2. **Current Busy Context** *(e.g., "In college lab till 5:00 PM")*
  3. **Preferred Languages** *(English, Kannada, Hindi, Tamil, Telugu, Marathi)*
  4. **Permanent Handle** *(claims `sandesh.ai/c/<handle>`)*
  5. **Summary & Call-Rejection Message** *(generates your permanent link + copyable auto-reply SMS with Android, iPhone, WhatsApp, and Truecaller instructions)*
- **Isolated Navigation:** Inside Option 1, users access **Setup**, **Call History**, and **Notifications**.

### 3. Option 2 — Call or Schedule a Call (`/dashboard`)
- Generate shareable outbound voice links for anyone you want to reach:
  - **Call Link Now** (immediate voice room)
  - **Schedule Time** (date/time picker + **Google Calendar** deep link & **`.ics` calendar export**)
  - **Use When Visited** (activates when the recipient opens the link)
- **Isolated Navigation:** Inside Option 2, users access **Make / Schedule Call**, **Call History**, and **Notifications**.

### 4. Phone-Style Live Voice Call Room (`/c/[slug]` & `/call/[sessionId]`)
- Every caller opening `/c/<handle>` is minted a **fresh, isolated single-use session** (`POST /api/sessions/mint`) so callers never share history.
- Familiar smartphone call UI with **Live Timer**, **Mute**, **Speaker On/Off**, **Language Selector**, **Female / Male Neural Voice Toggle**, **Call Scratchpad Notes**, and **End Call & Save Summary**.
- **Low-Latency Voice Pipeline:**
  - **STT:** Browser Web Speech API (`en-IN`, `kn-IN`, `hi-IN`, `ta-IN`, `te-IN`) with text input fallback.
  - **NLP:** Fine-tuned `ai4bharat/IndicBERTv2-MLM-only` ONNX model (`sandesh_nlp.onnx`) with hybrid rule safeguard for 7 intents (`urgent_delivery`, `emergency_medical`, `schedule_callback`, `ask_location_status`, `family_checkin`, `spam_deflection`, `general_query`) and BIO slot extraction.
  - **TTS:** Free **Microsoft Edge Neural TTS (`edge-tts`)** with Male & Female Indian voices (`en-IN-NeerjaNeural` / `en-IN-PrabhatNeural`, `kn-IN-SapnaNeural` / `kn-IN-GaganNeural`, `hi-IN-SwaraNeural` / `hi-IN-MadhurNeural`, `ta-IN-PallaviNeural` / `ta-IN-ValluvarNeural`, `te-IN-ShrutiNeural` / `te-IN-MohanNeural`, `mr-IN-AarohiNeural` / `mr-IN-ManoharNeural`) and browser `speechSynthesis` fallback.

### 5. Unified Call History & Post-Class Notifications (`/call-history` & `/notifications`)
- **Call History:** Unified archive for both Inbound and Outbound calls, filterable by call type and AI tags (`Emergency`, `Urgent`, `Family`, `Callback`, `Spam`, `General`), with expandable transcripts and `.ics` export.
- **Notifications:** Post-class / post-meeting digest with **Browser Notification Permission** (`Notification.requestPermission()`) for instant desktop/mobile alerts.

---

## Architecture

```
Caller / Owner Browser (Next.js 14 + Tailwind CSS)
   │
   ├── Voice Input (Web Speech API) ──▶ POST /api/nlp/process ──▶ IndicBERTv2 ONNX + Hybrid Engine
   ├── Voice Output (Audio / TTS)   ◀── POST /api/tts         ◀── edge-tts (Male & Female Neural Voices)
   └── Sessions / History / Alerts  ◀─▶ FastAPI Backend       ◀─▶ MongoDB Atlas (MONGODB_URI) or SQLite
```

---

## Project Structure

```text
sandesh_AI/
├── backend/
│   ├── app.py                     # FastAPI server, REST & WebSocket endpoints, /api/tts
│   ├── db_store.py                # Dual persistence: MongoDB Atlas (MONGODB_URI) + SQLite fallback
│   ├── requirements.txt           # Backend Python dependencies
│   ├── engine_pkg/nlp/engine.py   # IndicBERTv2 ONNX runtime + hybrid classifier & guardrails
│   └── models/                    # model_meta.json, tokenizer/, and sandesh_nlp.onnx (local)
├── frontend/
│   ├── app/
│   │   ├── page.tsx               # Informational Landing Page
│   │   ├── setup/page.tsx         # Option 1: 5-step Voice-First Setup Journey
│   │   ├── dashboard/page.tsx     # Option 2: Call or Schedule Outbound Links
│   │   ├── call-history/page.tsx  # Unified Call History (Inbound + Outbound)
│   │   ├── notifications/page.tsx # Post-Class Notifications & Browser Permission
│   │   ├── c/[slug]/page.tsx      # Caller intake route (mints isolated session)
│   │   └── call/[sessionId]/page.tsx # Phone-style live call interface
│   ├── components/                # Responsive Header (mobile drawer) & Footer
│   ├── lib/api.ts                 # Dynamic backend URL resolver
│   ├── public/logo.jpg            # Project logo
│   └── vercel.json                # Vercel deployment config
├── colab/train_sandesh_nlp.ipynb  # IndicBERTv2 fine-tuning guide
├── render.yaml                    # Render backend deployment blueprint
├── docker-compose.yml             # Local Docker setup
└── .env.example                   # Environment variable template (Zero-Secret Boot supported)
```

---

## Running Locally (Zero-Secret Boot)

Sandesh AI runs out of the box **without any `.env` keys** (uses local SQLite + Browser Web Speech + `edge-tts`).

### 1. Start the Backend (FastAPI)
```bash
cd backend
pip install -r requirements.txt
uvicorn app:app --host 0.0.0.0 --port 8000
```
- API Docs: `http://localhost:8000/docs`
- Health Check: `http://localhost:8000/health`

### 2. Start the Frontend (Next.js 14)
```bash
cd frontend
npm install
npm run dev
```
- Web App: `http://localhost:3000`

---

## Deployment (Render + Vercel + MongoDB Atlas)

### Backend on Render
1. Create a **Web Service** on [Render](https://dashboard.render.com) connected to your GitHub repo.
2. Set **Root Directory** to `backend`.
3. **Build Command:** `pip install -r requirements.txt`
4. **Start Command:** `uvicorn app:app --host 0.0.0.0 --port $PORT`
5. Add Environment Variables:
   - `MONGODB_URI` = Your MongoDB Atlas connection string *(ensure Atlas Network Access allows `0.0.0.0/0`)*
   - `PYTHON_VERSION` = `3.11.9`

### Frontend on Vercel
1. Import your GitHub repo on [Vercel](https://vercel.com/new) and set **Root Directory** to `frontend`.
2. Add Environment Variable:
   - `NEXT_PUBLIC_API_URL` = `https://<your-render-backend>.onrender.com` *(no trailing slash)*
3. In **Settings → Deployment Protection**, ensure **Vercel Authentication** is turned **Off** for public access so callers on other phones can open `/c/<handle>` and `/call/<sessionId>` links without signing in.

---

## Key Backend API Endpoints

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/health` | Service & database status (`mongodb` or `sqlite`) |
| `POST` | `/api/owner/profile` | Save owner name, busy context, languages, and handle |
| `GET` | `/api/owner/profile/{handle}` | Fetch owner profile for caller intake |
| `POST` | `/api/sessions/mint` | Mint an isolated single-use caller session |
| `GET` | `/api/sessions/{session_id}` | Fetch session metadata & outbound directive |
| `POST` | `/api/outbound/create` | Create immediate, scheduled, or on-visit outbound link |
| `POST` | `/api/nlp/process` | Classify intent, tag, language, and generate reply |
| `POST` | `/api/tts` | Synthesize Male/Female neural speech audio (`audio/mpeg`) |
| `POST` | `/api/history/save` | Persist call transcript, summary, and emit notification |
| `GET` | `/api/history` | Retrieve unified inbound & outbound call history |
| `GET` | `/api/notifications` | Retrieve post-class notifications & unread count |
