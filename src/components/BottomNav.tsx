"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Compass,
  MessageCircle,
  Plus,
  UserRound,
  type LucideIcon,
} from "lucide-react";

const ITEMS: Array<{
  href: string;
  label: string;
  icon: LucideIcon;
  highlight?: boolean;
  badge?: boolean;
}> = [
  { href: "/discover", label: "Discover", icon: Compass },
  { href: "/chats", label: "Chats", icon: MessageCircle, badge: true },
  { href: "/create", label: "Post", icon: Plus, highlight: true },
  { href: "/me", label: "Me", icon: UserRound },
];

export function BottomNav({ pending = 0 }: { pending?: number }) {
  const pathname = usePathname();

  return (
    <nav className="relative z-30 shrink-0 border-t border-black/[0.05] bg-white/65 px-2 pb-[max(8px,env(safe-area-inset-bottom))] pt-1.5 backdrop-blur-2xl">
      <div className="grid grid-cols-4">
        {ITEMS.map((item) => {
          const active =
            pathname === item.href || pathname.startsWith(`${item.href}/`);
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex flex-col items-center gap-1 py-1 text-[10px] font-semibold ${
                active ? "text-ink" : "text-ink/40"
              }`}
            >
              <span className="relative flex h-8 items-center justify-center">
                {item.highlight ? (
                  <span
                    className={`bg-ig flex h-11 w-11 -translate-y-2 items-center justify-center rounded-full text-white shadow-[0_12px_24px_-10px_rgba(214,41,118,0.6)] ring-4 ring-white ${
                      active ? "scale-105" : ""
                    }`}
                  >
                    <Icon className="h-[22px] w-[22px]" strokeWidth={2.6} />
                  </span>
                ) : (
                  <span className="flex h-8 w-8 items-center justify-center">
                    <Icon
                      className="h-[21px] w-[21px]"
                      strokeWidth={active ? 2.5 : 2}
                    />
                    {item.badge && pending > 0 ? (
                      <span className="absolute -right-1 -top-0.5 flex h-[15px] min-w-[15px] items-center justify-center rounded-full bg-tartan px-1 text-[9px] font-bold leading-none text-white ring-2 ring-white">
                        {pending > 9 ? "9+" : pending}
                      </span>
                    ) : null}
                  </span>
                )}
              </span>
              <span className={item.highlight ? "-mt-1" : ""}>
                {item.label}
              </span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
