"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useAuth } from "@/context/AuthContext";

export default function Header() {
  const pathname = usePathname();
  const isLanding = pathname === "/";
  const { user, authFetch, logout } = useAuth();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);
  const [flow, setFlow] = useState<"option1" | "option2">("option1");

  useEffect(() => {
    setMobileMenuOpen(false);
    if (typeof window === "undefined") return;

    const params = new URLSearchParams(window.location.search);
    const urlFlow = params.get("flow");

    if (pathname.startsWith("/setup") || pathname.startsWith("/c/")) {
      setFlow("option1");
      sessionStorage.setItem("sandesh_flow", "option1");
    } else if (pathname.startsWith("/dashboard")) {
      setFlow("option2");
      sessionStorage.setItem("sandesh_flow", "option2");
    } else if (urlFlow === "option1" || urlFlow === "option2") {
      setFlow(urlFlow);
      sessionStorage.setItem("sandesh_flow", urlFlow);
    } else {
      const saved = sessionStorage.getItem("sandesh_flow");
      if (saved === "option2") setFlow("option2");
      else setFlow("option1");
    }
  }, [pathname]);

  useEffect(() => {
    if (isLanding || !user) return;
    let active = true;
    const fetchUnread = async () => {
      try {
        const res = await authFetch("/api/notifications");
        if (res.ok && active) {
          const data = await res.json();
          setUnreadCount(data.unread_count || 0);
        }
      } catch {
        // Silent fallback
      }
    };
    fetchUnread();
    const interval = setInterval(fetchUnread, 10000);
    return () => {
      active = false;
      clearInterval(interval);
    };
  }, [pathname, isLanding, user, authFetch]);

  const landingLinks = [
    { href: "#project-info", label: "Project Info" },
    { href: "#features", label: "Features" },
    { href: "#how-it-works", label: "How It Works" },
    { href: "#how-to-setup", label: "How to Setup" },
    { href: "#how-to-use", label: "How to Use" },
    { href: "#faq", label: "FAQ" },
  ];

  const option1Links = [
    { href: "/setup", label: "Setup", match: "/setup" },
    { href: "/call-history?flow=option1", label: "Call History", match: "/call-history" },
    { href: "/notifications?flow=option1", label: "Notifications", match: "/notifications", badge: unreadCount },
  ];

  const option2Links = [
    { href: "/dashboard", label: "Make / Schedule Call", match: "/dashboard" },
    { href: "/call-history?flow=option2", label: "Call History", match: "/call-history" },
    { href: "/notifications?flow=option2", label: "Notifications", match: "/notifications", badge: unreadCount },
  ];

  const activeAppLinks = flow === "option2" ? option2Links : option1Links;

  const handleSmoothScroll = (e: React.MouseEvent<HTMLAnchorElement>, href: string) => {
    if (!href.startsWith("#")) return;
    e.preventDefault();
    const id = href.slice(1);
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "start" });
      window.history.replaceState(null, "", href);
    }
    setMobileMenuOpen(false);
  };

  return (
    <header className="fixed top-0 left-0 w-full z-50 bg-surface/95 backdrop-blur-md shadow-[0_1px_8px_rgba(0,0,0,0.04)] border-b border-[#F0EDEC]">
      <div className="h-16 sm:h-20 max-w-[1240px] mx-auto px-4 sm:px-6 md:px-12 flex items-center justify-between gap-3">
        {/* Brand with Project Logo */}
        <Link className="flex items-center gap-2.5 sm:gap-3 group shrink-0" href="/">
          <img
            src="/logo.jpg"
            alt="Sandesh AI Logo"
            className="w-10 h-10 rounded-full object-cover border-2 border-on-surface shadow-[2px_2px_0px_#141414] group-hover:-translate-y-0.5 group-hover:scale-105 transition-all duration-200"
          />
          <span className="font-headline-md text-[22px] sm:text-headline-md font-bold tracking-tight text-on-surface group-hover:text-primary transition-colors">
            Sandesh AI
          </span>
        </Link>

        {/* Desktop Nav */}
        <nav className="hidden lg:flex items-center gap-6 xl:gap-8">
          {isLanding
            ? landingLinks.map((item) => (
                <a
                  key={item.href}
                  href={item.href}
                  onClick={(e) => handleSmoothScroll(e, item.href)}
                  className="font-label-md text-label-md text-on-surface-variant hover:text-primary hover:-translate-y-0.5 transition-all duration-200 py-1 cursor-pointer"
                >
                  {item.label}
                </a>
              ))
            : activeAppLinks.map((item) => {
                const isActive = pathname === item.match;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={`relative inline-flex items-center gap-1.5 font-label-md text-label-md transition-colors py-1 ${
                      isActive
                        ? "text-on-surface font-semibold border-b-2 border-primary-container"
                        : "text-on-surface-variant hover:text-on-surface"
                    }`}
                  >
                    <span>{item.label}</span>
                    {typeof item.badge === "number" && item.badge > 0 && (
                      <span className="min-w-[20px] h-5 px-1.5 rounded-full bg-primary-container text-white text-[11px] font-bold inline-flex items-center justify-center">
                        {item.badge}
                      </span>
                    )}
                  </Link>
                );
              })}
        </nav>

        {/* Right Actions + Mobile Toggle */}
        <div className="flex items-center gap-2 sm:gap-3 shrink-0">
          {!isLanding ? (
            <>
              <Link
                href={`/notifications?flow=${flow}`}
                className="lg:hidden relative w-11 h-11 rounded-full bg-surface-container-lowest border border-[#E6E6E2] flex items-center justify-center text-on-surface hover:bg-surface-container-low transition-colors"
                aria-label="Notifications"
              >
                <span className="material-symbols-outlined text-[22px]">notifications</span>
                {unreadCount > 0 && (
                  <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-primary-container text-white text-[10px] font-bold flex items-center justify-center border border-white">
                    {unreadCount}
                  </span>
                )}
              </Link>
              {user && (
                <button
                  type="button"
                  onClick={logout}
                  className="hidden sm:inline-flex items-center gap-1 font-label-sm font-semibold px-3.5 py-2 min-h-[44px] rounded-full bg-surface-container-lowest text-on-surface border border-on-surface hover:bg-surface-container-low transition-all"
                >
                  <span className="material-symbols-outlined text-[16px]">logout</span>
                  <span>Logout</span>
                </button>
              )}
            </>
          ) : (
            <a
              href="#enter-options"
              onClick={(e) => handleSmoothScroll(e, "#enter-options")}
              className="hidden sm:inline-flex items-center justify-center font-label-md text-label-md px-5 py-2.5 min-h-[44px] rounded-full bg-primary-container text-white border-2 border-on-surface shadow-[2px_2px_0px_#141414] hover:-translate-y-1 hover:shadow-[4px_4px_0px_#141414] active:translate-y-0 active:shadow-none transition-all duration-200 cursor-pointer"
            >
              Get Started ↓
            </a>
          )}

          {/* Hamburger Button (Mobile & Tablet) */}
          <button
            type="button"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="lg:hidden w-11 h-11 rounded-full bg-surface-container-lowest border-2 border-on-surface shadow-[2px_2px_0px_#141414] flex items-center justify-center text-on-surface active:translate-x-[1px] active:translate-y-[1px] active:shadow-none transition-all cursor-pointer"
            aria-label="Toggle Navigation Menu"
            aria-expanded={mobileMenuOpen}
          >
            <span className="material-symbols-outlined text-[24px]">
              {mobileMenuOpen ? "close" : "menu"}
            </span>
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="lg:hidden bg-surface border-t border-[#E6E6E2] shadow-lg px-4 py-4 space-y-2">
          {isLanding
            ? landingLinks.map((item) => (
                <a
                  key={item.href}
                  href={item.href}
                  onClick={(e) => handleSmoothScroll(e, item.href)}
                  className="flex items-center justify-between w-full px-4 py-3 min-h-[48px] rounded-2xl font-label-md text-on-surface hover:bg-surface-container-low transition-colors"
                >
                  <span>{item.label}</span>
                  <span className="material-symbols-outlined text-[18px] text-secondary">south</span>
                </a>
              ))
            : activeAppLinks.map((item) => {
                const isActive = pathname === item.match;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={`flex items-center justify-between w-full px-4 py-3 min-h-[48px] rounded-2xl font-label-md transition-colors ${
                      isActive
                        ? "bg-[#FFF2EC] text-primary font-bold border border-primary-container/30"
                        : "text-on-surface hover:bg-surface-container-low"
                    }`}
                  >
                    <span>{item.label}</span>
                    {typeof item.badge === "number" && item.badge > 0 && (
                      <span className="px-2.5 py-0.5 rounded-full bg-primary-container text-white text-xs font-bold">
                        {item.badge} new
                      </span>
                    )}
                  </Link>
                );
              })}

          {user && !isLanding && (
            <div className="pt-2 mt-2 border-t border-[#E6E6E2]">
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  logout();
                }}
                className="flex items-center justify-between w-full px-4 py-3 min-h-[44px] rounded-2xl bg-surface-container-low text-on-surface font-label-md font-semibold"
              >
                <span>Logout ({user.name})</span>
                <span className="material-symbols-outlined text-[18px]">logout</span>
              </button>
            </div>
          )}
        </div>
      )}
    </header>
  );
}
