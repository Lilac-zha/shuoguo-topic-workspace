# API 概览

所有写入接口使用 JSON。错误返回 `{ "error": "..." }`。

| 方法 | 路径 | 作用 |
|---|---|---|
| GET | `/api/health` | 健康检查与 Provider 状态 |
| GET/POST | `/api/topics` | 列出/创建专题 |
| GET/PATCH/DELETE | `/api/topics/:id` | 读取、更新或删除专题 |
| POST | `/api/topics/:id/nodes` | 添加路径分支 |
| PATCH | `/api/nodes/:id` | 更新节点内容或状态 |
| POST | `/api/nodes/:id/generate-content` | 按需生成并保存节点的分层详细解读 |
| POST | `/api/nodes/:id/notes` | 添加笔记 |
| POST | `/api/nodes/:id/sources` | 添加资料 |
| POST | `/api/nodes/:id/questions` | 节点追问并生成沉淀建议 |
| POST | `/api/questions/:id/resolve` | 写入节点、新建分支或仅保留问答 |
| POST | `/api/topics/:id/outcomes` | 生成实践成果 |
| POST | `/api/nodes/:id/understanding-check` | 轻量理解反馈 |
| POST | `/api/topics/:id/learning-plan` | 生成 3/7 天继续路径 |
| POST | `/api/topics/:id/monitor/run` | 执行一次专题更新检查 |
| GET | `/api/topics/:id/export?format=markdown|html` | 导出专题 |
