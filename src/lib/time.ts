export function formatWhen(ts: number): string {
  const d = new Date(ts);
  const now = new Date();
  const day = (x: Date) =>
    new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime();
  const diffDays = Math.round((day(d) - day(now)) / 86_400_000);
  const time = d.toLocaleTimeString("en-US", {
    hour: "numeric",
    minute: "2-digit",
  });

  if (diffDays === 0) return `Today · ${time}`;
  if (diffDays === 1) return `Tomorrow · ${time}`;
  if (diffDays === -1) return `Yesterday · ${time}`;
  if (diffDays > 1 && diffDays < 7) {
    return `${d.toLocaleDateString("en-US", { weekday: "short" })} · ${time}`;
  }
  return `${d.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
  })} · ${time}`;
}

export function formatDate(ts: number): string {
  return new Date(ts).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
  });
}

export function formatPlanTime(plan: {
  startsAt: number;
  endsAt: number | null;
  timeMode: string;
  flexMinutes: number;
}): string {
  if (plan.timeMode === "range" && plan.endsAt) {
    return `${formatDate(plan.startsAt)} – ${formatDate(plan.endsAt)}`;
  }
  if (plan.timeMode === "tbd") {
    return `Sometime soon · date TBD`;
  }
  const base = formatWhen(plan.startsAt);
  if (plan.timeMode === "flexible" && plan.flexMinutes > 0) {
    const label =
      plan.flexMinutes >= 1440
        ? "±1 day"
        : plan.flexMinutes >= 60
          ? `±${Math.round(plan.flexMinutes / 60)}h`
          : `±${plan.flexMinutes}m`;
    return `${base} ${label}`;
  }
  return base;
}

export function formatClock(ts: number): string {
  return new Date(ts).toLocaleTimeString("en-US", {
    hour: "numeric",
    minute: "2-digit",
  });
}

export function formatAgo(ts: number): string {
  const diff = Date.now() - ts;
  const mins = Math.floor(diff / 60_000);
  if (mins < 1) return "now";
  if (mins < 60) return `${mins}m`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h`;
  const days = Math.floor(hours / 24);
  if (days === 1) return "yesterday";
  if (days < 7) return `${days}d`;
  return new Date(ts).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
  });
}

export function nextAt(hour: number, minute = 0, addDays = 0): number {
  const d = new Date();
  d.setDate(d.getDate() + addDays);
  d.setHours(hour, minute, 0, 0);
  if (addDays === 0 && d.getTime() <= Date.now()) {
    d.setDate(d.getDate() + 1);
  }
  return d.getTime();
}
