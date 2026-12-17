import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { describe, expect, it } from "vitest";

const WEB = process.cwd();
const SKIP = new Set(["node_modules", ".next", "tests", "public"]);

function sourceFiles(directory: string): string[] {
  return readdirSync(directory).flatMap((name) => {
    if (SKIP.has(name)) return [];
    const path = join(directory, name);
    if (statSync(path).isDirectory()) return sourceFiles(path);
    return /\.(tsx|jsx)$/.test(name) ? [path] : [];
  });
}

export function imagesWithoutAlt(source: string): string[] {
  const tags = source.match(/<(img|Image)\b[^>]*?\/?>/gs) ?? [];
  return tags.filter((tag) => !/\balt\s*=/.test(tag));
}

describe("image alt text", () => {
  it("detects images without an alt attribute and allows decorative images", () => {
    expect(imagesWithoutAlt('<Image src="/forest.jpg" />')).toHaveLength(1);
    expect(imagesWithoutAlt('<img src="/divider.svg" alt="" />')).toHaveLength(0);
  });

  it("requires alt text on every app image", () => {
    expect(existsSync(join(WEB, "app", "login", "page.tsx"))).toBe(true);
    const missing = sourceFiles(WEB).flatMap((file) =>
      imagesWithoutAlt(readFileSync(file, "utf8")).map(
        (tag) => `${relative(WEB, file)}: ${tag.replace(/\s+/g, " ")}`,
      ),
    );
    expect(missing).toEqual([]);
  });
});
