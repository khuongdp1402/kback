import Link from "next/link";
import { Logo } from "@/components/logo";
import { LinkButton } from "@/components/ui/button";
import { ThemeToggle } from "@/components/theme-toggle";
import { auth } from "@/lib/auth";

export async function SiteHeader() {
  const session = await auth();

  return (
    <header className="app-hide sticky top-0 z-40 border-b border-border bg-background/80 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
        <Logo />
        <nav className="hidden items-center gap-8 text-sm font-medium text-muted-foreground md:flex">
          <Link href="/deals" className="font-semibold text-brand-text hover:text-brand-text">
            🔥 Deal hot
          </Link>
          <Link href="/#how-it-works" className="hover:text-foreground">
            Cách hoạt động
          </Link>
          <Link href="/#shops" className="hover:text-foreground">
            Đối tác
          </Link>
          <Link href="/#faq" className="hover:text-foreground">
            Câu hỏi thường gặp
          </Link>
        </nav>
        <div className="flex items-center gap-2">
          <ThemeToggle />
          <Link href="/deals" className="text-sm font-semibold text-brand-text md:hidden">
            🔥 Deal
          </Link>
          {session?.user ? (
            <LinkButton href="/dashboard" size="sm">
              Vào trang cá nhân
            </LinkButton>
          ) : (
            <>
              <LinkButton href="/login" variant="ghost" size="sm" className="hidden sm:inline-flex">
                Đăng nhập
              </LinkButton>
              <LinkButton href="/register" size="sm">
                Đăng ký miễn phí
              </LinkButton>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
