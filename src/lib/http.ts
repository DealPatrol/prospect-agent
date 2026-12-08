import { getUserFromSession } from "./auth";
import { databaseConfigured } from "./db";
import type { PublicUser } from "./types";

export function json(data: unknown, status = 200): Response {
  return Response.json(data, {
    status,
    headers: { "cache-control": "no-store" },
  });
}

export function error(message: string, status: number): Response {
  return json({ error: message }, status);
}

export function sameOrigin(request: Request): boolean {
  const origin = request.headers.get("origin");
  if (!origin) return true;
  const host = request.headers.get("x-forwarded-host") ?? request.headers.get("host");
  if (!host) return false;
  try {
    return new URL(origin).host === host;
  } catch {
    return false;
  }
}

export async function readJson(request: Request): Promise<unknown> {
  try {
    return await request.json();
  } catch {
    return null;
  }
}

export function asRecord(value: unknown): Record<string, unknown> | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  return value as Record<string, unknown>;
}

export function isEmail(value: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value) && value.length <= 200;
}

export async function authed(): Promise<{ user: PublicUser } | { response: Response }> {
  if (!databaseConfigured()) {
    return { response: error("Database is not configured. This browser keeps the workspace locally.", 409) };
  }
  const user = await getUserFromSession();
  if (!user) return { response: error("Sign in required.", 401) };
  return { user };
}
