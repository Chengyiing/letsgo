"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import {
  ArrowLeft,
  CalendarDays,
  ChevronRight,
  Eye,
  EyeOff,
  Heart,
  Loader2,
  LockKeyhole,
  LogOut,
  MapPin,
  MessageCircle,
  Users,
  XCircle,
  Zap,
} from "lucide-react";
import { Avatar } from "@/components/Avatar";
import {
  AUDIENCE_LABEL,
  categoryGradient,
  getCategory,
} from "@/lib/categories";
import { api } from "@/lib/client";
import { formatPlanTime } from "@/lib/time";
import type { Activity, PublicUser } from "@/lib/types";

type Detail = {
  activity: Activity;
  members: PublicUser[];
  guestsHidden: boolean;
  isHost: boolean;
  hasSwiped: boolean;
  pendingCount: number;
  myRequest: { status: string; chatId: string | null } | null;
};

export default function ActivityPage() {
  const router = useRouter();
  const params = useParams<{ id: string }>();
  const id = params?.id;
  const [data, setData] = useState<Detail | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [joining, setJoining] = useState(false);
  const [cancelling, setCancelling] = useState(false);
  const [confirmCancel, setConfirmCancel] = useState(false);
  const [togglingList, setTogglingList] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const [confirmLeave, setConfirmLeave] = useState(false);

  const load = useCallback(async () => {
    if (!id) return;
    try {
      const detail = await api<Detail>(`/api/activities/${id}`);
      setData(detail);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn't load this plan.");
    }
  }, [id]);

  useEffect(() => {
    load();
  }, [load]);

  async function join() {
    if (!data || joining) return;
    setJoining(true);
    setNotice(null);
    try {
      const res = await api<{
        matched: boolean;
        chatId?: string | null;
        requested?: boolean;
        full?: boolean;
        already?: boolean;
      }>("/api/swipe", {
        method: "POST",
        body: JSON.stringify({ activityId: data.activity.id, direction: "right" }),
      });
      if (res.matched && res.chatId) {
        router.push(`/chats/${res.chatId}`);
        return;
      }
      if (res.requested) {
        setNotice("Request sent — waiting for the host to approve.");
      } else if (res.full) {
        setNotice("This plan just filled up.");
      } else if (res.already) {
        setNotice("You've already swiped on this plan.");
      }
      await load();
    } catch (err) {
      setNotice(err instanceof Error ? err.message : "Couldn't join this plan.");
    } finally {
      setJoining(false);
    }
  }

  async function cancelPlan() {
    if (!data || cancelling) return;
    setCancelling(true);
    setNotice(null);
    try {
      const res = await api<Detail & { ok: boolean }>(
        `/api/activities/${data.activity.id}`,
        { method: "PATCH", body: JSON.stringify({ action: "cancel" }) }
      );
      setData({
        activity: res.activity,
        members: res.members,
        guestsHidden: res.guestsHidden,
        isHost: res.isHost,
        hasSwiped: res.hasSwiped,
        pendingCount: res.pendingCount,
        myRequest: res.myRequest,
      });
      setConfirmCancel(false);
      setNotice("Plan cancelled. It's moved to your Past.");
      window.dispatchEvent(new Event("letsgo:refresh"));
    } catch (err) {
      setNotice(err instanceof Error ? err.message : "Couldn't cancel.");
    } finally {
      setCancelling(false);
    }
  }

  async function toggleGuestList() {
    if (!data || togglingList) return;
    setTogglingList(true);
    setNotice(null);
    try {
      const res = await api<Detail & { ok: boolean }>(
        `/api/activities/${data.activity.id}`,
        {
          method: "PATCH",
          body: JSON.stringify({
            action: "hide_members",
            hidden: !data.activity.hideMembers,
          }),
        }
      );
      setData({
        activity: res.activity,
        members: res.members,
        guestsHidden: res.guestsHidden,
        isHost: res.isHost,
        hasSwiped: res.hasSwiped,
        pendingCount: res.pendingCount,
        myRequest: res.myRequest,
      });
      window.dispatchEvent(new Event("letsgo:refresh"));
    } catch (err) {
      setNotice(
        err instanceof Error ? err.message : "Couldn't update the guest list."
      );
    } finally {
      setTogglingList(false);
    }
  }

  async function leavePlan() {
    if (!data || leaving || !data.myRequest?.chatId) return;
    setLeaving(true);
    setNotice(null);
    try {
      await api(`/api/chats/${data.myRequest.chatId}/leave`, {
        method: "POST",
      });
      setConfirmLeave(false);
      setNotice("You left this plan — your spot is open again.");
      window.dispatchEvent(new Event("letsgo:refresh"));
      await load();
    } catch (err) {
      setNotice(err instanceof Error ? err.message : "Couldn't leave.");
    } finally {
      setLeaving(false);
    }
  }

  if (error) {
    return (
      <div className="flex h-full flex-col items-center justify-center gap-3 px-8 text-center">
        <p className="text-[13px] text-ink/50">{error}</p>
        <button
          onClick={() => router.back()}
          className="btn btn-ghost px-4 py-2.5 text-[12px]"
        >
          Go back
        </button>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="flex h-full items-center justify-center">
        <div className="flex gap-1.5">
          <span className="typing-dot h-1.5 w-1.5 rounded-full bg-brand" />
          <span className="typing-dot h-1.5 w-1.5 rounded-full bg-brand" />
          <span className="typing-dot h-1.5 w-1.5 rounded-full bg-brand" />
        </div>
      </div>
    );
  }

  const { activity, members, guestsHidden, isHost, hasSwiped, pendingCount, myRequest } = data;
  const cat = getCategory(activity.category);
  const spotsLeft = Math.max(0, activity.capacity - activity.acceptedCount);
  const past = activity.startsAt < Date.now();
  const full = activity.status === "full" || spotsLeft === 0;
  const cancelled = activity.status === "cancelled";
  const isGroup = activity.capacity > 1;

  let cta: React.ReactNode;
  if (cancelled) {
    cta = (
      <button disabled className="btn btn-ghost w-full gap-2 py-3.5 text-[13.5px]">
        <XCircle className="h-4 w-4" />
        Plan cancelled
      </button>
    );
  } else if (isHost) {
    cta = (
      <Link
        href="/chats?tab=requests"
        className="btn btn-ink w-full gap-2 py-3.5 text-[13.5px]"
      >
        <MessageCircle className="h-4 w-4" />
        Manage requests
        {pendingCount > 0 ? (
          <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-tartan px-1 text-[10px] font-bold text-white">
            {pendingCount}
          </span>
        ) : null}
      </Link>
    );
  } else if (myRequest?.status === "accepted") {
    cta = (
      <Link
        href={myRequest.chatId ? `/chats/${myRequest.chatId}` : "/chats"}
        className="btn btn-primary w-full gap-2 py-3.5 text-[13.5px]"
      >
        <MessageCircle className="h-4 w-4" />
        {isGroup ? "Open group chat" : "Open chat"}
      </Link>
    );
  } else if (myRequest?.status === "pending") {
    cta = (
      <button disabled className="btn btn-ghost w-full gap-2 py-3.5 text-[13.5px]">
        <LockKeyhole className="h-4 w-4" />
        Waiting for approval
      </button>
    );
  } else if (myRequest?.status === "declined") {
    cta = (
      <button disabled className="btn btn-ghost w-full gap-2 py-3.5 text-[13.5px]">
        Request declined
      </button>
    );
  } else if (past) {
    cta = (
      <button disabled className="btn btn-ghost w-full gap-2 py-3.5 text-[13.5px]">
        This plan already started
      </button>
    );
  } else if (full) {
    cta = (
      <button disabled className="btn btn-ghost w-full gap-2 py-3.5 text-[13.5px]">
        This plan is full
      </button>
    );
  } else if (hasSwiped) {
    cta = (
      <button disabled className="btn btn-ghost w-full gap-2 py-3.5 text-[13.5px]">
        You&apos;ve already seen this plan
      </button>
    );
  } else {
    cta = (
      <button
        onClick={join}
        disabled={joining}
        className="btn btn-primary w-full gap-2 py-3.5 text-[13.5px]"
      >
        {joining ? (
          <Loader2 className="h-4 w-4 animate-spin" />
        ) : activity.autoAccept ? (
          <Zap className="h-4 w-4" fill="currentColor" strokeWidth={0} />
        ) : (
          <LockKeyhole className="h-4 w-4" />
        )}
        {joining
          ? "Sending…"
          : activity.autoAccept
            ? isGroup
              ? "I'm in — join the group"
              : "I'm in — instant join"
            : "Request to join"}
      </button>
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
            Plan details
          </h1>
          <p className="text-[10.5px] font-medium text-ink/40">
            {isHost ? "You're hosting this one" : `Hosted by ${activity.host.name}`}
          </p>
        </div>
      </header>

      <div className="px-5 pt-4">
        <div className="overflow-hidden rounded-[28px] border border-black/[0.05] bg-white shadow-[0_18px_40px_-34px_rgba(15,27,51,0.5)]">
          <div
            className="relative flex h-[156px] flex-col justify-between overflow-hidden p-4"
            style={
              activity.photos.length === 0
                ? { background: categoryGradient(activity.category) }
                : undefined
            }
          >
            {activity.photos.length > 0 ? (
              <div className="no-scrollbar absolute inset-0 flex snap-x snap-mandatory overflow-x-auto">
                {activity.photos.map((photo) => (
                  <img
                    key={photo}
                    src={photo}
                    alt=""
                    className="h-full w-full shrink-0 snap-center object-cover"
                  />
                ))}
              </div>
            ) : (
              <div className="pointer-events-none absolute -bottom-8 -right-4 select-none text-[110px] leading-none opacity-25 -rotate-12">
                {cat.emoji}
              </div>
            )}
            <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(180deg,rgba(10,18,34,0.35)_0%,rgba(10,18,34,0.02)_45%,rgba(10,18,34,0.45)_100%)]" />

            <div className="relative flex items-start justify-between">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/20 px-3 py-1.5 text-[11px] font-semibold text-white backdrop-blur-md">
                {cat.emoji} {cat.label}
              </span>
              <span className="rounded-full bg-white/95 px-3 py-1.5 text-[10.5px] font-bold text-ink shadow-sm">
                {activity.autoAccept ? "Instant join" : "Host approves"}
              </span>
            </div>
            <div className="relative flex items-center gap-1.5 text-[11px] font-medium text-white/95">
              <Users className="h-3.5 w-3.5" />
              {activity.acceptedCount} joined ·{" "}
              {spotsLeft > 0 ? `${spotsLeft} spots left` : "Full"}
              {isGroup ? " · group chat" : ""}
            </div>
          </div>

          {activity.photos.length > 1 ? (
            <div className="flex gap-1.5 px-4 pt-3">
              {activity.photos.map((photo) => (
                <img
                  key={photo}
                  src={photo}
                  alt=""
                  className="h-12 w-12 rounded-xl object-cover ring-1 ring-black/[0.05]"
                />
              ))}
            </div>
          ) : null}

          <div className="p-4">
            <h2 className="text-[22px] font-extrabold leading-tight tracking-[-0.03em]">
              {activity.title}
            </h2>
            {activity.description ? (
              <p className="mt-2 text-[12.5px] leading-relaxed text-ink/55">
                {activity.description}
              </p>
            ) : null}

            <div className="mt-3.5 grid grid-cols-2 gap-2">
              <InfoTile
                icon={<CalendarDays className="h-3.5 w-3.5" />}
                label="When"
                value={formatPlanTime(activity)}
              />
              <InfoTile
                icon={<MapPin className="h-3.5 w-3.5" />}
                label="Where"
                value={activity.location}
              />
              <InfoTile
                icon={<Users className="h-3.5 w-3.5" />}
                label="Spots"
                value={`${spotsLeft} of ${activity.capacity} left`}
              />
              <InfoTile
                icon={<Heart className="h-3.5 w-3.5" />}
                label="For"
                value={AUDIENCE_LABEL[activity.audience] ?? "Everyone"}
              />
            </div>
          </div>
        </div>

        <Link
          href={`/u/${activity.host.id}`}
          className="mt-3 flex items-center gap-3 rounded-3xl border border-black/[0.05] bg-white p-3.5 transition hover:bg-cream/20"
        >
          <Avatar
            name={activity.host.name}
            src={activity.host.photos[0]}
            size={42}
          />
          <div className="min-w-0 flex-1">
            <p className="flex items-center gap-1.5 truncate text-[12.5px] font-bold">
              {activity.host.name}
              {activity.host.openToDating ? (
                <Heart
                  className="h-3 w-3 shrink-0 text-brand"
                  fill="currentColor"
                />
              ) : null}
            </p>
            <p className="truncate text-[10.5px] text-ink/40">
              {[activity.host.year, activity.host.major].filter(Boolean).join(" · ")}
            </p>
          </div>
          <span className="rounded-full bg-brand/10 px-2.5 py-1 text-[9.5px] font-bold uppercase tracking-[0.1em] text-brand-deep">
            Host
          </span>
          <ChevronRight className="h-4 w-4 shrink-0 text-ink/20" />
        </Link>

        <div className="mt-3 rounded-3xl border border-black/[0.05] bg-white p-4">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-[12.5px] font-extrabold">
              Who&apos;s in ·{" "}
              {guestsHidden ? activity.acceptedCount + 1 : members.length + 1}
            </h3>
            {isHost ? (
              <button
                onClick={toggleGuestList}
                disabled={togglingList}
                className="flex items-center gap-1 rounded-full bg-cream/70 px-2.5 py-1 text-[10px] font-semibold text-ink/55 transition hover:text-ink disabled:opacity-50"
              >
                {activity.hideMembers ? (
                  <EyeOff className="h-3 w-3" />
                ) : (
                  <Eye className="h-3 w-3" />
                )}
                {togglingList
                  ? "Saving…"
                  : activity.hideMembers
                    ? "Private"
                    : "Visible"}
              </button>
            ) : guestsHidden ? (
              <span className="flex items-center gap-1 rounded-full bg-cream/70 px-2.5 py-1 text-[10px] font-semibold text-ink/45">
                <LockKeyhole className="h-3 w-3" />
                Private
              </span>
            ) : null}
          </div>

          {guestsHidden ? (
            <div className="mt-3 flex items-start gap-2.5 rounded-2xl bg-cream/60 px-3 py-3">
              <LockKeyhole className="mt-0.5 h-3.5 w-3.5 shrink-0 text-ink/35" />
              <p className="text-[11px] leading-relaxed text-ink/45">
                The host keeps this guest list private. Join the plan and
                you&apos;ll meet everyone in the group chat.
              </p>
            </div>
          ) : (
            <div className="mt-2.5 flex flex-wrap gap-3">
              <div className="flex w-12 flex-col items-center gap-1">
                <Avatar
                  name={activity.host.name}
                  src={activity.host.photos[0]}
                  size={38}
                />
                <span className="w-full truncate text-center text-[9.5px] font-medium text-ink/45">
                  {isHost ? "You" : activity.host.name.split(" ")[0]}
                </span>
              </div>
              {members.map((member) => (
                <div
                  key={member.id}
                  className="flex w-12 flex-col items-center gap-1"
                >
                  <Avatar name={member.name} src={member.photos[0]} size={38} />
                  <span className="w-full truncate text-center text-[9.5px] font-medium text-ink/45">
                    {member.name.split(" ")[0]}
                  </span>
                </div>
              ))}
            </div>
          )}

          {isGroup ? (
            <p className="mt-3 border-t border-black/[0.04] pt-2.5 text-[10.5px] leading-relaxed text-ink/35">
              Group plan — the host and everyone accepted share one chat.
            </p>
          ) : null}
          {isHost && activity.hideMembers ? (
            <p className="mt-2 text-[10px] leading-relaxed text-ink/30">
              Only you and accepted guests can see names — everyone else sees
              just the count.
            </p>
          ) : null}
        </div>

        <div className="sticky bottom-0 mt-4 bg-gradient-to-t from-paper via-paper to-transparent pb-2 pt-3">
          {cta}
          {isHost && !cancelled && !past ? (
            confirmCancel ? (
              <div className="mt-2 flex items-center gap-2">
                <button
                  onClick={cancelPlan}
                  disabled={cancelling}
                  className="btn flex-1 bg-tartan py-2.5 text-[11.5px] text-white"
                >
                  {cancelling ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : null}
                  Yes, cancel plan
                </button>
                <button
                  onClick={() => setConfirmCancel(false)}
                  className="btn btn-ghost flex-1 py-2.5 text-[11.5px]"
                >
                  Keep it
                </button>
              </div>
            ) : (
              <button
                onClick={() => setConfirmCancel(true)}
                className="mt-2 flex w-full items-center justify-center gap-1.5 py-1 text-[11px] font-semibold text-ink/35 transition hover:text-tartan"
              >
                <XCircle className="h-3.5 w-3.5" />
                Cancel this plan
              </button>
            )
          ) : null}
          {!isHost && myRequest?.status === "accepted" ? (
            confirmLeave ? (
              <div className="mt-2 flex items-center gap-2">
                <button
                  onClick={leavePlan}
                  disabled={leaving}
                  className="btn flex-1 bg-tartan py-2.5 text-[11.5px] text-white"
                >
                  {leaving ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : null}
                  Yes, leave plan
                </button>
                <button
                  onClick={() => setConfirmLeave(false)}
                  className="btn btn-ghost flex-1 py-2.5 text-[11.5px]"
                >
                  Stay
                </button>
              </div>
            ) : (
              <button
                onClick={() => setConfirmLeave(true)}
                className="mt-2 flex w-full items-center justify-center gap-1.5 py-1 text-[11px] font-semibold text-ink/35 transition hover:text-tartan"
              >
                <LogOut className="h-3.5 w-3.5" />
                Leave this plan
              </button>
            )
          ) : null}
          {notice ? (
            <p className="mt-2 text-center text-[11px] font-medium text-brand-deep">
              {notice}
            </p>
          ) : null}
        </div>
      </div>
    </div>
  );
}

function InfoTile({
  icon,
  label,
  value,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
}) {
  return (
    <div className="rounded-2xl bg-cream/50 px-3 py-2.5">
      <p className="flex items-center gap-1.5 text-[9.5px] font-bold uppercase tracking-[0.1em] text-ink/35">
        <span className="text-ink/35">{icon}</span>
        {label}
      </p>
      <p className="mt-1 truncate text-[11.5px] font-semibold text-ink/70">
        {value}
      </p>
    </div>
  );
}
