import { readFile } from "node:fs/promises";
import { localStorageEnabled } from "@/lib/config";
import { uploadPolicy } from "@/lib/uploads";

export async function GET(_: Request, context: { params: Promise<{ name: string }> }) {
  const { name } = await context.params;
  const policy = uploadPolicy(name);
  if (!policy || !localStorageEnabled()) return new Response(null, { status: 404 });
  const data = await readFile(".uploads/" + name).catch(() => null);
  if (!data) return new Response(null, { status: 404 });
  return new Response(new Uint8Array(data), { headers: {
    "Content-Type": policy.type,
    "X-Content-Type-Options": "nosniff",
    "Content-Security-Policy": "sandbox; default-src 'none'",
  } });
}
