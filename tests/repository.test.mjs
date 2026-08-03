import test from "node:test";
import assert from "node:assert/strict";
import { createDatabase } from "../src/db.mjs";
import { TopicRepository } from "../src/repository.mjs";

test("repository persists a complete topic structure", () => {
  const db = createDatabase(":memory:");
  const repository = new TopicRepository(db);
  const topic = repository.createTopicWithNodes(
    { title:"测试主题", purpose:"验证持久化", level:"beginner", timeBudget:15 },
    [{ title:"节点一", summary:"摘要", content:{intro:"内容"}, sources:[{title:"用户资料",sourceType:"user"}] }]
  );
  assert.equal(topic.nodes.length, 1);
  assert.equal(topic.nodes[0].sources.length, 1);

  const updated = repository.addNote(topic.nodes[0].id, { text:"我的理解" });
  assert.equal(updated.nodes[0].notes[0].text, "我的理解");

  const reloaded = repository.getTopic(topic.id);
  assert.equal(reloaded.title, "测试主题");
  const withOverview = repository.updateTopic(topic.id, { overview:{ detailStatus:"ready",overview:"导读" } });
  assert.equal(withOverview.overview.overview,"导读");
  assert.equal(repository.listTopics()[0].nodeCount, 1);
  db.close();
});
