"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";

export default function Footer() {
  const pathname = usePathname();
  const isLanding = pathname === "/";
  const [flow, setFlow] = useState<"option1" | "option2">("option1");

  useEffect(() => {
    if (typeof window === "undefined") return;
    if (pathname.startsWith("/setup") || pathname.startsWith("/c/")) {
      setFlow("option1");
    } else if (pathname.startsWith("/dashboard")) {
      setFlow("option2");
    } else {
      const params = new URLSearchParams(window.location.search);
      const urlFlow = params.get("flow") || sessionStorage.getItem("sandesh_flow");
      setFlow(urlFlow === "option2" ? "option2" : "option1");
    }
  }, [pathname]);

  const handleSmoothScroll = (e: React.MouseEvent<HTMLAnchorElement>, href: string) => {
    if (!href.startsWith("#")) return;
    e.preventDefault();
    const id = href.slice(1);
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "start" });
      window.history.replaceState(null, "", href);
    }
  };

  return (
    <footer className="w-full bg-inverse-surface text-inverse-on-surface border-t-2 border-on-surface py-12 px-4 sm:px-6 md:px-12 mt-16">
      <div className="max-w-[1240px] mx-auto grid grid-cols-1 md:grid-cols-12 gap-8 pb-10 border-b border-white/15">
        {/* Brand Column */}
        <div className="md:col-span-5 space-y-4">
          <div className="flex items-center gap-3">
            <img
              src="/logo.jpg"
              alt="Sandesh AI Logo"
              className="w-11 h-11 rounded-full object-cover border-2 border-white shadow-sm shrink-0"
            />
            <div>
              <p className="font-headline-md text-[22px] font-serif font-bold text-white">Sandesh AI</p>
              <p className="font-body-sm text-outline-variant">
                Voice-First AI Call Assistant for India
              </p>
            </div>
          </div>
          <p className="font-body-sm text-surface-container leading-relaxed max-w-md">
            Helping students, professionals, and teams handle missed calls and scheduled voice conversations effortlessly — with zero phone numbers, IndicBERTv2 ONNX intelligence, and instant tagged summaries.
          </p>
        </div>

        {/* Navigation Column */}
        <div className="md:col-span-4 space-y-3">
          <p className="font-label-sm uppercase tracking-widest text-primary-fixed font-bold">
            {isLanding ? "Explore Project" : flow === "option2" ? "Call & Schedule" : "Voice Setup"}
          </p>
          <div className="grid grid-cols-2 gap-2.5 font-label-md text-sm text-surface-container">
            {isLanding ? (
              <>
                <a href="#project-info" onClick={(e) => handleSmoothScroll(e, "#project-info")} className="hover:text-primary-fixed transition-colors py-1">Project Info</a>
                <a href="#features" onClick={(e) => handleSmoothScroll(e, "#features")} className="hover:text-primary-fixed transition-colors py-1">Key Features</a>
                <a href="#how-it-works" onClick={(e) => handleSmoothScroll(e, "#how-it-works")} className="hover:text-primary-fixed transition-colors py-1">How It Works</a>
                <a href="#how-to-setup" onClick={(e) => handleSmoothScroll(e, "#how-to-setup")} className="hover:text-primary-fixed transition-colors py-1">How to Setup</a>
                <a href="#how-to-use" onClick={(e) => handleSmoothScroll(e, "#how-to-use")} className="hover:text-primary-fixed transition-colors py-1">How to Use</a>
                <a href="#faq" onClick={(e) => handleSmoothScroll(e, "#faq")} className="hover:text-primary-fixed transition-colors py-1">Privacy &amp; FAQ</a>
              </>
            ) : flow === "option2" ? (
              <>
                <Link href="/dashboard" className="hover:text-primary-fixed transition-colors py-1">Make / Schedule Call</Link>
                <Link href="/call-history?flow=option2" className="hover:text-primary-fixed transition-colors py-1">Call History</Link>
                <Link href="/notifications?flow=option2" className="hover:text-primary-fixed transition-colors py-1">Notifications</Link>
                <Link href="/" className="hover:text-primary-fixed transition-colors py-1">Landing Page</Link>
              </>
            ) : (
              <>
                <Link href="/setup" className="hover:text-primary-fixed transition-colors py-1">Setup</Link>
                <Link href="/call-history?flow=option1" className="hover:text-primary-fixed transition-colors py-1">Call History</Link>
                <Link href="/notifications?flow=option1" className="hover:text-primary-fixed transition-colors py-1">Notifications</Link>
                <Link href="/" className="hover:text-primary-fixed transition-colors py-1">Landing Page</Link>
              </>
            )}
          </div>
        </div>

        {/* Languages & Stack Column */}
        <div className="md:col-span-3 space-y-3">
          <p className="font-label-sm uppercase tracking-widest text-primary-fixed font-bold">
            Supported Languages
          </p>
          <div className="flex flex-wrap gap-2">
            {["English", "ಕನ್ನಡ", "हिंदी", "தமிழ்", "తెలుగు", "मराठी"].map((l) => (
              <span key={l} className="px-2.5 py-1 rounded-full bg-white/10 text-xs text-white border border-white/10">
                {l}
              </span>
            ))}
          </div>
        </div>
      </div>

      <div className="max-w-[1240px] mx-auto pt-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-outline-variant">
        <p>© {new Date().getFullYear()} Sandesh AI. All rights reserved.</p>
        <p>Powered by IndicBERTv2 ONNX • Zero Phone Numbers Required</p>
      </div>
    </footer>
  );
}
