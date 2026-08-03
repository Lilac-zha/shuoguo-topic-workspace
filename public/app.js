const app = document.querySelector("#app");
const modal = document.querySelector("#modal");
const modalBody = document.querySelector("#modal-body");
const toastNode = document.querySelector("#toast");

const splashNode = document.querySelector("#brand-splash");
const splashSkip = splashNode?.querySelector(".splash-skip");
const introSeen = sessionStorage.getItem("shuoguo-intro-seen");

function dismissSplash() {
  if (!splashNode || splashNode.classList.contains("dismiss")) return;
  splashNode.classList.add("dismiss");
  sessionStorage.setItem("shuoguo-intro-seen", "1");
  setTimeout(() => splashNode.remove(), 600);
}

splashSkip?.addEventListener("click", dismissSplash);
setTimeout(dismissSplash, introSeen ? 720 : 2100);


const state = { topics:[], topic:null, nodeId:null, tab:"sources", loading:true, sideOpen:false, generatingNodeId:null };

const escapeHtml = value => String(value ?? "").replace(/[&<>"']/g, char => ({ "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#039;" })[char]);
const formatDate = value => new Intl.DateTimeFormat("zh-CN",{month:"short",day:"numeric"}).format(new Date(value));
const levelLabel = value => ({beginner:"零基础",intermediate:"有一定基础",advanced:"进阶"})[value] ?? value;

async function api(path, options={}) {
  const response = await fetch(path, {
    ...options,
    headers: { "content-type":"application/json", ...(options.headers??{}) },
    body: options.body && typeof options.body !== "string" ? JSON.stringify(options.body) : options.body
  });
  const type = response.headers.get("content-type") ?? "";
  const data = type.includes("json") ? await response.json() : await response.text();
  if (!response.ok) throw new Error(data.error ?? `请求失败：${response.status}`);
  return data;
}

function toast(message) {
  toastNode.textContent = message;
  toastNode.classList.add("show");
  clearTimeout(toast.timer);
  toast.timer = setTimeout(()=>toastNode.classList.remove("show"),2200);
}

function loading(label="正在整理专题…") {
  app.innerHTML = `<div class="loading"><div><img class="loading-mark" src="/assets/logo-mark.png" alt=""><p>${escapeHtml(label)}</p></div></div>`;
}

async function loadHome() {
  state.loading = true; loading("正在读取你的专题…");
  const data = await api("/api/topics");
  state.topics = data.topics;
  state.topic = null; state.loading = false;
  renderHome();
}

function renderHome() {
  app.innerHTML = `
    <header class="topbar">
      <div class="brand"><img class="brand-logo" src="/assets/logo-mark.png" alt=""><span class="brand-name">硕果</span><span class="brand-tagline">把探索沉淀为成果</span></div>
      <button class="btn primary" data-action="create">＋ 新建专题</button>
    </header>
    <main class="home">
      <section class="hero">
        <div>
          <div class="eyebrow">专题知识工作台</div>
          <h1>把探索，<br>沉淀为成果。</h1>
          <p>输入一个陌生主题和真实目的。硕果会把零散资料、追问与思考组织成一条可阅读、可继续、可应用的知识路径。</p>
          <div class="hero-actions"><button class="btn primary" data-action="create">开始一份专题</button><span class="hint">一句话开始，随探索持续生长</span></div>
        </div>
        <aside class="hero-companion" aria-label="硕果知识向导">
          <span class="companion-note">想了解什么？我们一起拆开看看。</span>
          <img class="hero-mascot" src="/assets/mascot.png" alt="硕果知识向导">
        </aside>
      </section>
      <div class="section-head"><div><div class="eyebrow">My dossiers</div><h2>我的专题</h2></div><span class="muted small">${state.topics.length} 份知识成果</span></div>
      <section class="topic-grid">
        ${state.topics.length ? state.topics.map(topicCard).join("") : `<div class="empty"><div><p>从一个最近必须弄懂的问题开始。</p><button class="btn primary" data-action="create">创建第一份专题</button></div></div>`}
      </section>
    </main>`;
}
function topicCard(topic, index=0) {
  const percent = topic.nodeCount ? Math.round(topic.understoodCount/topic.nodeCount*100) : 0;
  return `<article class="topic-card" style="animation-delay:${Math.min(index*45,240)}ms" data-action="open-topic" data-id="${topic.id}">
    <div class="eyebrow">${escapeHtml(levelLabel(topic.level))} · ${topic.timeBudget} 分钟</div>
    <h3>${escapeHtml(topic.title)}</h3><p>${escapeHtml(topic.purpose)}</p>
    <div class="card-bottom"><div class="progress"><i style="width:${percent}%"></i></div><div class="small muted">${topic.understoodCount}/${topic.nodeCount} 个节点 · 更新于 ${formatDate(topic.updatedAt)}</div></div>
  </article>`;
}
function showCreate() {
  modalBody.innerHTML = `<form class="modal-inner" id="create-form">
    <div class="modal-brand"><img src="/assets/logo-mark.png" alt="">硕果 · 创建专题</div><h2>你现在想弄懂什么？</h2><p class="muted">只需主题和目的，其他选项已有默认值。</p>
    <div class="field"><label>主题</label><input name="title" required maxlength="100" placeholder="例如：美妆内容制作"></div>
    <div class="field" style="margin-top:12px"><label>我了解它是为了</label><textarea name="purpose" required maxlength="300" placeholder="例如：做出第一条入门视频"></textarea></div>
    <div class="modal-grid" style="margin-top:12px">
      <div class="field"><label>当前基础</label><select name="level"><option value="beginner">零基础</option><option value="intermediate">有一定基础</option><option value="advanced">进阶</option></select></div>
      <div class="field"><label>可用时间</label><select name="timeBudget"><option value="10">快速扫描 · 10 分钟</option><option value="20" selected>实用理解 · 20 分钟</option><option value="45">深入探索 · 45 分钟</option></select></div>
    </div>
    <div class="modal-actions"><button type="button" class="btn" data-action="close-modal">取消</button><button type="submit" class="btn primary">生成认知路径</button></div>
  </form>`;
  if (!modal.open) modal.showModal();
}

async function createTopic(form) {
  const button = form.querySelector('button[type="submit"]');
  if (!button) throw new Error("未找到创建按钮");
  button.disabled = true; button.textContent = "正在搭建认知路径…";
  const input = Object.fromEntries(new FormData(form));
  input.timeBudget = Number(input.timeBudget);
  try {
    const topic = await api("/api/topics",{method:"POST",body:input});
    modal.close(); state.topic=topic; state.nodeId=topic.nodes[0]?.id; renderWorkspace();
    toast("专题已创建并保存");
  } catch(error) { toast(error.message); button.disabled=false; button.textContent="生成认知路径"; }
}

async function openTopic(id) {
  loading("正在恢复你的认知路径…");
  state.topic = await api(`/api/topics/${id}`);
  state.nodeId = state.topic.lastVisitedNodeId ?? state.topic.nodes[0]?.id;
  renderWorkspace();
}

function currentNode() { return state.topic?.nodes.find(node=>node.id===state.nodeId) ?? state.topic?.nodes[0]; }

function groupedNodes() {
  const groups = [];
  for (const node of state.topic.nodes.filter(node=>!node.parentId)) {
    let group = groups.find(item=>item.name===node.groupName);
    if (!group) groups.push(group={name:node.groupName||"认知路径",nodes:[]});
    group.nodes.push(node);
    const children = state.topic.nodes.filter(child=>child.parentId===node.id);
    group.nodes.push(...children);
  }
  return groups;
}

function contentText(value) {
  if (typeof value === "string") return value;
  return value?.body ?? "";
}

function renderNodeContent(node) {
  const content = node.content ?? {};
  const detailed = content.detailStatus === "ready";
  const generating = state.generatingNodeId === node.id;
  if (!detailed) return `
    <div class="content-status">
      <div><span class="status-chip ai">AI 路径骨架</span><span class="status-chip neutral">未接入外部检索</span></div>
      <h2>先看清这一节要解决什么</h2>
      <p>${escapeHtml(content.learningGoals?.[0] ?? node.summary)}</p>
      ${content.whyItMatters?`<div class="why-block"><b>为什么此刻需要它</b><p>${escapeHtml(content.whyItMatters)}</p></div>`:""}
      <div class="outline-takeaway"><b>本节主干</b><span>${escapeHtml(content.keyTakeaways?.[0] ?? node.summary)}</span></div>
      ${content.keyQuestions?.length?`<div class="outline-questions"><b>带着这些问题进入</b><ul>${content.keyQuestions.map(item=>`<li>${escapeHtml(item)}</li>`).join("")}</ul></div>`:""}
      ${content.completionCriteria?`<p class="completion-line"><b>完成标准：</b>${escapeHtml(content.completionCriteria)}</p>`:""}
      <p class="small muted">详细解读会继续生成递进章节、关键结论、真实场景案例、常见误区和练习，并自动保存到当前专题。</p>
      <button class="btn primary generate-content" data-action="generate-node-content" ${generating?"disabled":""}>${generating?"正在生成详细解读…":"生成详细解读"}</button>
      ${generating?'<div class="generation-progress"><i></i></div><p class="small muted">DeepSeek 正在组织分层内容，通常需要几十秒，请保持此页面打开。</p>':""}
    </div>`;

  const example = typeof content.example === "object" ? content.example : { title:"放进真实场景", body:contentText(content.example), steps:[] };
  const misconception = typeof content.misconception === "object" ? content.misconception : { title:"常见误区", body:contentText(content.misconception), correction:"" };
  return `
    <div class="content-badges"><span class="status-chip ai">AI 分层整理</span><span class="status-chip neutral">${node.sources.length?`${node.sources.length} 份资料已绑定`:"模型知识 · 待资料核验"}</span></div>
    ${content.whyItMatters?`<section class="why-block detailed"><div class="eyebrow">Why it matters</div><h2>为什么这一节重要</h2><p>${escapeHtml(content.whyItMatters)}</p></section>`:""}
    ${content.learningGoals?.length?`<section class="learning-goals"><div class="eyebrow">读完这一节，你将能够</div><ol>${content.learningGoals.map(item=>`<li>${escapeHtml(item)}</li>`).join("")}</ol></section>`:""}
    ${content.keyTakeaways?.length?`<section><h2>先记住这些</h2><div class="takeaway-grid">${content.keyTakeaways.map((item,index)=>`<div class="takeaway-card"><span>0${index+1}</span><p>${escapeHtml(item)}</p></div>`).join("")}</div></section>`:""}
    ${(content.sections??[]).map(section=>`<section><h2>${escapeHtml(section.title)}</h2><p>${escapeHtml(section.body)}</p>${section.bullets?.length?`<ul class="section-bullets">${section.bullets.map(item=>`<li>${escapeHtml(item)}</li>`).join("")}</ul>`:""}${section.microExample?`<div class="micro-example"><b>小例子</b><span>${escapeHtml(section.microExample)}</span></div>`:""}</section>`).join("")}
    ${content.framework?.steps?.length?`<section><h2>${escapeHtml(content.framework.title || "理解与行动框架")}</h2><p>${escapeHtml(content.framework.description)}</p><div class="framework-steps">${content.framework.steps.map((step,index)=>`<div class="framework-step"><span>${index+1}</span><div><b>${escapeHtml(step.title)}</b><p>${escapeHtml(step.description)}</p>${step.output?`<small>产出：${escapeHtml(step.output)}</small>`:""}</div></div>`).join("")}</div></section>`:""}
    ${content.comparison?.columns?.length && content.comparison?.rows?.length?`<section><h2>${escapeHtml(content.comparison.title || "放在一起比较")}</h2><div class="comparison-wrap"><table class="comparison-table"><thead><tr><th>维度</th>${content.comparison.columns.map(item=>`<th>${escapeHtml(item)}</th>`).join("")}</tr></thead><tbody>${content.comparison.rows.map(row=>`<tr><th>${escapeHtml(row.label)}</th>${content.comparison.columns.map((_,index)=>`<td>${escapeHtml(row.values?.[index] ?? "—")}</td>`).join("")}</tr>`).join("")}</tbody></table></div></section>`:""}
    ${content.glossary?.length?`<section><h2>关键术语卡</h2><div class="glossary-grid">${content.glossary.map(item=>`<div class="glossary-card"><b>${escapeHtml(item.term)}</b><p>${escapeHtml(item.definition)}</p></div>`).join("")}</div></section>`:""}
    ${example.body?`<div class="callout"><b>${escapeHtml(example.title || "放进真实场景")}</b><p>${escapeHtml(example.body)}</p>${example.steps?.length?`<ol class="example-steps">${example.steps.map(item=>`<li>${escapeHtml(item)}</li>`).join("")}</ol>`:""}</div>`:""}
    ${misconception.body?`<div class="callout warn"><b>${escapeHtml(misconception.title || "常见误区")}</b><p>${escapeHtml(misconception.body)}</p>${misconception.correction?`<p><strong>更准确的做法：</strong>${escapeHtml(misconception.correction)}</p>`:""}</div>`:""}
    ${content.practice?.length?`<section><h2>现在就试一下</h2><div class="practice-grid">${content.practice.map(item=>`<div class="practice-card"><b>${escapeHtml(item.title)}</b><p>${escapeHtml(item.body)}</p></div>`).join("")}</div></section>`:""}
    ${content.actionChecklist?.length?`<section><h2>行动检查单</h2><ul class="action-checklist">${content.actionChecklist.map(item=>`<li><span>□</span>${escapeHtml(item)}</li>`).join("")}</ul></section>`:""}
    ${content.furtherQuestions?.length?`<section><h2>还可以继续问</h2><div class="question-prompts">${content.furtherQuestions.map(item=>`<button type="button" data-action="use-question" data-question="${escapeHtml(item)}">${escapeHtml(item)}</button>`).join("")}</div></section>`:""}
    ${content.caveat?`<div class="evidence-notice"><b>内容边界</b><p>${escapeHtml(content.caveat)}</p></div>`:""}
    <section><h2>下一步</h2><p>${escapeHtml(content.nextStep ?? "继续展开或补充资料。")}</p></section>`;
}

function renderWorkspace() {
  const node = currentNode();
  if (!node) return renderHome();
  app.innerHTML = `
    <div class="workspace">
      <header class="workspace-head">
        <div class="workspace-brand"><img src="/assets/logo-mark.png" alt=""><button class="btn ghost sm" data-action="home">← 返回专题</button></div>
        <div class="workspace-title">${escapeHtml(state.topic.title)} <span class="muted small">· ${escapeHtml(state.topic.purpose)}</span></div>
        <div class="workspace-actions">
          <button class="btn sm" data-action="topic-overview">专题导读</button>
          <button class="btn sm" data-action="generate-outcome">生成成果</button>
          <button class="btn sm" data-action="export-menu">导出</button>
          <button class="btn sm" data-action="toggle-side">资料</button>
        </div>
      </header>
      <main class="workspace-main">
        <aside class="path-pane">
          <div class="path-summary"><div class="eyebrow">Knowledge path</div><h2>${escapeHtml(state.topic.title)}</h2><div class="small muted">${state.topic.nodes.length} 个节点 · ${state.topic.nodes.filter(n=>n.status==="understood").length} 个已理解</div></div>
          ${groupedNodes().map(group=>`<div class="path-group">${escapeHtml(group.name)}</div>${group.nodes.map(pathNode).join("")}`).join("")}
          <div class="action-row" style="padding:14px 8px"><button class="btn sm" data-action="learning-plan">生成学习计划</button><button class="btn sm" data-action="monitor">检查更新</button></div>
        </aside>
        <article class="reader">
          <div class="reading-meta"><span>节点 ${node.position+1}</span><span>·</span><span>${escapeHtml(node.groupName)}</span><span>·</span><span>约 ${Number(node.content?.readingMinutes)||2} 分钟</span></div>
          <h1>${escapeHtml(node.title)}</h1>
          <p class="lead">${escapeHtml(node.content.intro ?? node.summary)}</p>
          ${renderNodeContent(node)}
          <div class="reader-footer">
            <button class="btn" data-action="understanding-check">检查我的理解</button>
            <button class="btn primary" data-action="toggle-understood">${node.status==="understood"?"标记为待复习":"我已理解，继续 →"}</button>
          </div>
        </article>
        <aside class="side-pane ${state.sideOpen?"open":""}">
          <div class="tabs"><button class="tab ${state.tab==="sources"?"active":""}" data-tab="sources">外部资料 ${node.sources.length}</button><button class="tab ${state.tab==="notes"?"active":""}" data-tab="notes">笔记 ${node.notes.length}</button><button class="tab ${state.tab==="questions"?"active":""}" data-tab="questions">追问 ${node.questions.length}</button></div>
          ${renderSide(node)}
        </aside>
      </main>
    </div>`;
}

function pathNode(node) {
  return `<button class="path-node ${node.id===state.nodeId?"active":""} ${node.status==="understood"?"understood":""} ${node.parentId?"child":""}" data-action="open-node" data-id="${node.id}">
    <span class="node-dot">${node.status==="understood"?"✓":node.parentId?"↳":node.position+1}</span><span>${escapeHtml(node.title)}</span>
  </button>`;
}

function renderSide(node) {
  if (state.tab==="notes") return `
    <div class="panel-title"><h3>我的笔记</h3></div>
    ${node.notes.length ? node.notes.map(note=>`<div class="note"><div>${escapeHtml(note.text)}</div><div class="action-row"><button class="btn sm ghost" data-action="delete-note" data-id="${note.id}">删除</button></div></div>`).join("") : '<p class="small muted">还没有笔记。写下自己的判断，专题才会真正变成你的。</p>'}
    <form class="inline-form" id="note-form"><div class="field"><textarea name="text" required placeholder="记录你的理解、例子或疑问…"></textarea></div><button class="btn primary sm">保存笔记</button></form>`;
  if (state.tab==="questions") return `
    <div class="panel-title"><h3>节点追问</h3></div>
    ${node.questions.map(questionCard).join("")}
    <form class="inline-form" id="question-form"><div class="field"><textarea name="question" required placeholder="针对当前节点继续追问…"></textarea></div><button class="btn primary sm">提问并尝试沉淀</button></form>`;
  return `
    <div class="panel-title"><h3>节点资料</h3></div>
    ${node.sources.length?"":`<div class="evidence-empty"><b>当前还没有外部资料</b><p>正文由 AI 基于通用知识整理，尚未经过联网检索或来源核验。你可以手动加入官方文档、文章或自己的材料。</p></div>`}
    ${node.sources.map(source=>`<div class="side-card"><div style="display:flex;justify-content:space-between;gap:8px"><b>${escapeHtml(source.title)}</b><span class="source-type">${escapeHtml(source.sourceType)}</span></div><p>${escapeHtml(source.excerpt)}</p>${source.url? `<a href="${escapeHtml(source.url)}" target="_blank" rel="noreferrer">打开来源 ↗</a>`:""}<div class="action-row"><button class="btn sm ghost danger" data-action="delete-source" data-id="${source.id}">移除</button></div></div>`).join("")}
    <details><summary class="btn sm">＋ 添加资料</summary><form class="inline-form" id="source-form"><div class="field"><input name="title" required placeholder="资料标题"></div><div class="field"><input name="url" type="url" placeholder="链接（可选）"></div><div class="field"><textarea name="excerpt" placeholder="为什么这份资料有用？"></textarea></div><button class="btn primary sm">保存资料</button></form></details>`;
}

function questionCard(q) {
  return `<div class="question"><b>Q · ${escapeHtml(q.question)}</b><div class="answer">${escapeHtml(q.answer)}</div>
    ${q.status==="pending"?`<div class="callout" style="margin:8px 0;padding:9px"><b>建议沉淀</b><p class="small">${escapeHtml(q.distilledInsight)}</p></div><div class="action-row"><button class="btn sm primary" data-action="resolve-question" data-id="${q.id}" data-resolution="save_current">写入当前节点</button><button class="btn sm" data-action="resolve-question" data-id="${q.id}" data-resolution="new_branch">新建分支</button><button class="btn sm ghost" data-action="resolve-question" data-id="${q.id}" data-resolution="discard">仅保留问答</button></div>`:`<div class="small muted">已处理：${escapeHtml(q.status)}</div>`}
  </div>`;
}

async function refreshTopic(topicId=state.topic.id) {
  state.topic = await api(`/api/topics/${topicId}`);
  if (!state.topic.nodes.some(n=>n.id===state.nodeId)) state.nodeId=state.topic.nodes[0]?.id;
  renderWorkspace();
}

async function generateNodeContent() {
  const node = currentNode();
  if (!node || state.generatingNodeId) return;
  state.generatingNodeId = node.id;
  renderWorkspace();
  try {
    state.topic = await api(`/api/nodes/${node.id}/generate-content`, { method:"POST", body:{} });
    toast("详细解读已生成并保存");
  } finally {
    state.generatingNodeId = null;
    renderWorkspace();
  }
}

function showOutcome(outcome) {
  modalBody.innerHTML = `<div class="modal-inner"><div class="modal-brand"><img src="/assets/logo-mark.png" alt="">硕果 · 实践成果</div><h2>${escapeHtml(outcome.title)}</h2><p class="muted">${escapeHtml(outcome.content.introduction??"")}</p><ul class="outcome-list">${(outcome.content.items??[]).map(item=>`<li><input type="checkbox"><span>${escapeHtml(item.label)}</span></li>`).join("")}</ul><div class="modal-actions"><button class="btn" data-action="close-modal">关闭</button><button class="btn primary" onclick="window.print()">打印</button></div></div>`;
  modal.showModal();
}

function renderTopicOverview(overview) {
  modalBody.innerHTML = `<div class="modal-inner overview-modal"><div class="modal-brand"><img src="/assets/logo-mark.png" alt="">硕果 · 专题导读</div><h2>${escapeHtml(state.topic.title)}</h2><p class="overview-positioning">${escapeHtml(overview.positioning)}</p><div class="overview-copy">${escapeHtml(overview.overview)}</div>
    ${overview.readingStrategy?.length?`<h3>怎么使用这份专题</h3><ol class="overview-list">${overview.readingStrategy.map(item=>`<li>${escapeHtml(item)}</li>`).join("")}</ol>`:""}
    ${overview.pathLogic?.length?`<h3>这条路径为什么这样安排</h3><div class="overview-path">${overview.pathLogic.map((item,index)=>`<div><span>${index+1}</span><section><b>${escapeHtml(item.title)}</b><p>${escapeHtml(item.role)}</p>${item.connection?`<small>${escapeHtml(item.connection)}</small>`:""}</section></div>`).join("")}</div>`:""}
    ${overview.successCriteria?.length?`<h3>完成后应该获得什么</h3><ul class="success-list">${overview.successCriteria.map(item=>`<li>✓ ${escapeHtml(item)}</li>`).join("")}</ul>`:""}
    <div class="evidence-notice"><b>导读边界</b><p>${escapeHtml(overview.caveat)}</p></div><div class="modal-actions"><button class="btn" data-action="close-modal">关闭</button><button class="btn primary" data-action="regenerate-overview">重新生成</button></div></div>`;
}

async function showTopicOverview(force=false) {
  modalBody.innerHTML = `<div class="modal-inner modal-loading"><img src="/assets/logo-mark.png" alt=""><h2>正在组织专题导读…</h2><p class="muted">AI 会解释整条路径的边界、阅读方式和节点关系。</p><div class="generation-progress"><i></i></div><div class="modal-actions"><button class="btn" data-action="close-modal">取消</button></div></div>`;
  modal.showModal();
  if (!state.topic.overview || force) {
    state.topic = await api(`/api/topics/${state.topic.id}/generate-overview`, { method:"POST", body:{ force } });
  }
  renderTopicOverview(state.topic.overview);
}

function showExport() {
  modalBody.innerHTML = `<div class="modal-inner"><div class="modal-brand"><img src="/assets/logo-mark.png" alt="">硕果 · 导出成果</div><h2>导出专题档案</h2><p class="muted">Markdown 适合继续编辑，HTML 适合分享和浏览，打印版适合纸面阅读与批注。</p><div class="action-row"><a class="btn primary" href="/api/topics/${state.topic.id}/export?format=markdown">下载 Markdown</a><a class="btn" href="/api/topics/${state.topic.id}/export?format=html">下载 HTML</a><button class="btn" data-action="print">打印当前节点</button></div><div class="modal-actions"><button class="btn" data-action="close-modal">关闭</button></div></div>`;
  modal.showModal();
}

document.addEventListener("click", async event => {
  const target = event.target.closest("[data-action],[data-tab]");
  if (!target) return;
  if (target.dataset.tab) { state.tab=target.dataset.tab; renderWorkspace(); return; }
  const action = target.dataset.action;
  try {
    if (action==="create") showCreate();
    if (action==="close-modal") modal.close();
    if (action==="home") await loadHome();
    if (action==="open-topic") await openTopic(target.dataset.id);
    if (action==="open-node") {
      state.nodeId=target.dataset.id;
      state.topic=await api(`/api/topics/${state.topic.id}`,{method:"PATCH",body:{lastVisitedNodeId:state.nodeId}});
      renderWorkspace();
    }
    if (action==="toggle-side") { state.sideOpen=!state.sideOpen; renderWorkspace(); }
    if (action==="generate-node-content") await generateNodeContent();
    if (action==="topic-overview") await showTopicOverview(false);
    if (action==="regenerate-overview") await showTopicOverview(true);
    if (action==="use-question") {
      state.tab="questions"; state.sideOpen=true; renderWorkspace();
      const field=document.querySelector('#question-form textarea[name="question"]');
      if (field) { field.value=target.dataset.question??""; field.focus(); }
    }
    if (action==="toggle-understood") {
      const node=currentNode();
      state.topic=await api(`/api/nodes/${node.id}`,{method:"PATCH",body:{status:node.status==="understood"?"needs_review":"understood"}});
      if (node.status!=="understood") {
        const currentIndex=state.topic.nodes.findIndex(n=>n.id===node.id);
        state.nodeId=state.topic.nodes[currentIndex+1]?.id??node.id;
      }
      renderWorkspace();
    }
    if (action==="delete-note") { await api(`/api/notes/${target.dataset.id}`,{method:"DELETE"}); await refreshTopic(); }
    if (action==="delete-source") { await api(`/api/sources/${target.dataset.id}`,{method:"DELETE"}); await refreshTopic(); }
    if (action==="resolve-question") {
      state.topic=await api(`/api/questions/${target.dataset.id}/resolve`,{method:"POST",body:{action:target.dataset.resolution}});
      renderWorkspace(); toast("追问已沉淀到专题");
    }
    if (action==="generate-outcome") { const outcome=await api(`/api/topics/${state.topic.id}/outcomes`,{method:"POST",body:{type:"checklist"}}); showOutcome(outcome); }
    if (action==="export-menu") showExport();
    if (action==="print") { modal.close(); window.print(); }
    if (action==="understanding-check") showUnderstanding();
    if (action==="learning-plan") await createLearningPlan();
    if (action==="monitor") await runMonitor();
  } catch(error) { toast(error.message); }
});

document.addEventListener("submit", async event => {
  event.preventDefault();
  const form=event.target;
  try {
    if (form.id==="create-form") return createTopic(form);
    if (form.id==="note-form") {
      await api(`/api/nodes/${state.nodeId}/notes`,{method:"POST",body:Object.fromEntries(new FormData(form))});
      await refreshTopic(); toast("笔记已保存");
    }
    if (form.id==="source-form") {
      await api(`/api/nodes/${state.nodeId}/sources`,{method:"POST",body:{...Object.fromEntries(new FormData(form)),sourceType:"user"}});
      await refreshTopic(); toast("资料已加入节点");
    }
    if (form.id==="question-form") {
      const result=await api(`/api/nodes/${state.nodeId}/questions`,{method:"POST",body:Object.fromEntries(new FormData(form))});
      state.topic=result.topic; renderWorkspace(); toast("回答已生成，请选择如何沉淀");
    }
    if (form.id==="understanding-form") await submitUnderstanding(form);
  } catch(error) { toast(error.message); }
});

function showUnderstanding() {
  const node=currentNode();
  modalBody.innerHTML=`<form class="modal-inner" id="understanding-form"><div class="modal-brand"><img src="/assets/logo-mark.png" alt="">硕果 · 理解检查</div><h2>用自己的话说一遍</h2><p>${escapeHtml(node.content.checkPrompt??"这个节点与你的目标有什么关系？")}</p><div class="field"><textarea name="response" required minlength="8" placeholder="不需要标准答案，写下你现在的理解…"></textarea></div><div class="modal-actions"><button type="button" class="btn" data-action="close-modal">取消</button><button class="btn primary">获得反馈</button></div></form>`;
  modal.showModal();
}

async function submitUnderstanding(form) {
  const result=await api(`/api/nodes/${state.nodeId}/understanding-check`,{method:"POST",body:Object.fromEntries(new FormData(form))});
  state.topic=result.topic;
  modalBody.innerHTML=`<div class="modal-inner"><div class="eyebrow">Feedback</div><h2>${result.result.level==="basic_understanding"?"可以继续":"再补充一步"}</h2><p>${escapeHtml(result.result.feedback)}</p><div class="callout"><b>继续想一想</b><p>${escapeHtml(result.result.followUp)}</p></div><div class="modal-actions"><button class="btn primary" data-action="close-modal">知道了</button></div></div>`;
}

async function createLearningPlan() {
  const result=await api(`/api/topics/${state.topic.id}/learning-plan`,{method:"POST",body:{durationDays:3}});
  modalBody.innerHTML=`<div class="modal-inner"><div class="eyebrow">Learning demo</div><h2>${escapeHtml(result.title)}</h2><ul class="outcome-list">${result.content.days.map(day=>`<li><b>Day ${day.day}</b><span>${day.tasks.map(t=>escapeHtml(t.title)).join("、")}</span></li>`).join("")}</ul><div class="modal-actions"><button class="btn primary" data-action="close-modal">关闭</button></div></div>`;
  modal.showModal();
}

async function runMonitor() {
  const result=await api(`/api/topics/${state.topic.id}/monitor/run`,{method:"POST",body:{}});
  modalBody.innerHTML=`<div class="modal-inner"><div class="eyebrow">Monitor demo</div><h2>专题更新检查</h2><p class="muted">${escapeHtml(result.content.summary)}</p>${result.content.updates.map(item=>`<div class="side-card"><b>${escapeHtml(item.headline)}</b><p>映射节点：${escapeHtml(item.nodeTitle)} · ${escapeHtml(item.changeType)}</p><p>${escapeHtml(item.detail)}</p></div>`).join("")}<div class="modal-actions"><button class="btn primary" data-action="close-modal">关闭</button></div></div>`;
  modal.showModal();
}

modal.addEventListener("click",event=>{ if(event.target===modal) modal.close(); });
loadHome().catch(error=>{ app.innerHTML=`<div class="loading"><div><h2>无法启动硕果</h2><p>${escapeHtml(error.message)}</p><p class="muted">请确认后端服务已经启动。</p></div></div>`; });
