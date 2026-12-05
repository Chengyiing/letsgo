"use client";

import { useRef, useState } from "react";
import { ImagePlus, Loader2, X } from "lucide-react";

export function PhotoUpload({
  value,
  onChange,
  max = 4,
  hint,
}: {
  value: string[];
  onChange: (urls: string[]) => void;
  max?: number;
  hint?: string;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function pick(e: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files ?? []);
    e.target.value = "";
    if (files.length === 0) return;
    setError(null);
    setBusy(true);
    const urls = [...value];
    try {
      for (const file of files) {
        if (urls.length >= max) break;
        if (file.size > 6 * 1024 * 1024) {
          throw new Error(`${file.name} is over 6 MB.`);
        }
        const form = new FormData();
        form.append("file", file);
        const res = await fetch("/api/uploads", { method: "POST", body: form });
        const data = (await res.json().catch(() => null)) as {
          url?: string;
          error?: string;
        } | null;
        if (!res.ok || !data?.url) {
          throw new Error(data?.error ?? "Upload failed. Try another image.");
        }
        urls.push(data.url);
      }
      onChange(urls);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Upload failed.");
    } finally {
      setBusy(false);
    }
  }

  function remove(url: string) {
    onChange(value.filter((u) => u !== url));
  }

  return (
    <div>
      <div className="flex flex-wrap gap-2">
        {value.map((url, i) => (
          <div
            key={url}
            className="group relative h-[86px] w-[86px] overflow-hidden rounded-2xl bg-cream ring-1 ring-black/[0.06]"
          >
            <img src={url} alt="" className="h-full w-full object-cover" />
            {i === 0 ? (
              <span className="absolute bottom-1 left-1 rounded-full bg-ink/70 px-1.5 py-0.5 text-[8px] font-bold uppercase tracking-[0.08em] text-white backdrop-blur">
                Cover
              </span>
            ) : null}
            <button
              type="button"
              onClick={() => remove(url)}
              aria-label="Remove photo"
              className="absolute right-1 top-1 flex h-5 w-5 items-center justify-center rounded-full bg-ink/70 text-white backdrop-blur transition hover:bg-ink"
            >
              <X className="h-3 w-3" strokeWidth={2.6} />
            </button>
          </div>
        ))}

        {value.length < max ? (
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            disabled={busy}
            className="flex h-[86px] w-[86px] flex-col items-center justify-center gap-1 rounded-2xl border border-dashed border-black/15 bg-cream/40 text-ink/40 transition hover:border-brand/40 hover:text-brand disabled:opacity-60"
          >
            {busy ? (
              <Loader2 className="h-5 w-5 animate-spin" />
            ) : (
              <ImagePlus className="h-5 w-5" />
            )}
            <span className="text-[9.5px] font-semibold">
              {value.length === 0 ? "Add photo" : "Add"}
            </span>
          </button>
        ) : null}
      </div>

      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        multiple={max - value.length > 1}
        className="hidden"
        onChange={pick}
      />

      {error ? (
        <p className="mt-1.5 text-[10.5px] font-medium text-tartan">{error}</p>
      ) : hint ? (
        <p className="mt-1.5 text-[10.5px] text-ink/35">{hint}</p>
      ) : null}
    </div>
  );
}
