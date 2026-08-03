import test from "node:test";
import assert from "node:assert/strict";
import { OpenAICompatibleProvider, createProvider, parseJsonContent } from "../src/services/provider.mjs";

test("deepseek provider uses dedicated configuration and JSON contract", async () => {
  const originalFetch = globalThis.fetch;
  let captured;
  globalThis.fetch = async (url, options) => {
    captured = { url, options, body:JSON.parse(options.body) };
    return new Response(JSON.stringify({
      model:"deepseek-v4-flash",
      choices:[{ message:{ content:JSON.stringify({
        answer:"先明确用户要完成的真实任务。",
        distilledInsight:"目标决定知识路径的边界和顺序。",
        recommendedAction:"save_current"
      }) } }],
      usage:{ prompt_tokens:20, completion_tokens:20, total_tokens:40 }
    }), { status:200, headers:{ "content-type":"application/json" } });
  };

  try {
    const provider = createProvider({
      aiProvider:"deepseek",
      aiApiBaseUrl:"https://api.deepseek.com",
      aiApiKey:"test-key",
      aiModel:"deepseek-v4-flash",
      aiRequestTimeoutMs:1_000
    });
    const result = await provider.answerQuestion({
      topic:{ title:"AI Agent", purpose:"准备讨论" },
      node:{ title:"问题边界" },
      question:"为什么先明确边界？"
    });

    assert.equal(provider.name,"deepseek");
    assert.equal(captured.url,"https://api.deepseek.com/chat/completions");
    assert.equal(captured.body.model,"deepseek-v4-flash");
    assert.equal(captured.body.response_format.type,"json_object");
    assert.equal(captured.body.thinking.type,"disabled");
    assert.match(captured.options.headers.authorization,/^Bearer /);
    assert.equal(result.recommendedAction,"save_current");
    assert.equal(provider.lastUsage.total_tokens,40);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("JSON parser accepts fenced or prefixed model output", () => {
  const fence = String.fromCharCode(96).repeat(3);
  assert.deepEqual(parseJsonContent("说明文字\n" + fence + "json\n{\"ok\":true}\n" + fence), { ok:true });
  assert.deepEqual(parseJsonContent('结果如下：{"nodes":[1,2]} 请查收'), { nodes:[1,2] });
});

test("deepseek retries once when the first response is not valid JSON", async () => {
  const originalFetch = globalThis.fetch;
  let calls = 0;
  const nodes = Array.from({ length:5 }, (_, index) => ({
    title:"节点 " + (index + 1),
    summary:"摘要",
    groupName:"建立框架",
    content:{
      intro:"导言",
      sections:[{ title:"关键内容",body:"正文" }],
      example:"案例",
      misconception:"误区",
      nextStep:"下一步",
      checkPrompt:"请解释"
    }
  }));
  globalThis.fetch = async () => {
    calls += 1;
    const content = calls === 1 ? "这不是合法 JSON" : JSON.stringify({ nodes });
    return new Response(JSON.stringify({ choices:[{ message:{ content } }] }), {
      status:200,
      headers:{ "content-type":"application/json" }
    });
  };

  try {
    const provider = new OpenAICompatibleProvider({
      aiProvider:"deepseek",
      aiApiBaseUrl:"https://api.deepseek.com",
      aiApiKey:"test-key",
      aiModel:"deepseek-v4-flash",
      aiRequestTimeoutMs:1_000
    });
    const result = await provider.generatePath({
      title:"咖啡烘焙基础",
      purpose:"理解烘焙度与风味",
      level:"beginner",
      timeBudget:20
    });
    assert.equal(calls,2);
    assert.equal(result.length,5);
    assert.equal(result[0].title,"节点 1");
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("mock remains the safe default provider", () => {
  assert.equal(createProvider({ aiProvider:"mock" }).name,"mock");
});

test("mock node detail returns layered model-only content", async () => {
  const provider = createProvider({ aiProvider:"mock" });
  const content = await provider.generateNodeContent({
    topic:{ title:"视频制作", purpose:"完成第一条短视频" },
    node:{ title:"拍摄基础", summary:"理解画面、灯光和声音" }
  });
  assert.equal(content.detailStatus,"ready");
  assert.equal(content.evidenceMode,"model_only");
  assert.ok(content.sections.length >= 3);
  assert.ok(content.practice.length >= 2);
  assert.ok(content.framework.steps.length >= 3);
  assert.ok(content.glossary.length >= 2);
  assert.ok(content.furtherQuestions.length >= 2);
});
