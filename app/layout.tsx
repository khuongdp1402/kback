import type { Metadata } from "next";
import { Geist, Geist_Mono, Fraunces } from "next/font/google";
import { AppSessionProvider } from "@/components/session-provider";
import { PwaRegister } from "@/components/pwa-register";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin", "vietnamese"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const fraunces = Fraunces({
  variable: "--font-fraunces",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  style: ["normal", "italic"],
});

export const metadata: Metadata = {
  title: "KBack — Mua sắm thật, hoàn tiền thật",
  description:
    "Nhận hoàn tiền mỗi khi mua sắm trên Shopee, Lazada, Tiki, TikTok Shop và ShopeeFood. Đăng ký miễn phí, rút tiền dễ dàng.",
  manifest: "/manifest.json",
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "KBack",
  },
  icons: {
    icon: "/icons/mascot.svg",
    apple: "/icons/icon-192.png",
  },
};

export const viewport = {
  themeColor: "#d6336c",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="vi"
      className={`${geistSans.variable} ${geistMono.variable} ${fraunces.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-background text-foreground">
        <PwaRegister />
        <AppSessionProvider>{children}</AppSessionProvider>
      </body>
    </html>
  );
}
