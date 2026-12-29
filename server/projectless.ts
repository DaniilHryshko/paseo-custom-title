import { readFile } from "node:fs/promises";
import { homedir } from "node:os";
import { isAbsolute, join } from "node:path";
import { z } from "zod";

// Paseo 0.22 plugin clients omit projectless workspaces. Only recover active,
// managed directories for explicit requests. Never write the registry.
const managed = z.object({
  workspaceId: z.string().min(1),
  kind: z.literal("directory"),
  projectId: z.null().optional(),
  archivedAt: z.null(),
  background: z.literal(false),
  cwd: z.string().refine(isAbsolute),
  title: z.string().nullish(),
  displayName: z.string().nullish(),
});

export function managedWorkspace(records: unknown, id: string) {
  if (!Array.isArray(records)) return null;
  const parsed = managed.safeParse(records.find(row => row?.workspaceId === id));
  if (!parsed.success) return null;
  const { cwd, title, displayName } = parsed.data;
  return { id, workspaceDirectory: cwd, title, name: displayName };
}

export async function lookupManagedWorkspace(id: string) {
  const home = process.env.PASEO_HOME || join(homedir(), ".paseo");
  try {
    const raw = await readFile(join(home, "projects", "workspaces.v2.json"), "utf8");
    return managedWorkspace(JSON.parse(raw), id);
  } catch {
    return null;
  }
}

// The plugin SDK also returns null for agent.refresh() in these workspaces.
// Check the exact local record before reading a timeline. Never search other chats.
export async function managedChat(workspaceId: string, agentId: string) {
  if (!/^[a-zA-Z0-9_-]+$/.test(agentId)) return null;
  const ws = await lookupManagedWorkspace(workspaceId);
  if (!ws) return null;
  const home = process.env.PASEO_HOME || join(homedir(), ".paseo");
  const folder = ws.workspaceDirectory.replace(/[:]/g, "").replace(/[\\/]/g, "-");
  try {
    const raw = await readFile(join(home, "agents", folder, agentId + ".json"), "utf8");
    const row = JSON.parse(raw);
    if (row.id !== agentId || row.workspaceId !== workspaceId || row.cwd !== ws.workspaceDirectory ||
        row.background || row.archivedAt || row.metadata?.["paseo-custom-title.internal"]) return null;
    return { cwd: ws.workspaceDirectory };
  } catch {
    return null;
  }
}
