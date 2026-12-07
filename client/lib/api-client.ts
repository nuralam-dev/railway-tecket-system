/**
 * Minimal reusable fetch client for the Railway API.
 *
 * Base URL comes from `NEXT_PUBLIC_API_URL` (OpenAPI `servers` entry, e.g.
 * `http://localhost:4000/api/v1`). Error bodies follow the canonical
 * `Problem` schema (docs/openapi.yaml, NFR-11).
 */

import { csrfFetch } from "./csrf-fetch";

export interface Problem {
  type: string;
  title: string;
  status: number;
  code: string;
  detail?: string;
  errors?: Array<{ field?: string; message?: string }>;
}

export class ApiError extends Error {
  constructor(
    public readonly status: number,
    public readonly problem: Problem,
  ) {
    super(problem.title);
    this.name = "ApiError";
  }
}

const BASE_URL = (process.env.NEXT_PUBLIC_API_URL ?? "").replace(/\/+$/, "");

function resolveUrl(path: string): string {
  if (!BASE_URL) {
    // Report the missing variable name only — never any configuration value.
    throw new Error("Missing environment variable NEXT_PUBLIC_API_URL.");
  }
  return `${BASE_URL}${path.startsWith("/") ? path : `/${path}`}`;
}

async function toApiError(response: Response): Promise<ApiError> {
  const fallback: Problem = {
    type: "about:blank",
    title: response.statusText || "Request failed",
    status: response.status,
    code: "request_failed",
  };
  const contentType = response.headers.get("content-type") ?? "";
  if (contentType.includes("application/problem+json")) {
    try {
      const problem = (await response.json()) as Partial<Problem>;
      if (
        typeof problem.title === "string" &&
        typeof problem.code === "string" &&
        typeof problem.status === "number"
      ) {
        return new ApiError(response.status, problem as Problem);
      }
    } catch {
      // Fall through to the safe fallback problem.
    }
  }
  return new ApiError(response.status, fallback);
}

export async function apiFetch<T>(
  path: string,
  init: RequestInit = {},
): Promise<T> {
  const headers = new Headers(init.headers);
  if (init.body != null && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }

  const response = await csrfFetch(resolveUrl(path), {
    ...init,
    headers,
    // Session cookies are httpOnly (AD-07); always send and accept them.
    credentials: "include",
  });

  if (!response.ok) {
    throw await toApiError(response);
  }
  if (response.status === 204) {
    return undefined as T;
  }
  return (await response.json()) as T;
}

export interface HealthResponse {
  status: "ok";
}

/** Public liveness check (`GET /health`); does not imply database readiness. */
export function getHealth(): Promise<HealthResponse> {
  return apiFetch<HealthResponse>("/health");
}
