const axios = require("axios");

const MODEL = process.env.GEMINI_MODEL || "gemini-3-flash-preview";
const GEMINI_URL = `https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent`;

const cache = new Map();

const callGemini = async (prompt) => {
  if (!process.env.GEMINI_API_KEY) {
    throw new Error("GEMINI_API_KEY not configured");
  }

  const response = await axios.post(
    GEMINI_URL,
    {
      contents: [{ parts: [{ text: prompt }] }],
    },
    {
      headers: {
        "Content-Type": "application/json",
        "X-goog-api-key": process.env.GEMINI_API_KEY,
      },
      timeout: 15000,
    }
  );

  return response.data?.candidates?.[0]?.content?.parts?.[0]?.text?.trim() || "";
};

const extractJson = (raw) => {
  const cleaned = raw.replace(/```json\s*/gi, "").replace(/```/g, "").trim();
  const startObj = cleaned.indexOf("{");
  const startArr = cleaned.indexOf("[");
  const start =
    startObj === -1 ? startArr : startArr === -1 ? startObj : Math.min(startObj, startArr);
  if (start === -1) return null;
  const endObj = cleaned.lastIndexOf("}");
  const endArr = cleaned.lastIndexOf("]");
  const end = Math.max(endObj, endArr);
  if (end <= start) return null;
  try {
    return JSON.parse(cleaned.slice(start, end + 1));
  } catch {
    return null;
  }
};

// Task Suggestion (existing compatibility)
const getTaskSuggestion = async (inputText) => {
  const key = `suggest_${inputText}`;
  if (cache.has(key)) return cache.get(key);

  try {
    const text = await callGemini(
      `Suggest 5 concise, actionable subtasks or description bullet points for the task: "${inputText}". Return only the items, one per line, no numbering.`
    );
    const limited = text
      .split("\n")
      .map((s) => s.replace(/^[-*•\d.)\s]+/, "").trim())
      .filter(Boolean)
      .slice(0, 5)
      .join("\n");

    if (limited) cache.set(key, limited);
    return limited;
  } catch (error) {
    console.error("getTaskSuggestion error:", error?.response?.status || error.message);
    return [
      `Define requirements and scope for ${inputText}`,
      "Break work into small deliverables and milestones",
      "Implement core functionality and handle edge cases",
      "Perform peer review and automated/manual testing",
      "Document changes and prepare for deployment",
    ].join("\n");
  }
};

// Time Prediction (existing compatibility)
const getTaskPrediction = async (inputText) => {
  const key = `predict_${inputText}`;
  if (cache.has(key)) return cache.get(key);

  try {
    const text = await callGemini(
      `Give answer in 1 short phrase only (e.g. "4-6 hours"). How many hours to complete: "${inputText}"`
    );
    const result = text || "2-4 hours";
    cache.set(key, result);
    return result;
  } catch (error) {
    console.error("getTaskPrediction error:", error?.response?.status || error.message);
    return "2-4 hours";
  }
};

// AI Task Breakdown -> structured subtasks
const getTaskBreakdown = async (title, description = "") => {
  try {
    const raw = await callGemini(
      `Break down this software/business task into 5 to 6 concrete subtasks.
Task Title: "${title}"
Description: "${description}"
Respond strictly as valid JSON with this exact shape:
{
  "summary": "one sentence summary",
  "subtasks": [
    { "title": "short action item", "estimatedHours": 2 }
  ]
}`
    );
    const parsed = extractJson(raw);
    if (parsed && Array.isArray(parsed.subtasks) && parsed.subtasks.length > 0) {
      return {
        source: "gemini",
        summary: parsed.summary || `Action plan for ${title}`,
        subtasks: parsed.subtasks.slice(0, 8).map((s) => ({
          title: String(s.title || s).trim(),
          estimatedHours: Number(s.estimatedHours) > 0 ? Number(s.estimatedHours) : 2,
        })),
      };
    }
  } catch (error) {
    console.error("getTaskBreakdown fallback:", error?.response?.status || error.message);
  }

  return {
    source: "fallback",
    summary: `Suggested step-by-step execution plan for "${title}".`,
    subtasks: [
      { title: `Gather requirements & define scope for ${title}`, estimatedHours: 1 },
      { title: "Design data model, API contract, or UI wireframe", estimatedHours: 2 },
      { title: "Implement core backend logic and validation", estimatedHours: 4 },
      { title: "Build frontend interface and connect API", estimatedHours: 4 },
      { title: "Write tests, verify edge cases, and fix bugs", estimatedHours: 2 },
      { title: "Submit for manager review & document changes", estimatedHours: 1 },
    ],
  };
};

// Smart Task Prioritization
const getSmartPriority = async (title, description = "", dueDate = null) => {
  const daysLeft = dueDate
    ? Math.ceil((new Date(dueDate).getTime() - Date.now()) / (1000 * 60 * 60 * 24))
    : null;

  try {
    const raw = await callGemini(
      `Recommend a priority ("low", "medium", "high", or "urgent") and estimatedHours (number) for this task.
Title: "${title}"
Description: "${description}"
Days until due: ${daysLeft === null ? "No deadline set" : daysLeft}
Respond strictly as JSON: {"priority":"high","estimatedHours":4,"reason":"brief 1 sentence explanation"}`
    );
    const parsed = extractJson(raw);
    const valid = ["low", "medium", "high", "urgent"];
    if (parsed && valid.includes(parsed.priority)) {
      return {
        source: "gemini",
        priority: parsed.priority,
        estimatedHours: Number(parsed.estimatedHours) > 0 ? Number(parsed.estimatedHours) : 4,
        reason: parsed.reason || "Evaluated based on scope and deadline.",
      };
    }
  } catch (error) {
    console.error("getSmartPriority fallback:", error?.response?.status || error.message);
  }

  const text = `${title} ${description}`.toLowerCase();
  let priority = "medium";
  let reason = "Standard scope with balanced deadline.";
  if ((daysLeft !== null && daysLeft <= 1) || /urgent|asap|critical|outage|security|hotfix/.test(text)) {
    priority = "urgent";
    reason = "Urgent keywords or immediate deadline (≤ 1 day) detected.";
  } else if ((daysLeft !== null && daysLeft <= 3) || /bug|auth|deadline|release|production|deploy/.test(text)) {
    priority = "high";
    reason = "Short deadline or high-impact deliverable detected.";
  } else if ((daysLeft !== null && daysLeft > 14) || /docs|cleanup|refactor|optional|research/.test(text)) {
    priority = "low";
    reason = "Comfortable deadline or lower-urgency maintenance scope.";
  }
  return {
    source: "fallback",
    priority,
    estimatedHours: priority === "urgent" ? 3 : priority === "high" ? 6 : 4,
    reason,
  };
};

// AI Insights (Performance Summary, Risk Detection, Daily Planner, Report Generator)
const getAIInsights = async ({ mode = "summary", tasks = [], role = "user", userName = "User" }) => {
  const now = new Date();
  const total = tasks.length;
  const completed = tasks.filter((t) => t.status === "done").length;
  const inProgress = tasks.filter((t) => t.status === "in-progress").length;
  const inReview = tasks.filter((t) => t.status === "review").length;
  const todo = tasks.filter((t) => t.status === "todo").length;
  const overdue = tasks.filter(
    (t) => t.dueDate && new Date(t.dueDate) < now && t.status !== "done"
  );
  const highPriority = tasks.filter(
    (t) => ["high", "urgent"].includes(t.priority) && t.status !== "done"
  );
  const rate = total > 0 ? Math.round((completed / total) * 100) : 0;

  const taskDigest = tasks
    .slice(0, 25)
    .map(
      (t) =>
        `- ${t.taskTitle} [status:${t.status}, priority:${t.priority}, assignee:${t.assignedEmp || "Unassigned"}, due:${t.dueDate ? new Date(t.dueDate).toISOString().slice(0, 10) : "none"}]`
    )
    .join("\n");

  const prompts = {
    summary: `You are an AI project management analyst for ${userName} (${role}).
Write a crisp, encouraging executive performance summary (3 short bullet points + 1 recommended next action) based on these metrics:
Total: ${total}, Completed: ${completed} (${rate}%), In Progress: ${inProgress}, Pending Review: ${inReview}, Overdue: ${overdue.length}.
Tasks:\n${taskDigest || "No tasks yet."}`,
    risks: `Identify potential delivery risks and delayed tasks for ${userName} (${role}).
Highlight up to 4 concrete risks (overdue items, bottlenecks, unassigned high-priority tasks) and suggest a mitigation for each.
Overdue count: ${overdue.length}. High-priority active: ${highPriority.length}.
Tasks:\n${taskDigest || "No tasks yet."}`,
    planner: `Create a practical, time-blocked daily work schedule (Morning, Afternoon, Late Afternoon) prioritizing urgent/overdue tasks for ${userName} (${role}).
Tasks:\n${taskDigest || "No active tasks."}`,
    report: `Generate a structured weekly executive status report with sections: Highlights, Progress Metrics, Blockers/Risks, and Next Week Focus.
Metrics: Total=${total}, Done=${completed} (${rate}%), In Progress=${inProgress}, In Review=${inReview}, To Do=${todo}, Overdue=${overdue.length}.
Tasks:\n${taskDigest || "No tasks yet."}`,
  };

  try {
    const content = await callGemini(prompts[mode] || prompts.summary);
    if (content) {
      return {
        source: "gemini",
        mode,
        content,
        metrics: { total, completed, inProgress, inReview, todo, overdue: overdue.length, rate },
      };
    }
  } catch (error) {
    console.error("getAIInsights fallback:", error?.response?.status || error.message);
  }

  let fallbackContent = "";
  if (mode === "risks") {
    fallbackContent = [
      `• Overdue Tasks: ${overdue.length} task(s) are past their due date${overdue[0] ? ` (top: "${overdue[0].taskTitle}")` : ""}.`,
      `• High-Priority Backlog: ${highPriority.length} high/urgent task(s) remain open.`,
      `• Approval Queue: ${inReview} task(s) are waiting for manager review and could slow velocity.`,
      `• Recommendation: Reassign overloaded items and clear pending approvals first today.`,
    ].join("\n");
  } else if (mode === "planner") {
    const top = highPriority[0]?.taskTitle || tasks.find((t) => t.status !== "done")?.taskTitle || "Review current backlog";
    const second = tasks.filter((t) => t.status !== "done")[1]?.taskTitle || "Update task progress & comments";
    fallbackContent = [
      `Morning (9:00 – 12:00): Deep focus on "${top}".`,
      `Afternoon (1:00 – 3:30): Progress on "${second}" and resolve blockers.`,
      `Late Afternoon (3:30 – 5:00): Submit finished work for review, check ${inReview} pending approval(s), and prep tomorrow's priorities.`,
    ].join("\n");
  } else if (mode === "report") {
    fallbackContent = [
      `Highlights: ${completed} of ${total} tasks completed (${rate}% completion rate).`,
      `In Flight: ${inProgress} active, ${inReview} awaiting approval, ${todo} queued in To Do.`,
      `Risks: ${overdue.length} overdue item(s) need immediate attention.`,
      `Next Week Focus: Complete open high-priority tasks (${highPriority.length}) and keep review turnaround under 24 hours.`,
    ].join("\n");
  } else {
    fallbackContent = [
      `• Overall completion rate is ${rate}% (${completed}/${total} tasks finished).`,
      `• Active workload includes ${inProgress} task(s) in progress and ${inReview} waiting for approval.`,
      `• ${overdue.length > 0 ? `Attention needed: ${overdue.length} task(s) are overdue.` : "Great momentum — zero tasks are currently overdue!"}`,
      `• Next Action: Prioritize ${highPriority[0]?.taskTitle || "pending review items"} to keep delivery on track.`,
    ].join("\n");
  }

  return {
    source: "fallback",
    mode,
    content: fallbackContent,
    metrics: { total, completed, inProgress, inReview, todo, overdue: overdue.length, rate },
  };
};

module.exports = {
  getTaskSuggestion,
  getTaskPrediction,
  getTaskBreakdown,
  getSmartPriority,
  getAIInsights,
};
