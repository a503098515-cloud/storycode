// Copies the Pyodide runtime into public/pyodide/ so the browser loads
// Python from our own domain — no third-party CDN (ADR-0015). Runs before
// `next dev` and `next build`; the output is git-ignored.
import { copyFile, mkdir } from "node:fs/promises";
import { createRequire } from "node:module";
import path from "node:path";
import { fileURLToPath } from "node:url";

const FILES = ["pyodide.mjs", "pyodide.asm.mjs", "pyodide.asm.wasm", "python_stdlib.zip", "pyodide-lock.json"];

const webRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const require = createRequire(import.meta.url);
const source = path.dirname(require.resolve("pyodide/package.json"));
const target = path.join(webRoot, "public", "pyodide");

await mkdir(target, { recursive: true });
await Promise.all(FILES.map((file) => copyFile(path.join(source, file), path.join(target, file))));
