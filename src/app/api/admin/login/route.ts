import { cookies } from "next/headers";
import {
  ADMIN_COOKIE,
  SESSION_SECONDS,
  adminConfigured,
  checkPassword,
  cookieOptions,
  createSessionToken,
} from "@/lib/adminAuth";

// Pembatas percobaan sederhana (per proses): 5 percobaan gagal / menit / IP
const attempts = new Map<string, { count: number; resetAt: number }>();

export async function POST(req: Request) {
  if (!adminConfigured()) {
    return Response.json(
      { error: "ADMIN_PASSWORD belum diatur di server (.env)." },
      { status: 503 },
    );
  }

  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  const now = Date.now();
  const entry = attempts.get(ip);
  if (entry && entry.resetAt > now && entry.count >= 5) {
    return Response.json(
      { error: "Terlalu banyak percobaan. Coba lagi sebentar." },
      { status: 429 },
    );
  }

  let password = "";
  try {
    const body = await req.json();
    password = typeof body?.password === "string" ? body.password : "";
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
