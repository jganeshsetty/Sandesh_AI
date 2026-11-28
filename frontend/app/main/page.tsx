"use client";

import Link from "next/link";
import Header from "@/components/Header";
import Footer from "@/components/Footer";

export default function MainPage() {
  return (
    <>
      <Header />
      <main className="w-full pt-20 sm:pt-24 pb-16 bg-surface flex-1">
        <div className="max-w-[1120px] mx-auto px-4 sm:px-6 md:px-12 py-6 sm:py-10 space-y-10">
          {/* Workspace Header */}
          <div className="text-center max-w-2xl mx-auto space-y-2">
            <span className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-[#FFF2EC] text-primary font-label-sm font-bold">
              <span className="w-2 h-2 rounded-full bg-primary-container animate-pulse"></span>
              Sandesh AI Main Workspace
            </span>
            <h1 className="font-headline-lg text-[30px] leading-[38px] sm:text-[42px] sm:leading-[50px] text-on-surface font-serif font-bold">
              Choose what you want to do
            </h1>
            <p className="font-body-md text-secondary">
              Set up your voice-first call rejection message, schedule an outbound voice call, or review your unified call summaries &amp; notifications.
            </p>
          </div>

          {/* TWO PRIMARY OPTIONS */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 sm:gap-8">
            {/* Option 1: Setup Calling Message */}
            <Link
              href="/setup"
              className="group rounded-[28px] bg-surface-container-lowest p-6 sm:p-8 border-2 border-on-surface shadow-[4px_4px_0px_#141414] hover:shadow-[2px_2px_0px_#141414] hover:translate-x-[2px] hover:translate-y-[2px] transition-all flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between mb-4">
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#FFF2EC] text-primary font-label-sm font-bold">
                    <span className="material-symbols-outlined text-[16px]">mic</span>
                    Option 1 • Voice-First Setup
                  </span>
                  <span className="material-symbols-outlined text-on-surface group-hover:translate-x-1 transition-transform">
                    arrow_forward
                  </span>
                </div>
                <h2 className="font-headline-md text-[24px] sm:text-headline-md font-serif font-bold text-on-surface mb-2">
                  Setup Calling Message
                </h2>
                <p className="font-body-md text-secondary leading-relaxed mb-6">
                  Go through the 5-step voice-guided journey (or enter manually, no phone number needed) to generate your permanent link and call-rejection auto-reply SMS.
                </p>
              </div>
              <div className="w-full min-h-[48px] px-5 py-3 rounded-full bg-primary-container text-white font-label-md font-semibold flex items-center justify-center gap-2 border-2 border-on-surface">
                <span className="material-symbols-outlined text-[20px]">record_voice_over</span>
                <span>Start 5-Step Voice Setup</span>
              </div>
            </Link>

            {/* Option 2: Call or Schedule Call */}
            <Link
              href="/dashboard"
              className="group rounded-[28px] bg-inverse-surface text-white p-6 sm:p-8 border-2 border-on-surface shadow-[4px_4px_0px_#ff5a1f] hover:shadow-[2px_2px_0px_#ff5a1f] hover:translate-x-[2px] hover:translate-y-[2px] transition-all flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between mb-4">
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 text-primary-fixed font-label-sm font-bold">
                    <span className="material-symbols-outlined text-[16px]">event_available</span>
                    Option 2 • Outbound Dispatch
                  </span>
                  <span className="material-symbols-outlined text-white group-hover:translate-x-1 transition-transform">
                    arrow_forward
                  </span>
                </div>
                <h2 className="font-headline-md text-[24px] sm:text-headline-md font-serif font-bold text-white mb-2">
                  Call or Schedule a Call
                </h2>
                <p className="font-body-md text-surface-container leading-relaxed mb-6">
                  Fill in recipient details and generate a shareable voice link — call immediately, schedule with Google/ICS Calendar sync, or activate when they visit.
                </p>
              </div>
              <div className="w-full min-h-[48px] px-5 py-3 rounded-full bg-white text-on-surface font-label-md font-semibold flex items-center justify-center gap-2">
                <span className="material-symbols-outlined text-[20px] text-primary">call_made</span>
                <span>Open Call &amp; Schedule</span>
              </div>
            </Link>
          </div>

          {/* COMMON HISTORY, NOTIFICATIONS & LIVE CALL TEST */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 sm:gap-6">
            <Link
              href="/call-history"
              className="rounded-2xl bg-surface-container-lowest p-5 sm:p-6 border border-[#E6E6E2] shadow-[2px_2px_0px_#141414] hover:bg-surface-container-low transition-colors flex flex-col justify-between gap-3"
            >
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-[#FFF2EC] flex items-center justify-center text-primary shrink-0">
                  <span className="material-symbols-outlined">history</span>
                </div>
                <div>
                  <h3 className="font-headline-sm font-bold text-on-surface">Call History</h3>
                  <p className="font-body-sm text-secondary">Inbound + Outbound summaries &amp; tags</p>
                </div>
              </div>
              <span className="font-label-sm text-primary font-semibold">Open History →</span>
            </Link>

            <Link
              href="/notifications"
              className="rounded-2xl bg-surface-container-lowest p-5 sm:p-6 border border-[#E6E6E2] shadow-[2px_2px_0px_#141414] hover:bg-surface-container-low transition-colors flex flex-col justify-between gap-3"
            >
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-[#FFF2EC] flex items-center justify-center text-primary shrink-0">
                  <span className="material-symbols-outlined">notifications_active</span>
                </div>
                <div>
                  <h3 className="font-headline-sm font-bold text-on-surface">Notifications</h3>
                  <p className="font-body-sm text-secondary">Post-class alerts &amp; browser permission</p>
                </div>
              </div>
              <span className="font-label-sm text-primary font-semibold">Open Notifications →</span>
            </Link>

            <Link
              href="/c/ganesh"
              className="rounded-2xl bg-surface-container-lowest p-5 sm:p-6 border border-[#E6E6E2] shadow-[2px_2px_0px_#141414] hover:bg-surface-container-low transition-colors flex flex-col justify-between gap-3"
            >
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-[#FFF2EC] flex items-center justify-center text-primary shrink-0">
                  <span className="material-symbols-outlined">call</span>
                </div>
                <div>
                  <h3 className="font-headline-sm font-bold text-on-surface">Test Live Voice Call</h3>
                  <p className="font-body-sm text-secondary">Try the phone-style AI call interface</p>
                </div>
              </div>
              <span className="font-label-sm text-primary font-semibold">Launch Call Room →</span>
            </Link>
          </div>
        </div>
      </main>
      <Footer />
    </>
  );
}
