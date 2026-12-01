import { createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";

export const ADMIN_COOKIE = "cwl_admin";
export const SESSION_SECONDS = 60 * 60 * 8; // 8 jam

function secret(): string | null {
  return process.env.ADMIN_SESSION_SECRET || process.env.ADMIN_PASSWORD || null;
}

function sign(payload: string, key: string): string {
  return createHmac("sha256", key).update(payload).digest("hex");
}

function safeEqual(a: string, b: string): boolean {
  const ba = Buffer.from(a);
  const bb = Buffer.from(b);
  return ba.length === bb.length && timingSafeEqual(ba, bb);
}

/** Cek password admin (dibandingkan dengan ADMIN_PASSWORD di server). */
export function checkPassword(input: string): boolean {
  const expected = process.env.ADMIN_PASSWORD;
  if (!expected || typeof input !== "string" || input.length > 1024) return false;
  // HMAC dulu supaya panjang sama dan perbandingan konstan-waktu
  const k = "pw-compare";
  return safeEqual(sign(input, k), sign(expected, k));
}

export function adminConfigured(): boolean {
  return Boolean(process.env.ADMIN_PASSWORD);
}

export function createSessionToken(): string {
  const key = secret();
  if (!key) throw new Error("ADMIN_PASSWORD belum diatur");
  const exp = String(Math.floor(Date.now() / 1000) + SESSION_SECONDS);
  return `${exp}.${sign(exp, key)}`;
}

export function verifySessionToken(token?: string): boolean {
  const key = secret();
  if (!key || !token) return false;
  const parts = token.split(".");
  if (parts.length !== 2) return false;
  const [exp, sig] = parts;
  if (!/^\d{1,12}$/.test(exp) || !/^[a-f0-9]{64}$/i.test(sig)) return false;
  if (!safeEqual(sig, sign(exp, key))) return false;
  return Number(exp) > Math.floor(Date.now() / 1000);
}

/** True bila request saat ini membawa cookie sesi admin yang valid. */
export async function isAdminSession(): Promise<boolean> {
  const store = await cookies();
  return verifySessionToken(store.get(ADMIN_COOKIE)?.value);
}

export const cookieOptions = {
  httpOnly: true,
  sameSite: "lax" as const,
  secure: process.env.NODE_ENV === "production",
  path: "/",
};
