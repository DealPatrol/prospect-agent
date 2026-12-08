import { createHash, randomBytes } from "node:crypto";

import { and, eq, gt } from "drizzle-orm";
import { cookies } from "next/headers";

import { ensureSchema, getDb } from "./db";
import { sessions, users, workspaces } from "./db/schema";
import { hashPassword, verifyPassword } from "./passwords";
import type { PublicUser } from "./types";

const COOKIE = "pa_session";
const THIRTY_DAYS_MS = 30 * 24 * 60 * 60 * 1000;

function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

function toPublic(user: { id: string; email: string; name: string }): PublicUser {
  return { id: user.id, email: user.email, name: user.name };
}

async function cookieJar() {
  return cookies();
}

export async function getUserFromSession(): Promise<PublicUser | null> {
  const db = getDb();
  if (!db) return null;
  const token = (await cookieJar()).get(COOKIE)?.value;
  if (!token) return null;
  await ensureSchema();
  const rows = await db
    .select({
      id: users.id,
      email: users.email,
      name: users.name,
    })
    .from(sessions)
    .innerJoin(users, eq(sessions.userId, users.id))
    .where(and(eq(sessions.tokenHash, hashToken(token)), gt(sessions.expiresAt, new Date())))
    .limit(1);
  return rows[0] ? toPublic(rows[0]) : null;
}

async function startSession(userId: string): Promise<void> {
  const db = getDb();
  if (!db) return;
  const token = randomBytes(32).toString("base64url");
  await db.insert(sessions).values({
    id: crypto.randomUUID(),
    userId,
    tokenHash: hashToken(token),
    expiresAt: new Date(Date.now() + THIRTY_DAYS_MS),
  });
  const jar = await cookieJar();
  jar.set(COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: THIRTY_DAYS_MS / 1000,
  });
}

export async function signUp(input: { email: string; password: string; name: string }): Promise<PublicUser> {
  const db = getDb();
  if (!db) throw new Error("Database is not configured.");
  await ensureSchema();
  const email = input.email.trim().toLowerCase();
  const existing = await db.select({ id: users.id }).from(users).where(eq(users.email, email)).limit(1);
  if (existing.length) {
    const error = new Error("An account with that email already exists.");
    error.name = "ConflictError";
    throw error;
  }
  const user = {
    id: crypto.randomUUID(),
    email,
    name: input.name.trim(),
    passwordHash: await hashPassword(input.password),
  };
  await db.insert(users).values(user);
  await db.insert(workspaces).values({
    userId: user.id,
    senderName: user.name,
  });
  await startSession(user.id);
  return toPublic(user);
}

export async function signIn(input: { email: string; password: string }): Promise<PublicUser> {
  const db = getDb();
  if (!db) throw new Error("Database is not configured.");
  await ensureSchema();
  const email = input.email.trim().toLowerCase();
  const rows = await db.select().from(users).where(eq(users.email, email)).limit(1);
  const user = rows[0];
  if (!user || !(await verifyPassword(input.password, user.passwordHash))) {
    const error = new Error("Email or password is incorrect.");
    error.name = "AuthError";
    throw error;
  }
  await startSession(user.id);
  return toPublic(user);
}

export async function signOut(): Promise<void> {
  const db = getDb();
  const jar = await cookieJar();
  const token = jar.get(COOKIE)?.value;
  if (db && token) {
    await ensureSchema();
    await db.delete(sessions).where(eq(sessions.tokenHash, hashToken(token)));
  }
  jar.delete(COOKIE);
}
