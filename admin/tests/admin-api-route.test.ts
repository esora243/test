import assert from "node:assert/strict";
import test from "node:test";
import { adminApiRoute } from "../lib/api-route";

test("unauthenticated admin API access is rejected with 403 by the route wrapper", async () => {
  const route = adminApiRoute("owner", async () => {
    throw new Error("handler should not run without a verified admin identity");
  });

  const response = await route(new Request("https://hugmeid.example/admin/app/api/admin-users"));

  assert.equal(response.status, 403);
  assert.deepEqual(await response.json(), {
    error: {
      code: "unauthenticated",
      message: "No verified admin identity",
    },
  });
});

