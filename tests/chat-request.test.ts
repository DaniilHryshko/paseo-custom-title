import { mkdtemp, mkdir, writeFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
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

test("projectless chat with a hidden SDK record uses only its own timeline", async () => {
  const home = await mkdtemp(join(tmpdir(), "title-fixture-"));
  const previous = process.env.PASEO_HOME;
  process.env.PASEO_HOME = home;
  let handler: any;
  const stop = contribute({
    registerSettings: () => ({}), addHook() {},
    handle(key: unknown, fn: unknown) { if (key === suggestChatTitle) handler = fn; },
  } as any);
  try {
    const cwd = join(home, "workspaces", "w");
    const directory = join(home, "agents", cwd.replace(/:/g, "").replace(/[\\/]/g, "-"));
    await mkdir(directory, { recursive: true });
    await mkdir(join(home, "projects"));
    await writeFile(join(home, "projects", "workspaces.v2.json"), JSON.stringify([
      { workspaceId: "w", cwd, kind: "directory", archivedAt: null, background: false }
    ]));
    await writeFile(join(directory, "a.json"), JSON.stringify({ workspaceId: "w", cwd, id: "a" }));
    const paseo = {
      config: { get: async () => ({ config: {} }) },
      providers: { snapshot: async () => ({ entries: [{ enabled: true, provider: "test", models: [{ id: "test" }] }] }) },
      agents: {
        ref: () => ({ refresh: async () => null, timeline: { refetch: async () => ({
          entries: [{ item: { type: "user_message", text: "Catalog astronomy books" } }]
        }) } }),
        create: async ({ prompt }: { prompt: string }) => {
          assert.match(prompt, /Catalog astronomy books/);
          return { waitForFinish: async () => ({ status: "idle", lastMessage: '{"title":"Astronomy catalog"}' }), archive: async () => {} };
        },
      },
    };
    assert.equal((await handler({ workspaceId: "w", agentId: "a" }, { paseo })).title, "Astronomy catalog");
    assert.equal((await handler({ workspaceId: "w", agentId: "wrong" }, { paseo })).title, null);
  } finally {
    await stop();
    if (previous === undefined) delete process.env.PASEO_HOME;
    else process.env.PASEO_HOME = previous;
    await rm(home, { recursive: true, force: true });
  }
});
