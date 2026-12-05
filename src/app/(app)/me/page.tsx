"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import {
  ChevronRight,
  Heart,
  Loader2,
  LogOut,
  Pencil,
  Plus,
} from "lucide-react";
import { Avatar } from "@/components/Avatar";
import { api } from "@/lib/client";
import { getCategory } from "@/lib/categories";
import { formatPlanTime } from "@/lib/time";
import type { Activity, MyData, User } from "@/lib/types";

type Entry = {
  activity: Activity;
  pendingCount?: number;
  chatId?: string | null;
  status?: "accepted" | "pending";
};

export default function MePage() {
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const [my, setMy] = useState<MyData | null>(null);
  const [loading, setLoading] = useState(true);
  const [loggingOut, setLoggingOut] = useState(false);

  useEffect(() => {
    Promise.all([api<{ user: User }>("/api/me"), api<MyData>("/api/my")])
      .then(([me, data]) => {
        setUser(me.user);
        setMy(data);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  async function logout() {
    setLoggingOut(true);
    try {
      await api("/api/auth/logout", { method: "POST" });
    } finally {
      router.replace("/login");
    }
  }

  if (loading || !user || !my) {
    return (
      <div className="flex h-full items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-brand" />
      </div>
    );
  }

  const now = Date.now();
  const isPast = (a: Activity) =>
    a.status === "cancelled" || a.startsAt < now;

  const postedActive = my.posted.filter((p) => !isPast(p.activity));
  const postedPast = my.posted.filter((p) => isPast(p.activity));
  const joinedActive = my.joined.filter((j) => !isPast(j.activity));
  const joinedPast = my.joined.filter((j) => isPast(j.activity));
  const past: Entry[] = [...postedPast, ...joinedPast].sort(
    (a, b) => b.activity.startsAt - a.activity.startsAt
  );

  const pendingOutgoing = my.joined.filter((j) => j.status === "pending");
  const pendingIncoming = my.posted.reduce(
    (sum, p) => sum + p.pendingCount,
    0
  );

  return (
    <div className="no-scrollbar h-full overflow-y-auto pb-6">
      <header className="flex items-center justify-between px-5 pt-5">
        <h1 className="text-[26px] font-extrabold tracking-[-0.035em]">
          Profile
        </h1>
        <div className="flex items-center gap-2">
          <Link
            href="/me/edit"
            className="icon-btn h-9 w-9"
            aria-label="Edit profile"
          >
            <Pencil className="h-3.5 w-3.5" />
          </Link>
          <button
            onClick={logout}
            disabled={loggingOut}
            aria-label="Log out"
            className="icon-btn h-9 w-9"
          >
            {loggingOut ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <LogOut className="h-3.5 w-3.5" />
            )}
          </button>
        </div>
      </header>

      <div className="mx-5 mt-4 overflow-hidden rounded-[28px] border border-black/[0.05] bg-white shadow-[0_18px_40px_-34px_rgba(15,27,51,0.5)]">
        <div className="relative h-[88px] overflow-hidden">
          {user.photos[0] ? (
            <img
              src={user.photos[0]}
              alt=""
              className="h-full w-full object-cover object-[center_30%]"
            />
          ) : (
            <div className="h-full w-full bg-[linear-gradient(135deg,#FEDA75_0%,#D62976_55%,#962FBF_100%)]">
              <div className="absolute -right-6 -top-10 h-32 w-32 rounded-full bg-white/15" />
              <div className="absolute left-10 -bottom-10 h-24 w-24 rounded-full bg-white/10" />
            </div>
          )}
          <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(10,18,34,0.05)_0%,rgba(10,18,34,0.35)_100%)]" />
          <span className="absolute right-4 top-3 rounded-full bg-white/25 px-2.5 py-1 text-[9.5px] font-bold uppercase tracking-[0.12em] text-white backdrop-blur">
            Tartan
          </span>
        </div>
        <div className="-mt-8 px-4 pb-4">
          <Avatar
            name={user.name}
            src={user.photos[0]}
            size={64}
            className="ring-4 ring-white"
          />
          <div className="mt-2 flex items-center gap-2">
            <h2 className="text-[21px] font-extrabold tracking-[-0.02em]">
              {user.name}
            </h2>
            {user.openToDating ? (
              <span className="inline-flex items-center gap-0.5 rounded-full bg-[#FFF1F6] px-1.5 py-[1.5px] text-[8.5px] font-semibold text-[#B4517A]">
                <Heart className="h-2 w-2" fill="currentColor" />
                Open to dating
              </span>
            ) : null}
          </div>
          <p className="text-[11.5px] font-medium text-ink/45">
            {[user.year, user.major].filter(Boolean).join(" · ") || "CMU"}
            {user.age ? ` · ${user.age}` : ""}
          </p>
          {user.relationshipStatus ? (
            <p className="mt-1 text-[10px] font-semibold uppercase tracking-[0.08em] text-ink/30">
              {user.relationshipStatus === "taken"
                ? "In a relationship"
                : user.relationshipStatus === "single"
                  ? "Single"
                  : "It's complicated"}{" "}
              · {user.showRelationship ? "visible" : "hidden"}
            </p>
          ) : null}
          {user.bio ? (
            <p className="mt-2 text-[12.5px] leading-relaxed text-ink/60">
              {user.bio}
            </p>
          ) : null}
          {user.interests.length > 0 ? (
            <div className="mt-2.5 flex flex-wrap gap-1.5">
              {user.interests.map((interest) => (
                <span
                  key={interest}
                  className="rounded-full bg-cream/70 px-2.5 py-1 text-[10.5px] font-semibold text-ink/55"
                >
                  {interest}
                </span>
              ))}
            </div>
          ) : null}
          {user.photos.length > 1 ? (
            <div className="mt-3 flex gap-1.5">
              {user.photos.slice(1).map((photo) => (
                <img
                  key={photo}
                  src={photo}
                  alt=""
                  className="h-14 w-14 rounded-xl object-cover ring-1 ring-black/[0.05]"
                />
              ))}
            </div>
          ) : null}
        </div>
      </div>

      <div className="mx-5 mt-3 grid grid-cols-3 gap-2">
        <Stat label="Posted" value={my.posted.length} />
        <Stat
          label="Joined"
          value={my.joined.filter((j) => j.status === "accepted").length}
        />
        <Stat label="Requests" value={pendingIncoming} accent />
      </div>

      <Section
        title="My plans"
        action={
          <Link
            href="/create"
            className="flex items-center gap-1 text-[11px] font-bold text-brand"
          >
            <Plus className="h-3 w-3" />
            New plan
          </Link>
        }
      >
        {postedActive.length === 0 ? (
          <EmptyRow text="No live plans right now. Post one and let people swipe in." />
        ) : (
          <div className="divide-y divide-black/[0.04]">
            {postedActive.map(({ activity, pendingCount }) => (
              <PlanRow
                key={activity.id}
                activity={activity}
                pendingCount={pendingCount}
              />
            ))}
          </div>
        )}
      </Section>

      <Section
        title="Joined"
        action={
          pendingOutgoing.length > 0 ? (
            <span className="text-[10.5px] font-semibold text-ink/35">
              {pendingOutgoing.length} waiting
            </span>
          ) : null
        }
      >
        {joinedActive.length === 0 ? (
          <EmptyRow text="Plans you join will show up here, with a chat once you're in." />
        ) : (
          <div className="divide-y divide-black/[0.04]">
            {joinedActive.map(({ activity, chatId, status }) => (
              <PlanRow
                key={`${activity.id}-joined`}
                activity={activity}
                chatId={chatId}
                status={status}
              />
            ))}
          </div>
        )}
      </Section>

      {past.length > 0 ? (
        <Section
          title="Past"
          action={
            <span className="text-[10.5px] font-semibold text-ink/35">
              {past.length} finished
            </span>
          }
        >
          <div className="divide-y divide-black/[0.04]">
            {past.map(({ activity, chatId, status }) => (
              <PlanRow
                key={`${activity.id}-past`}
                activity={activity}
                chatId={chatId}
                status={status}
              />
            ))}
          </div>
        </Section>
      ) : null}

      <p className="mt-6 px-5 text-center text-[10.5px] leading-relaxed text-ink/30">
        LetsGo · Good days start together · Made for CMU
      </p>
    </div>
  );
}

function Stat({
  label,
  value,
  accent,
}: {
  label: string;
  value: number;
  accent?: boolean;
}) {
  return (
    <div className="rounded-2xl border border-black/[0.05] bg-white py-2.5 text-center">
      <p
        className={`text-[18px] font-extrabold leading-none ${
          accent && value > 0 ? "text-brand" : "text-ink"
        }`}
      >
        {value}
      </p>
      <p className="mt-1 text-[9.5px] font-bold uppercase tracking-[0.1em] text-ink/35">
        {label}
      </p>
    </div>
  );
}

function Section({
  title,
  action,
  children,
}: {
  title: string;
  action?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <section className="mx-5 mt-4">
      <div className="mb-1.5 flex items-center justify-between px-1">
        <h2 className="text-[13.5px] font-extrabold tracking-[-0.01em]">
          {title}
        </h2>
        {action}
      </div>
      <div className="overflow-hidden rounded-3xl border border-black/[0.05] bg-white">
        {children}
      </div>
    </section>
  );
}

function EmptyRow({ text }: { text: string }) {
  return (
    <p className="px-4 py-5 text-center text-[11.5px] leading-relaxed text-ink/40">
      {text}
    </p>
  );
}

function PlanRow({
  activity,
  pendingCount = 0,
  chatId,
  status,
}: {
  activity: Activity;
  pendingCount?: number;
  chatId?: string | null;
  status?: "accepted" | "pending";
}) {
  const cat = getCategory(activity.category);
  const past = activity.startsAt < Date.now();
  const cancelled = activity.status === "cancelled";
  const state = cancelled
    ? "Cancelled"
    : past
      ? "Past"
      : activity.status === "full"
        ? "Full"
        : "Open";
  const href = chatId && !cancelled ? `/chats/${chatId}` : `/activity/${activity.id}`;

  return (
    <Link
      href={href}
      className="flex items-center gap-3 px-3.5 py-3 transition hover:bg-cream/30"
    >
      <div
        className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl text-[19px]"
        style={{ background: cat.soft }}
      >
        {cat.emoji}
      </div>
      <div className="min-w-0 flex-1">
        <p className="truncate text-[12.5px] font-bold text-ink">
          {activity.title}
        </p>
        <p className="mt-0.5 truncate text-[10.5px] text-ink/40">
          {formatPlanTime(activity)} · {activity.location}
        </p>
        <div className="mt-1 flex flex-wrap items-center gap-1">
          <span
            className={`rounded-full px-1.5 py-0.5 text-[9px] font-bold ${
              state === "Open"
                ? "bg-mint/10 text-mint"
                : state === "Cancelled"
                  ? "bg-tartan/10 text-tartan"
                  : "bg-ink/[0.06] text-ink/40"
            }`}
          >
            {state}
          </span>
          {pendingCount > 0 && !cancelled ? (
            <span className="rounded-full bg-brand/10 px-1.5 py-0.5 text-[9px] font-bold text-brand-deep">
              {pendingCount} request{pendingCount === 1 ? "" : "s"}
            </span>
          ) : null}
          {chatId && !cancelled ? (
            <span className="rounded-full bg-mint/10 px-1.5 py-0.5 text-[9px] font-bold text-mint">
              Chat open
            </span>
          ) : null}
          {status === "pending" ? (
            <span className="rounded-full bg-gold/25 px-1.5 py-0.5 text-[9px] font-bold text-[#8a6200]">
              Waiting
            </span>
          ) : null}
          {cancelled ? (
            <span className="rounded-full bg-ink/[0.05] px-1.5 py-0.5 text-[9px] font-bold text-ink/40">
              Nobody found?
            </span>
          ) : (
            past &&
            activity.acceptedCount <= 1 && (
              <span className="rounded-full bg-ink/[0.05] px-1.5 py-0.5 text-[9px] font-bold text-ink/40">
                No one joined
              </span>
            )
          )}
        </div>
      </div>
      <ChevronRight className="h-4 w-4 shrink-0 text-ink/20" />
    </Link>
  );
}
