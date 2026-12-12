type Env = Record<string, string | undefined>;

export const composeUrl = "postgresql://lms:lms@127.0.0.1:55432/lms";

export function isLocal(env: Env = process.env) {
  return !env.VERCEL && !env.VERCEL_ENV && env.NODE_ENV !== "production" &&
    env.DATABASE_URL === composeUrl;
}

export function paymentProvider(env: Env = process.env) {
  if (env.PAYMENT_PROVIDER === "mock" && isLocal(env)) return "mock";
  if ((!env.PAYMENT_PROVIDER || env.PAYMENT_PROVIDER === "razorpay") &&
      env.RAZORPAY_KEY_ID?.trim() && env.RAZORPAY_KEY_SECRET?.trim()) return "razorpay";
  return "disabled";
}

export function localStorageEnabled(env: Env = process.env) {
  return env.STORAGE_PROVIDER === "local" && isLocal(env);
}

export function validateConfig(env: Env) {
  const errors: string[] = [];
  const requireKeys = (...keys: string[]) => {
    for (const key of keys) if (!env[key]?.trim()) errors.push(key + " is required");
  };
  if (!env.DATABASE_URL || !URL.canParse(env.DATABASE_URL) ||
      !/^postgres(ql)?:\/\//.test(env.DATABASE_URL) || !new URL(env.DATABASE_URL).hostname)
    errors.push("Set DATABASE_URL to a PostgreSQL URL");
  requireKeys("SMTP_EMAIL");
  if (env.SMTP_PORT && (!Number.isInteger(+env.SMTP_PORT) || +env.SMTP_PORT < 1 || +env.SMTP_PORT > 65535))
    errors.push("Invalid SMTP_PORT");
  if (!isLocal(env)) {
    requireKeys("SMTP_PASSWORD");
    if (env.DATABASE_URL === composeUrl) errors.push("Compose credentials are local only");
  }
  if (!localStorageEnabled(env)) {
    if (env.STORAGE_PROVIDER && env.STORAGE_PROVIDER !== "blob") errors.push("Use STORAGE_PROVIDER=blob outside local development");
    requireKeys("BLOB_READ_WRITE_TOKEN");
  }
  if (paymentProvider(env) === "disabled" && env.PAYMENT_PROVIDER !== "disabled" &&
      (env.PAYMENT_PROVIDER || env.RAZORPAY_KEY_ID || env.RAZORPAY_KEY_SECRET))
    errors.push("Use PAYMENT_PROVIDER=disabled or configure both Razorpay keys. Mock requires local Compose.");
  if (errors.length) throw new Error(errors.join("\n"));
}
