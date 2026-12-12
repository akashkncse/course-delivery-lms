import assert from "node:assert/strict";
import dotenv from "dotenv";

dotenv.config({ path: ".env.local", quiet: true });
const origin = "http://127.0.0.1:3000";
const check = async (path, options) => {
  const res = await fetch(origin + path, { redirect: "error", ...options });
  assert(res.ok, path + " returned " + res.status);
  return res;
};
await check("/docs");
await check("/docs/swagger-ui-bundle.js");
const catalog = await (await check("/api/courses")).json();
assert(catalog.courses.some(course => course.title === "Introduction to SQL"));
const login = await check("/api/auth/login", {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({
    email: process.env.ADMIN_EMAIL, password: process.env.ADMIN_PASSWORD,
  }),
});
const cookie = login.headers.get("set-cookie")?.split(";")[0];
assert(cookie?.startsWith("session_token="));
try {
  const dashboard = await check("/api/admin/dashboard", { headers: { cookie } });
  assert(await dashboard.json());
} finally {
  await check("/api/auth/logout", { method: "POST", headers: { cookie } });
}
console.log("Docs, catalog, admin session and dashboard passed.");
