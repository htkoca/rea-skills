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
const json = (value) => `${JSON.stringify(value, null, 2)}\n`;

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
const mcp = json(portableMcp);
const compatibilityManifest = {
  ...cursorManifest,
  skills: "./skills",
  mcpServers: "./.mcp.json",
};
const codex = JSON.parse(
  await readFile(join(root, ".codex-plugin/plugin.json"), "utf8"),
);
delete codex.interface.composerIcon;
delete codex.interface.logo;
const manifest = {
  $schema: "https://agent-plugins.org/schemas/1.0.0/plugin.schema.json",
  ...cursorManifest,
  description: `${codex.interface.displayName}. ${cursorManifest.description}`,
  extensions: { "com.openai": { interface: codex.interface } },
};
const codexMcp = JSON.parse(
  await readFile(join(root, ".codex-plugin/mcp.json"), "utf8"),
);
const codexServer = {
  ...codexMcp.mcpServers.rea,
  ...sourceMcp.mcpServers.rea,
};
const files = {
  "plugin.json": json(manifest),
  "mcp.json": mcp,
  ".mcp.json": mcp,
  ".claude-plugin/plugin.json": json({
    ...compatibilityManifest,
    displayName: codex.interface.displayName,
  }),
  ".codex-plugin/plugin.json": json({
    ...compatibilityManifest,
    mcpServers: "./.codex-plugin/mcp.json",
    interface: codex.interface,
  }),
  ".codex-plugin/mcp.json": json({ mcpServers: { rea: codexServer } }),
  LICENSE: await readFile(join(root, "LICENSE"), "utf8"),
};
for (const [name, source] of Object.entries(files)) {
  const path = join(portableRoot, name);
  if (!check) await mkdir(dirname(path), { recursive: true });
  await ensureGeneratedFile({
    path,
    source,
    check,
    generateCommand: "node scripts/generate-cursor-plugin-skill.mjs",
  });
}
