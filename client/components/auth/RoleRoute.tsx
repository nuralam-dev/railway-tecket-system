import { headers } from "next/headers";
import { redirect } from "next/navigation";
import type { ReactNode } from "react";
import { SessionGate } from "./SessionGate";
import { DeniedAccess } from "./DeniedAccess";
import { isUserRole, roleHome, type UserRole } from "@/lib/auth-policy";

/** Server verification complements live UI checks; forwards only the cookie. */
export async function RoleRoute({ role, children }: { role: UserRole; children: ReactNode }) {
  const cookie = (await headers()).get("cookie") ?? "";
  let state: "guest" | "authenticated" | "unavailable" = "guest";
  let actualRole: UserRole | undefined;
  if (cookie) {
    try {
      const apiUrl = process.env.NEXT_PUBLIC_API_URL?.replace(/\/+$/, "");
      if (!apiUrl) throw new Error("API URL not configured");
      const response = await fetch(`${apiUrl}/auth/get-session`, {
        headers: { cookie }, cache: "no-store", redirect: "error",
        signal: AbortSignal.timeout(10_000),
      });
      if (!response.ok) throw new Error("Session unavailable");
      const data: unknown = await response.json();
      if (data !== null) {
        if (typeof data !== "object" || !("user" in data) || !("session" in data)) {
          throw new Error("Invalid session response");
        }
        const user = data.user as { role?: unknown; status?: unknown } | null;
        const session = data.session as { expiresAt?: unknown } | null;
        if (user?.status === "active" && isUserRole(user.role) && session
          && typeof session.expiresAt === "string" && Number.isFinite(Date.parse(session.expiresAt))) {
          state = "authenticated";
          actualRole = user.role;
        }
      }
    } catch {
      state = "unavailable";
    }
  }
  if (state === "guest") {
    // A layout has no authoritative request path; the client guard preserves
    // nested paths on subsequent session expiry. These initial shells use roots.
    redirect(`/sign-in?returnTo=${encodeURIComponent(role === "admin" ? "/admin" : "/dashboard")}`);
  }
  if (actualRole && actualRole !== role) return <DeniedAccess home={roleHome(actualRole)} />;
  return <SessionGate role={role} unavailable={state === "unavailable"}>{children}</SessionGate>;
}
