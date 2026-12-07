"use client";

// CMP-06/CMP-07: session loading, retry, access denial. Fail closed on errors.
import { useEffect, type ReactNode } from "react";
import { usePathname, useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { authClient } from "@/lib/auth-client";
import { isUserRole, roleHome, type UserRole } from "@/lib/auth-policy";
import { DeniedAccess } from "./DeniedAccess";

export function SessionGate({ role, unavailable = false, children }: {
  role: UserRole; unavailable?: boolean; children: ReactNode;
}) {
  const { data, isPending, error, refetch } = authClient.useSession();
  const router = useRouter();
  const pathname = usePathname();
  const valid = data?.user.status === "active" && isUserRole(data.user.role);

  useEffect(() => {
    if (!unavailable && !isPending && !error && !valid) {
      const destination = pathname + window.location.search;
      router.replace(`/sign-in?returnTo=${encodeURIComponent(destination)}`);
    }
  }, [unavailable, isPending, error, valid, router, pathname]);

  if (unavailable || error) return (
    <div className="mx-auto max-w-md space-y-4 px-4 py-16" role="alert">
      <h1 className="text-2xl font-semibold">Unable to check your session</h1>
      <p className="text-muted-foreground">Please try again to continue.</p>
      <Button onClick={() => { void refetch(); router.refresh(); }}>Try again</Button>
    </div>
  );
  if (isPending || !valid) return <p role="status" className="p-8 text-center text-muted-foreground">Checking your session…</p>;
  if (data.user.role !== role) return <DeniedAccess home={roleHome(data.user.role)} />;
  return <>{children}</>;
}
