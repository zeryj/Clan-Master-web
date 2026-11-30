import { cookies } from "next/headers";
import { ADMIN_COOKIE, cookieOptions } from "@/lib/adminAuth";

export async function POST() {
  const store = await cookies();
  store.set(ADMIN_COOKIE, "", { ...cookieOptions, maxAge: 0 });
  return Response.json({ success: true });
}
