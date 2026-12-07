import { Suspense, type ReactNode } from "react";
import { RoleRoute } from "@/components/auth/RoleRoute";

export default function DashboardLayout({ children }: { children: ReactNode }) {
  return <Suspense fallback={<p role="status" className="p-8 text-center">Checking your session…</p>}><RoleRoute role="passenger">{children}</RoleRoute></Suspense>;
}
