"use client";

import { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { useAuth } from "@/context/AuthContext";

interface NotificationItem {
  id: number;
  session_id: string;
  title: string;
  summary: string;
  tag: string;
  call_type: string;
  caller_name: string;
  is_read: number;
  created_at: string;
}

const TAG_STYLES: Record<string, string> = {
  Emergency: "bg-error text-white",
  Urgent: "bg-primary-container text-white",
  Family: "bg-secondary-container text-on-surface",
  Callback: "bg-primary-fixed text-on-primary-fixed",
  Spam: "bg-surface-container-highest text-secondary",
  General: "bg-surface-container text-on-surface-variant",
};

export default function NotificationsPage() {
  const router = useRouter();
  const { user, loading: authLoading, authFetch } = useAuth();
  const [items, setItems] = useState<NotificationItem[]>([]);
  const [permission, setPermission] = useState<NotificationPermission>("default");
  const [loading, setLoading] = useState(true);
  const [selectedTag, setSelectedTag] = useState("All");

  useEffect(() => {
    if (!authLoading && !user) {
      router.replace("/auth?redirect=/notifications");
    }
  }, [authLoading, user, router]);

  const fetchNotifications = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    try {
      const res = await authFetch("/api/notifications");
      if (res.ok) {
        const data = await res.json();
        setItems(data.items || []);
      }
    } catch {
      // Keep empty if offline
    } finally {
      setLoading(false);
    }
  }, [user, authFetch]);

  useEffect(() => {
    if (typeof window !== "undefined" && "Notification" in window) {
      setPermission(Notification.permission);
    }
    if (user) {
      fetchNotifications();
    }
  }, [user, fetchNotifications]);

  const requestBrowserPermission = async () => {
    if (typeof window === "undefined" || !("Notification" in window)) {
      alert("This browser does not support desktop/mobile web notifications.");
      return;
    }
    const result = await Notification.requestPermission();
    setPermission(result);
    if (result === "granted") {
      new Notification("Sandesh AI Notifications Enabled", {
        body: "You will now receive post-class call summaries with Emergency, Family, and Urgent tags.",
      });
    }
  };

  const sendTestNotification = () => {
    if (typeof window === "undefined" || !("Notification" in window)) return;
    if (permission !== "granted") {
      requestBrowserPermission();
      return;
    }
    const latest = items[0];
    new Notification(latest ? latest.title : "Post-Class Digest • Sandesh AI", {
      body: latest
        ? `[${latest.tag}] ${latest.summary}`
        : "[Urgent] Delivery Partner waiting at Main Gate. Tap to view summary.",
    });
  };

  const markAsRead = async (id: number) => {
    try {
      await authFetch(`/api/notifications/${id}/read`, { method: "POST" });
      setItems((prev) => prev.map((item) => (item.id === id ? { ...item, is_read: 1 } : item)));
    } catch {}
  };

  const markAllRead = async () => {
    try {
      await authFetch("/api/notifications/read-all", { method: "POST" });
      setItems((prev) => prev.map((item) => ({ ...item, is_read: 1 })));
    } catch {}
  };

  const tags = ["All", "Emergency", "Urgent", "Family", "Callback", "Spam", "General"];
  const filtered = selectedTag === "All" ? items : items.filter((i) => i.tag === selectedTag);

  return (
    <>
      <Header />
      <main className="w-full pt-20 bg-surface flex-1">
        <div className="max-w-[920px] w-full mx-auto px-4 sm:px-6 py-8 sm:py-12">
          {/* Header */}
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
            <div className="space-y-1.5">
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-primary-container animate-pulse"></span>
                <span className="font-label-sm uppercase tracking-wider text-secondary">
                  Post-Class &amp; Post-Meeting Digest
                </span>
              </div>
              <h1 className="font-headline-lg text-[30px] sm:text-headline-lg text-on-surface font-serif font-bold">
                Notifications
              </h1>
              <p className="font-body-md text-secondary">
                Summaries and priority tags (Emergency, Family, Urgent, Callback) delivered right when you finish class.
              </p>
            </div>
            {items.some((i) => !i.is_read) && (
              <button
                type="button"
                onClick={markAllRead}
                className="min-h-[44px] px-5 py-2 rounded-full bg-surface-container-lowest border-2 border-on-surface shadow-[2px_2px_0px_#141414] font-label-sm text-on-surface cursor-pointer self-start sm:self-auto"
              >
                Mark All as Read
              </button>
            )}
          </div>

          {/* Browser Notification Permission Banner */}
          <div className="rounded-2xl bg-[#FFF2EC] border-2 border-on-surface shadow-[3px_3px_0px_#141414] p-5 sm:p-6 mb-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-start gap-3.5">
              <div className="w-11 h-11 rounded-full bg-primary-container text-white flex items-center justify-center shrink-0">
                <span className="material-symbols-outlined text-[22px]">notifications_active</span>
              </div>
              <div>
                <h2 className="font-headline-sm font-bold text-on-surface">
                  Browser Push Notifications:{" "}
                  <span className="text-primary capitalize">{permission}</span>
                </h2>
                <p className="font-body-sm text-secondary mt-0.5">
                  {permission === "granted"
                    ? "Your browser is authorized to receive instant post-class call summaries and emergency alerts."
                    : permission === "denied"
                    ? "Notifications are blocked in your browser site settings. Please allow notifications in your address bar."
                    : "Grant permission so Sandesh AI can alert you when your class ends or an emergency call arrives."}
                </p>
              </div>
            </div>
            <div className="flex flex-wrap gap-2.5 shrink-0">
              {permission !== "granted" ? (
                <button
                  type="button"
                  onClick={requestBrowserPermission}
                  className="min-h-[44px] px-5 py-2.5 rounded-full bg-primary-container text-white font-label-sm border-2 border-on-surface shadow-[2px_2px_0px_#141414] cursor-pointer"
                >
                  Allow Browser Notifications
                </button>
              ) : (
                <button
                  type="button"
                  onClick={sendTestNotification}
                  className="min-h-[44px] px-5 py-2.5 rounded-full bg-on-surface text-white font-label-sm cursor-pointer inline-flex items-center gap-1.5"
                >
                  <span className="material-symbols-outlined text-[16px]">send</span>
                  <span>Test Notification</span>
                </button>
              )}
            </div>
          </div>

          {/* Tag Filters */}
          <div className="flex flex-wrap gap-2 mb-8">
            {tags.map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setSelectedTag(t)}
                className={`min-h-[40px] px-4 py-1.5 rounded-full font-label-sm border transition-all cursor-pointer ${
                  selectedTag === t
                    ? "bg-on-surface text-white border-on-surface"
                    : "bg-surface-container-lowest text-on-surface border-[#E6E6E2] hover:bg-surface-container-low"
                }`}
              >
                {t}
              </button>
            ))}
          </div>

          {/* Notification Cards */}
          {loading ? (
            <div className="p-8 text-center text-secondary">Loading notifications...</div>
          ) : filtered.length === 0 ? (
            <div className="p-10 rounded-2xl bg-surface-container-lowest border border-[#E6E6E2] text-center space-y-2">
              <span className="material-symbols-outlined text-[36px] text-secondary">notifications_off</span>
              <p className="font-label-md text-on-surface">No notifications for this tag yet.</p>
              <p className="font-body-sm text-secondary">
                When callers finish talking to your AI assistant, summaries appear here automatically.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {filtered.map((n) => (
                <article
                  key={n.id}
                  className={`rounded-2xl p-5 sm:p-6 border-2 transition-all flex flex-col gap-3 ${
                    n.is_read
                      ? "bg-surface-container-lowest border-[#E6E6E2]"
                      : "bg-surface-container-lowest border-on-surface shadow-[3px_3px_0px_#141414]"
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      {!n.is_read && (
                        <span className="w-2.5 h-2.5 rounded-full bg-primary-container" title="Unread"></span>
                      )}
                      <span className={`px-3 py-1 rounded-full text-xs font-bold ${TAG_STYLES[n.tag] || TAG_STYLES.General}`}>
                        {n.tag}
                      </span>
                      <span className="px-2.5 py-0.5 rounded-full bg-surface-container text-xs font-medium text-secondary capitalize">
                        {n.call_type}
                      </span>
                      <h3 className="font-headline-sm font-bold text-on-surface">{n.caller_name}</h3>
                    </div>
                    <span className="font-body-sm text-secondary">
                      {new Date(n.created_at).toLocaleString([], { dateStyle: "short", timeStyle: "short" })}
                    </span>
                  </div>

                  <p className="font-body-md text-on-surface leading-relaxed">{n.summary}</p>

                  <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[#F0EDEC]">
                    <Link
                      href="/call-history"
                      className="font-label-sm text-primary font-semibold hover:underline inline-flex items-center gap-1 min-h-[36px]"
                    >
                      <span>View Full Transcript in History</span>
                      <span className="material-symbols-outlined text-[16px]">arrow_forward</span>
                    </Link>
                    {!n.is_read && (
                      <button
                        type="button"
                        onClick={() => markAsRead(n.id)}
                        className="min-h-[36px] px-4 py-1 rounded-full bg-surface-container text-on-surface font-label-sm hover:bg-surface-container-high cursor-pointer"
                      >
                        Mark as Read
                      </button>
                    )}
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      </main>
      <Footer />
    </>
  );
}
