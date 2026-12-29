import test from "node:test";
import assert from "node:assert/strict";
import { managedWorkspace } from "../server/projectless";

test("the projectless fallback only resolves the requested active directory", () => {
  const row = { workspaceId: "w", kind: "directory", cwd: process.cwd(), title: "Test", archivedAt: null, background: false };
  assert.equal(managedWorkspace([row], "w")?.workspaceDirectory, row.cwd);
  assert.equal(managedWorkspace([row], "other"), null);
  for (const patch of [{ archivedAt: "yesterday" }, { projectId: "p" }, { background: true }, { cwd: "relative" }]) {
    assert.equal(managedWorkspace([{ ...row, ...patch }], "w"), null);
  }
});
