const DEV_FALLBACK_SECRET = "mana-gym-dev-only-secret-do-not-use-in-production-2026";

export function isProduction(): boolean {
  return process.env.NODE_ENV === "production";
}

export function getSessionSecret(): string {
  const secret = process.env.SESSION_SECRET?.trim();
  if (secret && secret.length >= 16) {
    return secret;
  }
  if (isProduction()) {
    throw new Error("SESSION_SECRET must be set (min 16 characters) in production.");
  }
  return DEV_FALLBACK_SECRET;
}

export function isDemoModeEnabled(): boolean {
  if (process.env.ENABLE_DEMO_MODE === "true") return true;
  if (process.env.ENABLE_DEMO_MODE === "false") return false;
  return false;
}

export function isSecureCookie(): boolean {
  if (process.env.COOKIE_SECURE === "true") return true;
  if (process.env.COOKIE_SECURE === "false") return false;
  return isProduction();
}

export function getSmsProviderName(): string {
  return (process.env.SMS_PROVIDER || "console").toLowerCase();
}
