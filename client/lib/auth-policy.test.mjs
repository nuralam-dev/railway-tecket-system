import assert from "node:assert/strict";
import { test } from "node:test";
import { authDestination, isUserRole, authErrorMessage } from "./auth-policy.ts";

test("return destinations reject external redirects and cross-role routes", () => {
  for (const destination of [
    "//evil.test", "https://evil.test", "/\\evil.test", "/admin",
    "/dashboard/../../admin", "/dashboardish", "/%2f%2fevil.test", "/dashboard\n",
  ]) {
    assert.equal(authDestination("passenger", destination), "/dashboard");
  }
  assert.equal(authDestination("admin", "/dashboard"), "/admin");
  assert.equal(authDestination("passenger", "/dashboard/profile?tab=details"), "/dashboard/profile?tab=details");
  assert.equal(authDestination("admin", "/admin/audit"), "/admin/audit");
});

test("Guest and unsupported roles never receive authenticated grants", () => {
  assert.equal(isUserRole("guest"), false);
  assert.equal(isUserRole("superadmin"), false);
  assert.equal(isUserRole("passenger"), true);
  assert.equal(isUserRole("admin"), true);
});

test("errors use safe messages for credentials, throttling and server failure", () => {
  assert.match(authErrorMessage({ status: 429 }), /later/);
  assert.match(authErrorMessage({ status: 401 }), /incorrect/);
  assert.equal(authErrorMessage({ status: 500 }), "Unable to connect. Please try again.");
});
