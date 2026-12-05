"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  CalendarRange,
  Clock3,
  HelpCircle,
  Loader2,
  LockKeyhole,
  MapPin,
  Minus,
  Plus,
  Timer,
  Users,
  Zap,
} from "lucide-react";
import { PhotoUpload } from "@/components/PhotoUpload";
import { CATEGORIES, getCategory } from "@/lib/categories";
import { api } from "@/lib/client";
import { formatClock, formatPlanTime } from "@/lib/time";
import type { Activity, Audience, TimeMode } from "@/lib/types";

const LOCATIONS = [
  "Hunt Library",
  "Gates Hillman",
  "Tepper Quad",
  "CUC",
  "Wiegand Gym",
  "Forbes Ave",
  "Kresge Auditorium",
  "Off campus",
];

const AUDIENCES: Array<{ value: Audience; label: string; hint: string }> = [
  { value: "everyone", label: "Everyone", hint: "Any Tartan" },
  { value: "undergrad", label: "Undergrad", hint: "Bachelor's" },
  { value: "grad", label: "Grad", hint: "Master's / PhD" },
];

const TIME_MODES: Array<{
  value: TimeMode;
  label: string;
  icon: typeof Clock3;
}> = [
  { value: "exact", label: "Exact", icon: Clock3 },
  { value: "flexible", label: "Flexible", icon: Timer },
  { value: "range", label: "Dates", icon: CalendarRange },
  { value: "tbd", label: "TBD", icon: HelpCircle },
];

const FLEX_OPTIONS = [
  { value: 30, label: "±30m" },
  { value: 60, label: "±1h" },
  { value: 1440, label: "±1 day" },
];

const MIN_TIME = 8 * 60;
const MAX_TIME = 23 * 60 + 30;

function pad(n: number) {
  return String(n).padStart(2, "0");
}

function dayStart(offset: number): Date {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() + offset);
  return d;
}

function atTime(offset: number, minutes: number): number {
  const d = dayStart(offset);
  d.setMinutes(minutes);
  return d.getTime();
}

function toIso(d: Date): string {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

function fromIso(value: string, hour: number): number {
  const [y, m, d] = value.split("-").map(Number);
  return new Date(y, m - 1, d, hour, 0, 0, 0).getTime();
}

function dayLabel(offset: number): string {
  if (offset === 0) return "Today";
  if (offset === 1) return "Tomorrow";
  return dayStart(offset).toLocaleDateString("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
  });
}

export default function CreatePage() {
  const router = useRouter();
  const [category, setCategory] = useState("food");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [location, setLocation] = useState("");
  const [photos, setPhotos] = useState<string[]>([]);
  const [audience, setAudience] = useState<Audience>("everyone");
  const [timeMode, setTimeMode] = useState<TimeMode>("exact");
  const [dayOffset, setDayOffset] = useState(0);
  const [minutes, setMinutes] = useState(18 * 60 + 30);
  const [flexMinutes, setFlexMinutes] = useState(60);
  const [rangeStart, setRangeStart] = useState(() => toIso(dayStart(7)));
  const [rangeEnd, setRangeEnd] = useState(() => toIso(dayStart(9)));
  const [capacity, setCapacity] = useState(2);
  const [autoAccept, setAutoAccept] = useState(true);
  const [hideMembers, setHideMembers] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [created, setCreated] = useState<Activity | null>(null);

  function pickCategory(id: string) {
    setCategory(id);
    if (id === "travel" && (timeMode === "exact" || timeMode === "flexible")) {
      setTimeMode("range");
    }
  }

  function useNow() {
    const d = new Date(Date.now() + 30 * 60_000);
    d.setMinutes(Math.ceil(d.getMinutes() / 30) * 30, 0, 0);
    setTimeMode("exact");
    setDayOffset(0);
    setMinutes(
      Math.min(MAX_TIME, Math.max(MIN_TIME, d.getHours() * 60 + d.getMinutes()))
    );
  }

  function buildTime(): { startsAt: number; endsAt: number | null } | null {
    if (timeMode === "range") {
      if (!rangeStart || !rangeEnd) return null;
      const start = fromIso(rangeStart, 9);
      const end = fromIso(rangeEnd, 18);
      if (end <= start) return null;
      return { startsAt: start, endsAt: end };
    }
    if (timeMode === "tbd") {
      return { startsAt: atTime(10, 18 * 60), endsAt: null };
    }
    return { startsAt: atTime(dayOffset, minutes), endsAt: null };
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (!title.trim()) {
      setError("Give your plan a title.");
      return;
    }
    if (!location.trim()) {
      setError("Add a meeting spot so people know where to go.");
      return;
    }
    const time = buildTime();
    if (!time) {
      setError("Pick an end date after the start date.");
      return;
    }
    if (timeMode !== "tbd" && time.startsAt < Date.now() - 60_000) {
      setError("That time already passed — pick a later slot or tap Now.");
      return;
    }
    setSaving(true);
    try {
      const data = await api<{ activity: Activity }>("/api/activities", {
        method: "POST",
        body: JSON.stringify({
          title: title.trim(),
          category,
          description,
          location,
          photos,
          audience,
          timeMode,
          flexMinutes: timeMode === "flexible" ? flexMinutes : 0,
          startsAt: time.startsAt,
          endsAt: time.endsAt,
          capacity,
          autoAccept,
          hideMembers,
        }),
      });
      setCreated(data.activity);
      window.dispatchEvent(new Event("letsgo:refresh"));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn't post your plan.");
      setSaving(false);
    }
  }

  if (created) {
    const cat = getCategory(created.category);
    return (
      <div className="flex h-full flex-col items-center justify-center px-5">
        <div className="w-full animate-pop-in rounded-[28px] border border-black/[0.06] bg-white p-6 text-center shadow-[0_30px_60px_-40px_rgba(15,27,51,0.45)]">
          <div
            className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl text-3xl"
            style={{ background: cat.soft }}
          >
            {cat.emoji}
          </div>
          <p className="mt-4 text-[10px] font-bold uppercase tracking-[0.2em] text-brand">
            You&apos;re live
          </p>
          <h2 className="mt-1 text-[24px] font-extrabold leading-tight tracking-[-0.03em]">
            {created.title}
          </h2>
          <p className="mt-2 text-[12.5px] font-medium text-ink/50">
            {formatPlanTime(created)} · {created.location}
          </p>
          <p className="mt-3 text-[12.5px] leading-relaxed text-ink/45">
            {created.capacity > 1
              ? "Your group chat is already open. Everyone who joins lands in it automatically."
              : "People can swipe right to join — you can accept requests in Chats."}
          </p>
          <div className="mt-5 flex gap-2">
            <Link
              href="/me"
              className="btn btn-ghost flex-1 py-3 text-[13px]"
            >
              View my plans
            </Link>
            <button
              onClick={() => router.replace("/discover")}
              className="btn btn-primary flex-1 py-3 text-[13px]"
            >
              Back to swiping
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="no-scrollbar h-full overflow-y-auto pb-8">
      <header className="sticky top-0 z-20 flex items-center gap-3 border-b border-black/[0.04] bg-paper/90 px-5 py-3 backdrop-blur-xl">
        <button
          onClick={() => router.back()}
          aria-label="Go back"
          className="icon-btn h-9 w-9"
        >
          <ArrowLeft className="h-4 w-4" />
        </button>
        <div>
          <h1 className="text-[17px] font-extrabold tracking-[-0.02em]">
            New plan
          </h1>
          <p className="text-[10.5px] font-medium text-ink/40">
            Open a seat at your table
          </p>
        </div>
      </header>

      <form onSubmit={submit} className="space-y-3 px-5 pt-4">
        <section className="rounded-3xl border border-black/[0.05] bg-white p-4">
          <span className="label">What kind of plan?</span>
          <div className="grid grid-cols-4 gap-2">
            {CATEGORIES.map((c) => {
              const active = category === c.id;
              return (
                <button
                  type="button"
                  key={c.id}
                  onClick={() => pickCategory(c.id)}
                  style={
                    active
                      ? {
                          background: c.soft,
                          boxShadow: `inset 0 0 0 1.5px ${c.color}`,
                        }
                      : undefined
                  }
                  className="flex flex-col items-start gap-1 rounded-2xl bg-white px-3 py-2.5 text-left ring-1 ring-black/[0.05] transition active:scale-[0.97]"
                >
                  <span className="text-[18px] leading-none">{c.emoji}</span>
                  <span
                    className="text-[11px] font-semibold text-ink/55"
                    style={active ? { color: c.color } : undefined}
                  >
                    {c.label}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="mt-4">
            <label className="label" htmlFor="title">
              The plan
            </label>
            <input
              id="title"
              className="input"
              placeholder={
                category === "travel"
                  ? "e.g. Fall break cabin trip"
                  : "e.g. Lunch at Tartan Express"
              }
              maxLength={80}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
            />
          </div>

          <div className="mt-3">
            <label className="label" htmlFor="description">
              Details (optional)
            </label>
            <textarea
              id="description"
              className="input min-h-[70px] resize-none"
              placeholder="Vibe, meeting point, what to bring…"
              maxLength={300}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </div>

          <div className="mt-3">
            <span className="label">Photos (optional)</span>
            <PhotoUpload
              value={photos}
              onChange={setPhotos}
              max={3}
              hint="Food, the view, or a map screenshot — a little context helps."
            />
          </div>
        </section>

        <section className="rounded-3xl border border-black/[0.05] bg-white p-4">
          <div className="flex items-center justify-between">
            <span className="label !mb-0">When</span>
            <button
              type="button"
              onClick={useNow}
              className="rounded-full bg-cream/70 px-2.5 py-1 text-[10.5px] font-bold text-ink/60 transition hover:text-ink"
            >
              Now / ASAP
            </button>
          </div>

          <div className="mt-2 grid grid-cols-4 gap-1.5">
            {TIME_MODES.map((m) => {
              const Icon = m.icon;
              const active = timeMode === m.value;
              return (
                <button
                  type="button"
                  key={m.value}
                  onClick={() => setTimeMode(m.value)}
                  className={`flex flex-col items-center gap-1 rounded-2xl py-2 text-[10.5px] font-semibold transition ${
                    active
                      ? "bg-ink text-white shadow-sm"
                      : "bg-cream/50 text-ink/50 hover:text-ink"
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  {m.label}
                </button>
              );
            })}
          </div>

          {timeMode === "exact" || timeMode === "flexible" ? (
            <>
              <div className="no-scrollbar mt-3 flex gap-1.5 overflow-x-auto pb-0.5">
                {Array.from({ length: 14 }, (_, i) => i).map((i) => (
                  <button
                    type="button"
                    key={i}
                    onClick={() => setDayOffset(i)}
                    className={`shrink-0 rounded-full px-3 py-1.5 text-[11px] font-semibold transition ${
                      dayOffset === i
                        ? "bg-brand/10 text-brand-deep ring-1 ring-brand/25"
                        : "bg-cream/60 text-ink/50 hover:text-ink"
                    }`}
                  >
                    {dayLabel(i)}
                  </button>
                ))}
              </div>

              <div className="mt-3 rounded-2xl bg-cream/50 px-3.5 py-3">
                <div className="flex items-baseline justify-between">
                  <span className="text-[10.5px] font-bold uppercase tracking-[0.1em] text-ink/40">
                    Time
                  </span>
                  <span className="text-[14px] font-extrabold text-ink">
                    {formatClock(atTime(dayOffset, minutes))}
                  </span>
                </div>
                <input
                  type="range"
                  min={MIN_TIME}
                  max={MAX_TIME}
                  step={30}
                  value={minutes}
                  onChange={(e) => setMinutes(Number(e.target.value))}
                  className="mt-2 w-full accent-brand"
                  aria-label="Time of day"
                />
                <div className="mt-1 flex justify-between text-[9px] font-medium text-ink/30">
                  <span>8 AM</span>
                  <span>4 PM</span>
                  <span>11 PM</span>
                </div>
              </div>

              {timeMode === "flexible" ? (
                <div className="mt-3">
                  <span className="label !mb-1">How flexible?</span>
                  <div className="flex gap-1.5">
                    {FLEX_OPTIONS.map((f) => (
                      <button
                        type="button"
                        key={f.value}
                        onClick={() => setFlexMinutes(f.value)}
                        className={`flex-1 rounded-full py-2 text-[11.5px] font-semibold transition ${
                          flexMinutes === f.value
                            ? "bg-brand/10 text-brand-deep ring-1 ring-brand/25"
                            : "bg-cream/60 text-ink/50 hover:text-ink"
                        }`}
                      >
                        {f.label}
                      </button>
                    ))}
                  </div>
                  <p className="mt-1.5 text-[10.5px] text-ink/35">
                    People can suggest a time within this window in the chat.
                  </p>
                </div>
              ) : null}
            </>
          ) : null}

          {timeMode === "range" ? (
            <div className="mt-3 grid grid-cols-2 gap-2">
              <label className="rounded-2xl bg-cream/50 px-3 py-2.5">
                <span className="text-[9.5px] font-bold uppercase tracking-[0.1em] text-ink/40">
                  Start
                </span>
                <input
                  type="date"
                  className="mt-0.5 w-full bg-transparent text-[12.5px] font-semibold text-ink outline-none"
                  value={rangeStart}
                  onChange={(e) => setRangeStart(e.target.value)}
                />
              </label>
              <label className="rounded-2xl bg-cream/50 px-3 py-2.5">
                <span className="text-[9.5px] font-bold uppercase tracking-[0.1em] text-ink/40">
                  End
                </span>
                <input
                  type="date"
                  className="mt-0.5 w-full bg-transparent text-[12.5px] font-semibold text-ink outline-none"
                  value={rangeEnd}
                  onChange={(e) => setRangeEnd(e.target.value)}
                />
              </label>
              <p className="col-span-2 text-[10.5px] leading-relaxed text-ink/35">
                Great for weekend trips or “sometime that week” plans. Final
                timing lives in the chat.
              </p>
            </div>
          ) : null}

          {timeMode === "tbd" ? (
            <p className="mt-3 rounded-2xl bg-cream/50 px-3.5 py-3 text-[11px] leading-relaxed text-ink/45">
              Post now, pin the date later. It shows as “sometime soon” and
              stays out of the way until you pick a time in the chat.
            </p>
          ) : null}
        </section>

        <section className="rounded-3xl border border-black/[0.05] bg-white p-4">
          <label className="label" htmlFor="location">
            Where
          </label>
          <div className="relative">
            <MapPin className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink/30" />
            <input
              id="location"
              className="input pl-9"
              placeholder="Campus spot"
              maxLength={80}
              value={location}
              onChange={(e) => setLocation(e.target.value)}
            />
          </div>
          <div className="no-scrollbar mt-2.5 flex gap-1.5 overflow-x-auto pb-0.5">
            {LOCATIONS.map((spot) => (
              <button
                type="button"
                key={spot}
                onClick={() => setLocation(spot)}
                className={`shrink-0 rounded-full px-3 py-1.5 text-[11px] font-medium transition ${
                  location === spot
                    ? "bg-brand/10 text-brand-deep ring-1 ring-brand/25"
                    : "bg-cream/60 text-ink/50 hover:text-ink"
                }`}
              >
                {spot}
              </button>
            ))}
          </div>
        </section>

        <section className="rounded-3xl border border-black/[0.05] bg-white p-4">
          <span className="label">Who&apos;s it for?</span>
          <div className="grid grid-cols-3 gap-1.5">
            {AUDIENCES.map((a) => (
              <button
                type="button"
                key={a.value}
                onClick={() => setAudience(a.value)}
                className={`rounded-2xl py-2.5 text-center transition ${
                  audience === a.value
                    ? "bg-brand/10 ring-1 ring-brand/25"
                    : "bg-cream/50 hover:bg-cream/70"
                }`}
              >
                <span
                  className={`block text-[11.5px] font-bold ${
                    audience === a.value ? "text-brand-deep" : "text-ink/60"
                  }`}
                >
                  {a.label}
                </span>
                <span className="mt-0.5 block text-[9px] text-ink/35">
                  {a.hint}
                </span>
              </button>
            ))}
          </div>
        </section>

        <section className="rounded-3xl border border-black/[0.05] bg-white p-4">
          <div className="flex items-center justify-between gap-4">
            <div>
              <p className="text-[13px] font-bold">Spots for others</p>
              <p className="mt-0.5 text-[11px] leading-relaxed text-ink/40">
                How many people are you looking for?
              </p>
            </div>
            <div className="flex shrink-0 items-center gap-2 rounded-full bg-cream/60 p-1">
              <button
                type="button"
                aria-label="Fewer spots"
                onClick={() => setCapacity((v) => Math.max(1, v - 1))}
                className="flex h-8 w-8 items-center justify-center rounded-full bg-white text-ink/60 shadow-sm transition active:scale-95"
              >
                <Minus className="h-3.5 w-3.5" />
              </button>
              <span className="w-14 text-center text-[13px] font-extrabold">
                {capacity}
              </span>
              <button
                type="button"
                aria-label="More spots"
                onClick={() => setCapacity((v) => Math.min(6, v + 1))}
                className="flex h-8 w-8 items-center justify-center rounded-full bg-white text-ink/60 shadow-sm transition active:scale-95"
              >
                <Plus className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          <div className="mt-3 flex items-start gap-2 rounded-2xl bg-cream/50 px-3 py-2.5">
            <Users className="mt-0.5 h-3.5 w-3.5 shrink-0 text-brand" />
            <p className="text-[10.5px] leading-relaxed text-ink/50">
              {capacity > 1
                ? "A group chat opens the moment you post — you and everyone who joins are in it."
                : "A 1:1 chat opens as soon as someone joins."}
            </p>
          </div>

          <div className="mt-4 flex items-center justify-between gap-4 border-t border-black/[0.05] pt-3.5">
            <div className="flex items-start gap-2">
              <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-brand/10 text-brand">
                <Zap className="h-3.5 w-3.5" fill="currentColor" strokeWidth={0} />
              </span>
              <div>
                <p className="text-[13px] font-bold">Instant join</p>
                <p className="mt-0.5 max-w-[220px] text-[11px] leading-relaxed text-ink/40">
                  Right-swipers join immediately and the chat opens. Turn off
                  to approve each request.
                </p>
              </div>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={autoAccept}
              onClick={() => setAutoAccept((v) => !v)}
              className={`relative h-6 w-11 shrink-0 rounded-full transition ${
                autoAccept ? "bg-brand" : "bg-ink/15"
              }`}
            >
              <span
                className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all ${
                  autoAccept ? "left-[22px]" : "left-0.5"
                }`}
              />
            </button>
          </div>

          <div className="mt-4 flex items-center justify-between gap-4 border-t border-black/[0.05] pt-3.5">
            <div className="flex items-start gap-2">
              <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-brand/10 text-brand">
                <LockKeyhole className="h-3.5 w-3.5" />
              </span>
              <div>
                <p className="text-[13px] font-bold">Private guest list</p>
                <p className="mt-0.5 max-w-[220px] text-[11px] leading-relaxed text-ink/40">
                  Hides who&apos;s in from everyone except you and accepted
                  guests. You can change this later.
                </p>
              </div>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={hideMembers}
              onClick={() => setHideMembers((v) => !v)}
              className={`relative h-6 w-11 shrink-0 rounded-full transition ${
                hideMembers ? "bg-brand" : "bg-ink/15"
              }`}
            >
              <span
                className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all ${
                  hideMembers ? "left-[22px]" : "left-0.5"
                }`}
              />
            </button>
          </div>
        </section>

        {error ? (
          <p
            role="alert"
            className="rounded-xl border border-tartan/15 bg-tartan/[0.05] px-3 py-2 text-[12px] font-medium text-tartan"
          >
            {error}
          </p>
        ) : null}

        <button
          type="submit"
          disabled={saving}
          className="btn btn-primary w-full py-4 text-[14px]"
        >
          {saving ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Zap className="h-4 w-4" fill="currentColor" strokeWidth={0} />
          )}
          Post my plan
        </button>
        <p className="pb-1 text-center text-[10.5px] text-ink/30">
          Plans leave the deck once they start — and stay in your Past.
        </p>
      </form>
    </div>
  );
}
