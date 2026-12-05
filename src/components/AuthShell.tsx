import { Brand } from "@/components/Brand";

export function AuthShell({
  children,
  width = "max-w-[420px]",
}: {
  children: React.ReactNode;
  width?: string;
}) {
  return (
    <div className="relative min-h-[100dvh] overflow-x-hidden bg-[#fbfafb]">
      <div className="pointer-events-none absolute -right-28 -top-28 h-[440px] w-[440px] rounded-full bg-[#FEDA75]/30 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-36 -left-24 h-[420px] w-[420px] rounded-full bg-[#D62976]/12 blur-3xl" />
      <div className="pointer-events-none absolute left-1/2 top-1/3 h-[300px] w-[300px] -translate-x-1/2 rounded-full bg-[#962FBF]/10 blur-3xl" />

      <div className="relative flex min-h-[100dvh] flex-col items-center justify-center px-5 py-8">
        <div className={`w-full ${width}`}>
          <div className="mb-6 flex justify-center">
            <Brand />
          </div>
          {children}
          <p className="mt-5 text-center text-[11px] leading-relaxed text-ink/35">
            CMU students only · Good days start together.
          </p>
        </div>
      </div>
    </div>
  );
}
