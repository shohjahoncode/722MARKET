import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import "./globals.css";

const inter = Inter({ subsets: ["latin", "cyrillic"], variable: "--font-inter", display: "swap" });

export const metadata: Metadata = {
  title: { default: "722 MARKET — Xonqa onlayn supermarketi", template: "%s | 722 MARKET" },
  description: "722 MARKET — Xorazm viloyati, Xonqa tumani. Yangi oziq-ovqat va uy-ro‘zg‘or mahsulotlari, tez yetkazib berish.",
  applicationName: "722 MARKET",
  icons: { icon: "/icon.png", apple: "/apple-icon.png" },
};
export const viewport: Viewport = { themeColor: "#1747C5", width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="uz" className={inter.variable}>
      <body className="font-sans">{children}</body>
    </html>
  );
}
