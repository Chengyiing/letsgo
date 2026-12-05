import { Clock3, LockKeyhole, MapPin, Users, Zap } from "lucide-react";
import { Avatar } from "@/components/Avatar";
import {
  AUDIENCE_LABEL,
  categoryGradient,
  getCategory,
} from "@/lib/categories";
import { formatPlanTime } from "@/lib/time";
import type { Activity } from "@/lib/types";

export function ActivityCard({ activity }: { activity: Activity }) {
  const cat = getCategory(activity.category);
  const spotsLeft = Math.max(0, activity.capacity - activity.acceptedCount);
  const photo = activity.photos[0];

  return (
    <article className="relative flex h-full w-full flex-col overflow-hidden rounded-[30px] bg-white shadow-[0_30px_60px_-32px_rgba(15,27,51,0.55)] ring-1 ring-black/[0.06]">
      <div
        className="relative flex min-h-[138px] max-h-[220px] shrink-0 basis-[40%] flex-col justify-between overflow-hidden p-4"
        style={photo ? undefined : { background: categoryGradient(activity.category) }}
      >
        {photo ? (
          <img
            src={photo}
            alt=""
            className="absolute inset-0 h-full w-full object-cover"
            loading="lazy"
          />
        ) : (
          <div className="pointer-events-none absolute -bottom-10 -right-6 select-none text-[148px] leading-none opacity-25 -rotate-12">
            {cat.emoji}
          </div>
        )}
        <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(180deg,rgba(10,18,34,0.42)_0%,rgba(10,18,34,0.05)_42%,rgba(10,18,34,0.55)_100%)]" />

        <div className="relative flex items-start justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-white/20 px-3 py-1.5 text-[11px] font-semibold text-white backdrop-blur-md">
            <span>{cat.emoji}</span>
            {cat.label}
          </span>
          <span className="inline-flex max-w-[62%] items-center gap-1 truncate rounded-full bg-white/95 px-3 py-1.5 text-[11px] font-bold text-ink shadow-sm">
            <Clock3 className="h-3 w-3 shrink-0 text-ink/45" />
            <span className="truncate">{formatPlanTime(activity)}</span>
          </span>
        </div>

        <div className="relative flex items-end justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-black/25 px-3 py-1.5 text-[11px] font-medium text-white backdrop-blur-md">
            {activity.autoAccept ? (
              <>
                <Zap className="h-3 w-3" fill="currentColor" strokeWidth={0} />
                Instant join
              </>
            ) : (
              <>
                <LockKeyhole className="h-3 w-3" />
                Host approves
              </>
            )}
          </span>
          <span className="inline-flex items-center gap-1 rounded-full bg-white px-3 py-1.5 text-[11px] font-bold text-ink shadow-sm">
            {spotsLeft > 0
              ? `${spotsLeft} ${spotsLeft === 1 ? "spot" : "spots"} left`
              : "Full"}
          </span>
        </div>
      </div>

      <div className="flex min-h-0 flex-1 flex-col p-4 pt-3.5">
        <div className="flex items-center gap-2.5">
          <Avatar
            name={activity.host.name}
            src={activity.host.photos[0]}
            size={34}
          />
          <div className="min-w-0 flex-1">
            <p className="truncate text-[13px] font-bold leading-tight text-ink">
              {activity.host.name}
            </p>
            <p className="truncate text-[11px] text-ink/45">
              {[activity.host.year, activity.host.major].filter(Boolean).join(" · ")}
            </p>
          </div>
          {activity.audience !== "everyone" ? (
            <span className="shrink-0 rounded-full bg-cream px-2.5 py-1 text-[9.5px] font-bold uppercase tracking-[0.08em] text-brand-deep">
              {AUDIENCE_LABEL[activity.audience]}
            </span>
          ) : null}
        </div>

        <h2 className="mt-2.5 line-clamp-2 text-[21px] font-extrabold leading-[1.16] tracking-[-0.03em] text-ink">
          {activity.title}
        </h2>
        {activity.description ? (
          <p className="mt-1.5 line-clamp-2 text-[12.5px] leading-relaxed text-ink/55">
            {activity.description}
          </p>
        ) : null}

        <div className="mt-auto flex items-center justify-between gap-3 pt-3">
          <span className="flex min-w-0 items-center gap-1.5 text-[11.5px] font-medium text-ink/55">
            <MapPin className="h-3.5 w-3.5 shrink-0 text-ink/35" />
            <span className="truncate">{activity.location}</span>
          </span>
          <span className="flex shrink-0 items-center gap-1.5 text-[11.5px] font-medium text-ink/55">
            {activity.hideMembers ? (
              <LockKeyhole className="h-3.5 w-3.5 text-ink/35" />
            ) : (
              <Users className="h-3.5 w-3.5 text-ink/35" />
            )}
            {activity.hideMembers
              ? activity.acceptedCount === 0
                ? "Private list"
                : `${activity.acceptedCount} in`
              : activity.acceptedCount === 0
                ? "Be the first"
                : `${activity.acceptedCount} joined`}
          </span>
        </div>
      </div>
    </article>
  );
}
