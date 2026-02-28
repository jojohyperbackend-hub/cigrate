"use client";

import { useEffect, useState, useCallback, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { onAuthStateChanged } from "firebase/auth";
import { auth } from "@/lib/firebase";

type Entry = {
  id: string;
  uid: string;
  username: string;
  count: number;
  notes: string | null;
  smoked_at: string;
  created_at: string;
};

type DayGroup = {
  date: string;
  entries: Entry[];
  total: number;
};

const MAX_SAFE = 20; // reference max for progress bar

function getLevel(count: number): {
  label: string;
  color: string;
  bg: string;
  border: string;
  bar: string;
  msg: string;
} {
  if (count === 0) return {
    label: "Smoke-free",
    color: "#10b981",
    bg: "bg-emerald-500/10",
    border: "border-emerald-500/30",
    bar: "bg-emerald-500",
    msg: "Perfect day. Keep this up! 🎉",
  };
  if (count <= 4) return {
    label: "Low",
    color: "#F5A623",
    bg: "bg-[#F5A623]/10",
    border: "border-[#F5A623]/30",
    bar: "bg-[#F5A623]",
    msg: "Not bad. Try to cut it down tomorrow.",
  };
  if (count <= 8) return {
    label: "Moderate",
    color: "#f97316",
    bg: "bg-orange-500/10",
    border: "border-orange-500/30",
    bar: "bg-orange-500",
    msg: "More than 4 cigs. Can you reduce it?",
  };
  if (count <= 11) return {
    label: "High",
    color: "#E94560",
    bg: "bg-[#E94560]/10",
    border: "border-[#E94560]/30",
    bar: "bg-[#E94560]",
    msg: "Getting high. Slow down.",
  };
  if (count <= 15) return {
    label: "Very High",
    color: "#E94560",
    bg: "bg-[#E94560]/15",
    border: "border-[#E94560]/40",
    bar: "bg-[#E94560]",
    msg: "12+ cigs. Your body needs a break.",
  };
  return {
    label: "Critical",
    color: "#ef4444",
    bg: "bg-red-500/15",
    border: "border-red-500/40",
    bar: "bg-red-500",
    msg: "Stop. 16+ is way too much. Please quit.",
  };
}

function groupByDate(entries: Entry[]): DayGroup[] {
  const map: Record<string, Entry[]> = {};
  entries.forEach((e) => {
    if (!map[e.smoked_at]) map[e.smoked_at] = [];
    map[e.smoked_at].push(e);
  });
  return Object.entries(map)
    .map(([date, entries]) => ({
      date,
      entries: entries.sort((a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime()),
      total: entries.reduce((a, b) => a + b.count, 0),
    }))
    .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
}

function StatsContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const targetUser = searchParams.get("user");

  const [currentUser, setCurrentUser] = useState<{ uid: string; email: string } | null>(null);
  const [entries, setEntries] = useState<Entry[]>([]);
  const [loading, setLoading] = useState(true);
  const [mounted, setMounted] = useState(false);
  const [isOwnProfile, setIsOwnProfile] = useState(false);
  const [authChecked, setAuthChecked] = useState(false);
  const [copied, setCopied] = useState(false);
  const [expandedDate, setExpandedDate] = useState<string | null>(null);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);

  const getUsername = (email: string) =>
    email.split("@")[0].replace(/[^a-z0-9]/gi, "").toLowerCase();

  useEffect(() => {
    setMounted(true);
    const unsub = onAuthStateChanged(auth, (u) => {
      setAuthChecked(true);
      if (u) {
        setCurrentUser({ uid: u.uid, email: u.email || "" });
        setIsOwnProfile(!targetUser || targetUser === getUsername(u.email || ""));
      } else {
        if (!targetUser) router.push("/login");
        else setIsOwnProfile(false);
      }
    });
    return () => unsub();
  }, [router, targetUser]);

  const fetchEntries = useCallback(async () => {
    const param = targetUser
      ? `username=${targetUser}`
      : currentUser ? `uid=${currentUser.uid}` : null;
    if (!param) return;
    try {
      const res = await fetch(`/api/crud?${param}`);
      const json = await res.json();
      setEntries(json.data || []);
      setLastUpdated(new Date());
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  }, [targetUser, currentUser]);

  useEffect(() => {
    if (authChecked && (targetUser || currentUser)) fetchEntries();
  }, [authChecked, currentUser, targetUser, fetchEntries]);

  useEffect(() => {
    const iv = setInterval(fetchEntries, 8000);
    return () => clearInterval(iv);
  }, [fetchEntries]);

  const todayStr = new Date().toISOString().split("T")[0];
  const groups = groupByDate(entries);
  const sortedDates = groups.map((g) => g.date).sort();
  const firstDate = sortedDates[0] || todayStr;

  const totalDays = sortedDates.length > 0
    ? Math.floor((new Date(todayStr).getTime() - new Date(firstDate).getTime()) / 86400000) + 1
    : 0;
  const freeDays = groups.filter((g) => g.total === 0).length;
  const totalSmoked = entries.reduce((a, b) => a + b.count, 0);
  const avgPerDay = totalDays > 0 ? (totalSmoked / totalDays).toFixed(1) : "0.0";
  const longestStreak = (() => {
    if (sortedDates.length === 0) return 0;
    const entryMap: Record<string, number> = {};
    groups.forEach((g) => { entryMap[g.date] = g.total; });
    let max = 0, cur = 0;
    const d = new Date(firstDate + "T00:00:00");
    const end = new Date(todayStr + "T00:00:00");
    while (d <= end) {
      const key = d.toISOString().split("T")[0];
      if (entryMap[key] === 0) { cur++; max = Math.max(max, cur); } else cur = 0;
      d.setDate(d.getDate() + 1);
    }
    return max;
  })();

  const profileName = targetUser || (currentUser ? getUsername(currentUser.email) : "");

  const handleShare = async () => {
    const url = `${window.location.origin}/stats?user=${profileName}`;
    try {
      if (navigator.share) await navigator.share({ title: `@${profileName} on cigrate`, url });
      else await navigator.clipboard.writeText(url);
      setCopied(true); setTimeout(() => setCopied(false), 2500);
    } catch {
      try { await navigator.clipboard.writeText(url); setCopied(true); setTimeout(() => setCopied(false), 2500); } catch { /* noop */ }
    }
  };

  return (
    <main className="min-h-screen bg-[#1A1A2E] text-[#EAEAEA] relative overflow-x-hidden">

      <div className="fixed top-[-80px] right-[-80px] w-[450px] h-[450px] rounded-full bg-[#E94560]/5 blur-[130px] pointer-events-none" />
      <div className="fixed bottom-[-60px] left-[-60px] w-[380px] h-[380px] rounded-full bg-[#F5A623]/4 blur-[110px] pointer-events-none" />

      {/* Nav */}
      <nav className="sticky top-0 z-50 border-b border-[#0F3460]/60 bg-[#1A1A2E]/85 backdrop-blur-xl">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between">
          <button onClick={() => router.push("/")} className="flex items-center gap-2 text-[#7B8794] hover:text-[#EAEAEA] transition-colors group">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="group-hover:-translate-x-0.5 transition-transform">
              <path d="M19 12H5M12 5l-7 7 7 7" />
            </svg>
            <span className="text-xs">{isOwnProfile ? "Dashboard" : "Back"}</span>
          </button>
          <div className="flex items-center gap-2">
            <div className="w-6 h-6 rounded-md bg-gradient-to-br from-[#E94560] to-[#F5A623] flex items-center justify-center">
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none">
                <path d="M3 14h14a1 1 0 0 1 1 1v2a1 1 0 0 1-1 1H3a1 1 0 0 1-1-1v-2a1 1 0 0 1 1-1Z" fill="white" />
                <path d="M19 15.5c0-1.5 1.5-2 1.5-4s-1.5-2.5-1.5-4" stroke="white" strokeWidth="1.5" strokeLinecap="round" />
              </svg>
            </div>
            <span className="text-sm font-semibold tracking-tight">cigrate</span>
          </div>
          <button onClick={handleShare} className="flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-lg border border-[#0F3460]/80 text-[#7B8794] hover:text-[#EAEAEA] hover:bg-[#0F3460]/30 transition-all active:scale-95">
            {copied
              ? <><svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#10b981" strokeWidth="2.5"><path d="M20 6L9 17l-5-5"/></svg><span className="text-emerald-400">Copied!</span></>
              : <><svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8M16 6l-4-4-4 4M12 2v13"/></svg>Share</>
            }
          </button>
        </div>
      </nav>

      <div className={`max-w-3xl mx-auto px-4 sm:px-6 py-8 transition-all duration-500 ${mounted ? "opacity-100 translate-y-0" : "opacity-0 translate-y-4"}`}>

        {/* Profile */}
        <div className="flex items-center justify-between mb-8">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-[#E94560]/20 to-[#F5A623]/15 border border-[#E94560]/20 flex items-center justify-center text-xl font-bold text-[#E94560]">
              {profileName?.[0]?.toUpperCase() || "?"}
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h1 className="text-lg font-bold tracking-tight">@{profileName || "—"}</h1>
                {!isOwnProfile && <span className="text-[10px] px-2 py-0.5 rounded-full bg-[#0F3460]/60 text-[#7B8794] border border-[#0F3460]/60">public</span>}
              </div>
              <p className="text-xs text-[#7B8794] mt-0.5">
                {totalDays > 0
                  ? `Tracking since ${new Date(firstDate + "T00:00:00").toLocaleDateString("en-US", { month: "long", year: "numeric" })}`
                  : "No entries yet"}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-1.5 text-[10px] text-[#7B8794]">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
            {lastUpdated
              ? lastUpdated.toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit", second: "2-digit" })
              : "live"}
          </div>
        </div>

        {/* Stats cards */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-10">
          {[
            { label: "Total smoked", value: totalSmoked, unit: "cigarettes", color: "#E94560" },
            { label: "Avg / day", value: avgPerDay, unit: "cigs per day", color: "#F5A623" },
            { label: "Best streak", value: longestStreak, unit: "smoke-free days", color: "#60a5fa" },
            { label: "Smoke-free", value: freeDays, unit: `of ${totalDays} days`, color: "#10b981" },
          ].map((s) => (
            <div key={s.label} className="bg-[#16213E]/60 border border-[#0F3460]/40 rounded-xl p-4 relative overflow-hidden">
              <div className="absolute -top-4 -right-4 w-14 h-14 rounded-full blur-2xl opacity-20" style={{ background: s.color }} />
              <p className="text-[#7B8794] text-[11px] mb-2 leading-tight">{s.label}</p>
              <p className="text-xl sm:text-2xl font-bold" style={{ color: s.color }}>{s.value}</p>
              <p className="text-[#7B8794] text-[10px] mt-0.5">{s.unit}</p>
            </div>
          ))}
        </div>

        {/* History header */}
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-sm font-semibold text-[#EAEAEA]">Log History</h2>
          <span className="text-xs text-[#7B8794]">{groups.length} day{groups.length !== 1 ? "s" : ""} logged</span>
        </div>

        {/* History list */}
        {loading ? (
          <div className="space-y-3">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="h-24 bg-[#16213E]/60 border border-[#0F3460]/40 rounded-2xl animate-pulse" />
            ))}
          </div>
        ) : groups.length === 0 ? (
          <div className="text-center py-16 border border-dashed border-[#0F3460]/60 rounded-2xl">
            <p className="text-4xl mb-3">🚬</p>
            <p className="text-[#7B8794] text-sm">No entries yet. Start logging to see history.</p>
            {isOwnProfile && (
              <button onClick={() => router.push("/")} className="mt-4 text-xs text-[#E94560] hover:underline">
                Go to dashboard →
              </button>
            )}
          </div>
        ) : (
          <div className="space-y-3">
            {groups.map((group) => {
              const level = getLevel(group.total);
              const isToday = group.date === todayStr;
              const isExpanded = expandedDate === group.date;
              const pct = Math.min(100, Math.round((group.total / MAX_SAFE) * 100));

              return (
                <div
                  key={group.date}
                  className={`bg-[#16213E]/80 border rounded-2xl overflow-hidden transition-all duration-200 ${level.border}`}
                >
                  {/* Card header — always visible, clickable */}
                  <button
                    onClick={() => setExpandedDate(isExpanded ? null : group.date)}
                    className="w-full text-left px-5 py-4"
                  >
                    <div className="flex items-start justify-between gap-4">
                      {/* Left: date + label */}
                      <div className="flex items-center gap-3 flex-1 min-w-0">
                        {/* Count circle */}
                        <div
                          className="w-11 h-11 rounded-xl flex flex-col items-center justify-center shrink-0 border"
                          style={{ background: level.color + "18", borderColor: level.color + "50" }}
                        >
                          <span className="text-base font-bold leading-none" style={{ color: level.color }}>
                            {group.total === 0 ? "✓" : group.total > 99 ? "99+" : group.total}
                          </span>
                          {group.total > 0 && (
                            <span className="text-[7px] mt-0.5" style={{ color: level.color + "99" }}>cigs</span>
                          )}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="text-sm font-semibold text-[#EAEAEA]">
                              {new Date(group.date + "T00:00:00").toLocaleDateString("en-US", {
                                weekday: "short", month: "short", day: "numeric", year: "numeric",
                              })}
                            </span>
                            {isToday && (
                              <span className="text-[9px] px-1.5 py-0.5 rounded-full bg-[#F5A623]/10 text-[#F5A623] border border-[#F5A623]/20">today</span>
                            )}
                          </div>
                          <div className="flex items-center gap-2 mt-1">
                            <span
                              className="text-[10px] px-1.5 py-0.5 rounded-md font-medium border"
                              style={{ color: level.color, background: level.color + "18", borderColor: level.color + "40" }}
                            >
                              {level.label}
                            </span>
                            <span className="text-[10px] text-[#7B8794]">{group.entries.length} log{group.entries.length !== 1 ? "s" : ""}</span>
                          </div>
                        </div>
                      </div>

                      {/* Right: chevron */}
                      <svg
                        width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#7B8794" strokeWidth="2"
                        className={`transition-transform duration-200 shrink-0 mt-1 ${isExpanded ? "rotate-180" : ""}`}
                      >
                        <path d="M6 9l6 6 6-6" />
                      </svg>
                    </div>

                    {/* Progress bar */}
                    <div className="mt-3">
                      <div className="flex items-center justify-between mb-1">
                        <span className="text-[10px] text-[#7B8794]">{level.msg}</span>
                        <span className="text-[10px]" style={{ color: level.color }}>{pct}%</span>
                      </div>
                      <div className="w-full h-1.5 bg-[#0F3460]/60 rounded-full overflow-hidden">
                        <div
                          className={`h-full rounded-full ${level.bar} transition-all duration-700`}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                      <div className="flex justify-between mt-0.5">
                        <span className="text-[9px] text-[#7B8794]/50">0</span>
                        <span className="text-[9px] text-[#7B8794]/50">{MAX_SAFE}+ cigs</span>
                      </div>
                    </div>
                  </button>

                  {/* Expanded detail */}
                  {isExpanded && (
                    <div className="border-t border-[#0F3460]/50 px-5 pb-4 pt-3">
                      <p className="text-[10px] text-[#7B8794] uppercase tracking-widest mb-3">
                        All logs — {group.date}
                      </p>
                      <div className="space-y-2">
                        {group.entries.map((entry, i) => {
                          const ec = entry.count === 0 ? "#10b981"
                            : entry.count <= 4 ? "#F5A623"
                            : entry.count <= 8 ? "#f97316"
                            : entry.count <= 11 ? "#E94560"
                            : "#ef4444";
                          return (
                            <div
                              key={entry.id}
                              className="flex items-start gap-3 p-3 rounded-xl bg-[#0F3460]/25 border border-[#0F3460]/40"
                            >
                              {/* Entry count badge */}
                              <div
                                className="w-9 h-9 rounded-lg flex flex-col items-center justify-center shrink-0 border"
                                style={{ background: ec + "18", borderColor: ec + "50" }}
                              >
                                <span className="text-sm font-bold leading-none" style={{ color: ec }}>
                                  {entry.count === 0 ? "✓" : entry.count > 9 ? "9+" : entry.count}
                                </span>
                              </div>
                              <div className="flex-1 min-w-0">
                                <div className="flex items-center justify-between gap-2 flex-wrap">
                                  <div className="flex items-center gap-1.5">
                                    <span className="text-xs font-semibold text-[#EAEAEA]">
                                      {entry.count === 0 ? "Smoke-free" : `${entry.count} cigarette${entry.count !== 1 ? "s" : ""}`}
                                    </span>
                                    <span className="text-[9px] bg-[#0F3460]/50 text-[#7B8794] px-1.5 py-0.5 rounded-md">
                                      #{i + 1}
                                    </span>
                                  </div>
                                  <span className="text-[9px] text-[#7B8794]/50">
                                    {new Date(entry.created_at).toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit" })}
                                  </span>
                                </div>
                                {entry.notes
                                  ? <p className="text-xs text-[#7B8794] mt-1 italic">"{entry.notes}"</p>
                                  : <p className="text-[10px] text-[#7B8794]/30 mt-0.5">no notes</p>}
                                {/* Per-entry mini progress */}
                                {entry.count > 0 && (
                                  <div className="mt-1.5 w-full h-1 bg-[#0F3460]/40 rounded-full overflow-hidden">
                                    <div
                                      className="h-full rounded-full"
                                      style={{
                                        width: `${Math.min(100, Math.round((entry.count / MAX_SAFE) * 100))}%`,
                                        background: ec,
                                        opacity: 0.7,
                                      }}
                                    />
                                  </div>
                                )}
                              </div>
                            </div>
                          );
                        })}
                      </div>

                      {/* Day summary footer */}
                      <div className="mt-3 pt-3 border-t border-[#0F3460]/40 flex items-center justify-between">
                        <div className="flex items-center gap-4 text-xs">
                          <span className="text-[#7B8794]">Total: <span className="font-semibold" style={{ color: level.color }}>{group.total}</span></span>
                          <span className="text-[#7B8794]">Logs: <span className="text-[#EAEAEA] font-semibold">{group.entries.length}</span></span>
                        </div>
                        {isOwnProfile && (
                          <button
                            onClick={() => { router.push("/"); }}
                            className="text-[11px] text-[#E94560] hover:text-[#c73652] transition-colors"
                          >
                            Add more →
                          </button>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {!isOwnProfile && (
          <p className="text-center text-[#7B8794] text-xs mt-8 pb-4">Public profile · Live data</p>
        )}
      </div>
    </main>
  );
}

export default function StatsPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen bg-[#1A1A2E] flex items-center justify-center">
        <div className="w-6 h-6 rounded-full border-2 border-[#0F3460] border-t-[#E94560] animate-spin" />
      </div>
    }>
      <StatsContent />
    </Suspense>
  );
}