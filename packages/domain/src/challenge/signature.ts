// Per-language function names and starter code, generated from a stage's
// language-neutral signature. See docs/specs/levels/coding-challenge.md.
import type { SignatureInput, ValueType } from "../schemas/challenge";
import type { Language } from "../schemas/language";

export function camelCase(snake: string): string {
  return snake.replace(/_([a-z0-9])/g, (_, c: string) => c.toUpperCase());
}

/** Python keeps snake_case; JavaScript uses camelCase. */
export function functionNameFor(language: Language, functionName: string): string {
  return language === "javascript" ? camelCase(functionName) : functionName;
}

const PYTHON_TYPES: Record<ValueType, string> = {
  int: "int",
  bool: "bool",
  string: "str",
  "int[]": "list[int]",
  "string[]": "list[str]",
  "map<string,int>": "dict[str, int]",
};

const JS_TYPES: Record<ValueType, string> = {
  int: "number",
  bool: "boolean",
  string: "string",
  "int[]": "number[]",
  "string[]": "string[]",
  "map<string,int>": "Object<string, number>",
};

export function starterCodeFor(
  language: Language,
  functionName: string,
  signature: SignatureInput,
  overrides?: Record<string, string> | null,
): string {
  const override = overrides?.[language];
  if (override) return override;

  const name = functionNameFor(language, functionName);
  if (language === "python") {
    const params = signature.params.map((p) => `${p.name}: ${PYTHON_TYPES[p.type]}`).join(", ");
    return `def ${name}(${params}) -> ${PYTHON_TYPES[signature.returns]}:\n    # your code here\n    pass\n`;
  }
  const params = signature.params.map((p) => camelCase(p.name));
  const doc = [
    "/**",
    ...signature.params.map((p) => ` * @param {${JS_TYPES[p.type]}} ${camelCase(p.name)}`),
    ` * @returns {${JS_TYPES[signature.returns]}}`,
    " */",
  ].join("\n");
  return `${doc}\nfunction ${name}(${params.join(", ")}) {\n  // your code here\n}\n`;
}
