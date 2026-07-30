import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";

import "./globals.scss";

const SITE_URL = "https://dankane2029.github.io/word-up";
const DESCRIPTION = "A Wordle clone you can play as many times as you like — no daily wait.";

export const metadata: Metadata = {
  // Makes the Open Graph URLs below absolute, which they must be to unfurl.
  metadataBase: new URL(SITE_URL),
  title: "Word-Up — a Wordle clone",
  description: DESCRIPTION,
  applicationName: "Word-Up",
  authors: [{ name: "Dan Kane", url: "https://github.com/DanKane2029" }],
  keywords: ["wordle", "word game", "puzzle", "react", "next.js"],
  openGraph: {
    type: "website",
    url: SITE_URL,
    title: "Word-Up — a Wordle clone",
    description: DESCRIPTION,
    siteName: "Word-Up",
  },
  twitter: {
    card: "summary",
    title: "Word-Up — a Wordle clone",
    description: DESCRIPTION,
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  // The board is sized to fit the viewport, so zooming out gains nothing while
  // `interactive-widget` keeps the on-screen keyboard from shoving the layout.
  interactiveWidget: "resizes-content",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#ffffff" },
    { media: "(prefers-color-scheme: dark)", color: "#121213" },
  ],
};

export default function RootLayout({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
