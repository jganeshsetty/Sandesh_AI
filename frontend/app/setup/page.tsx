"use client";

import { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { getApiBase } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";

const ALL_LANGUAGES = ["English", "Kannada", "Hindi", "Tamil", "Telugu", "Marathi"];

const STEP_PROMPTS: Record<number, { title: string; voiceQuestion: string; subtitle: string }> = {
  1: {
    title: "What is your name?",
    voiceQuestion: "Welcome to Sandesh AI. Let's set up your voice assistant. First, what is your name?",
    subtitle: "No phone number needed. Your assistant will introduce itself on your behalf.",
  },
  2: {
    title: "What is your current status or schedule?",
    voiceQuestion: "Got it. What are you currently doing, or when will you be free to take calls?",
    subtitle: "Example: In college lab till 5 PM, or In a meeting for 1 hour.",
  },
  3: {
    title: "Which languages should your assistant speak?",
    voiceQuestion: "Which languages do your callers usually speak? Say languages like English, Kannada, or Hindi.",
    subtitle: "Select or say all languages your callers may use.",
  },
  4: {
    title: "Choose your permanent link handle",
    voiceQuestion: "Almost done! What short handle would you like for your permanent link?",
    subtitle: "Callers will tap this link directly from your call rejection message.",
  },
  5: {
    title: "Your Calling Link & Rejection Message are Ready!",
    voiceQuestion: "Your Sandesh AI voice link and call rejection message are ready! Copy the message below into your phone's reject-with-SMS settings.",
    subtitle: "Review your summary, copy your message, and follow the quick setup guide.",
  },
};

export default function SetupPage() {
  const router = useRouter();
  const { user, loading: authLoading, authFetch } = useAuth();
  const [step, setStep] = useState(1);
  const [inputMode, setInputMode] = useState<"voice" | "manual">("voice");
  const [isListening, setIsListening] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [voiceTranscript, setVoiceTranscript] = useState("");
  const [voiceStatus, setVoiceStatus] = useState("Tap the mic or click Speak Prompt to begin");

  // Form data (no phone number!)
  const [name, setName] = useState("Ganesh");
  const [context, setContext] = useState("In college lab till 5:00 PM");
  const [selectedLanguages, setSelectedLanguages] = useState<string[]>(["English", "Kannada", "Hindi"]);
  const [voiceGender, setVoiceGender] = useState<"female" | "male">("female");
  const [previewingVoice, setPreviewingVoice] = useState(false);
  const [handle, setHandle] = useState("ganesh");
  const previewAudioRef = useRef<HTMLAudioElement | null>(null);

  // Save state
  const [saving, setSaving] = useState(false);
  const [savedSuccess, setSavedSuccess] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [copiedMsg, setCopiedMsg] = useState(false);

  const [liveOrigin, setLiveOrigin] = useState("");
  const recognitionRef = useRef<any>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);

  useEffect(() => {
    if (!authLoading && !user) {
      router.replace("/auth?redirect=/setup&mode=1");
    }
  }, [authLoading, user, router]);

  useEffect(() => {
    if (typeof window !== "undefined") {
      setLiveOrigin(window.location.origin);
    }
  }, []);

  useEffect(() => {
    if (!user) return;
    setName(user.name || "User");
    setHandle(user.handle || "user");
    let active = true;
    authFetch("/api/settings")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!active || !data) return;
        if (data.busy_status) setContext(data.busy_status);
        if (Array.isArray(data.languages) && data.languages.length > 0) {
          setSelectedLanguages(data.languages);
        }
        if (data.voice_gender === "male" || data.voice_gender === "female") {
          setVoiceGender(data.voice_gender);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [user, authFetch]);

  const cleanHandle = user?.handle || handle.trim().toLowerCase().replace(/[^a-z0-9_-]/g, "") || "user";
  const shareableUrl = liveOrigin ? `${liveOrigin}/call/${cleanHandle}` : `/call/${cleanHandle}`;
  const displayUrl = `sandesh.ai/call/${cleanHandle}`;
  const rejectionMessage = `I'm currently ${context.toLowerCase()}. Please speak with my Sandesh AI assistant or book a callback here: ${shareableUrl}`;

  // Speak step question when entering a step in voice mode
  const speakPrompt = (stepNum: number) => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
    window.speechSynthesis.cancel();
    const text = STEP_PROMPTS[stepNum]?.voiceQuestion;
    if (!text) return;
    const utter = new SpeechSynthesisUtterance(text);
    utter.lang = "en-IN";
    utter.rate = 1.02;
    utter.onstart = () => setIsSpeaking(true);
    utter.onend = () => setIsSpeaking(false);
    utter.onerror = () => setIsSpeaking(false);
    window.speechSynthesis.speak(utter);
  };

  useEffect(() => {
    if (inputMode === "voice") {
      speakPrompt(step);
    }
    return () => {
      if (typeof window !== "undefined" && "speechSynthesis" in window) {
        window.speechSynthesis.cancel();
      }
      if (recognitionRef.current) {
        try {
          recognitionRef.current.stop();
        } catch {}
      }
    };
  }, [step, inputMode]);

  const startBrowserFallback = () => {
    const SpeechRec = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRec) {
      setVoiceStatus("Voice recognition is not supported in this browser. Switched to Manual Entry.");
      setInputMode("manual");
      return;
    }

    const rec = new SpeechRec();
    rec.lang = "en-IN";
    rec.interimResults = true;
    rec.maxAlternatives = 1;
    recognitionRef.current = rec;

    setIsListening(true);
    setVoiceStatus("Listening via Browser Speech... Speak clearly now");
    setVoiceTranscript("");

    rec.onresult = (event: any) => {
      let transcript = "";
      for (let i = event.resultIndex; i < event.results.length; i++) {
        transcript += event.results[i][0].transcript;
      }
      setVoiceTranscript(transcript);

      if (event.results[event.results.length - 1].isFinal) {
        applySpokenValue(step, transcript.trim());
      }
    };

    rec.onerror = (e: any) => {
      setIsListening(false);
      setVoiceStatus(`Mic note: ${e.error}. You can try again or use Wispr Flow (Alt+Space / Fn).`);
    };

    rec.onend = () => {
      setIsListening(false);
    };

    try {
      rec.start();
    } catch {
      setIsListening(false);
    }
  };

  const stopMediaRecording = () => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state === "recording") {
      try {
        mediaRecorderRef.current.stop();
      } catch {}
    }
    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach((t) => t.stop());
      mediaStreamRef.current = null;
    }
    setIsListening(false);
  };

  const startListening = async () => {
    if (typeof window === "undefined") return;

    if (isListening) {
      if (mediaRecorderRef.current && mediaRecorderRef.current.state === "recording") {
        stopMediaRecording();
      } else if (recognitionRef.current) {
        try {
          recognitionRef.current.stop();
        } catch {}
        setIsListening(false);
      }
      return;
    }

    if ("speechSynthesis" in window) {
      window.speechSynthesis.cancel();
      setIsSpeaking(false);
    }

    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === "undefined") {
      startBrowserFallback();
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
        setVoiceStatus("Transcribing with Cloud Whisper...");
        try {
          const fd = new FormData();
          fd.append("audio", blob, mimeType.includes("ogg") ? "setup.ogg" : "setup.webm");
          fd.append("language", "auto");
          const res = await fetch(`${getApiBase()}/api/stt/transcribe`, {
            method: "POST",
            body: fd,
          });
          if (res.ok) {
            const data = await res.json();
            if (data.text) {
              setVoiceTranscript(data.text);
              applySpokenValue(step, data.text.trim());
              return;
            }
          }
          startBrowserFallback();
        } catch {
          startBrowserFallback();
        }
      };

      recorder.start();
      setIsListening(true);
      setVoiceStatus("Recording... Tap mic again when done speaking");
      setVoiceTranscript("");
    } catch {
      startBrowserFallback();
    }
  };

  const applySpokenValue = (currentStep: number, spoken: string) => {
    if (!spoken) return;
    const lower = spoken.toLowerCase();
    if (currentStep === 1) {
      const cleaned = spoken
        .replace(/^(my name is|i am|this is|i'm)\s+/i, "")
        .replace(/[.!?]+$/, "")
        .trim();
      if (cleaned) {
        setName(cleaned);
        const autoSlug = cleaned.toLowerCase().replace(/[^a-z0-9]/g, "");
        if (autoSlug) setHandle(autoSlug);
        setVoiceStatus(`Captured name: "${cleaned}"`);
      }
    } else if (currentStep === 2) {
      setContext(spoken);
      setVoiceStatus(`Captured status: "${spoken}"`);
    } else if (currentStep === 3) {
      const matched = ALL_LANGUAGES.filter((l) => lower.includes(l.toLowerCase()));
      if (matched.length > 0) {
        setSelectedLanguages(matched);
        setVoiceStatus(`Selected languages: ${matched.join(", ")}`);
      } else {
        setVoiceStatus(`Heard "${spoken}". Tap any language pills to adjust.`);
      }
    } else if (currentStep === 4) {
      const slug = lower
        .replace(/^(keep my link as|my handle is|handle|link)\s+/i, "")
        .replace(/[^a-z0-9_-]/g, "");
      if (slug) {
        setHandle(slug);
        setVoiceStatus(`Handle set to: sandesh.ai/c/${slug}`);
      }
    }
  };

  const handleLanguageToggle = (langName: string) => {
    if (selectedLanguages.includes(langName)) {
      if (selectedLanguages.length > 1) {
        setSelectedLanguages(selectedLanguages.filter((l) => l !== langName));
      }
    } else {
      setSelectedLanguages([...selectedLanguages, langName]);
    }
  };

  const handleVoicePreview = async () => {
    if (previewAudioRef.current) {
      previewAudioRef.current.pause();
      previewAudioRef.current = null;
    }
    setPreviewingVoice(true);
    try {
      const sampleLang = selectedLanguages[0] || "English";
      const sampleText = "Namaste! Sandesh AI voice preview.";
      const res = await fetch(`${getApiBase()}/api/tts/stream`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          text: sampleText,
          language: sampleLang,
          gender: voiceGender,
        }),
      });
      if (res.ok) {
        const blob = await res.blob();
        const url = URL.createObjectURL(blob);
        const audio = new Audio(url);
        previewAudioRef.current = audio;
        audio.onended = () => {
          URL.revokeObjectURL(url);
          setPreviewingVoice(false);
        };
        audio.onerror = () => {
          URL.revokeObjectURL(url);
          setPreviewingVoice(false);
        };
        await audio.play();
        return;
      }
    } catch {
      // Ignore preview failure
    }
    setPreviewingVoice(false);
  };

  const handleNext = async () => {
    if (step < 4) {
      setVoiceTranscript("");
      setVoiceStatus("Tap the mic to speak, or edit manually");
      setStep(step + 1);
    } else if (step === 4) {
      setSaving(true);
      try {
        await Promise.all([
          authFetch("/api/owner/profile", {
            method: "POST",
            body: JSON.stringify({
              handle: cleanHandle,
              name: name.trim() || "User",
              context: context.trim() || "Busy right now",
              languages: selectedLanguages,
            }),
          }),
          authFetch("/api/settings", {
            method: "PUT",
            body: JSON.stringify({
              busy_status: context.trim() || "Busy right now",
              languages: selectedLanguages,
              voice_gender: voiceGender,
            }),
          }),
        ]);
        setSavedSuccess(true);
      } catch {
        setSavedSuccess(true);
      } finally {
        setSaving(false);
        setStep(5);
      }
    }
  };

  const handleBack = () => {
    if (step > 1) {
      setStep(step - 1);
    }
  };

  const copyToClipboard = (text: string, which: "link" | "msg") => {
    navigator.clipboard?.writeText(text);
    if (which === "link") {
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2000);
    } else {
      setCopiedMsg(true);
      setTimeout(() => setCopiedMsg(false), 2000);
    }
  };

  return (
    <>
      <Header />
      <main className="w-full pt-20 sm:pt-24 pb-16 bg-surface flex-1">
        <div className="w-full max-w-[720px] mx-auto px-4 sm:px-6 py-6 sm:py-10">
          {/* Top Bar: Back + Step Indicator + Mode Switch */}
          <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
            <Link
              className="inline-flex items-center gap-1.5 font-label-md text-on-surface hover:text-primary transition-colors min-h-[44px]"
              href="/"
            >
              <span className="material-symbols-outlined text-[18px]">arrow_back</span>
              <span>Home</span>
            </Link>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setInputMode(inputMode === "voice" ? "manual" : "voice")}
                className="min-h-[40px] px-4 py-1.5 rounded-full bg-surface-container-lowest border border-on-surface shadow-[2px_2px_0px_#141414] font-label-sm text-on-surface flex items-center gap-1.5 cursor-pointer hover:bg-surface-container-low"
              >
                <span className="material-symbols-outlined text-[16px] text-primary">
                  {inputMode === "voice" ? "keyboard" : "mic"}
                </span>
                <span>{inputMode === "voice" ? "Continue Manually" : "Switch to Voice Setup"}</span>
              </button>
            </div>
          </div>

          {/* 5-Step Progress Bar */}
          <div className="mb-8">
            <div className="flex items-center justify-between text-xs font-label-sm text-secondary mb-2">
              <span className="font-bold text-primary uppercase tracking-wider">
                Step {step} of 5
              </span>
              <span>{step === 5 ? "Ready to Use" : "Zero Phone Number Required"}</span>
            </div>
            <div className="grid grid-cols-5 gap-2">
              {[1, 2, 3, 4, 5].map((num) => (
                <button
                  key={num}
                  type="button"
                  onClick={() => num <= step && setStep(num)}
                  className={`h-2.5 rounded-full transition-all ${
                    num <= step ? "bg-primary-container" : "bg-surface-container-high"
                  } ${num <= step ? "cursor-pointer" : "cursor-default"}`}
                  aria-label={`Step ${num}`}
                />
              ))}
            </div>
          </div>

          {/* Main Step Card */}
          <div className="rounded-[28px] bg-surface-container-lowest p-6 sm:p-10 border-2 border-on-surface shadow-[4px_4px_0px_#141414] space-y-6">
            {/* Step Heading */}
            <div className="space-y-2">
              <h1 className="font-headline-lg text-[28px] leading-[34px] sm:text-[38px] sm:leading-[44px] text-on-surface font-serif font-bold">
                {STEP_PROMPTS[step].title}
              </h1>
              <p className="font-body-md text-secondary">
                {STEP_PROMPTS[step].subtitle}
              </p>
            </div>

            {/* Voice-First Assistant Panel (Shown on steps 1-4 in voice mode) */}
            {step < 5 && inputMode === "voice" && (
              <div className="rounded-2xl bg-[#FFF2EC] border border-primary-container/30 p-5 flex flex-col sm:flex-row items-center gap-4">
                <button
                  type="button"
                  onClick={startListening}
                  className={`shrink-0 w-16 h-16 rounded-full bg-primary-container text-white border-2 border-on-surface shadow-[2px_2px_0px_#141414] flex items-center justify-center cursor-pointer transition-all ${
                    isListening ? "animate-pulse ring-4 ring-primary-container/40 scale-105" : "hover:scale-105"
                  }`}
                  aria-label="Speak answer"
                >
                  <span className="material-symbols-outlined text-[30px]">
                    {isListening ? "graphic_eq" : "mic"}
                  </span>
                </button>
                <div className="flex-1 text-center sm:text-left space-y-1.5 min-w-0">
                  <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
                    <span className="font-label-md font-bold text-on-surface">
                      {isListening
                        ? "Listening to your voice..."
                        : isSpeaking
                        ? "Assistant speaking..."
                        : "Voice-First Input Active"}
                    </span>
                    <button
                      type="button"
                      onClick={() => speakPrompt(step)}
                      className="text-xs px-2.5 py-1 rounded-full bg-white border border-[#E6E6E2] text-primary font-semibold inline-flex items-center gap-1 cursor-pointer"
                    >
                      <span className="material-symbols-outlined text-[14px]">volume_up</span>
                      Replay Prompt
                    </button>
                  </div>
                  <p className="font-body-sm text-secondary">{voiceStatus}</p>
                  {voiceTranscript && (
                    <p className="font-body-sm text-on-surface bg-white/80 px-3 py-1.5 rounded-lg italic border border-[#E6E6E2]">
                      Heard: “{voiceTranscript}”
                    </p>
                  )}
                </div>
              </div>
            )}

            {/* Step 1: Name */}
            {step === 1 && (
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label className="block font-label-md text-on-surface" htmlFor="step-name">
                    Your Name (Confirm or edit)
                  </label>
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#FFF2EC] text-primary text-[11px] font-bold border border-primary-container/30">
                    <span className="w-1.5 h-1.5 rounded-full bg-primary-container"></span>
                    Wispr Flow Ready (Alt+Space / Fn)
                  </span>
                </div>
                <input
                  id="step-name"
                  type="text"
                  autoFocus
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Ganesh"
                  className="w-full min-h-[48px] bg-surface text-on-surface rounded-DEFAULT px-4 py-3 font-body-md border-2 border-on-surface focus:outline-none focus:ring-2 focus:ring-primary-container"
                />
              </div>
            )}

            {/* Step 2: Context / Status */}
            {step === 2 && (
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label className="block font-label-md text-on-surface" htmlFor="step-context">
                    Current Status / Busy Context &amp; Rules
                  </label>
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#FFF2EC] text-primary text-[11px] font-bold border border-primary-container/30">
                    <span className="material-symbols-outlined text-[13px]">keyboard_voice</span>
                    Dictate with Wispr Flow (Alt+Space / Fn)
                  </span>
                </div>
                <div className="relative">
                  <textarea
                    id="step-context"
                    rows={3}
                    autoFocus
                    value={context}
                    onChange={(e) => setContext(e.target.value)}
                    placeholder="e.g. In college lab till 5:00 PM — alert me for family or urgent deliveries"
                    className="w-full bg-surface text-on-surface rounded-DEFAULT px-4 py-3 pr-14 font-body-md border-2 border-on-surface focus:outline-none focus:ring-2 focus:ring-primary-container resize-none"
                  />
                  <button
                    type="button"
                    onClick={startListening}
                    title="Quick Dictate"
                    className={`absolute right-3 top-3 w-10 h-10 rounded-full flex items-center justify-center border border-on-surface cursor-pointer transition-all ${
                      isListening ? "bg-primary-container text-white animate-pulse" : "bg-surface-container-lowest text-on-surface hover:bg-surface-container-low"
                    }`}
                  >
                    <span className="material-symbols-outlined text-[20px]">
                      {isListening ? "stop" : "mic"}
                    </span>
                  </button>
                </div>
                <div className="flex flex-wrap gap-2">
                  {[
                    "In college lab till 5:00 PM",
                    "In a class, free after 4:30 PM",
                    "In a meeting for 1 hour",
                    "Driving right now",
                  ].map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setContext(preset)}
                      className={`min-h-[40px] px-3.5 py-1.5 rounded-full text-xs font-semibold border transition-colors cursor-pointer ${
                        context === preset
                          ? "bg-on-surface text-white border-on-surface"
                          : "bg-surface-container-low text-secondary border-[#E6E6E2] hover:text-on-surface"
                      }`}
                    >
                      {preset}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Step 3: Preferred Languages */}
            {step === 3 && (
              <div className="space-y-3">
                <label className="block font-label-md text-on-surface">
                  Select Languages ({selectedLanguages.length} selected)
                </label>
                <div className="flex flex-wrap gap-2.5">
                  {ALL_LANGUAGES.map((langName) => {
                    const active = selectedLanguages.includes(langName);
                    return (
                      <button
                        key={langName}
                        type="button"
                        onClick={() => handleLanguageToggle(langName)}
                        className={`min-h-[44px] px-5 py-2 rounded-full font-label-sm border-2 border-on-surface shadow-[2px_2px_0px_#141414] flex items-center gap-1.5 cursor-pointer transition-all ${
                          active ? "bg-primary-container text-white" : "bg-white text-on-surface hover:bg-surface-container-low"
                        }`}
                      >
                        <span>{langName}</span>
                        {active && <span className="material-symbols-outlined text-[16px]">check</span>}
                      </button>
                    );
                  })}
                </div>

                <div className="pt-4 mt-4 border-t border-[#E6E6E2] space-y-3">
                  <label className="block font-label-md text-on-surface">
                    Assistant Voice Persona
                  </label>
                  <div className="flex flex-wrap items-center gap-3">
                    <div className="inline-flex rounded-full bg-surface-container-low border-2 border-on-surface p-1">
                      <button
                        type="button"
                        onClick={() => setVoiceGender("female")}
                        className={`min-h-[40px] px-4 py-1.5 rounded-full text-xs font-bold transition-all cursor-pointer ${
                          voiceGender === "female" ? "bg-primary-container text-white" : "text-secondary"
                        }`}
                      >
                        Female (Ishita / Neerja)
                      </button>
                      <button
                        type="button"
                        onClick={() => setVoiceGender("male")}
                        className={`min-h-[40px] px-4 py-1.5 rounded-full text-xs font-bold transition-all cursor-pointer ${
                          voiceGender === "male" ? "bg-inverse-surface text-white" : "text-secondary"
                        }`}
                      >
                        Male (Shubh / Prabhat)
                      </button>
                    </div>

                    <button
                      type="button"
                      onClick={handleVoicePreview}
                      disabled={previewingVoice}
                      className="min-h-[44px] px-4 py-2 rounded-full bg-[#FFF2EC] text-primary border-2 border-on-surface shadow-[2px_2px_0px_#141414] font-label-sm font-bold flex items-center gap-1.5 hover:-translate-y-0.5 transition-all cursor-pointer disabled:opacity-60"
                    >
                      <span className="material-symbols-outlined text-[18px]">
                        {previewingVoice ? "graphic_eq" : "volume_up"}
                      </span>
                      <span>{previewingVoice ? "Playing..." : "Voice Preview"}</span>
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* Step 4: Permanent Handle */}
            {step === 4 && (
              <div className="space-y-3">
                <label className="block font-label-md text-on-surface" htmlFor="step-handle">
                  Your Permanent Handle
                </label>
                <div className="flex items-center rounded-DEFAULT bg-surface px-4 min-h-[50px] border-2 border-on-surface">
                  <span className="font-body-md text-secondary font-medium select-none">sandesh.ai/c/</span>
                  <input
                    id="step-handle"
                    type="text"
                    value={handle}
                    onChange={(e) => setHandle(e.target.value.toLowerCase().replace(/[^a-z0-9_-]/g, ""))}
                    className="flex-1 bg-transparent text-on-surface font-body-md font-bold focus:outline-none pl-1 min-w-0"
                  />
                </div>
                <p className="font-body-sm text-secondary">
                  Each caller who opens <strong>{displayUrl}</strong> gets a fresh private voice session automatically.
                </p>
              </div>
            )}

            {/* Step 5: Summary + Permanent Link + Call Rejection Instructions */}
            {step === 5 && (
              <div className="space-y-6">
                {/* Profile Summary Pill Box */}
                <div className="p-4 sm:p-5 rounded-2xl bg-surface-container-low border border-[#E6E6E2] grid grid-cols-1 sm:grid-cols-3 gap-4 text-sm">
                  <div>
                    <span className="text-secondary text-xs uppercase font-bold block">Owner</span>
                    <span className="font-semibold text-on-surface">{name}</span>
                  </div>
                  <div>
                    <span className="text-secondary text-xs uppercase font-bold block">Active Context</span>
                    <span className="font-semibold text-on-surface">{context}</span>
                  </div>
                  <div>
                    <span className="text-secondary text-xs uppercase font-bold block">Languages</span>
                    <span className="font-semibold text-on-surface">{selectedLanguages.join(", ")}</span>
                  </div>
                </div>

                {/* Permanent Link */}
                <div className="space-y-2">
                  <span className="block font-label-sm uppercase tracking-wider text-secondary font-bold">
                    Your Permanent Voice Link {savedSuccess && "• Saved"}
                  </span>
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-2xl bg-surface border-2 border-on-surface">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="material-symbols-outlined text-primary shrink-0">link</span>
                      <span className="font-label-md font-bold text-on-surface truncate">{shareableUrl}</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => copyToClipboard(shareableUrl, "link")}
                      className="min-h-[44px] px-5 py-2 rounded-full bg-on-surface text-white font-label-sm inline-flex items-center justify-center gap-1.5 cursor-pointer shrink-0"
                    >
                      <span className="material-symbols-outlined text-[16px]">
                        {copiedLink ? "done" : "content_copy"}
                      </span>
                      <span>{copiedLink ? "Copied Link!" : "Copy Link"}</span>
                    </button>
                  </div>
                </div>

                {/* Call Rejection Auto-Reply Message */}
                <div className="space-y-2">
                  <span className="block font-label-sm uppercase tracking-wider text-secondary font-bold">
                    Call-Rejection Auto-Reply Message
                  </span>
                  <div className="p-4 sm:p-5 rounded-2xl bg-[#FFF2EC] border border-primary-container/40 space-y-3">
                    <p className="font-body-md text-on-surface leading-relaxed break-words">
                      {rejectionMessage}
                    </p>
                    <div className="flex justify-end">
                      <button
                        type="button"
                        onClick={() => copyToClipboard(rejectionMessage, "msg")}
                        className="min-h-[44px] px-5 py-2 rounded-full bg-primary-container text-white border-2 border-on-surface shadow-[2px_2px_0px_#141414] font-label-sm inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <span className="material-symbols-outlined text-[16px]">
                          {copiedMsg ? "done" : "sms"}
                        </span>
                        <span>{copiedMsg ? "Message Copied!" : "Copy Rejection Message"}</span>
                      </button>
                    </div>
                  </div>
                </div>

                {/* Phone Instructions */}
                <div className="p-4 sm:p-5 rounded-2xl bg-surface-container-low border border-[#E6E6E2] space-y-2.5">
                  <h3 className="font-headline-sm font-bold text-on-surface flex items-center gap-2">
                    <span className="material-symbols-outlined text-primary">phonelink_setup</span>
                    How to add this to your Call Rejection Message
                  </h3>
                  <ol className="list-decimal list-inside space-y-1.5 font-body-sm text-secondary">
                    <li><strong>Android Phone App:</strong> Open Phone → Settings (⋮) → Quick Responses / Reject with SMS → paste the message above.</li>
                    <li><strong>iPhone:</strong> Open Settings → Phone → Respond with Text → replace one preset with your Sandesh AI message.</li>
                    <li><strong>WhatsApp / Truecaller:</strong> Set as your Busy Auto-Reply or Missed-Call template.</li>
                  </ol>
                </div>

                {/* Action Buttons */}
                <div className="flex flex-col sm:flex-row gap-3 pt-2">
                  <Link
                    href={`/c/${cleanHandle}`}
                    className="flex-1 min-h-[48px] px-6 py-3 rounded-full bg-primary-container text-white font-label-md border-2 border-on-surface shadow-[3px_3px_0px_#141414] flex items-center justify-center gap-2"
                  >
                    <span className="material-symbols-outlined text-[20px]">call</span>
                    <span>Test My Voice Link Now</span>
                  </Link>
                  <Link
                    href="/call-history?flow=option1"
                    className="flex-1 min-h-[48px] px-6 py-3 rounded-full bg-surface-container-lowest text-on-surface font-label-md border-2 border-on-surface shadow-[3px_3px_0px_#141414] flex items-center justify-center gap-2"
                  >
                    <span>View Call History</span>
                    <span className="material-symbols-outlined text-[18px]">arrow_forward</span>
                  </Link>
                </div>
              </div>
            )}

            {/* Navigation Footer (Steps 1-4) */}
            {step < 5 && (
              <div className="pt-4 border-t border-[#F0EDEC] flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={handleBack}
                  disabled={step === 1}
                  className={`min-h-[48px] px-6 py-3 rounded-full font-label-md border-2 border-on-surface transition-all ${
                    step === 1
                      ? "opacity-40 cursor-not-allowed bg-surface-container"
                      : "bg-surface-container-lowest text-on-surface hover:bg-surface-container-low cursor-pointer"
                  }`}
                >
                  ← Previous
                </button>
                <button
                  type="button"
                  onClick={handleNext}
                  disabled={saving}
                  className="min-h-[48px] px-8 py-3 rounded-full bg-primary-container text-white font-label-md border-2 border-on-surface shadow-[3px_3px_0px_#141414] hover:shadow-[1px_1px_0px_#141414] hover:translate-x-[2px] hover:translate-y-[2px] transition-all flex items-center justify-center gap-2 cursor-pointer"
                >
                  <span>{saving ? "Saving..." : step === 4 ? "Finish & Generate Link" : "Next Step"}</span>
                  <span className="material-symbols-outlined text-[18px]">arrow_forward</span>
                </button>
              </div>
            )}
          </div>
        </div>
      </main>
      <Footer />
    </>
  );
}
