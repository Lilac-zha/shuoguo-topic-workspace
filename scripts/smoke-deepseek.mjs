import { getConfig } from "../src/config.mjs";
import { createProvider } from "../src/services/provider.mjs";

const config = getConfig();

if (config.aiProvider !== "deepseek") {
  console.error(`当前 AI_PROVIDER=${config.aiProvider}，请在 .env 中改为 deepseek。`);
  process.exitCode = 1;
} else if (!config.aiApiKey) {
  console.error("未读取到 DEEPSEEK_API_KEY，请检查 .env。");
  process.exitCode = 1;
} else {
  const provider = createProvider(config);
  const startedAt = Date.now();

  console.log(`正在测试 ${provider.name} / ${config.aiModel} ...`);

  try {
    const result = await provider.generatePath({
      title: "咖啡烘焙基础",
      purpose: "在 30 分钟内理解烘焙度如何影响咖啡风味",
      level: "beginner",
      timeBudget: 20
    });

    if (!Array.isArray(result) || result.length < 3) {
      throw new Error("模型调用成功，但认知路径返回结构无效");
    }

    console.log("DeepSeek 调用成功。");
    console.log(`耗时：${Date.now() - startedAt} ms`);
    console.log(`生成节点：${result.map((node) => node.title).join(" → ")}`);
    if (process.argv.includes("--detail")) {
      const node = result[0];
      const detailStartedAt = Date.now();
      const content = await provider.generateNodeContent({
        topic:{
          title:"咖啡烘焙基础",
          purpose:"在 30 分钟内理解烘焙度如何影响咖啡风味",
          level:"beginner",
          timeBudget:20,
          path:result.map(item=>({ title:item.title,summary:item.summary,groupName:item.groupName }))
        },
        node:{ title:node.title,summary:node.summary,groupName:node.groupName,position:0 }
      });
      if (content.detailStatus !== "ready" || content.sections.length < 3) {
        throw new Error("节点详细解读返回结构无效");
      }
      console.log(`详细解读成功：${content.sections.length} 个章节，约 ${content.readingMinutes} 分钟阅读`);
      console.log(`详细解读耗时：${Date.now() - detailStartedAt} ms`);
    }
    if (provider.lastUsage) console.log(`Token 用量：${JSON.stringify(provider.lastUsage)}`);
  } catch (error) {
    console.error(`DeepSeek 调用失败：${error.message}`);
    if (provider.lastResponseMeta?.length) {
      console.error("响应诊断（不含 API Key）：");
      console.error(JSON.stringify(provider.lastResponseMeta, null, 2));
    }
    process.exitCode = 1;
  }
}
