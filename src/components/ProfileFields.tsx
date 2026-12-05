"use client";

import { Avatar } from "@/components/Avatar";
import { PhotoUpload } from "@/components/PhotoUpload";
import { INTERESTS } from "@/lib/categories";

export const YEARS = [
  "First-year",
  "Sophomore",
  "Junior",
  "Senior",
  "Master's",
  "PhD",
];

export interface ProfileDraft {
  name: string;
  year: string;
  major: string;
  bio: string;
  interests: string[];
  photos: string[];
  age: string;
  gender: string;
  relationshipStatus: string;
  showRelationship: boolean;
  openToDating: boolean;
}

const GENDERS = [
  { value: "woman", label: "Woman" },
  { value: "man", label: "Man" },
  { value: "nonbinary", label: "Nonbinary" },
];

const RELATIONSHIPS = [
  { value: "single", label: "Single" },
  { value: "taken", label: "Taken" },
  { value: "complicated", label: "It's complicated" },
];

export function ProfileFields({
  draft,
  set,
}: {
  draft: ProfileDraft;
  set: <K extends keyof ProfileDraft>(key: K, value: ProfileDraft[K]) => void;
}) {
  function toggleInterest(item: string) {
    if (draft.interests.includes(item)) {
      set(
        "interests",
        draft.interests.filter((x) => x !== item)
      );
    } else if (draft.interests.length < 6) {
      set("interests", [...draft.interests, item]);
    }
  }

  return (
    <>
      <div className="rounded-3xl border border-black/[0.05] bg-white p-4">
        <div className="flex items-center gap-4">
          <Avatar
            name={draft.name || "New Tartan"}
            src={draft.photos[0] ?? null}
            size={56}
            ring={false}
          />
          <div className="min-w-0 flex-1">
            <label className="label" htmlFor="name">
              Display name
            </label>
            <input
              id="name"
              className="input !py-2.5"
              placeholder="What should people call you?"
              maxLength={40}
              value={draft.name}
              onChange={(e) => set("name", e.target.value)}
            />
          </div>
        </div>

        <div className="mt-4">
          <span className="label">Photos</span>
          <PhotoUpload
            value={draft.photos}
            onChange={(urls) => set("photos", urls)}
            max={4}
            hint="First photo is your cover. Real photos help people feel at ease."
          />
        </div>

        <div className="mt-4">
          <span className="label">Year</span>
          <div className="flex flex-wrap gap-2">
            {YEARS.map((y) => (
              <button
                type="button"
                key={y}
                onClick={() => set("year", y)}
                className={`rounded-full px-3.5 py-2 text-[12px] font-semibold transition ${
                  draft.year === y
                    ? "bg-ink text-white shadow-sm"
                    : "border border-black/[0.08] bg-white text-ink/60 hover:border-black/20"
                }`}
              >
                {y}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-4">
          <label className="label" htmlFor="major">
            Major / program
          </label>
          <input
            id="major"
            className="input"
            placeholder="e.g. Information Systems"
            maxLength={60}
            value={draft.major}
            onChange={(e) => set("major", e.target.value)}
          />
        </div>

        <div className="mt-4">
          <label className="label" htmlFor="bio">
            One-liner about you
          </label>
          <textarea
            id="bio"
            className="input min-h-[76px] resize-none"
            placeholder="Coffee, museums, and last-minute plans…"
            maxLength={200}
            value={draft.bio}
            onChange={(e) => set("bio", e.target.value)}
          />
        </div>

        <div className="mt-4">
          <div className="flex items-baseline justify-between">
            <span className="label !mb-0">Interests</span>
            <span className="text-[10.5px] font-medium text-ink/35">
              {draft.interests.length}/6
            </span>
          </div>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {INTERESTS.map((item) => {
              const active = draft.interests.includes(item);
              return (
                <button
                  type="button"
                  key={item}
                  onClick={() => toggleInterest(item)}
                  className={`rounded-full px-3 py-1.5 text-[11.5px] font-semibold transition ${
                    active
                      ? "bg-brand/10 text-brand-deep ring-1 ring-brand/30"
                      : "bg-cream/60 text-ink/55 ring-1 ring-black/[0.04] hover:text-ink"
                  }`}
                >
                  {item}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      <div className="rounded-3xl border border-black/[0.05] bg-white p-4">
        <p className="text-[12.5px] font-extrabold">A little more</p>
        <p className="mt-0.5 text-[10.5px] text-ink/40">
          Optional. Shown only on your profile and to people in your plans.
        </p>

        <div className="mt-4 grid grid-cols-[92px_1fr] gap-3">
          <div>
            <label className="label" htmlFor="age">
              Age
            </label>
            <input
              id="age"
              className="input !px-3"
              type="number"
              inputMode="numeric"
              min={16}
              max={99}
              placeholder="—"
              value={draft.age}
              onChange={(e) => set("age", e.target.value)}
            />
          </div>
          <div>
            <span className="label">Gender</span>
            <div className="flex flex-wrap gap-1.5">
              {GENDERS.map((g) => (
                <button
                  type="button"
                  key={g.value}
                  onClick={() =>
                    set("gender", draft.gender === g.value ? "" : g.value)
                  }
                  className={`rounded-full px-3 py-2 text-[11.5px] font-semibold transition ${
                    draft.gender === g.value
                      ? "bg-ink text-white"
                      : "bg-cream/60 text-ink/55 ring-1 ring-black/[0.04] hover:text-ink"
                  }`}
                >
                  {g.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="mt-4">
          <span className="label">Relationship</span>
          <div className="flex flex-wrap gap-1.5">
            {RELATIONSHIPS.map((r) => (
              <button
                type="button"
                key={r.value}
                onClick={() =>
                  set(
                    "relationshipStatus",
                    draft.relationshipStatus === r.value ? "" : r.value
                  )
                }
                className={`rounded-full px-3 py-2 text-[11.5px] font-semibold transition ${
                  draft.relationshipStatus === r.value
                    ? "bg-ink text-white"
                    : "bg-cream/60 text-ink/55 ring-1 ring-black/[0.04] hover:text-ink"
                }`}
              >
                {r.label}
              </button>
            ))}
          </div>
          {draft.relationshipStatus ? (
            <Toggle
              className="mt-2.5"
              on={draft.showRelationship}
              onChange={(v) => set("showRelationship", v)}
              label="Show relationship status"
              description="Off by default — only you can see it."
            />
          ) : null}
        </div>

        <Toggle
          className="mt-4 border-t border-black/[0.05] pt-3.5"
          on={draft.openToDating}
          onChange={(v) => set("openToDating", v)}
          label="Open to dating"
          description="Adds a small tag. No matchmaking, no pressure."
        />
      </div>
    </>
  );
}

function Toggle({
  on,
  onChange,
  label,
  description,
  className = "",
}: {
  on: boolean;
  onChange: (value: boolean) => void;
  label: string;
  description: string;
  className?: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      onClick={() => onChange(!on)}
      className={`flex w-full items-center justify-between gap-3 text-left ${className}`}
    >
      <span>
        <span className="block text-[12px] font-semibold text-ink">{label}</span>
        <span className="mt-0.5 block text-[10.5px] leading-relaxed text-ink/40">
          {description}
        </span>
      </span>
      <span
        className={`relative h-6 w-11 shrink-0 rounded-full transition ${
          on ? "bg-brand" : "bg-ink/15"
        }`}
      >
        <span
          className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all ${
            on ? "left-[22px]" : "left-0.5"
          }`}
        />
      </span>
    </button>
  );
}
