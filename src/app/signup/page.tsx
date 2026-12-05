"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { ArrowRight, Loader2 } from "lucide-react";
import { AuthShell } from "@/components/AuthShell";
import { api } from "@/lib/client";
import type { User } from "@/lib/types";

const CMU_EMAIL = /^[a-z0-9._%+-]+@(andrew\.)?cmu\.edu$/i;

export default function SignupPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    api<{ user: User }>("/api/me")
      .then((d) =>
        router.replace(d.user.onboarded ? "/discover" : "/onboarding")
      )
      .catch(() => {});
  }, [router]);

  const hasEmail = email.length > 0;
  const validDomain = CMU_EMAIL.test(email);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (!validDomain) {
      setError("Use your CMU email — @andrew.cmu.edu or @cmu.edu.");
      return;
    }
    setLoading(true);
    try {
      await api<{ user: User }>("/api/auth/signup", {
        method: "POST",
        body: JSON.stringify({ email, password }),
      });
      router.replace("/onboarding");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Couldn't create your account."
      );
      setLoading(false);
    }
  }

  return (
    <AuthShell>
      <div className="rounded-[28px] border border-black/[0.06] bg-white/95 p-6 shadow-[0_30px_70px_-40px_rgba(15,27,51,0.45)]">
        <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-brand">
          Step 1 of 2
        </p>
        <h1 className="mt-2 text-[27px] font-extrabold tracking-[-0.03em]">
          Join LetsGo
        </h1>
        <p className="mt-1 text-[13px] text-ink/50">
          Your next good day starts here.
        </p>

        <form onSubmit={submit} className="mt-5 space-y-3.5">
          <div>
            <label className="label" htmlFor="email">
              CMU email
            </label>
            <input
              id="email"
              className={`input ${
                hasEmail && !validDomain ? "border-brand/50" : ""
              }`}
              type="email"
              autoComplete="email"
              required
              placeholder="you@andrew.cmu.edu"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
            {hasEmail ? (
              <p
                className={`mt-1.5 text-[11px] font-medium ${
                  validDomain ? "text-mint" : "text-brand-deep"
                }`}
              >
                {validDomain
                  ? "Looks like a Tartan ✓"
                  : "Must end in @andrew.cmu.edu or @cmu.edu"}
              </p>
            ) : (
              <p className="mt-1.5 text-[11px] text-ink/35">
                We keep the square CMU-only.
              </p>
            )}
          </div>

          <div>
            <label className="label" htmlFor="password">
              Password
            </label>
            <input
              id="password"
              className="input"
              type="password"
              autoComplete="new-password"
              required
              minLength={6}
              placeholder="At least 6 characters"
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
            disabled={loading}
            className="btn btn-primary w-full py-3.5 text-[14px]"
          >
            {loading ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : null}
            Continue
            {loading ? null : <ArrowRight className="h-4 w-4" />}
          </button>
        </form>

        <p className="mt-5 text-center text-[12.5px] text-ink/50">
          Already have an account?{" "}
          <Link href="/login" className="font-bold text-brand">
            Sign in
          </Link>
        </p>
      </div>
    </AuthShell>
  );
}
