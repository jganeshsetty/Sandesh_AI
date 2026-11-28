"use client";

import { useState } from "react";
import Header from "@/components/Header";
import Footer from "@/components/Footer";

export default function CallHistoryPage() {
  const [filter, setFilter] = useState<"all" | "missed" | "outbound" | "urgent">("all");
  const [expandedTranscripts, setExpandedTranscripts] = useState<Record<string, boolean>>({
    t1: false,
    t2: false,
    t3: false,
  });

  const toggleTranscript = (id: string) => {
    setExpandedTranscripts((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const handleExportIcs = () => {
    const icsContent = `BEGIN:VCALENDAR
VERSION:2.0
PRODID:-//Sandesh AI//Call Assistant//EN
BEGIN:VEVENT
UID:${Date.now()}@sandesh.ai
DTSTAMP:${new Date().toISOString().replace(/[-:]/g, "").split(".")[0]}Z
DTSTART:${new Date(Date.now() + 3600000).toISOString().replace(/[-:]/g, "").split(".")[0]}Z
DTEND:${new Date(Date.now() + 5400000).toISOString().replace(/[-:]/g, "").split(".")[0]}Z
SUMMARY:Callback: Amma (Family check-in)
DESCRIPTION:Sandesh AI scheduled callback right after lab session.
STATUS:CONFIRMED
END:VEVENT
END:VCALENDAR`;

    const blob = new Blob([icsContent], { type: "text/calendar;charset=utf-8" });
    const link = document.createElement("a");
    link.href = window.URL.createObjectURL(blob);
    link.setAttribute("download", "sandesh_callback.ics");
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <>
      <Header />
      <main className="w-full pt-20 bg-surface flex-1">
        <div className="max-w-[900px] w-full mx-auto px-6 py-10 md:py-12">
          {/* Header Section */}
          <div className="flex flex-col gap-2">
            <div className="flex items-center gap-2 mb-1">
              <span className="inline-block w-2.5 h-2.5 rounded-full bg-primary-container"></span>
              <span className="font-label-sm text-label-sm uppercase tracking-wider text-secondary">
                Voice Intelligence Archive
              </span>
            </div>
            <h1 className="font-headline-lg text-headline-lg text-on-surface font-serif font-bold">
              Call History
            </h1>
            <p className="font-body-lg text-body-lg text-secondary">
              Clear summaries and scheduled callbacks from every conversation.
            </p>
          </div>

          {/* Filter Pills */}
          <div className="flex flex-wrap items-center gap-3 mt-8">
            <button
              className={`font-label-md text-label-md px-5 py-2 rounded-full shadow-[2px_2px_0px_#1c1b1b] transition-all cursor-pointer ${
                filter === "all" ? "bg-on-surface text-white" : "bg-surface-container-lowest text-on-surface hover:bg-secondary-container/30"
              }`}
              onClick={() => setFilter("all")}
              type="button"
            >
              All Calls
            </button>
            <button
              className={`font-label-md text-label-md px-5 py-2 rounded-full shadow-[2px_2px_0px_#1c1b1b] transition-all cursor-pointer ${
                filter === "missed" ? "bg-on-surface text-white" : "bg-surface-container-lowest text-on-surface hover:bg-secondary-container/30"
              }`}
              onClick={() => setFilter("missed")}
              type="button"
            >
              Missed Calls
            </button>
            <button
              className={`font-label-md text-label-md px-5 py-2 rounded-full shadow-[2px_2px_0px_#1c1b1b] transition-all cursor-pointer ${
                filter === "outbound" ? "bg-on-surface text-white" : "bg-surface-container-lowest text-on-surface hover:bg-secondary-container/30"
              }`}
              onClick={() => setFilter("outbound")}
              type="button"
            >
              Scheduled Outbound
            </button>
            <button
              className={`font-label-md text-label-md px-5 py-2 rounded-full shadow-[2px_2px_0px_#1c1b1b] transition-all cursor-pointer ${
                filter === "urgent" ? "bg-on-surface text-white" : "bg-surface-container-lowest text-on-surface hover:bg-secondary-container/30"
              }`}
              onClick={() => setFilter("urgent")}
              type="button"
            >
              Urgent
            </button>
          </div>

          {/* Cards Stack */}
          <div className="flex flex-col gap-6 mt-10 mb-20">
            {/* Card 1: Urgent Inbound */}
            {(filter === "all" || filter === "missed" || filter === "urgent") && (
              <article className="bg-surface-container-lowest rounded-lg p-7 shadow-[3px_3px_0px_#1c1b1b] hover:shadow-[5px_5px_0px_#1c1b1b] transition-all flex flex-col gap-5 border border-[#E6E6E2]">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <span className="font-headline-sm text-headline-sm text-on-surface font-semibold">
                      Delivery Partner • Main Gate
                    </span>
                    <span className="font-label-sm text-label-sm px-3 py-1 rounded-full bg-surface-container text-on-surface-variant">
                      Inbound
                    </span>
                    <span className="font-label-sm text-label-sm px-3 py-1 rounded-full bg-primary-container text-white font-semibold flex items-center gap-1 shadow-sm">
                      <span className="material-symbols-outlined text-[14px]">priority_high</span> Urgent
                    </span>
                  </div>
                  <span className="font-body-sm text-body-sm text-secondary">Today, 3:15 PM</span>
                </div>
                <div className="bg-surface-container-low/60 rounded-DEFAULT p-5 flex flex-col gap-2.5 border border-[#F0EDEC]">
                  <div className="flex items-start gap-3">
                    <span className="w-1.5 h-1.5 rounded-full bg-primary-container mt-2 flex-shrink-0"></span>
                    <p className="font-body-md text-body-md text-on-surface leading-relaxed">
                      Waiting at the college main gate with an urgent parcel requiring signature.
                    </p>
                  </div>
                  <div className="flex items-start gap-3">
                    <span className="w-1.5 h-1.5 rounded-full bg-primary-container mt-2 flex-shrink-0"></span>
                    <p className="font-body-md text-body-md text-on-surface leading-relaxed">
                      Asked for pickup before 3:45 PM before departing for the transit hub.
                    </p>
                  </div>
                </div>
                <div className="flex items-center justify-between pt-2">
                  <button
                    className="group flex items-center gap-1.5 font-label-md text-label-md text-secondary hover:text-on-surface transition-colors cursor-pointer"
                    onClick={() => toggleTranscript("t1")}
                    type="button"
                  >
                    <span>{expandedTranscripts.t1 ? "Hide Transcript" : "View Full Transcript"}</span>
                    <span className="material-symbols-outlined text-[18px]">
                      {expandedTranscripts.t1 ? "expand_less" : "expand_more"}
                    </span>
                  </button>
                  <div className="flex items-center gap-2">
                    <span className="font-body-sm text-body-sm text-secondary flex items-center gap-1">
                      <span className="material-symbols-outlined text-[16px] text-primary">graphic_eq</span> 42s call audio
                    </span>
                  </div>
                </div>

                {/* Collapsible Transcript */}
                {expandedTranscripts.t1 && (
                  <div className="flex flex-col gap-3 pt-4 bg-surface rounded-DEFAULT p-4 text-on-surface-variant font-body-sm text-body-sm leading-relaxed border border-[#E6E6E2]">
                    <div className="flex gap-2">
                      <strong className="text-on-surface min-w-[70px]">Agent:</strong>
                      <span>Namaste, you have reached Sandesh assistant for Ganesh. How can I assist you right now?</span>
                    </div>
                    <div className="flex gap-2">
                      <strong className="text-on-surface min-w-[70px]">Partner:</strong>
                      <span>Bhaiya courier package hai Blue Dart se. Main gate pe khada hoon security cabin ke paas. Jaldi aao 3:45 se pehle, nahi to return ho jayega.</span>
                    </div>
                    <div className="flex gap-2">
                      <strong className="text-on-surface min-w-[70px]">Agent:</strong>
                      <span>Noted. Ganesh has been notified with high priority. I will have him or gate security sign for it. Thank you.</span>
                    </div>
                  </div>
                )}
              </article>
            )}

            {/* Card 2: Callback Scheduled */}
            {(filter === "all" || filter === "missed") && (
              <article className="bg-surface-container-lowest rounded-lg p-7 shadow-[3px_3px_0px_#1c1b1b] hover:shadow-[5px_5px_0px_#1c1b1b] transition-all flex flex-col gap-5 border border-[#E6E6E2]">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <span className="font-headline-sm text-headline-sm text-on-surface font-semibold">Amma</span>
                    <span className="font-label-sm text-label-sm px-3 py-1 rounded-full bg-surface-container text-on-surface-variant">
                      Inbound
                    </span>
                    <span className="font-label-sm text-label-sm px-3 py-1 rounded-full bg-secondary-container text-on-secondary-fixed flex items-center gap-1">
                      <span className="material-symbols-outlined text-[15px]">schedule</span> Callback • 5:15 PM
                    </span>
                  </div>
                  <span className="font-body-sm text-body-sm text-secondary">Today, 2:40 PM</span>
                </div>
                <div className="bg-surface-container-low/60 rounded-DEFAULT p-5 flex flex-col gap-2.5 border border-[#F0EDEC]">
                  <div className="flex items-start gap-3">
                    <span className="w-1.5 h-1.5 rounded-full bg-primary mt-2 flex-shrink-0"></span>
                    <p className="font-body-md text-body-md text-on-surface leading-relaxed">
                      Checked if you reached the college robotics lab safely and had lunch.
                    </p>
                  </div>
                  <div className="flex items-start gap-3">
                    <span className="w-1.5 h-1.5 rounded-full bg-primary mt-2 flex-shrink-0"></span>
                    <p className="font-body-md text-body-md text-on-surface leading-relaxed">
                      Agreed to a callback right after your scheduled lab ends at 5:15 PM.
                    </p>
                  </div>
                </div>
                <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
                  <button
                    className="group flex items-center gap-1.5 font-label-md text-label-md text-secondary hover:text-on-surface transition-colors cursor-pointer"
                    onClick={() => toggleTranscript("t2")}
                    type="button"
                  >
                    <span>{expandedTranscripts.t2 ? "Hide Transcript" : "View Full Transcript"}</span>
                    <span className="material-symbols-outlined text-[18px]">
                      {expandedTranscripts.t2 ? "expand_less" : "expand_more"}
                    </span>
                  </button>
                  <button
                    className="inline-flex items-center gap-2 font-label-md text-label-md px-4 py-2 rounded-full bg-surface-container-lowest text-on-surface shadow-[2px_2px_0px_#1c1b1b] hover:translate-x-[1px] hover:translate-y-[1px] hover:shadow-[1px_1px_0px_#1c1b1b] active:translate-x-[2px] active:translate-y-[2px] active:shadow-none transition-all cursor-pointer"
                    onClick={handleExportIcs}
                    type="button"
                  >
                    <span className="material-symbols-outlined text-[18px] text-primary">calendar_add_on</span>
                    <span>Add to Calendar (.ics)</span>
                  </button>
                </div>

                {/* Collapsible Transcript */}
                {expandedTranscripts.t2 && (
                  <div className="flex flex-col gap-3 pt-4 bg-surface rounded-DEFAULT p-4 text-on-surface-variant font-body-sm text-body-sm leading-relaxed border border-[#E6E6E2]">
                    <div className="flex gap-2">
                      <strong className="text-on-surface min-w-[70px]">Amma:</strong>
                      <span>Beta Ganesh, lab pahunch gaye kya? Khana khaya theek se?</span>
                    </div>
                    <div className="flex gap-2">
                      <strong className="text-on-surface min-w-[70px]">Agent:</strong>
                      <span>Namaste Amma ji, Ganesh abhi lab session mein hain. Unka session 5:15 PM ko khatam hoga. Kya main unhe callback set kar doon?</span>
                    </div>
                    <div className="flex gap-2">
                      <strong className="text-on-surface min-w-[70px]">Amma:</strong>
                      <span>Haan beta, bol do 5:15 baje aaram se call back kar le.</span>
                    </div>
                  </div>
                )}
              </article>
            )}

            {/* Card 3: Outbound Scheduled */}
            {(filter === "all" || filter === "outbound") && (
              <article className="bg-surface-container-lowest rounded-lg p-7 shadow-[3px_3px_0px_#1c1b1b] hover:shadow-[5px_5px_0px_#1c1b1b] transition-all flex flex-col gap-5 border border-[#E6E6E2]">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <span className="font-headline-sm text-headline-sm text-on-surface font-semibold">Ravi</span>
                    <span className="font-label-sm text-label-sm px-3 py-1 rounded-full bg-primary-fixed text-on-primary-fixed font-medium">
                      Outbound Scheduled
                    </span>
                    <span className="font-label-sm text-label-sm px-3 py-1 rounded-full bg-surface-container-high text-on-surface-variant flex items-center gap-1">
                      <span className="material-symbols-outlined text-[15px] text-primary">check_circle</span> Completed
                    </span>
                  </div>
                  <span className="font-body-sm text-body-sm text-secondary">Yesterday, 6:30 PM</span>
                </div>
                <div className="bg-surface-container-low/60 rounded-DEFAULT p-5 flex flex-col gap-2.5 border border-[#F0EDEC]">
                  <div className="flex items-start gap-3">
                    <span className="w-1.5 h-1.5 rounded-full bg-primary mt-2 flex-shrink-0"></span>
                    <p className="font-body-md text-body-md text-on-surface leading-relaxed">
                      Delivered your reminder about pushing the frontend code to the main repository.
                    </p>
                  </div>
                  <div className="flex items-start gap-3">
                    <span className="w-1.5 h-1.5 rounded-full bg-primary mt-2 flex-shrink-0"></span>
                    <p className="font-body-md text-body-md text-on-surface leading-relaxed">
                      Ravi confirmed he will upload the final production build by 8:00 PM.
                    </p>
                  </div>
                </div>
                <div className="flex items-center justify-between pt-2">
                  <button
                    className="group flex items-center gap-1.5 font-label-md text-label-md text-secondary hover:text-on-surface transition-colors cursor-pointer"
                    onClick={() => toggleTranscript("t3")}
                    type="button"
                  >
                    <span>{expandedTranscripts.t3 ? "Hide Transcript" : "View Full Transcript"}</span>
                    <span className="material-symbols-outlined text-[18px]">
                      {expandedTranscripts.t3 ? "expand_less" : "expand_more"}
                    </span>
                  </button>
                  <span className="font-body-sm text-body-sm text-secondary flex items-center gap-1">
                    <span className="material-symbols-outlined text-[16px]">call_made</span> Delivered without drop
                  </span>
                </div>

                {/* Collapsible Transcript */}
                {expandedTranscripts.t3 && (
                  <div className="flex flex-col gap-3 pt-4 bg-surface rounded-DEFAULT p-4 text-on-surface-variant font-body-sm text-body-sm leading-relaxed border border-[#E6E6E2]">
                    <div className="flex gap-2">
                      <strong className="text-on-surface min-w-[70px]">Agent:</strong>
                      <span>Hello Ravi, this is Ganesh’s Sandesh assistant. Ganesh wanted to remind you about sharing the project build before 8:00 PM.</span>
                    </div>
                    <div className="flex gap-2">
                      <strong className="text-on-surface min-w-[70px]">Ravi:</strong>
                      <span>Hey! Yes, I am wrapping up the tests now. Will push by 8:00 PM sharp. Thanks for the ping.</span>
                    </div>
                    <div className="flex gap-2">
                      <strong className="text-on-surface min-w-[70px]">Agent:</strong>
                      <span>Great, I have noted that down for Ganesh. Have a good evening!</span>
                    </div>
                  </div>
                )}
              </article>
            )}
          </div>
        </div>
      </main>
      <Footer />
    </>
  );
}
