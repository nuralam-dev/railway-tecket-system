import { Suspense } from "react";
import { AuthForm } from "@/components/auth/AuthForm";

export const metadata = { title: "Register | Railway Ticket Booking System" };

export default function RegisterPage() {
  return <Suspense fallback={<p role="status" className="p-8 text-center">Loading registration…</p>}><AuthForm mode="register" /></Suspense>;
}
