/**
 * Native Chrome/CDP security checks; no browser-testing dependency.
 * Start an isolated headless Chrome on 9224, client on 3000, and API on
 * 4100 with CLIENT_ORIGIN=http://localhost:3000. TEST_API_URL may point at
 * the normal API instead. CDP routes browser API requests to the test API
 * without changing application configuration or disabling CORS/Origin.
 * Run with Node 24 from client/: node tests/auth-security.browser.mjs
 */
import assert from "node:assert/strict";
import { createHmac, randomUUID } from "node:crypto";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

const clientUrl = process.env.TEST_CLIENT_URL ?? "http://localhost:3000";
const browserApi = process.env.TEST_BROWSER_API_URL ?? "http://localhost:4000/api/v1";
const testApi = process.env.TEST_API_URL ?? "http://localhost:4100/api/v1";
const cdpUrl = process.env.TEST_CDP_URL ?? "http://localhost:9224";
const email = `browser-security-${randomUUID()}@example.test`;
const password = "Security-Test-Passw0rd!";
const serverRequire = createRequire(new URL("../../server/package.json", import.meta.url));
serverRequire("dotenv").config({ path: fileURLToPath(new URL("../../server/.env", import.meta.url)), quiet: true });
assert.ok(process.env.BETTER_AUTH_SECRET, "Stable test API secret required for exact counter-fixture cleanup");
const tabs = await (await fetch(`${cdpUrl}/json/list`)).json();
const tab = tabs.find(value => value.type === "page");
assert.ok(tab, "Isolated Chrome page required");
const ws = new WebSocket(tab.webSocketDebuggerUrl);
await new Promise(resolve => ws.addEventListener("open", resolve, { once: true }));
const pending = new Map();
const mutations = [];
const exceptions = [];
let sequence = 0;
let assertions = 0;
function cdp(method, params = {}) {
  return new Promise((resolve, reject) => {
    const id = ++sequence;
    pending.set(id, { resolve, reject });
    ws.send(JSON.stringify({ id, method, params }));
  });
}
ws.addEventListener("message", event => {
  const message = JSON.parse(event.data);
  if (message.method === "Runtime.exceptionThrown") exceptions.push(message.params.exceptionDetails.text);
  if (message.method === "Fetch.requestPaused") {
    const { requestId, request } = message.params;
    if (request.method === "POST") mutations.push({
      url: request.url,
      proof: Object.keys(request.headers).some(key => key.toLowerCase() === "x-csrf-token"),
    });
    void cdp("Fetch.continueRequest", {
      requestId, url: request.url.replace(browserApi, testApi),
    }).catch(() => {});
  }
  if (!message.id) return;
  const waiter = pending.get(message.id);
  pending.delete(message.id);
  if (message.error) waiter.reject(new Error(message.error.message));
  else waiter.resolve(message.result);
});
async function evaluate(expression) {
  const result = await cdp("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true });
  if (result.exceptionDetails) throw new Error(result.exceptionDetails.exception?.description ?? "Browser evaluation failed");
  return result.result?.value;
}
async function wait(expression, label) {
  const deadline = Date.now() + 40_000;
  while (Date.now() < deadline) {
    try { if (await evaluate(expression)) return; } catch { /* navigation replaces context */ }
    await new Promise(resolve => setTimeout(resolve, 200));
  }
  throw new Error(`Timed out: ${label}`);
}
const go = path => cdp("Page.navigate", { url: `${clientUrl}${path}` });
async function fill(values) {
  await evaluate(`(() => {
    for (const [id, value] of Object.entries(${JSON.stringify(values)})) {
      const node = document.getElementById(id);
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(node, value);
      node.dispatchEvent(new Event('input', {bubbles:true}));
      node.dispatchEvent(new Event('change', {bubbles:true}));
    }
    document.querySelector('button[type=submit]').click();
  })()`);
}
function pass(label) { assertions++; console.log(`PASS ${label}`); }

async function cleanup() {
  // Test fixtures may access native auth collections directly; production
  // client bundles never import this file or server dependencies.
  const { MongoClient } = serverRequire("mongodb");
  const mongo = new MongoClient(process.env.MONGODB_URI, { serverSelectionTimeoutMS: 5000 });
  await mongo.connect();
  try {
    const db = mongo.db(process.env.MONGODB_DB_NAME ?? "railway_ticket_system");
    const account = await db.collection("user").findOne({ email });
    if (account) {
      await db.collection("session").deleteMany({ userId: account._id });
      await db.collection("account").deleteMany({ userId: account._id });
      await db.collection("user").deleteOne({ _id: account._id, email });
    }
    const accountKey = createHmac("sha256", process.env.BETTER_AUTH_SECRET)
      .update(JSON.stringify(["railway-login-account-v1", email.trim().toLowerCase()])).digest("hex");
    await db.collection("login_throttles").deleteMany({ accountKey });
    pass("exact synthetic fixture cleanup");
  } finally { await mongo.close(); }
}

try {
  await cdp("Page.enable"); await cdp("Runtime.enable"); await cdp("Network.enable");
  await cdp("Network.clearBrowserCookies");
  await cdp("Fetch.enable", { patterns: [{ urlPattern: `${browserApi}/*`, requestStage: "Request" }] });
  await go("/dashboard");
  await wait('location.pathname === "/sign-in" && !!document.getElementById("email")', "Guest redirect");
  pass("Guest protected-route redirect");
  await go("/register"); await wait('!!document.getElementById("name")', "registration form");
  await fill({ name: "Security Browser Fixture", email, password });
  await wait('location.pathname === "/dashboard" && document.body.innerText.includes("Your dashboard")', "CSRF-protected registration");
  assert.ok(mutations.some(value => value.url.endsWith("/auth/sign-up/email") && value.proof));
  pass("frontend registration obtains pre-auth proof and sends X-CSRF-Token");
  const status = await evaluate(`(async () => {
    const result = await fetch(${JSON.stringify(`${browserApi}/auth/update-user`)}, {
      method:'POST', credentials:'include', headers:{'Content-Type':'application/json'}, body:JSON.stringify({name:'Unprotected mutation'})
    }); return result.status;
  })()`);
  assert.equal(status, 403);
  pass("browser cookie alone cannot authorize a mutation without CSRF proof");
  const valid = await evaluate(`(async () => {
    const proof = await (await fetch(${JSON.stringify(`${browserApi}/csrf`)},{credentials:'include'})).json();
    const response = await fetch(${JSON.stringify(`${browserApi}/auth/update-user`)}, {
      method:'POST', credentials:'include', headers:{'Content-Type':'application/json','X-CSRF-Token':proof.token}, body:JSON.stringify({name:'Security Browser Fixture'})
    });
    const session = await (await fetch(${JSON.stringify(`${browserApi}/auth/get-session`)},{credentials:'include'})).json();
    const stored = [localStorage,sessionStorage].some(store => Object.values(store).some(value => value.includes(proof.token) || value.includes(session.session.token)));
    return {status:response.status, stored, cookieVisible:document.cookie.includes('better-auth.session_token')};
  })()`);
  assert.deepEqual(valid, { status: 200, stored: false, cookieVisible: false });
  pass("valid session-bound proof succeeds; CSRF/session tokens stay out of web storage");
  await evaluate('[...document.querySelectorAll("button")].find(node=>node.textContent==="Sign out").click()');
  await wait('location.pathname === "/sign-in" && !!document.getElementById("email")', "CSRF-protected logout");
  assert.ok(mutations.some(value => value.url.endsWith("/auth/sign-out") && value.proof));
  await fill({ email, password: "Wrong-Passw0rd!" });
  await wait('!!document.querySelector("form [role=alert]")', "invalid login");
  assert.match(await evaluate('document.querySelector("form [role=alert]").textContent'), /incorrect/);
  await fill({ email, password });
  await wait('location.pathname === "/dashboard"', "CSRF-protected login");
  assert.ok(mutations.some(value => value.url.endsWith("/auth/sign-in/email") && value.proof));
  pass("logout/login refresh proof after context transitions and preserve credential errors");
  await cdp("Page.reload");
  await wait('document.body.innerText.includes("Your dashboard")', "session reload");
  await go("/admin"); await wait('document.body.innerText.includes("You don\'t have access")', "Admin denial");
  pass("session reload and Passenger/Admin boundary remain enforced");
  const clientCookies = (await cdp("Network.getCookies", { urls: [testApi] })).cookies;
  const identity = clientCookies.find(cookie => cookie.name.endsWith("railway.login_client"));
  assert.equal(identity?.httpOnly, true);
  await evaluate('[...document.querySelectorAll("button")].find(node=>node.textContent==="Sign out").click()');
  await wait('location.pathname === "/sign-in" && !!document.getElementById("email")', "hybrid test logout");
  for (let failure = 0; failure < 5; failure++) {
    await fill({ email, password: "Wrong-Passw0rd!" });
    await wait('document.querySelector("form")?.getAttribute("aria-busy") === "false" && document.querySelector("form [role=alert]")?.textContent.includes("incorrect")', "failed credential attempt");
  }
  await fill({ email, password });
  await wait('document.querySelector("form [role=alert]")?.textContent.includes("later")', "hybrid cooldown UI");
  pass("fifth failed attempt causes pair cooldown with safe 429 UI; client cookie is HttpOnly");
  await cdp("Network.clearBrowserCookies");
  await cdp("Page.reload");
  await wait('!!document.getElementById("email") && !document.querySelector("button[type=submit]").disabled', "fresh-client session check");
  await fill({ email, password });
  await wait('location.pathname === "/dashboard"', "legitimate fresh-client login during account attack");
  const refreshedCookies = (await cdp("Network.getCookies", { urls: [testApi] })).cookies;
  assert.notEqual(refreshedCookies.find(cookie => cookie.name.endsWith("railway.login_client"))?.value, identity.value);
  pass("fresh server-issued client can authenticate during another client's cooldown");
  assert.deepEqual(exceptions, []);
  console.log(`PASS ${assertions} browser security groups; no uncaught browser exceptions`);
} finally {
  await cdp("Fetch.disable").catch(() => {});
  await cleanup();
  ws.close();
}
