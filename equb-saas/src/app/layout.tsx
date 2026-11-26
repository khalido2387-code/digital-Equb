import type { Metadata } from "next";
import { TmaProvider } from "@/components/providers/tma-provider";
import { Toaster } from "@/components/ui/sonner";
import "./globals.css";

export const metadata: Metadata = {
  title: "Digital Equb",
  description: "Transparent Telegram Mini App for managing Equbs",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className="dark">
      <body className="min-h-dvh bg-background text-foreground antialiased">
        <TmaProvider>{children}</TmaProvider>
        <Toaster theme="dark" position="top-center" richColors />
      </body>
    </html>
  );
}