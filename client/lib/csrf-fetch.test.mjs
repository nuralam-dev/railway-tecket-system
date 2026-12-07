import assert from "node:assert/strict";
import { test } from "node:test";
import { csrfFetch } from "./csrf-fetch.ts";

async function mockedFetch(mock, action) {
  const original = globalThis.fetch;
  const originalUrl = process.env.NEXT_PUBLIC_API_URL;
  process.env.NEXT_PUBLIC_API_URL = "https://api.example.test/api/v1";
  globalThis.fetch = mock;
  try { await action(); } finally {
    globalThis.fetch = original;
    if (originalUrl === undefined) delete process.env.NEXT_PUBLIC_API_URL;
    else process.env.NEXT_PUBLIC_API_URL = originalUrl;
  }
}

test("mutations obtain fresh cookie-bound proof and forward it only to the API", async () => {
  const calls = [];
  await mockedFetch(async (input, init) => {
    const request = new Request(input, init);
    calls.push(request);
    return request.url.endsWith("/csrf")
      ? Response.json({ token: `proof-${calls.length}` }) : Response.json({ success: true });
  }, async () => {
    for (let i = 0; i < 2; i++) {
      await csrfFetch("https://api.example.test/api/v1/auth/sign-out", { method: "POST", body: "{}" });
    }
    assert.equal(calls.length, 4);
    for (const index of [0, 2]) {
      assert.equal(calls[index].url, "https://api.example.test/api/v1/csrf");
      assert.equal(calls[index].credentials, "include");
      assert.equal(calls[index].cache, "no-store");
      assert.equal(calls[index + 1].headers.get("X-CSRF-Token"), `proof-${index + 1}`);
      assert.equal(calls[index + 1].credentials, "include");
    }
    await assert.rejects(csrfFetch("https://evil.test/api/v1/action", { method: "POST" }), /outside the API/);
    assert.equal(calls.length, 4);
  });
});

test("bootstrap failure prevents mutation and is returned without automatic replay", async () => {
  let calls = 0;
  await mockedFetch(async () => { calls++; return Response.json({ code: "csrf_origin_invalid" }, { status: 403 }); }, async () => {
    const result = await csrfFetch("https://api.example.test/api/v1/auth/sign-out", { method: "POST" });
    assert.equal(result.status, 403);
    assert.equal(calls, 1);
  });
});

test("safe reads do not bootstrap, and mutation failures are not replayed", async () => {
  let calls = 0;
  await mockedFetch(async (input, init) => {
    calls++;
    return new Request(input, init).url.endsWith("/csrf")
      ? Response.json({ token: "proof" }) : Response.json({}, { status: 403 });
  }, async () => {
    await csrfFetch("https://api.example.test/api/v1/auth/get-session");
    assert.equal(calls, 1);
    assert.equal((await csrfFetch("https://api.example.test/api/v1/auth/sign-out", { method: "POST" })).status, 403);
    assert.equal(calls, 3);
  });
});
