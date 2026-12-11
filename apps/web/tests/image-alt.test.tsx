// Every image in the web app has a text alternative: an `alt` attribute
// (empty for decorative images). Source scan, because the repo has no ESLint.
// Behavior: docs/specs/accessibility/display-preferences.md
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { describe, expect, it } from "vitest";

// Vitest runs from apps/web (import.meta.url is not a file URL under jsdom).
const WEB = process.cwd();
const SKIP = new Set(["node_modules", ".next", "tests", "public"]);

function sourceFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    if (SKIP.has(name)) return [];
    const path = join(dir, name);
    if (statSync(path).isDirectory()) return sourceFiles(path);
    return /\.(tsx|jsx)$/.test(name) ? [path] : [];
  });
}

/** `<img …>` and `<Image …>` tags (over several lines) that have no alt. */
export function imagesWithoutAlt(source: string): string[] {
  const tags = source.match(/<(img|Image)\b[^>]*?\/?>/gs) ?? [];
  return tags.filter((tag) => !/\balt\s*=/.test(tag));
}

describe("image alt text", () => {
  it("finds an image without alt (so the check can fail)", () => {
    expect(imagesWithoutAlt('<Image\n  src="/a.jpg"\n  width={1}\n/>')).toHaveLength(1);
    expect(imagesWithoutAlt('<img src="/a.jpg" alt="" />')).toHaveLength(0);
  });

  it("every image in apps/web has an alt attribute", () => {
    expect(existsSync(join(WEB, "app", "login", "page.tsx"))).toBe(true);
    const missing = sourceFiles(WEB).flatMap((file) =>
      imagesWithoutAlt(readFileSync(file, "utf8")).map((tag) => `${relative(WEB, file)}: ${tag.replace(/\s+/g, " ")}`),
    );
    expect(missing).toEqual([]);
  });
});
