"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { Check, MessageCircle, Sparkles, X } from "lucide-react";
import { Avatar } from "@/components/Avatar";
import { api } from "@/lib/client";
import { getCategory } from "@/lib/categories";
import { formatAgo } from "@/lib/time";
import type { ChatSummary, IncomingRequest } from "@/lib/types";

export default function ChatsPage() {
  const router = useRouter();
  const [tab, setTab] = useState<"chats" | "requests">("chats");
  const [chats, setChats] = useState<ChatSummary[]>([]);
  const [requests, setRequests] = useState<IncomingRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    const tabParam = new URLSearchParams(window.location.search).get("tab");
    if (tabParam === "requests") setTab("requests");
  }, []);

  const load = useCallback(async () => {
    try {
      const [c, r] = await Promise.all([
        api<{ chats: ChatSummary[] }>("/api/chats"),
        api<{ requests: IncomingRequest[] }>("/api/requests"),
      ]);
      setChats(c.chats);
      setRequests(r.requests);
    } catch {
      // handled by app layout
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
    const timer = setInterval(load, 12_000);
    return () => clearInterval(timer);
  }, [load]);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 2600);
    return () => clearTimeout(t);
  }, [toast]);

  async function respond(request: IncomingRequest, action: "accept" | "decline") {
    if (busyId) return;
    setBusyId(request.id);
    try {
      const res = await api<{ ok: boolean; chatId?: string }>(
        `/api/requests/${request.id}`,
        { method: "POST", body: JSON.stringify({ action }) }
      );
      setRequests((prev) => prev.filter((r) => r.id !== request.id));
      window.dispatchEvent(new Event("letsgo:refresh"));
      if (action === "accept" && res.chatId) {
        setToast("You're on — opening the chat…");
        setTimeout(() => router.push(`/chats/${res.chatId}`), 700);
      } else {
        setToast("Request declined.");
      }
    } catch (err) {
      setToast(err instanceof Error ? err.message : "Couldn't update request.");
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="flex h-full flex-col">
      {toast ? (
        <div className="pointer-events-none absolute inset-x-0 top-3 z-40 flex justify-center px-5">
          <div className="animate-fade-up rounded-full bg-ink/90 px-4 py-2 text-[11.5px] font-medium text-white shadow-lg">
            {toast}
          </div>
        </div>
      ) : null}

      <header className="shrink-0 px-5 pt-5">
        <div className="flex items-end justify-between">
          <div>
            <h1 className="text-[26px] font-extrabold tracking-[-0.035em]">
              Chats
            </h1>
            <p className="mt-0.5 text-[12px] text-ink/45">
              Plans are better with company.
            </p>
          </div>
          <Link href="/create" className="icon-btn mb-0.5 h-9 w-9">
            <Sparkles className="h-4 w-4" />
          </Link>
        </div>

        <div className="mt-4 grid grid-cols-2 gap-1 rounded-2xl bg-cream/70 p-1">
          <button
            onClick={() => setTab("chats")}
            className={`flex items-center justify-center gap-1.5 rounded-xl py-2 text-[12px] font-bold transition ${
              tab === "chats"
                ? "bg-white text-ink shadow-sm"
                : "text-ink/45"
            }`}
          >
            Chats
            <span className="rounded-full bg-cream px-1.5 py-0.5 text-[9.5px] font-bold text-ink/45">
              {chats.length}
            </span>
          </button>
          <button
            onClick={() => setTab("requests")}
            className={`flex items-center justify-center gap-1.5 rounded-xl py-2 text-[12px] font-bold transition ${
              tab === "requests"
                ? "bg-white text-ink shadow-sm"
                : "text-ink/45"
            }`}
          >
            Requests
            {requests.length > 0 ? (
              <span className="flex h-4 min-w-4 items-center justify-center rounded-full bg-brand px-1 text-[9.5px] font-bold text-white">
                {requests.length}
              </span>
            ) : (
              <span className="rounded-full bg-cream px-1.5 py-0.5 text-[9.5px] font-bold text-ink/45">
                0
              </span>
            )}
          </button>
        </div>
      </header>

      <div className="no-scrollbar mt-2 min-h-0 flex-1 overflow-y-auto pb-4">
        {loading ? (
          <div className="flex h-40 items-center justify-center">
            <div className="flex gap-1.5">
              <span className="typing-dot h-1.5 w-1.5 rounded-full bg-brand" />
              <span className="typing-dot h-1.5 w-1.5 rounded-full bg-brand" />
              <span className="typing-dot h-1.5 w-1.5 rounded-full bg-brand" />
            </div>
          </div>
        ) : tab === "chats" ? (
          chats.length === 0 ? (
            <EmptyChats />
          ) : (
            <div className="divide-y divide-black/[0.04]">
              {chats.map((chat) => {
                const cat = getCategory(chat.category);
                const first = chat.members[0];
                const names = chat.members.map((m) => m.name.split(" ")[0]);
                const title =
                  chat.kind === "group"
                    ? chat.activityTitle
                    : first?.name ?? chat.activityTitle;
                const subtitle =
                  chat.kind === "group"
                    ? `${names.slice(0, 3).join(", ")}${
                        names.length > 3 ? ` +${names.length - 3}` : ""
                      } · ${chat.memberCount} in`
                    : chat.activityTitle;
                const preview = chat.lastText
                  ? chat.kind === "group" && chat.lastSenderName
                    ? `${chat.lastSenderName.split(" ")[0]}: ${chat.lastText}`
                    : chat.lastText
                  : "Say hi first 👋";
                return (
                  <Link
                    key={chat.id}
                    href={`/chats/${chat.id}`}
                    className="flex items-center gap-3 px-5 py-3.5 transition hover:bg-white/60"
                  >
                    <div className="relative shrink-0">
                      {chat.kind === "group" ? (
                        <div className="flex h-[48px] w-[48px] items-center -space-x-4">
                          {chat.members.slice(0, 3).map((member, i) => (
                            <Avatar
                              key={member.id}
                              name={member.name}
                              src={member.photos[0]}
                              size={
                                chat.members.length === 1
                                  ? 48
                                  : i === 0
                                    ? 30
                                    : 27
                              }
                              className="ring-2 ring-paper"
                            />
                          ))}
                          {chat.members.length === 0 ? (
                            <Avatar name={chat.activityTitle} size={34} />
                          ) : null}
                        </div>
                      ) : (
                        <Avatar
                          name={first?.name ?? "?"}
                          src={first?.photos[0] ?? null}
                          size={48}
                        />
                      )}
                      <span className="absolute -bottom-0.5 -right-0.5 flex h-[19px] w-[19px] items-center justify-center rounded-full bg-white text-[10px] shadow ring-1 ring-black/[0.06]">
                        {cat.emoji}
                      </span>
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-baseline justify-between gap-2">
                        <p className="truncate text-[13.5px] font-bold text-ink">
                          {title}
                        </p>
                        <span className="shrink-0 text-[10px] font-medium text-ink/30">
                          {chat.lastAt
                            ? formatAgo(chat.lastAt)
                            : chat.startsAt
                              ? formatAgo(chat.startsAt)
                              : ""}
                        </span>
                      </div>
                      <p className="mt-0.5 truncate text-[11.5px] font-medium text-brand">
                        {chat.kind === "group" ? "Group chat · " : ""}
                        {subtitle}
                      </p>
                      <p className="mt-0.5 truncate text-[11.5px] text-ink/45">
                        {preview}
                      </p>
                    </div>
                  </Link>
                );
              })}
            </div>
          )
        ) : requests.length === 0 ? (
          <EmptyRequests />
        ) : (
          <div className="space-y-2.5 px-5 pt-2">
            {requests.map((request) => {
              const cat = getCategory(request.activity.category);
              const busy = busyId === request.id;
              return (
                <div
                  key={request.id}
                  className="rounded-3xl border border-black/[0.05] bg-white p-3.5 shadow-[0_14px_30px_-28px_rgba(27,22,19,0.5)]"
                >
                  <div className="flex items-center gap-3">
                    <Avatar
                      name={request.user.name}
                      src={request.user.photos[0]}
                      size={42}
                    />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[12.5px] font-bold">
                        {request.user.name}{" "}
                        <span className="font-medium text-ink/45">
                          wants to join
                        </span>
                      </p>
                      {request.user.year || request.user.major ? (
                        <p className="truncate text-[10px] text-ink/35">
                          {[request.user.year, request.user.major]
                            .filter(Boolean)
                            .join(" · ")}
                          {request.user.age ? ` · ${request.user.age}` : ""}
                        </p>
                      ) : null}
                      <Link
                        href={`/activity/${request.activity.id}`}
                        className="mt-0.5 flex items-center gap-1 truncate text-[11.5px] font-semibold text-brand"
                      >
                        <span>{cat.emoji}</span>
                        <span className="truncate">
                          {request.activity.title}
                        </span>
                      </Link>
                    </div>
                    <span className="shrink-0 self-start pt-0.5 text-[10px] text-ink/30">
                      {formatAgo(request.createdAt)}
                    </span>
                  </div>
                  <div className="mt-3 flex gap-2">
                    <button
                      onClick={() => respond(request, "decline")}
                      disabled={busy}
                      className="btn btn-ghost flex-1 py-2.5 text-[12px] disabled:opacity-40"
                    >
                      <X className="h-3.5 w-3.5" />
                      Decline
                    </button>
                    <button
                      onClick={() => respond(request, "accept")}
                      disabled={busy}
                      className="btn btn-primary flex-1 py-2.5 text-[12px] disabled:opacity-40"
                    >
                      <Check className="h-3.5 w-3.5" />
                      Accept & chat
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

function EmptyChats() {
  return (
    <div className="flex flex-col items-center px-8 pt-16 text-center">
      <div className="flex h-16 w-16 items-center justify-center rounded-full bg-cream text-ink/30">
        <MessageCircle className="h-7 w-7" />
      </div>
      <h3 className="mt-4 text-[15px] font-extrabold">No chats yet</h3>
      <p className="mt-1 text-[12px] leading-relaxed text-ink/45">
        Right-swipe a plan you like, or accept a request on your own plan.
        Chats open automatically.
      </p>
      <Link
        href="/discover"
        className="btn btn-primary mt-4 px-5 py-2.5 text-[12px]"
      >
        Find a plan
      </Link>
    </div>
  );
}

function EmptyRequests() {
  return (
    <div className="flex flex-col items-center px-8 pt-16 text-center">
      <div className="flex h-16 w-16 items-center justify-center rounded-full bg-cream text-2xl">
        📨
      </div>
      <h3 className="mt-4 text-[15px] font-extrabold">No pending requests</h3>
      <p className="mt-1 text-[12px] leading-relaxed text-ink/45">
        When someone wants in on your plan, they&apos;ll show up here for you to
        accept.
      </p>
      <Link
        href="/create"
        className="btn btn-primary mt-4 px-5 py-2.5 text-[12px]"
      >
        Post a plan
      </Link>
    </div>
  );
}
