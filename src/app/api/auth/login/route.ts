import { signIn } from "@/lib/auth";
import { databaseConfigured } from "@/lib/db";
import { asRecord, error, isEmail, json, readJson, sameOrigin } from "@/lib/http";

export async function POST(request: Request) {
  if (!sameOrigin(request)) return error("Bad origin.", 403);
  if (!databaseConfigured()) {
    return error("Accounts turn on when DATABASE_URL is set. Use the workspace in this browser until then.", 409);
  }
  const body = asRecord(await readJson(request));
  const email = typeof body?.email === "string" ? body.email.trim() : "";
  const password = typeof body?.password === "string" ? body.password : "";
  if (!isEmail(email) || password.length < 8 || password.length > 200) {
    return error("Email or password is incorrect.", 401);
  }
  try {
    const user = await signIn({ email, password });
    return json({ user });
  } catch (caught) {
    if (caught instanceof Error && caught.name === "AuthError") return error(caught.message, 401);
    console.error("login failed", caught instanceof Error ? caught.name : "unknown");
    return error("Could not sign in.", 500);
  }
}
