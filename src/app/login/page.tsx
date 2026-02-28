"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { loginGoogle } from "@/lib/firebase";
import { onAuthStateChanged } from "firebase/auth";
import { auth } from "@/lib/firebase";

export default function LoginPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    const unsub = onAuthStateChanged(auth, (user) => {
      if (user) router.push("/");
    });
    return () => unsub();
  }, [router]);

  const handleLogin = async () => {
    setLoading(true);
    try {
      await loginGoogle();
    } catch (err) {
      console.error(err);
      setLoading(false);
    }
  };

  return (
    <main className="min-h-screen bg-[#1A1A2E] flex items-center justify-center px-4 overflow-hidden relative">

      {/* Background orbs */}
      <div className="absolute top-[-120px] left-[-80px] w-[420px] h-[420px] rounded-full bg-[#E94560]/10 blur-[100px] pointer-events-none" />
      <div className="absolute bottom-[-100px] right-[-60px] w-[360px] h-[360px] rounded-full bg-[#F5A623]/8 blur-[90px] pointer-events-none" />
      <div className="absolute top-[40%] left-[55%] w-[200px] h-[200px] rounded-full bg-[#0F3460]/60 blur-[60px] pointer-events-none" />

      {/* Subtle grid texture */}
      <div
        className="absolute inset-0 opacity-[0.03] pointer-events-none"
        style={{
          backgroundImage:
            "linear-gradient(#EAEAEA 1px, transparent 1px), linear-gradient(90deg, #EAEAEA 1px, transparent 1px)",
          backgroundSize: "48px 48px",
        }}
      />

      {/* Card */}
      <div
        className={`relative w-full max-w-[400px] transition-all duration-700 ease-out ${
          mounted ? "opacity-100 translate-y-0" : "opacity-0 translate-y-6"
        }`}
      >
        {/* Glow border */}
        <div className="absolute -inset-[1px] rounded-2xl bg-gradient-to-br from-[#E94560]/40 via-[#0F3460]/20 to-[#F5A623]/20 blur-[2px]" />

        <div className="relative bg-[#16213E]/90 backdrop-blur-xl rounded-2xl p-10 border border-[#0F3460]/60 shadow-2xl shadow-black/40">

          {/* Logo mark */}
          <div className="flex items-center gap-3 mb-10">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#E94560] to-[#F5A623] flex items-center justify-center shadow-lg shadow-[#E94560]/30">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" className="text-white">
                <path d="M3 14h14a1 1 0 0 1 1 1v2a1 1 0 0 1-1 1H3a1 1 0 0 1-1-1v-2a1 1 0 0 1 1-1Z" fill="currentColor" opacity="0.9" />
                <path d="M19 15.5c0-1.5 1.5-2 1.5-4s-1.5-2.5-1.5-4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
                <path d="M21.5 15.5c0-1.5 1.5-2 1.5-4s-1.5-2.5-1.5-4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" opacity="0.5" />
              </svg>
            </div>
            <span className="text-[#EAEAEA] text-lg font-semibold tracking-tight">cigrate</span>
          </div>

          {/* Heading */}
          <div className="mb-8">
            <h1 className="text-[#EAEAEA] text-2xl font-bold tracking-tight leading-tight mb-2">
              Track your journey
            </h1>
            <p className="text-[#7B8794] text-sm leading-relaxed">
              Sign in to start logging your progress and see how far you've come.
            </p>
          </div>

          {/* Divider with label */}
          <div className="flex items-center gap-3 mb-6">
            <div className="flex-1 h-px bg-[#0F3460]" />
            <span className="text-[#7B8794] text-xs tracking-widest uppercase">continue with</span>
            <div className="flex-1 h-px bg-[#0F3460]" />
          </div>

          {/* Google Button */}
          <button
            onClick={handleLogin}
            disabled={loading}
            className="group w-full flex items-center justify-center gap-3 px-5 py-3.5 rounded-xl border border-[#0F3460] bg-[#0F3460]/30 hover:bg-[#0F3460]/60 hover:border-[#E94560]/40 active:scale-[0.98] transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed focus:outline-none focus:ring-2 focus:ring-[#E94560]/40"
          >
            {loading ? (
              <div className="w-5 h-5 rounded-full border-2 border-[#7B8794] border-t-[#E94560] animate-spin" />
            ) : (
              <svg width="20" height="20" viewBox="0 0 24 24" className="shrink-0">
                <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4" />
                <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853" />
                <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l3.66-2.84z" fill="#FBBC05" />
                <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335" />
              </svg>
            )}
            <span className="text-[#EAEAEA] text-sm font-medium group-hover:text-white transition-colors">
              {loading ? "Signing in..." : "Sign in with Google"}
            </span>
          </button>

          {/* Footer note */}
          <p className="text-center text-[#7B8794] text-xs mt-6 leading-relaxed">
            By signing in, you agree to track your habits honestly.
            <br />
            Your data is{" "}
            <span className="text-[#F5A623]">yours only</span>.
          </p>
        </div>

        {/* Bottom accent line */}
        <div className="absolute -bottom-px left-1/2 -translate-x-1/2 w-1/2 h-px bg-gradient-to-r from-transparent via-[#E94560]/60 to-transparent" />
      </div>
    </main>
  );
}