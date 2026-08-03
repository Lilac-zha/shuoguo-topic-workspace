# 硕果 Topic Workspace

硕果把陌生主题、零散资料和多轮追问沉淀为一份可持续维护的专题档案。它不试图替代通用聊天模型，而是把一次次回答组织成可继续阅读、补充、应用和导出的知识成果。

> 作品定位：面向需要快速进入陌生领域、随后仍要回看和使用知识的学习者与创作者。

当前阶段以本地功能与内容质量验收为主，尚未推送或部署公开版本。

## 快速开始

需要 Node.js 22.5 或更高版本。

```powershell
Copy-Item .env.example .env
npm start
```

打开 `http://127.0.0.1:4173`。默认 `AI_PROVIDER=mock`，无需密钥即可跑通完整产品流程；使用 DeepSeek 时需要 Node.js 22.5+。

### 接入 DeepSeek

复制 `.env.example` 为 `.env`，并填写服务器端配置：

```env
AI_PROVIDER=deepseek
DEEPSEEK_API_KEY=你的真实Key
DEEPSEEK_BASE_URL=https://api.deepseek.com
DEEPSEEK_MODEL=deepseek-v4-flash
AI_REQUEST_TIMEOUT_MS=60000
```

真实 Key 只能保存在 `.env`，不得写入前端、`.env.example` 或提交到 Git。接入后，认知路径、详细节点、节点追问、实践成果和理解检验由 DeepSeek 生成；联网搜索与真实来源验证列入下一阶段。

## 核心体验与 AI 闭环

1. 用户输入主题、真实目的、基础和时间预算；
2. DeepSeek 生成一条 6 节点的目的导向认知路径；
3. 用户可先阅读专题导读，再按需生成节点深读，得到学习目标、关键结论、递进章节、框架、对比、术语、案例、误区、练习和行动清单；
4. 用户通过笔记、追问和理解检查反馈自己的状态，结果继续沉淀在专题中；
5. 系统把专题转化为行动清单、学习计划或可打印的 Markdown/HTML 档案。

没有外部资料时，界面会明确标注正文来自模型通用知识、尚未经过联网检索和来源核验，不生成虚假引用。

## 当前能力

- 创建并保存专题档案
- 生成目的导向的 6 节点认知路径
- 生成专题定位、阅读策略、路径逻辑和完成标准
- 按需生成并缓存分层节点解读
- 节点阅读、状态、笔记、资料和追问
- 将追问沉淀为当前节点内容或新分支
- 生成与目标匹配的实践成果
- 导出 Markdown、HTML 与打印版
- 3/7 天学习计划与轻量理解反馈
- 专题监控和节点级更新演示
- DeepSeek/OpenAI-compatible Provider 与无密钥 Mock Provider

## 技术栈

- 前端：原生 HTML、CSS、JavaScript，无构建步骤；
- 后端：Node.js HTTP API；
- 数据：Node.js 内置 SQLite，保存专题、节点、笔记、资料、追问和成果；
- AI：DeepSeek Chat Completions，严格 JSON 输出与一次格式修复重试；
- 导出：服务端生成 Markdown 与独立 HTML，可浏览器打印；
- 测试：Node.js Test Runner，覆盖 API、Provider 与持久化。

## 测试

```powershell
npm test
npm run smoke:deepseek
npm run smoke:deepseek:detail
```

最后一条命令会额外调用一次节点详细解读，用于部署前验证完整 AI 契约，因此耗时与 Token 消耗高于普通冒烟测试。

## 后续部署

`render.yaml` 与 [docs/DEPLOYMENT.md](./docs/DEPLOYMENT.md) 目前只是后续部署预案。待本地内容质量与完整流程确认后，再决定 GitHub 推送和公开部署方式。

此前生成的页面截图仅用于内部功能验收，不是最终提交素材；详见 [docs/SUBMISSION_ASSETS.md](./docs/SUBMISSION_ASSETS.md)。

产品边界、阶段规划和关键决策以 [PROJECT.md](./PROJECT.md) 为准。
