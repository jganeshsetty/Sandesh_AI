"use client";

import { useState } from "react";
import Link from "next/link";
import Header from "@/components/Header";
import Footer from "@/components/Footer";

export default function SetupPage() {
  const [name, setName] = useState("Ganesh");
  const [context, setContext] = useState("CSE Student • In lab till 5 PM");
  const [handle, setHandle] = useState("ganesh");
  const [selectedLanguages, setSelectedLanguages] = useState<string[]>(["English", "Kannada", "Hindi"]);
  const [copiedLink, setCopiedLink] = useState(false);
  const [copiedMsg, setCopiedMsg] = useState(false);
  const [isVoiceRecording, setIsVoiceRecording] = useState(false);

  const permanentLink = `https://sandesh.ai/c/${handle || "yourname"}`;
  const quickReplyText = `In a class or meeting right now. Tap to speak with my AI assistant or book a callback: ${permanentLink}`;

  const allLanguages = ["English", "Kannada", "Hindi", "Tamil", "Telugu"];

  const handleLanguageToggle = (langName: string) => {
    if (selectedLanguages.includes(langName)) {
      if (selectedLanguages.length > 1) {
        setSelectedLanguages(selectedLanguages.filter((l) => l !== langName));
      }
    } else {
      setSelectedLanguages([...selectedLanguages, langName]);
    }
  };

  const handleVoiceSetup = () => {
    setIsVoiceRecording(true);
    setTimeout(() => {
      setName("Ganesh");
      setContext("CSE Student • College Lab till 5:30 PM");
      setHandle("ganesh");
      setSelectedLanguages(["English", "Kannada", "Hindi"]);
      setIsVoiceRecording(false);
    }, 1500);
  };

  const copyLink = () => {
    navigator.clipboard.writeText(permanentLink);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2000);
  };

  const copyMessage = () => {
    navigator.clipboard.writeText(quickReplyText);
    setCopiedMsg(true);
    setTimeout(() => setCopiedMsg(false), 2000);
  };

  return (
    <>
      <Header />
      <main className="w-full pt-20 bg-surface flex-1">
        <div className="w-full max-w-[680px] mx-auto px-6 py-12">
          {/* Top Navigation Bar */}
          <div className="flex items-center justify-between mb-10">
            <Link
              className="group inline-flex items-center gap-2 font-label-md text-label-md text-on-surface hover:text-primary transition-colors"
              href="/"
            >
              <span className="material-symbols-outlined text-[18px] group-hover:-translate-x-0.5 transition-transform">
                arrow_back
              </span>
              <span>Back to Home</span>
            </Link>
            <span className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-secondary-container/70 text-on-surface font-label-sm text-label-sm shadow-[1px_1px_0px_#1c1b1b]">
              <span className="w-1.5 h-1.5 rounded-full bg-primary-container"></span>
              Step 1 of 2 • Your Profile
            </span>
          </div>

          {/* Editorial Header Section */}
          <div className="space-y-3 mb-10">
            <h1 className="font-headline-lg text-headline-lg md:text-[48px] md:leading-[54px] text-on-surface tracking-tight font-serif">
              Set up your assistant
            </h1>
            <p className="font-body-md text-body-md text-secondary leading-relaxed">
              Speak to fill everything automatically, or enter your details below. No phone number needed.
            </p>
          </div>

          {/* Voice-First Setup Banner */}
          <div className="rounded-lg bg-[#FFF2EC] p-6 mb-8 flex flex-col sm:flex-row sm:items-center gap-5 shadow-[3px_3px_0px_#1c1b1b] transition-all hover:shadow-[2px_2px_0px_#1c1b1b]">
            <button
              className={`flex-shrink-0 w-[52px] h-[52px] rounded-full bg-primary-container text-white shadow-[2px_2px_0px_#1c1b1b] active:translate-x-[1px] active:translate-y-[1px] active:shadow-none flex items-center justify-center transition-all cursor-pointer ${
                isVoiceRecording ? "animate-pulse ring-4 ring-primary-container/40" : ""
              }`}
              onClick={handleVoiceSetup}
              type="button"
              title="Speak your profile context"
            >
              <span className="material-symbols-outlined text-[26px]">mic</span>
            </button>
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <span className="font-label-md text-label-md text-on-surface font-semibold">
                  {isVoiceRecording ? "Listening to Voice Input..." : "Tap to Set Up by Voice"}
                </span>
                <span className="text-[11px] font-label-sm uppercase tracking-wider text-primary font-bold bg-surface px-2 py-0.5 rounded-full">
                  Fastest
                </span>
              </div>
              <p className="font-body-sm text-body-sm text-secondary leading-snug">
                Say: <span className="italic text-on-surface font-medium">“I am Ganesh, in college lab till 5 PM. Keep my link as ganesh.”</span>
              </p>
            </div>
          </div>

          {/* Clean Form Card */}
          <form className="rounded-xl bg-surface-container-lowest p-8 sm:p-10 shadow-[3px_3px_0px_#1c1b1b] space-y-7" onSubmit={(e) => e.preventDefault()}>
            {/* Input: Your Name */}
            <div className="space-y-2">
              <label className="block font-label-md text-label-md text-on-surface" htmlFor="name-input">
                Your Name
              </label>
              <div className="relative">
                <input
                  className="w-full bg-surface text-on-surface rounded-DEFAULT px-5 py-3.5 font-body-md text-body-md focus:outline-none focus:shadow-[3px_3px_0px_#ff5a1f] placeholder:text-secondary-fixed-dim transition-all shadow-[2px_2px_0px_#1c1b1b]"
                  id="name-input"
                  placeholder="e.g. Aditi Sharma"
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                />
                <span className="material-symbols-outlined absolute right-4 top-1/2 -translate-y-1/2 text-tertiary text-[20px]">
                  badge
                </span>
              </div>
            </div>

            {/* Input: Current Context / Role */}
            <div className="space-y-2">
              <label className="block font-label-md text-label-md text-on-surface" htmlFor="context-input">
                Current Context / Role
              </label>
              <div className="relative">
                <input
                  className="w-full bg-surface text-on-surface rounded-DEFAULT px-5 py-3.5 font-body-md text-body-md focus:outline-none focus:shadow-[3px_3px_0px_#ff5a1f] placeholder:text-secondary-fixed-dim transition-all shadow-[2px_2px_0px_#1c1b1b]"
                  id="context-input"
                  placeholder="e.g. Designer • Travelling till Sunday"
                  type="text"
                  value={context}
                  onChange={(e) => setContext(e.target.value)}
                />
                <span className="material-symbols-outlined absolute right-4 top-1/2 -translate-y-1/2 text-tertiary text-[20px]">
                  schedule
                </span>
              </div>
              <p className="font-body-sm text-[12px] text-secondary">
                Your AI uses this context to answer queries accurately on your behalf.
              </p>
            </div>

            {/* Selectable Language Pills */}
            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <label className="block font-label-md text-label-md text-on-surface">Preferred Languages</label>
                <span className="font-body-sm text-[12px] text-secondary">Select all that apply</span>
              </div>
              <div className="flex flex-wrap gap-2.5 pt-1">
                {allLanguages.map((langName) => {
                  const isSelected = selectedLanguages.includes(langName);
                  const isKannada = langName === "Kannada" && isSelected;
                  return (
                    <button
                      key={langName}
                      className={`px-4 py-2 rounded-full font-label-sm text-label-sm shadow-[2px_2px_0px_#1c1b1b] active:translate-x-[1px] active:translate-y-[1px] transition-all flex items-center gap-1.5 cursor-pointer ${
                        isKannada
                          ? "bg-primary-container text-white"
                          : isSelected
                          ? "bg-on-surface text-white"
                          : "bg-surface-container-lowest text-on-surface hover:bg-secondary-container/40"
                      }`}
                      onClick={() => handleLanguageToggle(langName)}
                      type="button"
                    >
                      <span>{langName}</span>
                      {isSelected && <span className="material-symbols-outlined text-[14px]">check</span>}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Handle Input with Domain Prefix */}
            <div className="space-y-2">
              <label className="block font-label-md text-label-md text-on-surface" htmlFor="handle-input">
                Your Permanent Link Handle
              </label>
              <div className="flex items-center rounded-DEFAULT bg-surface px-4 py-3 shadow-[2px_2px_0px_#1c1b1b] focus-within:shadow-[3px_3px_0px_#ff5a1f] transition-all">
                <span className="font-body-md text-body-md text-secondary font-medium select-none">sandesh.ai/c/</span>
                <input
                  className="flex-1 bg-transparent text-on-surface font-body-md text-body-md font-semibold focus:outline-none pl-0.5"
                  id="handle-input"
                  type="text"
                  value={handle}
                  onChange={(e) => setHandle(e.target.value.toLowerCase().replace(/[^a-z0-9_-]/g, ""))}
                />
                <span className="inline-flex items-center text-primary-container text-xs font-label-sm font-semibold bg-[#FFF2EC] px-2 py-0.5 rounded-full">
                  Claimed
                </span>
              </div>
              <p className="font-body-sm text-[12px] text-secondary">
                Callers open this address directly in their mobile browser—no app install needed.
              </p>
            </div>
          </form>

          {/* Clean Output Section (Generated Link & Quick Reply) */}
          <div className="rounded-lg bg-surface-container-lowest p-6 sm:p-8 mt-8 shadow-[3px_3px_0px_#1c1b1b] space-y-6">
            {/* Status pill banner */}
            <div className="inline-flex items-center gap-2.5 px-4 py-2 rounded-full bg-[#FFF2EC] text-on-surface font-label-sm text-[13px]">
              <span className="w-2.5 h-2.5 rounded-full bg-primary-container animate-pulse"></span>
              <span className="font-semibold text-primary">Ready</span>
              <span className="text-outline">•</span>
              <span className="text-secondary font-medium">Redirects each caller to a unique private session</span>
            </div>

            {/* Permanent Link Row */}
            <div className="space-y-2">
              <span className="block font-label-sm text-[12px] uppercase tracking-wider text-secondary font-bold">
                Your Permanent Link
              </span>
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-DEFAULT bg-surface shadow-[2px_2px_0px_#1c1b1b]">
                <div className="flex items-center gap-2.5 min-w-0">
                  <span className="material-symbols-outlined text-primary text-[22px] flex-shrink-0">link</span>
                  <span className="font-headline-sm text-headline-sm text-on-surface truncate">
                    {permanentLink}
                  </span>
                </div>
                <button
                  className="flex-shrink-0 inline-flex items-center justify-center gap-1.5 px-5 py-2.5 rounded-full bg-surface-container-lowest text-on-surface font-label-sm text-label-sm shadow-[2px_2px_0px_#1c1b1b] hover:shadow-[1px_1px_0px_#1c1b1b] hover:translate-x-[1px] hover:translate-y-[1px] active:shadow-none active:translate-x-[2px] active:translate-y-[2px] transition-all cursor-pointer"
                  onClick={copyLink}
                  type="button"
                >
                  <span className="material-symbols-outlined text-[16px]">
                    {copiedLink ? "done" : "content_copy"}
                  </span>
                  <span>{copiedLink ? "Copied!" : "Copy Link"}</span>
                </button>
              </div>
            </div>

            {/* Missed-Call Quick-Reply Message Box */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="block font-label-sm text-[12px] uppercase tracking-wider text-secondary font-bold">
                  Missed-Call Quick-Reply SMS
                </span>
                <span className="font-body-sm text-[12px] text-primary font-medium flex items-center gap-1">
                  <span className="material-symbols-outlined text-[14px]">sms</span> Auto-responder ready
                </span>
              </div>
              <div className="relative p-5 rounded-DEFAULT bg-surface shadow-[2px_2px_0px_#1c1b1b] space-y-3">
                <p className="font-body-md text-body-md text-on-surface leading-relaxed">
                  In a class or meeting right now. Tap to speak with my AI assistant or book a callback:{" "}
                  <span className="text-primary font-medium underline">{permanentLink}</span>
                </p>
                <div className="flex justify-end pt-1">
                  <button
                    className="inline-flex items-center justify-center gap-1.5 px-5 py-2 rounded-full bg-surface-container-lowest text-on-surface font-label-sm text-label-sm shadow-[2px_2px_0px_#1c1b1b] hover:shadow-[1px_1px_0px_#1c1b1b] hover:translate-x-[1px] hover:translate-y-[1px] active:shadow-none active:translate-x-[2px] active:translate-y-[2px] transition-all cursor-pointer"
                    onClick={copyMessage}
                    type="button"
                  >
                    <span className="material-symbols-outlined text-[16px]">
                      {copiedMsg ? "done" : "chat"}
                    </span>
                    <span>{copiedMsg ? "Copied!" : "Copy Message"}</span>
                  </button>
                </div>
              </div>
            </div>

            {/* Bottom Next CTA Link */}
            <div className="pt-4 flex items-center justify-between">
              <span className="font-body-sm text-body-sm text-secondary">Everything configured smoothly.</span>
              <Link
                className="group inline-flex items-center gap-2 font-headline-sm text-headline-sm text-on-surface hover:text-primary transition-colors font-serif font-bold"
                href="/dashboard"
              >
                <span>Continue to Dashboard</span>
                <span className="material-symbols-outlined text-[20px] group-hover:translate-x-1 transition-transform">
                  arrow_forward
                </span>
              </Link>
            </div>
          </div>
        </div>
      </main>
      <Footer />
    </>
  );
}
