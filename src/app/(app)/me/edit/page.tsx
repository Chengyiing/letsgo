"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { ArrowLeft, Check, Loader2 } from "lucide-react";
import {
  ProfileFields,
  type ProfileDraft,
} from "@/components/ProfileFields";
import { api } from "@/lib/client";
import type { User } from "@/lib/types";

export default function EditProfilePage() {
  const router = useRouter();
  const [loaded, setLoaded] = useState(false);
  const [draft, setDraft] = useState<ProfileDraft | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    api<{ user: User }>("/api/me")
      .then(({ user }) => {
        setDraft({
          name: user.name,
          year: user.year,
          major: user.major,
          bio: user.bio,
          interests: user.interests,
          photos: user.photos ?? [],
          age: user.age ? String(user.age) : "",
          gender: user.gender ?? "",
          relationshipStatus: user.relationshipStatus ?? "",
          showRelationship: user.showRelationship,
          openToDating: user.openToDating,
        });
        setLoaded(true);
      })
      .catch(() => router.replace("/login"));
  }, [router]);

  function set<K extends keyof ProfileDraft>(key: K, value: ProfileDraft[K]) {
    setDraft((prev) => (prev ? { ...prev, [key]: value } : prev));
  }

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (!draft) return;
    setError(null);
    if (!draft.name.trim() || !draft.year) {
      setError("Name and year can't be empty.");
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
      window.dispatchEvent(new Event("letsgo:refresh"));
      router.replace("/me");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn't save changes.");
      setSaving(false);
    }
  }

  if (!loaded || !draft) {
    return (
      <div className="flex h-full items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-brand" />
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
            Edit profile
          </h1>
          <p className="text-[10.5px] font-medium text-ink/40">
            What people see when you swipe
          </p>
        </div>
      </header>

      <form onSubmit={save} className="space-y-3 px-5 pt-4">
        <ProfileFields draft={draft} set={set} />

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
          className="btn btn-primary w-full py-3.5 text-[14px]"
        >
          {saving ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Check className="h-4 w-4" />
          )}
          Save changes
        </button>
      </form>
    </div>
  );
}
