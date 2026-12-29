import test from "node:test";
import assert from "node:assert/strict";
import contribute from "../index.server";
import { suggestChatTitle } from "../shared/contracts";

test("empty or mismatched chat never uses another chat or a workspace title", async () => {
  let handler: any;
  const stop = contribute({
    registerSettings: () => ({}), addHook() {},
    handle(key: unknown, fn: unknown) { if (key === suggestChatTitle) handler = fn; },
  } as any);
  const seen: string[] = [];
  const paseo = { agents: { ref(id: string) {
    seen.push(id);
    return { refresh: async () => ({ agent: { workspaceId: "w" } }),
      timeline: { refetch: async () => ({ entries: [] }) } };
  } } };
  for (const workspaceId of ["other", "w"]) {
    const result = await handler({ workspaceId, agentId: "chosen" }, { paseo });
    assert.equal(result.title, null);
    assert.ok(result.error);
  }
  assert.deepEqual([...new Set(seen)], ["chosen"]);
  await stop();
});
