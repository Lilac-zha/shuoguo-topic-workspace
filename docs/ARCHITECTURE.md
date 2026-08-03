# 技术架构

第一版采用单用户、本地优先架构。浏览器通过 REST API 连接 Node.js 服务，服务端管理工作流、导出和 AI Provider，SQLite 保存结构化专题数据。

```text
Browser UI → Node HTTP API → Workflow services → SQLite
                              └→ AI Provider (mock/external)
```

关键决策：零第三方运行依赖；SQLite 便于本地持久化；Provider 与产品逻辑隔离；Topic、Node、Source、Note、Question、Outcome 均为正式数据对象。
