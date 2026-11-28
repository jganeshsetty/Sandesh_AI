"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { getApiBase } from "@/lib/api";

export default function IntakeSlugPage({
  params,
}: {
  params: { slug: string };
}) {
  const router = useRouter();
  const slug = params.slug || "ganesh";
  const [ownerName, setOwnerName] = useState(slug.charAt(0).toUpperCase() + slug.slice(1));
  const [context, setContext] = useState("Busy right now • Voice assistant active");
  const [languages, setLanguages] = useState<string[]>(["English", "Kannada", "Hindi"]);
  const [minting, setMinting] = useState(false);

  useEffect(() => {
    const loadProfile = async () => {
      try {
        const res = await fetch(`${getApiBase()}/api/owner/profile/${slug}`);
        if (res.ok) {
          const data = await res.json();
          if (data.name) setOwnerName(data.name);
          if (data.context) setContext(data.context);
          if (Array.isArray(data.languages) && data.languages.length > 0) {
            setLanguages(data.languages);
          }
        }
      } catch {
        // Fallback to defaults
      }
    };
    loadProfile();
  }, [slug]);

  const handleStartCall = async () => {
    setMinting(true);
    try {
      const res = await fetch(`${getApiBase()}/api/sessions/mint`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          handle: slug,
          context,
          languages,
        }),
      });
      if (res.ok) {
        const data = await res.json();
        router.push(`/call/${data.session_id}?owner=${encodeURIComponent(ownerName)}&type=inbound`);
        return;
      }
    } catch {
      // Fallback session ID
    }
    const fallbackId = `in-${slug}-${Math.random().toString(36).substring(2, 7)}`;
    router.push(`/call/${fallbackId}?owner=${encodeURIComponent(ownerName)}&type=inbound`);
  };

  return (
    <>
      <Header />
      <main className="w-full pt-24 pb-16 bg-surface min-h-screen flex items-center justify-center p-4 sm:p-6">
        <div className="w-full max-w-md bg-surface-container-lowest rounded-[32px] p-6 sm:p-8 border-2 border-[#141414] shadow-[6px_6px_0px_#141414] text-center space-y-6">
          <div className="w-16 h-16 rounded-full bg-[#FFF2EC] flex items-center justify-center text-primary-container mx-auto border border-primary-container/30">
            <span className="material-symbols-outlined text-[32px]">support_agent</span>
          </div>

          <div className="space-y-2">
            <span className="text-[12px] font-label-sm uppercase tracking-widest text-primary font-bold bg-[#FFF2EC] px-3 py-1 rounded-full">
              Private Voice Session
            </span>
            <h1 className="font-headline-lg text-[28px] sm:text-headline-lg font-serif font-bold text-on-surface">
              {ownerName}’s AI Assistant
            </h1>
            <p className="font-body-md text-secondary">
              {ownerName} can’t pick up right now. Speak with the assistant in your language — it will summarize &amp; alert {ownerName}.
            </p>
          </div>

          <div className="p-4 rounded-2xl bg-surface-container-low border border-[#E6E6E2] text-left text-sm space-y-2">
            <div className="flex justify-between gap-2 text-secondary">
              <span>Status:</span>
              <span className="font-semibold text-on-surface text-right">{context}</span>
            </div>
            <div className="flex justify-between gap-2 text-secondary">
              <span>Languages:</span>
              <span className="font-semibold text-on-surface text-right">{languages.join(", ")}</span>
            </div>
            <div className="flex justify-between gap-2 text-secondary">
              <span>Privacy:</span>
              <span className="font-semibold text-primary text-right">Isolated Single-Use Room</span>
            </div>
          </div>

          <div className="pt-1 space-y-3">
            <button
              type="button"
              onClick={handleStartCall}
              disabled={minting}
              className="w-full min-h-[52px] py-3.5 px-6 rounded-full bg-primary-container text-white font-label-md flex items-center justify-center gap-2 shadow-[3px_3px_0px_#141414] border-2 border-[#141414] hover:shadow-[1px_1px_0px_#141414] hover:translate-x-[2px] hover:translate-y-[2px] transition-all cursor-pointer"
            >
              <span className="material-symbols-outlined text-xl">call</span>
              <span>{minting ? "Connecting Voice Room..." : "Start Voice Call Now"}</span>
            </button>
            <Link
              href="/"
              className="block font-label-sm text-secondary hover:text-on-surface py-1"
            >
              Powered by Sandesh AI
            </Link>
          </div>
        </div>
      </main>
      <Footer />
    </>
  );
}
