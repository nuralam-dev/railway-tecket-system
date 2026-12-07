import { Suspense } from "react";
import { AuthForm } from "@/components/auth/AuthForm";

export const metadata = { title: "Sign in | Railway Ticket Booking System" };

export default function SignInPage() {
  return <Suspense fallback={<p role="status" className="p-8 text-center">Loading sign in…</p>}><AuthForm mode="sign-in" /></Suspense>;
}
