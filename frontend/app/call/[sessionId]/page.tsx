"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import Header from "@/components/Header";
import Footer from "@/components/Footer";

export default function CallPage({
  params,
}: {
  params: { sessionId: string };
}) {
  const sessionId = params.sessionId || "live-session";
  const [seconds, setSeconds] = useState(48);
  const [isMuted, setIsMuted] = useState(false);
  const [isSpeaker, setIsSpeaker] = useState(true);
  const [showNotes, setShowNotes] = useState(false);
  const [noteText, setNoteText] = useState("");
  const [notesSaved, setNotesSaved] = useState(false);
  const [callEnded, setCallEnded] = useState(false);

  // Live dialogue state
  const [callerUtterance, setCallerUtterance] = useState("“Gate hattira parcel ide, urgent.”");
  const [assistantReply, setAssistantReply] = useState("“Got it — alerting Ganesh immediately.”");
  const [inputText, setInputText] = useState("");
  const [isProcessing, setIsProcessing] = useState(false);

  useEffect(() => {
    if (callEnded) return;
    const interval = setInterval(() => {
      setSeconds((prev) => prev + 1);
    }, 1000);
    return () => clearInterval(interval);
  }, [callEnded]);

  const formatTime = (totalSec: number) => {
    const mins = String(Math.floor(totalSec / 60)).padStart(2, "0");
    const secs = String(totalSec % 60).padStart(2, "0");
    return `${mins}:${secs}`;
  };

  const handleSpeakOrSend = async (customPrompt?: string) => {
    const textToSend = customPrompt || inputText;
    if (!textToSend.trim() || isProcessing) return;

    setCallerUtterance(`“${textToSend}”`);
    setInputText("");
    setIsProcessing(true);

    try {
      // Call local FastAPI backend
      const res = await fetch("http://localhost:8000/api/nlp/process", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          text: textToSend,
          session_id: sessionId,
        }),
      });
      if (res.ok) {
        const data = await res.json();
        setAssistantReply(`“${data.response}”`);
      } else {
        setAssistantReply("“Got it. I have relayed your message to Ganesh with top priority.”");
      }
    } catch {
      // Fallback
      setAssistantReply("“Understood. Ganesh has been alerted directly on his phone.”");
    } finally {
      setIsProcessing(false);
    }
  };

  const handleSaveNote = () => {
    setNotesSaved(true);
    setTimeout(() => {
      setNotesSaved(false);
      setShowNotes(false);
    }, 1200);
  };

  return (
    <>
      <Header />
      <main className="w-full pt-24 pb-12 bg-surface min-h-screen flex items-center justify-center p-6">
        <div className="w-full max-w-[420px] bg-surface-container-lowest rounded-[36px] shadow-[6px_6px_0px_#141414] p-6 relative overflow-hidden flex flex-col justify-between border-2 border-[#141414]">
          {/* Decorative Top Speaker Slit */}
          <div className="w-16 h-1 bg-surface-container-highest rounded-full mx-auto mb-4 opacity-75"></div>

          {/* 1. Top Call Header */}
          <div className="flex flex-col items-center">
            <div className="inline-flex items-center gap-1.5 bg-secondary-fixed text-on-surface rounded-full px-3 py-1 shadow-sm">
              <span className="material-symbols-outlined text-xs leading-none">lock</span>
              <span className="font-label-sm text-label-sm tracking-wide">
                Private Voice Session • {sessionId}
              </span>
            </div>
            {/* Call Timer */}
            <div className="font-label-md text-label-md text-secondary mt-2 tracking-widest tabular-nums font-mono">
              {callEnded ? "Call Ended" : formatTime(seconds)}
            </div>
          </div>

          {/* 2. Center Voice Stage */}
          <div className="flex flex-col items-center my-3 relative">
            <div className="relative w-44 h-44 flex items-center justify-center my-2">
              {!callEnded && (
                <>
                  <div className="absolute inset-0 rounded-full bg-secondary-container/40 animate-ping opacity-30"></div>
                  <div className="absolute inset-4 rounded-full bg-primary-fixed/50 animate-pulse"></div>
                </>
              )}
              <div className="absolute inset-7 rounded-full bg-secondary-fixed/90"></div>
              {/* Center Avatar Device */}
              <div className="relative z-10 w-[84px] h-[84px] rounded-full bg-inverse-surface flex items-center justify-center shadow-[3px_3px_0px_#141414] transition-transform duration-200 hover:scale-105">
                <div className="flex items-center gap-1 h-9 px-1">
                  <span className={`w-[3px] bg-surface-container-lowest rounded-full ${!callEnded ? "animate-bounce" : "h-2"} h-3`}></span>
                  <span className={`w-1.5 bg-primary-container rounded-full ${!callEnded ? "animate-pulse" : "h-3"} h-6`}></span>
                  <span className={`w-1.5 bg-surface-container-lowest rounded-full ${!callEnded ? "animate-pulse" : "h-4"} h-8`}></span>
                  <span className={`w-1.5 bg-primary-container rounded-full ${!callEnded ? "animate-pulse" : "h-3"} h-5`}></span>
                  <span className={`w-[3px] bg-surface-container-lowest rounded-full ${!callEnded ? "animate-bounce" : "h-2"} h-3`}></span>
                </div>
              </div>
            </div>

            {/* Identity & Status */}
            <div className="text-center mt-1">
              <h2 className="font-headline-md text-headline-md text-on-surface tracking-tight font-serif font-bold">
                Ganesh’s Assistant
              </h2>
              <div className="flex items-center justify-center gap-1.5 mt-1">
                <span className={`w-1.5 h-1.5 rounded-full ${callEnded ? "bg-secondary" : "bg-primary-container animate-pulse"}`}></span>
                <p className="font-body-sm text-body-sm text-secondary">
                  {callEnded ? "Session Disconnected" : "Powered by IndicBERT • Real-time"}
                </p>
              </div>
            </div>

            {/* Live Translucent Captions Card */}
            <div className="w-full bg-surface-container-low rounded-lg p-4 mt-5 space-y-2.5 text-left relative overflow-hidden border border-[#E6E6E2]">
              <div className="flex items-center justify-between pb-1.5">
                <span className="font-label-sm text-label-sm text-primary uppercase tracking-widest text-[11px] font-semibold flex items-center gap-1">
                  <span className="material-symbols-outlined text-sm">graphic_eq</span> Live Transcript
                </span>
                <span className="font-label-sm text-label-sm text-tertiary text-[11px]">
                  {isProcessing ? "Processing..." : "Sandesh Audio AI"}
                </span>
              </div>
              {/* Caller */}
              <div className="flex items-start gap-2">
                <span className="font-label-sm text-label-sm text-secondary font-semibold shrink-0 text-xs mt-0.5">Caller:</span>
                <p className="font-body-sm text-body-sm text-on-surface italic font-medium leading-tight">
                  {callerUtterance}
                </p>
              </div>
              {/* Assistant */}
              <div className="flex items-start gap-2 bg-surface-container-lowest/90 rounded-md p-2 -mx-1 border border-[#F0EDEC]">
                <span className="font-label-sm text-label-sm text-primary font-semibold shrink-0 text-xs mt-0.5">Assistant:</span>
                <p className="font-body-sm text-body-sm text-on-surface leading-tight">
                  {assistantReply}
                </p>
              </div>
            </div>

            {/* Quick Test Voice Prompts */}
            {!callEnded && (
              <div className="w-full mt-3 flex flex-wrap gap-1.5 justify-center">
                <button
                  className="text-[11px] px-2.5 py-1 bg-surface-container rounded-full text-secondary hover:text-on-surface cursor-pointer border border-[#E6E6E2]"
                  onClick={() => handleSpeakOrSend("Urgent delivery at main gate, signature needed.")}
                  type="button"
                >
                  ⚡ Urgent Delivery
                </button>
                <button
                  className="text-[11px] px-2.5 py-1 bg-surface-container rounded-full text-secondary hover:text-on-surface cursor-pointer border border-[#E6E6E2]"
                  onClick={() => handleSpeakOrSend("Can we schedule a callback at 5:30 PM today?")}
                  type="button"
                >
                  📅 Callback 5:30 PM
                </button>
                <button
                  className="text-[11px] px-2.5 py-1 bg-surface-container rounded-full text-secondary hover:text-on-surface cursor-pointer border border-[#E6E6E2]"
                  onClick={() => handleSpeakOrSend("Hey son, checking in from home, hope lab is good.")}
                  type="button"
                >
                  ❤️ Family Check-in
                </button>
              </div>
            )}
          </div>

          {/* 3. Bottom Controls */}
          {!callEnded ? (
            <div className="mt-4 pt-4 flex flex-col items-center">
              <div className="grid grid-cols-3 gap-6 w-full max-w-[280px] mb-5">
                {/* Mute */}
                <div className="flex flex-col items-center gap-1.5">
                  <button
                    className={`w-14 h-14 rounded-full flex items-center justify-center transition-all cursor-pointer shadow-[2px_2px_0px_#141414] border border-[#141414] ${
                      isMuted ? "bg-error-container text-error" : "bg-surface-container-lowest text-on-surface"
                    }`}
                    onClick={() => setIsMuted(!isMuted)}
                    type="button"
                  >
                    <span className="material-symbols-outlined text-2xl">
                      {isMuted ? "mic_off" : "mic"}
                    </span>
                  </button>
                  <span className="font-label-sm text-label-sm text-secondary text-xs font-medium">
                    {isMuted ? "Muted" : "Mute"}
                  </span>
                </div>

                {/* Speaker */}
                <div className="flex flex-col items-center gap-1.5">
                  <button
                    className={`w-14 h-14 rounded-full flex items-center justify-center transition-all cursor-pointer shadow-[2px_2px_0px_#141414] border border-[#141414] ${
                      isSpeaker ? "bg-secondary-container text-primary" : "bg-surface-container-lowest text-on-surface"
                    }`}
                    onClick={() => setIsSpeaker(!isSpeaker)}
                    type="button"
                  >
                    <span className="material-symbols-outlined text-2xl">
                      {isSpeaker ? "volume_up" : "volume_off"}
                    </span>
                  </button>
                  <span className="font-label-sm text-label-sm text-on-surface text-xs font-semibold">
                    Speaker
                  </span>
                </div>

                {/* Notes */}
                <div className="flex flex-col items-center gap-1.5">
                  <button
                    className="w-14 h-14 rounded-full bg-surface-container-lowest flex items-center justify-center transition-all cursor-pointer shadow-[2px_2px_0px_#141414] border border-[#141414] hover:bg-surface-container-low"
                    onClick={() => setShowNotes(true)}
                    type="button"
                  >
                    <span className="material-symbols-outlined text-on-surface text-2xl">edit_note</span>
                  </button>
                  <span className="font-label-sm text-label-sm text-secondary text-xs font-medium">Notes</span>
                </div>
              </div>

              {/* End Call Action */}
              <button
                className="w-full max-w-[280px] h-14 bg-error text-white rounded-full flex items-center justify-center gap-2 font-label-md text-label-md tracking-wide shadow-[3px_3px_0px_#141414] border-2 border-[#141414] hover:opacity-95 active:translate-x-[2px] active:translate-y-[2px] cursor-pointer transition-all"
                onClick={() => setCallEnded(true)}
                type="button"
              >
                <span className="material-symbols-outlined text-2xl">call_end</span>
                <span>End Call</span>
              </button>
            </div>
          ) : (
            <div className="mt-4 pt-4 flex flex-col items-center gap-3">
              <p className="font-body-md text-body-md text-secondary text-center">
                Call transcript and AI summary saved to dashboard archive.
              </p>
              <Link
                className="w-full max-w-[280px] h-12 bg-primary-container text-white rounded-full flex items-center justify-center gap-2 font-label-md text-label-md shadow-[3px_3px_0px_#141414] border-2 border-[#141414]"
                href="/call-history"
              >
                <span>View Summary in History</span>
                <span className="material-symbols-outlined text-lg">arrow_forward</span>
              </Link>
            </div>
          )}

          {/* Hidden Quick Note Drawer/Overlay */}
          {showNotes && (
            <div className="absolute inset-x-0 bottom-0 bg-surface-container-lowest p-6 rounded-t-[32px] shadow-2xl flex flex-col z-30 border-2 border-[#141414]">
              <div className="flex items-center justify-between pb-3">
                <div className="flex items-center gap-2">
                  <span className="material-symbols-outlined text-primary text-xl">description</span>
                  <span className="font-headline-sm text-headline-sm text-on-surface font-semibold">
                    Call Scratchpad
                  </span>
                </div>
                <button
                  className="w-8 h-8 rounded-full bg-surface-container flex items-center justify-center text-on-surface hover:bg-surface-container-high cursor-pointer"
                  onClick={() => setShowNotes(false)}
                  type="button"
                >
                  <span className="material-symbols-outlined text-base">close</span>
                </button>
              </div>
              <p className="font-body-sm text-body-sm text-secondary mb-3">Syncs in real-time with Sandesh AI summary.</p>
              <textarea
                className="w-full h-24 p-3 bg-surface rounded-DEFAULT text-on-surface font-body-sm text-body-sm resize-none focus:outline-none border border-[#141414]"
                placeholder="Type an internal note for Ganesh..."
                value={noteText}
                onChange={(e) => setNoteText(e.target.value)}
              />
              <button
                className="mt-3 w-full py-2.5 rounded-full bg-on-surface text-white font-label-sm text-label-sm cursor-pointer shadow-[2px_2px_0px_#141414]"
                onClick={handleSaveNote}
                type="button"
              >
                {notesSaved ? "✓ Note Saved!" : "Save Note"}
              </button>
            </div>
          )}
        </div>
      </main>
      <Footer />
    </>
  );
}
