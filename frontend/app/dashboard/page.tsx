"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { getApiBase } from "@/lib/api";

interface OutboundItem {
  id: number;
  session_id: string;
  recipient: string;
  directive: string;
  delivery_mode: string;
  scheduled_time: string;
  status: string;
  created_at: string;
}

export default function DashboardPage() {
  const [ownerHandle, setOwnerHandle] = useState("ganesh");
  const [activeStatus, setActiveStatus] = useState("In Class / Meeting");
  const [activeDirective, setActiveDirective] = useState("“In lab until 5:00 PM — alert me for family or urgent deliveries.”");

  // Outbound Call / Schedule state
  const [recipient, setRecipient] = useState("Ravi");
  const [messageDirective, setMessageDirective] = useState("Ask him to share the presentation slides before 7 PM.");
  const [deliveryMode, setDeliveryMode] = useState<"now" | "schedule" | "on_visit">("schedule");
  const [scheduledDateTime, setScheduledDateTime] = useState("2026-11-28T18:30");

  const [generatedSessionId, setGeneratedSessionId] = useState("out-84a9");
  const [outboundItems, setOutboundItems] = useState<OutboundItem[]>([]);
  const [creating, setCreating] = useState(false);
  const [copiedPerm, setCopiedPerm] = useState(false);
  const [copiedOutbound, setCopiedOutbound] = useState(false);
  const [isDictating, setIsDictating] = useState(false);

  const origin = typeof window !== "undefined" ? window.location.origin : "http://localhost:3000";
  const outboundShareUrl = `${origin}/call/${generatedSessionId}`;
  const permanentShareUrl = `${origin}/c/${ownerHandle}`;

  const presets: Record<string, string> = {
    "Available": "“Available for calls. Feel free to connect directly.”",
    "In Class / Meeting": "“In lab until 5:00 PM — alert me for family or urgent deliveries.”",
    "Driving": "“Driving right now. Assistant is recording notes and scheduling callbacks.”",
    "Custom …": "“Deep focus sprint until 8:00 PM. Urgent matters triaged automatically.”",
  };

  useEffect(() => {
    const loadData = async () => {
      try {
        const [profRes, outRes] = await Promise.all([
          fetch(`${getApiBase()}/api/owner/profile`),
          fetch(`${getApiBase()}/api/outbound/list`),
        ]);
        if (profRes.ok) {
          const prof = await profRes.json();
          if (prof.handle) setOwnerHandle(prof.handle);
          if (prof.context) setActiveDirective(`“${prof.context}”`);
        }
        if (outRes.ok) {
          const outData = await outRes.json();
          setOutboundItems(outData.items || []);
        }
      } catch {
        // Silent fallback
      }
    };
    loadData();
  }, []);

  const handleStatusChange = (preset: string) => {
    setActiveStatus(preset);
    setActiveDirective(presets[preset] || presets["Available"]);
  };

  const handleVoiceDictate = () => {
    if (typeof window === "undefined") return;
    const SpeechRec = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRec) {
      setMessageDirective("Remind him to send the project report before 6 PM today.");
      return;
    }
    const rec = new SpeechRec();
    rec.lang = "en-IN";
    setIsDictating(true);
    rec.onresult = (e: any) => {
      const text = e.results[0][0].transcript;
      if (text) setMessageDirective(text);
    };
    rec.onend = () => setIsDictating(false);
    rec.onerror = () => setIsDictating(false);
    rec.start();
  };

  const handleGenerateLink = async () => {
    setCreating(true);
    try {
      const res = await fetch(`${getApiBase()}/api/outbound/create`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          recipient: recipient.trim() || "Recipient",
          directive: messageDirective.trim() || "Voice message from Sandesh AI",
          delivery_mode: deliveryMode,
          scheduled_time: deliveryMode === "schedule" ? scheduledDateTime : deliveryMode === "now" ? "Immediate" : "When Recipient Visits",
        }),
      });
      if (res.ok) {
        const data = await res.json();
        setGeneratedSessionId(data.session_id);
        const listRes = await fetch(`${getApiBase()}/api/outbound/list`);
        if (listRes.ok) {
          const listData = await listRes.json();
          setOutboundItems(listData.items || []);
        }
      } else {
        setGeneratedSessionId(`out-${Math.random().toString(36).substring(2, 7)}`);
      }
    } catch {
      setGeneratedSessionId(`out-${Math.random().toString(36).substring(2, 7)}`);
    } finally {
      setCreating(false);
    }
  };

  const handleGoogleCalendar = () => {
    const start = scheduledDateTime.replace(/[-:]/g, "") + "00";
    const title = encodeURIComponent(`Sandesh AI Call with ${recipient}`);
    const details = encodeURIComponent(`Voice Link: ${outboundShareUrl}\nDirective: ${messageDirective}`);
    window.open(
      `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${title}&dates=${start}/${start}&details=${details}`,
      "_blank"
    );
  };

  const handleExportIcs = () => {
    const dt = scheduledDateTime.replace(/[-:]/g, "") + "00";
    const ics = `BEGIN:VCALENDAR
VERSION:2.0
PRODID:-//Sandesh AI//EN
BEGIN:VEVENT
UID:${generatedSessionId}@sandesh.ai
DTSTAMP:${new Date().toISOString().replace(/[-:]/g, "").split(".")[0]}Z
DTSTART:${dt}
DTEND:${dt}
SUMMARY:Sandesh AI Call with ${recipient}
DESCRIPTION:${messageDirective} | Link: ${outboundShareUrl}
URL:${outboundShareUrl}
END:VEVENT
END:VCALENDAR`;
    const blob = new Blob([ics], { type: "text/calendar;charset=utf-8" });
    const link = document.createElement("a");
    link.href = window.URL.createObjectURL(blob);
    link.setAttribute("download", `sandesh-call-${recipient.toLowerCase().replace(/\s+/g, "-")}.ics`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const copyPerm = () => {
    navigator.clipboard?.writeText(permanentShareUrl);
    setCopiedPerm(true);
    setTimeout(() => setCopiedPerm(false), 2000);
  };

  const copyOutbound = () => {
    navigator.clipboard?.writeText(outboundShareUrl);
    setCopiedOutbound(true);
    setTimeout(() => setCopiedOutbound(false), 2000);
  };

  return (
    <>
      <Header />
      <main className="w-full pt-20 bg-surface flex-1">
        <div className="max-w-[1240px] w-full mx-auto px-4 sm:px-6 md:px-12 py-6 sm:py-8">
          {/* Header Strip */}
          <header className="flex flex-col md:flex-row md:items-baseline justify-between gap-4 pb-6 sm:pb-8">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-primary-container"></span>
                <span className="font-label-sm text-secondary uppercase tracking-widest">
                  Option 2 • Call &amp; Schedule Engine
                </span>
              </div>
              <h1 className="font-headline-lg text-[30px] sm:text-headline-lg text-on-surface font-serif font-bold">
                Call or Schedule a Voice Link
              </h1>
            </div>
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-secondary-container text-on-surface shadow-sm self-start md:self-auto">
              <span className="w-2.5 h-2.5 rounded-full bg-primary-container animate-pulse"></span>
              <span className="font-label-sm sm:font-label-md font-semibold">Assistant Active • Monitored</span>
            </div>
          </header>

          {/* Two-Column Workspace */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 sm:gap-8 items-start">
            {/* Left Column (5 Cols): Availability & Permanent Link */}
            <section className="lg:col-span-5 flex flex-col gap-6">
              <article className="bg-surface-container-lowest rounded-2xl p-5 sm:p-7 shadow-sm border border-[#E6E6E2]">
                <div className="flex flex-wrap items-center justify-between gap-3 pb-2">
                  <h2 className="font-headline-md text-[22px] sm:text-headline-md text-on-surface font-serif font-bold">
                    Live Availability
                  </h2>
                  <Link
                    href="/setup"
                    className="min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-secondary-container text-on-primary-container font-label-sm shadow-sm hover:opacity-90"
                  >
                    <span className="material-symbols-outlined text-[16px] text-primary">edit</span>
                    <span>Edit Setup</span>
                  </Link>
                </div>
                <p className="font-body-sm text-secondary mt-1">
                  Quickly switch what callers hear on your permanent link.
                </p>

                <div className="pt-4 flex flex-wrap gap-2">
                  {Object.keys(presets).map((preset) => {
                    const isSelected = activeStatus === preset;
                    return (
                      <button
                        key={preset}
                        className={`min-h-[40px] px-4 py-2 rounded-full font-label-sm transition-all cursor-pointer ${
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

                <div className="mt-5 p-4 rounded-DEFAULT bg-surface-container-low border border-[#F0EDEC]">
                  <div className="flex items-start gap-3">
                    <span className="material-symbols-outlined text-primary text-[20px] mt-0.5 shrink-0">verified_user</span>
                    <div className="space-y-1 min-w-0">
                      <span className="font-label-sm text-primary uppercase tracking-wider block font-bold">
                        Active Directive
                      </span>
                      <p className="font-body-md text-on-surface leading-snug break-words">
                        {activeDirective}
                      </p>
                    </div>
                  </div>
                </div>
              </article>

              {/* Permanent Link Card */}
              <article className="bg-inverse-surface rounded-2xl p-6 sm:p-7 text-inverse-on-surface shadow-md space-y-4">
                <div className="flex items-center justify-between">
                  <span className="font-label-sm uppercase tracking-widest text-outline-variant">
                    Your Permanent Rejection Link
                  </span>
                  <span className="material-symbols-outlined text-outline-variant text-[20px]">link</span>
                </div>
                <div className="bg-black/30 rounded-DEFAULT p-3 flex items-center justify-between gap-2">
                  <span className="font-label-sm sm:font-label-md text-white truncate">
                    {permanentShareUrl}
                  </span>
                  <button
                    className="min-h-[40px] inline-flex items-center gap-1 px-4 py-1.5 rounded-full bg-primary-container text-white font-label-sm shadow-sm hover:opacity-95 cursor-pointer shrink-0"
                    onClick={copyPerm}
                    type="button"
                  >
                    <span className="material-symbols-outlined text-[14px]">
                      {copiedPerm ? "done" : "content_copy"}
                    </span>
                    <span>{copiedPerm ? "Copied!" : "Copy"}</span>
                  </button>
                </div>
                <p className="font-body-sm text-outline-variant">
                  Every caller gets a fresh isolated voice room automatically.
                </p>
              </article>
            </section>

            {/* Right Column (7 Cols): Call or Schedule Creator */}
            <section className="lg:col-span-7">
              <article className="bg-surface-container-lowest rounded-2xl p-5 sm:p-8 shadow-sm space-y-6 border-2 border-on-surface">
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-2">
                  <div>
                    <h2 className="font-headline-lg text-[24px] sm:text-headline-md text-on-surface font-serif font-bold">
                      Create Call or Scheduled Link
                    </h2>
                    <p className="font-body-sm sm:font-body-md text-secondary mt-1">
                      Share this link with the person you want to talk to — call now, schedule with Calendar, or trigger when they visit.
                    </p>
                  </div>
                  <button
                    className={`min-h-[44px] inline-flex items-center gap-2 px-4 py-2 rounded-full bg-secondary-container text-on-primary-container font-label-sm shadow-sm cursor-pointer shrink-0 ${
                      isDictating ? "animate-pulse ring-2 ring-primary-container" : ""
                    }`}
                    onClick={handleVoiceDictate}
                    type="button"
                  >
                    <span className="material-symbols-outlined text-primary text-[18px]">mic</span>
                    <span>{isDictating ? "Listening..." : "Dictate Message"}</span>
                  </button>
                </div>

                <form className="space-y-5" onSubmit={(e) => e.preventDefault()}>
                  {/* Recipient */}
                  <div className="space-y-2">
                    <label className="font-label-md text-on-surface block" htmlFor="recipientInput">
                      Who do you want to call?
                    </label>
                    <input
                      className="w-full min-h-[48px] px-4 py-3 rounded-DEFAULT bg-surface-container-low text-on-surface font-body-md border border-[#E6E6E2] focus:bg-white focus:border-on-surface focus:outline-none"
                      id="recipientInput"
                      placeholder="e.g. Ravi, Priya, or Dr. Mehta"
                      type="text"
                      value={recipient}
                      onChange={(e) => setRecipient(e.target.value)}
                    />
                  </div>

                  {/* Directive */}
                  <div className="space-y-2">
                    <label className="font-label-md text-on-surface block" htmlFor="messageDirective">
                      What should the assistant convey or discuss?
                    </label>
                    <textarea
                      className="w-full px-4 py-3 rounded-DEFAULT bg-surface-container-low text-on-surface font-body-md border border-[#E6E6E2] focus:bg-white focus:border-on-surface focus:outline-none resize-none"
                      id="messageDirective"
                      placeholder="Specify context, questions to ask, or deadlines..."
                      rows={3}
                      value={messageDirective}
                      onChange={(e) => setMessageDirective(e.target.value)}
                    />
                  </div>

                  {/* 3 Delivery Modes */}
                  <div className="space-y-3">
                    <label className="font-label-md text-on-surface block">When should this call happen?</label>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                      <button
                        type="button"
                        onClick={() => setDeliveryMode("now")}
                        className={`min-h-[48px] px-4 py-2.5 rounded-2xl font-label-sm border-2 transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
                          deliveryMode === "now"
                            ? "bg-inverse-surface text-white border-on-surface shadow-sm font-bold"
                            : "bg-surface-container-low text-secondary border-transparent hover:border-[#E6E6E2]"
                        }`}
                      >
                        <span className="material-symbols-outlined text-[18px]">bolt</span>
                        <span>Call Link Now</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => setDeliveryMode("schedule")}
                        className={`min-h-[48px] px-4 py-2.5 rounded-2xl font-label-sm border-2 transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
                          deliveryMode === "schedule"
                            ? "bg-inverse-surface text-white border-on-surface shadow-sm font-bold"
                            : "bg-surface-container-low text-secondary border-transparent hover:border-[#E6E6E2]"
                        }`}
                      >
                        <span className="material-symbols-outlined text-[18px]">calendar_month</span>
                        <span>Schedule Time</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => setDeliveryMode("on_visit")}
                        className={`min-h-[48px] px-4 py-2.5 rounded-2xl font-label-sm border-2 transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
                          deliveryMode === "on_visit"
                            ? "bg-inverse-surface text-white border-on-surface shadow-sm font-bold"
                            : "bg-surface-container-low text-secondary border-transparent hover:border-[#E6E6E2]"
                        }`}
                      >
                        <span className="material-symbols-outlined text-[18px]">touch_app</span>
                        <span>Use When Visited</span>
                      </button>
                    </div>

                    {/* Schedule DateTime & Calendar Linking */}
                    {deliveryMode === "schedule" && (
                      <div className="p-4 rounded-2xl bg-surface-container-low border border-[#E6E6E2] space-y-3">
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                          <label className="font-label-sm text-on-surface font-semibold" htmlFor="scheduleTime">
                            Pick Date &amp; Time:
                          </label>
                          <input
                            id="scheduleTime"
                            type="datetime-local"
                            value={scheduledDateTime}
                            onChange={(e) => setScheduledDateTime(e.target.value)}
                            className="min-h-[44px] px-3 py-2 rounded-xl bg-white border border-on-surface font-body-sm text-on-surface"
                          />
                        </div>
                        <div className="flex flex-wrap gap-2.5 pt-1">
                          <button
                            type="button"
                            onClick={handleGoogleCalendar}
                            className="flex-1 min-h-[44px] px-4 py-2 rounded-full bg-white border border-on-surface text-on-surface font-label-sm inline-flex items-center justify-center gap-1.5 hover:bg-surface-container cursor-pointer"
                          >
                            <span className="material-symbols-outlined text-[16px] text-primary">event</span>
                            <span>Link Google Calendar</span>
                          </button>
                          <button
                            type="button"
                            onClick={handleExportIcs}
                            className="flex-1 min-h-[44px] px-4 py-2 rounded-full bg-white border border-on-surface text-on-surface font-label-sm inline-flex items-center justify-center gap-1.5 hover:bg-surface-container cursor-pointer"
                          >
                            <span className="material-symbols-outlined text-[16px] text-primary">download</span>
                            <span>Download .ics</span>
                          </button>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Primary Action */}
                  <button
                    className="w-full min-h-[52px] py-3.5 px-6 rounded-full bg-primary-container text-white font-label-md border-2 border-on-surface shadow-[3px_3px_0px_#141414] hover:shadow-[1px_1px_0px_#141414] hover:translate-x-[2px] hover:translate-y-[2px] flex items-center justify-center gap-2 transition-all cursor-pointer"
                    onClick={handleGenerateLink}
                    disabled={creating}
                    type="button"
                  >
                    <span>{creating ? "Generating Link..." : "Generate Shareable Call Link"}</span>
                    <span className="material-symbols-outlined text-[18px]">arrow_forward</span>
                  </button>
                </form>

                {/* Generated Link Output */}
                <div className="p-4 sm:p-5 rounded-2xl bg-[#FFF2EC] space-y-3 border border-primary-container/30">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-label-sm uppercase tracking-wider text-primary font-bold">
                      Shareable Call Link Ready
                    </span>
                    <span className="text-secondary font-medium">
                      {deliveryMode === "now" ? "Active Immediately" : deliveryMode === "schedule" ? "Scheduled" : "Activates On Visit"}
                    </span>
                  </div>
                  <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2.5 bg-white p-3 rounded-2xl border border-[#E6E6E2]">
                    <span className="font-label-sm sm:font-label-md text-on-surface px-1 truncate">
                      {outboundShareUrl}
                    </span>
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        className="flex-1 sm:flex-initial min-h-[42px] px-4 py-2 rounded-full bg-surface-container text-on-surface font-label-sm hover:bg-surface-container-high flex items-center justify-center gap-1.5 cursor-pointer"
                        onClick={copyOutbound}
                        type="button"
                      >
                        <span className="material-symbols-outlined text-[15px]">
                          {copiedOutbound ? "done" : "content_copy"}
                        </span>
                        <span>{copiedOutbound ? "Copied!" : "Copy"}</span>
                      </button>
                      <Link
                        className="flex-1 sm:flex-initial min-h-[42px] px-4 py-2 rounded-full bg-inverse-surface text-white font-label-sm hover:bg-black flex items-center justify-center gap-1.5"
                        href={`/call/${generatedSessionId}`}
                      >
                        <span className="material-symbols-outlined text-[15px]">call</span>
                        <span>Open Call</span>
                      </Link>
                    </div>
                  </div>
                </div>

                {/* Recent Outbound List */}
                {outboundItems.length > 0 && (
                  <div className="pt-2 space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="font-label-md text-on-surface font-semibold">Recent Outbound Links</span>
                      <Link className="font-label-sm text-primary hover:underline" href="/call-history">
                        View All History →
                      </Link>
                    </div>
                    <div className="space-y-2">
                      {outboundItems.slice(0, 3).map((item) => (
                        <div
                          key={item.session_id}
                          className="flex flex-wrap items-center justify-between gap-2 p-3.5 rounded-2xl bg-surface-container-low border border-[#F0EDEC]"
                        >
                          <div className="min-w-0">
                            <p className="font-label-md text-on-surface font-semibold truncate">
                              {item.recipient} • {item.delivery_mode === "now" ? "Instant" : item.delivery_mode === "on_visit" ? "On Visit" : "Scheduled"}
                            </p>
                            <p className="font-body-sm text-secondary truncate">{item.directive}</p>
                          </div>
                          <Link
                            href={`/call/${item.session_id}`}
                            className="min-h-[36px] px-3 py-1 rounded-full bg-white border border-on-surface text-xs font-semibold text-on-surface inline-flex items-center gap-1"
                          >
                            <span>Open</span>
                            <span className="material-symbols-outlined text-[14px]">open_in_new</span>
                          </Link>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </article>
            </section>
          </div>
        </div>
      </main>
      <Footer />
    </>
  );
}
