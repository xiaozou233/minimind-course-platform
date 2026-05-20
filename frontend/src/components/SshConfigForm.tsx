import { useState, useEffect } from "react";
import { Server, Save, Trash2, Check, AlertCircle } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { sshAPI } from "@/services/api";

export default function SshConfigForm() {
  const { user } = useAuth();
  const [host, setHost] = useState("");
  const [port, setPort] = useState(22);
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);
  const [configData, setConfigData] = useState<any>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (user) {
      loadConfig();
    }
  }, [user]);

  const loadConfig = async () => {
    try {
      const data = await sshAPI.getConfig();
      if (data) {
        setConfigData(data);
        setHost(data.host || "");
        setPort(data.port || 22);
        setUsername(data.username || "");
        setPassword(data.password || "");
      }
    } catch (err) {
      // No config saved yet
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setMessage(null);
    if (!host.trim() || !username.trim()) {
      setMessage({ type: "error", text: "主机地址和用户名不能为空" });
      return;
    }
    try {
      setLoading(true);
      await sshAPI.saveConfig({
        host: host.trim(),
        port: port || 22,
        username: username.trim(),
        password: password || undefined,
      });
      setMessage({ type: "success", text: "配置已保存" });
      await loadConfig();
      window.dispatchEvent(new CustomEvent("ssh-config-saved"));
    } catch (err: any) {
      setMessage({ type: "error", text: err.message || "保存失败" });
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async () => {
    if (!confirm("确定要删除 SSH 配置吗？")) return;
    try {
      setLoading(true);
      await sshAPI.deleteConfig();
      setMessage({ type: "success", text: "配置已删除" });
      setConfigData(null);
      setHost("");
      setPort(22);
      setUsername("");
      setPassword("");
      window.dispatchEvent(new CustomEvent("ssh-config-deleted"));
    } catch (err: any) {
      setMessage({ type: "error", text: err.message || "删除失败" });
    } finally {
      setLoading(false);
    }
  };

  if (!user) {
    return (
      <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm">
        <div className="flex items-center gap-2 mb-4">
          <Server className="w-5 h-5 text-[#37655B]" />
          <h3 className="text-lg font-semibold text-[#1E293B]">SSH 连接信息</h3>
        </div>
        <p className="text-slate-500 text-sm">请先登录以配置 SSH 连接</p>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm" id="ssh-config">
      <div className="flex items-center gap-2 mb-6">
        <Server className="w-5 h-5 text-[#37655B]" />
        <h3 className="text-lg font-semibold text-[#1E293B]">SSH 连接信息</h3>
      </div>

      {message && (
        <div className={`mb-4 p-3 rounded-lg text-sm flex items-center gap-2 ${
          message.type === "success"
            ? "bg-green-50 text-green-700 border border-green-200"
            : "bg-red-50 text-red-700 border border-red-200"
        }`}>
          {message.type === "success" ? <Check className="w-4 h-4" /> : <AlertCircle className="w-4 h-4" />}
          {message.text}
        </div>
      )}

      <form onSubmit={handleSave} className="space-y-4">
        <div>
          <label className="block text-sm text-[#1E293B] mb-1.5 font-medium">主机地址 <span className="text-red-500">*</span></label>
          <input type="text" value={host} onChange={(e) => setHost(e.target.value)}
            placeholder="例如: gpu.example.com 或 192.168.1.100"
            className="w-full px-4 py-2.5 border border-slate-200 text-[#1E293B] text-sm rounded-lg outline-none focus:border-[#37655B] focus:ring-2 focus:ring-[#37655B]/10 transition-all placeholder:text-slate-400 bg-slate-50" />
        </div>
        <div>
          <label className="block text-sm text-[#1E293B] mb-1.5 font-medium">端口</label>
          <input type="number" value={port} onChange={(e) => setPort(parseInt(e.target.value) || 22)}
            min={1} max={65535}
            className="w-full px-4 py-2.5 border border-slate-200 text-[#1E293B] text-sm rounded-lg outline-none focus:border-[#37655B] focus:ring-2 focus:ring-[#37655B]/10 transition-all bg-slate-50" />
        </div>
        <div>
          <label className="block text-sm text-[#1E293B] mb-1.5 font-medium">用户名 <span className="text-red-500">*</span></label>
          <input type="text" value={username} onChange={(e) => setUsername(e.target.value)}
            placeholder="例如: user"
            className="w-full px-4 py-2.5 border border-slate-200 text-[#1E293B] text-sm rounded-lg outline-none focus:border-[#37655B] focus:ring-2 focus:ring-[#37655B]/10 transition-all placeholder:text-slate-400 bg-slate-50" />
        </div>
        <div>
          <label className="block text-sm text-[#1E293B] mb-1.5 font-medium">密码或密钥 <span className="text-slate-400 text-xs">（可选）</span></label>
          <input type="password" value={password} onChange={(e) => setPassword(e.target.value)}
            placeholder="留空将使用 SSH 密钥认证"
            className="w-full px-4 py-2.5 border border-slate-200 text-[#1E293B] text-sm rounded-lg outline-none focus:border-[#37655B] focus:ring-2 focus:ring-[#37655B]/10 transition-all placeholder:text-slate-400 bg-slate-50" />
        </div>
        <div className="flex items-center gap-3 pt-2">
          <button type="submit" disabled={loading}
            className="flex items-center gap-2 px-5 py-2.5 bg-[#37655B] hover:bg-[#2d5249] disabled:opacity-50 text-white text-sm font-medium rounded-lg transition-colors">
            <Save className="w-4 h-4" />
            {loading ? "保存中..." : "保存配置"}
          </button>
          {configData && (
            <button type="button" onClick={handleDelete} disabled={loading}
              className="flex items-center gap-2 px-4 py-2.5 border border-red-300 text-red-600 text-sm rounded-lg hover:bg-red-50 transition-colors disabled:opacity-50">
              <Trash2 className="w-4 h-4" />
              删除配置
            </button>
          )}
        </div>
      </form>

      {configData && (
        <div className="mt-4 p-3 bg-[#F0FDF4] rounded-lg border border-[#37655B]/20">
          <p className="text-[#37655B] font-mono text-sm">
            已配置: {configData.username}@{configData.host}:{configData.port}
          </p>
        </div>
      )}
    </div>
  );
}
