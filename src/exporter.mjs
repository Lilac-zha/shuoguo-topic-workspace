const esc = value => String(value ?? "").replace(/[&<>"']/g, char => ({ "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#039;" })[char]);
const objectValue = value => typeof value === "string" ? { body:value } : (value ?? {});

export function topicToMarkdown(topic) {
  const lines = [
    `# ${topic.title}`, "",
    `> 目的：${topic.purpose}`, "",
    `基础：${topic.level}　时间预算：${topic.timeBudget} 分钟　更新：${topic.updatedAt}`, "",
  ];
  if (topic.overview) {
    lines.push("## 专题导读", "", topic.overview.positioning ?? "", "", topic.overview.overview ?? "", "");
    if (topic.overview.readingStrategy?.length) lines.push("### 使用方式", "", ...topic.overview.readingStrategy.map(item=>`- ${item}`), "");
    if (topic.overview.successCriteria?.length) lines.push("### 完成标准", "", ...topic.overview.successCriteria.map(item=>`- ${item}`), "");
  }
  lines.push("## 认知路径", "");
  for (const node of topic.nodes.filter(item => !item.parentId)) {
    lines.push(`- [${node.status === "understood" ? "x" : " "}] ${node.title}`);
    for (const child of topic.nodes.filter(item => item.parentId === node.id)) lines.push(`  - [${child.status === "understood" ? "x" : " "}] ${child.title}`);
  }
  for (const node of topic.nodes) {
    lines.push("", `## ${node.position + 1}. ${node.title}`, "", node.content.intro ?? node.summary, "");
    if (node.content.whyItMatters) lines.push("### 为什么重要", "", node.content.whyItMatters, "");
    if (node.content.learningGoals?.length) lines.push("### 本节目标", "", ...node.content.learningGoals.map(item => `- ${item}`), "");
    if (node.content.keyTakeaways?.length) lines.push("### 关键结论", "", ...node.content.keyTakeaways.map(item => `- ${item}`), "");
    for (const section of node.content.sections ?? []) {
      lines.push(`### ${section.title}`, "", section.body, "");
      if (section.bullets?.length) lines.push(...section.bullets.map(item => `- ${item}`), "");
      if (section.microExample) lines.push(`> 小例子：${section.microExample}`, "");
    }
    if (node.content.framework?.steps?.length) {
      lines.push(`### ${node.content.framework.title ?? "理解与行动框架"}`, "", node.content.framework.description ?? "", "");
      node.content.framework.steps.forEach((step,index)=>lines.push(`${index+1}. **${step.title}**：${step.description}${step.output?`（产出：${step.output}）`:""}`));
      lines.push("");
    }
    if (node.content.comparison?.columns?.length && node.content.comparison?.rows?.length) {
      lines.push(`### ${node.content.comparison.title ?? "比较"}`, "");
      lines.push(`| 维度 | ${node.content.comparison.columns.join(" | ")} |`, `| --- | ${node.content.comparison.columns.map(()=>"---").join(" | ")} |`);
      for (const row of node.content.comparison.rows) lines.push(`| ${row.label} | ${(row.values??[]).join(" | ")} |`);
      lines.push("");
    }
    if (node.content.glossary?.length) lines.push("### 关键术语", "", ...node.content.glossary.map(item=>`- **${item.term}**：${item.definition}`), "");
    if (node.content.example) {
      const example = objectValue(node.content.example);
      lines.push(`**${example.title ?? "案例"}**`, "", example.body ?? "", "");
      if (example.steps?.length) lines.push(...example.steps.map((item,index) => `${index + 1}. ${item}`), "");
    }
    if (node.content.misconception) {
      const misconception = objectValue(node.content.misconception);
      lines.push(`**${misconception.title ?? "常见误区"}**`, "", misconception.body ?? "", "");
      if (misconception.correction) lines.push(`更准确的做法：${misconception.correction}`, "");
    }
    if (node.content.practice?.length) {
      lines.push("### 练习", "");
      for (const item of node.content.practice) lines.push(`- **${item.title}**：${item.body}`);
      lines.push("");
    }
    if (node.content.actionChecklist?.length) lines.push("### 行动检查单", "", ...node.content.actionChecklist.map(item=>`- [ ] ${item}`), "");
    if (node.content.furtherQuestions?.length) lines.push("### 后续问题", "", ...node.content.furtherQuestions.map(item=>`- ${item}`), "");
    if (node.content.caveat) lines.push("### 内容边界", "", node.content.caveat, "");
    if (node.notes.length) {
      lines.push("### 我的笔记", "");
      for (const note of node.notes) lines.push(`- ${note.text}`);
      lines.push("");
    }
    if (node.sources.length) {
      lines.push("### 来源", "");
      for (const source of node.sources) lines.push(`- ${source.url ? `[${source.title}](${source.url})` : source.title}（${source.sourceType}）`);
    } else lines.push("### 来源状态", "", "本节点正文由 AI 基于通用知识整理，尚未绑定外部来源或完成联网核验。", "");
  }
  lines.push("", "---", "由硕果 Topic Workspace 导出。AI 整理内容不自动构成事实证据，请结合已绑定资料进行核验。", "");
  return lines.join("\n");
}

export function topicToHtml(topic) {
  const sections = topic.nodes.map(node => {
    const example = objectValue(node.content.example);
    const misconception = objectValue(node.content.misconception);
    return `
    <section>
      <div class="meta">节点 ${node.position + 1} · ${esc(node.groupName)} · ${esc(node.status)}</div>
      <h2>${esc(node.title)}</h2>
      <p class="lead">${esc(node.content.intro ?? node.summary)}</p>
      ${node.content.whyItMatters ? `<aside><b>为什么重要</b><p>${esc(node.content.whyItMatters)}</p></aside>` : ""}
      ${node.content.learningGoals?.length ? `<h3>本节目标</h3><ul>${node.content.learningGoals.map(item=>`<li>${esc(item)}</li>`).join("")}</ul>` : ""}
      ${node.content.keyTakeaways?.length ? `<h3>关键结论</h3><ul>${node.content.keyTakeaways.map(item=>`<li>${esc(item)}</li>`).join("")}</ul>` : ""}
      ${(node.content.sections ?? []).map(item => `<h3>${esc(item.title)}</h3><p>${esc(item.body)}</p>${item.bullets?.length?`<ul>${item.bullets.map(point=>`<li>${esc(point)}</li>`).join("")}</ul>`:""}${item.microExample?`<p class="micro"><b>小例子：</b>${esc(item.microExample)}</p>`:""}`).join("")}
      ${node.content.framework?.steps?.length ? `<h3>${esc(node.content.framework.title ?? "理解与行动框架")}</h3><p>${esc(node.content.framework.description)}</p><ol>${node.content.framework.steps.map(step=>`<li><b>${esc(step.title)}</b>：${esc(step.description)}${step.output?` <small>产出：${esc(step.output)}</small>`:""}</li>`).join("")}</ol>` : ""}
      ${node.content.comparison?.columns?.length && node.content.comparison?.rows?.length ? `<h3>${esc(node.content.comparison.title ?? "比较")}</h3><table><thead><tr><th>维度</th>${node.content.comparison.columns.map(item=>`<th>${esc(item)}</th>`).join("")}</tr></thead><tbody>${node.content.comparison.rows.map(row=>`<tr><th>${esc(row.label)}</th>${node.content.comparison.columns.map((_,index)=>`<td>${esc(row.values?.[index] ?? "—")}</td>`).join("")}</tr>`).join("")}</tbody></table>` : ""}
      ${node.content.glossary?.length ? `<h3>关键术语</h3><dl>${node.content.glossary.map(item=>`<dt>${esc(item.term)}</dt><dd>${esc(item.definition)}</dd>`).join("")}</dl>` : ""}
      ${example.body ? `<aside><b>${esc(example.title ?? "案例")}</b><p>${esc(example.body)}</p>${example.steps?.length?`<ol>${example.steps.map(step=>`<li>${esc(step)}</li>`).join("")}</ol>`:""}</aside>` : ""}
      ${misconception.body ? `<aside class="warning"><b>${esc(misconception.title ?? "常见误区")}</b><p>${esc(misconception.body)}</p>${misconception.correction?`<p><strong>更准确的做法：</strong>${esc(misconception.correction)}</p>`:""}</aside>` : ""}
      ${node.content.practice?.length ? `<h3>练习</h3><ul>${node.content.practice.map(item=>`<li><b>${esc(item.title)}</b>：${esc(item.body)}</li>`).join("")}</ul>` : ""}
      ${node.content.actionChecklist?.length ? `<h3>行动检查单</h3><ul class="checklist">${node.content.actionChecklist.map(item=>`<li>□ ${esc(item)}</li>`).join("")}</ul>` : ""}
      ${node.content.furtherQuestions?.length ? `<h3>后续问题</h3><ul>${node.content.furtherQuestions.map(item=>`<li>${esc(item)}</li>`).join("")}</ul>` : ""}
      ${node.content.caveat ? `<aside class="evidence"><b>内容边界</b><p>${esc(node.content.caveat)}</p></aside>` : ""}
      ${node.notes.length ? `<h3>我的笔记</h3><ul>${node.notes.map(note => `<li>${esc(note.text)}</li>`).join("")}</ul>` : ""}
      ${node.sources.length ? `<h3>来源</h3><ol>${node.sources.map(source => `<li>${source.url ? `<a href="${esc(source.url)}">${esc(source.title)}</a>` : esc(source.title)} <small>${esc(source.sourceType)}</small></li>`).join("")}</ol>` : `<p class="source-state">本节点由 AI 基于通用知识整理，尚未绑定外部来源。</p>`}
    </section>`;
  }).join("");
  const overview = topic.overview ? `<section class="overview"><h2>专题导读</h2><p class="lead">${esc(topic.overview.positioning)}</p><p>${esc(topic.overview.overview)}</p>${topic.overview.readingStrategy?.length?`<h3>使用方式</h3><ol>${topic.overview.readingStrategy.map(item=>`<li>${esc(item)}</li>`).join("")}</ol>`:""}${topic.overview.successCriteria?.length?`<h3>完成标准</h3><ul>${topic.overview.successCriteria.map(item=>`<li>${esc(item)}</li>`).join("")}</ul>`:""}</section>` : "";
  return `<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>${esc(topic.title)} · 硕果专题档案</title><style>
    body{font-family:system-ui,"Microsoft YaHei",sans-serif;color:#18231f;max-width:820px;margin:0 auto;padding:56px 28px;line-height:1.75}
    h1,h2{font-family:Georgia,"Songti SC",serif}h1{font-size:44px;line-height:1.15;margin-bottom:10px}h2{font-size:28px;margin-top:48px;border-top:1px solid #dfe5e1;padding-top:26px}h3{margin-top:28px}
    .purpose{font-size:18px;color:#52605a}.meta,small{font-size:12px;color:#718078}.lead{font-size:17px}aside{border-left:3px solid #1f6b4f;background:#f1f6f2;padding:14px 18px;margin:18px 0}.warning{border-color:#c99a38;background:#fff9ec}.evidence,.source-state{font-size:13px;color:#65736c}.source-state{border:1px dashed #cbd5cf;padding:10px 12px}.micro{background:#f6f7f5;padding:9px 11px;font-size:13px}table{width:100%;border-collapse:collapse;font-size:13px}th,td{border:1px solid #dfe5e1;padding:8px;text-align:left}dt{font-weight:700;color:#1f6b4f}dd{margin:2px 0 10px}.checklist{list-style:none;padding:0}a{color:#1f6b4f}
    @media print{body{padding:0}h2{break-after:avoid}section{break-inside:avoid-page}}
  </style></head><body><div class="meta">硕果 · 专题认知档案</div><h1>${esc(topic.title)}</h1><p class="purpose">${esc(topic.purpose)}</p><p class="meta">${topic.nodes.length} 个节点 · 导出于 ${new Date().toLocaleString("zh-CN")}</p>${overview}${sections}</body></html>`;
}
