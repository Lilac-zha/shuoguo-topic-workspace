import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

function loadDotEnv() {
  const envPath = path.join(rootDir, ".env");
  if (!fs.existsSync(envPath)) return;
  for (const line of fs.readFileSync(envPath, "utf8").split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#") || !trimmed.includes("=")) continue;
    const [key, ...rest] = trimmed.split("=");
    if (!(key in process.env)) process.env[key] = rest.join("=").trim().replace(/^['"]|['"]$/g, "");
  }
}

export function getConfig(overrides = {}) {
  loadDotEnv();
  const rawDatabasePath = overrides.databasePath ?? process.env.DATABASE_PATH ?? "./data/topicspace.db";
  return {
    rootDir,
    publicDir: path.join(rootDir, "public"),
    host: overrides.host ?? process.env.HOST ?? "127.0.0.1",
    port: Number(overrides.port ?? process.env.PORT ?? 4173),
    databasePath: rawDatabasePath === ":memory:" ? rawDatabasePath : path.resolve(rootDir, rawDatabasePath),
    aiProvider: overrides.aiProvider ?? process.env.AI_PROVIDER ?? "mock",
    aiApiBaseUrl: overrides.aiApiBaseUrl ?? process.env.DEEPSEEK_BASE_URL ?? process.env.AI_API_BASE_URL ?? "",
    aiApiKey: overrides.aiApiKey ?? process.env.DEEPSEEK_API_KEY ?? process.env.AI_API_KEY ?? "",
    aiModel: overrides.aiModel ?? process.env.DEEPSEEK_MODEL ?? process.env.AI_MODEL ?? "",
    aiRequestTimeoutMs: Number(overrides.aiRequestTimeoutMs ?? process.env.AI_REQUEST_TIMEOUT_MS ?? 60_000)
  };
}
