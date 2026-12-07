"use client";

import { createAuthClient } from "better-auth/react";
import { inferAdditionalFields } from "better-auth/client/plugins";
import { csrfFetch } from "./csrf-fetch";

const apiUrl = process.env.NEXT_PUBLIC_API_URL?.replace(/\/+$/, "");
if (!apiUrl) {
  throw new Error("Missing environment variable NEXT_PUBLIC_API_URL.");
}

/** Browser sessions use the API's httpOnly cookie; never persist response tokens. */
export const authClient = createAuthClient({
  baseURL: `${apiUrl}/auth`,
  fetchOptions: { credentials: "include", cache: "no-store", customFetchImpl: csrfFetch },
  plugins: [inferAdditionalFields({
    user: {
      role: { type: ["passenger", "admin"], required: true, input: false },
      status: { type: ["active", "disabled"], required: true, input: false },
    },
  })],
  sessionOptions: { refetchOnWindowFocus: true, refetchInterval: 60 },
});
