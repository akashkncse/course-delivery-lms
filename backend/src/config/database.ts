import { Pool } from "pg";

const connectionString = process.env.DATABASE_URL?.trim();
if (!connectionString) {
  throw new Error("DATABASE_URL is required");
}

export const db = new Pool({ connectionString, connectionTimeoutMillis: 10000 });

db.on("error", (error) => {
  console.error("Idle PostgreSQL connection failed", error);
});
