import type { Metadata } from "next";
import { Be_Vietnam_Pro } from "next/font/google";
import { AppSessionProvider } from "@/components/session-provider";
import { PwaRegister } from "@/components/pwa-register";
import "./globals.css";

const beVietnamPro = Be_Vietnam_Pro({
  variable: "--font-sans",
  subsets: ["latin", "vietnamese"],
  weight: ["400", "500", "600", "700", "800"],
});

const themeInit = `try{var t=localStorage.getItem("kback-theme");if(t==="dark"||t==="light")document.documentElement.dataset.theme=t}catch(e){}try{if(/[?&]app=1(&|$)/.test(location.search))sessionStorage.setItem("kback-app","1");if(/[?&]app=1(&|$)/.test(location.search)||sessionStorage.getItem("kback-app")==="1")document.documentElement.dataset.app="1"}catch(e){}`;

export const metadata: Metadata = {
  title: "KBack — Mua sắm thật, hoàn tiền thật",
  description:
    "Nhận hoàn tiền mỗi khi mua sắm trên Shopee, Lazada, Tiki và ShopeeFood. Đăng ký miễn phí, rút tiền dễ dàng.",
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
  themeColor: "#fcc988",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="vi"
      className={`${beVietnamPro.variable} h-full antialiased`}
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInit }} />
      </head>
      <body className="min-h-full flex flex-col bg-background text-foreground">
        <PwaRegister />
        <AppSessionProvider>{children}</AppSessionProvider>
      </body>
    </html>
  );
}
