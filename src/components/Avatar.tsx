const GRADIENTS: Array<[string, string]> = [
  ["#FBBF24", "#F97316"],
  ["#F9A8D4", "#BE185D"],
  ["#C4B5FD", "#7C3AED"],
  ["#A7F3D0", "#0F9D74"],
  ["#FDA4AF", "#E11D48"],
  ["#FDE68A", "#EA580C"],
  ["#DDD6FE", "#6D28D9"],
  ["#99F6E4", "#0D9488"],
];

function hashName(name: string): number {
  let h = 0;
  for (let i = 0; i < name.length; i++) {
    h = (h * 31 + name.charCodeAt(i)) % 9973;
  }
  return h;
}

function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export function Avatar({
  name,
  size = 40,
  ring = true,
  src = null,
  className = "",
}: {
  name: string;
  size?: number;
  ring?: boolean;
  src?: string | null;
  className?: string;
}) {
  const [from, to] = GRADIENTS[hashName(name || "?") % GRADIENTS.length];
  return (
    <span
      className={`relative inline-flex shrink-0 select-none items-center justify-center overflow-hidden rounded-full font-bold text-white ${
        ring ? "ring-2 ring-white/80" : ""
      } ${className}`}
      style={{
        width: size,
        height: size,
        fontSize: Math.max(10, Math.round(size * 0.36)),
        background: `linear-gradient(140deg, ${from} 0%, ${to} 100%)`,
      }}
    >
      {src ? (
        <img
          src={src}
          alt={name}
          className="absolute inset-0 h-full w-full object-cover"
          loading="lazy"
        />
      ) : (
        initials(name)
      )}
    </span>
  );
}
