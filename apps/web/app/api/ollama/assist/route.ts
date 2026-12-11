import { currentUserId } from "@project/auth";
import { log } from "@project/log";

const MAX_TEXT_LENGTH = 12000;
const LLM_TIMEOUT_MS = 20000;
const DEFAULT_CLASSROOM_LLM_BASE_URL = "https://classroom-llm.lynch-r-j.workers.dev";

function isString(value: unknown, maxLength = MAX_TEXT_LENGTH): value is string {
  return typeof value === "string" && value.trim().length > 0 && value.length <= maxLength;
}

type AssistMode = "hint" | "explain";

function buildPrompt(mode: AssistMode, challenge: string, code: string, results: string) {
  const task = mode === "explain"
    ? "All supplied tests passed. Break down why the student's code is correct, step by step, in plain language. Refer to the student's actual code and the challenge. Do not propose a different solution or add code."
    : "Give exactly one subtle Socratic question, no more than 25 words, that directs attention to a relevant input, output, or failing expectation. Do not describe the algorithm, list steps, say what to change, include code or pseudocode, provide an exact replacement, or reveal the final answer.";

  return [
    "You are a patient coding challenge tutor.",
    task,
    "Do not claim tests passed unless the supplied results say they passed.",
    "Keep the response under 180 words and do not use markdown headings.",
    `Challenge:\n${challenge}`,
    `Student code:\n${code}`,
    `Latest test results:\n${results}`,
  ].join("\n\n");
}

export async function POST(req: Request) {
  const userId = await currentUserId();
  if (!userId) {
    return Response.json(
      { error: { code: "UNAUTHENTICATED", message: "Unauthorized" } },
      { status: 401 },
    );
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return Response.json({ error: { code: "BAD_JSON", message: "Invalid JSON" } }, { status: 400 });
  }

  const input = body as Record<string, unknown>;
  const mode = input.mode;
  const useLightweightModel = input.useLightweightModel;
  const results = typeof input.results === "string" ? input.results : "";
  const resultLines = results.split("\n").map((line) => line.trim()).filter(Boolean);
  const allTestsPassed = resultLines.length > 0 && resultLines.every((line) => /^Test \d+: passed$/.test(line));
  if (
    (mode !== "hint" && mode !== "explain") ||
    (useLightweightModel !== undefined && typeof useLightweightModel !== "boolean") ||
    !isString(input.challenge) ||
    !isString(input.code) ||
    !isString(input.results) ||
    (mode === "explain" ? !allTestsPassed : allTestsPassed)
  ) {
    return Response.json(
      { error: { code: "VALIDATION_ERROR", message: "A mode, challenge, code, and test results are required" } },
      { status: 400 },
    );
  }

  const apiKey = process.env.CLASSROOM_LLM_API_KEY?.trim();
  if (!apiKey) {
    log.warn({ userId }, "Missing CLASSROOM_LLM_API_KEY");
    return Response.json(
      { error: { code: "LLM_NOT_CONFIGURED", message: "AI assistant is not configured on the server." } },
      { status: 500 },
    );
  }

  const baseUrl = (process.env.CLASSROOM_LLM_BASE_URL || DEFAULT_CLASSROOM_LLM_BASE_URL).replace(/\/$/, "");
  // 如果 Ryan 给了固定可用模型名，可放入环境变量 CLASSROOM_LLM_MODEL / CLASSROOM_LLM_LIGHTWEIGHT_MODEL
  const model = useLightweightModel === true
    ? (process.env.CLASSROOM_LLM_LIGHTWEIGHT_MODEL || process.env.CLASSROOM_LLM_MODEL || "gpt-4o-mini")
    : (process.env.CLASSROOM_LLM_MODEL || "gpt-4o-mini");

  try {
    const response = await fetch(`${baseUrl}/chat/completions`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model,
        messages: [
          {
            role: "user",
            content: buildPrompt(mode, input.challenge, input.code, input.results),
          },
        ],
        temperature: 0.2,
        max_tokens: mode === "hint" ? 50 : 220,
      }),
      signal: AbortSignal.timeout(LLM_TIMEOUT_MS),
    });

    if (!response.ok) {
      const errorBody = await response.text().catch(() => "");
      log.warn({ userId, model, status: response.status, errorBody }, "Classroom LLM request failed");
      return Response.json(
        { error: { code: "LLM_UNAVAILABLE", message: "AI assistant is currently unavailable." } },
        { status: 503 },
      );
    }

    const data: unknown = await response.json();
    const answer = (data as { choices?: Array<{ message?: { content?: unknown } }> })
      .choices?.[0]?.message?.content;

    if (!isString(answer, 20000)) {
      return Response.json(
        { error: { code: "LLM_INVALID_RESPONSE", message: "AI assistant returned an unexpected response." } },
        { status: 502 },
      );
    }

    return Response.json({ answer: answer.trim(), model });
  } catch (err) {
    log.warn({ err, userId, model }, "Could not reach Classroom LLM");
    return Response.json(
      { error: { code: "LLM_UNAVAILABLE", message: "AI assistant is currently unavailable." } },
      { status: 503 },
    );
  }
}