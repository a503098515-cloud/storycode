// Root layout for the Next.js app. Applies global styles and appearance controls.
import type { Metadata } from "next";
import { Atkinson_Hyperlegible, Fraunces } from "next/font/google";
import { APPLY_FONT_BEFORE_PAINT } from "@/lib/preferences";
import "./globals.css";

const storycodeFont = Fraunces({
  subsets: ["latin"],
  weight: ["400", "600", "700"],
  variable: "--font-story",
});
const readableFont = Atkinson_Hyperlegible({
  subsets: ["latin"],
  weight: ["400", "700"],
  variable: "--font-readable",
});
const initializeAppearance = `try {
  const theme = localStorage.getItem("storycode.appearance.theme");
  if (theme === "light" || theme === "dark") {
    document.documentElement.dataset.theme = theme;
  }
  const fontSize = localStorage.getItem("storycode.appearance.fontSize");
  if (fontSize === "small" || fontSize === "medium" || fontSize === "large") {
    const fontSizePixels = fontSize === "small" ? 14 : fontSize === "large" ? 18 : 16;
    document.documentElement.style.fontSize = fontSizePixels + "px";
  }
  const lineSpacing = localStorage.getItem("storycode.appearance.lineSpacing");
  const lineHeight = lineSpacing === "compact" ? "1.35"
    : lineSpacing === "relaxed" ? "1.8"
      : lineSpacing === "standard" ? "1.5"
        : null;
  if (lineHeight) {
    document.documentElement.style.setProperty("--app-line-height", lineHeight);
  }
  if (localStorage.getItem("storycode.appearance.highContrast") === "true") {
    document.documentElement.dataset.contrast = "high";
  }
} catch {}`;

export const metadata: Metadata = {
  title: "StoryCode",
  description: "Story-based coding challenges.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="en"
      className={`${storycodeFont.variable} ${readableFont.variable}`}
      suppressHydrationWarning
    >
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `${initializeAppearance}\n${APPLY_FONT_BEFORE_PAINT}`,
          }}
        />
      </head>
      <body className="app-font mx-auto max-w-2xl px-4 py-10 text-neutral-900 antialiased">
        {children}
      </body>
    </html>
  );
}
