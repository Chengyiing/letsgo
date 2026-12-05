"use client";

import { useEffect, useState } from "react";
import { Clock3, Loader2, RotateCcw, X } from "lucide-react";
import { Avatar } from "@/components/Avatar";
import { getCategory } from "@/lib/categories";
import { api } from "@/lib/client";
import { formatPlanTime } from "@/lib/time";
import type { SeenSwipe } from "@/lib/types";

export function SeenSheet({
  open,
  onClose,
  onRestored,
}: {
  open: boolean;
  onClose: () => void;
  onRestored: () => void;
}) {
  const [seen, setSeen] = useState<SeenSwipe[] | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setError(null);
    setSeen(null);
    api<{ seen: SeenSwipe[] }>("/api/swipe")
      .then((d) => setSeen(d.seen))
      .catch((err) =>
        setError(err instanceof Error ? err.message : "Couldn't load your history.")
      );
  }, [open]);

  if (!open) return null;

  async function restore(item: SeenSwipe) {
    if (busyId) return;
    setBusyId(item.activity.id);
    setError(null);
    try {
      await api(`/api/swipe/${item.activity.id}`, { method: "DELETE" });
      setSeen((prev) =>
        prev ? prev.filter((s) => s.activity.id !== item.activity.id) : prev
      );
      onRestored();
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn't bring it back.");
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="absolute inset-0 z-40 flex items-end justify-center bg-ink/35 p-3 backdrop-blur-[2px]">
      <button
        aria-label="Close"
        className="absolute inset-0 cursor-default"
        onClick={onClose}
      />
      <div className="relative flex max-h-[70%] w-full animate-fade-up flex-col overflow-hidden rounded-[26px] bg-white shadow-[0_30px_70px_-20px_rgba(0,0,0,0.45)]">
        <div className="flex items-start justify-between gap-3 px-5 pt-4">
          <div>
            <h3 className="text-[16px] font-extrabold tracking-[-0.02em]">
              Recently seen
            </h3>
            <p className="mt-0.5 text-[11px] leading-relaxed text-ink/45">
              The deck stays random — but a wrong swipe isn&apos;t forever.
            </p>
          </div>
          <button
            onClick={onClose}
            aria-label="Close"
            className="icon-btn h-8 w-8 shrink-0"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {error ? (
          <p className="mx-5 mt-3 rounded-xl bg-tartan/[0.06] px-3 py-2 text-[11px] font-medium text-tartan">
            {error}
          </p>
        ) : null}

        <div className="no-scrollbar mt-2 min-h-0 flex-1 overflow-y-auto px-3 pb-3">
          {seen === null && !error ? (
            <div className="flex h-32 items-center justify-center">
              <Loader2 className="h-5 w-5 animate-spin text-ink/30" />
            </div>
          ) : seen && seen.length === 0 ? (
            <div className="flex h-32 flex-col items-center justify-center gap-1 px-6 text-center">
              <Clock3 className="h-5 w-5 text-ink/25" />
              <p className="text-[12px] text-ink/45">
                Nothing here yet — swipe a few plans first.
              </p>
            </div>
          ) : (
            seen?.map((item) => {
              const cat = getCategory(item.activity.category);
              const ended =
                item.activity.status !== "open" ||
                item.activity.startsAt < Date.now();
              const busy = busyId === item.activity.id;
              const canRestore =
                !ended &&
                (item.direction === "left" ||
                  item.requestStatus === "pending");
              return (
                <div
                  key={item.activity.id}
                  className="flex items-center gap-2.5 rounded-2xl px-2 py-2.5"
                >
                  <Avatar
                    name={item.activity.host.name}
                    src={item.activity.host.photos[0]}
                    size={36}
                  />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[12px] font-bold">
                      {item.activity.title}
                    </p>
                    <p className="mt-0.5 truncate text-[10px] text-ink/40">
                      {cat.emoji} {formatPlanTime(item.activity)}
                    </p>
                  </div>
                  {canRestore ? (
                    <button
                      onClick={() => restore(item)}
                      disabled={busy}
                      className="flex shrink-0 items-center gap-1 rounded-full bg-cream px-2.5 py-1.5 text-[10px] font-bold text-ink/65 transition hover:bg-black/[0.06] disabled:opacity-50"
                    >
                      {busy ? (
                        <Loader2 className="h-3 w-3 animate-spin" />
                      ) : (
                        <RotateCcw className="h-3 w-3" />
                      )}
                      {item.direction === "left" ? "Bring back" : "Undo request"}
                    </button>
                  ) : (
                    <span className="shrink-0 rounded-full bg-cream px-2.5 py-1 text-[9.5px] font-bold uppercase tracking-[0.06em] text-ink/40">
                      {item.requestStatus === "accepted"
                        ? "Joined"
                        : item.requestStatus === "declined"
                          ? "Declined"
                          : ended
                            ? "Ended"
                            : "Full"}
                    </span>
                  )}
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
