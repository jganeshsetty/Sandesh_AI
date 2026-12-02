"use client";

import { useState, useEffect, useRef } from "react";
import { getApiBase } from "@/lib/api";

interface Turn {
  sender: "Caller" | "Assistant";
  text: string;
  rawText?: string;
  sttProvider?: string;
}

interface PublicCallerConfig {
  handle: string;
  session_id?: string;
  host_name: string;
  assistant_name: string;
  greeting: string;
  busy_status?: string;
  voice_gender?: "female" | "male";
  language?: string;
  languages?: string[];
  call_type?: string;
  directive?: string;
}

const LANG_CODES: Record<string, string> = {
  English: "en-IN",
  Kannada: "kn-IN",
  Hindi: "hi-IN",
  Tamil: "ta-IN",
  Telugu: "te-IN",
  Marathi: "mr-IN",
};

const SHORT_LANG: Record<string, string> = {
  English: "en",
  Kannada: "kn",
  Hindi: "hi",
  Tamil: "ta",
  Telugu: "te",
  Marathi: "mr",
};

export default function StandaloneCallerPage({
  params,
}: {
  params: { handle: string };
}) {
  const handle = params.handle || "demo";
  const decodedHandle = decodeURIComponent(handle);

  const [callState, setCallState] = useState<"incoming" | "active" | "ended">("incoming");
  const [loadingConfig, setLoadingConfig] = useState(true);
  const [notFoundError, setNotFoundError] = useState("");
  const [config, setConfig] = useState<PublicCallerConfig | null>(null);

  const [callerName, setCallerName] = useState("");
  const [callerLang, setCallerLang] = useState("English");
  const [voiceGender, setVoiceGender] = useState<"female" | "male">("female");
  const [seconds, setSeconds] = useState(0);
  const [isMuted, setIsMuted] = useState(false);
  const [isSpeaker, setIsSpeaker] = useState(true);
  const [isListening, setIsListening] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [chatMinimized, setChatMinimized] = useState(false);
  const [showNotes, setShowNotes] = useState(false);
  const [noteText, setNoteText] = useState("");
  const [notesSaved, setNotesSaved] = useState(false);
  const [showRawMap, setShowRawMap] = useState<Record<number, boolean>>({});
  const [inputText, setInputText] = useState("");
  const [detectedTag, setDetectedTag] = useState("General");
  const [summaryBullets, setSummaryBullets] = useState<string[]>([]);
  const [turns, setTurns] = useState<Turn[]>([]);
  const [savedConfirmed, setSavedConfirmed] = useState(false);

  const recognitionRef = useRef<any>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const silenceTimerRef = useRef<number | null>(null);
  const analyserAudioCtxRef = useRef<AudioContext | null>(null);
  const unlockedAudioCtxRef = useRef<AudioContext | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const ttsAbortRef = useRef<AbortController | null>(null);
  const ttsPlaybackIdRef = useRef(0);
  const activeObjectUrlsRef = useRef<Set<string>>(new Set());
  const transcriptEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let active = true;
    const loadConfig = async () => {
      setLoadingConfig(true);
      setNotFoundError("");
      try {
        const res = await fetch(`${getApiBase()}/api/public/caller/${encodeURIComponent(decodedHandle)}`);
        if (!res.ok) {
          if (active) setNotFoundError("This personal call link was not found or is unavailable.");
          return;
        }
        const data: PublicCallerConfig = await res.json();
        if (!active) return;
        setConfig(data);
        if (data.language && LANG_CODES[data.language]) {
          setCallerLang(data.language);
        }
        if (data.voice_gender === "male" || data.voice_gender === "female") {
          setVoiceGender(data.voice_gender);
        }
        const initialGreeting =
          data.directive ||
          data.greeting ||
          `Namaste! You have reached ${data.host_name}'s Sandesh AI assistant. How can I help you right now?`;
        setTurns([{ sender: "Assistant", text: initialGreeting }]);
      } catch {
        if (active) setNotFoundError("Unable to reach the voice server. Please try again.");
      } finally {
        if (active) setLoadingConfig(false);
      }
    };
    loadConfig();

    return () => {
      active = false;
      stopRecordingResources();
      stopAllAudio();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [decodedHandle]);

  useEffect(() => {
    if (callState !== "active") return;
    const interval = setInterval(() => {
      setSeconds((prev) => prev + 1);
    }, 1000);
    return () => clearInterval(interval);
  }, [callState]);

  useEffect(() => {
    if (!chatMinimized) {
      transcriptEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }
  }, [turns, chatMinimized]);

  const formatTime = (totalSec: number) => {
    const mins = String(Math.floor(totalSec / 60)).padStart(2, "0");
    const secs = String(totalSec % 60).padStart(2, "0");
    return `${mins}:${secs}`;
  };

  const stopAllAudio = () => {
    ttsPlaybackIdRef.current += 1;
    if (ttsAbortRef.current) {
      ttsAbortRef.current.abort();
      ttsAbortRef.current = null;
    }
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.src = "";
      audioRef.current = null;
    }
    activeObjectUrlsRef.current.forEach((url) => URL.revokeObjectURL(url));
    activeObjectUrlsRef.current.clear();
    setIsSpeaking(false);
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
    if (analyserAudioCtxRef.current) {
      try {
        analyserAudioCtxRef.current.close();
      } catch {}
      analyserAudioCtxRef.current = null;
    }
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {}
    }
    setIsListening(false);
  };

  const splitIntoSentences = (text: string): string[] => {
    const parts = text
      .split(/(?<=[.!?।])\s+/)
      .map((s) => s.trim())
      .filter(Boolean);
    return parts.length > 0 ? parts : [text];
  };

  const fetchSentenceAudioUrl = async (
    sentence: string,
    langCode: string,
    gender: "female" | "male",
    signal: AbortSignal
  ): Promise<string | null> => {
    try {
      const res = await fetch(`${getApiBase()}/api/tts/stream`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal,
        body: JSON.stringify({
          text: sentence,
          language: langCode,
          gender,
        }),
      });
      if (!res.ok) return null;
      const blob = await res.blob();
      if (signal.aborted || blob.size === 0) return null;
      const url = URL.createObjectURL(blob);
      activeObjectUrlsRef.current.add(url);
      return url;
    } catch {
      return null;
    }
  };

  const playAudioUrl = (url: string, playbackId: number): Promise<void> =>
    new Promise((resolve) => {
      if (ttsPlaybackIdRef.current !== playbackId) {
        URL.revokeObjectURL(url);
        activeObjectUrlsRef.current.delete(url);
        resolve();
        return;
      }
      const audio = new Audio(url);
      audioRef.current = audio;
      const cleanup = () => {
        URL.revokeObjectURL(url);
        activeObjectUrlsRef.current.delete(url);
        if (audioRef.current === audio) audioRef.current = null;
        resolve();
      };
      audio.onended = cleanup;
      audio.onerror = cleanup;
      audio.play().catch(cleanup);
    });

  const speakText = async (
    text: string,
    langLabel: string,
    genderOverride?: "female" | "male",
    forceSpeaker?: boolean
  ) => {
    if (!(forceSpeaker ?? isSpeaker) || typeof window === "undefined") return;
    stopAllAudio();
    const clean = text.replace(/^\[[A-Z]+\]\s*/, "").trim();
    if (!clean) return;

    const chosenGender = genderOverride || voiceGender;
    const langCode = LANG_CODES[langLabel] || "en-IN";
    const sentences = splitIntoSentences(clean);
    const playbackId = ttsPlaybackIdRef.current;
    const controller = new AbortController();
    ttsAbortRef.current = controller;

    setIsSpeaking(true);
    try {
      let nextPromise: Promise<string | null> | null = fetchSentenceAudioUrl(
        sentences[0],
        langCode,
        chosenGender,
        controller.signal
      );

      for (let i = 0; i < sentences.length; i++) {
        if (ttsPlaybackIdRef.current !== playbackId || controller.signal.aborted) break;
        const currentUrl = await nextPromise;
        if (i + 1 < sentences.length && !controller.signal.aborted) {
          nextPromise = fetchSentenceAudioUrl(
            sentences[i + 1],
            langCode,
            chosenGender,
            controller.signal
          );
        } else {
          nextPromise = null;
        }
        if (currentUrl && ttsPlaybackIdRef.current === playbackId && !controller.signal.aborted) {
          await playAudioUrl(currentUrl, playbackId);
        }
      }
    } finally {
      if (ttsPlaybackIdRef.current === playbackId) {
        setIsSpeaking(false);
      }
    }
  };

  // Unlock Web Audio + Mic Permission inside Answer click handler (mobile Safari/Chrome requirement)
  const handleAnswerCall = async () => {
    if (typeof window !== "undefined") {
      try {
        const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
        if (AudioCtx) {
          const ctx = unlockedAudioCtxRef.current || new AudioCtx();
          unlockedAudioCtxRef.current = ctx;
          if (ctx.state === "suspended") {
            await ctx.resume();
          }
        }
      } catch {
        // Ignore if AudioContext unavailable
      }

      if (navigator.mediaDevices?.getUserMedia) {
        try {
          const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
          stream.getTracks().forEach((t) => t.stop());
        } catch {
          // User can still type or grant mic later
        }
      }
    }

    setSeconds(0);
    setSavedConfirmed(false);
    setCallState("active");

    const greeting =
      turns[0]?.text ||
      config?.greeting ||
      `Namaste! You have reached ${config?.host_name || decodedHandle}'s Sandesh AI assistant. How can I help you right now?`;
    await speakText(greeting, callerLang, voiceGender, true);
  };

  const handleDeclineCall = () => {
    stopRecordingResources();
    stopAllAudio();
    setSavedConfirmed(false);
    setCallState("ended");
  };

  const startBrowserWebSpeech = () => {
    const SpeechRec = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRec) {
      setChatMinimized(false);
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
    if (isMuted || callState !== "active") return;

    if (isListening) {
      stopRecordingResources();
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
        if (blob.size < 1500) return;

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
          setIsProcessing(false);
          startBrowserWebSpeech();
        } catch {
          setIsProcessing(false);
          startBrowserWebSpeech();
        }
      };

      try {
        const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
        const audioCtx = new AudioCtx();
        analyserAudioCtxRef.current = audioCtx;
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
    if (!textToSend || isProcessing || callState !== "active") return;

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
          session_id: config?.session_id || decodedHandle,
          owner_context: config?.busy_status || "Busy right now",
          language: callerLang,
        }),
      });
      if (res.ok) {
        const data = await res.json();
        const reply =
          data.caller_reply ||
          data.response ||
          `Got it. I have notified ${config?.host_name || "the host"}.`;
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
        const fallback = `Got it. I will notify ${config?.host_name || "the host"} right away.`;
        setTurns((prev) => [...prev, { sender: "Assistant", text: fallback }]);
        speakText(fallback, callerLang);
      }
    } catch {
      const fallback = `Understood. ${config?.host_name || "The host"} will receive your summary immediately.`;
      setTurns((prev) => [...prev, { sender: "Assistant", text: fallback }]);
      speakText(fallback, callerLang);
    } finally {
      setIsProcessing(false);
    }
  };

  const handleEndCall = async () => {
    setCallState("ended");
    stopRecordingResources();
    stopAllAudio();

    const callerMessages = turns.filter((t) => t.sender === "Caller").map((t) => t.text);
    const summaryText =
      summaryBullets.length > 0
        ? `${summaryBullets.join(" • ")}${noteText ? ` (Note: ${noteText})` : ""}`
        : callerMessages.length > 0
        ? `${callerMessages.join(" ")}${noteText ? ` (Note: ${noteText})` : ""}`.trim()
        : "Caller connected and listened to status update.";

    try {
      const res = await fetch(`${getApiBase()}/api/public/caller/${encodeURIComponent(decodedHandle)}/complete`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          caller_name: callerName.trim() || "Voice Caller",
          tag: detectedTag,
          caller_language: SHORT_LANG[callerLang] || "en",
          transcript: turns,
          summary: summaryText,
          duration: seconds,
        }),
      });
      if (res.ok) {
        setSavedConfirmed(true);
      }
    } catch {
      // Silent fallback
    }
  };

  const handleMuteToggle = () => {
    const next = !isMuted;
    setIsMuted(next);
    if (next && isListening) {
      stopRecordingResources();
    }
  };

  const handleSpeakerToggle = () => {
    const next = !isSpeaker;
    setIsSpeaker(next);
    if (!next) {
      stopAllAudio();
    }
  };

  if (loadingConfig) {
    return (
      <main className="h-[100dvh] w-full overflow-hidden bg-surface flex items-center justify-center p-3 sm:p-5 pt-[max(0.75rem,env(safe-area-inset-top))] pb-[max(0.75rem,env(safe-area-inset-bottom))]">
        <div className="w-full max-w-[400px] sm:max-w-[430px] bg-surface-container-lowest rounded-[34px] shadow-[6px_6px_0px_#141414] p-6 border-2 border-[#141414] flex flex-col items-center justify-center text-center">
          <div className="w-16 h-1 bg-surface-container-highest rounded-full mx-auto mb-5 opacity-75" />
          <div className="w-16 h-16 rounded-full bg-[#FFF2EC] border-2 border-[#141414] flex items-center justify-center animate-pulse mb-4">
            <span className="material-symbols-outlined text-primary text-[28px]">call</span>
          </div>
          <p className="font-body-md text-secondary">Connecting to voice assistant...</p>
        </div>
      </main>
    );
  }

  if (notFoundError || !config) {
    return (
      <main className="h-[100dvh] w-full overflow-hidden bg-surface flex items-center justify-center p-3 sm:p-5 pt-[max(0.75rem,env(safe-area-inset-top))] pb-[max(0.75rem,env(safe-area-inset-bottom))]">
        <div className="w-full max-w-[400px] sm:max-w-[430px] bg-surface-container-lowest rounded-[34px] shadow-[6px_6px_0px_#141414] p-6 border-2 border-[#141414] flex flex-col items-center justify-center text-center">
          <div className="w-16 h-1 bg-surface-container-highest rounded-full mx-auto mb-5 opacity-75" />
          <span className="material-symbols-outlined text-primary text-[36px] mb-2">call_end</span>
          <h1 className="font-serif text-2xl font-bold text-on-surface mb-2">Call Link Unavailable</h1>
          <p className="font-body-sm text-secondary">{notFoundError || "Unknown handle."}</p>
        </div>
      </main>
    );
  }

  return (
    <main className="h-[100dvh] w-full overflow-hidden bg-surface flex items-center justify-center p-3 sm:p-5 pt-[max(0.75rem,env(safe-area-inset-top))] pb-[max(0.75rem,env(safe-area-inset-bottom))]">
      <div className="w-full max-w-[400px] sm:max-w-[430px] h-full max-h-[760px] sm:h-auto sm:max-h-[min(780px,calc(100dvh-2.5rem))] bg-surface-container-lowest rounded-[34px] shadow-[6px_6px_0px_#141414] p-4 sm:p-6 relative overflow-hidden flex flex-col justify-between border-2 border-[#141414]">
        {/* Top Speaker Slit */}
        <div className="w-16 h-1 bg-surface-container-highest rounded-full mx-auto mb-2 opacity-75 shrink-0" />

        {/* STATE 1: INCOMING / CALL RECEIVING */}
        {callState === "incoming" && (
          <div className="flex-1 flex flex-col justify-between items-center text-center py-2">
            <div className="flex flex-col items-center">
              <div className="inline-flex items-center gap-1.5 bg-secondary-fixed text-on-surface rounded-full px-3 py-1 shadow-sm border border-[#E6E6E2]">
                <span className="material-symbols-outlined text-xs leading-none">lock</span>
                <span className="font-label-sm tracking-wide">Private Call • Incoming</span>
              </div>
              <div className="font-label-md text-primary mt-1.5 tracking-widest uppercase text-xs font-bold animate-pulse">
                Ringing...
              </div>
            </div>

            <div className="flex flex-col items-center my-2">
              <div className="relative w-28 h-28 sm:w-32 sm:h-32 flex items-center justify-center my-1">
                <div className="absolute inset-0 rounded-full bg-secondary-container/50 animate-ping opacity-35" />
                <div className="absolute inset-3 rounded-full bg-primary-fixed/60 animate-pulse" />
                <div className="absolute inset-5 rounded-full bg-secondary-fixed/90" />
                <div className="relative z-10 w-[72px] h-[72px] rounded-full bg-inverse-surface text-white flex items-center justify-center shadow-[3px_3px_0px_#141414]">
                  <span className="material-symbols-outlined text-[32px]">ring_volume</span>
                </div>
              </div>

              <h1 className="font-headline-md text-[24px] text-on-surface tracking-tight font-serif font-bold mt-1">
                {config.host_name}’s Assistant
              </h1>
              <p className="font-body-sm text-secondary mt-0.5">
                @{config.handle} • {config.assistant_name}
              </p>
              {config.busy_status && (
                <p className="mt-2 px-3.5 py-1.5 rounded-2xl bg-surface-container-low border border-[#E6E6E2] font-body-sm text-xs text-on-surface max-w-[300px]">
                  “{config.busy_status}”
                </p>
              )}
            </div>

            {/* Optional Caller Name + Language + Voice Gender */}
            <div className="w-full space-y-2.5 my-1">
              <input
                type="text"
                value={callerName}
                onChange={(e) => setCallerName(e.target.value)}
                placeholder="Your name (optional)"
                className="w-full min-h-[42px] px-4 py-2 rounded-full bg-surface border border-[#141414] text-center text-sm text-on-surface focus:outline-none"
              />
              <div className="flex flex-wrap items-center justify-center gap-2">
                <select
                  value={callerLang}
                  onChange={(e) => setCallerLang(e.target.value)}
                  className="bg-surface-container-low border border-[#E6E6E2] rounded-full px-3 py-1 text-xs font-semibold text-on-surface min-h-[36px]"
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
            </div>

            {/* Native Answer / Decline Dock */}
            <div className="w-full flex items-center justify-around pt-3 pb-1">
              <div className="flex flex-col items-center gap-1.5">
                <button
                  type="button"
                  onClick={handleDeclineCall}
                  aria-label="Decline call"
                  className="w-15 h-15 min-w-[60px] min-h-[60px] rounded-full bg-error text-white border-2 border-[#141414] shadow-[3px_3px_0px_#141414] hover:-translate-y-0.5 active:translate-y-0 transition-all flex items-center justify-center cursor-pointer"
                >
                  <span className="material-symbols-outlined text-[28px]">call_end</span>
                </button>
                <span className="font-label-sm text-xs font-semibold text-secondary">Decline</span>
              </div>

              <div className="flex flex-col items-center gap-1.5">
                <button
                  type="button"
                  onClick={handleAnswerCall}
                  aria-label="Answer call"
                  className="w-15 h-15 min-w-[60px] min-h-[60px] rounded-full bg-[#16A34A] text-white border-2 border-[#141414] shadow-[3px_3px_0px_#141414] hover:-translate-y-0.5 active:translate-y-0 transition-all flex items-center justify-center animate-pulse cursor-pointer"
                >
                  <span className="material-symbols-outlined text-[28px]">call</span>
                </button>
                <span className="font-label-sm text-xs font-semibold text-on-surface">Answer</span>
              </div>
            </div>
          </div>
        )}

        {/* STATE 2: ACTIVE CALL (ORIGINAL PHONE-CARD DESIGN) */}
        {callState === "active" && (
          <div className="flex-1 flex flex-col justify-between min-h-0">
            {/* 1. Top Call Header */}
            <div className="flex flex-col items-center shrink-0">
              <div className="inline-flex items-center gap-1.5 bg-secondary-fixed text-on-surface rounded-full px-3 py-1 shadow-sm">
                <span className="material-symbols-outlined text-xs leading-none">lock</span>
                <span className="font-label-sm tracking-wide">
                  Private Call • {detectedTag}
                </span>
              </div>
              <div className="font-label-md text-secondary mt-1.5 tracking-widest tabular-nums font-mono text-sm">
                {formatTime(seconds)}
              </div>
            </div>

            {/* 2. Center Voice Stage */}
            <div className="flex flex-col items-center my-1 relative min-h-0 flex-1 justify-center">
              <div className="relative w-24 h-24 sm:w-28 sm:h-28 flex items-center justify-center shrink-0">
                {(isSpeaking || isListening) && (
                  <>
                    <div className="absolute inset-0 rounded-full bg-secondary-container/50 animate-ping opacity-30" />
                    <div className="absolute inset-2.5 rounded-full bg-primary-fixed/60 animate-pulse" />
                  </>
                )}
                <div className="absolute inset-4 rounded-full bg-secondary-fixed/90" />
                <button
                  type="button"
                  onClick={toggleMicListen}
                  disabled={isMuted}
                  className={`relative z-10 w-[64px] h-[64px] sm:w-[70px] sm:h-[70px] rounded-full flex items-center justify-center shadow-[3px_3px_0px_#141414] transition-transform cursor-pointer ${
                    isListening
                      ? "bg-primary-container text-white scale-105"
                      : "bg-inverse-surface text-white hover:scale-105"
                  }`}
                  title={isMuted ? "Unmute to speak" : "Tap to speak"}
                >
                  <span className="material-symbols-outlined text-[28px] sm:text-[32px]">
                    {isMuted ? "mic_off" : isListening ? "graphic_eq" : "mic"}
                  </span>
                </button>
              </div>

              <div className="text-center mt-1 shrink-0">
                <h1 className="font-headline-md text-[22px] sm:text-[24px] text-on-surface tracking-tight font-serif font-bold">
                  {config.host_name}’s Assistant
                </h1>
                <div className="flex items-center justify-center gap-2 mt-0.5">
                  <span
                    className={`w-2 h-2 rounded-full ${
                      isListening ? "bg-error animate-ping" : "bg-primary-container animate-pulse"
                    }`}
                  />
                  <p className="font-body-sm text-xs text-secondary">
                    {isListening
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
              <div className="mt-2 flex flex-wrap items-center justify-center gap-2 shrink-0">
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

              {/* Live Transcript Window */}
              <div className="w-full bg-surface-container-low rounded-2xl p-3 mt-2.5 space-y-2 text-left border border-[#E6E6E2] flex-1 min-h-[96px] max-h-[175px] overflow-y-auto">
                {turns.map((t, i) => {
                  const showRaw = !!showRawMap[i];
                  const hasRawDiff = t.sender === "Caller" && t.rawText && t.rawText.trim() !== t.text.trim();
                  return (
                    <div
                      key={i}
                      className={`flex flex-col gap-0.5 rounded-xl p-2.5 ${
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
                              <span className="w-1.5 h-1.5 rounded-full bg-primary-container" />
                              Flow-Cleaned{t.sttProvider ? ` • ${t.sttProvider}` : ""}
                            </span>
                            {hasRawDiff && (
                              <button
                                type="button"
                                onClick={() => setShowRawMap((prev) => ({ ...prev, [i]: !prev[i] }))}
                                className="text-[10px] text-secondary underline cursor-pointer"
                              >
                                {showRaw ? "Hide raw" : "View raw"}
                              </button>
                            )}
                          </div>
                        )}
                      </div>
                      <p className="font-body-sm text-xs sm:text-sm text-on-surface leading-snug">{t.text}</p>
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

              {/* Quick Voice/Text Input + Quick Action Pills */}
              <div className="w-full mt-2 space-y-1.5 shrink-0">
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
                    className="flex-1 min-h-[38px] px-3.5 py-1.5 rounded-full bg-surface border border-on-surface text-xs sm:text-sm text-on-surface focus:outline-none"
                  />
                  <button
                    type="submit"
                    disabled={isProcessing}
                    className="min-h-[38px] px-4 rounded-full bg-on-surface text-white text-xs font-semibold cursor-pointer"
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
            </div>

            {/* 3. Control Dock (Mute, Speaker On, Notes) + Red End Call Pill */}
            <div className="mt-2 pt-2.5 flex flex-col items-center gap-3 border-t border-[#F0EDEC] shrink-0">
              <div className="flex items-center justify-center gap-6 sm:gap-8 w-full">
                {/* Mute */}
                <div className="flex flex-col items-center gap-1">
                  <button
                    className={`w-12 h-12 min-w-[48px] min-h-[48px] rounded-full flex items-center justify-center transition-all cursor-pointer shadow-[2px_2px_0px_#141414] border border-[#141414] ${
                      isMuted ? "bg-on-surface text-white" : "bg-surface-container-lowest text-on-surface hover:bg-surface-container-low"
                    }`}
                    onClick={handleMuteToggle}
                    type="button"
                  >
                    <span className="material-symbols-outlined text-xl">{isMuted ? "mic_off" : "mic"}</span>
                  </button>
                  <span className="font-label-sm text-secondary text-xs font-medium">
                    {isMuted ? "Unmute" : "Mute"}
                  </span>
                </div>

                {/* Speaker */}
                <div className="flex flex-col items-center gap-1">
                  <button
                    className={`w-12 h-12 min-w-[48px] min-h-[48px] rounded-full flex items-center justify-center transition-all cursor-pointer shadow-[2px_2px_0px_#141414] border border-[#141414] ${
                      isSpeaker ? "bg-secondary-container text-primary" : "bg-surface-container-lowest text-on-surface"
                    }`}
                    onClick={handleSpeakerToggle}
                    type="button"
                  >
                    <span className="material-symbols-outlined text-xl">{isSpeaker ? "volume_up" : "volume_off"}</span>
                  </button>
                  <span className="font-label-sm text-on-surface text-xs font-semibold">
                    {isSpeaker ? "Speaker On" : "Speaker Off"}
                  </span>
                </div>

                {/* Notes */}
                <div className="flex flex-col items-center gap-1">
                  <button
                    className="w-12 h-12 min-w-[48px] min-h-[48px] rounded-full bg-surface-container-lowest flex items-center justify-center transition-all cursor-pointer shadow-[2px_2px_0px_#141414] border border-[#141414] hover:bg-surface-container-low"
                    onClick={() => setShowNotes(true)}
                    type="button"
                  >
                    <span className="material-symbols-outlined text-on-surface text-xl">edit_note</span>
                  </button>
                  <span className="font-label-sm text-secondary text-xs font-medium">Notes</span>
                </div>
              </div>

              <button
                className="w-full max-w-[270px] min-h-[46px] bg-error text-white rounded-full flex items-center justify-center gap-2 font-label-md tracking-wide shadow-[3px_3px_0px_#141414] border-2 border-[#141414] hover:opacity-95 cursor-pointer transition-all"
                onClick={handleEndCall}
                type="button"
              >
                <span className="material-symbols-outlined text-xl">call_end</span>
                <span>End Call &amp; Save Summary</span>
              </button>
            </div>
          </div>
        )}

        {/* STATE 3: CALL ENDED (NO HISTORY/NOTIFICATION LINKS) */}
        {callState === "ended" && (
          <div className="flex-1 flex flex-col justify-between items-center text-center py-4">
            <div className="flex flex-col items-center">
              <div className="inline-flex items-center gap-1.5 bg-secondary-fixed text-on-surface rounded-full px-3 py-1 shadow-sm">
                <span className="material-symbols-outlined text-xs leading-none">lock</span>
                <span className="font-label-sm tracking-wide">Private Call • {detectedTag}</span>
              </div>
              <div className="font-label-md text-secondary mt-2 tracking-widest tabular-nums font-mono">
                Call Ended
              </div>
            </div>

            <div className="flex flex-col items-center px-3">
              <div className="w-20 h-20 rounded-full bg-[#FFF2EC] border-2 border-[#141414] shadow-[3px_3px_0px_#141414] flex items-center justify-center mb-4">
                <span className="material-symbols-outlined text-primary text-[34px]">call_end</span>
              </div>
              <h1 className="font-serif text-2xl sm:text-3xl font-bold text-on-surface">
                {config.host_name}’s Assistant
              </h1>
              <p className="font-mono text-sm text-secondary mt-1">
                Duration: {formatTime(seconds)}
              </p>
              <p className="font-body-sm text-secondary mt-3 leading-relaxed max-w-xs">
                {savedConfirmed
                  ? `Your message and call summary (${detectedTag}) have been delivered to ${config.host_name}.`
                  : `Thank you for calling ${config.host_name}'s assistant.`}
              </p>
            </div>

            <div className="w-full pt-4 border-t border-[#F0EDEC]">
              <p className="font-label-md text-secondary text-sm font-medium">
                Call Ended • You can safely close this window.
              </p>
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
              placeholder={`Add an internal note for ${config.host_name}...`}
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
  );
}
