import http from "node:http";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { getConfig } from "./config.mjs";
import { createDatabase } from "./db.mjs";
import { TopicRepository } from "./repository.mjs";
import { createProvider } from "./services/provider.mjs";
import { TopicWorkflows } from "./services/workflows.mjs";
import { createApp } from "./app.mjs";

export function buildApplication(overrides = {}) {
  const config = getConfig(overrides);
  const db = createDatabase(config.databasePath);
  const repository = new TopicRepository(db);
  const provider = createProvider(config);
  const workflows = new TopicWorkflows(repository, provider);
  const handler = createApp({ repository, workflows, provider, publicDir:config.publicDir });
  return { config, db, repository, provider, workflows, handler };
}

const isDirectRun = process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1]);
if (isDirectRun) {
  const app = buildApplication();
  const server = http.createServer(app.handler);
  server.listen(app.config.port, app.config.host, () => {
    console.log(`硕果已启动：http://${app.config.host}:${app.config.port}`);
    console.log(`AI Provider：${app.provider.name}`);
  });
}
