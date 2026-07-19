import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getUserSubscription } from "@/lib/subscription";
import {
  PromptMode,
  PromptMessage,
  applyChatRevision,
  applyGuidedAnswer,
  buildSessionView,
  canUsePromptMode,
  countGuidedAnswers,
  getNextGuidedQuestion,
  parseMessages,
  startGuidedSession,
} from "@/lib/prompt-session";

function serializeMessages(messages: PromptMessage[]): string {
  return JSON.stringify(messages);
}

async function requireUser() {
  const session = await getServerSession(authOptions);
  if (!session?.user) return null;
  return session.user as { id: string };
}

/** POST: create session or send a message turn */
export async function POST(req: Request) {
  try {
    const user = await requireUser();
    if (!user) return NextResponse.json({ error: "请先登录" }, { status: 401 });

    const body = await req.json();
    const action = (body.action as string) || (body.sessionId ? "message" : "create");
    const sub = await getUserSubscription(user.id);
    const planName = sub.plan.name;

    if (action === "create") {
      const mode = ((body.mode as PromptMode) || "quick") as PromptMode;
      if (!canUsePromptMode(planName, mode)) {
        return NextResponse.json(
          { error: "精修模式需 Pro 及以上套餐，请先激活授权码", code: "PLAN_GATE" },
          { status: 403 }
        );
      }

      const seedPrompt = typeof body.seedPrompt === "string" ? body.seedPrompt : "";
      let messages: PromptMessage[] = [];
      let currentPrompt = seedPrompt;
      let nextQuestion = null as ReturnType<typeof getNextGuidedQuestion>;

      if (mode === "guided") {
        const started = startGuidedSession(seedPrompt);
        messages = started.messages;
        currentPrompt = started.currentPrompt;
        nextQuestion = started.nextQuestion;
      } else if (mode === "chat") {
        messages = [
          {
            role: "assistant",
            content: seedPrompt
              ? `当前提示词：${seedPrompt}。直接说想改哪里即可。`
              : "直接描述你想要的画面，或粘贴初稿后让我帮你改。",
          },
        ];
        currentPrompt = seedPrompt;
      } else {
        // quick: session 仅作占位，不强制追问
        messages = [];
        currentPrompt = seedPrompt;
      }

      const created = await prisma.promptSession.create({
        data: {
          userId: user.id,
          mode,
          messages: serializeMessages(messages),
          currentPrompt,
        },
      });

      return NextResponse.json({
        session: buildSessionView(created as any),
        nextQuestion,
        done: mode === "guided" ? false : undefined,
      });
    }

    // message turn
    const sessionId = body.sessionId as string;
    const content = typeof body.content === "string" ? body.content.trim() : "";
    if (!sessionId) {
      return NextResponse.json({ error: "缺少 sessionId" }, { status: 400 });
    }
    if (!content) {
      return NextResponse.json({ error: "消息不能为空" }, { status: 400 });
    }

    const existing = await prisma.promptSession.findFirst({
      where: { id: sessionId, userId: user.id },
    });
    if (!existing) {
      return NextResponse.json({ error: "会话不存在" }, { status: 404 });
    }

    const mode = existing.mode as PromptMode;
    if (!canUsePromptMode(planName, mode)) {
      return NextResponse.json(
        { error: "精修模式需 Pro 及以上套餐，请先激活授权码", code: "PLAN_GATE" },
        { status: 403 }
      );
    }

    if (mode === "quick") {
      return NextResponse.json(
        { error: "快速模式无需对话，请直接出图", code: "QUICK_NO_CHAT" },
        { status: 400 }
      );
    }

    const messages = parseMessages(existing.messages);
    let nextMessages = messages;
    let currentPrompt = existing.currentPrompt;
    let nextQuestion = null as ReturnType<typeof getNextGuidedQuestion>;
    let done = false;

    if (mode === "guided") {
      const answeredCount = countGuidedAnswers(messages);
      const result = applyGuidedAnswer(
        { messages, currentPrompt, answeredCount },
        content
      );
      nextMessages = result.messages;
      currentPrompt = result.currentPrompt;
      nextQuestion = result.nextQuestion;
      done = result.done;
    } else {
      const result = applyChatRevision({ messages, currentPrompt }, content);
      nextMessages = result.messages;
      currentPrompt = result.currentPrompt;
    }

    const updated = await prisma.promptSession.update({
      where: { id: existing.id },
      data: {
        messages: serializeMessages(nextMessages),
        currentPrompt,
      },
    });

    return NextResponse.json({
      session: buildSessionView(updated as any),
      nextQuestion,
      done: mode === "guided" ? done : undefined,
    });
  } catch (e: any) {
    return NextResponse.json({ error: e.message || "服务器错误" }, { status: 500 });
  }
}

/** GET ?id= — load session */
export async function GET(req: Request) {
  try {
    const user = await requireUser();
    if (!user) return NextResponse.json({ error: "请先登录" }, { status: 401 });

    const { searchParams } = new URL(req.url);
    const id = searchParams.get("id");
    if (!id) return NextResponse.json({ error: "缺少 id" }, { status: 400 });

    const existing = await prisma.promptSession.findFirst({
      where: { id, userId: user.id },
    });
    if (!existing) return NextResponse.json({ error: "会话不存在" }, { status: 404 });

    const view = buildSessionView(existing as any);
    const nextQuestion =
      existing.mode === "guided"
        ? getNextGuidedQuestion(countGuidedAnswers(view.messages))
        : null;

    return NextResponse.json({
      session: view,
      nextQuestion,
      done: existing.mode === "guided" ? nextQuestion === null && !!view.currentPrompt : undefined,
    });
  } catch (e: any) {
    return NextResponse.json({ error: e.message || "服务器错误" }, { status: 500 });
  }
}
