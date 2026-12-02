"use client";

import Link from "next/link";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { useAuth } from "@/context/AuthContext";

export default function LandingPage() {
  const { user } = useAuth();
  const option1Href = user ? "/setup" : "/auth?redirect=/setup&mode=1";
  const option2Href = user ? "/dashboard" : "/auth?redirect=/dashboard&mode=2";

  return (
    <>
      <Header />
      <main className="w-full pt-16 sm:pt-20 bg-surface flex-1 overflow-x-hidden">
        <div className="flex flex-col w-full">
          {/* SECTION 1: PROJECT INFO & ENTRY OPTIONS */}
          <section id="project-info" className="w-full px-4 sm:px-6 md:px-12 pt-10 md:pt-16 pb-16 md:pb-24 scroll-mt-20">
            <div className="max-w-[1100px] mx-auto flex flex-col items-center text-center">
              {/* Brand Logo Emblem with hover jump */}
              <div className="mb-6">
                <img
                  src="/logo.jpg"
                  alt="Sandesh AI Logo"
                  className="w-20 h-20 sm:w-24 sm:h-24 rounded-full object-cover border-2 border-on-surface shadow-[4px_4px_0px_#141414] mx-auto hover:-translate-y-2 hover:scale-105 hover:shadow-[6px_8px_0px_#141414] transition-all duration-300 cursor-pointer"
                />
              </div>

              <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-[#FFF2EC] border border-[#E6E6E2] shadow-sm mb-6 hover:-translate-y-0.5 transition-transform duration-200">
                <span className="w-2 h-2 rounded-full bg-primary-container animate-pulse"></span>
                <span className="font-label-sm sm:font-label-md text-on-surface tracking-tight font-medium">
                  Voice-First AI Assistant for India • Zero Phone Numbers
                </span>
              </div>

              <h1 className="font-display-hero text-3xl sm:text-5xl lg:text-[66px] lg:leading-[74px] tracking-tight max-w-4xl mx-auto mb-6 text-balance">
                <span className="text-secondary font-normal">When you can’t pick up,</span>
                <br className="hidden sm:inline" />
                <span className="text-on-surface font-normal"> let your voice assistant speak.</span>
              </h1>

              <p className="font-body-md sm:font-body-lg text-secondary max-w-2xl mx-auto mb-10 text-balance leading-relaxed">
                Sandesh AI is a multilingual, voice-first call assistant powered by IndicBERTv2 ONNX and Sarvam AI. It handles missed calls and scheduled voice conversations in English, Kannada, Hindi, Tamil, Telugu, and Marathi — without requiring any phone number or app download for your callers.
              </p>

              {/* TWO ENTRY OPTIONS TO ENTER THE WEBSITE */}
              <div id="enter-options" className="grid grid-cols-1 md:grid-cols-2 gap-6 w-full max-w-4xl mx-auto text-left scroll-mt-24">
                {/* Option 1 */}
                <Link
                  href={option1Href}
                  className="group rounded-[28px] bg-surface-container-lowest p-6 sm:p-8 border-2 border-on-surface shadow-[4px_4px_0px_#141414] hover:-translate-y-2 hover:shadow-[8px_10px_0px_#141414] active:translate-y-0 active:shadow-[2px_2px_0px_#141414] transition-all duration-200 flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-center justify-between mb-3">
                      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#FFF2EC] text-primary font-label-sm font-bold">
                        Option 1 • Enter Setup Journey
                      </span>
                      <span className="material-symbols-outlined text-on-surface group-hover:translate-x-1.5 transition-transform duration-200">
                        arrow_forward
                      </span>
                    </div>
                    <h2 className="font-headline-md text-[24px] font-serif font-bold text-on-surface mb-2">
                      Setup Calling Message
                    </h2>
                    <p className="font-body-md text-secondary leading-relaxed mb-5">
                      Enter the 5-step voice-first setup (or manual entry, no phone number) to generate your permanent link and call-rejection SMS.
                    </p>
                  </div>
                  <div className="w-full min-h-[48px] px-5 py-3 rounded-full bg-primary-container text-white font-label-md font-semibold flex items-center justify-center gap-2 border-2 border-on-surface group-hover:-translate-y-0.5 group-hover:shadow-[3px_3px_0px_#141414] transition-all duration-200">
                    <span className="material-symbols-outlined text-[20px]">record_voice_over</span>
                    <span>Enter Setup Calling Message</span>
                  </div>
                </Link>

                {/* Option 2 */}
                <Link
                  href={option2Href}
                  className="group rounded-[28px] bg-inverse-surface text-white p-6 sm:p-8 border-2 border-on-surface shadow-[4px_4px_0px_#ff5a1f] hover:-translate-y-2 hover:shadow-[8px_10px_0px_#ff5a1f] active:translate-y-0 active:shadow-[2px_2px_0px_#ff5a1f] transition-all duration-200 flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-center justify-between mb-3">
                      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 text-primary-fixed font-label-sm font-bold">
                        Option 2 • Enter Call &amp; Schedule
                      </span>
                      <span className="material-symbols-outlined text-white group-hover:translate-x-1.5 transition-transform duration-200">
                        arrow_forward
                      </span>
                    </div>
                    <h2 className="font-headline-md text-[24px] font-serif font-bold text-white mb-2">
                      Call or Schedule a Call
                    </h2>
                    <p className="font-body-md text-surface-container leading-relaxed mb-5">
                      Enter the outbound dispatch workspace to create a shareable call link — call now, schedule with Calendar, or trigger on visit.
                    </p>
                  </div>
                  <div className="w-full min-h-[48px] px-5 py-3 rounded-full bg-white text-on-surface font-label-md font-semibold flex items-center justify-center gap-2 group-hover:-translate-y-0.5 group-hover:shadow-[3px_3px_0px_#ff5a1f] transition-all duration-200">
                    <span className="material-symbols-outlined text-[20px] text-primary">call_made</span>
                    <span>Enter Call or Schedule</span>
                  </div>
                </Link>
              </div>
            </div>
          </section>

          {/* SECTION 2: KEY FEATURES */}
          <section id="features" className="w-full px-4 sm:px-6 md:px-12 py-16 bg-surface-container-low border-y border-[#E6E6E2] scroll-mt-20">
            <div className="max-w-[1100px] mx-auto">
              <div className="text-center max-w-2xl mx-auto mb-12">
                <span className="font-label-sm uppercase tracking-widest text-primary font-bold">
                  Why Sandesh AI
                </span>
                <h2 className="font-headline-lg text-[30px] leading-[38px] sm:text-[42px] sm:leading-[50px] text-on-surface mt-2 mb-3 font-serif">
                  Built for real Indian conversations &amp; zero friction
                </h2>
                <p className="font-body-md text-secondary">
                  Traditional voicemail is broken in India—nobody leaves voicemails, and most missed calls are urgent deliveries, family check-ins, or callbacks.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                {[
                  {
                    icon: "no_sim",
                    title: "Zero Phone Numbers",
                    desc: "No SIM forwarding, no IVR codes, and no personal phone number exposed during setup or caller sessions.",
                  },
                  {
                    icon: "translate",
                    title: "6 Indian Languages",
                    desc: "Understands and responds naturally in English, Kannada, Hindi, Tamil, Telugu, and Marathi.",
                  },
                  {
                    icon: "bolt",
                    title: "Sub-20ms IndicBERT ONNX",
                    desc: "Fine-tuned multilingual IndicBERTv2 model classifies intent and extracts time, location, and parcel slots in milliseconds.",
                  },
                  {
                    icon: "sell",
                    title: "Smart AI Tagging",
                    desc: "Automatically tags every call as Emergency, Urgent, Family, Callback, or Spam so you prioritize instantly.",
                  },
                  {
                    icon: "notifications_active",
                    title: "Post-Class Notifications",
                    desc: "Grant browser permission once and receive a clean digest of missed calls as soon as your class or meeting ends.",
                  },
                  {
                    icon: "devices",
                    title: "Laptop & Android Ready",
                    desc: "Fully responsive mobile-first design with phone-native call controls (Mute, Speaker, Notes, End Call).",
                  },
                ].map((feat) => (
                  <div
                    key={feat.title}
                    className="group rounded-2xl bg-surface-container-lowest p-6 border-2 border-on-surface shadow-[3px_3px_0px_#141414] hover:-translate-y-1.5 hover:shadow-[6px_6px_0px_#141414] transition-all duration-200 space-y-3"
                  >
                    <div className="w-11 h-11 rounded-full bg-[#FFF2EC] flex items-center justify-center text-primary-container group-hover:scale-110 transition-transform duration-200">
                      <span className="material-symbols-outlined text-[22px]">{feat.icon}</span>
                    </div>
                    <h3 className="font-headline-sm font-bold text-on-surface">{feat.title}</h3>
                    <p className="font-body-sm text-secondary leading-relaxed">{feat.desc}</p>
                  </div>
                ))}
              </div>
            </div>
          </section>

          {/* SECTION 3: HOW IT WORKS */}
          <section id="how-it-works" className="w-full px-4 sm:px-6 md:px-12 py-16 scroll-mt-20">
            <div className="max-w-[1100px] mx-auto">
              <div className="text-center max-w-2xl mx-auto mb-12">
                <span className="font-label-sm uppercase tracking-widest text-primary font-bold">
                  How It Works
                </span>
                <h2 className="font-headline-lg text-[30px] leading-[38px] sm:text-[42px] sm:leading-[50px] text-on-surface mt-2 mb-3 font-serif">
                  Two intelligent voice channels, one unified archive
                </h2>
                <p className="font-body-md text-secondary">
                  Whether someone calls you while you’re busy, or you need to reach someone at a scheduled time, both flows feed into Call History and Notifications.
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 sm:gap-8">
                <div className="group rounded-[28px] bg-surface-container-lowest p-6 sm:p-8 border-2 border-on-surface shadow-[3px_3px_0px_#141414] hover:-translate-y-1.5 hover:shadow-[6px_6px_0px_#141414] transition-all duration-200 space-y-3">
                  <div className="w-12 h-12 rounded-full bg-[#FFF2EC] flex items-center justify-center text-primary-container group-hover:scale-110 transition-transform duration-200">
                    <span className="material-symbols-outlined text-[26px]">shield</span>
                  </div>
                  <h3 className="font-headline-md text-[24px] font-serif font-bold text-on-surface">
                    Inbound Call-Rejection Shield
                  </h3>
                  <p className="font-body-md text-secondary leading-relaxed">
                    When you reject a call during class or a meeting, your caller receives your permanent Sandesh AI link via auto-reply SMS. Every caller gets an isolated, private voice room where they speak with your assistant—and you receive the tagged summary afterward.
                  </p>
                </div>

                <div className="group rounded-[28px] bg-surface-container-lowest p-6 sm:p-8 border-2 border-on-surface shadow-[3px_3px_0px_#141414] hover:-translate-y-1.5 hover:shadow-[6px_6px_0px_#141414] transition-all duration-200 space-y-3">
                  <div className="w-12 h-12 rounded-full bg-[#FFF2EC] flex items-center justify-center text-primary-container group-hover:scale-110 transition-transform duration-200">
                    <span className="material-symbols-outlined text-[26px]">event_available</span>
                  </div>
                  <h3 className="font-headline-md text-[24px] font-serif font-bold text-on-surface">
                    Outbound Call &amp; Schedule Links
                  </h3>
                  <p className="font-body-md text-secondary leading-relaxed">
                    Create a dedicated voice link for someone you want to reach. Send it for an immediate call, schedule it for a chosen date &amp; time linked to Google/ICS Calendar, or set it to activate automatically when the recipient visits the link.
                  </p>
                </div>
              </div>
            </div>
          </section>

          {/* SECTION 4: HOW TO SETUP */}
          <section id="how-to-setup" className="w-full px-4 sm:px-6 md:px-12 py-16 bg-surface-container-low border-y border-[#E6E6E2] scroll-mt-20">
            <div className="max-w-[1100px] mx-auto">
              <div className="text-center max-w-2xl mx-auto mb-12">
                <span className="font-label-sm uppercase tracking-widest text-primary font-bold">
                  How to Make the Setup
                </span>
                <h2 className="font-headline-lg text-[30px] leading-[38px] sm:text-[40px] sm:leading-[48px] text-on-surface mt-2 mb-3 font-serif">
                  Voice-First 5-Step Journey (No Phone Number)
                </h2>
                <p className="font-body-md text-secondary">
                  By default, our assistant guides you by voice—asking each detail aloud and capturing your spoken answer. You can switch to manual entry at any step.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
                {[
                  { step: "Step 1", title: "Your Name", desc: "Assistant asks your name by voice (or type manually)." },
                  { step: "Step 2", title: "Busy Context", desc: "Share what you're doing, e.g., In lab till 5 PM." },
                  { step: "Step 3", title: "Languages", desc: "Pick English, Kannada, Hindi, Tamil, Telugu, or Marathi." },
                  { step: "Step 4", title: "Link Handle", desc: "Claim your permanent handle like sandesh.ai/c/ganesh." },
                  { step: "Step 5", title: "Summary & SMS", desc: "Copy your permanent link & call-rejection message." },
                ].map((s) => (
                  <div
                    key={s.step}
                    className="rounded-2xl bg-surface-container-lowest p-5 border-2 border-on-surface shadow-[2px_2px_0px_#141414] hover:-translate-y-1.5 hover:shadow-[5px_5px_0px_#141414] transition-all duration-200 space-y-2"
                  >
                    <span className="font-label-sm text-primary font-bold uppercase">{s.step}</span>
                    <h3 className="font-headline-sm font-bold text-on-surface">{s.title}</h3>
                    <p className="font-body-sm text-secondary leading-relaxed">{s.desc}</p>
                  </div>
                ))}
              </div>
            </div>
          </section>

          {/* SECTION 5: HOW TO USE */}
          <section id="how-to-use" className="w-full px-4 sm:px-6 md:px-12 py-16 scroll-mt-20">
            <div className="max-w-[1100px] mx-auto">
              <div className="text-center max-w-2xl mx-auto mb-12">
                <span className="font-label-sm uppercase tracking-widest text-primary font-bold">
                  How to Use It Daily
                </span>
                <h2 className="font-headline-lg text-[30px] leading-[38px] sm:text-[40px] sm:leading-[48px] text-on-surface mt-2 mb-3 font-serif">
                  Simple on Android, iPhone, and Laptop
                </h2>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {[
                  {
                    title: "1. Paste in Call Rejection",
                    desc: "Add your generated message to your phone’s “Reject with SMS” presets (Android Phone Settings → Quick Responses, or iPhone → Respond with Text).",
                  },
                  {
                    title: "2. Phone-Style Voice Call",
                    desc: "Callers experience a familiar phone-calling screen with Mute, Speaker (Female/Male Neural Voice), and instant multilingual IndicBERT responses.",
                  },
                  {
                    title: "3. Check History & Notifications",
                    desc: "After class, grant browser notification permission to receive tagged summaries (Emergency, Family, Urgent, Callback) and review the common Call History page.",
                  },
                ].map((card) => (
                  <div
                    key={card.title}
                    className="rounded-2xl bg-surface-container-lowest p-6 border-2 border-on-surface shadow-[3px_3px_0px_#141414] hover:-translate-y-1.5 hover:shadow-[6px_6px_0px_#141414] transition-all duration-200 space-y-2.5"
                  >
                    <h3 className="font-headline-sm font-bold text-on-surface">{card.title}</h3>
                    <p className="font-body-sm text-secondary leading-relaxed">{card.desc}</p>
                  </div>
                ))}
              </div>
            </div>
          </section>

          {/* SECTION 6: PRIVACY & FAQ */}
          <section id="faq" className="w-full px-4 sm:px-6 md:px-12 py-16 bg-surface-container-low border-t border-[#E6E6E2] scroll-mt-20">
            <div className="max-w-[900px] mx-auto space-y-8">
              <div className="text-center space-y-2">
                <span className="font-label-sm uppercase tracking-widest text-primary font-bold">
                  Privacy &amp; FAQ
                </span>
                <h2 className="font-headline-lg text-[30px] leading-[38px] sm:text-[40px] sm:leading-[48px] text-on-surface font-serif">
                  Frequently Asked Questions
                </h2>
              </div>

              <div className="space-y-4">
                {[
                  {
                    q: "Do callers ever see each other's conversations?",
                    a: "No. Your permanent link mints a fresh, isolated single-use session token for every caller. No history or context is ever shared between callers.",
                  },
                  {
                    q: "Do I or my callers need to install an app or share a phone number?",
                    a: "Never. Everything runs directly in any mobile or desktop browser, and no phone number is collected during setup.",
                  },
                  {
                    q: "How do post-class notifications work?",
                    a: "Once you enter the app and grant browser notification permission on the Notifications page, Sandesh AI sends you instant tagged alerts (Emergency, Family, Urgent, Callback) with full summaries.",
                  },
                ].map((item) => (
                  <div
                    key={item.q}
                    className="rounded-2xl bg-surface-container-lowest p-6 border-2 border-on-surface shadow-[2px_2px_0px_#141414] hover:-translate-y-1 hover:shadow-[5px_5px_0px_#141414] transition-all duration-200 space-y-2"
                  >
                    <h3 className="font-headline-sm font-bold text-on-surface">{item.q}</h3>
                    <p className="font-body-sm text-secondary leading-relaxed">{item.a}</p>
                  </div>
                ))}
              </div>

              <div className="pt-4 text-center">
                <a
                  href="#enter-options"
                  className="min-h-[48px] inline-flex items-center justify-center gap-2 px-8 py-3.5 rounded-full bg-primary-container text-white font-label-md border-2 border-on-surface shadow-[3px_3px_0px_#141414] hover:-translate-y-1.5 hover:shadow-[5px_5px_0px_#141414] active:translate-y-0 transition-all duration-200 cursor-pointer"
                >
                  <span>Back to Entry Options ↑</span>
                </a>
              </div>
            </div>
          </section>
        </div>
      </main>
      <Footer />
    </>
  );
}
