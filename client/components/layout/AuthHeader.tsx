"use client";

// CMP-01/CMP-04: role-aware shell; UI links never grant API permissions.
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Menu, TrainFront, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { authClient } from "@/lib/auth-client";
import { authErrorMessage, isUserRole, roleHome } from "@/lib/auth-policy";

export function AuthHeader() {
  const { data, isPending, error } = authClient.useSession();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [menuOpen, setMenuOpen] = useState(false);
  const router = useRouter();
  const user = !error && data?.user.status === "active" && isUserRole(data.user.role)
    ? data.user : null;

  async function signOut() {
    if (busy) return;
    setBusy(true);
    setMessage("");
    try {
      const result = await authClient.signOut();
      if (result.error) {
        setMessage(authErrorMessage(result.error));
        return;
      }
      router.replace("/sign-in");
      router.refresh();
    } catch {
      setMessage(authErrorMessage(null));
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <header className="fixed inset-x-0 top-0 z-40 border-b border-border bg-navy text-primary-foreground shadow-(--header-shadow)">
        <div className="mx-auto flex h-(--header-height) max-w-6xl items-center justify-between gap-4 px-4 sm:px-6" onKeyDown={(event) => {
          if (event.key === "Escape" && menuOpen) {
            setMenuOpen(false);
            document.getElementById("navigation-toggle")?.focus();
          }
        }}>
          <Link href="/" className="flex min-w-0 flex-1 items-center gap-2 rounded-md text-sm font-semibold focus-visible:outline-2 focus-visible:outline-offset-4 lg:flex-none" onClick={() => setMenuOpen(false)}>
            <TrainFront className="size-6 shrink-0" aria-hidden="true" />
            <span className="max-w-48 lg:max-w-40">Railway Ticket Booking System</span>
          </Link>
          <Button id="navigation-toggle" type="button" variant="secondary" className="size-11 lg:hidden" aria-expanded={menuOpen} aria-controls="public-navigation" aria-label={menuOpen ? "Close navigation" : "Open navigation"} onClick={() => setMenuOpen(!menuOpen)}>
            {menuOpen ? <X aria-hidden="true" /> : <Menu aria-hidden="true" />}
          </Button>
          <div id="public-navigation" className={`${menuOpen ? "flex" : "hidden"} absolute inset-x-0 top-full max-h-[calc(100dvh-var(--header-height))] flex-col gap-4 overflow-y-auto overscroll-contain border-b border-border bg-navy px-4 py-4 lg:static lg:flex lg:max-h-none lg:flex-1 lg:flex-row lg:items-center lg:justify-end lg:gap-6 lg:overflow-visible lg:border-0 lg:p-0`}>
            <nav aria-label="Public sections" className="flex flex-col gap-1 text-sm lg:flex-row lg:gap-3">
              {[["/#search", "Search trains"], ["/#popular-routes", "Popular routes"], ["/#how-it-works", "How it works"], ["/#faq", "FAQs"]].map(([href, label]) => <Link key={href} href={href} className="inline-flex min-h-10 items-center rounded-md px-2 underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2" onClick={() => setMenuOpen(false)}>{label}</Link>)}
            </nav>
            <nav aria-label="Account" className="flex flex-wrap items-center gap-3 border-t border-primary-foreground/20 pt-4 text-sm lg:border-t-0 lg:pt-0">
              {isPending ? <span role="status">Checking session…</span> : user ? <>
                <Link className="inline-flex min-h-10 items-center rounded-md underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-4" href={roleHome(user.role)} onClick={() => setMenuOpen(false)}>
                  {user.role === "admin" ? "Admin console" : "Dashboard"}
                </Link>
                <Button className="h-10" variant="secondary" onClick={signOut} disabled={busy}>
                  {busy ? "Signing out…" : "Sign out"}
                </Button>
              </> : <>
                <Link href="/sign-in" className="rounded-md px-2 py-2 hover:underline focus-visible:outline-2" onClick={() => setMenuOpen(false)}>Sign in</Link>
                <Button className="h-10" asChild>
                  <Link href="/register" onClick={() => setMenuOpen(false)}>Register</Link>
                </Button>
              </>}
            </nav>
            {message && <p role="alert" className="border-t border-border bg-navy p-4 text-sm lg:absolute lg:inset-x-0 lg:top-full lg:border-b lg:border-t-0">{message}</p>}
          </div>
        </div>
      </header>
      <div aria-hidden="true" className="h-(--header-height) shrink-0" />
    </>
  );
}
