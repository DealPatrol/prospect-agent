import { attachDatabasePool } from "@vercel/functions";
import { drizzle, type NodePgDatabase } from "drizzle-orm/node-postgres";
import { Pool } from "pg";

import * as schema from "./schema";
import { SCHEMA_SQL } from "./sql";

type Database = NodePgDatabase<typeof schema>;

const globalState = globalThis as unknown as {
  __prospectAgentPool?: Pool;
  __prospectAgentSchema?: Promise<void>;
};

export function databaseConfigured(): boolean {
  return Boolean(process.env.DATABASE_URL);
}

export function getPool(): Pool | null {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) return null;
  if (!globalState.__prospectAgentPool) {
    const pool = new Pool({
      connectionString,
      max: 5,
      idleTimeoutMillis: 5000,
    });
    attachDatabasePool(pool);
    globalState.__prospectAgentPool = pool;
  }
  return globalState.__prospectAgentPool;
}

export function getDb(): Database | null {
  const pool = getPool();
  if (!pool) return null;
  return drizzle(pool, { schema });
}

export async function ensureSchema(): Promise<void> {
  const pool = getPool();
  if (!pool) return;
  if (!globalState.__prospectAgentSchema) {
    globalState.__prospectAgentSchema = pool.query(SCHEMA_SQL).then(() => undefined).catch((error: unknown) => {
      globalState.__prospectAgentSchema = undefined;
      throw error;
    });
  }
  await globalState.__prospectAgentSchema;
}
