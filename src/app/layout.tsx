import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Viral Siphon Mapper",
  description: "Reply Video Arbitrage Tracker for TikTok Shop Affiliates",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>
        {children}
      </body>
    </html>
  );
}
