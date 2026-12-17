import OpenAI from "openai";
import { currentUserId } from "@project/auth";
import { log } from "@project/log";
import {
  ChallengeLanguageSchema,
  type ChallengeLanguage,
} from "@project/domain/challenge";

const MAX_TEXT_LENGTH = 12000;
const AI_TIMEOUT_MS = 20000;

function isString(value: unknown, maxLength = MAX_TEXT_LENGTH): value is string {
  return typeof value === "string" && value.trim().length > 0 && value.length <= maxLength;
}

type AssistMode = "hint" | "explain";

function buildPrompt(
  mode: AssistMode,
  language: ChallengeLanguage,
  challenge: string,
  code: string,
  results: string,
) {
  const task = mode === "explain"
    ? "All supplied tests passed. Break down why the student's code is correct, step by step, in plain language. Refer to the student's actual code and the challenge. Do not propose a different solution or add code."
    : "Give exactly one subtle Socratic question, no more than 25 words, that directs attention to a relevant input, output, or failing expectation. Do not describe the algorithm, list steps, say what to change, include code or pseudocode, provide an exact replacement, or reveal the final answer.";

  return [
    `You are a patient ${language === "python" ? "Python" : "JavaScript"} coding challenge tutor.`,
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
  const parsedLanguage = ChallengeLanguageSchema.safeParse(input.language ?? "javascript");
  const results = typeof input.results === "string" ? input.results : "";
  const resultLines = results.split("\n").map((line) => line.trim()).filter(Boolean);
  const allTestsPassed = resultLines.length > 0 && resultLines.every((line) => /^Test \d+: passed$/.test(line));
  if (
    (mode !== "hint" && mode !== "explain") ||
    (useLightweightModel !== undefined && typeof useLightweightModel !== "boolean") ||
    !parsedLanguage.success ||
    !isString(input.challenge) ||
    !isString(input.code) ||
    !isString(input.results) ||
    (mode === "explain" ? !allTestsPassed : allTestsPassed)
  ) {
    return Response.json(
      {
        error: {
          code: "VALIDATION_ERROR",
          message: "A valid language, mode, challenge, code, and test results are required",
        },
      },
      { status: 400 },
    );
  }

  const baseURL = process.env.CLASSROOM_AI_URL;
  const apiKey = process.env.CLASSROOM_AI_KEY;
  const model = useLightweightModel === true
    ? (process.env.CLASSROOM_AI_LIGHTWEIGHT_MODEL ?? "phi4-mini")
    : (process.env.CLASSROOM_AI_MODEL ?? "generate");
  if (!baseURL || !apiKey) {
    log.warn({ userId }, "Classroom AI is not configured");
    return Response.json(
      { error: { code: "AI_UNAVAILABLE", message: "AI help is not configured." } },
      { status: 503 },
    );
  }

  try {
    const client = new OpenAI({ baseURL, apiKey, timeout: AI_TIMEOUT_MS });
    const completion = await client.chat.completions.create({
      model,
      messages: [{
        role: "user",
        content: buildPrompt(mode, parsedLanguage.data, input.challenge, input.code, input.results),
      }],
      temperature: 0.2,
      max_tokens: mode === "hint" ? 50 : 220,
    });
    const answer = completion.choices[0]?.message.content;
    if (!isString(answer, 20000)) {
      return Response.json(
        { error: { code: "AI_INVALID_RESPONSE", message: "The AI service returned an unexpected response." } },
        { status: 502 },
      );
    }

    return Response.json({ answer: answer.trim(), model });
  } catch (err) {
    log.warn({ err, userId, model }, "Classroom AI request failed");
    return Response.json(
      { error: { code: "AI_UNAVAILABLE", message: "AI help is unavailable right now." } },
      { status: 503 },
    );
  }
}
