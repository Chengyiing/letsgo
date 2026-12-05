export function BrandMark({
  size = 36,
  className = "",
}: {
  size?: number;
  className?: string;
}) {
  return (
    <span
      className={`relative inline-flex shrink-0 items-center justify-center overflow-hidden rounded-[26%] bg-white ring-1 ring-black/[0.06] shadow-[0_8px_18px_-10px_rgba(20,20,22,0.45)] ${className}`}
      style={{ width: size, height: size }}
    >
      <img
        src="/logo-mark.png"
        alt=""
        width={size}
        height={size}
        className="h-full w-full object-cover"
        draggable={false}
      />
    </span>
  );
}

export function Brand({
  className = "",
  light = false,
}: {
  className?: string;
  light?: boolean;
}) {
  return (
    <div className={`flex items-center gap-2 ${className}`}>
      <BrandMark size={36} />
      <span
        className={`text-[21px] font-extrabold tracking-[-0.045em] ${
          light ? "text-white" : "text-ink"
        }`}
      >
        letsgo<span className="ig-text">.</span>
      </span>
    </div>
  );
}
