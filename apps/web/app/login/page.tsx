"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { AppearanceSettings } from "@/components/AppearanceSettings";
import { StoryCodeLogo } from "@/components/StoryCodeLogo";

export default function LoginPage() {
  const router = useRouter();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (new URLSearchParams(window.location.search).has("oauthError")) {
      setError("Sign-in with that provider failed. Please try again.");
    }
  }, []);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => null);
        setError(data?.error?.message ?? "Something went wrong");
        return;
      }
      router.push("/");
      router.refresh();
    } catch {
      setError("Unable to reach the server. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="space-y-8">
      <header>
        <div className="mb-4 flex items-start justify-between gap-4">
          <StoryCodeLogo className="inline-block text-3xl font-bold text-neutral-900" />
          <AppearanceSettings />
        </div>
        <Image
          src="/images/forest.jpg"
          alt="Sunlight filtering through a storybook forest"
          width={2940}
          height={1960}
          priority
          className="mb-5 h-32 w-full rounded-md object-cover object-center sm:h-40"
        />
        <h1 className="text-2xl font-bold">Sign Up / Login</h1>
        <p className="text-sm text-neutral-500">
          Enter your username and password. Your account is created the first time you sign in.
        </p>
      </header>

      <form onSubmit={submit} className="flex flex-col gap-4">
        <div className="space-y-1">
          <label htmlFor="username" className="block text-sm font-medium">Username</label>
          <input
            id="username"
            name="username"
            type="text"
            autoComplete="username"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            required
            minLength={3}
            maxLength={32}
            aria-describedby="username-requirements"
            autoFocus
            className="w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm focus:border-neutral-500 focus:outline-none"
          />
          <p id="username-requirements" className="text-xs text-neutral-500">
            3–32 characters; use letters, numbers, and underscores. Usernames are case-insensitive.
          </p>
        </div>
        <div className="space-y-1">
          <label htmlFor="password" className="block text-sm font-medium">Password</label>
          <input
            id="password"
            name="password"
            type="password"
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            minLength={8}
            maxLength={128}
            aria-describedby="password-requirements"
            className="w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm focus:border-neutral-500 focus:outline-none"
          />
          <p id="password-requirements" className="text-xs text-neutral-500">
            New accounts: 12–128 characters, including an uppercase letter, a lowercase letter, and a number. Special characters are optional. Existing accounts can keep using their current password.
          </p>
        </div>
        <button
          type="submit"
          disabled={busy || username.trim().length < 3 || password.length < 8}
          className="rounded-lg bg-neutral-900 px-4 py-2 text-sm font-medium text-white disabled:opacity-40"
        >
          {busy ? "Signing in…" : "Sign in"}
        </button>
      </form>
      <div className="flex flex-col gap-3">
        <a
          href="/api/auth/google"
          className="rounded-lg border border-neutral-300 px-4 py-2 text-center text-sm font-medium hover:bg-neutral-50"
        >
          Continue with Google
        </a>
        <a
          href="/api/auth/github"
          className="rounded-lg border border-neutral-300 px-4 py-2 text-center text-sm font-medium hover:bg-neutral-50"
        >
          Continue with GitHub
        </a>
      </div>
      {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
    </main>
  );
}
