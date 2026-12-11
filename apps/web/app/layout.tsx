// Root layout for the Next.js app. Wraps every page with the HTML shell,
// global styles, fonts and the display settings bar.
// Fonts and settings: docs/specs/accessibility/display-preferences.md
import type { Metadata } from "next";
import { Atkinson_Hyperlegible, Fraunces } from "next/font/google";
import { DisplaySettings } from "@/components/DisplaySettings";
import { APPLY_FONT_BEFORE_PAINT } from "@/lib/preferences";
import "./globals.css";

const storyFont = Fraunces({ subsets: ["latin"], weight: ["400", "600", "700"], variable: "--font-story" });
const readableFont = Atkinson_Hyperlegible({ subsets: ["latin"], weight: ["400", "700"], variable: "--font-readable" });

export const metadata: Metadata = {
  title: "StoryCode",
  description: "Story-based coding challenges.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    // The inline script may set data-font before React hydrates.
    <html lang="en" className={`${storyFont.variable} ${readableFont.variable}`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: APPLY_FONT_BEFORE_PAINT }} />
      </head>
      <body className="app-font mx-auto max-w-2xl px-4 py-10 text-neutral-900 antialiased">
        <DisplaySettings />
        {children}
      </body>
    </html>
  );
}
