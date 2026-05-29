import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import Link from "next/link";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "LLM Dashboard",
  description: "Frontend-only prototype dashboard",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ko" className={`${geistSans.variable} ${geistMono.variable}`}>
      <body>
        <header className="topbar">
          <div className="topbar-inner">
            <Link href="/" className="brand">
              LLM Dashboard
            </Link>
            <nav className="nav">
              <Link href="/test">테스트</Link>
              <Link href="/experiments">실험 목록</Link>
            </nav>
          </div>
        </header>
        <main className="page-container">{children}</main>
      </body>
    </html>
  );
}
