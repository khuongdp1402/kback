"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";

function Icon({ children }: { children: ReactNode }) {
  return (
    <svg
      viewBox="0 0 24 24"
      className="h-6 w-6"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {children}
    </svg>
  );
}

const icons = {
  home: (
    <Icon>
      <path d="M3 10.5 12 3l9 7.5" />
      <path d="M5 9.5V20h14V9.5" />
      <path d="M10 20v-5h4v5" />
    </Icon>
  ),
  shop: (
    <Icon>
      <path d="M4 8h16l-1.2 11.1a1 1 0 0 1-1 .9H6.2a1 1 0 0 1-1-.9L4 8Z" />
      <path d="M9 8V6.5a3 3 0 0 1 6 0V8" />
    </Icon>
  ),
  orders: (
    <Icon>
      <path d="M6 3h12v18l-3-2-3 2-3-2-3 2V3Z" />
      <path d="M9 8h6M9 12h6" />
    </Icon>
  ),
  wallet: (
    <Icon>
      <rect x="3" y="6" width="18" height="14" rx="3" />
      <path d="M16 13h2" />
      <path d="M6 6V5a2 2 0 0 1 2-2h9" />
    </Icon>
  ),
  telegram: (
    <Icon>
      <path d="m21 4-18 7 6 2 2 6 3-4 5 4 2-15Z" />
      <path d="m9 13 7-5" />
    </Icon>
  ),
};

const navItems = [
  { href: "/dashboard", label: "Trang chủ", icon: icons.home },
  { href: "/shops", label: "Sàn", icon: icons.shop },
  { href: "/transactions", label: "Đơn hàng", icon: icons.orders },
  { href: "/wallet", label: "Ví", icon: icons.wallet },
];

const secondaryNavItems = [{ href: "/telegram", label: "Telegram Bot", icon: icons.telegram }];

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
            {item.icon}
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
    <nav className="fixed inset-x-0 bottom-0 z-40 flex border-t border-border bg-surface/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden">
      {navItems.map((item) => {
        const active = pathname === item.href;
        return (
          <Link
            key={item.href}
            href={item.href}
            className={`flex flex-1 flex-col items-center gap-0.5 py-2 text-[11px] font-medium ${
              active ? "text-brand" : "text-muted-foreground"
            }`}
          >
            {item.icon}
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}
