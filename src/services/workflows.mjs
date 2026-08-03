function cleanText(value, name, max = 500) {
  const text = String(value ?? "").trim();
  if (!text) throw Object.assign(new Error(`${name}不能为空`), { statusCode: 400 });
  return text.slice(0, max);
}

export class TopicWorkflows {
  constructor(repository, provider) {
    this.repository = repository;
    this.provider = provider;
  }

  async createTopic(raw) {
    const input = {
      title: cleanText(raw.title, "主题", 100),
      purpose: cleanText(raw.purpose, "目的", 300),
      level: ["beginner","intermediate","advanced"].includes(raw.level) ? raw.level : "beginner",
      timeBudget: Math.max(5, Math.min(240, Number(raw.timeBudget) || 15))
    };
    const nodes = await this.provider.generatePath(input);
    if (!Array.isArray(nodes) || nodes.length < 3) throw new Error("路径生成结果无效");
    return this.repository.createTopicWithNodes(input, nodes.slice(0, 12));
  }

  async generateNodeContent(nodeId, raw = {}) {
    const node = this.repository.getNode(nodeId);
    if (!node) throw Object.assign(new Error("节点不存在"), { statusCode:404 });
    if (node.content?.detailStatus === "ready" && !raw.force) {
      return this.repository.getTopic(node.topicId);
    }

    const topic = this.repository.getTopic(node.topicId);
    const content = await this.provider.generateNodeContent({
      topic:{
        id:topic.id,
        title:topic.title,
        purpose:topic.purpose,
        level:topic.level,
        timeBudget:topic.timeBudget,
        path:topic.nodes.filter(item => !item.parentId).map(item => ({
          title:item.title,
          summary:item.summary,
          groupName:item.groupName
        }))
      },
      node:{
        id:node.id,
        title:node.title,
        summary:node.summary,
        groupName:node.groupName,
        position:node.position,
        outline:node.content
      }
    });
    return this.repository.updateNode(nodeId, { content });
  }

  async generateTopicOverview(topicId, raw = {}) {
    const topic = this.repository.getTopic(topicId);
    if (!topic) throw Object.assign(new Error("专题不存在"), { statusCode:404 });
    if (topic.overview?.detailStatus === "ready" && !raw.force) return topic;
    const overview = await this.provider.generateTopicOverview({ topic });
    return this.repository.updateTopic(topicId, { overview });
  }

  async askQuestion(nodeId, raw) {
    const node = this.repository.getNode(nodeId);
    if (!node) throw Object.assign(new Error("节点不存在"), { statusCode: 404 });
    const topic = this.repository.getTopic(node.topicId);
    const question = cleanText(raw.question, "问题", 500);
    const generated = await this.provider.answerQuestion({ topic, node, question });
    const saved = this.repository.addQuestion(nodeId, { question, ...generated });
    return {
      questionId: saved.questionId,
      topic: this.repository.getTopic(saved.topicId),
      response: generated
    };
  }

  async createOutcome(topicId, raw = {}) {
    const topic = this.repository.getTopic(topicId);
    if (!topic) throw Object.assign(new Error("专题不存在"), { statusCode: 404 });
    const generated = await this.provider.generateOutcome({ topic, requestedType: raw.type ?? "checklist" });
    return this.repository.addOutcome(topicId, generated);
  }

  async checkUnderstanding(nodeId, raw) {
    const node = this.repository.getNode(nodeId);
    if (!node) throw Object.assign(new Error("节点不存在"), { statusCode:404 });
    const response = cleanText(raw.response, "理解回答", 1500);
    const result = await this.provider.checkUnderstanding({ node, response });
    const topic = this.repository.updateNode(nodeId, { status:result.suggestedStatus });
    return { result, topic };
  }

  createLearningPlan(topicId, raw = {}) {
    const topic = this.repository.getTopic(topicId);
    if (!topic) throw Object.assign(new Error("专题不存在"), { statusCode:404 });
    const durationDays = [3,7].includes(Number(raw.durationDays)) ? Number(raw.durationDays) : 3;
    const days = Array.from({ length:durationDays }, (_, index) => ({ day:index+1, tasks:[] }));
    topic.nodes.forEach((node,index) => {
      days[index % durationDays].tasks.push({
        nodeId:node.id,
        title:node.title,
        action:node.status === "understood" ? "复述与应用" : "阅读、举例并完成理解检查",
        minutes:Math.max(3,Math.round(topic.timeBudget/topic.nodes.length))
      });
    });
    return this.repository.addLearningPlan(topicId, {
      durationDays,
      title:`${topic.title} · ${durationDays} 天继续路径`,
      content:{ days, principle:"沿已有专题继续，不另建一套孤立课程。" }
    });
  }

  async runMonitor(topicId) {
    const topic = this.repository.getTopic(topicId);
    if (!topic) throw Object.assign(new Error("专题不存在"), { statusCode:404 });
    const result = await this.provider.monitorTopic({ topic });
    return this.repository.addMonitorUpdate(topicId, result);
  }

}
