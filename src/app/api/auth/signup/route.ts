import { signUp } from "@/lib/auth";
import { databaseConfigured } from "@/lib/db";
import { asRecord, error, isEmail, json, readJson, sameOrigin } from "@/lib/http";

export async function POST(request: Request) {
  if (!sameOrigin(request)) return error("Bad origin.", 403);
  if (!databaseConfigured()) {
    return error("Accounts turn on when DATABASE_URL is set. Use the workspace in this browser until then.", 409);
  }
  const body = asRecord(await readJson(request));
  const name = typeof body?.name === "string" ? body.name.trim() : "";
  const email = typeof body?.email === "string" ? body.email.trim() : "";
  const password = typeof body?.password === "string" ? body.password : "";
  if (name.length < 2 || name.length > 80) return error("Enter your name.", 400);
  if (!isEmail(email)) return error("Enter a valid email.", 400);
  if (password.length < 8 || password.length > 200) {
    return error("Use a password of at least 8 characters.", 400);
  }
  try {
    const user = await signUp({ name, email, password });
    return json({ user });
  } catch (caught) {
    if (caught instanceof Error && caught.name === "ConflictError") {
      return error(caught.message, 409);
    }
    console.error("signup failed", caught instanceof Error ? caught.name : "unknown");
    return error("Could not create the account.", 500);
  }
}
