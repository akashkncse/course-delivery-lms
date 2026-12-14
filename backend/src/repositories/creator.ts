import { db } from "../config/database.js";
import type { Creator, CreatorUpdate, NewCreator } from "../models/creator.js";

const columns = `
  user_id AS "userId",
  username,
  email,
  email_is_verified AS "emailIsVerified",
  password_hash AS "passwordHash",
  created_at AS "createdAt"`;

export async function save(creator: NewCreator): Promise<Creator> {
  const { rows } = await db.query<Creator>(
    `INSERT INTO cdl_creator (username, email, password_hash)
     VALUES ($1, $2, $3)
     RETURNING ${columns}`,
    [creator.username, creator.email, creator.passwordHash],
  );

  return rows[0];
}

async function findOne(
  column: "user_id" | "email" | "username",
  value: string,
): Promise<Creator | null> {
  const { rows } = await db.query<Creator>(
    `SELECT ${columns} FROM cdl_creator WHERE ${column} = $1`,
    [value],
  );

  return rows[0] ?? null;
}

export function findById(id: string) {
  return findOne("user_id", id);
}

export function findByEmail(email: string) {
  return findOne("email", email);
}

export function findByUsername(username: string) {
  return findOne("username", username);
}

export async function update(id: string, changes: CreatorUpdate): Promise<Creator | null> {
  const { rows } = await db.query<Creator>(
    `UPDATE cdl_creator
     SET username = COALESCE($2, username),
         email = COALESCE($3, email),
         password_hash = COALESCE($4, password_hash),
         email_is_verified = COALESCE($5, email_is_verified)
     WHERE user_id = $1
     RETURNING ${columns}`,
    [id, changes.username, changes.email, changes.passwordHash, changes.emailIsVerified],
  );

  return rows[0] ?? null;
}

export async function deleteById(id: string): Promise<boolean> {
  const { rowCount } = await db.query("DELETE FROM cdl_creator WHERE user_id = $1", [id]);
  return rowCount === 1;
}
