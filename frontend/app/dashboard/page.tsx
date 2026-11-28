"use client";

import { useState } from "react";
import Link from "next/link";
import Header from "@/components/Header";
import Footer from "@/components/Footer";

export default function DashboardPage() {
  const [activeStatus, setActiveStatus] = useState("In Class / Meeting");
  const [activeDirective, setActiveDirective] = useState("“In lab until 5:00 PM — alert me for family or urgent deliveries.”");
  const [recipient, setRecipient] = useState("Ravi");
  const [messageDirective, setMessageDirective] = useState("Ask him to share the presentation slides before 7 PM.");
  const [deliveryMode, setDeliveryMode] = useState<"callNow" | "schedule">("schedule");
  const [outboundLink, setOutboundLink] = useState("sandesh.ai/call/out-84a9");
  const [copiedPerm, setCopiedPerm] = useState(false);
  const [copiedOutbound, setCopiedOutbound] = useState(false);
  const [isVoiceUpdating, setIsVoiceUpdating] = useState(false);

  const presets: Record<string, string> = {
    "Available": "“Available for calls. Feel free to connect directly.”",
    "In Class / Meeting": "“In lab until 5:00 PM — alert me for family or urgent deliveries.”",
    "Driving": "“Driving right now. Assistant is recording notes and scheduling callbacks.”",
    "Custom …": "“Deep focus sprint until 8:00 PM. Urgent matters triaged automatically.”",
  };

  const handleStatusChange = (preset: string) => {
    setActiveStatus(preset);
    setActiveDirective(presets[preset] || presets["Available"]);
  };

  const handleVoiceUpdate = () => {
    setIsVoiceUpdating(true);
    setTimeout(() => {
      setActiveStatus("Custom …");
      setActiveDirective("“Exam study session in central library until 6:30 PM. Only call for urgent packages.”");
      setIsVoiceUpdating(false);
    }, 1400);
  };

  const handleSuggestDirective = () => {
    const suggestions = [
      "Tell them I am reviewing project drafts and will call back at 6 PM.",
      "Ask the courier to hand the parcel to security gate #2.",
      "Check if mom reached home safely and ask her to take medicine.",
      "Request the client to reschedule tomorrow morning after 10 AM.",
    ];
    const pick = suggestions[Math.floor(Math.random() * suggestions.length)];
    setMessageDirective(pick);
  };

  const handleGenerateLink = () => {
    const randId = Math.random().toString(36).substring(2, 6);
    setOutboundLink(`sandesh.ai/call/out-${randId}`);
  };

  const copyPerm = () => {
    navigator.clipboard.writeText("https://sandesh.ai/c/ganesh");
    setCopiedPerm(true);
    setTimeout(() => setCopiedPerm(false), 2000);
  };

  const copyOutbound = () => {
    navigator.clipboard.writeText(`https://${outboundLink}`);
    setCopiedOutbound(true);
    setTimeout(() => setCopiedOutbound(false), 2000);
  };

  return (
    <>
      <Header />
      <main className="w-full pt-20 bg-surface flex-1">
        <div className="max-w-[1240px] w-full mx-auto px-6 md:px-12 py-8">
          {/* Top Editorial Header Strip */}
          <header className="flex flex-col md:flex-row md:items-baseline justify-between gap-4 pb-8">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-primary-container"></span>
                <span className="font-label-sm text-label-sm text-secondary uppercase tracking-widest">
                  Sandesh Dispatch Engine
                </span>
              </div>
              <h1 className="font-headline-lg text-headline-lg text-on-surface font-serif font-bold">
                Dashboard &amp; Outbound Dispatch
              </h1>
            </div>
            <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-secondary-container text-on-surface shadow-sm self-start md:self-auto">
              <span className="w-2.5 h-2.5 rounded-full bg-primary-container animate-pulse"></span>
              <span className="font-label-md text-label-md font-semibold">Assistant Active • Monitored</span>
            </div>
          </header>

          {/* Main Editorial Two-Column Workspace */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* Left Column (5 Cols) */}
            <section className="lg:col-span-5 flex flex-col gap-6">
              {/* Live Status Card */}
              <article className="bg-surface-container-lowest rounded-lg p-7 shadow-sm transition-all duration-200 border border-[#E6E6E2]">
                <div className="flex items-center justify-between gap-4 pb-2">
                  <h2 className="font-headline-md text-headline-md text-on-surface font-serif">
                    Live Availability
                  </h2>
                  <button
                    className={`group inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-secondary-container text-on-primary-container font-label-sm text-label-sm shadow-sm hover:scale-[1.02] active:scale-[0.98] transition-transform cursor-pointer ${
                      isVoiceUpdating ? "animate-pulse ring-2 ring-primary-container" : ""
                    }`}
                    onClick={handleVoiceUpdate}
                    type="button"
                  >
                    <span className="material-symbols-outlined text-[16px] text-primary">mic</span>
                    <span>{isVoiceUpdating ? "Updating..." : "Update by Voice"}</span>
                  </button>
                </div>
                <p className="font-body-sm text-body-sm text-secondary mt-1">
                  Choose what context callers receive when your agent fields their question.
                </p>

                {/* Status Switcher Chips */}
                <div className="pt-4 flex flex-wrap gap-2.5">
                  {Object.keys(presets).map((preset) => {
                    const isSelected = activeStatus === preset;
                    return (
                      <button
                        key={preset}
                        className={`px-4 py-2 rounded-full font-label-sm text-label-sm transition-all cursor-pointer ${
                          isSelected
                            ? "bg-inverse-surface text-inverse-on-surface shadow-sm font-semibold"
                            : "bg-surface-container text-secondary hover:text-on-surface"
                        }`}
                        onClick={() => handleStatusChange(preset)}
                        type="button"
                      >
                        {preset}
                      </button>
                    );
                  })}
                </div>

                {/* Active Context Editorial Note */}
                <div className="mt-5 p-4 rounded-DEFAULT bg-surface-container-low border border-[#F0EDEC]">
                  <div className="flex items-start gap-3">
                    <span className="material-symbols-outlined text-primary text-[20px] mt-0.5">verified_user</span>
                    <div className="space-y-1">
                      <span className="font-label-sm text-label-sm text-primary uppercase tracking-wider block font-bold">
                        Active Directive
                      </span>
                      <p className="font-body-md text-body-md text-on-surface leading-snug">
                        {activeDirective}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Calendar Sync Section */}
                <div className="mt-6 pt-5 bg-surface-container-low/50 p-4 rounded-DEFAULT space-y-4 border border-[#F0EDEC]">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="material-symbols-outlined text-secondary text-[18px]">calendar_month</span>
                      <span className="font-label-md text-label-md text-on-surface font-semibold">Calendar Integration</span>
                    </div>
                    <span className="font-label-sm text-label-sm text-primary font-semibold">Free after 5:00 PM</span>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <button
                      className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-full bg-surface text-on-surface font-label-sm text-label-sm shadow-sm hover:bg-surface-container transition-all cursor-pointer"
                      onClick={() => alert("Google Calendar connected: Slot availability synced")}
                      type="button"
                    >
                      <span className="material-symbols-outlined text-[16px]">sync</span>
                      <span>Google Sync</span>
                    </button>
                    <button
                      className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-full bg-surface text-on-surface font-label-sm text-label-sm shadow-sm hover:bg-surface-container transition-all cursor-pointer"
                      onClick={() => alert("Exported .ics calendar schedule format")}
                      type="button"
                    >
                      <span className="material-symbols-outlined text-[16px]">download</span>
                      <span>Export .ics</span>
                    </button>
                  </div>
                </div>
              </article>

              {/* Compact Inverted Black Card */}
              <article className="bg-inverse-surface rounded-lg p-7 text-inverse-on-surface shadow-md space-y-4 relative overflow-hidden">
                <div className="relative z-10 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="font-label-sm text-label-sm uppercase tracking-widest text-outline-variant">
                      Direct Intake URL
                    </span>
                    <span className="material-symbols-outlined text-outline-variant text-[20px]">qr_code_2</span>
                  </div>
                  <h3 className="font-headline-md text-headline-md text-white font-normal font-serif">
                    Your Permanent Link
                  </h3>
                  {/* Link Display + Copy Action */}
                  <div className="bg-black/30 rounded-DEFAULT p-3 flex items-center justify-between gap-3">
                    <span className="font-label-md text-label-md text-white tracking-wide truncate">
                      sandesh.ai/c/ganesh
                    </span>
                    <button
                      className="inline-flex items-center gap-1 px-4 py-1.5 rounded-full bg-primary-container text-white font-label-sm text-label-sm shadow-sm hover:opacity-95 active:scale-95 transition-all cursor-pointer"
                      onClick={copyPerm}
                      type="button"
                    >
                      <span className="material-symbols-outlined text-[14px]">
                        {copiedPerm ? "done" : "content_copy"}
                      </span>
                      <span>{copiedPerm ? "Copied!" : "Copy"}</span>
                    </button>
                  </div>
                  <p className="font-body-sm text-body-sm text-outline-variant">
                    Every caller receives a fresh, isolated session automatically. No shared history or data cross-contamination.
                  </p>
                </div>
              </article>

              {/* Dispatch Telemetry Pill Banner */}
              <aside className="p-5 rounded-lg bg-surface-container-low flex items-center justify-between border border-[#E6E6E2]">
                <div className="flex items-center gap-3">
                  <span className="material-symbols-outlined text-primary text-[24px]">phonelink_ring</span>
                  <div>
                    <p className="font-label-md text-label-md text-on-surface font-semibold">Screened Today</p>
                    <p className="font-body-sm text-body-sm text-secondary">7 calls redirected • 0 spam disruptions</p>
                  </div>
                </div>
                <span className="font-headline-md text-headline-md text-primary font-serif font-bold">100%</span>
              </aside>
            </section>

            {/* Right Column (7 Cols) - Outbound Dispatch Creator */}
            <section className="lg:col-span-7">
              <article className="bg-surface-container-lowest rounded-lg p-8 shadow-sm space-y-6 border border-[#E6E6E2]">
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-2">
                  <div>
                    <h2 className="font-headline-lg text-headline-lg text-on-surface font-serif">
                      Schedule or Send a Voice Link
                    </h2>
                    <p className="font-body-md text-body-md text-secondary mt-1">
                      Let your assistant convey a message now or at a scheduled time.
                    </p>
                  </div>
                  <button
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-secondary-container text-on-primary-container font-label-sm text-label-sm shadow-sm hover:scale-[1.02] active:scale-[0.98] transition-transform self-start cursor-pointer"
                    onClick={handleSuggestDirective}
                    type="button"
                  >
                    <span className="material-symbols-outlined text-primary text-[18px]">mic</span>
                    <span>Voice Prompt</span>
                  </button>
                </div>

                <form className="space-y-6" onSubmit={(e) => e.preventDefault()}>
                  {/* Recipient Input */}
                  <div className="space-y-2">
                    <label className="font-label-md text-label-md text-on-surface flex items-center justify-between" htmlFor="recipientInput">
                      <span>Recipient Name</span>
                      <span className="font-body-sm text-body-sm text-secondary font-normal">Contact or organization</span>
                    </label>
                    <div className="relative">
                      <input
                        className="w-full px-5 py-3.5 rounded-DEFAULT bg-surface-container-low text-on-surface font-body-md text-body-md focus:bg-surface-container-lowest focus:outline-none transition-all placeholder:text-secondary border border-[#F0EDEC]"
                        id="recipientInput"
                        placeholder="e.g. Priya or Dr. Mehta"
                        type="text"
                        value={recipient}
                        onChange={(e) => setRecipient(e.target.value)}
                      />
                      <span className="absolute right-4 top-1/2 -translate-y-1/2 material-symbols-outlined text-secondary text-[20px]">
                        person
                      </span>
                    </div>
                  </div>

                  {/* Message Directive Field */}
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <label className="font-label-md text-label-md text-on-surface" htmlFor="messageDirective">
                        What should your assistant convey?
                      </label>
                      <button
                        className="font-label-sm text-label-sm text-primary font-semibold cursor-pointer hover:underline"
                        onClick={handleSuggestDirective}
                        type="button"
                      >
                        Need Inspiration?
                      </button>
                    </div>
                    <textarea
                      className="w-full px-5 py-3.5 rounded-DEFAULT bg-surface-container-low text-on-surface font-body-md text-body-md focus:bg-surface-container-lowest focus:outline-none transition-all resize-none placeholder:text-secondary border border-[#F0EDEC]"
                      id="messageDirective"
                      placeholder="Specify precise context, questions to ask, or deadlines..."
                      rows={3}
                      value={messageDirective}
                      onChange={(e) => setMessageDirective(e.target.value)}
                    />
                  </div>

                  {/* Delivery Mode Selector */}
                  <div className="space-y-3 pt-2">
                    <label className="font-label-md text-label-md text-on-surface block">Delivery Mode</label>
                    <div className="flex flex-col sm:flex-row items-center gap-3">
                      <div className="grid grid-cols-2 gap-2 p-1 bg-surface-container rounded-full w-full sm:w-auto">
                        <button
                          className={`px-5 py-2 rounded-full font-label-md text-label-md transition-all cursor-pointer ${
                            deliveryMode === "callNow"
                              ? "bg-inverse-surface text-inverse-on-surface shadow-sm font-semibold"
                              : "text-secondary hover:text-on-surface"
                          }`}
                          onClick={() => setDeliveryMode("callNow")}
                          type="button"
                        >
                          Call Now
                        </button>
                        <button
                          className={`px-5 py-2 rounded-full font-label-md text-label-md transition-all cursor-pointer ${
                            deliveryMode === "schedule"
                              ? "bg-inverse-surface text-inverse-on-surface shadow-sm font-semibold"
                              : "text-secondary hover:text-on-surface"
                          }`}
                          onClick={() => setDeliveryMode("schedule")}
                          type="button"
                        >
                          Schedule Time
                        </button>
                      </div>
                      {/* Date & Time Badge */}
                      <div className="flex-1 w-full sm:w-auto flex items-center justify-between px-4 py-2.5 rounded-full bg-surface-container-low border border-[#F0EDEC]">
                        <div className="flex items-center gap-2">
                          <span className="material-symbols-outlined text-primary text-[18px]">schedule</span>
                          <span className="font-label-sm text-label-sm text-on-surface font-semibold">
                            Today • 6:30 PM
                          </span>
                        </div>
                        <span className="font-label-sm text-label-sm text-primary font-medium">Automatic</span>
                      </div>
                    </div>
                  </div>

                  {/* Primary Dispatch Action */}
                  <div className="pt-2">
                    <button
                      className="w-full py-4 px-8 rounded-full bg-primary-container text-white font-label-md text-label-md flex items-center justify-center gap-3 shadow-md hover:opacity-95 active:scale-[0.99] transition-all cursor-pointer"
                      onClick={handleGenerateLink}
                      type="button"
                    >
                      <span>Generate Recipient Link</span>
                      <span className="material-symbols-outlined text-[18px]">arrow_forward</span>
                    </button>
                  </div>
                </form>

                {/* Generated Share Strip */}
                <div className="p-5 rounded-DEFAULT bg-surface-container-low space-y-3 border border-[#E6E6E2]">
                  <div className="flex items-center justify-between text-secondary">
                    <span className="font-label-sm text-label-sm uppercase tracking-wider text-primary font-bold">
                      Secure Call Link Ready
                    </span>
                    <span className="font-body-sm text-body-sm">Expires in 24 hours</span>
                  </div>
                  <div className="flex flex-col sm:flex-row items-center justify-between gap-3 bg-surface-container-lowest p-3 rounded-full border border-[#F0EDEC]">
                    <span className="font-label-md text-label-md text-on-surface px-3 truncate max-w-[280px]">
                      {outboundLink}
                    </span>
                    <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
                      <button
                        className="px-4 py-2 rounded-full bg-surface-container text-on-surface font-label-sm text-label-sm shadow-sm hover:bg-surface-container-high transition-all flex items-center gap-1.5 cursor-pointer"
                        onClick={copyOutbound}
                        type="button"
                      >
                        <span className="material-symbols-outlined text-[15px]">
                          {copiedOutbound ? "done" : "content_copy"}
                        </span>
                        <span>{copiedOutbound ? "Copied!" : "Copy"}</span>
                      </button>
                      <Link
                        className="px-4 py-2 rounded-full bg-inverse-surface text-inverse-on-surface font-label-sm text-label-sm shadow-sm hover:bg-black transition-all flex items-center gap-1.5"
                        href={`/call/${outboundLink.split("/").pop()}`}
                      >
                        <span className="material-symbols-outlined text-[15px]">open_in_new</span>
                        <span>Open Call</span>
                      </Link>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 pt-1 text-secondary">
                    <span className="material-symbols-outlined text-primary text-[16px]">info</span>
                    <p className="font-body-sm text-body-sm leading-tight">
                      When opened, the recipient will speak with your Sandesh agent with the specific directive programmed.
                    </p>
                  </div>
                </div>

                {/* Interactive Activity Timeline Preview */}
                <div className="pt-4 border-t-0 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="font-label-md text-label-md text-on-surface font-semibold">Recent Outbound Activity</span>
                    <Link className="font-label-sm text-label-sm text-primary hover:underline" href="/call-history">
                      View All Log →
                    </Link>
                  </div>
                  <div className="space-y-2">
                    <div className="flex items-center justify-between p-3.5 rounded-DEFAULT bg-surface-container-low hover:bg-surface-container transition-colors border border-[#F0EDEC]">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-full bg-secondary-container text-on-primary-container flex items-center justify-center font-label-sm font-bold">
                          A
                        </div>
                        <div>
                          <p className="font-label-md text-label-md text-on-surface leading-none font-semibold">
                            Anand Verma • Delivery Handover
                          </p>
                          <p className="font-body-sm text-body-sm text-secondary mt-1">
                            Completed at 11:20 AM • Transcribed 3 details
                          </p>
                        </div>
                      </div>
                      <span className="px-2.5 py-1 rounded-full bg-surface-container-highest text-secondary font-label-sm text-label-sm">
                        Resolved
                      </span>
                    </div>

                    <div className="flex items-center justify-between p-3.5 rounded-DEFAULT bg-surface-container-low hover:bg-surface-container transition-colors border border-[#F0EDEC]">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-full bg-primary-fixed text-on-primary-fixed flex items-center justify-center font-label-sm font-bold">
                          K
                        </div>
                        <div>
                          <p className="font-label-md text-label-md text-on-surface leading-none font-semibold">
                            Kavita (Apartment Sec)
                          </p>
                          <p className="font-body-sm text-body-sm text-secondary mt-1">
                            Scheduled for Today, 7:15 PM
                          </p>
                        </div>
                      </div>
                      <span className="px-2.5 py-1 rounded-full bg-secondary-container text-on-primary-container font-label-sm text-label-sm">
                        Pending
                      </span>
                    </div>
                  </div>
                </div>
              </article>
            </section>
          </div>
        </div>
      </main>
      <Footer />
    </>
  );
}
