import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  createCompletion: vi.fn(),
  openAIOptions: vi.fn(),
  currentUserId: vi.fn(),
}));

vi.mock("openai", () => ({
  default: class {
    chat = { completions: { create: mocks.createCompletion } };

    constructor(options: unknown) {
      mocks.openAIOptions(options);
    }
  },
}));
vi.mock("@project/auth", () => ({ currentUserId: mocks.currentUserId }));
vi.mock("@project/log", () => ({ log: { warn: vi.fn() } }));

const { POST } = await import("@/app/api/ai/assist/route");

afterEach(() => vi.unstubAllEnvs());

beforeEach(() => {
  vi.clearAllMocks();
  vi.stubEnv("CLASSROOM_AI_URL", "https://classroom.example/v1");
  vi.stubEnv("CLASSROOM_AI_KEY", "test-key");
  vi.stubEnv("CLASSROOM_AI_MODEL", "classroom-default");
  mocks.currentUserId.mockResolvedValue("student-1");
  mocks.createCompletion.mockResolvedValue({ choices: [{ message: { content: "Check the empty input." } }] });
});

function makeRequest(useLightweightModel = false, language?: string) {
  return new Request("http://localhost/api/ai/assist", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      mode: "hint",
      challenge: "Return the total.",
      code: "function total() { return 0; }",
      results: "Test 1: failed: expected 1, got 0",
      useLightweightModel,
      language,
    }),
  });
}

describe("Classroom AI assist route", () => {
  it("sends a chat completion to the configured OpenAI-compatible endpoint", async () => {
    const response = await POST(makeRequest());

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ answer: "Check the empty input.", model: "classroom-default" });
    expect(mocks.openAIOptions).toHaveBeenCalledWith({
      baseURL: "https://classroom.example/v1",
      apiKey: "test-key",
      timeout: 20000,
    });
    expect(mocks.createCompletion).toHaveBeenCalledWith(expect.objectContaining({
      model: "classroom-default",
      temperature: 0.2,
      max_tokens: 50,
      messages: [expect.objectContaining({ role: "user", content: expect.stringContaining("Return the total.") })],
    }));
  });

  it("uses the configured lightweight model when the lightweight option is selected", async () => {
    vi.stubEnv("CLASSROOM_AI_LIGHTWEIGHT_MODEL", "phi4-mini");
    const response = await POST(makeRequest(true));

    expect(response.status).toBe(200);
    expect(mocks.createCompletion).toHaveBeenCalledWith(expect.objectContaining({ model: "phi4-mini" }));
  });

  it("falls back to the generate model when no model is configured", async () => {
    vi.stubEnv("CLASSROOM_AI_MODEL", undefined);
    vi.stubEnv("CLASSROOM_AI_LIGHTWEIGHT_MODEL", undefined);
    await POST(makeRequest(true));
    await POST(makeRequest(false));

    expect(mocks.createCompletion.mock.calls.map((call) => call[0].model)).toEqual(["generate", "generate"]);
  });

  it("names the player's language in the prompt and rejects an unknown one", async () => {
    await POST(makeRequest(false, "python"));
    const prompt = mocks.createCompletion.mock.calls[0][0].messages[0].content as string;
    expect(prompt).toContain("You are a patient Python coding challenge tutor.");

    const response = await POST(makeRequest(false, "cobol"));
    expect(response.status).toBe(400);
  });

  it("returns an unavailable response when the Classroom API is not configured", async () => {
    vi.stubEnv("CLASSROOM_AI_URL", "");

    const response = await POST(makeRequest());

    expect(response.status).toBe(503);
    expect(await response.json()).toMatchObject({ error: { code: "AI_UNAVAILABLE" } });
    expect(mocks.createCompletion).not.toHaveBeenCalled();
  });
});
