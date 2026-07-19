import {
  PromptMode,
  PromptMessage,
  canUsePromptMode,
  mergeSessionMessage,
  getNextGuidedQuestion,
  applyGuidedAnswer,
  applyChatRevision,
  buildSessionView,
} from "@/lib/prompt-session";

describe("prompt-session plan gate", () => {
  it("allows Free only quick mode", () => {
    expect(canUsePromptMode("Free", "quick")).toBe(true);
    expect(canUsePromptMode("Free", "guided")).toBe(false);
    expect(canUsePromptMode("Free", "chat")).toBe(false);
  });

  it("allows Pro and Enterprise guided + chat", () => {
    for (const plan of ["Pro", "Enterprise"]) {
      expect(canUsePromptMode(plan, "quick")).toBe(true);
      expect(canUsePromptMode(plan, "guided")).toBe(true);
      expect(canUsePromptMode(plan, "chat")).toBe(true);
    }
  });
});

describe("prompt-session message merge", () => {
  it("appends user and assistant messages and keeps order", () => {
    const existing: PromptMessage[] = [
      { role: "assistant", content: "第一题：主体是什么？" },
    ];
    const next = mergeSessionMessage(existing, {
      role: "user",
      content: "夏日冰饮",
    });
    expect(next).toHaveLength(2);
    expect(next[0].content).toBe("第一题：主体是什么？");
    expect(next[1]).toEqual({ role: "user", content: "夏日冰饮" });
    // original array not mutated
    expect(existing).toHaveLength(1);
  });

  it("buildSessionView parses JSON messages and exposes view shape", () => {
    const view = buildSessionView({
      id: "sess-1",
      mode: "guided" as PromptMode,
      messages: JSON.stringify([
        { role: "assistant", content: "q1" },
        { role: "user", content: "a1" },
      ]),
      currentPrompt: "draft prompt",
    });
    expect(view).toEqual({
      id: "sess-1",
      mode: "guided",
      messages: [
        { role: "assistant", content: "q1" },
        { role: "user", content: "a1" },
      ],
      currentPrompt: "draft prompt",
    });
  });
});

describe("prompt-session guided questions", () => {
  it("returns next question until finished (2–4 questions)", () => {
    expect(getNextGuidedQuestion(0)?.id).toBeTruthy();
    expect(getNextGuidedQuestion(1)?.id).toBeTruthy();
    expect(getNextGuidedQuestion(2)?.id).toBeTruthy();
    const q3 = getNextGuidedQuestion(3);
    // 第 4 题可选；若有则继续，完成后为 null
    if (q3) {
      expect(getNextGuidedQuestion(4)).toBeNull();
    } else {
      expect(q3).toBeNull();
    }
    const total = [0, 1, 2, 3, 4]
      .map((n) => getNextGuidedQuestion(n))
      .filter(Boolean).length;
    expect(total).toBeGreaterThanOrEqual(2);
    expect(total).toBeLessThanOrEqual(4);
  });

  it("applyGuidedAnswer advances question and builds currentPrompt when done", () => {
    const start = {
      messages: [] as PromptMessage[],
      currentPrompt: "",
      answeredCount: 0,
    };
    let state = applyGuidedAnswer(start, "产品展示");
    expect(state.messages.length).toBeGreaterThanOrEqual(2); // user + next assistant or final
    expect(state.answeredCount).toBe(1);
    expect(state.done).toBe(false);
    expect(state.nextQuestion).toBeTruthy();

    // answer remaining until done
    let guard = 0;
    while (!state.done && guard < 6) {
      state = applyGuidedAnswer(
        {
          messages: state.messages,
          currentPrompt: state.currentPrompt,
          answeredCount: state.answeredCount,
        },
        `答案${state.answeredCount}`
      );
      guard++;
    }
    expect(state.done).toBe(true);
    expect(state.nextQuestion).toBeNull();
    expect(state.currentPrompt.length).toBeGreaterThan(0);
    expect(state.currentPrompt).toContain("产品展示");
  });
});

describe("prompt-session chat revision", () => {
  it("merges free-chat turn into currentPrompt", () => {
    const result = applyChatRevision(
      {
        messages: [{ role: "assistant", content: "当前提示词已就绪，可以说想改哪里" }],
        currentPrompt: "summer drink cover, bright",
      },
      "更冷色调，少一点文字"
    );
    expect(result.messages.at(-2)?.role).toBe("user");
    expect(result.messages.at(-1)?.role).toBe("assistant");
    expect(result.currentPrompt).toContain("冷");
    expect(result.currentPrompt.length).toBeGreaterThan("summer drink cover, bright".length - 5);
  });
});
