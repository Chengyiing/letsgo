"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import {
  ArrowLeft,
  CalendarDays,
  Heart,
  Loader2,
  MapPin,
  Users,
} from "lucide-react";
import { Avatar } from "@/components/Avatar";
import { getCategory } from "@/lib/categories";
import { api } from "@/lib/client";
import { formatPlanTime } from "@/lib/time";
import type { PublicProfile } from "@/lib/types";

export default function PublicProfilePage() {
  const router = useRouter();
  const params = useParams<{ id: string }>();
  const id = params?.id;
  const [data, setData] = useState<PublicProfile | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!id) return;
    api<PublicProfile>(`/api/users/${id}`)
      .then(setData)
      .catch((err) =>
        setError(err instanceof Error ? err.message : "Couldn't load profile.")
      );
  }, [id]);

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
        <Loader2 className="h-6 w-6 animate-spin text-brand" />
      </div>
    );
  }

  const { user, plans } = data;
  const relationship =
    user.relationshipStatus === "taken"
      ? "In a relationship"
      : user.relationshipStatus === "single"
        ? "Single"
        : user.relationshipStatus === "complicated"
          ? "It's complicated"
          : null;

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
            {user.name}
          </h1>
          <p className="text-[10.5px] font-medium text-ink/40">
            {[user.year, user.major].filter(Boolean).join(" · ") || "Tartan"}
          </p>
        </div>
      </header>

      <div className="px-5 pt-4">
        <div className="overflow-hidden rounded-[28px] border border-black/[0.05] bg-white shadow-[0_18px_40px_-34px_rgba(15,27,51,0.5)]">
          {user.photos.length > 0 ? (
            <div className="no-scrollbar flex snap-x snap-mandatory overflow-x-auto">
              {user.photos.map((photo) => (
                <img
                  key={photo}
                  src={photo}
                  alt={`${user.name}`}
                  className="h-[300px] w-full shrink-0 snap-center object-cover"
                />
              ))}
            </div>
          ) : (
            <div className="flex h-[220px] items-center justify-center bg-[linear-gradient(135deg,#FEDA75_0%,#D62976_55%,#962FBF_100%)]">
              <Avatar
                name={user.name}
                size={96}
                ring={false}
                className="ring-4 ring-white/40"
              />
            </div>
          )}

          <div className="p-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="text-[23px] font-extrabold leading-tight tracking-[-0.03em]">
                  {user.name}
                </h2>
                <p className="mt-0.5 text-[12px] font-medium text-ink/45">
                  {[user.year, user.major, user.age ? `${user.age}` : null]
                    .filter(Boolean)
                    .join(" · ")}
                  {user.gender
                    ? ` · ${
                        user.gender === "nonbinary"
                          ? "Nonbinary"
                          : user.gender === "woman"
                            ? "Woman"
                            : "Man"
                      }`
                    : ""}
                </p>
              </div>
              {user.openToDating ? (
                <span className="inline-flex shrink-0 items-center gap-0.5 rounded-full bg-[#FFF1F6] px-1.5 py-[1.5px] text-[8.5px] font-semibold text-[#B4517A]">
                  <Heart className="h-2 w-2" fill="currentColor" />
                  Open to dating
                </span>
              ) : null}
            </div>

            {user.bio ? (
              <p className="mt-2.5 text-[13px] leading-relaxed text-ink/60">
                {user.bio}
              </p>
            ) : null}

            {user.interests.length > 0 ? (
              <div className="mt-3 flex flex-wrap gap-1.5">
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

            {relationship ? (
              <p className="mt-3 inline-flex rounded-full bg-cream/60 px-2.5 py-1 text-[10px] font-semibold text-ink/45">
                {relationship}
              </p>
            ) : null}
          </div>
        </div>

        <div className="mt-4">
          <h3 className="mb-1.5 px-1 text-[13.5px] font-extrabold">
            Hosting
          </h3>
          {plans.length === 0 ? (
            <div className="rounded-3xl border border-black/[0.05] bg-white px-4 py-5 text-center">
              <p className="text-[11.5px] text-ink/40">
                No live plans right now. Say hi in a chat to plan something.
              </p>
            </div>
          ) : (
            <div className="overflow-hidden rounded-3xl border border-black/[0.05] bg-white">
              {plans.map((plan) => {
                const cat = getCategory(plan.category);
                const spots = Math.max(
                  0,
                  plan.capacity - plan.acceptedCount
                );
                return (
                  <Link
                    key={plan.id}
                    href={`/activity/${plan.id}`}
                    className="flex items-center gap-3 border-b border-black/[0.04] px-3.5 py-3 last:border-b-0 transition hover:bg-cream/30"
                  >
                    <div
                      className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl text-[19px]"
                      style={{ background: cat.soft }}
                    >
                      {cat.emoji}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[12.5px] font-bold">
                        {plan.title}
                      </p>
                      <p className="mt-0.5 flex items-center gap-1 truncate text-[10.5px] text-ink/40">
                        <CalendarDays className="h-3 w-3 shrink-0" />
                        {formatPlanTime(plan)}
                      </p>
                      <p className="mt-0.5 flex items-center gap-1 truncate text-[10.5px] text-ink/40">
                        <MapPin className="h-3 w-3 shrink-0" />
                        {plan.location}
                      </p>
                    </div>
                    <span className="flex shrink-0 items-center gap-1 rounded-full bg-cream/70 px-2 py-1 text-[9.5px] font-bold text-ink/50">
                      <Users className="h-3 w-3" />
                      {spots > 0 ? `${spots} left` : "Full"}
                    </span>
                  </Link>
                );
              })}
            </div>
          )}
        </div>

        <p className="mt-5 px-2 text-center text-[10.5px] leading-relaxed text-ink/30">
          You&apos;ll see everyone in a plan before you show up — no cold
          introductions.
        </p>
      </div>
    </div>
  );
}
