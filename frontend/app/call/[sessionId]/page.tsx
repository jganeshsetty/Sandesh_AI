"use client";

import { useState, useEffect, useRef, Suspense } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { getApiBase } from "@/lib/api";

interface Turn {
  sender: "Caller" | "Assistant";
  text: string;
  rawText?: string;
  sttProvider?: string;
}

const LANG_CODES: Record<string, string> = {
  "English": "en-IN",
  "Kannada": "kn-IN",
  "Hindi": "hi-IN",
  "Tamil": "ta-IN",
  "Telugu": "te-IN",
  "Marathi": "mr-IN",
};

const SHORT_LANG: Record<string, string> = {
  "English": "en",
  "Kannada": "kn",
  "Hindi": "hi",
  "Tamil": "ta",
  "Telugu": "te",
  "Marathi": "mr",
};

function CallRoomInner({ sessionId }: { sessionId: string }) {
  const searchParams = useSearchParams();
  const [ownerName, setOwnerName] = useState(searchParams.get("owner") || "Ganesh");
  const [ownerContext, setOwnerContext] = useState("Busy right now");
  const callType = searchParams.get("type") === "outbound" || sessionId.startsWith("out-") ? "outbound" : "inbound";

  const [seconds, setSeconds] = useState(0);
  const [isMuted, setIsMuted] = useState(false);
  const [isSpeaker, setIsSpeaker] = useState(true);
  const [isListening, setIsListening] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [callerLang, setCallerLang] = useState("English");
  const [voiceGender, setVoiceGender] = useState<"female" | "male">("female");
  const [showNotes, setShowNotes] = useState(false);
  const [noteText, setNoteText] = useState("");
  const [notesSaved, setNotesSaved] = useState(false);
  const [callEnded, setCallEnded] = useState(false);

  const [turns, setTurns] = useState<Turn[]>([
    {
      sender: "Assistant",
      text: `Namaste! You have reached ${ownerName}’s Sandesh AI assistant. How can I help you right now?`,
    },
  ]);
  const [detectedTag, setDetectedTag] = useState("General");
  const [summaryBullets, setSummaryBullets] = useState<string[]>([]);
  const [showRawMap, setShowRawMap] = useState<Record<number, boolean>>({});
  const [inputText, setInputText] = useState("");
  const [isProcessing, setIsProcessing] = useState(false);

  const recognitionRef = useRef<any>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const silenceTimerRef = useRef<number | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const transcriptEndRef = useRef<HTMLDivElement>(null);

  // Call timer
  useEffect(() => {
    if (callEnded) return;
    const interval = setInterval(() => {
      setSeconds((prev) => prev + 1);
    }, 1000);
    return () => clearInterval(interval);
  }, [callEnded]);

  // Load session details (outbound directive / owner handle) if opened directly on another phone
  useEffect(() => {
    let active = true;
    const loadSession = async () => {
      try {
        const res = await fetch(`${getApiBase()}/api/sessions/${sessionId}`);
        if (res.ok && active) {
          const data = await res.json();
          if (data.owner_handle) {
            const profRes = await fetch(`${getApiBase()}/api/owner/profile/${data.owner_handle}`);
            if (profRes.ok && active) {
              const prof = await profRes.json();
              if (prof.name) setOwnerName(prof.name);
              if (prof.context) setOwnerContext(prof.context);
            }
          }
          if (data.call_data) {
            const cd = typeof data.call_data === "string" ? JSON.parse(data.call_data) : data.call_data;
            if (cd.directive) {
              const greeting = `Namaste${cd.recipient ? " " + cd.recipient : ""}! ${cd.directive}`;
              setTurns([{ sender: "Assistant", text: greeting }]);
              speakText(greeting, "English");
              return;
            }
          }
        }
      } catch {
        // Fallback greeting
      }
      if (active) {
        speakText(turns[0].text, "English");
      }
    };
    loadSession();
    return () => {
      active = false;
      if (typeof window !== "undefined" && "speechSynthesis" in window) {
        window.speechSynthesis.cancel();
      }
      if (recognitionRef.current) {
        try {
          recognitionRef.current.stop();
        } catch {}
      }
    };
  }, [sessionId]);

  useEffect(() => {
    transcriptEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [turns]);

  const formatTime = (totalSec: number) => {
    const mins = String(Math.floor(totalSec / 60)).padStart(2, "0");
    const secs = String(totalSec % 60).padStart(2, "0");
    return `${mins}:${secs}`;
  };

  const stopAllAudio = () => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current = null;
    }
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
    setIsSpeaking(false);
  };

  const speakText = async (text: string, langLabel: string, genderOverride?: "female" | "male") => {
    if (!isSpeaker || typeof window === "undefined") return;
    stopAllAudio();
    const clean = text.replace(/^\[[A-Z]+\]\s*/, "").trim();
    if (!clean) return;
    const chosenGender = genderOverride || voiceGender;

    try {
      setIsSpeaking(true);
      const res = await fetch(`${getApiBase()}/api/tts`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          text: clean,
          language: langLabel,
          gender: chosenGender,
        }),
      });
      if (res.ok) {
        const blob = await res.blob();
        const url = URL.createObjectURL(blob);
        const audio = new Audio(url);
        audioRef.current = audio;
        audio.onended = () => {
          setIsSpeaking(false);
          URL.revokeObjectURL(url);
        };
        audio.onerror = () => {
          setIsSpeaking(false);
        };
        await audio.play();
        return;
      }
    } catch {
      // Fall back to browser speechSynthesis
    }

    if ("speechSynthesis" in window) {
      const utter = new SpeechSynthesisUtterance(clean);
      utter.lang = LANG_CODES[langLabel] || "en-IN";
      utter.rate = 1.04;
      utter.onstart = () => setIsSpeaking(true);
      utter.onend = () => setIsSpeaking(false);
      utter.onerror = () => setIsSpeaking(false);
      window.speechSynthesis.speak(utter);
    } else {
      setIsSpeaking(false);
    }
  };

  const stopRecordingResources = () => {
    if (silenceTimerRef.current) {
      window.clearTimeout(silenceTimerRef.current);
      silenceTimerRef.current = null;
    }
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== "inactive") {
      try {
        mediaRecorderRef.current.stop();
      } catch {}
    }
    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach((t) => t.stop());
      mediaStreamRef.current = null;
    }
    if (audioCtxRef.current) {
      try {
        audioCtxRef.current.close();
      } catch {}
      audioCtxRef.current = null;
    }
    setIsListening(false);
  };

  const startBrowserWebSpeech = () => {
    const SpeechRec = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRec) {
      alert("Voice capture is unavailable in this browser. Please type your message below.");
      return;
    }
    const rec = new SpeechRec();
    rec.lang = LANG_CODES[callerLang] || "en-IN";
    rec.interimResults = false;
    recognitionRef.current = rec;
    setIsListening(true);
    rec.onresult = (event: any) => {
      const spoken = event.results[0][0].transcript;
      if (spoken) {
        handleSendUtterance(spoken, "browser");
      }
    };
    rec.onerror = () => setIsListening(false);
    rec.onend = () => setIsListening(false);
    rec.start();
  };

  const toggleMicListen = async () => {
    if (isMuted || callEnded) return;

    // If already listening, stop recording / recognition cleanly
    if (isListening) {
      if (mediaRecorderRef.current && mediaRecorderRef.current.state === "recording") {
        stopRecordingResources();
      } else if (recognitionRef.current) {
        try {
          recognitionRef.current.stop();
        } catch {}
        setIsListening(false);
      }
      return;
    }

    stopAllAudio();

    if (typeof window === "undefined" || !navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === "undefined") {
      startBrowserWebSpeech();
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      mediaStreamRef.current = stream;

      const mimeType = MediaRecorder.isTypeSupported("audio/webm;codecs=opus")
        ? "audio/webm;codecs=opus"
        : MediaRecorder.isTypeSupported("audio/webm")
        ? "audio/webm"
        : MediaRecorder.isTypeSupported("audio/ogg")
        ? "audio/ogg"
        : "";

      const recorder = mimeType ? new MediaRecorder(stream, { mimeType }) : new MediaRecorder(stream);
      mediaRecorderRef.current = recorder;
      const chunks: Blob[] = [];

      recorder.ondataavailable = (e) => {
        if (e.data && e.data.size > 0) chunks.push(e.data);
      };

      recorder.onstop = async () => {
        const blob = new Blob(chunks, { type: mimeType || "audio/webm" });
        if (blob.size < 400) return;

        setIsProcessing(true);
        try {
          const formData = new FormData();
          formData.append("audio", blob, mimeType.includes("ogg") ? "speech.ogg" : "speech.webm");
          formData.append("language", SHORT_LANG[callerLang] || "auto");

          const sttRes = await fetch(`${getApiBase()}/api/stt/transcribe`, {
            method: "POST",
            body: formData,
          });

          if (sttRes.ok) {
            const sttData = await sttRes.json();
            if (sttData.text) {
              setIsProcessing(false);
              await handleSendUtterance(sttData.text, sttData.provider || "groq");
              return;
            }
          }
          // 503 or empty -> graceful fallback to Browser Web Speech API
          setIsProcessing(false);
          startBrowserWebSpeech();
        } catch {
          setIsProcessing(false);
          startBrowserWebSpeech();
        }
      };

      // Silence detection via Web Audio AnalyserNode
      try {
        const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
        const audioCtx = new AudioCtx();
        audioCtxRef.current = audioCtx;
        const source = audioCtx.createMediaStreamSource(stream);
        const analyser = audioCtx.createAnalyser();
        analyser.fftSize = 512;
        source.connect(analyser);
        const dataArr = new Uint8Array(analyser.frequencyBinCount);
        let heardSpeech = false;
        let lastSoundTime = Date.now();

        const checkSilence = () => {
          if (!mediaRecorderRef.current || mediaRecorderRef.current.state !== "recording") return;
          analyser.getByteFrequencyData(dataArr);
          let sum = 0;
          for (let i = 0; i < dataArr.length; i++) sum += dataArr[i];
          const avg = sum / dataArr.length;
          if (avg > 12) {
            heardSpeech = true;
            lastSoundTime = Date.now();
          } else if (heardSpeech && Date.now() - lastSoundTime > 1700) {
            stopRecordingResources();
            return;
          }
          silenceTimerRef.current = window.setTimeout(checkSilence, 150);
        };
        silenceTimerRef.current = window.setTimeout(checkSilence, 250);
      } catch {
        // Auto-stop safety cap at 12s if AnalyserNode is unavailable
        silenceTimerRef.current = window.setTimeout(() => stopRecordingResources(), 12000);
      }

      recorder.start();
      setIsListening(true);
    } catch {
      startBrowserWebSpeech();
    }
  };

  const handleSendUtterance = async (customText?: string, sttProvider?: string) => {
    const textToSend = (customText ?? inputText).trim();
    if (!textToSend || isProcessing || callEnded) return;

    setInputText("");
    const turnIdx = turns.length;
    setTurns((prev) => [...prev, { sender: "Caller", text: textToSend, rawText: textToSend, sttProvider }]);
    setIsProcessing(true);

    try {
      const res = await fetch(`${getApiBase()}/api/nlp/process`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          text: textToSend,
          session_id: sessionId,
          owner_context: ownerContext,
          language: callerLang,
        }),
      });
      if (res.ok) {
        const data = await res.json();
        const reply = data.caller_reply || data.response || `Got it. I have notified ${ownerName}.`;
        const cleaned = data.cleaned_transcript || textToSend;
        if (data.tag) setDetectedTag(data.tag);
        if (Array.isArray(data.summary_bullets) && data.summary_bullets.length > 0) {
          setSummaryBullets(data.summary_bullets);
        }
        setTurns((prev) => {
          const updated = prev.map((item, idx) =>
            idx === turnIdx ? { ...item, text: cleaned, rawText: textToSend } : item
          );
          return [...updated, { sender: "Assistant", text: reply }];
        });
        speakText(reply, callerLang);
      } else {
        const fallback = `Got it. I will notify ${ownerName} right away.`;
        setTurns((prev) => [...prev, { sender: "Assistant", text: fallback }]);
        speakText(fallback, callerLang);
      }
    } catch {
      const fallback = `Understood. ${ownerName} will receive your summary immediately.`;
      setTurns((prev) => [...prev, { sender: "Assistant", text: fallback }]);
      speakText(fallback, callerLang);
    } finally {
      setIsProcessing(false);
    }
  };

  const handleEndCall = async () => {
    setCallEnded(true);
    stopRecordingResources();
    stopAllAudio();

    const callerMessages = turns.filter((t) => t.sender === "Caller").map((t) => t.text);
    const summaryText =
      summaryBullets.length > 0
        ? `${summaryBullets.join(" • ")}${noteText ? ` (Note: ${noteText})` : ""}`
        : callerMessages.length > 0
        ? `${callerMessages.join(" ")} ${noteText ? `(Note: ${noteText})` : ""}`.trim()
        : "Caller connected and listened to status update.";

    try {
      await fetch(`${getApiBase()}/api/history/save`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          session_id: sessionId,
          caller_name: callType === "outbound" ? "Scheduled Contact" : "Voice Caller",
          call_type: callType,
          tag: detectedTag,
          caller_language: callerLang.slice(0, 2).toLowerCase(),
          transcript: turns,
          summary: summaryText,
          duration: seconds,
        }),
      });

      if (typeof window !== "undefined" && "Notification" in window && Notification.permission === "granted") {
        new Notification(`${detectedTag} Call Summary • Sandesh AI`, {
          body: summaryText,
        });
      }
    } catch {
      // Silent fallback
    }
  };

  const handleMuteToggle = () => {
    const next = !isMuted;
    setIsMuted(next);
    if (next && isListening && recognitionRef.current) {
      recognitionRef.current.stop();
      setIsListening(false);
    }
  };

  const handleSpeakerToggle = () => {
    const next = !isSpeaker;
    setIsSpeaker(next);
    if (!next) {
      stopAllAudio();
    }
  };

  return (
    <>
      <Header />
      <main className="w-full pt-20 sm:pt-24 pb-10 bg-surface min-h-screen flex items-center justify-center p-3 sm:p-6">
        <div className="w-full max-w-[430px] bg-surface-container-lowest rounded-[34px] shadow-[6px_6px_0px_#141414] p-5 sm:p-6 relative overflow-hidden flex flex-col justify-between border-2 border-[#141414]">
          {/* Top Speaker Slit */}
          <div className="w-16 h-1 bg-surface-container-highest rounded-full mx-auto mb-3 opacity-75"></div>

          {/* 1. Top Call Header */}
          <div className="flex flex-col items-center">
            <div className="inline-flex items-center gap-1.5 bg-secondary-fixed text-on-surface rounded-full px-3 py-1 shadow-sm">
              <span className="material-symbols-outlined text-xs leading-none">lock</span>
              <span className="font-label-sm tracking-wide">
                Private Call • {detectedTag}
              </span>
            </div>
            <div className="font-label-md text-secondary mt-2 tracking-widest tabular-nums font-mono">
              {callEnded ? "Call Ended" : formatTime(seconds)}
            </div>
          </div>

          {/* 2. Center Voice Stage */}
          <div className="flex flex-col items-center my-2 relative">
            <div className="relative w-32 h-32 sm:w-36 sm:h-36 flex items-center justify-center my-1">
              {!callEnded && (isSpeaking || isListening) && (
                <>
                  <div className="absolute inset-0 rounded-full bg-secondary-container/50 animate-ping opacity-30"></div>
                  <div className="absolute inset-3 rounded-full bg-primary-fixed/60 animate-pulse"></div>
                </>
              )}
              <div className="absolute inset-5 rounded-full bg-secondary-fixed/90"></div>
              <button
                type="button"
                onClick={toggleMicListen}
                disabled={callEnded || isMuted}
                className={`relative z-10 w-[74px] h-[74px] rounded-full flex items-center justify-center shadow-[3px_3px_0px_#141414] transition-transform cursor-pointer ${
                  isListening
                    ? "bg-primary-container text-white scale-105"
                    : "bg-inverse-surface text-white hover:scale-105"
                }`}
                title={isMuted ? "Unmute to speak" : "Tap to speak"}
              >
                <span className="material-symbols-outlined text-[32px]">
                  {isMuted ? "mic_off" : isListening ? "graphic_eq" : "mic"}
                </span>
              </button>
            </div>

            <div className="text-center mt-1">
              <h1 className="font-headline-md text-[24px] text-on-surface tracking-tight font-serif font-bold">
                {ownerName}’s Assistant
              </h1>
              <div className="flex items-center justify-center gap-2 mt-1">
                <span className={`w-2 h-2 rounded-full ${callEnded ? "bg-secondary" : isListening ? "bg-error animate-ping" : "bg-primary-container animate-pulse"}`}></span>
                <p className="font-body-sm text-secondary">
                  {callEnded
                    ? "Saved to Call History & Notifications"
                    : isListening
                    ? "Listening... Speak now"
                    : isSpeaking
                    ? "Assistant speaking..."
                    : isProcessing
                    ? "IndicBERT thinking..."
                    : "Tap mic above or type below"}
                </p>
              </div>
            </div>

            {/* Language & Voice Gender Selector */}
            {!callEnded && (
              <div className="mt-2.5 flex flex-wrap items-center justify-center gap-2">
                <select
                  value={callerLang}
                  onChange={(e) => setCallerLang(e.target.value)}
                  className="bg-surface-container-low border border-[#E6E6E2] rounded-full px-3 py-1 text-xs font-semibold text-on-surface min-h-[34px]"
                  aria-label="Caller Language"
                >
                  {Object.keys(LANG_CODES).map((l) => (
                    <option key={l} value={l}>{l}</option>
                  ))}
                </select>
                <div className="inline-flex rounded-full bg-surface-container-low border border-[#E6E6E2] p-0.5">
                  <button
                    type="button"
                    onClick={() => setVoiceGender("female")}
                    className={`px-3 py-1 rounded-full text-xs font-semibold transition-all cursor-pointer ${
                      voiceGender === "female" ? "bg-primary-container text-white" : "text-secondary"
                    }`}
                  >
                    Female Voice
                  </button>
                  <button
                    type="button"
                    onClick={() => setVoiceGender("male")}
                    className={`px-3 py-1 rounded-full text-xs font-semibold transition-all cursor-pointer ${
                      voiceGender === "male" ? "bg-inverse-surface text-white" : "text-secondary"
                    }`}
                  >
                    Male Voice
                  </button>
                </div>
              </div>
            )}

            {/* Live Transcript Window with Flow-Cleaned Badge */}
            <div className="w-full bg-surface-container-low rounded-2xl p-3.5 mt-3 space-y-2 text-left border border-[#E6E6E2] max-h-[190px] overflow-y-auto">
              {turns.map((t, i) => {
                const showRaw = !!showRawMap[i];
                const hasRawDiff = t.sender === "Caller" && t.rawText && t.rawText.trim() !== t.text.trim();
                return (
                  <div
                    key={i}
                    className={`flex flex-col gap-1 rounded-xl p-2.5 ${
                      t.sender === "Assistant" ? "bg-white border border-[#F0EDEC]" : "bg-white/60 border border-[#E6E6E2]"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`font-label-sm font-bold text-xs ${
                          t.sender === "Assistant" ? "text-primary" : "text-secondary"
                        }`}
                      >
                        {t.sender}
                      </span>
                      {t.sender === "Caller" && (
                        <div className="flex items-center gap-1.5">
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#FFF2EC] text-primary text-[10px] font-bold">
                            <span className="w-1.5 h-1.5 rounded-full bg-primary-container"></span>
                            Flow-Cleaned{t.sttProvider ? ` • ${t.sttProvider}` : ""}
                          </span>
                          {hasRawDiff && (
                            <button
                              type="button"
                              onClick={() => setShowRawMap((prev) => ({ ...prev, [i]: !prev[i] }))}
                              className="text-[10px] text-secondary underline cursor-pointer"
                            >
                              {showRaw ? "Hide raw" : "View raw speech"}
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                    <p className="font-body-sm text-on-surface leading-snug">{t.text}</p>
                    {showRaw && t.rawText && (
                      <p className="font-body-sm text-[11px] text-secondary italic border-t border-[#E6E6E2] pt-1">
                        Raw speech: “{t.rawText}”
                      </p>
                    )}
                  </div>
                );
              })}
              <div ref={transcriptEndRef} />
            </div>

            {/* Quick Voice/Text Input */}
            {!callEnded && (
              <div className="w-full mt-2.5 space-y-2">
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    handleSendUtterance();
                  }}
                  className="flex items-center gap-2"
                >
                  <input
                    type="text"
                    value={inputText}
                    onChange={(e) => setInputText(e.target.value)}
                    placeholder="Or type message to assistant..."
                    className="flex-1 min-h-[42px] px-3.5 py-2 rounded-full bg-surface border border-on-surface text-sm text-on-surface focus:outline-none"
                  />
                  <button
                    type="submit"
                    disabled={isProcessing}
                    className="min-h-[42px] px-4 rounded-full bg-on-surface text-white text-xs font-semibold cursor-pointer"
                  >
                    Send
                  </button>
                </form>

                <div className="flex flex-wrap gap-1.5 justify-center">
                  <button
                    className="text-[11px] px-2.5 py-1 bg-surface-container rounded-full text-secondary hover:text-on-surface cursor-pointer border border-[#E6E6E2]"
                    onClick={() => handleSendUtterance("Urgent parcel at the main gate, please collect.")}
                    type="button"
                  >
                    ⚡ Urgent Delivery
                  </button>
                  <button
                    className="text-[11px] px-2.5 py-1 bg-surface-container rounded-full text-secondary hover:text-on-surface cursor-pointer border border-[#E6E6E2]"
                    onClick={() => handleSendUtterance("Emergency medical update, please call back.")}
                    type="button"
                  >
                    🚨 Emergency
                  </button>
                  <button
                    className="text-[11px] px-2.5 py-1 bg-surface-container rounded-full text-secondary hover:text-on-surface cursor-pointer border border-[#E6E6E2]"
                    onClick={() => handleSendUtterance("Hey son, family checking in from home.")}
                    type="button"
                  >
                    ❤️ Family
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* 3. Phone-Native Control Dock */}
          {!callEnded ? (
            <div className="mt-3 pt-3 flex flex-col items-center border-t border-[#F0EDEC]">
              <div className="grid grid-cols-3 gap-4 w-full max-w-[270px] mb-4">
                {/* Mute */}
                <div className="flex flex-col items-center gap-1">
                  <button
                    className={`w-13 h-13 min-w-[52px] min-h-[52px] rounded-full flex items-center justify-center transition-all cursor-pointer shadow-[2px_2px_0px_#141414] border border-[#141414] ${
                      isMuted ? "bg-error-container text-error" : "bg-surface-container-lowest text-on-surface"
                    }`}
                    onClick={handleMuteToggle}
                    type="button"
                  >
                    <span className="material-symbols-outlined text-2xl">
                      {isMuted ? "mic_off" : "mic"}
                    </span>
                  </button>
                  <span className="font-label-sm text-secondary text-xs font-medium">
                    {isMuted ? "Muted" : "Mute"}
                  </span>
                </div>

                {/* Speaker */}
                <div className="flex flex-col items-center gap-1">
                  <button
                    className={`w-13 h-13 min-w-[52px] min-h-[52px] rounded-full flex items-center justify-center transition-all cursor-pointer shadow-[2px_2px_0px_#141414] border border-[#141414] ${
                      isSpeaker ? "bg-secondary-container text-primary" : "bg-surface-container-lowest text-on-surface"
                    }`}
                    onClick={handleSpeakerToggle}
                    type="button"
                  >
                    <span className="material-symbols-outlined text-2xl">
                      {isSpeaker ? "volume_up" : "volume_off"}
                    </span>
                  </button>
                  <span className="font-label-sm text-on-surface text-xs font-semibold">
                    {isSpeaker ? "Speaker On" : "Speaker Off"}
                  </span>
                </div>

                {/* Notes */}
                <div className="flex flex-col items-center gap-1">
                  <button
                    className="w-13 h-13 min-w-[52px] min-h-[52px] rounded-full bg-surface-container-lowest flex items-center justify-center transition-all cursor-pointer shadow-[2px_2px_0px_#141414] border border-[#141414] hover:bg-surface-container-low"
                    onClick={() => setShowNotes(true)}
                    type="button"
                  >
                    <span className="material-symbols-outlined text-on-surface text-2xl">edit_note</span>
                  </button>
                  <span className="font-label-sm text-secondary text-xs font-medium">Notes</span>
                </div>
              </div>

              {/* End Call */}
              <button
                className="w-full max-w-[270px] min-h-[52px] bg-error text-white rounded-full flex items-center justify-center gap-2 font-label-md tracking-wide shadow-[3px_3px_0px_#141414] border-2 border-[#141414] hover:opacity-95 cursor-pointer transition-all"
                onClick={handleEndCall}
                type="button"
              >
                <span className="material-symbols-outlined text-2xl">call_end</span>
                <span>End Call &amp; Save Summary</span>
              </button>
            </div>
          ) : (
            <div className="mt-4 pt-4 flex flex-col items-center gap-3 border-t border-[#F0EDEC]">
              <p className="font-body-sm text-secondary text-center">
                Call summary saved with tag <strong>{detectedTag}</strong>.
              </p>
              <div className="flex flex-col sm:flex-row gap-2.5 w-full">
                <Link
                  className="flex-1 min-h-[46px] bg-primary-container text-white rounded-full flex items-center justify-center gap-1.5 font-label-sm shadow-[2px_2px_0px_#141414] border-2 border-[#141414]"
                  href="/call-history"
                >
                  <span>Call History</span>
                </Link>
                <Link
                  className="flex-1 min-h-[46px] bg-surface-container-lowest text-on-surface rounded-full flex items-center justify-center gap-1.5 font-label-sm shadow-[2px_2px_0px_#141414] border-2 border-[#141414]"
                  href="/notifications"
                >
                  <span>Notifications</span>
                </Link>
              </div>
            </div>
          )}

          {/* Scratchpad Drawer */}
          {showNotes && (
            <div className="absolute inset-x-0 bottom-0 bg-surface-container-lowest p-5 rounded-t-[28px] shadow-2xl flex flex-col z-30 border-t-2 border-[#141414]">
              <div className="flex items-center justify-between pb-2">
                <span className="font-headline-sm text-on-surface font-bold">Call Scratchpad</span>
                <button
                  className="w-9 h-9 rounded-full bg-surface-container flex items-center justify-center text-on-surface cursor-pointer"
                  onClick={() => setShowNotes(false)}
                  type="button"
                >
                  <span className="material-symbols-outlined text-base">close</span>
                </button>
              </div>
              <textarea
                className="w-full h-24 p-3 bg-surface rounded-DEFAULT text-on-surface font-body-sm resize-none focus:outline-none border border-[#141414]"
                placeholder={`Add an internal note for ${ownerName}...`}
                value={noteText}
                onChange={(e) => setNoteText(e.target.value)}
              />
              <button
                className="mt-3 w-full min-h-[44px] py-2 rounded-full bg-on-surface text-white font-label-sm cursor-pointer"
                onClick={() => {
                  setNotesSaved(true);
                  setTimeout(() => {
                    setNotesSaved(false);
                    setShowNotes(false);
                  }, 800);
                }}
                type="button"
              >
                {notesSaved ? "✓ Note Attached!" : "Save Note"}
              </button>
            </div>
          )}
        </div>
      </main>
      <Footer />
    </>
  );
}

export default function CallPage({
  params,
}: {
  params: { sessionId: string };
}) {
  return (
    <Suspense fallback={<div className="min-h-screen bg-surface flex items-center justify-center p-6 font-label-md text-secondary">Connecting voice room...</div>}>
      <CallRoomInner sessionId={params.sessionId || "live-session"} />
    </Suspense>
  );
}
