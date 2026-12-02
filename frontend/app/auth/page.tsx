"use client";

import { Suspense, useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { useAuth } from "@/context/AuthContext";

function slugPreview(name: string): string {
  return name
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9-]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 32) || "your-handle";
}

function AuthContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { user, loading, login, signup, demoLogin } = useAuth();

  const redirectParam = searchParams.get("redirect");
  const modeParam = searchParams.get("mode");
  const targetUrl = useMemo(() => {
    if (redirectParam && redirectParam.startsWith("/")) return redirectParam;
    if (modeParam === "2") return "/dashboard";
    return "/setup";
  }, [redirectParam, modeParam]);

  const [tab, setTab] = useState<"login" | "signup">("login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [handle, setHandle] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [demoLoading, setDemoLoading] = useState(false);

  useEffect(() => {
    if (!loading && user) {
      router.replace(targetUrl);
    }
  }, [loading, user, router, targetUrl]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      if (tab === "login") {
        await login(email.trim(), password);
      } else {
        if (!name.trim()) {
          throw new Error("Please enter your full name.");
        }
        if (password.length < 6) {
          throw new Error("Password must be at least 6 characters.");
        }
        await signup(name.trim(), email.trim(), password, handle.trim() || undefined);
      }
      router.replace(targetUrl);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Authentication failed");
    } finally {
      setSubmitting(false);
    }
  };

  const handleDemo = async () => {
    setError("");
    setDemoLoading(true);
    try {
      await demoLogin();
      router.replace(targetUrl);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Demo login failed");
    } finally {
      setDemoLoading(false);
    }
  };

  const effectiveHandle = handle.trim() ? slugPreview(handle) : slugPreview(name);

  return (
    <main className="w-full pt-20 sm:pt-24 pb-16 px-4 sm:px-6 lg:px-8 flex-1 overflow-x-hidden flex items-center justify-center bg-surface">
      <div className="w-full max-w-md mx-auto">
        <div className="text-center mb-6">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#FFF2EC] border border-[#E6E6E2] text-primary font-label-sm font-bold mb-4 hover:-translate-y-0.5 transition-transform"
          >
            <span className="material-symbols-outlined text-[16px]">arrow_back</span>
            <span>Back to Home</span>
          </Link>
          <h1 className="font-serif text-3xl sm:text-4xl font-bold text-on-surface tracking-tight">
            {modeParam === "2" ? "Access Call & Schedule" : "Access Your Voice Proxy"}
          </h1>
          <p className="font-body-md text-secondary mt-2">
            Sign in to isolate your call link, transcripts, and AI assistant rules.
          </p>
        </div>

        <div className="rounded-[28px] bg-surface-container-lowest p-5 sm:p-8 border-2 border-on-surface shadow-[6px_6px_0px_#141414]">
          {/* Mode Tabs */}
          <div className="grid grid-cols-2 gap-2 p-1.5 rounded-full bg-surface-container-low border border-[#E6E6E2] mb-6">
            <button
              type="button"
              onClick={() => {
                setTab("login");
                setError("");
              }}
              className={`min-h-[44px] rounded-full font-label-md font-semibold transition-all ${
                tab === "login"
                  ? "bg-on-surface text-white shadow-sm"
                  : "text-secondary hover:text-on-surface"
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => {
                setTab("signup");
                setError("");
              }}
              className={`min-h-[44px] rounded-full font-label-md font-semibold transition-all ${
                tab === "signup"
                  ? "bg-on-surface text-white shadow-sm"
                  : "text-secondary hover:text-on-surface"
              }`}
            >
              Create Account
            </button>
          </div>

          {error && (
            <div className="mb-5 p-3.5 rounded-2xl bg-[#FFF2EC] border-2 border-primary text-primary font-body-sm font-medium flex items-start gap-2">
              <span className="material-symbols-outlined text-[18px] shrink-0 mt-0.5">error</span>
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {tab === "signup" && (
              <div>
                <label className="block font-label-sm font-bold text-on-surface uppercase tracking-wider mb-1.5">
                  Full Name
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Aarav Sharma"
                  className="w-full min-h-[44px] px-4 py-2.5 rounded-xl bg-surface border-2 border-[#E6E6E2] focus:border-on-surface focus:outline-none font-body-md text-on-surface"
                />
              </div>
            )}

            <div>
              <label className="block font-label-sm font-bold text-on-surface uppercase tracking-wider mb-1.5">
                Email Address
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full min-h-[44px] px-4 py-2.5 rounded-xl bg-surface border-2 border-[#E6E6E2] focus:border-on-surface focus:outline-none font-body-md text-on-surface"
              />
            </div>

            <div>
              <label className="block font-label-sm font-bold text-on-surface uppercase tracking-wider mb-1.5">
                Password
              </label>
              <input
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Minimum 6 characters"
                className="w-full min-h-[44px] px-4 py-2.5 rounded-xl bg-surface border-2 border-[#E6E6E2] focus:border-on-surface focus:outline-none font-body-md text-on-surface"
              />
            </div>

            {tab === "signup" && (
              <div>
                <label className="block font-label-sm font-bold text-on-surface uppercase tracking-wider mb-1.5">
                  Personal Call Handle <span className="text-secondary font-normal normal-case">(optional)</span>
                </label>
                <input
                  type="text"
                  value={handle}
                  onChange={(e) => setHandle(e.target.value)}
                  placeholder="aarav-sharma"
                  className="w-full min-h-[44px] px-4 py-2.5 rounded-xl bg-surface border-2 border-[#E6E6E2] focus:border-on-surface focus:outline-none font-body-md text-on-surface"
                />
                <p className="font-body-sm text-secondary mt-1.5">
                  Your callers will reach you at <span className="font-mono text-on-surface font-semibold">/call/{effectiveHandle}</span>
                </p>
              </div>
            )}

            <button
              type="submit"
              disabled={submitting || demoLoading}
              className="w-full min-h-[48px] px-6 py-3 rounded-full bg-primary-container text-white font-label-md font-bold border-2 border-on-surface shadow-[3px_3px_0px_#141414] hover:-translate-y-0.5 hover:shadow-[5px_5px_0px_#141414] active:translate-y-0 transition-all disabled:opacity-60 flex items-center justify-center gap-2"
            >
              <span>{submitting ? "Please wait..." : tab === "login" ? "Sign In & Continue" : "Create Account & Continue"}</span>
              <span className="material-symbols-outlined text-[18px]">arrow_forward</span>
            </button>
          </form>

          <div className="my-5 flex items-center gap-3">
            <div className="h-px flex-1 bg-[#E6E6E2]" />
            <span className="font-label-sm text-secondary uppercase tracking-wider">or</span>
            <div className="h-px flex-1 bg-[#E6E6E2]" />
          </div>

          <button
            type="button"
            onClick={handleDemo}
            disabled={submitting || demoLoading}
            className="w-full min-h-[48px] px-5 py-3 rounded-full bg-inverse-surface text-white font-label-md font-semibold border-2 border-on-surface shadow-[3px_3px_0px_#ff5a1f] hover:-translate-y-0.5 hover:shadow-[5px_5px_0px_#ff5a1f] active:translate-y-0 transition-all disabled:opacity-60 flex items-center justify-center gap-2"
          >
            <span className="material-symbols-outlined text-[18px] text-primary-fixed">bolt</span>
            <span>{demoLoading ? "Signing in to Demo..." : "Continue with Test Credentials"}</span>
          </button>
          <p className="text-center font-body-sm text-secondary mt-2.5">
            Instant demo account (<span className="font-mono text-on-surface">demo@sandesh.ai</span>) with sample call history.
          </p>
        </div>
      </div>
    </main>
  );
}

export default function AuthPage() {
  return (
    <>
      <Header />
      <Suspense
        fallback={
          <main className="w-full pt-24 pb-16 px-4 flex-1 flex items-center justify-center bg-surface">
            <div className="font-body-md text-secondary">Loading authentication...</div>
          </main>
        }
      >
        <AuthContent />
      </Suspense>
      <Footer />
    </>
  );
}
