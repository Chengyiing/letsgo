"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { ArrowRight, Loader2 } from "lucide-react";
import { AuthShell } from "@/components/AuthShell";
import {
  ProfileFields,
  type ProfileDraft,
} from "@/components/ProfileFields";
import { api } from "@/lib/client";
import type { User } from "@/lib/types";

const EMPTY: ProfileDraft = {
  name: "",
  year: "",
  major: "",
  bio: "",
  interests: [],
  photos: [],
  age: "",
  gender: "",
  relationshipStatus: "",
  showRelationship: false,
  openToDating: false,
};

export default function OnboardingPage() {
  const router = useRouter();
  const [checking, setChecking] = useState(true);
  const [draft, setDraft] = useState<ProfileDraft>(EMPTY);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let alive = true;
    api<{ user: User }>("/api/me")
      .then((d) => {
        if (!alive) return;
        if (d.user.onboarded) {
          router.replace("/discover");
          return;
        }
        const u = d.user;
        setDraft({
          name: u.name ?? "",
          year: u.year ?? "",
          major: u.major ?? "",
          bio: u.bio ?? "",
          interests: u.interests ?? [],
          photos: u.photos ?? [],
          age: u.age ? String(u.age) : "",
          gender: u.gender ?? "",
          relationshipStatus: u.relationshipStatus ?? "",
          showRelationship: u.showRelationship,
          openToDating: u.openToDating,
        });
        setChecking(false);
      })
      .catch(() => {
        if (alive) router.replace("/login");
      });
    return () => {
      alive = false;
    };
  }, [router]);

  function set<K extends keyof ProfileDraft>(key: K, value: ProfileDraft[K]) {
    setDraft((prev) => ({ ...prev, [key]: value }));
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (!draft.name.trim() || !draft.year) {
      setError("Add your name and pick a year to continue.");
      return;
    }
    setSaving(true);
    try {
      await api<{ user: User }>("/api/me", {
        method: "PATCH",
        body: JSON.stringify({
          ...draft,
          name: draft.name.trim(),
          age: draft.age ? Number(draft.age) : null,
          onboarded: true,
        }),
      });
      router.replace("/discover");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Couldn't save your profile."
      );
      setSaving(false);
    }
  }

  if (checking) {
    return (
      <AuthShell>
        <div className="flex h-40 items-center justify-center rounded-[28px] border border-black/[0.06] bg-white">
          <Loader2 className="h-6 w-6 animate-spin text-brand" />
        </div>
      </AuthShell>
    );
  }

  return (
    <AuthShell width="max-w-[520px]">
      <form onSubmit={submit}>
        <div className="mb-3 px-1">
          <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-brand">
            Step 2 of 2
          </p>
          <h1 className="mt-2 text-[27px] font-extrabold tracking-[-0.03em]">
            Make it yours
          </h1>
          <p className="mt-1 text-[13px] text-ink/50">
            This is what hosts and joiners see before they meet you — so it
            feels friendly, not awkward.
          </p>
        </div>

        <div className="space-y-3">
          <ProfileFields draft={draft} set={set} />
        </div>

        {error ? (
          <p
            role="alert"
            className="mt-3 rounded-xl border border-tartan/15 bg-tartan/[0.05] px-3 py-2 text-[12px] font-medium text-tartan"
          >
            {error}
          </p>
        ) : null}

        <button
          type="submit"
          disabled={saving}
          className="btn btn-primary mt-4 w-full py-3.5 text-[14px]"
        >
          {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
          Enter LetsGo
          {saving ? null : <ArrowRight className="h-4 w-4" />}
        </button>
      </form>
    </AuthShell>
  );
}
