import "server-only";
import { createHmac, timingSafeEqual } from "crypto";
import { cookies } from "next/headers";

export const COOKIE = "nexdo_admin";

function password(): string | null {
  const p = process.env.ADMIN_PASSWORD;
  if (p) return p;
  // Convenience default for local development only.
  return process.env.NODE_ENV === "production" ? null : "nexdo-admin";
}

function sign(value: string, secret: string) {
  return createHmac("sha256", secret).update(value).digest("hex");
}

function safeEqual(a: string, b: string) {
  const ab = Buffer.from(a);
  const bb = Buffer.from(b);
  return ab.length === bb.length && timingSafeEqual(ab, bb);
}

export function checkPassword(input: string): boolean {
  const p = password();
  return Boolean(p) && safeEqual(input, p as string);
}

export function sessionToken(): string | null {
  const p = password();
  return p ? sign("nexdo-admin-session", p) : null;
}

export async function isAdmin(): Promise<boolean> {
  const token = sessionToken();
  if (!token) return false;
  const jar = await cookies();
  const value = jar.get(COOKIE)?.value;
  return Boolean(value) && safeEqual(value as string, token);
}

export const passwordConfigured = () => password() !== null;
