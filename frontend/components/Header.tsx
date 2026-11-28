"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export default function Header() {
  const pathname = usePathname();

  const navLinks = [
    { href: "/", label: "How it works" },
    { href: "/dashboard", label: "Dashboard" },
    { href: "/call-history", label: "Call History" },
    { href: "/setup", label: "Setup" },
  ];

  return (
    <header className="fixed top-0 left-0 w-full z-50 bg-surface/90 backdrop-blur-md shadow-[0_1px_8px_rgba(0,0,0,0.04)] border-b border-[#F0EDEC]">
      <div className="h-20 max-w-[1240px] mx-auto px-6 md:px-12 flex items-center justify-between">
        <Link className="flex items-center gap-3 group" href="/">
          <div className="w-9 h-9 rounded-full bg-primary-container flex items-center justify-center text-white font-serif font-bold text-lg shadow-[2px_2px_0px_#141414]">
            सं
          </div>
          <span className="font-headline-md text-headline-md font-bold tracking-tight text-on-surface group-hover:text-primary transition-colors">
            Sandesh AI
          </span>
        </Link>
        <nav className="hidden md:flex items-center gap-8">
          {navLinks.map((item) => {
            const isActive = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`font-label-md text-label-md transition-colors ${
                  isActive
                    ? "text-on-surface font-semibold border-b-2 border-primary-container pb-0.5"
                    : "text-on-surface-variant hover:text-on-surface"
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>
        <div className="flex items-center gap-5">
          <Link
            href="/setup"
            className="inline-flex items-center justify-center font-label-md text-label-md px-6 py-2.5 rounded-full bg-primary-container text-white border-2 border-on-surface shadow-[2px_2px_0px_#141414] hover:shadow-[1px_1px_0px_#141414] hover:translate-x-[1px] hover:translate-y-[1px] active:shadow-none active:translate-x-[2px] active:translate-y-[2px] transition-all"
          >
            Get Started →
          </Link>
          <Link
            href="/dashboard"
            className="w-8 h-8 rounded-full bg-primary flex items-center justify-center text-white hover:opacity-90 transition-opacity"
            title="Profile Dashboard"
          >
            <span className="material-symbols-outlined text-[18px]">person</span>
          </Link>
        </div>
      </div>
    </header>
  );
}
