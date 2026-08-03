import fs from "node:fs/promises";
import path from "node:path";
import { topicToMarkdown, topicToHtml } from "./exporter.mjs";

const MIME = {
  ".html":"text/html; charset=utf-8", ".js":"text/javascript; charset=utf-8",
  ".css":"text/css; charset=utf-8", ".json":"application/json; charset=utf-8",
  ".svg":"image/svg+xml", ".ico":"image/x-icon"
};

async function body(req) {
  const chunks = [];
  let size = 0;
  for await (const chunk of req) {
    size += chunk.length;
    if (size > 1_000_000) throw Object.assign(new Error("请求体过大"), { statusCode: 413 });
    chunks.push(chunk);
  }
  if (!chunks.length) return {};
  try { return JSON.parse(Buffer.concat(chunks).toString("utf8")); }
  catch { throw Object.assign(new Error("JSON 格式无效"), { statusCode: 400 }); }
}

function send(res, status, data, headers = {}) {
  const isBuffer = Buffer.isBuffer(data);
  const payload = isBuffer ? data : typeof data === "string" ? data : JSON.stringify(data);
  res.writeHead(status, { "content-type": isBuffer ? "application/octet-stream" : "application/json; charset=utf-8", "cache-control":"no-store", ...headers });
  res.end(payload);
}

function routeMatch(pathname, expression) {
  const match = pathname.match(expression);
  return match ? match.slice(1).map(decodeURIComponent) : null;
}

export function createApp({ repository, workflows, provider, publicDir }) {
  return async function handler(req, res) {
    try {
      const url = new URL(req.url, "http://localhost");
      const pathname = url.pathname;
      const method = req.method ?? "GET";

      if (pathname === "/api/health" && method === "GET") {
        return send(res, 200, { ok:true, provider:provider.name, timestamp:new Date().toISOString() });
      }
      if (pathname === "/api/topics" && method === "GET") return send(res, 200, { topics:repository.listTopics() });
      if (pathname === "/api/topics" && method === "POST") return send(res, 201, await workflows.createTopic(await body(req)));

      let match = routeMatch(pathname, /^\/api\/topics\/([^/]+)$/);
      if (match && method === "GET") {
        const topic = repository.getTopic(match[0]);
        return topic ? send(res,200,topic) : send(res,404,{ error:"专题不存在" });
      }
      if (match && method === "PATCH") {
        const topic = repository.updateTopic(match[0], await body(req));
        return topic ? send(res,200,topic) : send(res,404,{ error:"专题不存在" });
      }
      if (match && method === "DELETE") {
        return repository.deleteTopic(match[0]) ? send(res,200,{ ok:true }) : send(res,404,{ error:"专题不存在" });
      }

      match = routeMatch(pathname, /^\/api\/topics\/([^/]+)\/nodes$/);
      if (match && method === "POST") {
        const topic = repository.addNode(match[0], await body(req));
        return topic ? send(res,201,topic) : send(res,404,{ error:"专题不存在" });
      }

      match = routeMatch(pathname, /^\/api\/topics\/([^/]+)\/generate-overview$/);
      if (match && method === "POST") {
        return send(res,200,await workflows.generateTopicOverview(match[0],await body(req)));
      }

      match = routeMatch(pathname, /^\/api\/nodes\/([^/]+)$/);
      if (match && method === "PATCH") {
        const topic = repository.updateNode(match[0], await body(req));
        return topic ? send(res,200,topic) : send(res,404,{ error:"节点不存在" });
      }

      match = routeMatch(pathname, /^\/api\/nodes\/([^/]+)\/generate-content$/);
      if (match && method === "POST") {
        return send(res,200,await workflows.generateNodeContent(match[0],await body(req)));
      }

      match = routeMatch(pathname, /^\/api\/nodes\/([^/]+)\/notes$/);
      if (match && method === "POST") {
        const input = await body(req);
        if (!String(input.text??"").trim()) return send(res,400,{ error:"笔记不能为空" });
        const topic = repository.addNote(match[0], input);
        return topic ? send(res,201,topic) : send(res,404,{ error:"节点不存在" });
      }
      match = routeMatch(pathname, /^\/api\/notes\/([^/]+)$/);
      if (match && method === "DELETE") return repository.deleteNote(match[0]) ? send(res,200,{ok:true}) : send(res,404,{error:"笔记不存在"});

      match = routeMatch(pathname, /^\/api\/nodes\/([^/]+)\/sources$/);
      if (match && method === "POST") {
        const input = await body(req);
        if (!String(input.title??"").trim()) return send(res,400,{ error:"资料标题不能为空" });
        const topic = repository.addSource(match[0], input);
        return topic ? send(res,201,topic) : send(res,404,{ error:"节点不存在" });
      }
      match = routeMatch(pathname, /^\/api\/sources\/([^/]+)$/);
      if (match && method === "DELETE") return repository.deleteSource(match[0]) ? send(res,200,{ok:true}) : send(res,404,{error:"资料不存在"});

      match = routeMatch(pathname, /^\/api\/nodes\/([^/]+)\/questions$/);
      if (match && method === "POST") return send(res,201,await workflows.askQuestion(match[0],await body(req)));

      match = routeMatch(pathname, /^\/api\/questions\/([^/]+)\/resolve$/);
      if (match && method === "POST") {
        const input = await body(req);
        const topic = repository.resolveQuestion(match[0], input.action ?? "save_current");
        return topic ? send(res,200,topic) : send(res,404,{ error:"追问不存在" });
      }

      match = routeMatch(pathname, /^\/api\/topics\/([^/]+)\/outcomes$/);
      if (match && method === "GET") return send(res,200,{ outcomes:repository.listOutcomes(match[0]) });
      if (match && method === "POST") return send(res,201,await workflows.createOutcome(match[0],await body(req)));


      match = routeMatch(pathname, /^\/api\/nodes\/([^/]+)\/understanding-check$/);
      if (match && method === "POST") return send(res,200,await workflows.checkUnderstanding(match[0],await body(req)));

      match = routeMatch(pathname, /^\/api\/topics\/([^/]+)\/learning-plan$/);
      if (match && method === "POST") return send(res,201,workflows.createLearningPlan(match[0],await body(req)));

      match = routeMatch(pathname, /^\/api\/topics\/([^/]+)\/monitor\/run$/);
      if (match && method === "POST") return send(res,201,await workflows.runMonitor(match[0]));

      match = routeMatch(pathname, /^\/api\/topics\/([^/]+)\/export$/);
      if (match && method === "GET") {
        const topic = repository.getTopic(match[0]);
        if (!topic) return send(res,404,{ error:"专题不存在" });
        const format = url.searchParams.get("format") === "html" ? "html" : "markdown";
        const content = format === "html" ? topicToHtml(topic) : topicToMarkdown(topic);
        const filename = encodeURIComponent(`${topic.title}.${format === "html" ? "html" : "md"}`);
        res.writeHead(200, {
          "content-type": format === "html" ? "text/html; charset=utf-8" : "text/markdown; charset=utf-8",
          "content-disposition": `attachment; filename*=UTF-8''${filename}`,
          "cache-control":"no-store"
        });
        return res.end(content);
      }

      if (pathname.startsWith("/api/")) return send(res,404,{ error:"接口不存在" });

      let relative = pathname === "/" ? "index.html" : pathname.replace(/^\/+/, "");
      const requested = path.resolve(publicDir, relative);
      if (!requested.startsWith(path.resolve(publicDir))) return send(res,403,{ error:"禁止访问" });
      try {
        const file = await fs.readFile(requested);
        res.writeHead(200, { "content-type": MIME[path.extname(requested)] ?? "application/octet-stream", "cache-control":"no-cache" });
        res.end(file);
      } catch {
        const file = await fs.readFile(path.join(publicDir, "index.html"));
        res.writeHead(200, { "content-type":MIME[".html"], "cache-control":"no-cache" });
        res.end(file);
      }
    } catch (error) {
      console.error(error);
      send(res, error.statusCode ?? 500, { error:error.statusCode ? error.message : "服务器内部错误", detail:process.env.NODE_ENV === "development" ? error.message : undefined });
    }
  };
}
