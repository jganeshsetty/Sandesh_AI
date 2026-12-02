"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { useAuth } from "@/context/AuthContext";

interface TranscriptTurn {
  sender: string;
  text: string;
}

interface CallHistoryItem {
  id: number;
  session_id: string;
  caller_name: string;
  call_type: "inbound" | "outbound";
  tag: string;
  caller_language: string;
  transcript: TranscriptTurn[];
  summary: string;
  timestamp: string;
  duration: number;
}

const TAG_COLORS: Record<string, string> = {
  Emergency: "bg-error text-white",
  Urgent: "bg-primary-container text-white",
  Family: "bg-secondary-container text-on-surface",
  Callback: "bg-primary-fixed text-on-primary-fixed",
  Spam: "bg-surface-container-highest text-secondary",
  General: "bg-surface-container text-on-surface-variant",
};

export default function CallHistoryPage() {
  const router = useRouter();
  const { user, loading: authLoading, authFetch } = useAuth();
  const [items, setItems] = useState<CallHistoryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [typeFilter, setTypeFilter] = useState<"all" | "inbound" | "outbound">("all");
  const [tagFilter, setTagFilter] = useState<string>("All");
  const [expanded, setExpanded] = useState<Record<number, boolean>>({});

  useEffect(() => {
    if (!authLoading && !user) {
      router.replace("/auth?redirect=/call-history");
    }
  }, [authLoading, user, router]);

  useEffect(() => {
    if (!user) return;
    const fetchHistory = async () => {
      setLoading(true);
      try {
        const res = await authFetch("/api/history");
        if (res.ok) {
          const data = await res.json();
          setItems(data.items || []);
        }
      } catch {
        // Silent fallback
      } finally {
        setLoading(false);
      }
    };
    fetchHistory();
  }, [user, authFetch]);

  const toggleTranscript = (id: number) => {
    setExpanded((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const handleExportIcs = (item: CallHistoryItem) => {
    const icsContent = `BEGIN:VCALENDAR
VERSION:2.0
PRODID:-//Sandesh AI//Call Assistant//EN
BEGIN:VEVENT
UID:${item.session_id}-${item.id}@sandesh.ai
DTSTAMP:${new Date().toISOString().replace(/[-:]/g, "").split(".")[0]}Z
DTSTART:${new Date(Date.now() + 3600000).toISOString().replace(/[-:]/g, "").split(".")[0]}Z
DTEND:${new Date(Date.now() + 5400000).toISOString().replace(/[-:]/g, "").split(".")[0]}Z
SUMMARY:Callback: ${item.caller_name} (${item.tag})
DESCRIPTION:${item.summary}
STATUS:CONFIRMED
END:VEVENT
END:VCALENDAR`;

    const blob = new Blob([icsContent], { type: "text/calendar;charset=utf-8" });
    const link = document.createElement("a");
    link.href = window.URL.createObjectURL(blob);
    link.setAttribute("download", `sandesh-${item.session_id}.ics`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const filteredItems = items.filter((item) => {
    const matchesType = typeFilter === "all" || item.call_type === typeFilter;
    const matchesTag = tagFilter === "All" || item.tag === tagFilter;
    return matchesType && matchesTag;
  });

  const tags = ["All", "Emergency", "Urgent", "Family", "Callback", "Spam", "General"];

  return (
    <>
      <Header />
      <main className="w-full pt-20 bg-surface flex-1">
        <div className="max-w-[920px] w-full mx-auto px-4 sm:px-6 py-8 sm:py-12">
          {/* Header Section */}
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div className="flex flex-col gap-1.5">
              <div className="flex items-center gap-2">
                <span className="inline-block w-2.5 h-2.5 rounded-full bg-primary-container"></span>
                <span className="font-label-sm uppercase tracking-wider text-secondary">
                  Unified Call Archive (Inbound + Outbound)
                </span>
              </div>
              <h1 className="font-headline-lg text-[30px] sm:text-headline-lg text-on-surface font-serif font-bold">
                Call History
              </h1>
              <p className="font-body-md sm:font-body-lg text-secondary">
                Summaries, AI tags, and full transcripts from every missed-call shield &amp; scheduled call.
              </p>
            </div>
            <Link
              href="/notifications"
              className="min-h-[44px] px-4 py-2 rounded-full bg-[#FFF2EC] border border-primary-container/30 text-primary font-label-sm inline-flex items-center gap-1.5 self-start sm:self-auto"
            >
              <span className="material-symbols-outlined text-[18px]">notifications_active</span>
              <span>View Notifications</span>
            </Link>
          </div>

          {/* Source Filter Pills */}
          <div className="flex flex-wrap items-center gap-2.5 mt-7">
            {[
              { id: "all", label: "All Calls" },
              { id: "inbound", label: "Inbound (Rejection Link)" },
              { id: "outbound", label: "Outbound (Call / Scheduled)" },
            ].map((f) => (
              <button
                key={f.id}
                className={`min-h-[42px] font-label-sm sm:font-label-md px-5 py-2 rounded-full border border-on-surface shadow-[2px_2px_0px_#1c1b1b] transition-all cursor-pointer ${
                  typeFilter === f.id ? "bg-on-surface text-white" : "bg-surface-container-lowest text-on-surface hover:bg-surface-container-low"
                }`}
                onClick={() => setTypeFilter(f.id as "all" | "inbound" | "outbound")}
                type="button"
              >
                {f.label}
              </button>
            ))}
          </div>

          {/* Tag Filter Pills */}
          <div className="flex flex-wrap items-center gap-2 mt-4">
            <span className="font-label-sm text-secondary mr-1">Tags:</span>
            {tags.map((tag) => (
              <button
                key={tag}
                type="button"
                onClick={() => setTagFilter(tag)}
                className={`min-h-[36px] px-3.5 py-1 rounded-full text-xs font-semibold border transition-colors cursor-pointer ${
                  tagFilter === tag
                    ? "bg-primary-container text-white border-on-surface"
                    : "bg-surface-container-low text-secondary border-[#E6E6E2] hover:text-on-surface"
                }`}
              >
                {tag}
              </button>
            ))}
          </div>

          {/* Cards Stack */}
          <div className="flex flex-col gap-5 mt-8 mb-16">
            {loading ? (
              <div className="p-8 text-center text-secondary">Loading call history...</div>
            ) : filteredItems.length === 0 ? (
              <div className="p-10 rounded-2xl bg-surface-container-lowest border border-[#E6E6E2] text-center space-y-2">
                <p className="font-label-md text-on-surface">No calls match this filter.</p>
                <p className="font-body-sm text-secondary">Try selecting All Calls or make a test voice call.</p>
              </div>
            ) : (
              filteredItems.map((item) => {
                const isExpanded = !!expanded[item.id];
                return (
                  <article
                    key={item.id}
                    className="bg-surface-container-lowest rounded-2xl p-5 sm:p-7 border-2 border-on-surface shadow-[3px_3px_0px_#1c1b1b] transition-all flex flex-col gap-4"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-headline-sm text-on-surface font-bold">
                          {item.caller_name}
                        </span>
                        <span className="font-label-sm px-3 py-1 rounded-full bg-surface-container text-on-surface-variant capitalize">
                          {item.call_type}
                        </span>
                        <span className={`font-label-sm px-3 py-1 rounded-full font-semibold ${TAG_COLORS[item.tag] || TAG_COLORS.General}`}>
                          {item.tag}
                        </span>
                      </div>
                      <span className="font-body-sm text-secondary">
                        {new Date(item.timestamp).toLocaleString([], { dateStyle: "short", timeStyle: "short" })}
                      </span>
                    </div>

                    <div className="bg-surface-container-low/70 rounded-DEFAULT p-4 border border-[#F0EDEC]">
                      <p className="font-body-md text-on-surface leading-relaxed">{item.summary}</p>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                      <button
                        className="min-h-[40px] inline-flex items-center gap-1.5 font-label-sm sm:font-label-md text-secondary hover:text-on-surface transition-colors cursor-pointer"
                        onClick={() => toggleTranscript(item.id)}
                        type="button"
                      >
                        <span>{isExpanded ? "Hide Transcript" : "View Full Transcript"}</span>
                        <span className="material-symbols-outlined text-[18px]">
                          {isExpanded ? "expand_less" : "expand_more"}
                        </span>
                      </button>

                      <div className="flex flex-wrap items-center gap-3">
                        <span className="font-body-sm text-secondary flex items-center gap-1">
                          <span className="material-symbols-outlined text-[16px] text-primary">graphic_eq</span>
                          {item.duration}s • {item.caller_language.toUpperCase()}
                        </span>
                        <button
                          className="min-h-[40px] inline-flex items-center gap-1.5 font-label-sm px-4 py-1.5 rounded-full bg-surface-container-lowest text-on-surface border border-on-surface shadow-[2px_2px_0px_#1c1b1b] cursor-pointer"
                          onClick={() => handleExportIcs(item)}
                          type="button"
                        >
                          <span className="material-symbols-outlined text-[16px] text-primary">calendar_add_on</span>
                          <span>Add to Calendar (.ics)</span>
                        </button>
                      </div>
                    </div>

                    {isExpanded && (
                      <div className="flex flex-col gap-2.5 pt-3 bg-surface rounded-DEFAULT p-4 text-on-surface-variant font-body-sm leading-relaxed border border-[#E6E6E2]">
                        {item.transcript.map((turn, idx) => (
                          <div key={idx} className="flex gap-2">
                            <strong className="text-on-surface min-w-[68px] shrink-0">{turn.sender}:</strong>
                            <span>{turn.text}</span>
                          </div>
                        ))}
                      </div>
                    )}
                  </article>
                );
              })
            )}
          </div>
        </div>
      </main>
      <Footer />
    </>
  );
}
