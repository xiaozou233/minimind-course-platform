import { useMemo, useRef, useState } from "react";
import { Bot, Clipboard, Loader2, MessageSquareText, Send, Sparkles, Terminal, X } from "lucide-react";
import { assistantAPI, type AssistantMessage, type AssistantProvider } from "@/services/api";
import { useTerminal } from "@/hooks/useTerminal";

type ChatItem = AssistantMessage & {
  commands?: string[];
  mode?: string;
  provider?: string;
};

const stages = [
  { value: "setup", label: "环境配置" },
  { value: "pretrain", label: "Pretrain" },
  { value: "dataset", label: "岗位数据" },
  { value: "finetune", label: "SFT / LoRA" },
  { value: "evaluation", label: "模型评估" },
  { value: "deploy", label: "部署上线" },
];

const quickPrompts = [
  "解释这段报错，并告诉我下一步命令",
  "我现在 Pretrain 卡住了，按顺序该检查什么？",
  "帮我检查岗位数据集 JSONL 格式应该怎么写",
  "MiniMind API 8998 端口占用时怎么办？",
];

function localFallback(stage: string, message: string) {
  const lower = message.toLowerCase();
  if (lower.includes("torch")) {
    return {
      answer: "这是 Python 环境问题：当前环境没有 PyTorch，通常是还在 base 环境，或者 minimind 环境依赖没装好。先激活 minimind 环境，再检查 torch。",
      commands: ["conda activate minimind", "python -c \"import torch; print(torch.__version__)\""],
    };
  }
  if (lower.includes("filenotfound") || lower.includes("dataset") || lower.includes("data_files")) {
    return {
      answer: "这是数据集路径问题：训练脚本启动了，但找不到 data_path 指向的数据文件。MiniMind README 要求默认数据放到 ~/minimind/dataset。",
      commands: ["cd ~/minimind", "ls dataset", "find ~/minimind/dataset -maxdepth 2 -type f | head"],
    };
  }
  if (lower.includes("8998") || lower.includes("address already in use")) {
    return {
      answer: "这是端口占用或 API 已启动的问题。8998 被占用时不要反复启动，先测试 MiniMind API 是否能正常回答。",
      commands: ["curl http://127.0.0.1:8998/v1/models", "cd ~/minimind/scripts && python chat_api.py"],
    };
  }
  return {
    answer: `我先按 ${stage} 阶段给你一个排查顺序：确认当前目录、conda 环境、PyTorch、MiniMind 数据目录和完整报错。把终端最后 20 行粘进来会更准确。`,
    commands: ["pwd", "conda env list", "python -c \"import torch; print(torch.__version__)\"", "cd ~/minimind && ls"],
  };
}

export default function AIAssistantFloat() {
  const [open, setOpen] = useState(false);
  const [stage, setStage] = useState("pretrain");
  const [provider, setProvider] = useState<AssistantProvider>("deepseek");
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [messages, setMessages] = useState<ChatItem[]>([
    {
      role: "assistant",
      content: "我是 MiniMind 课程 AI 助教。你可以把 SSH 终端报错、训练日志、数据集问题或部署问题粘给我，我会给出原因和下一步命令。",
      commands: ["conda activate minimind", "python -c \"import torch; print(torch.__version__)\""],
      mode: "local",
      provider: "course",
    },
  ]);
  const scrollerRef = useRef<HTMLDivElement>(null);
  const { setOpen: openTerminal, sendCommand, isOpen: terminalOpen } = useTerminal();

  const statusLabel = useMemo(() => {
    if (provider === "deepseek") return "DeepSeek 优先";
    if (provider === "kimi") return "Kimi 优先";
    return "自动选择";
  }, [provider]);

  const scrollToBottom = () => {
    window.setTimeout(() => {
      scrollerRef.current?.scrollTo({ top: scrollerRef.current.scrollHeight, behavior: "smooth" });
    }, 50);
  };

  const send = async (text = input) => {
    const message = text.trim();
    if (!message || loading) return;
    setInput("");
    setLoading(true);
    const userItem: ChatItem = { role: "user", content: message };
    setMessages((prev) => [...prev, userItem]);
    scrollToBottom();

    try {
      const history = messages
        .filter((item) => item.role === "user" || item.role === "assistant")
        .slice(-6)
        .map(({ role, content }) => ({ role, content }));
      const data = await assistantAPI.chat({ provider, stage, message, history });
      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          content: data.answer || "AI 助手没有返回内容，请稍后再试。",
          commands: Array.isArray(data.commands) ? data.commands : [],
          mode: data.mode,
          provider: data.provider,
        },
      ]);
    } catch (err) {
      const fallback = localFallback(stage, message);
      const reason = err instanceof Error ? err.message : "后端连接失败";
      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          content: `${fallback.answer}\n\n当前使用本地规则兜底，原因：${reason}`,
          commands: fallback.commands,
          mode: "local",
          provider: "fallback",
        },
      ]);
    } finally {
      setLoading(false);
      scrollToBottom();
    }
  };

  const copy = async (command: string) => {
    await navigator.clipboard?.writeText(command);
  };

  const runInTerminal = (command: string) => {
    if (!terminalOpen) {
      openTerminal(true);
      window.setTimeout(() => sendCommand(`__RUN__:${command}`), 450);
      return;
    }
    sendCommand(`__RUN__:${command}`);
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="fixed bottom-4 right-[21rem] z-[210] inline-flex items-center gap-2 rounded-xl bg-slate-950 px-4 py-3 text-sm font-bold text-white shadow-lg shadow-slate-900/20 transition-colors hover:bg-slate-800"
      >
        <Sparkles className="h-5 w-5 text-emerald-300" />
        AI 助手
      </button>

      {open && (
        <div className="fixed bottom-20 right-4 z-[320] flex h-[min(720px,82vh)] w-[min(460px,calc(100vw-2rem))] flex-col overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-2xl shadow-slate-950/20">
          <div className="border-b border-slate-200 bg-slate-950 p-4 text-white">
            <div className="flex items-start justify-between gap-3">
              <div className="flex gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-emerald-400/15 text-emerald-200">
                  <Bot className="h-5 w-5" />
                </div>
                <div>
                  <p className="font-black">MiniMind AI 助教</p>
                  <p className="mt-1 text-xs text-slate-300">{statusLabel} · 报错解释 / 命令指导 / 课程答疑</p>
                </div>
              </div>
              <button type="button" onClick={() => setOpen(false)} className="rounded-xl p-2 text-slate-300 hover:bg-white/10 hover:text-white">
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="mt-4 grid grid-cols-2 gap-2">
              <select
                value={stage}
                onChange={(event) => setStage(event.target.value)}
                className="rounded-xl border border-white/10 bg-white/10 px-3 py-2 text-xs text-white outline-none"
              >
                {stages.map((item) => (
                  <option key={item.value} value={item.value} className="text-slate-900">
                    {item.label}
                  </option>
                ))}
              </select>
              <select
                value={provider}
                onChange={(event) => setProvider(event.target.value as AssistantProvider)}
                className="rounded-xl border border-white/10 bg-white/10 px-3 py-2 text-xs text-white outline-none"
              >
                <option value="deepseek" className="text-slate-900">DeepSeek</option>
                <option value="kimi" className="text-slate-900">Kimi</option>
                <option value="auto" className="text-slate-900">自动</option>
              </select>
            </div>
          </div>

          <div ref={scrollerRef} className="flex-1 space-y-4 overflow-y-auto bg-slate-50 p-4">
            <div className="grid grid-cols-2 gap-2">
              {quickPrompts.map((prompt) => (
                <button
                  key={prompt}
                  type="button"
                  onClick={() => void send(prompt)}
                  className="rounded-2xl border border-slate-200 bg-white p-3 text-left text-xs leading-5 text-slate-600 transition-colors hover:border-emerald-300 hover:text-emerald-800"
                >
                  <MessageSquareText className="mb-2 h-4 w-4 text-emerald-700" />
                  {prompt}
                </button>
              ))}
            </div>

            {messages.map((item, index) => (
              <div key={`${item.role}-${index}`} className={item.role === "user" ? "ml-8" : "mr-8"}>
                <div
                  className={`rounded-2xl p-4 text-sm leading-7 ${
                    item.role === "user"
                      ? "bg-emerald-700 text-white"
                      : "border border-slate-200 bg-white text-slate-700"
                  }`}
                >
                  <p className="whitespace-pre-wrap">{item.content}</p>
                  {item.role === "assistant" && item.mode && (
                    <p className="mt-2 text-xs text-slate-400">模式：{item.mode} · {item.provider}</p>
                  )}
                </div>
                {item.commands && item.commands.length > 0 && (
                  <div className="mt-2 space-y-2">
                    {item.commands.map((command) => (
                      <div key={command} className="rounded-2xl border border-slate-200 bg-slate-950 p-3">
                        <code className="block overflow-x-auto text-xs text-emerald-100">{command}</code>
                        <div className="mt-2 flex gap-2">
                          <button
                            type="button"
                            onClick={() => void copy(command)}
                            className="inline-flex items-center gap-1 rounded-lg border border-white/10 px-2 py-1 text-xs text-slate-200 hover:text-white"
                          >
                            <Clipboard className="h-3.5 w-3.5" />
                            复制
                          </button>
                          <button
                            type="button"
                            onClick={() => runInTerminal(command)}
                            className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2 py-1 text-xs font-bold text-white hover:bg-emerald-500"
                          >
                            <Terminal className="h-3.5 w-3.5" />
                            发到 SSH
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ))}

            {loading && (
              <div className="mr-8 rounded-2xl border border-slate-200 bg-white p-4 text-sm text-slate-500">
                <Loader2 className="mr-2 inline h-4 w-4 animate-spin" />
                AI 助教正在分析...
              </div>
            )}
          </div>

          <form
            onSubmit={(event) => {
              event.preventDefault();
              void send();
            }}
            className="border-t border-slate-200 bg-white p-4"
          >
            <textarea
              value={input}
              onChange={(event) => setInput(event.target.value)}
              placeholder="粘贴报错、训练日志，或直接问课程问题..."
              className="h-24 w-full resize-none rounded-2xl border border-slate-200 bg-slate-50 p-3 text-sm text-slate-800 outline-none focus:border-emerald-400"
            />
            <button
              type="submit"
              disabled={loading || !input.trim()}
              className="mt-3 inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-emerald-700 px-4 py-3 text-sm font-bold text-white transition-colors hover:bg-emerald-600 disabled:cursor-not-allowed disabled:bg-slate-300"
            >
              <Send className="h-4 w-4" />
              发送给 AI 助教
            </button>
          </form>
        </div>
      )}
    </>
  );
}
