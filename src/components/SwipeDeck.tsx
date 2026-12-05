"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import type { PointerEvent as ReactPointerEvent } from "react";
import { Info, RotateCcw, ThumbsUp, X } from "lucide-react";
import { ActivityCard } from "@/components/ActivityCard";
import { MatchModal } from "@/components/MatchModal";
import { api } from "@/lib/client";
import type { Activity } from "@/lib/types";

type SwipeResponse = {
  ok: boolean;
  matched: boolean;
  chatId?: string | null;
  requested?: boolean;
  full?: boolean;
  already?: boolean;
};

export function SwipeDeck({
  activities,
  onRefresh,
}: {
  activities: Activity[];
  onRefresh: () => void;
}) {
  const [list, setList] = useState<Activity[]>(activities);
  const [dx, setDx] = useState(0);
  const [dy, setDy] = useState(0);
  const [dragging, setDragging] = useState(false);
  const [leaving, setLeaving] = useState<"left" | "right" | null>(null);
  const [busy, setBusy] = useState(false);
  const [toast, setToast] = useState<{ text: string; undo?: boolean } | null>(
    null
  );
  const [lastUndo, setLastUndo] = useState<Activity | null>(null);
  const [match, setMatch] = useState<{
    activity: Activity;
    chatId: string;
  } | null>(null);
  const startRef = useRef<{ x: number; y: number } | null>(null);
  const busyRef = useRef(false);
  const listRef = useRef<Activity[]>(activities);

  useEffect(() => {
    setList(activities);
    listRef.current = activities;
  }, [activities]);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 2600);
    return () => clearTimeout(t);
  }, [toast]);

  const top = list[0];

  const swipe = useCallback(async (dir: "left" | "right") => {
    if (busyRef.current) return;
    const card = listRef.current[0];
    if (!card) return;

    busyRef.current = true;
    setBusy(true);
    setDragging(false);
    setLeaving(dir);
    setDx(dir === "right" ? 660 : -660);
    setDy(14);

    try {
      const res = await api<SwipeResponse>("/api/swipe", {
        method: "POST",
        body: JSON.stringify({ activityId: card.id, direction: dir }),
      });
      if (res.matched && res.chatId) {
        setMatch({ activity: card, chatId: res.chatId });
        setLastUndo(null);
      } else if (res.requested) {
        setToast({
          text: "Request sent — you'll hear back if they're in.",
          undo: true,
        });
        setLastUndo(card);
      } else if (res.full) {
        setToast({ text: "That one just filled up. Next!" });
        setLastUndo(null);
      } else if (dir === "left") {
        setLastUndo(card);
      }
    } catch (err) {
      setToast({
        text: err instanceof Error ? err.message : "Couldn't save that swipe.",
      });
    }

    setTimeout(() => {
      setList((prev) => {
        const nextList = prev.slice(1);
        listRef.current = nextList;
        return nextList;
      });
      setDx(0);
      setDy(0);
      setLeaving(null);
      setBusy(false);
      busyRef.current = false;
    }, 260);
  }, []);

  const undo = useCallback(async () => {
    const card = lastUndo;
    if (!card || busyRef.current) return;
    busyRef.current = true;
    setBusy(true);
    try {
      const res = await api<{ ok: boolean; leftPlan?: boolean }>(
        `/api/swipe/${card.id}`,
        { method: "DELETE" }
      );
      setList((prev) => {
        const next = [card, ...prev.filter((a) => a.id !== card.id)];
        listRef.current = next;
        return next;
      });
      setLastUndo(null);
      setToast({
        text: res.leftPlan
          ? "Left the plan — it's back in your deck."
          : "Brought it back.",
      });
    } catch (err) {
      setToast({
        text: err instanceof Error ? err.message : "Couldn't undo that.",
      });
    } finally {
      busyRef.current = false;
      setBusy(false);
    }
  }, [lastUndo]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (match) return;
      if (e.key === "ArrowLeft") {
        e.preventDefault();
        swipe("left");
      } else if (e.key === "ArrowRight") {
        e.preventDefault();
        swipe("right");
      } else if (e.key === "z" || e.key === "Z") {
        e.preventDefault();
        undo();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [swipe, undo, match]);

  const onPointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (busy || !top) return;
    startRef.current = { x: e.clientX, y: e.clientY };
    setDragging(true);
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const onPointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (!startRef.current) return;
    setDx(e.clientX - startRef.current.x);
    setDy(e.clientY - startRef.current.y);
  };

  const release = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (!startRef.current) return;
    const x = e.clientX - startRef.current.x;
    startRef.current = null;
    setDragging(false);
    if (x > 110) {
      swipe("right");
    } else if (x < -110) {
      swipe("left");
    } else {
      setDx(0);
      setDy(0);
    }
  };

  const cancel = () => {
    startRef.current = null;
    setDragging(false);
    setDx(0);
    setDy(0);
  };

  return (
    <div className="relative flex h-full flex-col">
      {toast ? (
        <div className="pointer-events-none absolute inset-x-0 top-2 z-50 flex justify-center px-4">
          <div
            className={`animate-fade-up flex max-w-full items-center gap-2 rounded-full bg-ink/90 py-2 text-center text-[11.5px] font-medium text-white shadow-lg ${
              toast.undo && lastUndo ? "pl-4 pr-1.5" : "px-4"
            }`}
          >
            <span>{toast.text}</span>
            {toast.undo && lastUndo ? (
              <button
                onClick={undo}
                disabled={busy}
                className="pointer-events-auto rounded-full bg-white/20 px-2.5 py-1 text-[10.5px] font-bold text-white transition hover:bg-white/30 disabled:opacity-50"
              >
                Undo
              </button>
            ) : null}
          </div>
        </div>
      ) : null}

      <div className="relative min-h-0 flex-1">
        {list.length === 0 ? (
          <div className="flex h-full flex-col items-center justify-center rounded-[30px] border border-dashed border-black/10 bg-white/60 px-8 text-center">
            <div className="text-5xl">🎈</div>
            <h3 className="mt-4 text-lg font-extrabold tracking-tight">
              You&apos;re all caught up
            </h3>
            <p className="mt-1 text-[12.5px] leading-relaxed text-ink/50">
              New plans drop all day. Post one and let people come to you.
            </p>
            <div className="mt-4 flex gap-2">
              <button
                onClick={onRefresh}
                className="btn btn-ghost px-4 py-2.5 text-[12px]"
              >
                Refresh
              </button>
              <Link
                href="/create"
                className="btn btn-primary px-4 py-2.5 text-[12px]"
              >
                Post a plan
              </Link>
            </div>
          </div>
        ) : (
          <>
            {list[1] ? (
              <div className="pointer-events-none absolute inset-x-2 bottom-0 top-2 overflow-hidden rounded-[30px] opacity-60">
                <div className="h-full w-full scale-[0.95]">
                  <ActivityCard activity={list[1]} />
                </div>
              </div>
            ) : null}

            <div
              className="absolute inset-0 select-none touch-none active:cursor-grabbing"
              style={{
                transform: `translate(${dx}px, ${dy * 0.35}px) rotate(${dx / 24}deg)`,
                transition: dragging
                  ? "none"
                  : "transform 300ms cubic-bezier(.22,1,.36,1), opacity 260ms ease",
                opacity: leaving ? 0 : 1,
                zIndex: 10,
              }}
              onPointerDown={onPointerDown}
              onPointerMove={onPointerMove}
              onPointerUp={release}
              onPointerCancel={cancel}
            >
              <ActivityCard activity={top} />

              <div
                className="pointer-events-none absolute left-5 top-6 -rotate-12 rounded-xl border-[3px] border-mint bg-white/25 px-3 py-1 text-[18px] font-black tracking-[0.08em] text-mint backdrop-blur-[2px]"
                style={{ opacity: Math.max(0, Math.min(1, dx / 90)) }}
              >
                LET&apos;S GO
              </div>
              <div
                className="pointer-events-none absolute right-5 top-6 rotate-12 rounded-xl border-[3px] border-ink/40 bg-white/25 px-3 py-1 text-[18px] font-black tracking-[0.08em] text-ink/50 backdrop-blur-[2px]"
                style={{ opacity: Math.max(0, Math.min(1, -dx / 90)) }}
              >
                PASS
              </div>
            </div>
          </>
        )}
      </div>

      <div className="flex shrink-0 items-center justify-center gap-5 pb-0.5 pt-4">
        <button
          aria-label="Pass"
          title="Pass (←)"
          onClick={() => swipe("left")}
          disabled={!top || busy}
          className="flex h-[54px] w-[54px] items-center justify-center rounded-full border border-black/[0.08] bg-white text-ink/55 shadow-[0_12px_22px_-14px_rgba(27,22,19,0.55)] transition hover:text-ink active:scale-95 disabled:opacity-40"
        >
          <X className="h-6 w-6" strokeWidth={2.4} />
        </button>
        <button
          aria-label="Undo last swipe"
          title="Undo (Z)"
          onClick={undo}
          disabled={!lastUndo || busy}
          className="flex h-11 w-11 items-center justify-center rounded-full border border-black/[0.08] bg-white text-ink/45 shadow-sm transition hover:text-ink active:scale-95 disabled:opacity-35"
        >
          <RotateCcw className="h-[18px] w-[18px]" strokeWidth={2.2} />
        </button>
        <Link
          href={top ? `/activity/${top.id}` : "/discover"}
          aria-label="Plan details"
          title="Details"
          className={`flex h-11 w-11 items-center justify-center rounded-full border border-black/[0.08] bg-white text-ink/50 shadow-sm transition hover:text-ink ${
            top ? "" : "pointer-events-none opacity-40"
          }`}
        >
          <Info className="h-5 w-5" strokeWidth={2.2} />
        </Link>
        <button
          aria-label="I'm in"
          title="I'm in (→)"
          onClick={() => swipe("right")}
          disabled={!top || busy}
          className="flex h-[54px] w-[54px] items-center justify-center rounded-full bg-brand text-white shadow-[0_16px_26px_-12px_rgba(20,20,22,0.7)] transition hover:bg-brand-deep active:scale-95 disabled:opacity-40"
        >
          <ThumbsUp className="h-6 w-6" strokeWidth={2.2} />
        </button>
      </div>
      <p className="hidden pb-0.5 text-center text-[10px] font-medium text-ink/30 md:block">
        Drag · ← → keys · Z to undo
      </p>

      {match ? (
        <MatchModal
          activity={match.activity}
          chatId={match.chatId}
          onClose={() => setMatch(null)}
        />
      ) : null}
    </div>
  );
}
