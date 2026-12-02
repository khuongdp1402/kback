import Link from "next/link";
import { Mascot } from "@/components/mascot";

export function Logo({ className = "" }: { className?: string }) {
  return (
    <Link
      href="/"
      className={`inline-flex items-center gap-2 font-semibold tracking-tight ${className}`}
      aria-label="KBack — trang chủ"
    >
      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-brand-light">
        <Mascot className="h-8 w-8" title="" />
      </span>
      <span className="text-xl font-bold text-foreground">
        K<span className="text-brand">Back</span>
      </span>
    </Link>
  );
}
