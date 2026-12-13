import crypto from "crypto";

const COOKIE_NAME = "jrd_admin";
const SESSION_MS = 1000 * 60 * 60 * 8; // 8 hours

function secret() {
  return (
    process.env.ADMIN_SESSION_SECRET ||
    process.env.ADMIN_PASSWORD ||
    "jr-dishes-insecure-dev-secret"
  );
}

export function createSessionToken(): string {
  const exp = String(Date.now() + SESSION_MS);
  const sig = crypto.createHmac("sha256", secret()).update(exp).digest("hex");
  return `${exp}.${sig}`;
}

export function verifySessionToken(token: string | undefined | null): boolean {
  if (!token) return false;
  const dot = token.indexOf(".");
  if (dot < 0) return false;
  const exp = token.slice(0, dot);
  const sig = token.slice(dot + 1);
  const expect = crypto.createHmac("sha256", secret()).update(exp).digest("hex");
  if (sig.length !== expect.length) return false;
  if (!crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expect))) return false;
  return Number(exp) > Date.now();
}

export function checkAdminPassword(pw: unknown): boolean {
  const expected = process.env.ADMIN_PASSWORD;
  if (!expected) return false; // refuse login when not configured
  const a = Buffer.from(String(pw));
  const b = Buffer.from(expected);
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

export const ADMIN_COOKIE = COOKIE_NAME;
