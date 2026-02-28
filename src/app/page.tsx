"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { onAuthStateChanged } from "firebase/auth";
import { auth, logout } from "@/lib/firebase";

type Entry = {
  id: string;
  uid: string;
  email: string;
  username: string;
  count: number;
  notes: string | null;
  smoked_at: string;
  created_at: string;
};

const todayStr = () => new Date().toISOString().split("T")[0];

export default function Dashboard() {
  const router = useRouter();
  const [user, setUser] = useState<{ uid: string; email: string; displayName: string } | null>(null);
  const [entries, setEntries] = useState<Entry[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [mounted, setMounted] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);
  const [form, setForm] = useState({ count: "", notes: "", smoked_at: todayStr() });

  useEffect(() => {
    setMounted(true);
    const unsub = onAuthStateChanged(auth, (u) => {
      if (!u) { router.push("/login"); return; }
      setUser({ uid: u.uid, email: u.email || "", displayName: u.displayName || u.email || "User" });
    });
    return () => unsub();
  }, [router]);

  useEffect(() => {
    if (user) fetchEntries();
  }, [user]);

  const getUsername = (email: string) =>
    email.split("@")[0].replace(/[^a-z0-9]/gi, "").toLowerCase();

  const fetchEntries = async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/crud?uid=${user?.uid}`);
      const json = await res.json();
      setEntries(json.data || []);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const resetForm = () => {
    setForm({ count: "", notes: "", smoked_at: todayStr() });
    setEditId(null);
    setShowForm(false);
  };

  const handleSubmit = async () => {
    if (!form.count || !form.smoked_at || !user) return;
    setSubmitting(true);
    const username = getUsername(user.email);
    const payload = {
      uid: user.uid,
      email: user.email,
      username,
      count: Number(form.count),
      notes: form.notes || null,
      smoked_at: form.smoked_at,
    };
    try {
      if (editId) {
        await fetch("/api/crud", {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ id: editId, ...payload }),
        });
      } else {
        await fetch("/api/crud", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
      }
      await fetchEntries();
      resetForm();
    } catch (e) {
      console.error(e);
    } finally {
      setSubmitting(false);
    }
  };

  const handleEdit = (entry: Entry) => {
    setForm({ count: String(entry.count), notes: entry.notes || "", smoked_at: entry.smoked_at });
    setEditId(entry.id);
    setShowForm(true);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleDelete = async (id: string) => {
    if (!user) return;
    await fetch(`/api/crud?id=${id}&uid=${user.uid}`, { method: "DELETE" });
    setDeleteId(null);
    await fetchEntries();
  };

  // ── Stats ──
  const today = todayStr();
  const hour = new Date().getHours();
  const greeting = hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening";

  // Always 0 when no entries
  const totalToday = entries.length === 0
    ? 0
    : entries.filter((e) => e.smoked_at === today).reduce((a, b) => a + b.count, 0);

  const totalWeek = entries.length === 0
    ? 0
    : (() => {
        const weekAgo = new Date();
        weekAgo.setDate(weekAgo.getDate() - 7);
        return entries
          .filter((e) => new Date(e.smoked_at + "T00:00:00") >= weekAgo)
          .reduce((a, b) => a + b.count, 0);
      })();

  // streak: consecutive days where count = 0 going back from today
  // Always 0 when no entries
  const streak = entries.length === 0
    ? 0
    : (() => {
        // build date → total map
        const map: Record<string, number> = {};
        entries.forEach((e) => { map[e.smoked_at] = (map[e.smoked_at] || 0) + e.count; });
        let s = 0;
        const d = new Date(today + "T00:00:00");
        while (true) {
          const key = d.toISOString().split("T")[0];
          // if day exists in log AND count === 0 → streak continues
          if (map[key] === 0) {
            s++;
            d.setDate(d.getDate() - 1);
          } else {
            // day not logged or count > 0 → break
            break;
          }
        }
        return s;
      })();

  const username = user ? getUsername(user.email) : "";

  const statCards = [
    {
      label: "Today",
      value: totalToday,
      unit: totalToday === 1 ? "cigarette" : "cigarettes",
      accent: totalToday === 0 ? "#10b981" : "#E94560",
      icon: (
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <circle cx="12" cy="12" r="10"/><path d="M12 8v4l3 3"/>
        </svg>
      ),
    },
    {
      label: "This week",
      value: totalWeek,
      unit: totalWeek === 1 ? "cigarette" : "cigarettes",
      accent: "#F5A623",
      icon: (
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/>
        </svg>
      ),
    },
    {
      label: "Smoke-free streak",
      value: streak,
      unit: streak === 1 ? "day" : "days",
      accent: "#60a5fa",
      icon: (
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"/>
        </svg>
      ),
    },
  ];

  return (
    <main className="min-h-screen bg-[#1A1A2E] text-[#EAEAEA] relative overflow-x-hidden">

      {/* Ambient */}
      <div className="fixed top-0 right-0 w-[500px] h-[500px] rounded-full bg-[#E94560]/6 blur-[120px] pointer-events-none" />
      <div className="fixed bottom-0 left-0 w-[400px] h-[400px] rounded-full bg-[#F5A623]/5 blur-[100px] pointer-events-none" />

      {/* Nav */}
      <nav className="sticky top-0 z-50 border-b border-[#0F3460]/60 bg-[#1A1A2E]/80 backdrop-blur-xl">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-[#E94560] to-[#F5A623] flex items-center justify-center shadow-lg shadow-[#E94560]/20">
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none">
                <path d="M3 14h14a1 1 0 0 1 1 1v2a1 1 0 0 1-1 1H3a1 1 0 0 1-1-1v-2a1 1 0 0 1 1-1Z" fill="white" />
                <path d="M19 15.5c0-1.5 1.5-2 1.5-4s-1.5-2.5-1.5-4" stroke="white" strokeWidth="1.5" strokeLinecap="round" />
              </svg>
            </div>
            <span className="font-semibold text-sm tracking-tight">cigrate</span>
          </div>
          <div className="flex items-center gap-1">
            <button
              onClick={() => router.push(`/stats?user=${username}`)}
              className="text-xs text-[#7B8794] hover:text-[#EAEAEA] transition-colors px-3 py-1.5 rounded-lg hover:bg-[#0F3460]/40 flex items-center gap-1.5"
            >
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M18 20V10M12 20V4M6 20v-6"/>
              </svg>
              Stats
            </button>
            <div className="w-px h-4 bg-[#0F3460]" />
            <button
              onClick={() => logout().then(() => router.push("/login"))}
              className="text-xs text-[#7B8794] hover:text-[#E94560] transition-colors px-3 py-1.5 rounded-lg hover:bg-[#0F3460]/40"
            >
              Sign out
            </button>
          </div>
        </div>
      </nav>

      <div className={`max-w-3xl mx-auto px-4 sm:px-6 py-8 transition-all duration-500 ${mounted ? "opacity-100 translate-y-0" : "opacity-0 translate-y-4"}`}>

        {/* Greeting */}
        <div className="mb-8">
          <p className="text-[#7B8794] text-xs uppercase tracking-widest mb-1">{greeting}</p>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">
            {user?.displayName?.split(" ")[0] || "there"}
            <span className="ml-2 text-[#7B8794] font-normal text-2xl">👋</span>
          </h1>
        </div>

        {/* Stat cards */}
        <div className="grid grid-cols-3 gap-3 mb-8">
          {statCards.map((s) => (
            <div key={s.label} className="bg-[#16213E]/80 border border-[#0F3460]/60 rounded-xl p-3 sm:p-4 relative overflow-hidden">
              <div className="absolute top-0 right-0 w-16 h-16 rounded-full blur-2xl opacity-15" style={{ background: s.accent }} />
              <div className="flex items-center gap-1.5 mb-2" style={{ color: s.accent }}>
                {s.icon}
                <span className="text-[10px] text-[#7B8794] truncate">{s.label}</span>
              </div>
              <p className="text-2xl sm:text-3xl font-bold leading-none" style={{ color: s.accent }}>
                {s.value}
              </p>
              <p className="text-[#7B8794] text-[10px] mt-1">{s.unit}</p>
            </div>
          ))}
        </div>

        {/* Form toggle */}
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-sm font-semibold text-[#EAEAEA]">Log Cigarettes</h2>
          <button
            onClick={() => { resetForm(); setShowForm(!showForm); }}
            className="flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-lg bg-[#E94560]/10 hover:bg-[#E94560]/20 text-[#E94560] border border-[#E94560]/20 hover:border-[#E94560]/40 transition-all active:scale-95"
          >
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
              {showForm && !editId ? <path d="M18 6L6 18M6 6l12 12" /> : <path d="M12 5v14M5 12h14" />}
            </svg>
            {showForm && !editId ? "Cancel" : "New log"}
          </button>
        </div>

        {/* Form */}
        {showForm && (
          <div className="mb-6 bg-[#16213E]/80 border border-[#0F3460]/80 rounded-2xl p-5 relative overflow-hidden">
            <div className="absolute top-0 left-0 w-full h-px bg-gradient-to-r from-transparent via-[#E94560]/40 to-transparent" />
            <p className="text-[10px] text-[#7B8794] uppercase tracking-widest mb-4">
              {editId ? "Edit entry" : "New entry"}
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-4">
              <div>
                <label className="text-xs text-[#7B8794] block mb-1.5">
                  Cigarettes smoked <span className="text-[#E94560]">*</span>
                </label>
                <input
                  type="number"
                  min="0"
                  placeholder="0"
                  value={form.count}
                  onChange={(e) => setForm({ ...form, count: e.target.value })}
                  className="w-full bg-[#0F3460]/40 border border-[#0F3460] hover:border-[#0F3460]/80 focus:border-[#E94560]/50 rounded-lg px-4 py-2.5 text-sm text-[#EAEAEA] placeholder-[#7B8794]/60 outline-none transition-colors"
                />
              </div>
              <div>
                <label className="text-xs text-[#7B8794] block mb-1.5">
                  Date <span className="text-[#E94560]">*</span>
                </label>
                <input
                  type="date"
                  value={form.smoked_at}
                  onChange={(e) => setForm({ ...form, smoked_at: e.target.value })}
                  className="w-full bg-[#0F3460]/40 border border-[#0F3460] hover:border-[#0F3460]/80 focus:border-[#E94560]/50 rounded-lg px-4 py-2.5 text-sm text-[#EAEAEA] outline-none transition-colors"
                />
              </div>
            </div>
            <div className="mb-5">
              <label className="text-xs text-[#7B8794] block mb-1.5">
                Notes / trigger <span className="text-[#7B8794]/50">(optional)</span>
              </label>
              <textarea
                rows={2}
                placeholder="stress, coffee, after meal..."
                value={form.notes}
                onChange={(e) => setForm({ ...form, notes: e.target.value })}
                className="w-full bg-[#0F3460]/40 border border-[#0F3460] hover:border-[#0F3460]/80 focus:border-[#E94560]/50 rounded-lg px-4 py-2.5 text-sm text-[#EAEAEA] placeholder-[#7B8794]/60 outline-none transition-colors resize-none"
              />
            </div>
            <div className="flex gap-3">
              <button
                onClick={handleSubmit}
                disabled={submitting || !form.count || !form.smoked_at}
                className="flex items-center gap-2 px-5 py-2.5 rounded-lg bg-gradient-to-r from-[#E94560] to-[#c73652] text-white text-sm font-medium hover:opacity-90 active:scale-[0.98] transition-all disabled:opacity-40 disabled:cursor-not-allowed shadow-lg shadow-[#E94560]/20"
              >
                {submitting && (
                  <div className="w-3.5 h-3.5 rounded-full border-2 border-white/30 border-t-white animate-spin" />
                )}
                {editId ? "Save changes" : "Add entry"}
              </button>
              <button
                onClick={resetForm}
                className="px-4 py-2.5 rounded-lg border border-[#0F3460] text-[#7B8794] text-sm hover:text-[#EAEAEA] hover:border-[#0F3460]/80 transition-all"
              >
                Cancel
              </button>
            </div>
          </div>
        )}

        {/* Entries */}
        {loading ? (
          <div className="space-y-3">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-16 rounded-xl bg-[#16213E]/60 animate-pulse border border-[#0F3460]/30" />
            ))}
          </div>
        ) : entries.length === 0 ? (
          <div className="text-center py-16 border border-dashed border-[#0F3460]/60 rounded-2xl">
            <div className="w-12 h-12 rounded-2xl bg-[#0F3460]/40 border border-[#0F3460]/60 flex items-center justify-center mx-auto mb-4">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#7B8794" strokeWidth="1.5">
                <path d="M3 14h14a1 1 0 0 1 1 1v2a1 1 0 0 1-1 1H3a1 1 0 0 1-1-1v-2a1 1 0 0 1 1-1Z" />
                <path d="M19 15.5c0-1.5 1.5-2 1.5-4s-1.5-2.5-1.5-4" strokeLinecap="round" />
              </svg>
            </div>
            <p className="text-[#EAEAEA] text-sm font-medium mb-1">No logs yet</p>
            <p className="text-[#7B8794] text-xs">Hit "New log" to start tracking your cigarettes.</p>
          </div>
        ) : (
          <div className="space-y-2">
            {entries.map((entry) => {
              const isToday = entry.smoked_at === today;
              const countColor =
                entry.count === 0 ? "#10b981"
                : entry.count <= 4 ? "#F5A623"
                : entry.count <= 8 ? "#f97316"
                : "#E94560";

              return (
                <div
                  key={entry.id}
                  className="group flex items-center gap-4 bg-[#16213E]/60 hover:bg-[#16213E]/90 border border-[#0F3460]/40 hover:border-[#0F3460]/80 rounded-xl px-4 py-3.5 transition-all"
                >
                  {/* Count badge */}
                  <div
                    className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0 text-sm font-bold border"
                    style={{ borderColor: countColor + "40", background: countColor + "15", color: countColor }}
                  >
                    {entry.count === 0 ? "✓" : entry.count > 9 ? "9+" : entry.count}
                  </div>

                  {/* Info */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-sm font-medium text-[#EAEAEA]">
                        {new Date(entry.smoked_at + "T00:00:00").toLocaleDateString("en-US", {
                          weekday: "short", month: "short", day: "numeric",
                        })}
                      </span>
                      {isToday && (
                        <span className="text-[9px] px-1.5 py-0.5 rounded-md bg-[#E94560]/10 text-[#E94560] border border-[#E94560]/20 font-medium">today</span>
                      )}
                      {entry.count === 0 && (
                        <span className="text-[9px] px-1.5 py-0.5 rounded-md bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 font-medium">smoke-free</span>
                      )}
                    </div>
                    {entry.notes && (
                      <p className="text-xs text-[#7B8794] truncate mt-0.5 italic">"{entry.notes}"</p>
                    )}
                  </div>

                  {/* Actions — visible on hover */}
                  <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity shrink-0">
                    <button
                      onClick={() => handleEdit(entry)}
                      className="p-2 rounded-lg hover:bg-[#0F3460]/60 text-[#7B8794] hover:text-[#EAEAEA] transition-all"
                      title="Edit"
                    >
                      <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
                        <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" />
                      </svg>
                    </button>
                    <button
                      onClick={() => setDeleteId(entry.id)}
                      className="p-2 rounded-lg hover:bg-[#E94560]/10 text-[#7B8794] hover:text-[#E94560] transition-all"
                      title="Delete"
                    >
                      <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <polyline points="3 6 5 6 21 6" />
                        <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" />
                        <path d="M10 11v6M14 11v6M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2" />
                      </svg>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Delete modal */}
      {deleteId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center px-4 bg-black/60 backdrop-blur-sm">
          <div className="bg-[#16213E] border border-[#0F3460] rounded-2xl p-6 w-full max-w-sm shadow-2xl">
            <div className="w-10 h-10 rounded-xl bg-[#E94560]/10 border border-[#E94560]/20 flex items-center justify-center mb-4">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#E94560" strokeWidth="2">
                <polyline points="3 6 5 6 21 6" />
                <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" />
              </svg>
            </div>
            <h3 className="text-[#EAEAEA] font-semibold mb-1">Delete this entry?</h3>
            <p className="text-[#7B8794] text-sm mb-6">This cannot be undone.</p>
            <div className="flex gap-3">
              <button
                onClick={() => handleDelete(deleteId)}
                className="flex-1 py-2.5 rounded-lg bg-[#E94560] hover:bg-[#c73652] text-white text-sm font-medium transition-colors"
              >
                Delete
              </button>
              <button
                onClick={() => setDeleteId(null)}
                className="flex-1 py-2.5 rounded-lg border border-[#0F3460] text-[#7B8794] hover:text-[#EAEAEA] text-sm transition-colors"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}