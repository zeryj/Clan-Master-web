"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";

export interface AdminSessionState {
  configured: boolean;
  admin: boolean;
}

async function fetchSession(): Promise<AdminSessionState> {
  const res = await fetch("/api/admin/session", { credentials: "include" });
  if (!res.ok) return { configured: false, admin: false };
  return res.json();
}

/** Status sesi admin di sisi klien (cookie httpOnly dicek lewat API). */
export function useAdminSession() {
  return useQuery({
    queryKey: ["admin-session"],
    queryFn: fetchSession,
    staleTime: 30_000,
    refetchOnWindowFocus: true,
  });
}

export function useInvalidateAdminSession() {
  const qc = useQueryClient();
  return () => qc.invalidateQueries({ queryKey: ["admin-session"] });
}
