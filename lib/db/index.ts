import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import * as schema from "./schema";

// Pool opens connections on the first query. Reuse it across dev reloads.
const globalDb = globalThis as typeof globalThis & { lmsPool?: Pool };
const pool = globalDb.lmsPool ?? new Pool({
  connectionString: process.env.DATABASE_URL,
  max: 3,
  idleTimeoutMillis: 10000,
  connectionTimeoutMillis: 10000,
  allowExitOnIdle: true,
});
if (process.env.NODE_ENV !== "production") globalDb.lmsPool = pool;
export const db = drizzle(pool, { schema });
