import { mkdir, readFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

import { syncCursorPluginSkill } from "./lib/cursor-plugin-bundle.mjs";
import { checkOnly, ensureGeneratedFile } from "./lib/generated-file.mjs";

const check = checkOnly("Cursor plugin skill");
const root = join(dirname(fileURLToPath(import.meta.url)), "..");
await syncCursorPluginSkill({ root, check });
await syncCursorPluginSkill({ root, check, outputSkills: "plugins/rea/skills" });

const portableRoot = join(root, "plugins/rea");
if (!check) await mkdir(portableRoot, { recursive: true });

const cursorManifest = JSON.parse(
  await readFile(join(root, ".cursor-plugin/plugin.json"), "utf8"),
);
delete cursorManifest.skills;
delete cursorManifest.logo;
const sourceMcp = JSON.parse(await readFile(join(root, "mcp.json"), "utf8"));
const portableMcp = {
  $schema: "https://agent-plugins.org/schemas/1.0.0/mcp.schema.json",
  mcpServers: { rea: { type: "stdio", ...sourceMcp.mcpServers.rea } },
};
const mcp = `${JSON.stringify(portableMcp, null, 2)}\n`;
const manifest = {
  $schema: "https://agent-plugins.org/schemas/1.0.0/plugin.schema.json",
  ...cursorManifest,
};
const files = {
  "plugin.json": `${JSON.stringify(manifest, null, 2)}\n`,
  "mcp.json": mcp,
  ".mcp.json": mcp,
  LICENSE: await readFile(join(root, "LICENSE"), "utf8"),
};
for (const [name, source] of Object.entries(files)) {
  await ensureGeneratedFile({
    path: join(portableRoot, name),
    source,
    check,
    generateCommand: "node scripts/generate-cursor-plugin-skill.mjs",
  });
}
