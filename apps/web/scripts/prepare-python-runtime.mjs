import { access, copyFile, mkdir } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const webRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const sourceDirectory = path.join(webRoot, "node_modules", "pyodide");
const runtimeDirectory = path.join(webRoot, "public", "pyodide");
const runtimeFiles = [
  "pyodide.mjs",
  "pyodide.asm.mjs",
  "pyodide.asm.wasm",
  "python_stdlib.zip",
  "pyodide-lock.json",
];

await mkdir(runtimeDirectory, { recursive: true });

for (const file of runtimeFiles) {
  const destination = path.join(runtimeDirectory, file);
  try {
    await access(destination);
  } catch (error) {
    if (!(error instanceof Error) || !("code" in error) || error.code !== "ENOENT") {
      throw error;
    }
    await copyFile(path.join(sourceDirectory, file), destination);
  }
}
