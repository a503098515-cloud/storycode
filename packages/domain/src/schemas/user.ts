// Validation for username/password sign-in. Usernames are case-insensitive;
// passwords are preserved exactly as entered.
import { z } from "zod";

export const Email = z.string().trim().toLowerCase().email("Enter a valid email address");

const Username = z
  .string()
  .trim()
  .toLowerCase()
  .min(3, "Username must be at least 3 characters")
  .max(32, "Username must be at most 32 characters")
  .regex(/^[a-z0-9_]+$/, "Use only letters, numbers, and underscores in your username");

const Credentials = z.object({
  username: Username,
  password: z.string().min(1, "Password is required").max(128, "Password must be at most 128 characters"),
});

export const SignInAttempt = Credentials;

export const SignIn = Credentials.extend({
  password: z.string().min(8, "Password must be at least 8 characters").max(128, "Password must be at most 128 characters"),
});

export const SignUp = Credentials.extend({
  password: z
    .string()
    .min(12, "New account passwords must be at least 12 characters")
    .max(128, "Password must be at most 128 characters")
    .regex(/[A-Z]/, "Password must contain at least one uppercase letter")
    .regex(/[a-z]/, "Password must contain at least one lowercase letter")
    .regex(/[0-9]/, "Password must contain at least one number"),
});

export type SignInInput = z.infer<typeof SignIn>;
