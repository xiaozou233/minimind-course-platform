import { useEffect, useMemo, useState } from "react";
import { Link, useLocation } from "react-router";
import {
  AlertTriangle,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Clipboard,
  Cpu,
  Database,
  FlaskConical,
  GraduationCap,
  Layers,
  LineChart,
  Play,
  RefreshCw,
  Save,
  Rocket,
  Server,
  Sparkles,
  Terminal,
  Users,
  Zap,
} from "lucide-react";
import {
  courseStagesV21,
  deploymentChecklist,
  enterpriseDatasetExamples,
  evaluationCases,
  evaluationRubric,
  type CourseStageV21,
} from "@/data/course.v21";
import GpuMonitorFloat from "@/components/GpuMonitorFloat";
import TerminalPanel from "@/components/TerminalPanel";
import AIAssistantFloat from "@/components/AIAssistantFloat";
import { useAuth } from "@/hooks/useAuth";
import { useTerminal } from "@/hooks/useTerminal";
import { buildApiUrl, sshAPI } from "@/services/api";

type BackendStatus = "checking" | "online" | "offline";
type SshMessage = { type: "success" | "error" | "info"; text: string };

const stageTheme: Record<CourseStageV21["stage"], string> = {
  setup: "border-sky-200 bg-sky-50 text-sky-800",
  pretrain: "border-amber-200 bg-amber-50 text-amber-800",
  dataset: "border-emerald-200 bg-emerald-50 text-emerald-800",
  finetune: "border-violet-200 bg-violet-50 text-violet-800",
  evaluation: "border-rose-200 bg-rose-50 text-rose-800",
  deploy: "border-slate-200 bg-slate-50 text-slate-800",
};

const stageIcon: Record<CourseStageV21["stage"], typeof Terminal> = {
  setup: Terminal,
  pretrain: Cpu,
  dataset: Database,
  finetune: Zap,
  evaluation: LineChart,
  deploy: Rocket,
};

const routeToSection: Record<string, string> = {
  "/course": "pretrain-flow",
  "/dataset": "enterprise-dataset",
  "/evaluation": "evaluation",
  "/deploy": "deployment",
};

async function probeBackend(): Promise<BackendStatus> {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), 2500);
  try {
    const response = await fetch(buildApiUrl("/auth/me"), {
      cache: "no-store",
      signal: controller.signal,
    });
    return response.status === 401 || response.ok ? "online" : "offline";
  } catch {
    return "offline";
  } finally {
    window.clearTimeout(timer);
  }
}

function CopyCommand({ label, command, note }: { label: string; command: string; note: string }) {
  const [copied, setCopied] = useState(false);
  const [sent, setSent] = useState(false);
  const { setOpen, sendCommand, isOpen } = useTerminal();

  const copy = async () => {
    await navigator.clipboard?.writeText(command);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1200);
  };

  const sendToTerminal = () => {
    if (!isOpen) {
      setOpen(true);
      window.setTimeout(() => sendCommand(`__RUN__:${command}`), 450);
    } else {
      sendCommand(`__RUN__:${command}`);
    }
    setSent(true);
    window.setTimeout(() => setSent(false), 1200);
  };

  return (
    <div className="overflow-hidden rounded-xl border border-slate-200 bg-slate-950 shadow-sm">
      <div className="flex items-center justify-between border-b border-white/10 px-4 py-3">
        <div>
          <p className="text-sm font-semibold text-white">{label}</p>
          <p className="mt-1 text-xs text-slate-400">{note}</p>
        </div>
        <button
          type="button"
          onClick={() => void copy()}
          className="inline-flex items-center gap-2 rounded-lg border border-white/10 px-3 py-1.5 text-xs text-slate-200 transition-colors hover:border-emerald-300 hover:text-emerald-200"
        >
          <Clipboard className="h-3.5 w-3.5" />
          {copied ? "已复制" : "复制"}
        </button>
        <button
          type="button"
          onClick={sendToTerminal}
          className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-emerald-500"
        >
          <Terminal className="h-3.5 w-3.5" />
          {sent ? "已发送" : "发送到 SSH 终端"}
        </button>
      </div>
      <pre className="overflow-x-auto px-4 py-4 text-sm leading-relaxed text-emerald-100">
        <code>{command}</code>
      </pre>
    </div>
  );
}

function BackendStatusPanel() {
  const [status, setStatus] = useState<BackendStatus>("checking");

  const refresh = async () => {
    setStatus("checking");
    setStatus(await probeBackend());
  };

  useEffect(() => {
    void refresh();
  }, []);

  const isOnline = status === "online";
  const isChecking = status === "checking";

  return (
    <div
      className={`rounded-2xl border p-5 ${
        isOnline
          ? "border-emerald-200 bg-emerald-50"
          : isChecking
            ? "border-slate-200 bg-white"
            : "border-amber-200 bg-amber-50"
      }`}
    >
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex gap-3">
          <div
            className={`flex h-10 w-10 items-center justify-center rounded-xl ${
              isOnline ? "bg-emerald-100 text-emerald-700" : isChecking ? "bg-slate-100 text-slate-600" : "bg-amber-100 text-amber-700"
            }`}
          >
            {isOnline ? <CheckCircle2 className="h-5 w-5" /> : isChecking ? <Server className="h-5 w-5" /> : <AlertTriangle className="h-5 w-5" />}
          </div>
          <div>
            <p className="font-semibold text-slate-900">
              {isOnline ? "后端服务已连接" : isChecking ? "正在检测后端服务" : "后端服务未连接"}
            </p>
            <p className="mt-1 max-w-2xl text-sm leading-relaxed text-slate-600">
              {isOnline
                ? "登录、SSH 配置、Web SSH、GPU 监控和后续模型评估接口可以继续使用。"
                : "课程内容仍可浏览；如果要使用登录、SSH、GPU 监控或模型评估，请先启动 backend 的 9876 服务。"}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => void refresh()}
          className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm text-slate-700 shadow-sm transition-colors hover:border-emerald-300 hover:text-emerald-700"
        >
          <RefreshCw className={`h-4 w-4 ${isChecking ? "animate-spin" : ""}`} />
          重新检测
        </button>
      </div>
    </div>
  );
}

function parseSshCommand(input: string) {
  const trimmed = input.trim();
  const match = trimmed.match(/^ssh\s+([^@\s]+)@([^\s]+?)(?:\s+-p\s+(\d+))?$/);
  if (!match) return null;
  return {
    username: match[1],
    host: match[2],
    port: Number(match[3] || 22),
  };
}

function explainApiError(err: unknown) {
  if (err instanceof Error) {
    if (err.message.includes("401")) return "登录状态已失效，请重新登录后再保存 SSH 配置。";
    if (err.message.includes("Failed to fetch") || err.message.includes("NetworkError")) {
      return "无法连接后端服务，请确认 backend 的 9876 端口已经启动。";
    }
    return err.message;
  }
  return "操作失败，请检查后端服务、登录状态和网络连接。";
}

function SshConnectPanelV21() {
  const { user } = useAuth();
  const { setOpen } = useTerminal();
  const [sshCommand, setSshCommand] = useState("ssh liuziyi@172.21.1.101 -p 20310");
  const [host, setHost] = useState("");
  const [port, setPort] = useState(22);
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState<SshMessage | null>(null);
  const [saving, setSaving] = useState(false);
  const [savedConfigLabel, setSavedConfigLabel] = useState("");

  useEffect(() => {
    if (!user) return;
    let cancelled = false;
    sshAPI
      .getConfig()
      .then((data) => {
        if (cancelled || !data?.host || !data?.username) return;
        setHost(data.host);
        setPort(data.port || 22);
        setUsername(data.username);
        setSshCommand(`ssh ${data.username}@${data.host} -p ${data.port || 22}`);
        setSavedConfigLabel(`${data.username}@${data.host}:${data.port || 22}`);
      })
      .catch(() => {
        if (!cancelled) setMessage({ type: "info", text: "还没有读取到 SSH 配置，保存一次即可连接终端。" });
      });
    return () => {
      cancelled = true;
    };
  }, [user]);

  const applyCommand = () => {
    const parsed = parseSshCommand(sshCommand);
    if (!parsed) {
      setMessage({ type: "error", text: "SSH 命令格式应为：ssh 用户名@服务器地址 -p 端口号" });
      return false;
    }
    setUsername(parsed.username);
    setHost(parsed.host);
    setPort(parsed.port);
    setMessage({ type: "success", text: "已解析 SSH 命令，请输入服务器密码后保存并连接。" });
    return true;
  };

  const saveAndConnect = async () => {
    if (!user) {
      setMessage({ type: "error", text: "请先登录平台，再保存 SSH 配置。" });
      return;
    }

    let nextHost = host.trim();
    let nextUsername = username.trim();
    let nextPort = port || 22;
    const parsed = parseSshCommand(sshCommand);
    if (parsed) {
      nextHost = parsed.host;
      nextUsername = parsed.username;
      nextPort = parsed.port;
      setHost(parsed.host);
      setUsername(parsed.username);
      setPort(parsed.port);
    }

    if (!nextHost || !nextUsername) {
      setMessage({ type: "error", text: "请填写 SSH 地址和用户名，或使用完整命令：ssh liuziyi@172.21.1.101 -p 20310" });
      return;
    }
    if (!password.trim()) {
      setMessage({ type: "error", text: "请输入学校服务器 SSH 密码。旧配置如果没有密码，终端会认证失败。" });
      return;
    }

    try {
      setSaving(true);
      await sshAPI.saveConfig({
        host: nextHost,
        port: nextPort,
        username: nextUsername,
        password,
      });
      setSavedConfigLabel(`${nextUsername}@${nextHost}:${nextPort}`);
      setMessage({ type: "success", text: "SSH 配置已保存，正在打开 Web SSH 终端并尝试连接。" });
      window.dispatchEvent(new CustomEvent("ssh-config-saved"));
      window.setTimeout(() => setOpen(true), 120);
    } catch (err) {
      setMessage({ type: "error", text: explainApiError(err) });
    } finally {
      setSaving(false);
    }
  };

  const openOnly = () => {
    setOpen(true);
    window.dispatchEvent(new CustomEvent("ssh-config-saved"));
  };

  return (
    <div id="ssh-config-section" className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div>
          <p className="mb-2 flex items-center gap-2 text-xl font-black text-slate-950">
            <Terminal className="h-5 w-5 text-emerald-700" />
            SSH 连接配置
          </p>
          <p className="max-w-2xl text-sm leading-7 text-slate-600">
            这里保存学校服务器的 SSH 信息。保存后会自动打开 Web SSH 终端；后续训练命令里的“发送到 SSH 终端”会直接填入这个终端。
          </p>
        </div>
        {savedConfigLabel && (
          <div className="rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-bold text-emerald-900">
            当前配置：{savedConfigLabel}
          </div>
        )}
      </div>

      {message && (
        <div
          className={`mt-5 rounded-2xl border p-4 text-sm font-semibold ${
            message.type === "success"
              ? "border-emerald-200 bg-emerald-50 text-emerald-800"
              : message.type === "info"
                ? "border-sky-200 bg-sky-50 text-sky-800"
                : "border-rose-200 bg-rose-50 text-rose-800"
          }`}
        >
          {message.text}
        </div>
      )}

      <div className="mt-6 grid gap-4">
        <label className="block">
          <span className="mb-2 block text-sm font-bold text-slate-700">完整 SSH 命令</span>
          <div className="flex flex-col gap-3 sm:flex-row">
            <input
              value={sshCommand}
              onChange={(event) => setSshCommand(event.target.value)}
              placeholder="ssh liuziyi@172.21.1.101 -p 20310"
              className="min-w-0 flex-1 rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm outline-none transition focus:border-emerald-400 focus:ring-4 focus:ring-emerald-100"
            />
            <button
              type="button"
              onClick={applyCommand}
              className="rounded-2xl border border-slate-200 px-5 py-3 text-sm font-bold text-slate-700 hover:border-emerald-300 hover:text-emerald-800"
            >
              解析命令
            </button>
          </div>
        </label>

        <div className="grid gap-4 md:grid-cols-4">
          <label className="block md:col-span-2">
            <span className="mb-2 block text-sm font-bold text-slate-700">服务器地址</span>
            <input
              value={host}
              onChange={(event) => setHost(event.target.value)}
              placeholder="172.21.1.101"
              className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm outline-none transition focus:border-emerald-400 focus:ring-4 focus:ring-emerald-100"
            />
          </label>
          <label className="block">
            <span className="mb-2 block text-sm font-bold text-slate-700">端口</span>
            <input
              type="number"
              value={port}
              onChange={(event) => setPort(Number(event.target.value) || 22)}
              className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm outline-none transition focus:border-emerald-400 focus:ring-4 focus:ring-emerald-100"
            />
          </label>
          <label className="block">
            <span className="mb-2 block text-sm font-bold text-slate-700">用户名</span>
            <input
              value={username}
              onChange={(event) => setUsername(event.target.value)}
              placeholder="liuziyi"
              className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm outline-none transition focus:border-emerald-400 focus:ring-4 focus:ring-emerald-100"
            />
          </label>
        </div>

        <label className="block">
          <span className="mb-2 block text-sm font-bold text-slate-700">SSH 密码</span>
          <input
            type="password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            placeholder="请输入学校服务器 SSH 密码；如果旧配置没存密码，必须在这里重新保存"
            className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm outline-none transition focus:border-emerald-400 focus:ring-4 focus:ring-emerald-100"
          />
        </label>

        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            onClick={() => void saveAndConnect()}
            disabled={saving}
            className="inline-flex items-center gap-2 rounded-2xl bg-emerald-900 px-6 py-3 text-sm font-bold text-white transition hover:bg-emerald-800 disabled:opacity-60"
          >
            <Save className="h-4 w-4" />
            {saving ? "保存中..." : "保存并连接 SSH"}
          </button>
          <button
            type="button"
            onClick={openOnly}
            className="inline-flex items-center gap-2 rounded-2xl border border-slate-200 bg-white px-6 py-3 text-sm font-bold text-slate-700 transition hover:border-emerald-300 hover:text-emerald-800"
          >
            <Terminal className="h-4 w-4" />
            只打开终端
          </button>
        </div>
      </div>
    </div>
  );
}

function PublicAccessPanel() {
  const [shareUrl, setShareUrl] = useState("https://minimind-course.your-school-domain.edu.cn");
  const [copied, setCopied] = useState(false);

  const copyShareUrl = async () => {
    await navigator.clipboard?.writeText(shareUrl);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1200);
  };

  return (
    <div className="rounded-3xl border border-emerald-300/30 bg-emerald-300/10 p-6">
      <p className="mb-2 flex items-center gap-2 text-xl font-black text-white">
        <Rocket className="h-5 w-5 text-emerald-300" />
        对外分享网址
      </p>
      <p className="mb-5 text-sm leading-7 text-slate-300">
        这个区域面向最终发布：上线后把正式域名填在这里，发给学生或企业职员即可访问课程平台。当前的 localhost 只适合本机预览，不能直接发给别人访问。
      </p>
      <div className="rounded-2xl border border-white/10 bg-slate-950/60 p-4">
        <label className="mb-2 block text-xs font-bold uppercase tracking-[0.2em] text-emerald-300">
          Share Link
        </label>
        <div className="flex flex-col gap-3 sm:flex-row">
          <input
            value={shareUrl}
            onChange={(event) => setShareUrl(event.target.value)}
            className="min-w-0 flex-1 rounded-xl border border-white/10 bg-white/5 px-4 py-3 text-sm text-white outline-none transition focus:border-emerald-300"
          />
          <button
            type="button"
            onClick={() => void copyShareUrl()}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-500 px-5 py-3 text-sm font-black text-slate-950 transition hover:bg-emerald-400"
          >
            <Clipboard className="h-4 w-4" />
            {copied ? "已复制" : "复制网址"}
          </button>
        </div>
      </div>
      <div className="mt-5 grid gap-3 md:grid-cols-3">
        {[
          ["学生", "打开网址后浏览课程，登录后配置 SSH 并完成训练实验。"],
          ["企业职员", "打开网址后进入岗位数据集和模型评估模块，体验岗位 AI 助手流程。"],
          ["教师/管理员", "维护账号、后端、SSH/GPU、MiniMind API 和课堂故障处理。"],
        ].map(([title, desc]) => (
          <div key={title} className="rounded-2xl border border-white/10 bg-white/5 p-4">
            <p className="font-black text-white">{title}</p>
            <p className="mt-2 text-sm leading-6 text-slate-300">{desc}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

function SectionTitle({
  eyebrow,
  title,
  desc,
  tone = "light",
}: {
  eyebrow: string;
  title: string;
  desc: string;
  tone?: "light" | "dark";
}) {
  const isDark = tone === "dark";
  return (
    <div className="mb-8">
      <p className={`mb-3 text-xs font-bold uppercase tracking-[0.28em] ${isDark ? "text-emerald-300" : "text-emerald-700"}`}>{eyebrow}</p>
      <h2 className={`text-3xl font-black tracking-tight md:text-4xl ${isDark ? "text-white" : "text-slate-950"}`}>{title}</h2>
      <p className={`mt-4 max-w-3xl text-base leading-8 ${isDark ? "text-slate-300" : "text-slate-600"}`}>{desc}</p>
    </div>
  );
}

function StageCard({ stage }: { stage: CourseStageV21 }) {
  const Icon = stageIcon[stage.stage];
  const [open, setOpen] = useState(stage.stage === "pretrain");

  return (
    <article className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm transition-shadow hover:shadow-md">
      <div className="flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between">
        <div className="flex gap-4">
          <div className={`flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl border ${stageTheme[stage.stage]}`}>
            <Icon className="h-6 w-6" />
          </div>
          <div>
            <div className="mb-2 flex flex-wrap items-center gap-2">
              <span className="rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-xs font-semibold text-slate-600">{stage.day}</span>
              <span className={`rounded-full border px-3 py-1 text-xs font-semibold ${stageTheme[stage.stage]}`}>{stage.stage}</span>
            </div>
            <h3 className="text-2xl font-black text-slate-950">{stage.title}</h3>
            <p className="mt-2 text-slate-500">{stage.subtitle}</p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 transition-colors hover:border-emerald-300 hover:text-emerald-700"
        >
          {open ? "收起细节" : "展开细节"}
        </button>
      </div>

      <div className="mt-6 grid gap-4 md:grid-cols-2">
        <div className="rounded-2xl bg-slate-50 p-5">
          <p className="text-sm font-bold text-slate-900">学习目标</p>
          <p className="mt-2 text-sm leading-7 text-slate-600">{stage.goal}</p>
        </div>
        <div className="rounded-2xl bg-emerald-50 p-5">
          <p className="text-sm font-bold text-emerald-900">为什么放在这里</p>
          <p className="mt-2 text-sm leading-7 text-emerald-800">{stage.whyNow}</p>
        </div>
      </div>

      <div className="mt-6 grid gap-3 md:grid-cols-2">
        {stage.keyPoints.map((point) => (
          <div key={point} className="flex gap-3 rounded-2xl border border-slate-100 bg-white p-4">
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
            <span className="text-sm leading-6 text-slate-600">{point}</span>
          </div>
        ))}
      </div>

      {open && (
        <div className="mt-8 space-y-8">
          <div>
            <h4 className="mb-4 flex items-center gap-2 text-lg font-black text-slate-950">
              <FlaskConical className="h-5 w-5 text-emerald-700" />
              实验任务与交付物
            </h4>
            <div className="grid gap-4 lg:grid-cols-3">
              {stage.tasks.map((task) => (
                <div key={task.title} className="rounded-2xl border border-slate-200 bg-slate-50 p-5">
                  <p className="font-bold text-slate-900">{task.title}</p>
                  <p className="mt-2 text-sm leading-7 text-slate-600">{task.detail}</p>
                  <p className="mt-4 rounded-xl bg-white p-3 text-xs leading-6 text-slate-500">
                    <span className="font-bold text-slate-700">交付：</span>
                    {task.deliverable}
                  </p>
                </div>
              ))}
            </div>
          </div>

          <div className="grid gap-4 lg:grid-cols-2">
            {stage.commands.map((cmd) => (
              <CopyCommand key={cmd.label} {...cmd} />
            ))}
          </div>

          <div className="grid gap-6 lg:grid-cols-3">
            <div className="rounded-2xl border border-emerald-100 bg-emerald-50 p-5">
              <p className="font-bold text-emerald-900">预期现象</p>
              <ul className="mt-3 space-y-2">
                {stage.expectedOutput.map((item) => (
                  <li key={item} className="text-sm leading-6 text-emerald-800">· {item}</li>
                ))}
              </ul>
            </div>
            <div className="rounded-2xl border border-amber-100 bg-amber-50 p-5">
              <p className="font-bold text-amber-900">常见失败与处理</p>
              <ul className="mt-3 space-y-3">
                {stage.commonErrors.map((item) => (
                  <li key={item.problem} className="text-sm leading-6 text-amber-900">
                    <span className="font-bold">{item.problem}：</span>
                    {item.solution}
                  </li>
                ))}
              </ul>
            </div>
            <div className="rounded-2xl border border-sky-100 bg-sky-50 p-5">
              <p className="font-bold text-sky-900">延伸任务</p>
              <ul className="mt-3 space-y-2">
                {stage.extension.map((item) => (
                  <li key={item} className="text-sm leading-6 text-sky-900">· {item}</li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      )}
    </article>
  );
}

export default function HomeV21() {
  const location = useLocation();
  const { user, isLoading, isAdmin, logout } = useAuth();
  const { setOpen } = useTerminal();
  const [activeStage, setActiveStage] = useState("pretrain");
  const totalAverage = useMemo(
    () => Math.round(evaluationCases.reduce((sum, item) => sum + item.totalScore, 0) / evaluationCases.length),
    []
  );

  useEffect(() => {
    const sectionId = routeToSection[location.pathname];
    if (!sectionId) return;
    window.setTimeout(() => {
      document.getElementById(sectionId)?.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 80);
  }, [location.pathname]);

  return (
    <div className="min-h-screen bg-[#f8fbfa] text-slate-900">
      <header className="sticky top-0 z-50 border-b border-slate-200 bg-white/90 backdrop-blur">
        <div className="mx-auto flex max-w-[1440px] items-center justify-between px-6 py-4">
          <Link to="/" className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-emerald-900 text-white">
              <Terminal className="h-5 w-5" />
            </div>
            <div>
              <p className="text-base font-black leading-tight">MiniMind AI 训练课程平台 V2.1</p>
              <p className="text-xs text-slate-500">Pretrain 优先启动 · 企业岗位数据集 · 模型评估</p>
            </div>
          </Link>
          <nav className="flex items-center gap-2 overflow-x-auto">
            {[
              ["/course", "课程顺序"],
              ["/dataset", "岗位数据"],
              ["/evaluation", "模型评估"],
              ["/deploy", "部署"],
            ].map(([href, label]) => (
              <Link key={href} to={href} className="rounded-xl px-3 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-100 hover:text-emerald-800">
                {label}
              </Link>
            ))}
            <button
              type="button"
              onClick={() => setOpen(true)}
              className="rounded-xl border border-slate-200 px-3 py-2 text-sm font-semibold text-slate-700 hover:border-emerald-300 hover:text-emerald-800"
            >
              SSH 终端
            </button>
            {isLoading ? (
              <span className="rounded-xl bg-slate-100 px-4 py-2 text-sm font-semibold text-slate-500">检查登录...</span>
            ) : user ? (
              <div className="flex items-center gap-2 rounded-2xl border border-emerald-200 bg-emerald-50 px-3 py-2">
                <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" />
                <span className="text-sm font-bold text-emerald-900">已登录：{user.name}</span>
                {isAdmin && (
                  <Link to="/admin" className="rounded-lg bg-white px-2 py-1 text-xs font-bold text-emerald-800">
                    管理
                  </Link>
                )}
                <button type="button" onClick={logout} className="text-xs font-bold text-slate-500 hover:text-rose-600">
                  退出
                </button>
              </div>
            ) : (
              <Link to="/login" className="rounded-xl bg-emerald-900 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-800">
                登录平台
              </Link>
            )}
          </nav>
        </div>
      </header>

      <main>
        <section className="relative overflow-hidden border-b border-emerald-100 bg-[radial-gradient(circle_at_20%_20%,rgba(16,185,129,0.18),transparent_34%),linear-gradient(135deg,#ecfdf5_0%,#ffffff_46%,#eff6ff_100%)]">
          <div className="absolute right-[-120px] top-[-120px] h-80 w-80 rounded-full bg-emerald-200/40 blur-3xl" />
          <div className="mx-auto grid max-w-[1440px] gap-10 px-6 py-16 lg:grid-cols-[1.08fr_0.92fr] lg:py-24">
            <div>
              <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-white/80 px-4 py-2 text-sm font-semibold text-emerald-800 shadow-sm">
                <GraduationCap className="h-4 w-4" />
                面向学生与企业职员的 AI 训练实践课程
              </div>
              <h1 className="max-w-4xl text-5xl font-black tracking-tight text-slate-950 md:text-7xl">
                先启动训练，再理解训练
              </h1>
              <p className="mt-6 max-w-3xl text-lg leading-9 text-slate-600">
                V2.1 将课程顺序调整为“注册登录 → SSH/GPU 配置 → 立即启动 Pretrain → 数据集构建 → SFT/LoRA 岗位适配 → 模型评估 → 学校服务器部署”。
                Pretrain 作为新手引导先跑起来，企业职员模板则以文书工作者为例，完成从规范资料到可训练数据、再到岗位 AI 助手的闭环。
              </p>
              <div className="mt-8 flex flex-wrap gap-3">
                <Link to="/course" className="inline-flex items-center gap-2 rounded-2xl bg-emerald-900 px-6 py-3 font-bold text-white shadow-lg shadow-emerald-900/15 hover:bg-emerald-800">
                  <Play className="h-4 w-4" />
                  查看课程顺序
                </Link>
                <Link to="/dataset" className="inline-flex items-center gap-2 rounded-2xl border border-slate-200 bg-white px-6 py-3 font-bold text-slate-700 hover:border-emerald-300 hover:text-emerald-800">
                  <Database className="h-4 w-4" />
                  岗位数据集模板
                </Link>
                <button
                  type="button"
                  onClick={() => setOpen(true)}
                  className="inline-flex items-center gap-2 rounded-2xl border border-slate-200 bg-white px-6 py-3 font-bold text-slate-700 hover:border-emerald-300 hover:text-emerald-800"
                >
                  <Terminal className="h-4 w-4" />
                  打开 SSH 终端
                </button>
              </div>
              <div className="mt-10 grid gap-4 sm:grid-cols-3">
                {[
                  ["6", "课程阶段"],
                  ["100", "评估总分"],
                  ["8998", "MiniMind API"],
                ].map(([value, label]) => (
                  <div key={label} className="rounded-3xl border border-white bg-white/75 p-5 shadow-sm">
                    <p className="text-3xl font-black text-emerald-900">{value}</p>
                    <p className="mt-1 text-sm text-slate-500">{label}</p>
                  </div>
                ))}
              </div>
            </div>
            <div className="space-y-5">
              <BackendStatusPanel />
              <SshConnectPanelV21 />
            </div>
          </div>
        </section>

        <section id="pretrain-flow" className="mx-auto max-w-[1440px] px-6 py-16">
          <SectionTitle
            eyebrow="Course Flow"
            title="课程顺序：注册配置后立即进入 Pretrain"
            desc="Pretrain 是耗时最长但最能建立训练直觉的阶段，所以它被前置为新手指导任务。学员先把训练跑起来，再利用等待时间学习数据、微调、评估和部署。"
          />
          <div className="mb-8 flex gap-2 overflow-x-auto pb-2">
            {courseStagesV21.map((stage) => (
              <button
                key={stage.id}
                type="button"
                onClick={() => {
                  setActiveStage(stage.id);
                  document.getElementById(stage.id)?.scrollIntoView({ behavior: "smooth", block: "start" });
                }}
                className={`shrink-0 rounded-2xl border px-4 py-2 text-sm font-bold transition-colors ${
                  activeStage === stage.id ? "border-emerald-700 bg-emerald-900 text-white" : "border-slate-200 bg-white text-slate-600 hover:border-emerald-300"
                }`}
              >
                {stage.day} · {stage.title}
              </button>
            ))}
          </div>
          <div className="space-y-6">
            {courseStagesV21.map((stage) => (
              <div key={stage.id} id={stage.id} onMouseEnter={() => setActiveStage(stage.id)}>
                <StageCard stage={stage} />
              </div>
            ))}
          </div>
        </section>

        <section id="enterprise-dataset" className="border-y border-slate-200 bg-white">
          <div className="mx-auto max-w-[1440px] px-6 py-16">
            <SectionTitle
              eyebrow="Enterprise Template"
              title="企业职员模板：文书工作者 AI 助手"
              desc="课程默认用文书工作者做模板，让学员把企业规范、示例材料、常见问题和反例整理成 MiniMind 可学习的数据。MiniMind 能力有限，所以这里选择轻量 SFT/LoRA，而不是重新做完整 Pretrain。"
            />
            <div className="grid gap-6 lg:grid-cols-4">
              {[
                ["写作规范", "公文格式、通知格式、邮件语气、报告结构。"],
                ["优秀示例", "会议通知、工作总结、申请书、会议纪要。"],
                ["常见问题", "怎么写标题、怎么压缩内容、怎么改正式。"],
                ["反例材料", "格式错误、语气不当、逻辑混乱、表达冗余。"],
              ].map(([title, desc]) => (
                <div key={title} className="rounded-3xl border border-slate-200 bg-slate-50 p-6">
                  <p className="text-lg font-black text-slate-950">{title}</p>
                  <p className="mt-3 text-sm leading-7 text-slate-600">{desc}</p>
                </div>
              ))}
            </div>
            <div className="mt-8 overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">
              <div className="border-b border-slate-200 bg-slate-50 px-6 py-4">
                <p className="font-black text-slate-950">instruction/output 样例</p>
                <p className="mt-1 text-sm text-slate-500">学员可以替换岗位名称、规范来源、常见任务和回答风格。</p>
              </div>
              <div className="divide-y divide-slate-100">
                {enterpriseDatasetExamples.map((item) => (
                  <div key={item.instruction} className="grid gap-4 p-6 lg:grid-cols-[0.8fr_1.2fr]">
                    <div>
                      <div className="mb-3 flex flex-wrap gap-2">
                        <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-800">{item.role}</span>
                        <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-bold text-slate-600">{item.sourceType}</span>
                      </div>
                      <p className="font-bold text-slate-900">{item.instruction}</p>
                      {item.input && <p className="mt-3 rounded-2xl bg-slate-50 p-4 text-sm leading-7 text-slate-600">{item.input}</p>}
                    </div>
                    <div>
                      <p className="mb-2 text-xs font-bold uppercase tracking-[0.2em] text-slate-400">期望输出</p>
                      <pre className="whitespace-pre-wrap rounded-2xl bg-slate-950 p-5 text-sm leading-7 text-emerald-50">{item.output}</pre>
                      <div className="mt-3 flex flex-wrap gap-2">
                        {item.tags.map((tag) => (
                          <span key={tag} className="rounded-full border border-slate-200 px-3 py-1 text-xs text-slate-500">{tag}</span>
                        ))}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        <section id="evaluation" className="mx-auto max-w-[1440px] px-6 py-16">
          <SectionTitle
            eyebrow="Evaluation"
            title="模型评估：给每个学员的 MiniMind 打分"
            desc="评估采用固定测试集、岗位测试集和人工复核三层方法，默认 100 分制，帮助学员判断数据和训练是否真的提升了模型。"
          />
          <div className="grid gap-6 lg:grid-cols-[0.75fr_1.25fr]">
            <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
              <div className="mb-6 flex items-end justify-between">
                <div>
                  <p className="text-sm font-bold text-slate-500">样例平均分</p>
                  <p className="mt-1 text-5xl font-black text-emerald-900">{totalAverage}</p>
                </div>
                <Sparkles className="h-10 w-10 text-emerald-700" />
              </div>
              <div className="space-y-4">
                {evaluationRubric.map((item) => (
                  <div key={item.name}>
                    <div className="mb-1 flex justify-between text-sm">
                      <span className="font-bold text-slate-800">{item.name}</span>
                      <span className="text-slate-500">{item.score} 分</span>
                    </div>
                    <div className="h-2 overflow-hidden rounded-full bg-slate-100">
                      <div className="h-full rounded-full bg-emerald-700" style={{ width: `${item.score}%` }} />
                    </div>
                    <p className="mt-1 text-xs leading-5 text-slate-500">{item.description}</p>
                  </div>
                ))}
              </div>
            </div>
            <div className="space-y-4">
              {evaluationCases.map((item) => (
                <div key={item.question} className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
                  <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
                    <div>
                      <p className="text-sm font-bold text-slate-400">测试题</p>
                      <p className="mt-1 font-black text-slate-950">{item.question}</p>
                    </div>
                    <div className="rounded-2xl bg-emerald-50 px-5 py-3 text-center">
                      <p className="text-xs font-bold text-emerald-700">总分</p>
                      <p className="text-2xl font-black text-emerald-900">{item.totalScore}</p>
                    </div>
                  </div>
                  <p className="mt-4 rounded-2xl bg-slate-50 p-4 text-sm leading-7 text-slate-600">
                    <span className="font-bold text-slate-800">模型回答：</span>
                    {item.modelAnswer}
                  </p>
                  <p className="mt-3 text-sm leading-7 text-slate-600">
                    <span className="font-bold text-slate-800">评分要点：</span>
                    {item.reference}
                  </p>
                  <p className="mt-3 text-sm leading-7 text-emerald-800">
                    <span className="font-bold">改进建议：</span>
                    {item.feedback}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section id="deployment" className="border-t border-slate-200 bg-slate-950 text-white">
          <div className="mx-auto max-w-[1440px] px-6 py-16">
            <SectionTitle
              eyebrow="Deployment"
              title="发布成一个可以直接分享的网址"
              desc="这一块不再展示本地启动命令，而是说明最终上线形态：课程平台部署在学校服务器，访问者只需要打开一个固定网址，不需要自己安装 Node、Go 或 MiniMind。"
              tone="dark"
            />
            <div className="grid gap-6 lg:grid-cols-[0.95fr_1.05fr]">
              <div className="rounded-3xl border border-white/10 bg-white/5 p-6">
                <p className="mb-4 flex items-center gap-2 text-xl font-black">
                  <Layers className="h-5 w-5 text-emerald-300" />
                  对外访问要求
                </p>
                <div className="space-y-3">
                  {deploymentChecklist.map((item) => (
                    <div key={item} className="flex gap-3 rounded-2xl bg-white/5 p-4 text-sm leading-6 text-slate-200">
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-300" />
                      {item}
                    </div>
                  ))}
                </div>
              </div>
              <PublicAccessPanel />
            </div>
          </div>
        </section>

        <footer className="border-t border-slate-200 bg-white">
          <div className="mx-auto flex max-w-[1440px] flex-col gap-4 px-6 py-8 text-sm text-slate-500 md:flex-row md:items-center md:justify-between">
            <div className="flex items-center gap-2">
              <Users className="h-4 w-4 text-emerald-700" />
              MiniMind AI 训练课程平台 V2.1 · 面向学生与企业职员
            </div>
            <div className="flex items-center gap-2">
              <BookOpen className="h-4 w-4 text-emerald-700" />
              Pretrain 新手引导 · 岗位数据集 · SFT/LoRA · 模型评估 · 学校服务器部署
            </div>
          </div>
        </footer>
      </main>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="fixed bottom-4 right-4 z-[210] inline-flex items-center gap-2 rounded-xl bg-emerald-900 px-4 py-3 text-sm font-bold text-white shadow-lg shadow-emerald-900/20 transition-colors hover:bg-emerald-800"
      >
        <Terminal className="h-5 w-5" />
        SSH 终端
      </button>
      <div className="minimind-v21-terminal-shell">
        <style>{`.minimind-v21-terminal-shell > button.fixed { display: none; }`}</style>
        <TerminalPanel />
      </div>
      <GpuMonitorFloat />
      <AIAssistantFloat />
    </div>
  );
}
