/** Fetch fresh CSRF proof for each mutation; never store or replay mutations. */
export const csrfFetch: typeof fetch = async (input, init) => {
  const request = new Request(input, init);
  if (["GET", "HEAD", "OPTIONS"].includes(request.method)) return fetch(request);
  const apiUrl = process.env.NEXT_PUBLIC_API_URL?.replace(/\/+$/, "");
  if (!apiUrl) throw new Error("Missing environment variable NEXT_PUBLIC_API_URL.");
  const base = new URL(apiUrl);
  const target = new URL(request.url);
  if (target.origin !== base.origin || !target.pathname.startsWith(`${base.pathname}/`)) {
    throw new Error("Mutation destination is outside the API.");
  }
  const proof = await fetch(`${apiUrl}/csrf`, {
    credentials: "include", cache: "no-store", signal: request.signal,
    headers: { Accept: "application/json" },
  });
  if (!proof.ok) return proof;
  const data: unknown = await proof.json();
  if (!data || typeof data !== "object" || !("token" in data) || typeof data.token !== "string") {
    throw new Error("Unable to obtain CSRF protection.");
  }
  const headers = new Headers(request.headers);
  headers.set("X-CSRF-Token", data.token);
  return fetch(new Request(request, { headers, credentials: "include" }));
};
