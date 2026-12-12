import test from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import SwaggerParser from "@apidevtools/swagger-parser";
import { composeUrl, isLocal, paymentProvider, validateConfig } from "../lib/config";
import { spec } from "../lib/openapi";
import { uploadPolicy } from "../lib/uploads";

const local = {
  DATABASE_URL: composeUrl, SMTP_EMAIL: "local@example.test",
  PAYMENT_PROVIDER: "mock", STORAGE_PROVIDER: "local",
};

test("mock checkout and demo seeding are local only", () => {
  validateConfig(local);
  assert.equal(paymentProvider(local), "mock");
  for (const overrides of [{ NODE_ENV: "production" }, { VERCEL: "1" },
    { VERCEL_ENV: "preview" }, { DATABASE_URL: "postgres://remote/db" }]) {
    const env = { ...local, ...overrides };
    assert.equal(isLocal(env), false);
    assert.equal(paymentProvider(env), "disabled");
    assert.throws(() => validateConfig(env));
  }
});

test("missing payment credentials disable checkout and partial configuration fails validation", () => {
  const remote = {
    DATABASE_URL: "postgres://remote/db", SMTP_EMAIL: "team@example.com",
    SMTP_PASSWORD: "test", BLOB_READ_WRITE_TOKEN: "test",
  };
  validateConfig(remote);
  assert.equal(paymentProvider(remote), "disabled");
  const partial = { ...remote, RAZORPAY_KEY_ID: "key" };
  assert.throws(() => validateConfig(partial), /Razorpay/);
  assert.equal(paymentProvider({ ...partial, RAZORPAY_KEY_SECRET: "secret" }), "razorpay");
});

test("upload size and type restrictions apply to safe filenames", () => {
  const id = "1-" + crypto.randomUUID();
  assert.equal(uploadPolicy(id + ".jpg")?.max, 5 * 1024 ** 2);
  assert.equal(uploadPolicy(id + ".pdf")?.max, 25 * 1024 ** 2);
  for (const name of ["../" + id + ".jpg", id + ".html", id + ".constructor"])
    assert.equal(uploadPolicy(name), null);
});

test("OpenAPI validates and covers every API handler exactly", async () => {
  await SwaggerParser.validate(JSON.parse(JSON.stringify(spec)));
  const expected: string[] = [];
  for (const file of readdirSync("app/api", { recursive: true, encoding: "utf8" })) {
    if (!file.endsWith("route.ts")) continue;
    const path = "/" + file.replaceAll("\\", "/").replace("/route.ts", "").replace(/\[(\w+)\]/g, "{$1}");
    const source = readFileSync("app/api/" + file, "utf8");
    for (const [, method] of source.matchAll(/export async function ([A-Z]+)\(/g))
      expected.push(method + " " + path);
  }
  const actual = Object.entries(spec.paths).flatMap(([path, methods]) =>
    Object.keys(methods).map(method => method.toUpperCase() + " " + path));
  assert.deepEqual(actual.sort(), expected.sort());
});
