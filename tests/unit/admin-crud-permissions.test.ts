import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { hasPermission } from "../../src/lib/admin/permissions";

describe("super-admin CRUD permission matrix", () => {
  test("super-admin and platform-admin can manage users, workspaces, webinars, and integrations", () => {
    for (const role of ["super-admin", "platform-admin"] as const) {
      assert.equal(hasPermission(role, "admin.users.manage"), true);
      assert.equal(hasPermission(role, "admin.users.suspend"), true);
      assert.equal(hasPermission(role, "admin.workspaces.manage"), true);
      assert.equal(hasPermission(role, "admin.webinars.manage"), true);
      assert.equal(hasPermission(role, "admin.integrations.manage"), true);
    }
  });

  test("support-admin has read-only access to users, workspaces, and webinars", () => {
    assert.equal(hasPermission("support-admin", "admin.users.view"), true);
    assert.equal(hasPermission("support-admin", "admin.workspaces.view"), true);
    assert.equal(hasPermission("support-admin", "admin.webinars.view"), true);
    assert.equal(hasPermission("support-admin", "admin.users.manage"), false);
    assert.equal(hasPermission("support-admin", "admin.workspaces.manage"), false);
    assert.equal(hasPermission("support-admin", "admin.webinars.manage"), false);
    assert.equal(hasPermission("support-admin", "admin.integrations.manage"), false);
  });

  test("technical-admin can manage integrations but not customer users/workspaces/webinars", () => {
    assert.equal(hasPermission("technical-admin", "admin.integrations.manage"), true);
    assert.equal(hasPermission("technical-admin", "admin.users.manage"), false);
    assert.equal(hasPermission("technical-admin", "admin.workspaces.manage"), false);
    assert.equal(hasPermission("technical-admin", "admin.webinars.manage"), false);
  });

  test("finance-admin cannot mutate users, workspaces, webinars, or integrations", () => {
    assert.equal(hasPermission("finance-admin", "admin.users.manage"), false);
    assert.equal(hasPermission("finance-admin", "admin.workspaces.manage"), false);
    assert.equal(hasPermission("finance-admin", "admin.webinars.manage"), false);
    assert.equal(hasPermission("finance-admin", "admin.integrations.manage"), false);
  });
});
