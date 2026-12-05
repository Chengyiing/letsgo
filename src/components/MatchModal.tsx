"use client";

import { useRouter } from "next/navigation";
import { Avatar } from "@/components/Avatar";
import { getCategory } from "@/lib/categories";
import type { Activity } from "@/lib/types";

export function MatchModal({
  activity,
  chatId,
  onClose,
}: {
  activity: Activity;
  chatId: string;
  onClose: () => void;
}) {
  const router = useRouter();
  const cat = getCategory(activity.category);

  return (
    <div className="absolute inset-0 z-40 flex items-end justify-center rounded-[30px] bg-ink/45 p-3 backdrop-blur-[3px]">
      <div className="relative w-full animate-pop-in overflow-visible rounded-[26px] bg-paper p-5 pt-0 text-center shadow-[0_30px_70px_-20px_rgba(0,0,0,0.5)]">
        <div className="relative mx-auto -mt-9 flex h-[74px] w-[74px] items-center justify-center rounded-full bg-ig text-[34px] shadow-[0_18px_30px_-12px_rgba(214,41,118,0.65)]">
          {cat.emoji}
          <span className="absolute -right-2 -top-2 flex h-7 w-7 items-center justify-center rounded-full bg-gold text-sm shadow">
            🎉
          </span>
        </div>

        <p className="mt-3 text-[10.5px] font-bold uppercase tracking-[0.22em] ig-text">
          It&apos;s a plan
        </p>
        <h3 className="mt-1 line-clamp-2 text-[22px] font-extrabold leading-tight tracking-[-0.03em] text-ink">
          {activity.title}
        </h3>
        <div className="mt-3 flex items-center justify-center gap-2 rounded-2xl bg-white px-3 py-2 ring-1 ring-black/[0.05]">
          <Avatar
            name={activity.host.name}
            src={activity.host.photos[0]}
            size={26}
            ring={false}
          />
          <span className="text-[12px] font-medium text-ink/60">
            {activity.host.name} is expecting you
          </span>
        </div>

        <div className="mt-4 flex gap-2">
          <button
            onClick={onClose}
            className="btn btn-ghost flex-1 py-3 text-[13px]"
          >
            Keep swiping
          </button>
          <button
            onClick={() => router.push(`/chats/${chatId}`)}
            className="btn btn-primary flex-1 py-3 text-[13px]"
          >
            Say hi 👋
          </button>
        </div>
      </div>
    </div>
  );
}
