/** Mirrors the API contract; importing server modules into the client is forbidden. */
export type UserRole = "passenger" | "admin";

export function isUserRole(value: unknown): value is UserRole {
  return value === "passenger" || value === "admin";
}

export function roleHome(role: UserRole): string {
  return role === "admin" ? "/admin" : "/dashboard";
}

/** Allow only local destinations in this role's namespace; rejects open redirects. */
export function authDestination(role: UserRole, returnTo?: string | null): string {
  const fallback = roleHome(role);
  if (!returnTo || !returnTo.startsWith("/") || returnTo.startsWith("//")
    || /[\\\u0000-\u0020]/.test(returnTo)) return fallback;
  try {
    const url = new URL(returnTo, "https://local.invalid");
    if (url.origin !== "https://local.invalid") return fallback;
    const path = url.pathname;
    const prefixes = role === "admin" ? ["/admin"] : ["/dashboard", "/book"];
    if (!prefixes.some((prefix) => path === prefix || path.startsWith(`${prefix}/`))) {
      return fallback;
    }
    return `${url.pathname}${url.search}${url.hash}`;
  } catch {
    return fallback;
  }
}

/** Safe user-facing messages; never display raw server/internal errors. */
export function authErrorMessage(error: { status?: number; code?: string } | null): string {
  if (error?.status === 429) return "Too many attempts. Please try again later.";
  if (error?.status === 401) return "Email or password is incorrect.";
  if (error?.code === "ACCOUNT_DISABLED") return "This account is unavailable. Contact support.";
  if (error?.status === 403) return "This request was refused. Please refresh and try again.";
  if (error?.status === 422 || error?.code === "USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL") {
    return "Unable to register with this email. Try signing in.";
  }
  if (error?.status === 400) return "Please check your details and try again.";
  return "Unable to connect. Please try again.";
}
