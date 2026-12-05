"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  CalendarDays,
  Loader2,
  LogOut,
  MoreHorizontal,
  Send,
} from "lucide-react";
import { Avatar } from "@/components/Avatar";
import { api } from "@/lib/client";
import { getCategory } from "@/lib/categories";
import { formatClock, formatWhen } from "@/lib/time";
import type { ChatMessage, PublicUser } from "@/lib/types";

type ChatInfo = {
  id: string;
  kind: "direct" | "group";
  activityId: string;
  activityTitle: string;
  category: string;
  startsAt: number;
  isHost: boolean;
  members: PublicUser[];
  memberCount: number;
};

export default function ChatPage() {
  const router = useRouter();
  const params = useParams<{ id: string }>();
  const chatId = params?.id;
  const [info, setInfo] = useState<ChatInfo | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [meId, setMeId] = useState<string | null>(null);
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [confirmLeave, setConfirmLeave] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    api<{ user: { id: string } }>("/api/me")
      .then((d) => setMeId(d.user.id))
      .catch(() => {});
  }, []);

  const load = useCallback(async () => {
    if (!chatId) return;
    try {
      const data = await api<{ chat: ChatInfo; messages: ChatMessage[] }>(
        `/api/chats/${chatId}/messages`
      );
      setInfo(data.chat);
      setMessages((prev) => {
        if (prev.length === 0) return data.messages;
        const map = new Map(prev.map((m) => [m.id, m]));
        for (const m of data.messages) map.set(m.id, m);
        return Array.from(map.values()).sort(
          (a, b) => a.createdAt - b.createdAt
        );
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn't load this chat.");
    }
  }, [chatId]);

  useEffect(() => {
    load();
    const timer = setInterval(load, 2_500);
    return () => clearInterval(timer);
  }, [load]);

  const count = messages.length;
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [count]);

  async function leavePlan() {
    if (!chatId || leaving) return;
    setLeaving(true);
    try {
      await api(`/api/chats/${chatId}/leave`, { method: "POST" });
      window.dispatchEvent(new Event("letsgo:refresh"));
      router.replace("/chats");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn't leave this plan.");
      setLeaving(false);
      setConfirmLeave(false);
    }
  }

  async function send(e: React.FormEvent) {
    e.preventDefault();
    const value = text.trim();
    if (!value || sending || !chatId) return;
    setSending(true);
    setError(null);
    try {
      const data = await api<{ message: ChatMessage }>(
        `/api/chats/${chatId}/messages`,
        { method: "POST", body: JSON.stringify({ text: value }) }
      );
      setMessages((prev) =>
        prev.some((m) => m.id === data.message.id)
          ? prev
          : [...prev, data.message]
      );
      setText("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn't send that.");
    } finally {
      setSending(false);
    }
  }

  const cat = info ? getCategory(info.category) : null;
  const isGroup = info?.kind === "group";
  const other = info?.members[0] ?? null;
  const title = info
    ? isGroup
      ? info.activityTitle
      : other?.name ?? "Chat"
    : "Chat";
  const subtitle = info
    ? isGroup
      ? `${info.memberCount} in the group · ${[
          ...info.members.map((m) => m.name.split(" ")[0]),
        ]
          .slice(0, 3)
          .join(", ")}${info.members.length > 3 ? "…" : ""}`
      : [other?.year, other?.major].filter(Boolean).join(" · ") || "Tartan"
    : "Loading…";

  return (
    <div className="relative flex h-full flex-col bg-paper">
      <header className="flex shrink-0 items-center gap-2.5 border-b border-black/[0.05] bg-white/65 px-4 py-2.5 backdrop-blur-2xl">
        <button
          onClick={() => router.back()}
          aria-label="Go back"
          className="icon-btn h-9 w-9"
        >
          <ArrowLeft className="h-4 w-4" />
        </button>
        {isGroup ? (
          <div className="flex h-[38px] w-[38px] shrink-0 items-center -space-x-3">
            {(info?.members ?? []).slice(0, 3).map((member, i) => (
              <Avatar
                key={member.id}
                name={member.name}
                src={member.photos[0]}
                size={
                  info?.members.length === 1 ? 34 : i === 0 ? 26 : 23
                }
                className="ring-2 ring-paper"
              />
            ))}
            {info?.members.length === 0 ? (
              <Avatar name={info?.activityTitle ?? "Group"} size={30} />
            ) : null}
          </div>
        ) : (
          <Avatar
            name={other?.name ?? "?"}
            src={other?.photos[0] ?? null}
            size={38}
          />
        )}
        <div className="min-w-0 flex-1">
          <p className="truncate text-[13.5px] font-bold leading-tight">
            {title}
          </p>
          <p className="truncate text-[10.5px] text-ink/40">{subtitle}</p>
        </div>
        {info ? (
          <button
            onClick={() => setMenuOpen((v) => !v)}
            aria-label="Chat options"
            className="icon-btn h-9 w-9 shrink-0"
          >
            <MoreHorizontal className="h-4 w-4" />
          </button>
        ) : null}
      </header>

      {menuOpen && info ? (
        <>
          <button
            aria-label="Close menu"
            className="absolute inset-0 z-20 cursor-default"
            onClick={() => setMenuOpen(false)}
          />
          <div className="glass absolute right-3 top-[54px] z-30 w-44 animate-fade-up rounded-2xl p-1.5 shadow-xl">
            <Link
              href={`/activity/${info.activityId}`}
              onClick={() => setMenuOpen(false)}
              className="flex items-center gap-2 rounded-xl px-3 py-2.5 text-[12px] font-semibold text-ink/70 transition hover:bg-black/[0.04]"
            >
              <CalendarDays className="h-3.5 w-3.5" />
              View plan
            </Link>
            {!info.isHost ? (
              <button
                onClick={() => {
                  setMenuOpen(false);
                  setConfirmLeave(true);
                }}
                className="flex w-full items-center gap-2 rounded-xl px-3 py-2.5 text-[12px] font-semibold text-tartan transition hover:bg-tartan/[0.06]"
              >
                <LogOut className="h-3.5 w-3.5" />
                Leave plan
              </button>
            ) : null}
          </div>
        </>
      ) : null}

      <div className="no-scrollbar min-h-0 flex-1 overflow-y-auto px-4 py-4">
        {info ? (
          <div className="mx-auto mb-4 max-w-[300px] rounded-2xl border border-black/[0.05] bg-cream/60 p-3 text-center">
            <p className="text-[9.5px] font-bold uppercase tracking-[0.16em] text-ink/35">
              {isGroup ? "Group chat for" : "You're in on"}
            </p>
            <p className="mt-1 text-[13px] font-extrabold leading-snug">
              {cat?.emoji} {info.activityTitle}
            </p>
            <p className="mt-0.5 text-[10.5px] font-medium text-ink/45">
              {formatWhen(info.startsAt)}
            </p>
          </div>
        ) : null}

        {messages.map((m) => {
          const mine = m.senderId === meId;
          return (
            <div
              key={m.id}
              className={`mb-2.5 flex items-end gap-2 ${
                mine ? "justify-end" : "justify-start"
              }`}
            >
              {!mine && isGroup ? (
                <Avatar
                  name={m.senderName}
                  src={m.senderPhoto}
                  size={26}
                  ring={false}
                  className="mb-4 shrink-0"
                />
              ) : null}
              <div className="max-w-[78%]">
                {!mine && isGroup ? (
                  <p className="mb-0.5 px-1 text-[9.5px] font-bold text-ink/40">
                    {m.senderName.split(" ")[0]}
                  </p>
                ) : null}
                <div
                  className={`rounded-[18px] px-3.5 py-2.5 text-[13px] leading-relaxed ${
                    mine
                      ? "bg-ig rounded-br-md text-white shadow-[0_8px_18px_-12px_rgba(214,41,118,0.65)]"
                      : "rounded-bl-md bg-white text-ink shadow-sm ring-1 ring-black/[0.05]"
                  }`}
                >
                  {m.text}
                </div>
                <p
                  className={`mt-1 px-1 text-[9px] font-medium text-ink/30 ${
                    mine ? "text-right" : ""
                  }`}
                >
                  {formatClock(m.createdAt)}
                </p>
              </div>
            </div>
          );
        })}

        {!info && !error ? (
          <div className="flex h-40 items-center justify-center">
            <Loader2 className="h-5 w-5 animate-spin text-brand" />
          </div>
        ) : null}

        {info && messages.length === 0 ? (
          <p className="mt-6 text-center text-[11.5px] text-ink/35">
            {isGroup
              ? "Group chat is open — say hi to everyone 👋"
              : "Start the plan talk — say hi 👋"}
          </p>
        ) : null}

        <div ref={bottomRef} />
      </div>

      <form
        onSubmit={send}
        className="shrink-0 border-t border-black/[0.05] bg-white/95 px-3 pb-[max(10px,env(safe-area-inset-bottom))] pt-2.5"
      >
        {error ? (
          <p className="mb-2 text-center text-[11px] font-medium text-brand-deep">
            {error}
          </p>
        ) : null}
        <div className="flex items-center gap-2">
          <input
            className="min-w-0 flex-1 rounded-full border border-black/10 bg-cream/40 px-4 py-3 text-[13.5px] text-ink placeholder:text-ink/30 transition focus:border-brand/50 focus:bg-white focus:ring-4 focus:ring-brand/10"
            placeholder={
              isGroup
                ? "Message the group…"
                : `Message ${other?.name?.split(" ")[0] ?? "them"}…`
            }
            maxLength={2000}
            value={text}
            onChange={(e) => setText(e.target.value)}
          />
          <button
            type="submit"
            aria-label="Send message"
            disabled={!text.trim() || sending}
            className="bg-ig flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-white shadow-[0_12px_22px_-12px_rgba(214,41,118,0.6)] transition active:scale-95 disabled:opacity-40"
          >
            {sending ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Send className="h-4 w-4" />
            )}
          </button>
        </div>
      </form>

      {confirmLeave ? (
        <div
          className="absolute inset-0 z-40 flex items-end justify-center bg-ink/35 p-3 backdrop-blur-[2px]"
          onClick={() => {
            if (!leaving) setConfirmLeave(false);
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full animate-fade-up rounded-[26px] bg-white p-5 pb-4 shadow-[0_30px_70px_-20px_rgba(0,0,0,0.45)]"
          >
            <h3 className="text-[16px] font-extrabold tracking-[-0.02em]">
              Leave this plan?
            </h3>
            <p className="mt-1.5 text-[12px] leading-relaxed text-ink/50">
              You&apos;ll exit this chat and your spot opens up again. New
              people may join after you leave.
            </p>
            <div className="mt-4 flex gap-2">
              <button
                onClick={() => setConfirmLeave(false)}
                disabled={leaving}
                className="btn btn-ghost flex-1 py-3 text-[12.5px]"
              >
                Stay
              </button>
              <button
                onClick={leavePlan}
                disabled={leaving}
                className="btn flex-1 bg-tartan py-3 text-[12.5px] text-white"
              >
                {leaving ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : null}
                Leave plan
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
