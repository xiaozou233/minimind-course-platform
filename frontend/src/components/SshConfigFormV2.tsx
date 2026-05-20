import { useEffect, useState } from "react";
import { AlertCircle, Check, Save, Server, Terminal, Trash2 } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { sshAPI } from "@/services/api";

type Message = { type: "success" | "error" | "info"; text: string };

function parseSshCommand(input: string) {
  const trimmed = input.trim();
  const match = trimmed.match(/^ssh\s+([^@\s]+)@([^\s]+?)(?:\s+-p\s+(\d+))?$/);
  if (match) {
    return { username: match[1], host: match[2], port: Number(match[3] || 22) };
  }
  return null;
}

function getErrorMessage(err: unknown) {
  if (err instanceof Error) {
    if (err.message.includes("Failed to fetch") || err.message.includes("NetworkError")) {
      return "无法连接后端服务。请先确认 backend 已在 9876 端口启动。";
    }
    if (err.message.includes("401")) {
      return "登录状态已失效，请先重新登录后再保存 SSH 配置。";
    }
    return err.message;
  }
  return "操作失败，请检查后端服务和网络连接。";
}

export default function SshConfigFormV2() {
  const { user } = useAuth();
  const [sshCommand, setSshCommand] = useState("");
  const [host, setHost] = useState("");
  const [port, setPort] = useState(22);
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState<Message | null>(null);
  const [configData, setConfigData] = useState<any>(null);
  const [loading, setLoading] = useState(false);

  const loadConfig = async () => {
    if (!user) return;
    try {
      const data = await sshAPI.getConfig();
      if (data) {
        setConfigData(data);
        setHost(data.host || "");
        setPort(data.port || 22);
        setUsername(data.username || "");
        setSshCommand(data.username && data.host ? `ssh ${data.username}@${data.host} -p ${data.port || 22}` : "");
      }
    } catch (err) {
      setMessage({ type: "info", text: getErrorMessage(err) });
    }
  };

  useEffect(() => {
    void loadConfig();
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
    setMessage({ type: "success", text: "已解析 SSH 命令，确认密码后可保存配置。" });
    return true;
  };

  const handleSave = async (event: React.FormEvent) => {
    event.preventDefault();
    setMessage(null);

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
      setMessage({ type: "error", text: "请填写 SSH 地址，或使用完整命令：ssh liuziyi@172.21.1.101 -p 20310" });
      return;
    }

    try {
      setLoading(true);
      await sshAPI.saveConfig({
        host: nextHost,
        port: nextPort,
        username: nextUsername,
        password: password || undefined,
      });
      setMessage({ type: "success", text: "SSH 配置已保存。现在可以点击 Web SSH 终端连接。" });
      await loadConfig();
      window.dispatchEvent(new CustomEvent("ssh-config-saved"));
    } catch (err) {
      setMessage({ type: "error", text: getErrorMessage(err) });
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async () => {
    if (!confirm("确定要删除 SSH 配置吗？")) return;
    try {
      setLoading(true);
      await sshAPI.deleteConfig();
      setConfigData(null);
      setHost("");
      setPort(22);
      setUsername("");
      setPassword("");
      setSshCommand("");
      setMessage({ type: "success", text: "配置已删除。" });
      window.dispatchEvent(new CustomEvent("ssh-config-deleted"));
    } catch (err) {
      setMessage({ type: "error", text: getErrorMessage(err) });
    } finally {
      setLoading(false);
    }
  };

  if (!user) {
    return (
      <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="mb-4 flex items-center gap-2">
          <Server className="h-5 w-5 text-[#37655B]" />
          <h3 className="text-lg font-semibold text-[#1E293B]">SSH 连接信息 V2</h3>
        </div>
        <p className="text-sm leading-relaxed text-slate-500">
          课程内容可以直接浏览；保存 SSH 配置和打开 Web SSH 终端需要先登录。
        </p>
      </div>
    );
  }

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm" id="ssh-config">
      <div className="mb-6 flex items-center gap-2">
        <Server className="h-5 w-5 text-[#37655B]" />
        <h3 className="text-lg font-semibold text-[#1E293B]">SSH 连接信息 V2</h3>
      </div>

      {message && (
        <div className={`mb-4 flex items-center gap-2 rounded-lg border p-3 text-sm ${
          message.type === "success"
            ? "border-green-200 bg-green-50 text-green-700"
            : message.type === "info"
            ? "border-blue-200 bg-blue-50 text-blue-700"
            : "border-red-200 bg-red-50 text-red-700"
        }`}>
          {message.type === "success" ? <Check className="h-4 w-4" /> : <AlertCircle className="h-4 w-4" />}
          {message.text}
        </div>
      )}

      <form onSubmit={handleSave} className="space-y-4">
        <div>
          <label className="mb-1.5 block text-sm font-medium text-[#1E293B]">完整 SSH 命令</label>
          <div className="flex gap-2">
            <input
              type="text"
              value={sshCommand}
              onChange={(event) => setSshCommand(event.target.value)}
              placeholder="ssh liuziyi@172.21.1.101 -p 20310"
              className="w-full rounded-lg border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm text-[#1E293B] outline-none transition-all placeholder:text-slate-400 focus:border-[#37655B] focus:ring-2 focus:ring-[#37655B]/10"
            />
            <button
              type="button"
              onClick={applyCommand}
              className="inline-flex shrink-0 items-center gap-2 rounded-lg border border-slate-200 px-4 py-2.5 text-sm text-slate-600 transition-colors hover:border-[#37655B] hover:text-[#37655B]"
            >
              <Terminal className="h-4 w-4" />
              解析
            </button>
          </div>
        </div>

        <div className="grid gap-4 md:grid-cols-3">
          <div>
            <label className="mb-1.5 block text-sm font-medium text-[#1E293B]">主机地址</label>
            <input type="text" value={host} onChange={(event) => setHost(event.target.value)}
              className="w-full rounded-lg border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm text-[#1E293B] outline-none focus:border-[#37655B] focus:ring-2 focus:ring-[#37655B]/10" />
          </div>
          <div>
            <label className="mb-1.5 block text-sm font-medium text-[#1E293B]">端口</label>
            <input type="number" min={1} max={65535} value={port} onChange={(event) => setPort(Number(event.target.value) || 22)}
              className="w-full rounded-lg border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm text-[#1E293B] outline-none focus:border-[#37655B] focus:ring-2 focus:ring-[#37655B]/10" />
          </div>
          <div>
            <label className="mb-1.5 block text-sm font-medium text-[#1E293B]">用户名</label>
            <input type="text" value={username} onChange={(event) => setUsername(event.target.value)}
              className="w-full rounded-lg border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm text-[#1E293B] outline-none focus:border-[#37655B] focus:ring-2 focus:ring-[#37655B]/10" />
          </div>
        </div>

        <div>
          <label className="mb-1.5 block text-sm font-medium text-[#1E293B]">SSH 密码 <span className="text-xs text-slate-400">保存后可留空</span></label>
          <input type="password" value={password} onChange={(event) => setPassword(event.target.value)}
            placeholder="输入学校服务器 SSH 密码"
            className="w-full rounded-lg border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm text-[#1E293B] outline-none transition-all placeholder:text-slate-400 focus:border-[#37655B] focus:ring-2 focus:ring-[#37655B]/10" />
        </div>

        <div className="flex flex-wrap items-center gap-3 pt-2">
          <button type="submit" disabled={loading}
            className="inline-flex items-center gap-2 rounded-lg bg-[#37655B] px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#2d5249] disabled:opacity-50">
            <Save className="h-4 w-4" />
            {loading ? "保存中..." : "保存配置"}
          </button>
          {configData && (
            <button type="button" onClick={handleDelete} disabled={loading}
              className="inline-flex items-center gap-2 rounded-lg border border-red-300 px-4 py-2.5 text-sm text-red-600 transition-colors hover:bg-red-50 disabled:opacity-50">
              <Trash2 className="h-4 w-4" />
              删除配置
            </button>
          )}
        </div>
      </form>

      {configData && (
        <div className="mt-4 rounded-lg border border-[#37655B]/20 bg-[#F0FDF4] p-3">
          <p className="font-mono text-sm text-[#37655B]">
            已配置: {configData.username}@{configData.host}:{configData.port}
          </p>
        </div>
      )}
    </div>
  );
}
