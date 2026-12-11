import { describe, expect, it } from "vitest";
import { camelCase, functionNameFor, starterCodeFor } from "../src/challenge/signature";
import type { SignatureInput } from "../src/schemas/challenge";

const sig: SignatureInput = {
  params: [{ name: "items", type: "string[]" }, { name: "item", type: "string" }],
  returns: "bool",
};

describe("function names per language", () => {
  it("keeps snake_case for Python and uses camelCase for JavaScript", () => {
    expect(camelCase("in_stock")).toBe("inStock");
    expect(functionNameFor("python", "in_stock")).toBe("in_stock");
    expect(functionNameFor("javascript", "in_stock")).toBe("inStock");
    expect(functionNameFor("javascript", "greet")).toBe("greet");
  });
});

describe("starterCodeFor", () => {
  it("generates a typed Python def that does nothing yet", () => {
    expect(starterCodeFor("python", "in_stock", sig)).toBe(
      "def in_stock(items: list[str], item: str) -> bool:\n    # your code here\n    pass\n",
    );
  });

  it("generates a JavaScript function with JSDoc types", () => {
    expect(starterCodeFor("javascript", "in_stock", sig)).toBe(
      [
        "/**",
        " * @param {string[]} items",
        " * @param {string} item",
        " * @returns {boolean}",
        " */",
        "function inStock(items, item) {",
        "  // your code here",
        "}",
        "",
      ].join("\n"),
    );
  });

  it("uses a stage's own starter code when it has one for that language", () => {
    expect(starterCodeFor("python", "in_stock", sig, { python: "# custom\n" })).toBe("# custom\n");
    expect(starterCodeFor("javascript", "in_stock", sig, { python: "# custom\n" })).toContain("function inStock");
  });
});
