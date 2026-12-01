import { cookies } from "next/headers";
import {
  ADMIN_COOKIE,
  SESSION_SECONDS,
  adminConfigured,
  checkPassword,
  cookieOptions,
  createSessionToken,
} from "@/lib/adminAuth";

// Rate limit lokal sebagai lapisan dasar. Untuk deployment multi-instance,
// gunakan rate limiter terdistribusi (Redis/edge provider) agar batas konsisten.
const attempts = new Map<string, { count: number; resetAt: number }>();
let requestsSinceCleanup = 0;

function getClientKey(req: Request): string {
  // x-real-ip umumnya diset oleh reverse proxy; x-forwarded-for hanya fallback.
  return req.headers.get("x-real-ip")?.trim()
    || req.headers.get("x-forwarded-for")?.split(",")[0]?.trim()
    || "unknown";
}

function cleanupAttempts(now: number) {
  requestsSinceCleanup += 1;
  if (requestsSinceCleanup < 100 && attempts.size < 5_000) return;
  requestsSinceCleanup = 0;
  for (const [key, value] of attempts) {
    if (value.resetAt <= now) attempts.delete(key);
  }
  // Hindari pertumbuhan Map tanpa batas jika endpoint diserang dari banyak IP.
  while (attempts.size > 10_000) {
    const oldestKey = attempts.keys().next().value;
    if (!oldestKey) break;
    attempts.delete(oldestKey);
  }
}

export async function POST(req: Request) {
  if (!adminConfigured()) {
    return Response.json(
      { error: "ADMIN_PASSWORD belum diatur di server (.env)." },
      { status: 503 },
    );
  }

  const ip = getClientKey(req);
  const now = Date.now();
  cleanupAttempts(now);
  const entry = attempts.get(ip);
  if (entry && entry.resetAt > now && entry.count >= 5) {
    return Response.json(
      { error: "Terlalu banyak percobaan. Coba lagi sebentar." },
      { status: 429, headers: { "Retry-After": String(Math.ceil((entry.resetAt - now) / 1000)) } },
    );
  }

  let password = "";
  try {
    const body = await req.json();
    password = typeof body?.password === "string" ? body.password : "";
    if (password.length > 1024) {
      return Response.json({ error: "Password terlalu panjang." }, { status: 400 });
    }
  } catch {
    return Response.json({ error: "Payload tidak valid" }, { status: 400 });
  }

  if (!checkPassword(password)) {
    attempts.set(ip, {
      count: entry && entry.resetAt > now ? entry.count + 1 : 1,
      resetAt: entry && entry.resetAt > now ? entry.resetAt : now + 60_000,
    });
    return Response.json({ error: "Password salah." }, { status: 401 });
  }

  attempts.delete(ip);
  const store = await cookies();
  store.set(ADMIN_COOKIE, createSessionToken(), {
    ...cookieOptions,
    maxAge: SESSION_SECONDS,
  });
  return Response.json({ success: true });
}
