"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Header from "@/components/Header";
import Footer from "@/components/Footer";

export default function IntakeSlugPage({
  params,
}: {
  params: { slug: string };
}) {
  const slug = params.slug || "ganesh";
  const [createdSessionId, setCreatedSessionId] = useState<string | null>(null);

  useEffect(() => {
    // Generate or fetch single-use session
    const uniqueId = `sess-${slug}-${Math.random().toString(36).substring(2, 7)}`;
    setCreatedSessionId(uniqueId);
  }, [slug]);

  return (
    <>
      <Header />
      <main className="w-full pt-28 pb-16 bg-surface min-h-screen flex items-center justify-center p-6">
        <div className="w-full max-w-md bg-surface-container-lowest rounded-[32px] p-8 border-2 border-[#141414] shadow-[6px_6px_0px_#141414] text-center space-y-6">
          <div className="w-16 h-16 rounded-full bg-[#FFF2EC] flex items-center justify-center text-primary-container mx-auto">
            <span className="material-symbols-outlined text-[32px]">support_agent</span>
          </div>

          <div className="space-y-2">
            <span className="text-[12px] font-label-sm uppercase tracking-widest text-primary font-bold bg-[#FFF2EC] px-3 py-1 rounded-full">
              Verified Intake Link
            </span>
            <h1 className="font-headline-lg text-headline-lg font-serif font-bold text-on-surface">
              Connecting to {slug.toUpperCase()}’s Assistant
            </h1>
            <p className="font-body-md text-body-md text-secondary">
              Ganesh is currently in class/lab. Your voice call will be triaged and transcribed in real time.
            </p>
          </div>

          <div className="p-4 rounded-xl bg-surface-container-low border border-[#E6E6E2] text-left text-sm space-y-1">
            <div className="flex justify-between text-secondary">
              <span>Status:</span>
              <span className="font-semibold text-on-surface">In Lab till 5:00 PM</span>
            </div>
            <div className="flex justify-between text-secondary">
              <span>Languages:</span>
              <span className="font-semibold text-on-surface">Kannada, Hindi, English</span>
            </div>
            <div className="flex justify-between text-secondary">
              <span>Private Session:</span>
              <span className="font-semibold text-primary font-mono">{createdSessionId || "Generating..."}</span>
            </div>
          </div>

          <div className="pt-2">
            {createdSessionId && (
              <Link
                href={`/call/${createdSessionId}`}
                className="w-full py-4 px-6 rounded-full bg-primary-container text-white font-label-md text-label-md flex items-center justify-center gap-2 shadow-[3px_3px_0px_#141414] border-2 border-[#141414] hover:shadow-[1px_1px_0px_#141414] hover:translate-x-[2px] hover:translate-y-[2px] transition-all"
              >
                <span className="material-symbols-outlined text-xl">call</span>
                <span>Start Voice Call Now</span>
              </Link>
            )}
          </div>
        </div>
      </main>
      <Footer />
    </>
  );
}
