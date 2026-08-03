import test from "node:test";
import assert from "node:assert/strict";
import http from "node:http";
import { buildApplication } from "../src/server.mjs";

async function fixture() {
  const app = buildApplication({ databasePath:":memory:", aiProvider:"mock" });
  const server = http.createServer(app.handler);
  await new Promise(resolve => server.listen(0,"127.0.0.1",resolve));
  const base = `http://127.0.0.1:${server.address().port}`;
  const request = async (path, options={}) => {
    const response = await fetch(base+path, {
      ...options,
      headers:{ "content-type":"application/json", ...(options.headers??{}) },
      body:options.body ? JSON.stringify(options.body) : undefined
    });
    const type=response.headers.get("content-type")??"";
    const data=type.includes("json")?await response.json():await response.text();
    return { response, data };
  };
  return { app, server, request, close(){ server.close(); app.db.close(); } };
}

test("core dossier flow works end to end", async () => {
  const f = await fixture();
  try {
    const created = await f.request("/api/topics",{ method:"POST",body:{ title:"美妆内容制作",purpose:"做第一条视频",level:"beginner",timeBudget:20 } });
    assert.equal(created.response.status,201);
    assert.equal(created.data.nodes.length,7);
    const node=created.data.nodes[0];

    const detailed = await f.request(`/api/nodes/${node.id}/generate-content`,{ method:"POST",body:{} });
    assert.equal(detailed.response.status,200);
    assert.equal(detailed.data.nodes[0].content.detailStatus,"ready");
    assert.ok(detailed.data.nodes[0].content.sections.length >= 3);
    assert.ok(detailed.data.nodes[0].content.framework.steps.length >= 3);
    assert.ok(detailed.data.nodes[0].content.glossary.length >= 2);
    assert.ok(detailed.data.nodes[0].content.actionChecklist.length >= 3);
    assert.match(detailed.data.nodes[0].content.caveat,/未接入联网检索/);

    const overview = await f.request(`/api/topics/${created.data.id}/generate-overview`,{ method:"POST",body:{} });
    assert.equal(overview.response.status,200);
    assert.equal(overview.data.overview.detailStatus,"ready");
    assert.equal(overview.data.overview.pathLogic.length,created.data.nodes.length);

    const note = await f.request(`/api/nodes/${node.id}/notes`,{ method:"POST",body:{text:"用户笔记"} });
    assert.equal(note.data.nodes[0].notes.length,1);

    const question = await f.request(`/api/nodes/${node.id}/questions`,{ method:"POST",body:{question:"为什么要先明确目标？"} });
    assert.equal(question.response.status,201);
    const resolved = await f.request(`/api/questions/${question.data.questionId}/resolve`,{ method:"POST",body:{action:"save_current"} });
    assert.ok(resolved.data.nodes[0].notes.some(item=>item.kind==="insight"));

    const outcome = await f.request(`/api/topics/${created.data.id}/outcomes`,{method:"POST",body:{type:"checklist"}});
    assert.equal(outcome.data.type,"checklist");
  } finally { f.close(); }
});

test("extended learning, monitor and export routes work", async () => {
  const f = await fixture();
  try {
    const created=(await f.request("/api/topics",{method:"POST",body:{title:"AI Agent",purpose:"准备讨论",level:"beginner",timeBudget:20}})).data;
    const check=await f.request(`/api/nodes/${created.nodes[0].id}/understanding-check`,{method:"POST",body:{response:"我理解这一节点要求先明确任务边界，再结合具体用户场景验证价值、成本与限制，然后再决定是否继续深入。"}});
    assert.equal(check.data.result.level,"basic_understanding");
    const plan=await f.request(`/api/topics/${created.id}/learning-plan`,{method:"POST",body:{durationDays:3}});
    assert.equal(plan.data.content.days.length,3);
    const monitor=await f.request(`/api/topics/${created.id}/monitor/run`,{method:"POST",body:{}});
    assert.equal(monitor.data.content.updates.length,1);
    const exported=await f.request(`/api/topics/${created.id}/export?format=markdown`);
    assert.match(exported.data,/^# AI Agent/);
    assert.match(exported.data,/尚未绑定外部来源/);
  } finally { f.close(); }
});
