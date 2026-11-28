"use client";

import { useState } from "react";
import Link from "next/link";
import Header from "@/components/Header";
import Footer from "@/components/Footer";

export default function Home() {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [lang, setLang] = useState<"kannada" | "hindi" | "english">("kannada");
  const [playAudioText, setPlayAudioText] = useState("Simulate Caller Audio");
  const [isSimulating, setIsSimulating] = useState(false);

  const phrases = {
    kannada: "“ನಮಸ್ಕಾರ! ಗಣೇಶ್ ಅವರು ಲ್ಯಾಬ್‌ನಲ್ಲಿದ್ದಾರೆ. ನಾನು ಸಂದೇಶ ತಲುಪಿಸಬಲ್ಲೆ, ಹೇಳಿ...”",
    hindi: "“नमस्ते! गणेश अभी कॉलेज लैब में हैं। क्या कोई ज़रूरी संदेश छोड़ना है?”",
    english: "“Hi there! Ganesh is currently in his engineering lab. Can I take a quick note or book a callback?”",
  };

  const handleSimulate = () => {
    if (isSimulating) return;
    setIsSimulating(true);
    setPlayAudioText("Processing via IndicBERT ONNX...");
    setTimeout(() => {
      setPlayAudioText("✓ Triaged: Urgent Delivery • Main Gate");
      setTimeout(() => {
        setPlayAudioText("Simulate Caller Audio");
        setIsSimulating(false);
      }, 2500);
    }, 1000);
  };

  return (
    <>
      <Header />
      <main className="w-full pt-20 bg-surface flex-1">
        <div className="flex flex-col w-full">
          {/* HERO SECTION */}
          <section className="w-full px-6 md:px-12 pt-8 md:pt-16 pb-20 md:pb-28">
            <div className="max-w-[1240px] mx-auto flex flex-col items-center text-center">
              {/* Pill Chip */}
              <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-[#FFF2EC] border border-[#E6E6E2] shadow-sm mb-8 animate-fade-in">
                <span className="w-2 h-2 rounded-full bg-primary-container"></span>
                <span className="font-label-md text-label-md text-on-surface tracking-tight font-medium">
                  Voice-First • Zero Phone Numbers Required
                </span>
              </div>
              {/* Headline */}
              <h1 className="font-display-hero text-display-hero md:text-[68px] md:leading-[74px] tracking-tight max-w-4xl mx-auto mb-6 text-balance">
                <span className="text-secondary font-normal">When you can’t pick up,</span>
                <br className="hidden sm:inline" />
                <span className="text-on-surface font-normal">let your voice assistant speak.</span>
              </h1>
              {/* Subtitle */}
              <p className="font-body-lg text-body-lg text-secondary max-w-2xl mx-auto mb-10 text-balance leading-relaxed">
                Paste one permanent link in your missed-call reply. Every caller gets a fresh private voice session in their own language, with instant summaries and calendar scheduling.
              </p>
              {/* Action Buttons */}
              <div className="flex flex-col sm:flex-row items-center justify-center gap-4 w-full sm:w-auto mb-14">
                <Link
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-8 py-3.5 rounded-full bg-primary-container text-white font-label-md text-label-md border-2 border-on-surface shadow-[3px_3px_0px_#141414] hover:shadow-[1px_1px_0px_#141414] hover:translate-x-[2px] hover:translate-y-[2px] active:shadow-none active:translate-x-[3px] active:translate-y-[3px] transition-all"
                  href="/setup"
                >
                  <span>Set Up Your Link</span>
                  <span className="material-symbols-outlined text-[18px]">arrow_forward</span>
                </Link>
                <button
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-8 py-3.5 rounded-full bg-surface-container-lowest text-on-surface font-label-md text-label-md border-2 border-on-surface shadow-[3px_3px_0px_#141414] hover:shadow-[1px_1px_0px_#141414] hover:translate-x-[2px] hover:translate-y-[2px] active:shadow-none active:translate-x-[3px] active:translate-y-[3px] transition-all cursor-pointer"
                  onClick={() => setIsModalOpen(true)}
                  type="button"
                >
                  <span className="material-symbols-outlined text-primary-container text-[18px]">
                    play_circle
                  </span>
                  <span>Try Instant Demo</span>
                </button>
              </div>
              {/* Floating Editorial Showcase Card */}
              <div className="w-full max-w-3xl mx-auto rounded-[32px] bg-surface-container-lowest border border-[#E6E6E2] p-6 sm:p-9 shadow-[0_8px_30px_rgba(20,20,20,0.04)] text-left relative overflow-hidden">
                {/* Status Header Inside Card */}
                <div className="flex items-center justify-between border-b border-[#F0EDEC] pb-4 mb-6">
                  <div className="flex items-center gap-3">
                    <span className="w-3 h-3 rounded-full bg-primary-container animate-pulse"></span>
                    <span className="font-label-sm text-label-sm tracking-wider uppercase text-secondary">
                      Live Room • sandesh.ai/c/ganesh
                    </span>
                  </div>
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#FFF2EC] font-label-sm text-label-sm text-primary font-medium">
                    <span className="material-symbols-outlined text-[14px]">translate</span> Kannada → English
                  </span>
                </div>
                {/* Audio Waveform Visual Representation */}
                <div className="mb-6 p-4 rounded-2xl bg-surface-container-low flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-surface-container-lowest flex items-center justify-center border border-[#E6E6E2]">
                      <span className="material-symbols-outlined text-primary-container text-[20px]">mic</span>
                    </div>
                    <div>
                      <p className="font-label-sm text-label-sm text-on-surface font-semibold">Incoming Voice Stream</p>
                      <p className="font-body-sm text-body-sm text-secondary">Express Delivery Agent • 0:18</p>
                    </div>
                  </div>
                  {/* Dynamic Waveform Bars */}
                  <div className="flex items-center gap-1 sm:gap-1.5 h-8 pr-2">
                    <span className="w-1 bg-primary-container rounded-full h-3 animate-[pulse_1.2s_ease-in-out_infinite]"></span>
                    <span className="w-1 bg-primary-container rounded-full h-6 animate-[pulse_0.9s_ease-in-out_infinite_0.1s]"></span>
                    <span className="w-1 bg-primary-container rounded-full h-8 animate-[pulse_1.1s_ease-in-out_infinite_0.2s]"></span>
                    <span className="w-1 bg-primary-container rounded-full h-4 animate-[pulse_0.8s_ease-in-out_infinite_0.15s]"></span>
                    <span className="w-1 bg-on-surface rounded-full h-7 animate-[pulse_1.0s_ease-in-out_infinite_0.3s]"></span>
                    <span className="w-1 bg-on-surface rounded-full h-5 animate-[pulse_0.9s_ease-in-out_infinite_0.25s]"></span>
                    <span className="w-1 bg-primary-container rounded-full h-8 animate-[pulse_1.3s_ease-in-out_infinite_0.05s]"></span>
                    <span className="w-1 bg-primary-container rounded-full h-3 animate-[pulse_0.7s_ease-in-out_infinite_0.4s]"></span>
                  </div>
                </div>
                {/* Spoken Snippet */}
                <div className="mb-6 pl-4 border-l-2 border-primary-container/40">
                  <p className="font-label-sm text-label-sm text-secondary uppercase tracking-wider mb-1">Spoken Audio (Caller)</p>
                  <p className="font-body-lg text-body-lg text-on-surface italic font-headline-lg">
                    “ನಮಸ್ಕಾರ, Ganesh ಅವರ ಕಾಲೇಜ್ ಲ್ಯಾಬ್‌ ಮುಗಿಯೋವರೆಗೂ ವೇಟ್ ಮಾಡ್ಬೇಕಾ? Urgent delivery ide.”
                  </p>
                </div>
                {/* Assistant Live Summary Box */}
                <div className="rounded-2xl bg-[#FFF2EC] border border-primary-container/20 p-5">
                  <div className="flex items-center gap-2 mb-2.5">
                    <span className="material-symbols-outlined text-primary-container text-[18px]">auto_awesome</span>
                    <span className="font-label-md text-label-md text-on-surface font-semibold">Autonomous Assistant Triage</span>
                  </div>
                  <p className="font-body-md text-body-md text-on-surface mb-3 leading-relaxed">
                    Identified urgent delivery package at College Gate. Told delivery agent to leave with Security Guard Ramu. Notification dispatched to Ganesh via WhatsApp.
                  </p>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="px-3 py-1 rounded-full bg-surface-container-lowest text-primary text-[12px] font-semibold border border-primary-container/30">
                      High Priority Alert
                    </span>
                    <span className="px-3 py-1 rounded-full bg-surface-container-lowest text-on-surface text-[12px] font-medium border border-[#E6E6E2]">
                      Calendar: Available 5:30 PM
                    </span>
                    <span className="px-3 py-1 rounded-full bg-surface-container-lowest text-on-surface text-[12px] font-medium border border-[#E6E6E2]">
                      Triage Time: 12ms
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* 3 STEP HOW IT WORKS */}
          <section className="w-full px-6 md:px-12 py-16 bg-surface-container-low border-y border-[#E6E6E2]">
            <div className="max-w-[1240px] mx-auto">
              <div className="text-center max-w-2xl mx-auto mb-16">
                <span className="font-label-sm text-label-sm uppercase tracking-widest text-primary font-bold">
                  Simple 3-Step Flow
                </span>
                <h2 className="font-headline-lg text-headline-lg md:text-[44px] md:leading-[52px] text-on-surface mt-2 mb-4">
                  Zero apps for your callers. Instant clarity for you.
                </h2>
                <p className="font-body-md text-body-md text-secondary">
                  Your contacts tap one link in your missed-call auto-reply. No downloads, logins, or dialer codes.
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                {/* Step 1 */}
                <div className="rounded-2xl bg-surface-container-lowest p-8 border border-[#E6E6E2] shadow-[3px_3px_0px_#141414] flex flex-col justify-between">
                  <div>
                    <div className="w-12 h-12 rounded-full bg-[#FFF2EC] flex items-center justify-center text-primary-container mb-6">
                      <span className="material-symbols-outlined text-[24px]">phonelink_setup</span>
                    </div>
                    <p className="font-label-sm text-label-sm text-primary font-bold uppercase tracking-wider mb-2">Step 01</p>
                    <h3 className="font-headline-sm text-headline-sm text-on-surface font-bold mb-3">Claim your permanent handle</h3>
                    <p className="font-body-md text-body-md text-secondary leading-relaxed">
                      Pick your unique address (e.g. sandesh.ai/c/ganesh). Set your live schedule or class context in seconds.
                    </p>
                  </div>
                  <div className="mt-8 pt-6 border-t border-[#F0EDEC] flex items-center gap-2 text-secondary font-body-sm text-body-sm">
                    <span className="material-symbols-outlined text-[16px] text-primary-container">check_circle</span>
                    <span>1-click handle creation</span>
                  </div>
                </div>

                {/* Step 2 */}
                <div className="rounded-2xl bg-surface-container-lowest p-8 border border-[#E6E6E2] shadow-[3px_3px_0px_#141414] flex flex-col justify-between">
                  <div>
                    <div className="w-12 h-12 rounded-full bg-[#FFF2EC] flex items-center justify-center text-primary-container mb-6">
                      <span className="material-symbols-outlined text-[24px]">sms</span>
                    </div>
                    <p className="font-label-sm text-label-sm text-primary font-bold uppercase tracking-wider mb-2">Step 02</p>
                    <h3 className="font-headline-sm text-headline-sm text-on-surface font-bold mb-3">Paste in Auto-Reply SMS</h3>
                    <p className="font-body-md text-body-md text-secondary leading-relaxed">
                      Add to Truecaller, WhatsApp, or phone auto-SMS: “In lab. Tap to speak with my AI or schedule: sandesh.ai/c/ganesh”.
                    </p>
                  </div>
                  <div className="mt-8 pt-6 border-t border-[#F0EDEC] flex items-center gap-2 text-secondary font-body-sm text-body-sm">
                    <span className="material-symbols-outlined text-[16px] text-primary-container">check_circle</span>
                    <span>Works on Android & iOS</span>
                  </div>
                </div>

                {/* Step 3 */}
                <div className="rounded-2xl bg-surface-container-lowest p-8 border border-[#E6E6E2] shadow-[3px_3px_0px_#141414] flex flex-col justify-between">
                  <div>
                    <div className="w-12 h-12 rounded-full bg-[#FFF2EC] flex items-center justify-center text-primary-container mb-6">
                      <span className="material-symbols-outlined text-[24px]">forum</span>
                    </div>
                    <p className="font-label-sm text-label-sm text-primary font-bold uppercase tracking-wider mb-2">Step 03</p>
                    <h3 className="font-headline-sm text-headline-sm text-on-surface font-bold mb-3">Talk, triage, and schedule</h3>
                    <p className="font-body-md text-body-md text-secondary leading-relaxed">
                      Your multilingual assistant greets callers, discerns critical delivery or client emergencies, and books time directly onto your calendar.
                    </p>
                  </div>
                  <div className="mt-8 pt-6 border-t border-[#F0EDEC] flex items-center gap-2 text-secondary font-body-sm text-body-sm">
                    <span className="material-symbols-outlined text-[16px] text-primary-container">check_circle</span>
                    <span>Structured recap sent in real time</span>
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* DUAL CHANNEL SECTION */}
          <section className="w-full px-6 md:px-12 py-16 md:py-24">
            <div className="max-w-5xl mx-auto rounded-[36px] bg-[#141414] text-white p-8 md:p-14 shadow-2xl relative overflow-hidden">
              <div className="relative z-10">
                <div className="flex items-center gap-2 mb-8">
                  <span className="px-3 py-1 rounded-full bg-white/10 text-white font-label-sm text-label-sm tracking-widest uppercase border border-white/10">
                    Architecture Dual-Channel
                  </span>
                </div>
                <h3 className="font-display-hero text-headline-lg md:text-[44px] md:leading-[52px] tracking-tight mb-12 max-w-xl text-balance">
                  Quiet focus for you. Immediate answers for them.
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-10 md:gap-14 pt-4 border-t border-white/15">
                  <div className="space-y-4">
                    <div className="w-10 h-10 rounded-full bg-primary-container text-white flex items-center justify-center">
                      <span className="material-symbols-outlined text-[20px]">shield</span>
                    </div>
                    <h4 className="font-headline-sm text-headline-sm text-white font-semibold">
                      Inbound Missed-Call Shield
                    </h4>
                    <p className="font-body-md text-body-md text-surface-container leading-relaxed">
                      Deflect incoming calls in classes, boardroom debates, deep focus sprints, or congested metro commutes without missing critical family updates, doctor approvals, or package deliveries.
                    </p>
                    <div className="pt-2 flex items-center gap-2 text-primary-container font-label-md text-label-md">
                      <span className="material-symbols-outlined text-[18px]">done_all</span>
                      <span>Categorized as Urgent, Info, or Spam</span>
                    </div>
                  </div>

                  <div className="space-y-4">
                    <div className="w-10 h-10 rounded-full bg-white text-[#141414] flex items-center justify-center">
                      <span className="material-symbols-outlined text-[20px]">forward_to_inbox</span>
                    </div>
                    <h4 className="font-headline-sm text-headline-sm text-white font-semibold">
                      Outbound Scheduled Voice Links
                    </h4>
                    <p className="font-body-md text-body-md text-surface-container leading-relaxed">
                      Dispatch a personalized voice room for anyone to hear or respond to a context-specific message immediately, or let them pick an automatic callback window based on live calendar availability.
                    </p>
                    <div className="pt-2 flex items-center gap-2 text-white font-label-md text-label-md">
                      <span className="material-symbols-outlined text-[18px]">event_available</span>
                      <span>Syncs automatically with Google & Apple Calendar</span>
                    </div>
                  </div>
                </div>

                <div className="mt-14 pt-8 border-t border-white/10 flex flex-col sm:flex-row items-center justify-between gap-6">
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-full bg-[#202020] flex items-center justify-center text-primary-container">
                      <span className="material-symbols-outlined text-[18px]">verified_user</span>
                    </div>
                    <span className="font-body-sm text-body-sm text-[#E5E2E1]">
                      Works in English, Hindi, Kannada, Tamil, Telugu, and Marathi.
                    </span>
                  </div>
                  <Link
                    className="w-full sm:w-auto inline-flex items-center justify-center px-6 py-2.5 rounded-full bg-primary-container text-white font-label-md text-label-md border-2 border-white shadow-[2px_2px_0px_#ffffff] hover:shadow-none hover:translate-x-[2px] hover:translate-y-[2px] transition-all"
                    href="/setup"
                  >
                    Claim Your Handle →
                  </Link>
                </div>
              </div>
            </div>
          </section>
        </div>
      </main>

      {/* INTERACTIVE MODAL (DEMO SIMULATOR) */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-[#141414]/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-lg bg-surface-container-lowest rounded-[32px] border-2 border-on-surface shadow-[6px_6px_0px_#141414] p-6 sm:p-8 relative">
            <div className="flex items-center justify-between pb-4 border-b border-[#F0EDEC] mb-6">
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-primary-container"></span>
                <span className="font-label-md text-label-md text-on-surface font-semibold">Live Sandbox Simulator</span>
              </div>
              <button
                className="text-secondary hover:text-on-surface p-1 rounded-full cursor-pointer"
                onClick={() => setIsModalOpen(false)}
              >
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>
            <div className="space-y-4">
              <p className="font-body-md text-body-md text-secondary">
                Experience what your missed-caller encounters when clicking your permanent Sandesh link:
              </p>
              <div className="p-4 rounded-2xl bg-surface-container-low border border-[#E6E6E2]">
                <div className="flex items-center justify-between mb-3">
                  <span className="font-label-sm text-label-sm text-secondary">Choose Caller Language:</span>
                  <select
                    className="bg-surface-container-lowest border border-on-surface rounded-lg px-2.5 py-1 text-sm font-label-md text-on-surface"
                    value={lang}
                    onChange={(e) => setLang(e.target.value as any)}
                  >
                    <option value="kannada">Kannada (ಕನ್ನಡ)</option>
                    <option value="hindi">Hindi (हिंदी)</option>
                    <option value="english">English (Global)</option>
                  </select>
                </div>
                <div className="text-sm font-body-md text-on-surface p-3 bg-surface-container-lowest rounded-xl min-h-[64px] flex items-center">
                  {phrases[lang]}
                </div>
              </div>
              <div className="flex items-center gap-3 pt-2">
                <button
                  className="flex-1 inline-flex items-center justify-center gap-2 py-3 rounded-full bg-primary-container text-white font-label-md text-label-md border-2 border-on-surface shadow-[2px_2px_0px_#141414] active:translate-x-[1px] active:translate-y-[1px] active:shadow-none cursor-pointer"
                  onClick={handleSimulate}
                  type="button"
                >
                  <span className="material-symbols-outlined text-[18px]">volume_up</span>
                  <span>{playAudioText}</span>
                </button>
                <Link
                  className="flex-1 inline-flex items-center justify-center py-3 rounded-full bg-surface-container-lowest text-on-surface font-label-md text-label-md border-2 border-on-surface shadow-[2px_2px_0px_#141414] text-center"
                  href="/setup"
                >
                  Build Mine Free
                </Link>
              </div>
            </div>
          </div>
        </div>
      )}

      <Footer />
    </>
  );
}
