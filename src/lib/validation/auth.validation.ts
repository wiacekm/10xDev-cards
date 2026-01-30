/**
 * Validation schemas for Auth API endpoints.
 * Used by POST /api/auth/login, register, reset-password.
 */

import { z } from "zod";

export const emailSchema = z
  .string({ required_error: "Email is required" })
  .trim()
  .min(1, "Email is required")
  .email("Invalid email format");

export const passwordSchema = z
  .string({ required_error: "Password is required" })
  .min(8, "Password must be at least 8 characters");

export const loginBodySchema = z.object({
  email: emailSchema,
  password: passwordSchema,
});

export const registerBodySchema = z.object({
  email: emailSchema,
  password: passwordSchema,
});

export const resetPasswordBodySchema = z.object({
  email: emailSchema,
});

export type LoginBody = z.infer<typeof loginBodySchema>;
export type RegisterBody = z.infer<typeof registerBodySchema>;
export type ResetPasswordBody = z.infer<typeof resetPasswordBodySchema>;
