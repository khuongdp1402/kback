"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Icon, type IconName } from "@/components/icons";

const navItems: { href: string; label: string; icon: IconName; sidebarOnly?: boolean }[] = [
  { href: "/dashboard", label: "Trang chủ", icon: "home" },
  { href: "/shops", label: "Sàn", icon: "deals" },
  { href: "/transactions", label: "Đơn hàng", icon: "clock", sidebarOnly: true },
  { href: "/stats", label: "Thống kê", icon: "stats" },
  { href: "/wallet", label: "Ví", icon: "wallet" },
];

const secondaryNavItems: typeof navItems = [{ href: "/telegram", label: "Telegram Bot", icon: "chat" }];

export function DashboardSidebarNav() {
  const pathname = usePathname();

  return (
    <nav className="space-y-1">
      {[...navItems, ...secondaryNavItems].map((item) => {
        const active = pathname === item.href;
        return (
          <Link
            key={item.href}
            href={item.href}
            className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors ${
              active
                ? "bg-brand-light text-brand-dark"
                : "text-muted-foreground hover:bg-surface-muted hover:text-foreground"
            }`}
          >
            <Icon name={item.icon} />
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}

export function DashboardBottomNav() {
  const pathname = usePathname();

  return (
    <nav className="app-hide fixed inset-x-0 bottom-0 z-40 flex border-t border-border bg-surface/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden">
      {navItems.filter((i) => !i.sidebarOnly).map((item) => {
        const active = pathname === item.href;
        return (
          <Link
            key={item.href}
            href={item.href}
            className={`flex flex-1 flex-col items-center gap-0.5 py-2 text-[11px] font-medium ${
              active ? "text-brand-text" : "text-muted-foreground"
            }`}
          >
            <Icon name={item.icon} />
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}
