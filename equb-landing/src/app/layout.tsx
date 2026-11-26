import type { Metadata } from "next";
import {
  JetBrains_Mono,
  Noto_Sans_Ethiopic,
  Plus_Jakarta_Sans,
} from "next/font/google";
import { SITE_CONFIG } from "@/lib/landing-config";
import "./globals.css";

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  variable: "--font-sans",
});

const ethiopic = Noto_Sans_Ethiopic({
  subsets: ["ethiopic"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-ethiopic",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-mono",
});

export const metadata: Metadata = {
  title: `${SITE_CONFIG.brandName} — Non-Custodial Equb Management Inside Telegram`,
  description:
    "Run your Ethiopian Equb directly inside Telegram. Verify Telebirr & CBE receipts, stop duplicate screenshots, automate reminders, and keep 100% of funds with the Sebsabi.",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html
      lang="en"
      className={`${plusJakarta.variable} ${ethiopic.variable} ${jetbrainsMono.variable} dark scroll-smooth`}
    >
      <body className="min-h-dvh bg-[#06080C] font-sans text-zinc-100 antialiased selection:bg-emerald-500/30 selection:text-emerald-200">
        {children}
      </body>
    </html>
  );
}