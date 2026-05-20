import { useEffect, useState } from "react";
import { AlertTriangle, CheckCircle2, RefreshCw, Server } from "lucide-react";
import { buildApiUrl } from "@/services/api";

type BackendStatus = "checking" | "online" | "offline";

async function probeBackend() {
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

export default function BackendStatusBannerV2() {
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
    <div className={`rounded-xl border p-4 shadow-sm ${
      isOnline
        ? "border-emerald-200 bg-emerald-50"
        : isChecking
        ? "border-slate-200 bg-white"
        : "border-amber-200 bg-amber-50"
    }`}>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex items-start gap-3">
          <div className={`mt-0.5 rounded-lg p-2 ${
            isOnline ? "bg-emerald-100 text-emerald-700" : isChecking ? "bg-slate-100 text-slate-500" : "bg-amber-100 text-amber-700"
          }`}>
            {isOnline ? <CheckCircle2 className="h-4 w-4" /> : isChecking ? <Server className="h-4 w-4" /> : <AlertTriangle className="h-4 w-4" />}
          </div>
          <div>
            <p className={`text-sm font-semibold ${isOnline ? "text-emerald-800" : isChecking ? "text-slate-700" : "text-amber-800"}`}>
              {isOnline ? "后端服务已连接" : isChecking ? "正在检测后端服务" : "后端服务未连接"}
            </p>
            <p className={`mt-1 text-sm leading-relaxed ${isOnline ? "text-emerald-700" : "text-slate-500"}`}>
              {isOnline
                ? "登录、SSH 配置、Web SSH 和 GPU 监控可以继续使用。"
                : "课程内容仍可浏览；如果要使用登录、SSH 或 GPU 监控，请先启动 backend 的 9876 服务。"}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => void refresh()}
          className="inline-flex items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-600 transition-colors hover:border-[#37655B] hover:text-[#37655B]"
        >
          <RefreshCw className={`h-4 w-4 ${isChecking ? "animate-spin" : ""}`} />
          重新检测
        </button>
      </div>
    </div>
  );
}
