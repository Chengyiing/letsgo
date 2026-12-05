"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Brand } from "@/components/Brand";
import { BottomNav } from "@/components/BottomNav";
import { api } from "@/lib/client";
import type { User } from "@/lib/types";

export default function AppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const router = useRouter();
  const [ready, setReady] = useState(false);
  const [pending, setPending] = useState(0);

  useEffect(() => {
    let alive = true;

    async function check() {
      try {
        const data = await api<{ user: User; pendingRequests: number }>(
          "/api/me"
        );
        if (!alive) return;
        if (!data.user.onboarded) {
          router.replace("/onboarding");
          return;
        }
        setPending(data.pendingRequests);
        setReady(true);
      } catch {
        if (alive) router.replace("/login");
      }
    }

    check();
    const timer = setInterval(check, 20_000);
    const onRefresh = () => check();
    window.addEventListener("letsgo:refresh", onRefresh);

    return () => {
      alive = false;
      clearInterval(timer);
      window.removeEventListener("letsgo:refresh", onRefresh);
    };
  }, [router]);

  return (
    <div className="relative flex min-h-[100dvh] items-center justify-center overflow-hidden bg-[#f2f1f3] md:py-8">
      <div className="pointer-events-none absolute -left-40 top-8 h-[420px] w-[420px] animate-drift rounded-full bg-[#FEDA75]/35 blur-[120px]" />
      <div className="pointer-events-none absolute -right-24 bottom-0 h-[460px] w-[460px] rounded-full bg-[#D62976]/15 blur-[130px]" />
      <div className="pointer-events-none absolute left-1/3 top-1/2 h-[300px] w-[300px] rounded-full bg-[#962FBF]/10 blur-[120px]" />

      <div className="relative flex h-[100dvh] w-full max-w-[440px] flex-col overflow-hidden bg-paper md:h-[min(900px,calc(100dvh-64px))] md:rounded-[40px] md:border md:border-white/80 md:shadow-[0_50px_120px_-40px_rgba(0,0,0,0.45)]">
        {ready ? (
          <>
            <main className="relative min-h-0 flex-1">{children}</main>
            <BottomNav pending={pending} />
          </>
        ) : (
          <div className="flex h-full flex-col items-center justify-center gap-5">
            <div className="animate-pulse">
              <Brand />
            </div>
            <div className="flex gap-1.5">
              <span className="typing-dot h-1.5 w-1.5 rounded-full bg-brand" />
              <span className="typing-dot h-1.5 w-1.5 rounded-full bg-brand" />
              <span className="typing-dot h-1.5 w-1.5 rounded-full bg-brand" />
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
