import { describe, expect, it } from "vitest";
import { SignIn, SignUp } from "../src/schemas/user";

describe("sign-in input", () => {
  it("normalizes usernames and preserves passwords", () => {
    expect(SignIn.parse({ username: " Alice_1 ", password: "pass phrase" })).toEqual({
      username: "alice_1",
      password: "pass phrase",
    });
  });

  it("rejects invalid usernames and password lengths", () => {
    expect(SignIn.safeParse({ username: "ab", password: "long enough" }).success).toBe(false);
    expect(SignIn.safeParse({ username: "valid_user", password: "short" }).success).toBe(false);
    expect(
      SignIn.safeParse({ username: "valid_user", password: "x".repeat(129) }).success
    ).toBe(false);
  });

  it("keeps existing-password sign-in compatible while enforcing new-account requirements", () => {
    const username = "valid_user";
    expect(SignIn.safeParse({ username, password: "weakpass" }).success).toBe(true);
    expect(SignUp.safeParse({ username, password: "Aa1234567890" }).success).toBe(true);
    expect(SignUp.safeParse({ username, password: "aa1234567890" }).success).toBe(false);
    expect(SignUp.safeParse({ username, password: "AA1234567890" }).success).toBe(false);
    expect(SignUp.safeParse({ username, password: "Aaabcdefghij" }).success).toBe(false);
    expect(SignUp.safeParse({ username, password: "Aa123456789" }).success).toBe(false);
  });
});
