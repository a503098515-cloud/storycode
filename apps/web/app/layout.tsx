// Root layout for the Next.js app. Wraps every page with the HTML shell and
// global styles. No layout logic — just structure and metadata.
import type { Metadata } from "next";
import { Fraunces } from "next/font/google";
import "./globals.css";

const storycodeFont = Fraunces({ subsets: ["latin"], weight: ["400", "600", "700"] });

export const metadata: Metadata = {
  title: "StoryCode",
  description: "Story-based coding challenges.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className={`${storycodeFont.className} mx-auto max-w-2xl px-4 py-10 text-neutral-900 antialiased`}>
        {children}
      </body>
    </html>
  );
}
