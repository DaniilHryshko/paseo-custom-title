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
