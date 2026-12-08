import { connection } from "next/server";

import { aiConfigured } from "@/lib/ai";
import { getUserFromSession } from "@/lib/auth";
import { databaseConfigured } from "@/lib/db";
import { json } from "@/lib/http";

export async function GET() {
  await connection();
  const persistence = databaseConfigured() ? "database" : "local";
  const user = persistence === "database" ? await getUserFromSession() : null;
  return json({
    persistence,
    aiConfigured: aiConfigured(),
    user,
  });
}
