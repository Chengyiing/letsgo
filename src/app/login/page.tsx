"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { ArrowRight, Loader2, Zap } from "lucide-react";
import { Brand } from "@/components/Brand";
import { api } from "@/lib/client";
import type { User } from "@/lib/types";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState<"form" | "demo" | null>(null);

  useEffect(() => {
    api<{ user: User }>("/api/me")
      .then((d) =>
        router.replace(d.user.onboarded ? "/discover" : "/onboarding")
      )
      .catch(() => {});
  }, [router]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading("form");
    try {
      const data = await api<{ user: User }>("/api/auth/login", {
        method: "POST",
        body: JSON.stringify({ email, password }),
      });
      router.replace(data.user.onboarded ? "/discover" : "/onboarding");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn't sign you in.");
      setLoading(null);
    }
  }

  async function demo() {
    setError(null);
    setLoading("demo");
    try {
      const data = await api<{ user: User }>("/api/auth/demo", {
        method: "POST",
      });
      router.replace(data.user.onboarded ? "/discover" : "/onboarding");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Demo is unavailable.");
      setLoading(null);
    }
  }

  return (
    <div className="relative min-h-[100dvh] overflow-hidden bg-[#fbfafb]">
      <div className="pointer-events-none absolute -right-28 -top-28 h-[440px] w-[440px] rounded-full bg-[#FEDA75]/35 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-36 -left-24 h-[420px] w-[420px] rounded-full bg-[#D62976]/12 blur-3xl" />
      <div className="pointer-events-none absolute left-1/3 top-1/2 h-[320px] w-[320px] rounded-full bg-[#962FBF]/10 blur-3xl" />

      <div className="relative mx-auto flex min-h-[100dvh] w-full max-w-6xl flex-col lg:flex-row">
        <section className="hidden flex-1 flex-col justify-between px-12 py-10 lg:flex">
          <Brand />

          <div className="max-w-[500px] pb-6">
            <span className="chip">
              <span className="h-1.5 w-1.5 rounded-full bg-mint" />
              CMU-wide · less lonely, more plans
            </span>
            <h1 className="mt-5 text-[60px] font-black leading-[0.95] tracking-[-0.055em] text-ink">
              Good days
              <br />
              start <span className="ig-text">together.</span>
            </h1>
            <p className="mt-5 max-w-[430px] text-[15px] leading-relaxed text-ink/55">
              LetsGo turns “we should hang out” into actual plans. Swipe
              through lunch runs, study sessions, gym slots, campus shows and
              weekend trips — then show up, together.
            </p>

            <div className="pointer-events-none relative mt-9 h-[230px] max-w-[430px]">
              <div className="absolute left-0 top-0 -rotate-6">
                <div className="animate-float-slow">
                  <MiniPlan
                    emoji="🍜"
                    title="Lunch at Tartan Express"
                    meta="Today · 12:30 PM · 2 spots left"
                    soft="#FFEDF3"
                  />
                </div>
              </div>
              <div className="absolute right-0 top-[70px] rotate-3">
                <div
                  className="animate-float-slow"
                  style={{ animationDelay: "1.4s" }}
                >
                  <MiniPlan
                    emoji="📚"
                    title="15-213 cram at Hunt"
                    meta="Tonight · 3 spots left"
                    soft="#EEF0FF"
                  />
                </div>
              </div>
              <div className="absolute left-10 top-[150px] -rotate-2">
                <div
                  className="animate-float-slow"
                  style={{ animationDelay: "2.6s" }}
                >
                  <MiniPlan
                    emoji="🎻"
                    title="CMU Philharmonic at Kresge"
                    meta="Fri · 7:30 PM · 1 spot left"
                    soft="#F3EEFF"
                  />
                </div>
              </div>
            </div>
          </div>

          <p className="text-[11px] font-medium text-ink/35">
            Built for Tartans · CMU students only
          </p>
        </section>

        <section className="flex flex-1 items-center justify-center px-5 py-6 lg:max-w-[480px] lg:px-10 lg:py-8">
          <div className="w-full max-w-[400px]">
            <div className="mb-5 text-center lg:mb-8 lg:hidden">
              <Brand className="justify-center" />
              <h1 className="mt-4 text-[34px] font-black tracking-[-0.04em] lg:mt-6">
                Good days start <span className="ig-text">together.</span>
              </h1>
              <p className="mt-2 text-[13px] leading-relaxed text-ink/50">
                CMU&apos;s board of things to do — with people to do them with.
              </p>
            </div>

            <div className="glass rounded-[28px] p-5 shadow-[0_30px_80px_-40px_rgba(0,0,0,0.35)] lg:p-6">
              <h2 className="text-[26px] font-extrabold tracking-[-0.03em]">
                Welcome back
              </h2>
              <p className="mt-1 text-[13px] text-ink/50">
                Sign in with your CMU email.
              </p>

              <form onSubmit={submit} className="mt-4 space-y-3 lg:mt-5 lg:space-y-3.5">
                <div>
                  <label className="label" htmlFor="email">
                    Email
                  </label>
                  <input
                    id="email"
                    className="input"
                    type="email"
                    autoComplete="email"
                    required
                    placeholder="you@andrew.cmu.edu"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                  />
                </div>
                <div>
                  <label className="label" htmlFor="password">
                    Password
                  </label>
                  <input
                    id="password"
                    className="input"
                    type="password"
                    autoComplete="current-password"
                    required
                    placeholder="••••••••"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                  />
                </div>

                {error ? (
                  <p
                    role="alert"
                    className="rounded-xl border border-brand/15 bg-brand/[0.05] px-3 py-2 text-[12px] font-medium text-brand-deep"
                  >
                    {error}
                  </p>
                ) : null}

                <button
                  type="submit"
                  disabled={loading !== null}
                  className="btn btn-primary w-full py-3.5 text-[14px]"
                >
                  {loading === "form" ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : null}
                  Sign in
                  {loading === "form" ? null : (
                    <ArrowRight className="h-4 w-4" />
                  )}
                </button>
              </form>

              <div className="my-3 flex items-center gap-3 lg:my-4">
                <div className="h-px flex-1 bg-black/[0.07]" />
                <span className="text-[10px] font-bold uppercase tracking-[0.16em] text-ink/30">
                  or
                </span>
                <div className="h-px flex-1 bg-black/[0.07]" />
              </div>

              <button
                onClick={demo}
                disabled={loading !== null}
                className="btn btn-ink w-full py-3.5 text-[14px]"
              >
                {loading === "demo" ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Zap className="h-4 w-4" fill="currentColor" strokeWidth={0} />
                )}
                Explore the demo
              </button>
              <p className="mt-2 text-center text-[10.5px] text-ink/35">
                Pre-loaded with plans, requests and a live chat.
              </p>

              <p className="mt-4 text-center text-[12.5px] text-ink/50 lg:mt-5">
                New here?{" "}
                <Link href="/signup" className="font-bold text-brand">
                  Create an account
                </Link>
              </p>
            </div>

            <p className="mt-4 text-center text-[11px] leading-relaxed text-ink/35 lg:mt-5">
              CMU students only · Good days start together.
            </p>
          </div>
        </section>
      </div>
    </div>
  );
}

function MiniPlan({
  emoji,
  title,
  meta,
  soft,
}: {
  emoji: string;
  title: string;
  meta: string;
  soft: string;
}) {
  return (
    <div className="w-[250px] rounded-2xl border border-black/[0.05] bg-white p-3 shadow-[0_22px_44px_-26px_rgba(27,22,19,0.4)]">
      <div className="flex items-center gap-2.5">
        <div
          className="flex h-11 w-11 items-center justify-center rounded-xl text-[22px]"
          style={{ background: soft }}
        >
          {emoji}
        </div>
        <div className="min-w-0">
          <p className="truncate text-[12px] font-bold text-ink">{title}</p>
          <p className="mt-0.5 truncate text-[10.5px] text-ink/45">{meta}</p>
        </div>
      </div>
    </div>
  );
}
