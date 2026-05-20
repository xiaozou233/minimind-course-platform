import { useState, useRef, useEffect, useCallback } from "react";
import { Activity, X, GripVertical, Maximize2 } from "lucide-react";
import { useGpuMonitor } from "@/hooks/useGpuMonitor";
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid,
  Tooltip, ResponsiveContainer, AreaChart, Area, Legend
} from "recharts";
import { useMemo } from "react";

function safePercent(used: number, total: number) {
  if (!Number.isFinite(used) || !Number.isFinite(total) || total <= 0) return 0;
  return Math.min(100, Math.max(0, Math.round((used / total) * 100)));
}

function safeValue(value: number) {
  return Number.isFinite(value) ? value : 0;
}

function clamp(value: number, min: number, max: number) {
  if (max < min) return min;
  return Math.min(max, Math.max(min, value));
}

// ─── Mini Gauge ───
function MiniGauge({ value, max, label, color }: {
  value: number; max: number; label: string; color: string;
}) {
  const pct = max > 0 ? Math.min(100, Math.max(0, (safeValue(value) / max) * 100)) : 0;
  const r = 32;
  const circ = 2 * Math.PI * r;
  const offset = circ - (pct / 100) * circ;
  const colorMap: Record<string, string> = {
    emerald: "#10b981", blue: "#3b82f6", purple: "#a855f7", amber: "#f59e0b",
  };
  const c = colorMap[color] || color;

  return (
    <div className="flex flex-col items-center gap-1">
      <div className="relative" style={{ width: 72, height: 72 }}>
        <svg width={72} height={72} className="-rotate-90">
          <circle cx={36} cy={36} r={r} fill="none" stroke="#e2e8f0" strokeWidth={6} />
          <circle
            cx={36} cy={36} r={r} fill="none" stroke={c} strokeWidth={6}
            strokeDasharray={circ} strokeDashoffset={offset} strokeLinecap="round"
            className="transition-all duration-700"
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-base font-bold text-[#1E293B]">{Math.round(safeValue(value))}</span>
          <span className="text-[9px] text-slate-400">%</span>
        </div>
      </div>
      <span className="text-[10px] text-slate-500 font-medium">{label}</span>
    </div>
  );
}

// ─── Progress Bar ───
function MiniBar({ used, total, label, color = "bg-emerald-500" }: {
  used: number; total: number; label: string; color?: string;
}) {
  const pct = safePercent(used, total);
  const displayTotal = total > 0 ? total.toFixed(1) : "-";
  return (
    <div className="space-y-1">
      <div className="flex justify-between text-[10px]">
        <span className="text-slate-500">{label}</span>
        <span className="font-mono text-slate-700">{safeValue(used).toFixed(1)}/{displayTotal}GB ({pct}%)</span>
      </div>
      <div className="h-1.5 bg-slate-100 rounded-full overflow-hidden">
        <div className={`h-full ${color} rounded-full transition-all duration-500`} style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}

// ─── CPU Core Bars ───
function CpuCores({ usages }: { usages: number[] }) {
  return (
    <div className="grid grid-cols-4 gap-x-2 gap-y-1">
      {usages.map((u, i) => (
        <div key={i} className="space-y-0.5">
          <div className="flex justify-between text-[9px]">
            <span className="text-slate-400">{i}</span>
            <span className="font-mono text-slate-600">{u}%</span>
          </div>
          <div className="h-1 bg-slate-100 rounded-full overflow-hidden">
            <div className={`h-full rounded-full transition-all duration-500 ${u > 80 ? "bg-red-400" : u > 50 ? "bg-amber-400" : "bg-blue-400"}`} style={{ width: `${u}%` }} />
          </div>
        </div>
      ))}
    </div>
  );
}

// ─── Tooltips ───
function LossTooltip({ active, payload }: any) {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-white border border-slate-200 rounded-lg shadow-lg px-2 py-1 text-[10px]">
      <p className="font-mono text-slate-600">Step {payload[0].payload.step}</p>
      <p className="text-[#37655B] font-bold">Loss: {payload[0].value}</p>
    </div>
  );
}
function UtilTooltip({ active, payload }: any) {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-white border border-slate-200 rounded-lg shadow-lg px-2 py-1 text-[10px] space-y-0.5">
      {payload.map((p: any) => <p key={p.dataKey} style={{ color: p.color }} className="font-medium">{p.name}: {p.value}%</p>)}
    </div>
  );
}

// ─── Main Component ───
export default function GpuMonitorFloat() {
  const [isOpen, setIsOpen] = useState(false);
  const [isMaximized, setIsMaximized] = useState(false);
  const panelRef = useRef<HTMLDivElement>(null);
  const moveRef = useRef<{
    sx: number;
    sy: number;
    ox: number;
    oy: number;
    minDx: number;
    maxDx: number;
    minDy: number;
    maxDy: number;
  } | null>(null);
  const offsetRef = useRef({ x: 0, y: 0 });
  const pendingOffsetRef = useRef({ x: 0, y: 0 });
  const rafRef = useRef<number | null>(null);
  const [isMoving, setIsMoving] = useState(false);

  const { gpus, cpu, memory, task, lossHistory, utilHistory, systemInfo, connected, hasGPU, processes, error } = useGpuMonitor();
  const gpu = gpus[0];

  const utilData = useMemo(() => utilHistory.map(h => ({
    time: h.time.slice(0, 8), GPU: h.gpuUtil, CPU: h.cpuAvg, MEM: h.memUsed,
  })), [utilHistory]);
  const lossData = useMemo(() => lossHistory.map(l => ({ step: l.step, loss: l.loss })), [lossHistory]);
  const memPct = safePercent(memory.used, memory.total);
  const taskProgress = task ? safePercent(task.currentStep, task.totalSteps) : 0;

  const applyPanelTransform = useCallback((x: number, y: number) => {
    const panel = panelRef.current;
    if (!panel) return;
    panel.style.transform = `translate3d(${x}px, ${y}px, 0)`;
  }, []);

  const schedulePanelTransform = useCallback((x: number, y: number) => {
    pendingOffsetRef.current = { x, y };
    if (rafRef.current !== null) return;

    rafRef.current = window.requestAnimationFrame(() => {
      rafRef.current = null;
      const next = pendingOffsetRef.current;
      applyPanelTransform(next.x, next.y);
    });
  }, [applyPanelTransform]);

  // Drag to move
  const handleMoveStart = useCallback((e: React.MouseEvent) => {
    if (isMaximized) return;
    if ((e.target as HTMLElement).closest("button")) return;
    e.preventDefault();
    if (!panelRef.current) return;
    const rect = panelRef.current.getBoundingClientRect();
    moveRef.current = {
      sx: e.clientX,
      sy: e.clientY,
      ox: offsetRef.current.x,
      oy: offsetRef.current.y,
      minDx: 12 - rect.left,
      maxDx: window.innerWidth - rect.right - 12,
      minDy: 12 - rect.top,
      maxDy: window.innerHeight - rect.bottom - 12,
    };
    document.body.style.userSelect = "none";
    document.body.style.cursor = "move";
    setIsMoving(true);
  }, [isMaximized]);

  useEffect(() => {
    const onMove = (e: MouseEvent) => {
      if (isMoving && moveRef.current) {
        const dx = clamp(e.clientX - moveRef.current.sx, moveRef.current.minDx, moveRef.current.maxDx);
        const dy = clamp(e.clientY - moveRef.current.sy, moveRef.current.minDy, moveRef.current.maxDy);
        const nextX = moveRef.current.ox + dx;
        const nextY = moveRef.current.oy + dy;
        offsetRef.current = { x: nextX, y: nextY };
        schedulePanelTransform(nextX, nextY);
      }
    };
    const onUp = () => {
      setIsMoving(false);
      moveRef.current = null;
      document.body.style.userSelect = "";
      document.body.style.cursor = "";
    };
    if (isMoving) {
      window.addEventListener("mousemove", onMove, { passive: true });
      window.addEventListener("mouseup", onUp);
    }
    return () => {
      window.removeEventListener("mousemove", onMove);
      window.removeEventListener("mouseup", onUp);
      document.body.style.userSelect = "";
      document.body.style.cursor = "";
    };
  }, [isMoving, schedulePanelTransform]);

  // Close on Escape
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setIsOpen(false); };
    if (isOpen) { document.body.style.overflow = "hidden"; window.addEventListener("keydown", onKey); }
    else { document.body.style.overflow = ""; }
    return () => { document.body.style.overflow = ""; window.removeEventListener("keydown", onKey); };
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen || !panelRef.current) return;
    offsetRef.current = { x: 0, y: 0 };
    pendingOffsetRef.current = { x: 0, y: 0 };
    applyPanelTransform(0, 0);
  }, [isOpen, isMaximized, applyPanelTransform]);

  useEffect(() => {
    return () => {
      if (rafRef.current !== null) {
        window.cancelAnimationFrame(rafRef.current);
      }
    };
  }, []);

  if (!isOpen) {
    return (
      <button
        onClick={() => setIsOpen(true)}
        className="fixed bottom-4 right-48 z-[200] flex items-center gap-2 px-4 py-3 bg-blue-600 hover:bg-blue-500 text-white rounded-lg shadow-lg transition-all group"
        title="GPU 训练监控"
      >
        <Activity className="w-5 h-5" />
        <span className="text-sm font-medium">GPU 监控</span>
        <span className={`relative flex h-2 w-2 ${connected ? "text-emerald-300" : "text-amber-300"}`}>
          <span className={`animate-ping absolute inline-flex h-full w-full rounded-full bg-current opacity-60`} />
          <span className={`relative inline-flex rounded-full h-2 w-2 ${connected ? "bg-emerald-400" : "bg-amber-400"}`} />
        </span>
      </button>
    );
  }

  return (
    <div className="fixed inset-0 z-[300] flex items-center justify-center">
      {/* Backdrop */}
      <div className="absolute inset-0 bg-black/35" onClick={() => setIsOpen(false)} />

      {/* Modal Panel */}
      <div
        ref={panelRef}
        className={`relative bg-white rounded-xl shadow-2xl flex flex-col overflow-hidden will-change-transform ${
          isMoving ? "transition-none" : "transition-[width,height] duration-150"
        } ${
          isMaximized ? "w-[99vw] h-[98vh]" : "w-[96vw] h-[94vh] max-w-[1480px] max-h-[860px]"
        }`}
      >
        {/* Title Bar */}
        <div
          className="h-9 bg-[#37655B] flex items-center px-3 select-none shrink-0 rounded-t-xl"
          onMouseDown={handleMoveStart}
        >
          <GripVertical className="w-4 h-4 text-white/40 mr-1 cursor-move" />
          <div className="flex items-center gap-1.5 mr-3">
            <div className="w-3 h-3 rounded-full bg-[#FF5F57]" />
            <div className="w-3 h-3 rounded-full bg-[#FEBC2E]" />
            <div className="w-3 h-3 rounded-full bg-[#28C840]" />
          </div>
          <span className="flex-1 text-center text-white text-xs font-mono flex items-center justify-center gap-2 cursor-move">
            <Activity className="w-3 h-3" />
            GPU 训练监控中心 · {systemInfo.hostname}
          </span>
          <div className="flex items-center gap-2 ml-3">
            <span className="relative flex h-2.5 w-2.5">
              {connected && <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-300 opacity-75" />}
              <span className={`relative inline-flex rounded-full h-2.5 w-2.5 ${connected ? "bg-emerald-400" : "bg-amber-400"}`} />
            </span>
            <button
              onClick={() => setIsMaximized(!isMaximized)}
              onMouseDown={(event) => event.stopPropagation()}
              className="text-white/70 hover:text-white transition-colors"
              title={isMaximized ? "还原" : "最大化"}
            >
              <Maximize2 className="w-4 h-4" />
            </button>
            <button
              onClick={() => setIsOpen(false)}
              onMouseDown={(event) => event.stopPropagation()}
              className="text-white/70 hover:text-white transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-auto p-4 space-y-3">

          {/* SSH Config Alert */}
          {!connected && error && (
            <div className="bg-amber-50 border border-amber-200 rounded-lg px-4 py-3 flex items-center gap-3">
              <svg className="w-5 h-5 text-amber-500 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
              </svg>
              <div className="flex-1">
                <p className="text-sm font-medium text-amber-800">GPU 监控未连接</p>
                <p className="text-xs text-amber-600 mt-0.5">{error}</p>
              </div>
              <button
                onClick={() => {
                  setIsOpen(false);
                  setTimeout(() => {
                    const el = document.getElementById("ssh-config-section");
                    if (el) el.scrollIntoView({ behavior: "smooth" });
                  }, 100);
                }}
                className="text-xs px-3 py-1.5 bg-amber-500 hover:bg-amber-600 text-white rounded-lg transition-colors font-medium shrink-0"
              >
                去配置
              </button>
            </div>
          )}

          {/* Row 1: 4 Cards */}
          <div className="grid grid-cols-4 gap-3">
            {/* GPU */}
            <div className="bg-slate-50 rounded-lg border border-slate-200 p-3">
              <div className="flex items-center gap-1.5 mb-2">
                <span className="text-xs font-semibold text-[#1E293B]">GPU</span>
                <span className="text-[9px] text-slate-400">{gpu?.name?.replace("NVIDIA ", "")}</span>
              </div>
              <div className="flex items-center justify-around">
                <MiniGauge value={gpu?.utilization || 0} max={100} label="利用率" color="emerald" />
                <MiniGauge value={gpu?.temperature || 0} max={100} label="温度°C" color="amber" />
                <MiniGauge value={gpu ? safePercent(gpu.memoryUsed, gpu.memoryTotal) : 0} max={100} label="显存" color="blue" />
              </div>
              <div className="mt-2 space-y-1">
                <MiniBar used={gpu?.memoryUsed || 0} total={gpu?.memoryTotal || 0} label="显存" color="bg-blue-500" />
                <div className="flex justify-between text-[9px] text-slate-500">
                  <span>{gpu?.temperature}°C</span>
                  <span>{gpu?.powerDraw}W/{gpu?.powerLimit}W</span>
                </div>
              </div>
            </div>

            {/* CPU */}
            <div className="bg-slate-50 rounded-lg border border-slate-200 p-3">
              <div className="flex items-center gap-1.5 mb-2">
                <span className="text-xs font-semibold text-[#1E293B]">CPU</span>
                <span className="text-[9px] text-slate-400">{systemInfo.cpuCount || cpu.usage.length || 0}核 @{cpu.frequency.toFixed(1)}GHz</span>
              </div>
              <div className="flex items-center justify-center mb-2">
                <MiniGauge value={cpu.avgUsage} max={100} label="平均占用" color="blue" />
              </div>
              <div className="text-[9px] text-slate-500 mb-1">{cpu.temperature}°C</div>
              <CpuCores usages={cpu.usage} />
            </div>

            {/* Memory */}
            <div className="bg-slate-50 rounded-lg border border-slate-200 p-3">
              <div className="flex items-center gap-1.5 mb-2">
                <span className="text-xs font-semibold text-[#1E293B]">内存</span>
                <span className="text-[9px] text-slate-400">{memory.total}GB</span>
              </div>
              <div className="flex items-center justify-center mb-2">
                <MiniGauge value={memPct} max={100} label="使用率" color="purple" />
              </div>
              <div className="space-y-1.5">
                <MiniBar used={memory.used} total={memory.total} label="已用" color="bg-purple-500" />
                <div className="flex justify-between text-[9px] text-slate-500">
                  <span>Cache {memory.cached.toFixed(1)}G</span>
                  <span>Buffer {memory.buffers.toFixed(1)}G</span>
                </div>
                <MiniBar used={memory.swapUsed} total={memory.swapTotal} label="Swap" color="bg-slate-400" />
              </div>
            </div>

            {/* Task */}
            <div className="bg-slate-50 rounded-lg border border-slate-200 p-3">
              <div className="flex items-center gap-1.5 mb-2">
                <span className="text-xs font-semibold text-[#1E293B]">训练</span>
                <span className="text-[9px] text-slate-400">{task.name}</span>
              </div>
              <div className="flex items-center justify-center mb-2">
                <MiniGauge value={taskProgress} max={100} label="进度" color="emerald" />
              </div>
              <div className="space-y-1 text-[10px]">
                {[
                  { label: "Step", value: `${task.currentStep.toLocaleString()}/${task.totalSteps.toLocaleString()}` },
                  { label: "Epoch", value: `${task.epoch}/${task.totalEpochs}` },
                  { label: "Loss", value: task.currentLoss, color: "text-red-500" },
                  { label: "Best", value: task.bestLoss, color: "text-emerald-600" },
                  { label: "LR", value: task.learningRate.toExponential(1), color: "text-blue-600" },
                  { label: "Speed", value: task.throughput, color: "text-amber-600" },
                ].map(item => (
                  <div key={item.label} className="flex justify-between">
                    <span className="text-slate-400">{item.label}</span>
                    <span className={`font-mono ${(item as any).color || "text-slate-700"}`}>{item.value}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Row 2: Charts */}
          <div className="grid grid-cols-2 gap-3">
            <div className="bg-slate-50 rounded-lg border border-slate-200 p-3">
              <div className="flex items-center gap-1.5 mb-1">
                <span className="text-xs font-semibold text-[#1E293B]">Loss 曲线</span>
                <span className="text-[9px] text-slate-400 ml-auto">Step {task.currentStep} · Loss {task.currentLoss}</span>
              </div>
              <div className="h-40">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={lossData}>
                    <defs><linearGradient id="lossGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#37655B" stopOpacity={0.3} />
                      <stop offset="95%" stopColor="#37655B" stopOpacity={0} />
                    </linearGradient></defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis dataKey="step" tick={{ fontSize: 9, fill: "#94a3b8" }} tickFormatter={v => `${Math.round(v / 100) * 100}`} />
                    <YAxis domain={["dataMin - 0.5", "dataMax + 0.5"]} tick={{ fontSize: 9, fill: "#94a3b8" }} width={40} />
                    <Tooltip content={<LossTooltip />} />
                    <Area type="monotone" dataKey="loss" stroke="#37655B" strokeWidth={2} fill="url(#lossGrad)" dot={false} isAnimationActive={false} />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="bg-slate-50 rounded-lg border border-slate-200 p-3">
              <div className="flex items-center gap-1.5 mb-1">
                <span className="text-xs font-semibold text-[#1E293B]">资源利用率趋势</span>
                <span className="text-[9px] text-slate-400 ml-auto">实时60s</span>
              </div>
              <div className="h-40">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={utilData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis dataKey="time" tick={{ fontSize: 9, fill: "#94a3b8" }} interval={9} />
                    <YAxis domain={[0, 100]} tick={{ fontSize: 9, fill: "#94a3b8" }} width={30} unit="%" />
                    <Tooltip content={<UtilTooltip />} />
                    <Legend wrapperStyle={{ fontSize: 9 }} />
                    <Line type="monotone" dataKey="GPU" stroke="#10b981" strokeWidth={2} dot={false} isAnimationActive={false} />
                    <Line type="monotone" dataKey="CPU" stroke="#3b82f6" strokeWidth={2} dot={false} isAnimationActive={false} />
                    <Line type="monotone" dataKey="MEM" stroke="#a855f7" strokeWidth={1.5} dot={false} strokeDasharray="4 2" isAnimationActive={false} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          {/* Row 3: System + Processes */}
          <div className="grid grid-cols-3 gap-3">
            <div className="bg-slate-50 rounded-lg border border-slate-200 p-3">
              <span className="text-xs font-semibold text-[#1E293B] block mb-2">系统信息</span>
              <div className="space-y-1.5 text-[10px]">
                {[
                  { l: "主机名", v: systemInfo.hostname },
                  { l: "OS", v: systemInfo.os },
                  { l: "CUDA", v: systemInfo.cudaVersion },
                  { l: "PyTorch", v: systemInfo.pytorchVersion },
                  { l: "驱动", v: systemInfo.nvidiaDriver },
                ].map(item => (
                  <div key={item.l} className="flex justify-between py-0.5 border-b border-slate-100 last:border-0">
                    <span className="text-slate-400">{item.l}</span>
                    <span className="font-mono text-slate-700">{item.v}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="bg-slate-50 rounded-lg border border-slate-200 p-3 col-span-2">
              <span className="text-xs font-semibold text-[#1E293B] block mb-2">
                GPU 进程 · {processes.length}个
                {!hasGPU && <span className="text-[10px] text-amber-500 ml-2 font-normal">（未检测到GPU进程）</span>}
                {connected && hasGPU && <span className="text-[10px] text-emerald-500 ml-2 font-normal">（实时监控中）</span>}
              </span>
              <div className="overflow-x-auto">
                <table className="w-full text-[10px]">
                  <thead><tr className="border-b border-slate-200">
                    <th className="text-left py-1 text-slate-400 font-medium">PID</th>
                    <th className="text-left py-1 text-slate-400 font-medium">进程</th>
                    <th className="text-right py-1 text-slate-400 font-medium">显存</th>
                    <th className="text-right py-1 text-slate-400 font-medium">利用率</th>
                    <th className="text-right py-1 text-slate-400 font-medium">状态</th>
                  </tr></thead>
                  <tbody>
                    {processes.length > 0 ? processes.map((proc) => (
                      <tr key={proc.pid} className="border-b border-slate-100 last:border-0 hover:bg-white/50">
                        <td className="py-1.5 font-mono text-slate-600">{proc.pid}</td>
                        <td className="py-1.5 text-slate-700">{proc.name}</td>
                        <td className="py-1.5 text-right font-mono">{proc.memory}GB</td>
                        <td className="py-1.5 text-right font-mono">{proc.utilization > 0 ? `${proc.utilization}%` : "-"}</td>
                        <td className="py-1.5 text-right">
                          <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[9px] font-medium bg-emerald-50 text-emerald-700 border border-emerald-200">
                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                            运行中
                          </span>
                        </td>
                      </tr>
                    )) : (
                      <tr>
                        <td colSpan={5} className="py-6 text-center text-slate-400">
                          {hasGPU ? "当前没有 GPU 计算进程" : "未检测到 GPU"}
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
