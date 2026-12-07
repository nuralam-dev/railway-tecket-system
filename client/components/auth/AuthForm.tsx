"use client";

// CMP-01/CMP-03/CMP-07: Stitch UI-02, contract-aligned auth form.
import Link from "next/link";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { LockKeyhole } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardDescription } from "@/components/ui/card";
import { authClient } from "@/lib/auth-client";
import { authDestination, authErrorMessage, isUserRole } from "@/lib/auth-policy";

type Field = "name" | "email" | "password";

export function AuthForm({ mode }: { mode: "sign-in" | "register" }) {
  const registration = mode === "register";
  const router = useRouter();
  const search = useSearchParams();
  const returnTo = search.get("returnTo");
  const { data, isPending, error: sessionError, refetch } = authClient.useSession();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [fields, setFields] = useState<Partial<Record<Field, string>>>({});
  const submitting = useRef(false);
  const alertRef = useRef<HTMLParagraphElement>(null);
  const user = data?.user;
  const signedIn = !sessionError && user?.status === "active" && isUserRole(user.role);

  useEffect(() => {
    if (!isPending && signedIn) router.replace(authDestination(user.role, returnTo));
  }, [isPending, signedIn, user, returnTo, router]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting.current) return;
    const form = event.currentTarget;
    const values = new FormData(form);
    const name = String(values.get("name") ?? "").trim();
    const email = String(values.get("email") ?? "").trim();
    const password = String(values.get("password") ?? "");
    const errors: Partial<Record<Field, string>> = {};
    if (registration && (!name || name.length > 128)) errors.name = "Enter a name between 1 and 128 characters.";
    const emailInput = form.elements.namedItem("email") as HTMLInputElement;
    if (!email || email.length > 254 || emailInput.validity.typeMismatch) errors.email = "Enter a valid email address, up to 254 characters.";
    if (password.length < 8 || password.length > 128) errors.password = "Use between 8 and 128 characters.";
    setFields(errors);
    setMessage("");
    if (Object.keys(errors).length) {
      (form.elements.namedItem(Object.keys(errors)[0]) as HTMLElement)?.focus();
      return;
    }
    submitting.current = true;
    setBusy(true);
    try {
      const result = registration
        ? await authClient.signUp.email({ name, email, password })
        : await authClient.signIn.email({ email, password });
      if (result.error) {
        setMessage(authErrorMessage(result.error));
        const details = result.error as { errors?: { field?: string }[] };
        const apiFields: Partial<Record<Field, string>> = {};
        if (Array.isArray(details.errors)) for (const item of details.errors) {
          if (item.field === "name" || item.field === "email" || item.field === "password") {
            apiFields[item.field] = "Please check this field and try again.";
          }
        }
        setFields(apiFields);
        const first = Object.keys(apiFields)[0];
        if (first) (form.elements.namedItem(first) as HTMLElement)?.focus();
        else requestAnimationFrame(() => alertRef.current?.focus());
        return;
      }
      // Read the cookie-backed session; the AuthResult token is never retained.
      const session = await authClient.getSession();
      if (session.error || session.data?.user.status !== "active" || !isUserRole(session.data.user.role)) {
        setMessage("Unable to check your session. Please try signing in again.");
        return;
      }
      (form.elements.namedItem("password") as HTMLInputElement).value = "";
      router.replace(authDestination(session.data.user.role, returnTo));
      router.refresh();
    } catch {
      setMessage(authErrorMessage(null));
    } finally {
      submitting.current = false;
      setBusy(false);
    }
  }

  if (isPending || signedIn) return <p role="status" className="p-8 text-center text-muted-foreground">Checking your session…</p>;
  const alternate = registration ? "/sign-in" : "/register";
  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center px-4 py-10 sm:py-16">
      <Card className="w-full py-6 sm:py-8">
        <CardHeader className="gap-3 px-6 sm:px-8">
          <span className="flex size-10 items-center justify-center rounded-lg bg-secondary text-primary"><LockKeyhole aria-hidden="true" className="size-5" /></span>
          <h1 className="text-2xl font-semibold tracking-tight">{registration ? "Create your account" : "Welcome back"}</h1>
          <CardDescription>{registration ? "Register to get started with your passenger account." : "Sign in to your railway account."}</CardDescription>
        </CardHeader>
        <CardContent className="mt-3 space-y-6 px-6 sm:px-8">
          {returnTo?.startsWith("/book") && <p role="status" className="rounded-lg border border-border bg-secondary p-3 text-sm">Sign in to continue your booking</p>}
          {sessionError && <div role="alert" className="space-y-2 text-sm"><p>Unable to check your current session.</p><Button variant="outline" onClick={() => { void refetch(); }}>Try again</Button></div>}
          <form noValidate onSubmit={submit} className="space-y-5" aria-busy={busy}>
            {registration && <div className="space-y-2">
              <Label htmlFor="name">Full name</Label>
              <Input id="name" name="name" autoComplete="name" required maxLength={128} disabled={busy} className="h-11" aria-invalid={!!fields.name} aria-describedby={fields.name ? "name-error" : undefined} />
              {fields.name && <p id="name-error" className="text-sm text-destructive" aria-live="polite">{fields.name}</p>}
            </div>}
            <div className="space-y-2">
              <Label htmlFor="email">Email</Label>
              <Input id="email" name="email" type="email" autoComplete={registration ? "email" : "username"} required maxLength={254} disabled={busy} className="h-11" aria-invalid={!!fields.email} aria-describedby={fields.email ? "email-error" : undefined} />
              {fields.email && <p id="email-error" className="text-sm text-destructive" aria-live="polite">{fields.email}</p>}
            </div>
            <div className="space-y-2">
              <Label htmlFor="password">Password</Label>
              <Input id="password" name="password" type="password" autoComplete={registration ? "new-password" : "current-password"} required minLength={8} maxLength={128} disabled={busy} className="h-11" aria-invalid={!!fields.password} aria-describedby={fields.password ? "password-error" : "password-hint"} />
              <p id="password-hint" className="text-xs text-muted-foreground">{registration ? "At least 8 characters, up to 128." : "Use your account password."}</p>
              {fields.password && <p id="password-error" className="text-sm text-destructive" aria-live="polite">{fields.password}</p>}
            </div>
            {message && <p ref={alertRef} tabIndex={-1} role="alert" className="rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive">{message}</p>}
            <Button type="submit" disabled={busy || !!sessionError} className="h-11 w-full">
              {busy ? (registration ? "Creating account…" : "Signing in…") : (registration ? "Create account" : "Sign in")}
            </Button>
          </form>
          <p className="text-center text-sm text-muted-foreground">{registration ? "Already have an account? " : "New here? "}<Link className="rounded-sm font-medium text-primary underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-4" href={`${alternate}${returnTo ? `?returnTo=${encodeURIComponent(returnTo)}` : ""}`}>{registration ? "Sign in" : "Create account"}</Link></p>
          <p className="text-center text-xs text-muted-foreground">Signed in on this device until you sign out or your session expires.</p>
        </CardContent>
      </Card>
      <Link href="/" className="mt-6 self-center rounded-sm p-2 text-sm text-muted-foreground underline-offset-4 hover:underline focus-visible:outline-2">Back to search</Link>
    </main>
  );
}
