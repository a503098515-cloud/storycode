// Python runner worker (a plain module worker, served as a static file so
// bundlers can't turn it into a classic worker, which Pyodide refuses).
// Loads Pyodide once from our own /pyodide/ (copied there by
// scripts/prepare-pyodide.mjs), then runs the grading harness it is sent.
// It only executes; lib/run-in-worker.ts grades the output and enforces the
// time limit. See ADR-0015.
import { loadPyodide } from "/pyodide/pyodide.mjs";

const post = self.postMessage.bind(self);
let pyodide;
let run;

try {
  pyodide = await loadPyodide({ indexURL: "/pyodide/" });
  post({ type: "ready" });
} catch (err) {
  console.error("Pyodide failed to load", err);
  post({ type: "loadError" });
}

self.onmessage = (event) => {
  const { id, harness, code, name, argsJson } = event.data;
  try {
    if (!run) {
      pyodide.runPython(harness);
      run = pyodide.globals.get("_sc_run");
    }
    post({ type: "output", id, output: run(code, name, argsJson) });
  } catch (err) {
    console.error("Python harness failed", err);
    post({ type: "output", id, output: JSON.stringify({ fatal: "The test runner crashed while checking your code." }) });
  }
};
