export type PromptMode = "quick" | "guided" | "chat";

export type PromptMessage = {
  role: "user" | "assistant" | "system";
  content: string;
};

export type GuidedQuestion = {
  id: string;
  text: string;
  hint?: string;
};

export type SessionRecord = {
  id: string;
  mode: PromptMode;
  messages: string;
  currentPrompt: string;
};

export type SessionView = {
  id: string;
  mode: PromptMode;
  messages: PromptMessage[];
  currentPrompt: string;
};

const GUIDED_QUESTIONS: GuidedQuestion[] = [
  { id: "subject", text: "主体是什么？（产品 / 人物 / 场景）", hint: "例如：夏日冰饮、穿搭博主" },
  { id: "style", text: "希望什么视觉风格？", hint: "例如：清新杂志感、赛博霓虹、极简白底" },
  { id: "mood", text: "氛围关键词？", hint: "例如：明亮清爽、高级冷淡、热闹促销" },
  { id: "text", text: "画面文字量？", hint: "无字 / 少量标题 / 信息较满" },
];

export function canUsePromptMode(planName: string, mode: PromptMode): boolean {
  if (mode === "quick") return true;
  const name = (planName || "Free").trim();
  if (name === "Free") return false;
  return name === "Pro" || name === "Enterprise" || name.toLowerCase() !== "free";
}

export function mergeSessionMessage(
  messages: PromptMessage[],
  message: PromptMessage
): PromptMessage[] {
  return [...messages, message];
}

export function parseMessages(raw: string | PromptMessage[]): PromptMessage[] {
  if (Array.isArray(raw)) return raw;
  try {
    const parsed = JSON.parse(raw || "[]");
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function buildSessionView(record: SessionRecord): SessionView {
  return {
    id: record.id,
    mode: record.mode,
    messages: parseMessages(record.messages),
    currentPrompt: record.currentPrompt || "",
  };
}

export function getNextGuidedQuestion(answeredCount: number): GuidedQuestion | null {
  if (answeredCount < 0) return GUIDED_QUESTIONS[0] ?? null;
  if (answeredCount >= GUIDED_QUESTIONS.length) return null;
  return GUIDED_QUESTIONS[answeredCount] ?? null;
}

export function countGuidedAnswers(messages: PromptMessage[]): number {
  return messages.filter((m) => m.role === "user").length;
}

function composeGuidedPrompt(answers: string[]): string {
  const [subject = "", style = "", mood = "", textAmount = ""] = answers;
  const parts = [
    subject && `主体：${subject}`,
    style && `风格：${style}`,
    mood && `氛围：${mood}`,
    textAmount && `文字：${textAmount}`,
  ].filter(Boolean);
  return parts.join("；") || answers.filter(Boolean).join("；");
}

export type GuidedState = {
  messages: PromptMessage[];
  currentPrompt: string;
  answeredCount: number;
};

export type GuidedApplyResult = GuidedState & {
  done: boolean;
  nextQuestion: GuidedQuestion | null;
};

export function applyGuidedAnswer(
  state: GuidedState,
  answer: string
): GuidedApplyResult {
  const trimmed = answer.trim();
  let messages = mergeSessionMessage(state.messages, {
    role: "user",
    content: trimmed,
  });
  const answeredCount = state.answeredCount + 1;
  const nextQuestion = getNextGuidedQuestion(answeredCount);

  if (nextQuestion) {
    messages = mergeSessionMessage(messages, {
      role: "assistant",
      content: nextQuestion.text,
    });
    return {
      messages,
      currentPrompt: state.currentPrompt,
      answeredCount,
      done: false,
      nextQuestion,
    };
  }

  const answers = messages.filter((m) => m.role === "user").map((m) => m.content);
  const currentPrompt = composeGuidedPrompt(answers);
  messages = mergeSessionMessage(messages, {
    role: "assistant",
    content: `已整理当前提示词：${currentPrompt}`,
  });
  return {
    messages,
    currentPrompt,
    answeredCount,
    done: true,
    nextQuestion: null,
  };
}

export function startGuidedSession(seedPrompt = ""): GuidedApplyResult {
  const first = getNextGuidedQuestion(0)!;
  const messages: PromptMessage[] = [
    { role: "assistant", content: first.text },
  ];
  if (seedPrompt.trim()) {
    return {
      messages,
      currentPrompt: seedPrompt.trim(),
      answeredCount: 0,
      done: false,
      nextQuestion: first,
    };
  }
  return {
    messages,
    currentPrompt: "",
    answeredCount: 0,
    done: false,
    nextQuestion: first,
  };
}

export function applyChatRevision(
  state: { messages: PromptMessage[]; currentPrompt: string },
  userMessage: string
): { messages: PromptMessage[]; currentPrompt: string } {
  const trimmed = userMessage.trim();
  let messages = mergeSessionMessage(state.messages, {
    role: "user",
    content: trimmed,
  });
  const base = state.currentPrompt.trim() || "封面图";
  // Deterministic local revision (no LLM required for unit tests / offline)
  const currentPrompt = `${base}；调整：${trimmed}`;
  messages = mergeSessionMessage(messages, {
    role: "assistant",
    content: `已根据你的要求更新提示词：${currentPrompt}`,
  });
  return { messages, currentPrompt };
}
