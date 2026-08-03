import { randomUUID } from "node:crypto";

const now = () => new Date().toISOString();
const parse = (value, fallback = {}) => {
  try { return JSON.parse(value); } catch { return fallback; }
};

function mapTopic(row) {
  if (!row) return null;
  return {
    id: row.id,
    title: row.title,
    purpose: row.purpose,
    level: row.level,
    timeBudget: row.time_budget,
    status: row.status,
    lastVisitedNodeId: row.last_visited_node_id,
    overview: parse(row.overview_json, null),
    createdAt: row.created_at,
    updatedAt: row.updated_at
  };
}

function mapNode(row) {
  return {
    id: row.id,
    topicId: row.topic_id,
    parentId: row.parent_id,
    title: row.title,
    groupName: row.group_name,
    summary: row.summary,
    position: row.position,
    status: row.status,
    content: parse(row.content_json, {}),
    createdAt: row.created_at,
    updatedAt: row.updated_at
  };
}

export class TopicRepository {
  constructor(db) { this.db = db; }

  listTopics() {
    const rows = this.db.prepare(`
      SELECT t.*,
        COUNT(DISTINCT n.id) AS node_count,
        SUM(CASE WHEN n.status = 'understood' THEN 1 ELSE 0 END) AS understood_count
      FROM topics t LEFT JOIN nodes n ON n.topic_id = t.id
      GROUP BY t.id ORDER BY t.updated_at DESC
    `).all();
    return rows.map(row => ({
      ...mapTopic(row),
      nodeCount: Number(row.node_count ?? 0),
      understoodCount: Number(row.understood_count ?? 0)
    }));
  }

  createTopicWithNodes(input, pathNodes) {
    const topicId = randomUUID();
    const stamp = now();
    this.db.exec("BEGIN IMMEDIATE");
    try {
      this.db.prepare(`
        INSERT INTO topics (id,title,purpose,level,time_budget,status,created_at,updated_at)
        VALUES (?,?,?,?,?,'active',?,?)
      `).run(topicId, input.title, input.purpose, input.level, input.timeBudget, stamp, stamp);

      const insertNode = this.db.prepare(`
        INSERT INTO nodes (id,topic_id,parent_id,title,group_name,summary,position,status,content_json,created_at,updated_at)
        VALUES (?,?,?,?,?,?,?,'unread',?,?,?)
      `);
      const insertSource = this.db.prepare(`
        INSERT INTO sources (id,node_id,title,url,author,organization,published_at,accessed_at,source_type,excerpt,credibility,conflict_status,created_at)
        VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)
      `);

      const indexToId = new Map();
      pathNodes.forEach((node, index) => indexToId.set(index, randomUUID()));
      pathNodes.forEach((node, index) => {
        const nodeId = indexToId.get(index);
        const parentId = Number.isInteger(node.parentIndex) ? indexToId.get(node.parentIndex) : null;
        insertNode.run(nodeId, topicId, parentId, node.title, node.groupName ?? "", node.summary ?? "", index, JSON.stringify(node.content ?? {}), stamp, stamp);
        for (const source of node.sources ?? []) {
          insertSource.run(randomUUID(), nodeId, source.title, source.url ?? null, source.author ?? null,
            source.organization ?? null, source.publishedAt ?? null, source.accessedAt ?? stamp,
            source.sourceType ?? "generated_demo", source.excerpt ?? "", source.credibility ?? "unrated",
            source.conflictStatus ?? "none", stamp);
        }
      });
      this.db.exec("COMMIT");
      return this.getTopic(topicId);
    } catch (error) {
      this.db.exec("ROLLBACK");
      throw error;
    }
  }

  getTopic(id) {
    const topic = mapTopic(this.db.prepare("SELECT * FROM topics WHERE id = ?").get(id));
    if (!topic) return null;
    const nodes = this.db.prepare("SELECT * FROM nodes WHERE topic_id = ? ORDER BY position, created_at").all(id).map(mapNode);
    const sourceRows = this.db.prepare(`SELECT s.* FROM sources s JOIN nodes n ON n.id=s.node_id WHERE n.topic_id=? ORDER BY s.created_at`).all(id);
    const noteRows = this.db.prepare(`SELECT x.* FROM notes x JOIN nodes n ON n.id=x.node_id WHERE n.topic_id=? ORDER BY x.created_at`).all(id);
    const questionRows = this.db.prepare(`SELECT q.* FROM questions q JOIN nodes n ON n.id=q.node_id WHERE n.topic_id=? ORDER BY q.created_at`).all(id);
    const byNode = new Map(nodes.map(node => [node.id, node]));
    for (const node of nodes) Object.assign(node, { sources: [], notes: [], questions: [] });
    for (const row of sourceRows) byNode.get(row.node_id)?.sources.push({
      id: row.id, nodeId: row.node_id, title: row.title, url: row.url, author: row.author,
      organization: row.organization, publishedAt: row.published_at, accessedAt: row.accessed_at,
      sourceType: row.source_type, excerpt: row.excerpt, credibility: row.credibility,
      conflictStatus: row.conflict_status, createdAt: row.created_at
    });
    for (const row of noteRows) byNode.get(row.node_id)?.notes.push({
      id: row.id, nodeId: row.node_id, text: row.text, kind: row.kind, createdAt: row.created_at
    });
    for (const row of questionRows) byNode.get(row.node_id)?.questions.push({
      id: row.id, nodeId: row.node_id, question: row.question, answer: row.answer,
      distilledInsight: row.distilled_insight, recommendedAction: row.recommended_action,
      status: row.status, createdAt: row.created_at, resolvedAt: row.resolved_at
    });
    return { ...topic, nodes };
  }

  updateTopic(id, patch) {
    const current = this.getTopic(id);
    if (!current) return null;
    const value = {
      title: patch.title ?? current.title,
      purpose: patch.purpose ?? current.purpose,
      level: patch.level ?? current.level,
      timeBudget: patch.timeBudget ?? current.timeBudget,
      status: patch.status ?? current.status,
      lastVisitedNodeId: patch.lastVisitedNodeId ?? current.lastVisitedNodeId,
      overview: patch.overview ?? current.overview
    };
    this.db.prepare(`
      UPDATE topics SET title=?,purpose=?,level=?,time_budget=?,status=?,last_visited_node_id=?,overview_json=?,updated_at=? WHERE id=?
    `).run(value.title, value.purpose, value.level, value.timeBudget, value.status, value.lastVisitedNodeId, value.overview ? JSON.stringify(value.overview) : null, now(), id);
    return this.getTopic(id);
  }

  deleteTopic(id) {
    return this.db.prepare("DELETE FROM topics WHERE id=?").run(id).changes > 0;
  }

  getNode(id) {
    const row = this.db.prepare("SELECT * FROM nodes WHERE id=?").get(id);
    return row ? mapNode(row) : null;
  }

  updateNode(id, patch) {
    const node = this.getNode(id);
    if (!node) return null;
    const content = patch.content ? { ...node.content, ...patch.content } : node.content;
    this.db.prepare(`
      UPDATE nodes SET title=?,summary=?,status=?,content_json=?,updated_at=? WHERE id=?
    `).run(patch.title ?? node.title, patch.summary ?? node.summary, patch.status ?? node.status, JSON.stringify(content), now(), id);
    this.db.prepare("UPDATE topics SET updated_at=?,last_visited_node_id=? WHERE id=?").run(now(), id, node.topicId);
    return this.getTopic(node.topicId);
  }

  addNode(topicId, input) {
    const topic = this.getTopic(topicId);
    if (!topic) return null;
    const id = randomUUID();
    const stamp = now();
    const position = input.position ?? topic.nodes.length;
    this.db.prepare(`
      INSERT INTO nodes (id,topic_id,parent_id,title,group_name,summary,position,status,content_json,created_at,updated_at)
      VALUES (?,?,?,?,?,?,?,'unread',?,?,?)
    `).run(id, topicId, input.parentId ?? null, input.title, input.groupName ?? "深入分支",
      input.summary ?? "", position, JSON.stringify(input.content ?? {}), stamp, stamp);
    this.db.prepare("UPDATE topics SET updated_at=? WHERE id=?").run(stamp, topicId);
    return this.getTopic(topicId);
  }

  addNote(nodeId, input) {
    const node = this.getNode(nodeId);
    if (!node) return null;
    const id = randomUUID();
    this.db.prepare("INSERT INTO notes (id,node_id,text,kind,created_at) VALUES (?,?,?,?,?)")
      .run(id, nodeId, input.text, input.kind ?? "note", now());
    return this.getTopic(node.topicId);
  }

  deleteNote(id) {
    return this.db.prepare("DELETE FROM notes WHERE id=?").run(id).changes > 0;
  }

  addSource(nodeId, input) {
    const node = this.getNode(nodeId);
    if (!node) return null;
    const id = randomUUID();
    const stamp = now();
    this.db.prepare(`
      INSERT INTO sources (id,node_id,title,url,author,organization,published_at,accessed_at,source_type,excerpt,credibility,conflict_status,created_at)
      VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)
    `).run(id,nodeId,input.title,input.url??null,input.author??null,input.organization??null,
      input.publishedAt??null,input.accessedAt??stamp,input.sourceType??"user",input.excerpt??"",
      input.credibility??"unrated",input.conflictStatus??"none",stamp);
    return this.getTopic(node.topicId);
  }

  deleteSource(id) {
    return this.db.prepare("DELETE FROM sources WHERE id=?").run(id).changes > 0;
  }

  addQuestion(nodeId, input) {
    const node = this.getNode(nodeId);
    if (!node) return null;
    const id = randomUUID();
    this.db.prepare(`
      INSERT INTO questions (id,node_id,question,answer,distilled_insight,recommended_action,status,created_at)
      VALUES (?,?,?,?,?,?,'pending',?)
    `).run(id,nodeId,input.question,input.answer,input.distilledInsight??"",input.recommendedAction??"save_current",now());
    return { topicId: node.topicId, questionId: id };
  }

  getQuestion(id) {
    return this.db.prepare("SELECT * FROM questions WHERE id=?").get(id) ?? null;
  }

  resolveQuestion(id, action) {
    const question = this.getQuestion(id);
    if (!question) return null;
    const node = this.getNode(question.node_id);
    if (action === "save_current") {
      this.addNote(question.node_id, { text: question.distilled_insight, kind: "insight" });
    } else if (action === "new_branch") {
      this.addNode(node.topicId, {
        parentId: question.node_id,
        title: question.question.replace(/[？?].*$/, "").slice(0, 32) || "追问分支",
        summary: question.distilled_insight,
        content: { intro: question.answer, sections: [], example: "", misconception: "", nextStep: "继续补充资料验证该分支。" }
      });
    }
    this.db.prepare("UPDATE questions SET status=?,resolved_at=? WHERE id=?").run(action, now(), id);
    return this.getTopic(node.topicId);
  }

  addOutcome(topicId, input) {
    if (!this.getTopic(topicId)) return null;
    const id = randomUUID();
    this.db.prepare("INSERT INTO outcomes (id,topic_id,type,title,content_json,created_at) VALUES (?,?,?,?,?,?)")
      .run(id,topicId,input.type,input.title,JSON.stringify(input.content),now());
    return this.getOutcome(id);
  }

  getOutcome(id) {
    const row = this.db.prepare("SELECT * FROM outcomes WHERE id=?").get(id);
    return row ? { id:row.id,topicId:row.topic_id,type:row.type,title:row.title,content:parse(row.content_json,{}),createdAt:row.created_at } : null;
  }

  listOutcomes(topicId) {
    return this.db.prepare("SELECT * FROM outcomes WHERE topic_id=? ORDER BY created_at DESC").all(topicId)
      .map(row => ({ id:row.id,topicId:row.topic_id,type:row.type,title:row.title,content:parse(row.content_json,{}),createdAt:row.created_at }));
  }

  addLearningPlan(topicId, input) {
    if (!this.getTopic(topicId)) return null;
    const id = randomUUID();
    const stamp = now();
    this.db.prepare("INSERT INTO learning_plans (id,topic_id,duration_days,content_json,created_at) VALUES (?,?,?,?,?)")
      .run(id,topicId,input.durationDays,JSON.stringify(input.content),stamp);
    return { id, topicId, durationDays:input.durationDays, title:input.title, content:input.content, createdAt:stamp };
  }

  listLearningPlans(topicId) {
    return this.db.prepare("SELECT * FROM learning_plans WHERE topic_id=? ORDER BY created_at DESC").all(topicId)
      .map(row => ({ id:row.id,topicId:row.topic_id,durationDays:row.duration_days,content:parse(row.content_json,{}),createdAt:row.created_at }));
  }

  addMonitorUpdate(topicId, input) {
    if (!this.getTopic(topicId)) return null;
    const id = randomUUID();
    const stamp = now();
    this.db.prepare("INSERT INTO monitor_updates (id,topic_id,status,content_json,created_at) VALUES (?,?,?,?,?)")
      .run(id,topicId,input.status??"demo",JSON.stringify(input),stamp);
    return { id, topicId, status:input.status??"demo", content:input, createdAt:stamp };
  }

  listMonitorUpdates(topicId) {
    return this.db.prepare("SELECT * FROM monitor_updates WHERE topic_id=? ORDER BY created_at DESC").all(topicId)
      .map(row => ({ id:row.id,topicId:row.topic_id,status:row.status,content:parse(row.content_json,{}),createdAt:row.created_at }));
  }

}
