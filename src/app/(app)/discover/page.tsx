"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { History } from "lucide-react";
import { Avatar } from "@/components/Avatar";
import { Brand } from "@/components/Brand";
import { SeenSheet } from "@/components/SeenSheet";
import { SwipeDeck } from "@/components/SwipeDeck";
import { CATEGORIES } from "@/lib/categories";
import { api } from "@/lib/client";
import type { Activity, User } from "@/lib/types";

export default function DiscoverPage() {
  const [me, setMe] = useState<User | null>(null);
  const [category, setCategory] = useState("all");
  const [activities, setActivities] = useState<Activity[]>([]);
  const [loading, setLoading] = useState(true);
  const [seenOpen, setSeenOpen] = useState(false);
  const [note, setNote] = useState<string | null>(null);

  useEffect(() => {
    api<{ user: User }>("/api/me")
      .then((d) => setMe(d.user))
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (!note) return;
    const t = setTimeout(() => setNote(null), 2600);
    return () => clearTimeout(t);
  }, [note]);

  const load = useCallback(async () => {
    setLoading(true);
    setActivities([]);
    try {
      const query = category === "all" ? "" : `?category=${category}`;
      const data = await api<{ activities: Activity[] }>(
        `/api/deck${query}`
      );
      setActivities(data.activities);
    } catch {
      // auth failures are handled by the app layout
    } finally {
      setLoading(false);
    }
  }, [category]);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <div className="relative flex h-full flex-col">
      <header className="flex shrink-0 items-center justify-between px-5 pt-5">
        <Brand />
        <div className="flex items-center gap-2">
          <span className="hidden rounded-full bg-white px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.12em] text-ink/45 ring-1 ring-black/[0.06] min-[380px]:inline-flex">
            CMU only
          </span>
          <button
            onClick={() => setSeenOpen(true)}
            aria-label="Recently seen plans"
            title="Recently seen"
            className="icon-btn h-9 w-9"
          >
            <History className="h-4 w-4" />
          </button>
          <Link href="/me" aria-label="Your profile">
            <Avatar
              name={me?.name ?? "?"}
              src={me?.photos[0] ?? null}
              size={34}
            />
          </Link>
        </div>
      </header>

      <div className="shrink-0 px-5 pt-3">
        <h1 className="text-[24px] font-extrabold leading-[1.1] tracking-[-0.035em]">
          What are we doing today?
        </h1>
        <p className="mt-1 text-[12px] text-ink/45">
          Swipe right on plans you want in on — lunch, study, gym, trips.
        </p>
      </div>

      <div className="no-scrollbar mt-3 flex shrink-0 gap-2 overflow-x-auto px-5 pb-1">
        <button
          onClick={() => setCategory("all")}
          className={`shrink-0 rounded-full px-3.5 py-1.5 text-[12px] font-semibold transition ${
            category === "all"
              ? "bg-ink text-white shadow-sm"
              : "border border-black/[0.08] bg-white text-ink/55 hover:text-ink"
          }`}
        >
          All plans
        </button>
        {CATEGORIES.map((cat) => (
          <button
            key={cat.id}
            onClick={() => setCategory(cat.id)}
            className={`shrink-0 rounded-full px-3.5 py-1.5 text-[12px] font-semibold transition ${
              category === cat.id
                ? "bg-ink text-white shadow-sm"
                : "border border-black/[0.08] bg-white text-ink/55 hover:text-ink"
            }`}
          >
            <span className="mr-1">{cat.emoji}</span>
            {cat.label}
          </button>
        ))}
      </div>

      <div className="min-h-0 flex-1 px-5 pb-1 pt-3">
        {loading ? (
          <DeckSkeleton />
        ) : (
          <SwipeDeck activities={activities} onRefresh={load} />
        )}
      </div>

      {note ? (
        <div className="pointer-events-none absolute inset-x-0 top-16 z-30 flex justify-center px-6">
          <div className="animate-fade-up rounded-full bg-ink/90 px-4 py-2 text-center text-[11.5px] font-medium text-white shadow-lg">
            {note}
          </div>
        </div>
      ) : null}

      <SeenSheet
        open={seenOpen}
        onClose={() => setSeenOpen(false)}
        onRestored={() => {
          setNote("Back in your deck.");
          load();
        }}
      />
    </div>
  );
}

function DeckSkeleton() {
  return (
    <div className="flex h-full flex-col">
      <div className="flex min-h-0 flex-1 animate-pulse flex-col overflow-hidden rounded-[30px] bg-white shadow-sm ring-1 ring-black/[0.04]">
        <div className="h-[38%] min-h-[138px] bg-cream" />
        <div className="flex flex-1 flex-col gap-3 p-4">
          <div className="flex items-center gap-2.5">
            <div className="h-[34px] w-[34px] rounded-full bg-cream" />
            <div className="space-y-1.5">
              <div className="h-2.5 w-24 rounded-full bg-cream" />
              <div className="h-2 w-32 rounded-full bg-cream/70" />
            </div>
          </div>
          <div className="mt-1 h-5 w-4/5 rounded-full bg-cream" />
          <div className="h-3 w-full rounded-full bg-cream/70" />
          <div className="h-3 w-2/3 rounded-full bg-cream/70" />
        </div>
      </div>
      <div className="flex shrink-0 items-center justify-center gap-5 pb-0.5 pt-4">
        <div className="h-[54px] w-[54px] animate-pulse rounded-full bg-cream" />
        <div className="h-11 w-11 animate-pulse rounded-full bg-cream" />
        <div className="h-[54px] w-[54px] animate-pulse rounded-full bg-cream" />
      </div>
    </div>
  );
}
