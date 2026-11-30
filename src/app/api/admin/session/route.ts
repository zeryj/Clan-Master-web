import { adminConfigured, isAdminSession } from "@/lib/adminAuth";

/** Cek status sesi admin (public, tidak membocorkan detail sensitif). */
export async function GET() {
  const configured = adminConfigured();
  const admin = configured ? await isAdminSession() : false;
  return Response.json({
    configured,
    admin,
  });
}
