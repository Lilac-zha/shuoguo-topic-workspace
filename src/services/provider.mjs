const baseNodes = [
  ["建立边界", "先确认这个主题解决什么问题、哪些内容暂不展开。"],
  ["核心概念", "掌握进入该领域必须知道的关键词和基本关系。"],
  ["典型流程", "沿着真实任务看清从输入到结果的完整过程。"],
  ["关键方法", "理解决定质量与效率的主要方法和选择。"],
  ["案例与误区", "通过案例辨析常见误解、失败方式和限制。"],
  ["实践准备", "把理解转化为可以立即执行的下一步。"]
];

const domainTemplates = [
  {
    match: /美妆|化妆|护肤/,
    nodes: [
      ["目标与内容定位","确定受众、内容类型和第一条作品的完成标准"],
      ["肤质与基础材料","理解肤质差异、产品质地和适配原则"],
      ["妆前与底妆流程","建立从准备到定妆的基础操作顺序"],
      ["重点妆容表达","拆解眼妆、唇妆与整体风格的关系"],
      ["拍摄与视觉呈现","处理灯光、机位、前后对比和画面一致性"],
      ["脚本与平台表达","把操作过程转化为清晰、可信的内容脚本"],
      ["第一条视频行动清单","汇总拍摄、素材、发布和复盘步骤"]
    ]
  },
  {
    match: /视频|自媒体|短视频|文案/,
    nodes: [
      ["受众与选题","确定为谁创作以及单条内容解决的问题"],
      ["内容结构","建立开场、信息展开和行动引导"],
      ["脚本与文案","把观点转成可拍摄、可表达的脚本"],
      ["拍摄基础","理解画面、灯光、声音和素材覆盖"],
      ["剪辑与节奏","用镜头和声音组织观看体验"],
      ["发布与反馈","根据平台特征发布并读取真实反馈"],
      ["首个作品清单","形成从想法到复盘的可执行流程"]
    ]
  },
  {
    match: /AI|人工智能|RAG|Agent|大模型|技术/,
    nodes: [
      ["问题与边界","明确该技术要解决的问题以及不适用范围"],
      ["核心概念","建立关键术语和组成模块的基本关系"],
      ["系统流程","理解数据、模型、工具和用户之间的流转"],
      ["典型架构","比较常见实现方式及其取舍"],
      ["评估方法","从效果、成本、可靠性和风险衡量方案"],
      ["产品场景","判断哪些任务适合落地以及用户价值"],
      ["实践路线","生成可以验证理解的小型任务"]
    ]
  }
];

function selectNodes(title) {
  return domainTemplates.find(item => item.match.test(title))?.nodes ?? baseNodes;
}

function buildContent(title, purpose, nodeTitle, summary, index) {
  const nodeTypes = ["foundation", "concept", "process", "decision", "practice", "practice", "reflection"];
  return {
    detailStatus: "outline",
    evidenceMode: "model_only",
    nodeType: nodeTypes[index] ?? "concept",
    readingMinutes: 3,
    intro: `${nodeTitle}是理解“${title}”的第 ${index + 1} 个关键部分。围绕“${purpose}”，这里先给出能直接用于判断和行动的主干，而不是堆积术语。`,
    whyItMatters: `这一节点决定用户能否把“${summary}”真正用于“${purpose}”，并与后续节点形成连贯关系。`,
    learningGoals: [`理解“${nodeTitle}”在当前目标中的作用`],
    keyTakeaways: [summary],
    keyQuestions: [`${nodeTitle}解决的核心问题是什么？`, `它会怎样影响“${purpose}”的下一步？`],
    completionCriteria: `能够用自己的话解释“${nodeTitle}”，并给出一个与目标相关的例子。`,
    sections: [
      { title: "你需要先知道", body: summary },
      { title: "如何使用这一部分", body: `把它放回你的目标中检查：它是否改变了你下一步的选择、操作或表达？` }
    ],
    example: `例如，在“${purpose}”这个任务里，可以先完成一个最小版本，再根据真实结果补充细节。`,
    misconception: "常见误区是把收集更多资料等同于真正理解；更重要的是明确关系、限制和下一步。",
    nextStep: index < 6 ? "完成一个简短理解检查，再进入下一节点。" : "把当前理解转化为实践成果并保存专题。",
    checkPrompt: `请用自己的话说明“${nodeTitle}”为什么与目标有关。`
  };
}

export class MockProvider {
  name = "mock";

  async generatePath(input) {
    return selectNodes(input.title).map(([title, summary], index) => ({
      title,
      summary,
      groupName: index < 2 ? "建立框架" : index < 5 ? "理解与判断" : "行动落地",
      content: buildContent(input.title, input.purpose, title, summary, index),
      sources: []
    }));
  }

  async generateNodeContent({ topic, node }) {
    return {
      detailStatus: "ready",
      evidenceMode: "model_only",
      generatedAt: new Date().toISOString(),
      readingMinutes: 7,
      intro: `这一节围绕“${node.title}”展开，并把它放回“${topic.purpose}”这一真实目标中理解。以下内容用于演示分层阅读和专题沉淀，不代表经过外部资料核验。`,
      whyItMatters:`如果不先理解“${node.title}”，用户很容易记住零散方法，却无法判断它们何时适用于“${topic.purpose}”。`,
      learningGoals: [
        `能够解释“${node.title}”的核心含义`,
        "能够识别它在真实任务中的作用",
        "能够根据一个小练习检查自己的理解"
      ],
      keyTakeaways: [node.summary, "先理解关系，再记忆术语", "用一次最小实践验证理解"],
      sections: [
        { title:"先建立直觉", body:node.summary, bullets:["它解决什么问题", "它与前后节点如何衔接"], microExample:`先说清“${node.title}”会改变哪一个实际选择。` },
        { title:"拆开来看", body:`把“${node.title}”拆成对象、方法和结果三个层次，可以减少一开始接触陌生主题时的信息负担。`, bullets:["对象：正在处理什么", "方法：通过什么机制", "结果：怎样判断是否有效"], microExample:"把一个抽象概念分别写成输入、处理和输出。" },
        { title:"放回目标中", body:`围绕“${topic.purpose}”，这一节点需要最终转化成一个可以观察或完成的动作，而不是停留在概念复述。`, bullets:["先完成最小版本", "记录真实反馈", "再补充例外条件"], microExample:"选一个今天就能完成的小任务检验理解。" }
      ],
      framework:{
        title:"对象—方法—结果框架",
        description:"用三个层次把抽象内容落回真实任务。",
        steps:[
          { title:"确定对象",description:"明确当前正在分析或操作什么。",output:"一句边界清晰的对象描述" },
          { title:"选择方法",description:"说明使用什么原则或步骤处理。",output:"一套最小可执行方法" },
          { title:"检查结果",description:"用可观察反馈判断是否有效。",output:"结果记录与下一步修正" }
        ]
      },
      comparison:{ title:"理解与执行的区别",columns:["只知道", "能够使用"],rows:[{label:"表现",values:["能复述定义", "能解释选择并完成小任务"]}] },
      glossary:[
        { term:"对象",definition:"当前节点真正处理的人、事物或问题。" },
        { term:"反馈",definition:"能够帮助修正判断的真实结果。" }
      ],
      example: { title:"最小案例", body:`选择一个与“${topic.purpose}”直接相关的小任务，只应用本节点的一个原则。`, steps:["写下预期结果", "完成一次尝试", "对比结果并记录疑问"] },
      misconception: { title:"不要把阅读量当作理解", body:"内容看得更多，不代表已经形成判断。", correction:"尝试用自己的话解释，并给出一个反例或使用场景。" },
      practice: [
        { title:"一分钟复述", body:`不看正文，用三句话解释“${node.title}”。` },
        { title:"场景判断", body:"找一个适用场景和一个不适用场景。" }
      ],
      actionChecklist:["写下本节点解决的问题", "给出一个适用和不适用场景", "完成一次最小实践", "记录新的疑问"],
      furtherQuestions:[`“${node.title}”有哪些例外条件？`, "如果目标或资源改变，当前方法需要怎样调整？"],
      caveat:"当前正文由模型基于通用知识整理，尚未接入联网检索和外部来源核验。涉及高时效或高风险信息时，请补充可信资料。",
      nextStep:"完成一个轻量理解检查，再决定继续下一节点还是展开支线。",
      checkPrompt:`请用自己的话解释“${node.title}”，并说明它如何帮助你完成“${topic.purpose}”。`
    };
  }

  async generateTopicOverview({ topic }) {
    return {
      detailStatus:"ready",
      evidenceMode:"model_only",
      generatedAt:new Date().toISOString(),
      positioning:`这份专题围绕“${topic.purpose}”组织，不追求百科式覆盖，而是帮助用户获得可用于行动的基本判断。`,
      overview:`“${topic.title}”可以沿着建立边界、理解核心、观察真实流程、形成判断和开始实践五个层次进入。阅读时不需要一次完成全部节点，应先沿主线获得全局，再根据任务选择分支。`,
      readingStrategy:["先阅读路径主干，确认自己真正需要解决的问题", "优先展开与当前任务直接相关的节点", "用理解检查、笔记和实践成果把知识变成自己的判断"],
      pathLogic:topic.nodes.filter(node=>!node.parentId).map((node,index)=>({ nodeId:node.id,title:node.title,role:`第 ${index+1} 步用于${node.summary}`,connection:index===0?"建立起点":`承接“${topic.nodes[index-1]?.title ?? "前一节点"}”并推进到下一层` })),
      successCriteria:["能说清专题边界和核心概念", "能解释各节点之间的关系", "能完成一个与目的匹配的最小行动"],
      caveat:"当前专题导读由模型基于通用知识与路径结构整理，尚未接入外部资料核验。"
    };
  }

  async answerQuestion({ topic, node, question }) {
    const insight = `在“${node.title}”节点中，${question.replace(/[？?]+$/, "")}需要结合“${topic.purpose}”来判断；先用最小案例验证，再把例外条件补回路径。`;
    return {
      answer: `这是一个会改变路径细节的问题。当前可以先抓住三点：第一，回到“${node.title}”的目标；第二，用一个真实例子检验；第三，记录哪些条件下结论不成立。对于你的专题，最实用的做法是先完成一个最小版本并记录结果，再决定是否扩展。`,
      distilledInsight: insight,
      recommendedAction: question.length > 18 ? "new_branch" : "save_current"
    };
  }

  async generateOutcome({ topic }) {
    const items = topic.nodes.slice(0, 7).map((node, index) => ({
      id: `step-${index + 1}`,
      label: `${index + 1}. ${node.title}：${node.summary}`,
      nodeId: node.id,
      checked: false
    }));
    return {
      type: "checklist",
      title: `${topic.title} · ${topic.purpose}行动清单`,
      content: {
        introduction: "这份成果由当前专题路径生成，勾选状态可在前端保存为新版成果。",
        items,
        reviewQuestions: ["哪一步最不确定？", "完成后获得了什么真实反馈？", "专题中哪个节点需要更新？"]
      }
    };
  }

  async checkUnderstanding({ node, response }) {
    const detailed = response.trim().length >= 30;
    return {
      level: detailed ? "basic_understanding" : "needs_clarification",
      feedback: detailed
        ? "回答已经包含了自己的表达和目标关联，可以继续下一节点。"
        : "回答还偏短，建议补充一个例子，并说明它如何影响你的实际选择。",
      suggestedStatus: detailed ? "understood" : "needs_review",
      followUp: detailed ? "这个结论在哪些情况下可能不成立？" : node.content.checkPrompt
    };
  }

  async monitorTopic({ topic }) {
    const target = topic.nodes.find(node => node.status !== "understood") ?? topic.nodes[0];
    return {
      status: "demo",
      summary: "演示 Provider 未联网检索，因此本次更新用于验证节点映射、审阅和写回流程。",
      updates: [{
        nodeId: target.id,
        nodeTitle: target.title,
        changeType: "新增",
        headline: `${target.title}：待接入外部检索后的更新槽位`,
        detail: "配置外部 Provider 后，此处将包含真实新资料、来源日期和对原结论的影响。",
        source: null
      }]
    };
  }
}

function providerError(message, statusCode = 502) {
  return Object.assign(new Error(message), { statusCode });
}

function extractBalancedJson(text) {
  const source = String(text ?? "");
  let start = -1;
  let opening = "";
  let closing = "";
  let depth = 0;
  let inString = false;
  let escaped = false;

  for (let index = 0; index < source.length; index += 1) {
    const character = source[index];
    if (start < 0) {
      if (character !== "{" && character !== "[") continue;
      start = index;
      opening = character;
      closing = character === "{" ? "}" : "]";
      depth = 1;
      continue;
    }
    if (inString) {
      if (escaped) escaped = false;
      else if (character === "\\") escaped = true;
      else if (character === '"') inString = false;
      continue;
    }
    if (character === '"') {
      inString = true;
      continue;
    }
    if (character === opening) depth += 1;
    else if (character === closing) {
      depth -= 1;
      if (depth === 0) return source.slice(start, index + 1);
    }
  }
  return "";
}

export function parseJsonContent(content) {
  const cleaned = String(content ?? "").replace(/^\uFEFF/, "").trim();
  const candidates = [cleaned];
  const fenced = cleaned.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fenced?.[1]) candidates.push(fenced[1].trim());
  const balanced = extractBalancedJson(cleaned);
  if (balanced) candidates.push(balanced);

  for (const candidate of [...new Set(candidates)].filter(Boolean)) {
    try {
      const parsed = JSON.parse(candidate);
      return typeof parsed === "string" ? JSON.parse(parsed) : parsed;
    } catch {
      // Continue with the next extraction strategy.
    }
  }

  const error = providerError("AI 返回的数据格式无效，请稍后重试");
  error.code = "INVALID_AI_JSON";
  throw error;
}
function extractMessageContent(message) {
  const content = message?.content;
  if (typeof content === "string") return content;
  if (Array.isArray(content)) {
    return content.map((block) => {
      if (typeof block === "string") return block;
      if (typeof block?.text === "string") return block.text;
      if (typeof block?.content === "string") return block.content;
      return "";
    }).join("");
  }
  if (content && typeof content === "object") return JSON.stringify(content);
  if (typeof message?.reasoning_content === "string") {
    const extracted = extractBalancedJson(message.reasoning_content);
    if (extracted) return extracted;
  }
  return "";
}

function normalizeNode(node, index) {
  if (!node || typeof node !== "object" || !String(node.title ?? "").trim()) {
    throw providerError("AI 返回的认知路径缺少有效节点");
  }
  const content = node.content && typeof node.content === "object" ? node.content : {};
  const sections = Array.isArray(content.sections)
    ? content.sections
        .filter(item => item && (item.title || item.body))
        .map(item => ({ title:String(item.title ?? "关键内容"), body:String(item.body ?? "") }))
    : [];
  return {
    title: String(node.title).trim().slice(0, 80),
    summary: String(node.summary ?? "").trim().slice(0, 300),
    groupName: String(node.groupName ?? (index < 2 ? "建立框架" : index < 5 ? "理解与判断" : "行动落地")).trim().slice(0, 50),
    content: {
      detailStatus: String(content.detailStatus ?? "outline"),
      evidenceMode: String(content.evidenceMode ?? "model_only"),
      nodeType: String(content.nodeType ?? node.nodeType ?? "concept"),
      readingMinutes: Number(content.readingMinutes ?? node.estimatedMinutes) || 3,
      intro: String(content.intro ?? node.summary ?? "").trim(),
      whyItMatters: String(content.whyItMatters ?? node.whyItMatters ?? "").trim(),
      learningGoals: Array.isArray(content.learningGoals) ? content.learningGoals.map(String).slice(0, 5) : [],
      keyTakeaways: Array.isArray(content.keyTakeaways) ? content.keyTakeaways.map(String).slice(0, 6) : [],
      keyQuestions: Array.isArray(content.keyQuestions ?? node.keyQuestions) ? (content.keyQuestions ?? node.keyQuestions).map(String).slice(0, 4) : [],
      completionCriteria: String(content.completionCriteria ?? node.completionCriteria ?? "").trim(),
      sections,
      example: String(content.example ?? "").trim(),
      misconception: String(content.misconception ?? "").trim(),
      nextStep: String(content.nextStep ?? "继续阅读下一节点。").trim(),
      checkPrompt: String(content.checkPrompt ?? ("请用自己的话解释“" + node.title + "”与专题目标的关系。")).trim()
    },
    sources: []
  };
}

export class OpenAICompatibleProvider extends MockProvider {
  constructor(config) {
    super();
    this.name = config.aiProvider === "deepseek" ? "deepseek" : "external";
    this.baseUrl = String(config.aiApiBaseUrl ?? "").replace(/\/$/, "");
    this.apiKey = config.aiApiKey;
    this.model = config.aiModel;
    this.timeoutMs = Number(config.aiRequestTimeoutMs) || 60_000;
    this.lastUsage = null;
    this.lastResponseMeta = [];
  }

  async complete(system, payload, options = {}) {
    if (!this.baseUrl || !this.apiKey || !this.model) {
      throw providerError("DeepSeek 配置不完整，请检查服务器环境变量", 500);
    }

    const request = async (messages) => {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), this.timeoutMs);
      try {
        const response = await fetch(this.baseUrl + "/chat/completions", {
          method: "POST",
          signal: controller.signal,
          headers: {
            "content-type": "application/json",
            authorization: "Bearer " + this.apiKey
          },
          body: JSON.stringify({
            model: this.model,
            max_tokens: Number(options.maxTokens) || 2_800,
            temperature: Number.isFinite(options.temperature) ? options.temperature : 0.2,
            thinking: { type: options.thinking === true ? "enabled" : "disabled" },
            response_format: { type: "json_object" },
            messages
          })
        });
        const raw = await response.text();
        let data;
        try { data = JSON.parse(raw); }
        catch { throw providerError("DeepSeek 返回了无法解析的响应"); }
        if (!response.ok) {
          const detail = String(data?.error?.message ?? "").slice(0, 240);
          throw providerError("DeepSeek 请求失败（" + response.status + "）" + (detail ? "：" + detail : ""));
        }
        const choice = data.choices?.[0] ?? {};
        const message = choice.message ?? {};
        const content = extractMessageContent(message);
        const meta = {
          finishReason: choice.finish_reason ?? null,
          messageKeys: Object.keys(message),
          contentType: Array.isArray(message.content) ? "array" : typeof message.content,
          contentLength: content.length,
          contentPreview: content.slice(0, 240).replace(/\s+/g, " "),
          reasoningLength: typeof message.reasoning_content === "string" ? message.reasoning_content.length : 0
        };
        this.lastResponseMeta = [...this.lastResponseMeta, meta].slice(-2);
        return {
          content,
          usage: data.usage ?? null,
          finishReason: choice.finish_reason ?? null
        };
      } catch (error) {
        if (error?.name === "AbortError") throw providerError("DeepSeek 请求超时，请稍后重试", 504);
        if (error?.statusCode) throw error;
        throw providerError("无法连接 DeepSeek：" + String(error?.message ?? "网络异常").slice(0, 180));
      } finally {
        clearTimeout(timeout);
      }
    };

    const messages = [
      { role: "system", content: system },
      { role: "user", content: JSON.stringify(payload) }
    ];
    const first = await request(messages);
    this.lastUsage = first.usage;

    try {
      return parseJsonContent(first.content);
    } catch (error) {
      if (error?.code !== "INVALID_AI_JSON") throw error;
      const repairCharLimit = Math.max(4_500, Number(options.repairCharLimit) || 4_500);
      const repaired = first.finishReason === "length"
        ? await request([
            ...messages,
            {
              role: "user",
              content: `上次输出因长度限制被截断。请重新生成更精简的完整 JSON，总长度不超过 ${repairCharLimit} 个中文字符；必须闭合所有括号，只输出 JSON。`
            }
          ])
        : await request([
            {
              role: "system",
              content: `你是 JSON 格式修复器。把用户提供的内容压缩并转换为语义等价、可被 JSON.parse 解析的严格 JSON，总长度不超过 ${repairCharLimit} 个中文字符。只输出 JSON，不解释，不使用 Markdown 代码块。`
            },
            { role: "user", content: String(first.content ?? "") }
          ]);
      this.lastUsage = repaired.usage ?? this.lastUsage;
      return parseJsonContent(repaired.content);
    }
  }

  async generatePath(input) {
    const result = await this.complete(
      "你是硕果的知识路径架构师。任务不是列百科目录，而是围绕用户真实目的设计一条可完成的认知路线。只输出严格 JSON：{nodes:[{title,summary,groupName,nodeType,learningGoal,whyItMatters,keyQuestions:[string],completionCriteria,estimatedMinutes}]}。生成恰好6个按理解依赖排序的节点，分成2到3个有意义的阶段。nodeType 只能是 foundation、concept、process、decision、practice、reflection。要求：每个节点承担不同认知功能；summary 说明学什么，whyItMatters 说明为什么此刻要学；keyQuestions 恰好2个；completionCriteria 必须是可观察的完成标准；总预计时间接近用户预算。title 不超过16字，其余单字段不超过80字。当前只设计路径骨架，不写长正文、不输出 sources、不伪造来源、不使用 Markdown。",
      input,
      { maxTokens: 2_600, temperature: 0.15, thinking:false, repairCharLimit:6_000 }
    );
    if (!Array.isArray(result.nodes) || result.nodes.length < 5) {
      throw providerError("DeepSeek 未生成完整的认知路径");
    }
    return result.nodes.slice(0, 8).map((node, index) => normalizeNode({
      ...node,
      content:{
        detailStatus:"outline",
        evidenceMode:"model_only",
        nodeType:node.nodeType,
        readingMinutes:Number(node.estimatedMinutes) || Math.max(3,Math.round(input.timeBudget / 6)),
        intro:node.summary,
        whyItMatters:node.whyItMatters,
        learningGoals:node.learningGoal ? [node.learningGoal] : [],
        keyTakeaways:[node.summary],
        keyQuestions:Array.isArray(node.keyQuestions) ? node.keyQuestions : [],
        completionCriteria:node.completionCriteria,
        sections:[],
        nextStep:"生成详细解读后再进行理解检查。",
        checkPrompt:`请先说明你对“${node.title}”的初步理解。`
      }
    }, index));
  }

  async generateNodeContent(context) {
    const budget = Number(context.topic?.timeBudget) || 20;
    const depth = budget <= 10 ? "quick" : budget >= 40 ? "deep" : "standard";
    const result = await this.complete(
      "你是硕果的专题教材编辑与认知设计师。目标是让用户读完后获得可解释、可判断、可行动的理解，而不是生成空泛长文。只基于模型通用知识，不得声称联网、检索、引用或核验外部来源。只输出严格 JSON：{intro,whyItMatters,learningGoals:[string],keyTakeaways:[string],sections:[{title,body,bullets:[string],microExample}],framework:{title,description,steps:[{title,description,output}]},comparison:{title,columns:[string],rows:[{label,values:[string]}]},glossary:[{term,definition}],example:{title,body,steps:[string]},misconception:{title,body,correction},practice:[{title,body}],actionChecklist:[string],furtherQuestions:[string],caveat,nextStep,checkPrompt,readingMinutes}。写作规则：1）先解释它为何与用户目标相关；2）正文从直觉、组成或机制、使用方法、判断标准、限制与例外逐层推进，避免章节同义重复；3）每章必须包含具体信息，microExample 用一句微型案例验证本章；4）framework 必须产生可执行输出；5）comparison 仅在确有比较价值时填写，否则 columns 和 rows 为空；6）术语表给出3到6个真正影响理解的词；7）完整案例贴合用户目的；8）练习从复述、辨析到应用递进；9）行动清单可直接勾选；10）caveat 明确模型知识尚未经过外部来源核验。standard 深度约1800到2600中文字符，quick 可缩短，deep 可扩展到3200字符。",
      { ...context, depth },
      { maxTokens:6_800, temperature:0.22, thinking:false, repairCharLimit:9_000 }
    );
    if (!result.intro || !Array.isArray(result.sections) || result.sections.length < 3) {
      throw providerError("DeepSeek 未生成完整的节点解读");
    }
    const normalizeList = (value, limit) => Array.isArray(value) ? value.map(String).filter(Boolean).slice(0, limit) : [];
    return {
      detailStatus:"ready",
      evidenceMode:"model_only",
      generatedAt:new Date().toISOString(),
      readingMinutes:Math.max(4, Math.min(15, Number(result.readingMinutes) || 8)),
      intro:String(result.intro),
      whyItMatters:String(result.whyItMatters ?? ""),
      learningGoals:normalizeList(result.learningGoals,5),
      keyTakeaways:normalizeList(result.keyTakeaways,6),
      sections:result.sections.slice(0,6).map((section,index)=>({
        title:String(section?.title ?? `第 ${index + 1} 层`),
        body:String(section?.body ?? ""),
        bullets:normalizeList(section?.bullets,5),
        microExample:String(section?.microExample ?? "")
      })).filter(section=>section.body),
      framework:{
        title:String(result.framework?.title ?? "理解与行动框架"),
        description:String(result.framework?.description ?? ""),
        steps:Array.isArray(result.framework?.steps) ? result.framework.steps.slice(0,6).map((step,index)=>({
          title:String(step?.title ?? `步骤 ${index+1}`),
          description:String(step?.description ?? ""),
          output:String(step?.output ?? "")
        })).filter(step=>step.description) : []
      },
      comparison:{
        title:String(result.comparison?.title ?? ""),
        columns:normalizeList(result.comparison?.columns,4),
        rows:Array.isArray(result.comparison?.rows) ? result.comparison.rows.slice(0,8).map(row=>({ label:String(row?.label ?? ""),values:normalizeList(row?.values,4) })).filter(row=>row.label) : []
      },
      glossary:Array.isArray(result.glossary) ? result.glossary.slice(0,8).map(item=>({ term:String(item?.term ?? ""),definition:String(item?.definition ?? "") })).filter(item=>item.term && item.definition) : [],
      example:{
        title:String(result.example?.title ?? "放进真实场景"),
        body:String(result.example?.body ?? ""),
        steps:normalizeList(result.example?.steps,6)
      },
      misconception:{
        title:String(result.misconception?.title ?? "常见误区"),
        body:String(result.misconception?.body ?? ""),
        correction:String(result.misconception?.correction ?? "")
      },
      practice:Array.isArray(result.practice) ? result.practice.slice(0,4).map((item,index)=>({ title:String(item?.title ?? `练习 ${index+1}`),body:String(item?.body ?? "") })).filter(item=>item.body) : [],
      actionChecklist:normalizeList(result.actionChecklist,8),
      furtherQuestions:normalizeList(result.furtherQuestions,6),
      caveat:String(result.caveat ?? "当前内容由模型基于通用知识整理，尚未接入外部来源核验。"),
      nextStep:String(result.nextStep ?? "完成理解检查，再进入下一节点。"),
      checkPrompt:String(result.checkPrompt ?? "请用自己的话解释这个节点，并给出一个实际例子。")
    };
  }

  async generateTopicOverview({ topic }) {
    const result = await this.complete(
      "你是硕果的专题导读编辑。根据专题目标、用户基础、时间预算和完整认知路径，写一份帮助用户进入主题的导航文档。不是逐节点摘要拼接，也不是百科介绍。只输出严格 JSON：{positioning,overview,readingStrategy:[string],pathLogic:[{nodeId,title,role,connection}],successCriteria:[string],caveat}。positioning 说明本专题为谁解决什么任务；overview 用300到500字讲清整体框架和边界；readingStrategy 给3到5条具体读法；pathLogic 必须覆盖全部主节点并解释每个节点在整条路径中的职责与衔接；successCriteria 是3到5项可观察结果；caveat 明确内容来自模型通用知识、尚未经过外部来源核验。不得伪造来源。",
      { topic },
      { maxTokens:3_600, temperature:0.18, thinking:false, repairCharLimit:7_000 }
    );
    if (!result.overview || !Array.isArray(result.pathLogic)) throw providerError("DeepSeek 未生成完整的专题导读");
    const list = (value,limit)=>Array.isArray(value)?value.map(String).filter(Boolean).slice(0,limit):[];
    return {
      detailStatus:"ready",
      evidenceMode:"model_only",
      generatedAt:new Date().toISOString(),
      positioning:String(result.positioning ?? ""),
      overview:String(result.overview),
      readingStrategy:list(result.readingStrategy,6),
      pathLogic:result.pathLogic.slice(0,12).map(item=>({ nodeId:item?.nodeId ?? null,title:String(item?.title ?? ""),role:String(item?.role ?? ""),connection:String(item?.connection ?? "") })).filter(item=>item.title),
      successCriteria:list(result.successCriteria,6),
      caveat:String(result.caveat ?? "当前导读由模型基于通用知识整理，尚未经过外部来源核验。")
    };
  }

  async answerQuestion(context) {
    const result = await this.complete(
      "你是专题节点助手。回答用户追问，并把可复用的新认知压缩成一句话。只输出 JSON：{answer,distilledInsight,recommendedAction}，recommendedAction 只能是 save_current 或 new_branch。不要声称查阅了未提供的外部来源。",
      context,
      { maxTokens: 1_800, temperature: 0.25 }
    );
    if (!result.answer || !result.distilledInsight) throw providerError("DeepSeek 未返回有效回答");
    return {
      answer: String(result.answer),
      distilledInsight: String(result.distilledInsight),
      recommendedAction: result.recommendedAction === "new_branch" ? "new_branch" : "save_current"
    };
  }

  async generateOutcome(context) {
    const result = await this.complete(
      "你是行动成果设计器。根据专题目的和当前节点生成真正可执行的清单。只输出 JSON：{type:\"checklist\",title,content:{introduction,items:[{id,label,nodeId,checked}],reviewQuestions:[string]}}。每项应是可完成动作，checked 固定为 false。",
      context,
      { maxTokens: 2_400, temperature: 0.2 }
    );
    if (!result.title || !Array.isArray(result.content?.items)) throw providerError("DeepSeek 未生成有效成果");
    return {
      type: "checklist",
      title: String(result.title),
      content: {
        introduction: String(result.content.introduction ?? ""),
        items: result.content.items.slice(0, 12).map((item, index) => ({
          id: String(item.id ?? ("step-" + (index + 1))),
          label: String(item.label ?? ""),
          nodeId: item.nodeId ?? null,
          checked: false
        })).filter(item => item.label),
        reviewQuestions: Array.isArray(result.content.reviewQuestions)
          ? result.content.reviewQuestions.map(String).slice(0, 5)
          : []
      }
    };
  }

  async checkUnderstanding({ node, response }) {
    const result = await this.complete(
      "你是克制的理解检验助手。结合节点目标评价用户自己的表达，不追求精确分数。只输出 JSON：{level,feedback,suggestedStatus,followUp}。level 只能是 basic_understanding 或 needs_clarification；suggestedStatus 只能是 understood 或 needs_review。",
      { node:{ title:node.title, summary:node.summary, content:node.content }, response },
      { maxTokens: 1_200, temperature: 0.15 }
    );
    const understood = result.level === "basic_understanding" && result.suggestedStatus === "understood";
    return {
      level: understood ? "basic_understanding" : "needs_clarification",
      feedback: String(result.feedback ?? "请补充一个具体例子。"),
      suggestedStatus: understood ? "understood" : "needs_review",
      followUp: String(result.followUp ?? node.content?.checkPrompt ?? "请再用自己的话解释一次。")
    };
  }

  async monitorTopic({ topic }) {
    const target = topic.nodes.find(node => node.status !== "understood") ?? topic.nodes[0];
    return {
      status: "search_not_connected",
      summary: "DeepSeek 已接入内容理解，但联网检索尚未配置，因此没有生成伪造的专题更新。",
      updates: [{
        nodeId: target.id,
        nodeTitle: target.title,
        changeType: "待检索",
        headline: "等待接入搜索与来源验证服务",
        detail: "后续将把真实新资料映射到这一节点，并保留来源日期、链接和证据摘录。",
        source: null
      }]
    };
  }
}

export function createProvider(config) {
  return ["external", "deepseek"].includes(config.aiProvider)
    ? new OpenAICompatibleProvider(config)
    : new MockProvider();
}
