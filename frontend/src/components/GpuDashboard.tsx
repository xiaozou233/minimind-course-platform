import { useMemo } from "react";
import { useGpuMonitor } from "@/hooks/useGpuMonitor";
import {
  Activity, Cpu, HardDrive, Zap, Thermometer, Fan, Clock,
  Server, TrendingDown, Layers, Disc3, Gauge
} from "lucide-react";
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid,
  Tooltip, ResponsiveContainer, AreaChart, Area, Legend
} from "recharts";

// ─── Gauge Ring ───
function GaugeRing({ value, max, label, unit, size = 120 }: {
  value: number; max: number; label: string; unit: string; color: string; size?: number;
}) {
  const pct = safePercent(value, max);
  const r = (size - 12) / 2;
  const circ = 2 * Math.PI * r;
  const offset = circ - (pct / 100) * circ;

  const colorClass =
    pct > 90 ? "text-red-500" :
    pct > 70 ? "text-amber-500" :
    "text-emerald-500";

  return (
    <div className="flex flex-col items-center gap-1">
      <div className="relative" style={{ width: size, height: size }}>
        <svg width={size} height={size} className="-rotate-90">
          <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="#e2e8f0" strokeWidth={8} />
          <circle
            cx={size / 2} cy={size / 2} r={r} fill="none"
            stroke="currentColor" strokeWidth={8}
            strokeDasharray={circ} strokeDashoffset={offset}
            strokeLinecap="round"
            className={`transition-all duration-700 ${colorClass}`}
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-lg font-bold text-[#1E293B]">{Math.round(value)}</span>
          <span className="text-[10px] text-slate-400">{unit}</span>
        </div>
      </div>
      <span className="text-xs font-medium text-slate-500">{label}</span>
    </div>
  );
}

// ─── Progress Bar ───
function ProgressBar({ used, total, label, color = "bg-emerald-500" }: {
  used: number; total: number; label: string; color?: string;
}) {
  const pct = safePercent(used, total);
  const barColor = pct > 90 ? "bg-red-500" : pct > 70 ? "bg-amber-500" : color;

  return (
    <div className="space-y-1.5">
      <div className="flex justify-between items-center">
        <span className="text-xs text-slate-500">{label}</span>
        <span className="text-xs font-mono text-slate-700">
          {safeValue(used).toFixed(1)} / {total > 0 ? total.toFixed(1) : "-"} GB
          <span className="ml-1 text-slate-400">({pct}%)</span>
        </span>
      </div>
      <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
        <div
          className={`h-full ${barColor} rounded-full transition-all duration-500`}
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
}

// ─── CPU Core Bars ───
function CpuCores({ usages }: { usages: number[] }) {
  return (
    <div className="grid grid-cols-4 gap-2">
      {usages.map((u, i) => (
        <div key={i} className="space-y-1">
          <div className="flex justify-between">
            <span className="text-[10px] text-slate-400">CPU{i}</span>
            <span className="text-[10px] font-mono text-slate-600">{u}%</span>
          </div>
          <div className="h-1.5 bg-slate-100 rounded-full overflow-hidden">
            <div
              className={`h-full rounded-full transition-all duration-500 ${
                u > 80 ? "bg-red-400" : u > 50 ? "bg-amber-400" : "bg-emerald-400"
              }`}
              style={{ width: `${u}%` }}
            />
          </div>
        </div>
      ))}
    </div>
  );
}

// ─── Loss Custom Tooltip ───
function LossTooltip({ active, payload }: any) {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-white border border-slate-200 rounded-lg shadow-lg px-3 py-2 text-xs">
      <p className="font-mono text-slate-600">Step {payload[0].payload.step}</p>
      <p className="text-[#37655B] font-bold">Loss: {payload[0].value}</p>
    </div>
  );
}

// ─── Util Custom Tooltip ───
function UtilTooltip({ active, payload }: any) {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-white border border-slate-200 rounded-lg shadow-lg px-3 py-2 text-xs space-y-1">
      <p className="text-slate-500 font-mono">{payload[0]?.payload?.time}</p>
      {payload.map((p: any) => (
        <p key={p.dataKey} style={{ color: p.color }} className="font-medium">
          {p.name}: {p.value}%
        </p>
      ))}
    </div>
  );
}

// ─── Main Dashboard ───
export default function GpuDashboard() {
  const { gpus, cpu, memory, task, lossHistory, utilHistory, systemInfo, processes, connected, hasGPU } = useGpuMonitor();

  const gpu = gpus[0];

  const utilData = useMemo(() => {
    return utilHistory.map((h) => ({
      time: h.time.slice(0, 8),
      GPU: h.gpuUtil,
      CPU: h.cpuAvg,
      MEM: h.memUsed,
    }));
  }, [utilHistory]);

  const lossData = useMemo(() => {
    return lossHistory.map((l) => ({
      step: l.step,
      loss: l.loss,
    }));
  }, [lossHistory]);

  const taskProgress = task ? safePercent(task.currentStep, task.totalSteps) : 0;
  const memPct = safePercent(memory.used, memory.total);

  return (
    <div className="w-full" id="gpu-monitor">
      {/* Section Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <Activity className="w-5 h-5 text-[#37655B]" />
            <h2 className="text-2xl font-bold text-[#1E293B]">GPU 训练监控中心</h2>
          </div>
          <p className="text-sm text-slate-500">
            实时监控 A100 GPU 训练状态 · {systemInfo.hostname} · {systemInfo.cudaVersion}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <span className="relative flex h-3 w-3">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
            <span className="relative inline-flex rounded-full h-3 w-3 bg-emerald-500" />
          </span>
          <span className="text-xs text-emerald-600 font-medium">实时更新</span>
        </div>
      </div>

      {/* ===== Row 1: GPU + CPU + Memory + Task Status ===== */}
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-4 mb-4">

        {/* GPU Card */}
        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
          <div className="flex items-center gap-2 mb-4">
            <div className="w-8 h-8 bg-emerald-50 rounded-lg flex items-center justify-center">
              <Zap className="w-4 h-4 text-emerald-600" />
            </div>
            <div>
              <h3 className="text-sm font-semibold text-[#1E293B]">GPU 状态</h3>
              <p className="text-[10px] text-slate-400">{gpu?.name || "Loading..."}</p>
            </div>
          </div>

          {gpu && (
            <div className="flex items-center justify-around">
              <GaugeRing value={gpu.utilization} max={100} label="利用率" unit="%" color="text-emerald-500" size={100} />
              <GaugeRing value={gpu.temperature} max={100} label="温度" unit="°C" color="text-amber-500" size={100} />
              <GaugeRing value={safePercent(gpu.memoryUsed, gpu.memoryTotal)} max={100} label="显存" unit="%" color="text-blue-500" size={100} />
            </div>
          )}

          {gpu && (
            <div className="mt-4 space-y-2 text-xs">
              <ProgressBar used={gpu.memoryUsed} total={gpu.memoryTotal} label="显存使用" />
              <div className="flex justify-between text-slate-500">
                <span className="flex items-center gap-1">
                  <Thermometer className="w-3 h-3" /> {gpu.temperature}°C
                </span>
                <span className="flex items-center gap-1">
                  <Fan className="w-3 h-3" /> {gpu.fanSpeed}%
                </span>
                <span className="flex items-center gap-1">
                  <Zap className="w-3 h-3" /> {gpu.powerDraw}W / {gpu.powerLimit}W
                </span>
              </div>
            </div>
          )}
        </div>

        {/* CPU Card */}
        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
          <div className="flex items-center gap-2 mb-4">
            <div className="w-8 h-8 bg-blue-50 rounded-lg flex items-center justify-center">
              <Cpu className="w-4 h-4 text-blue-600" />
            </div>
            <div>
              <h3 className="text-sm font-semibold text-[#1E293B]">CPU 状态</h3>
              <p className="text-[10px] text-slate-400">{systemInfo.cpuCount || cpu.usage.length || 0} Cores @ {cpu.frequency.toFixed(1)} GHz</p>
            </div>
          </div>

          <div className="flex items-center justify-center mb-4">
            <GaugeRing value={cpu.avgUsage} max={100} label="平均占用" unit="%" color="text-blue-500" size={110} />
          </div>

          <div className="flex items-center gap-3 mb-3 text-xs text-slate-500">
            <span className="flex items-center gap-1">
              <Thermometer className="w-3 h-3" /> {cpu.temperature}°C
            </span>
            <span className="flex items-center gap-1">
              <Gauge className="w-3 h-3" /> {cpu.frequency.toFixed(1)} GHz
            </span>
          </div>

          <CpuCores usages={cpu.usage} />
        </div>

        {/* Memory Card */}
        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
          <div className="flex items-center gap-2 mb-4">
            <div className="w-8 h-8 bg-purple-50 rounded-lg flex items-center justify-center">
              <HardDrive className="w-4 h-4 text-purple-600" />
            </div>
            <div>
              <h3 className="text-sm font-semibold text-[#1E293B]">内存状态</h3>
              <p className="text-[10px] text-slate-400">{memory.total} GB Total</p>
            </div>
          </div>

          <div className="flex items-center justify-center mb-4">
            <GaugeRing value={memPct} max={100} label="使用率" unit="%" color="text-purple-500" size={110} />
          </div>

          <div className="space-y-3">
            <ProgressBar used={memory.used} total={memory.total} label="已用内存" color="bg-purple-500" />
            <div className="flex justify-between text-xs text-slate-500">
              <span>Cache: {memory.cached.toFixed(1)} GB</span>
              <span>Buffer: {memory.buffers.toFixed(1)} GB</span>
            </div>
            <div className="border-t border-slate-100 pt-2">
              <span className="text-[10px] text-slate-400 block mb-1">Swap</span>
              <ProgressBar used={memory.swapUsed} total={memory.swapTotal} label="交换空间" color="bg-slate-400" />
            </div>
          </div>
        </div>

        {/* Training Task Card */}
        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
          <div className="flex items-center gap-2 mb-4">
            <div className="w-8 h-8 bg-[#37655B]/10 rounded-lg flex items-center justify-center">
              <Disc3 className="w-4 h-4 text-[#37655B] animate-spin" style={{ animationDuration: "3s" }} />
            </div>
            <div>
              <h3 className="text-sm font-semibold text-[#1E293B]">训练任务</h3>
              <p className="text-[10px] text-slate-400">{task.name}</p>
            </div>
          </div>

          <div className="flex items-center justify-center mb-4">
            <GaugeRing value={taskProgress} max={100} label="进度" unit="%" color="text-[#37655B]" size={110} />
          </div>

          <div className="space-y-2 text-xs">
            <div className="flex justify-between">
              <span className="text-slate-400">Step</span>
              <span className="font-mono text-slate-700">{task.currentStep.toLocaleString()} / {task.totalSteps.toLocaleString()}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">Epoch</span>
              <span className="font-mono text-slate-700">{task.epoch} / {task.totalEpochs}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">Loss</span>
              <span className="font-mono text-red-500 font-bold">{task.currentLoss}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">Best Loss</span>
              <span className="font-mono text-emerald-600">{task.bestLoss}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">LR</span>
              <span className="font-mono text-blue-600">{task.learningRate.toExponential(1)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">Speed</span>
              <span className="font-mono text-amber-600">{task.throughput}</span>
            </div>

            <div className="border-t border-slate-100 pt-2 space-y-1">
              <div className="flex items-center gap-2 text-slate-500">
                <Clock className="w-3 h-3" />
                <span>运行: {formatDuration(Date.now() - task.startTime)}</span>
              </div>
              <div className="flex items-center gap-2 text-slate-500">
                <TrendingDown className="w-3 h-3" />
                <span>预计: {formatDuration(task.estimatedEnd - Date.now())}</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ===== Row 2: Charts ===== */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 mb-4">
        {/* Loss Curve */}
        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
          <div className="flex items-center gap-2 mb-4">
            <TrendingDown className="w-4 h-4 text-[#37655B]" />
            <h3 className="text-sm font-semibold text-[#1E293B]">Loss 曲线</h3>
            <span className="text-[10px] text-slate-400 ml-auto">Step {task.currentStep} · Loss {task.currentLoss}</span>
          </div>
          <div className="h-52">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={lossData}>
                <defs>
                  <linearGradient id="lossGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#37655B" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#37655B" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                <XAxis
                  dataKey="step"
                  tick={{ fontSize: 10, fill: "#94a3b8" }}
                  tickFormatter={(v) => `${Math.round(v / 100) * 100}`}
                  label={{ value: "Step", position: "insideBottom", offset: -5, style: { fontSize: 10, fill: "#94a3b8" } }}
                />
                <YAxis
                  domain={["dataMin - 0.5", "dataMax + 0.5"]}
                  tick={{ fontSize: 10, fill: "#94a3b8" }}
                  width={50}
                />
                <Tooltip content={<LossTooltip />} />
                <Area
                  type="monotone"
                  dataKey="loss"
                  stroke="#37655B"
                  strokeWidth={2}
                  fill="url(#lossGrad)"
                  dot={false}
                  isAnimationActive={false}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Utilization Trend */}
        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
          <div className="flex items-center gap-2 mb-4">
            <Activity className="w-4 h-4 text-blue-600" />
            <h3 className="text-sm font-semibold text-[#1E293B]">资源利用率趋势</h3>
            <span className="text-[10px] text-slate-400 ml-auto">实时 60s</span>
          </div>
          <div className="h-52">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={utilData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                <XAxis dataKey="time" tick={{ fontSize: 10, fill: "#94a3b8" }} interval={9} />
                <YAxis domain={[0, 100]} tick={{ fontSize: 10, fill: "#94a3b8" }} width={35} unit="%" />
                <Tooltip content={<UtilTooltip />} />
                <Legend wrapperStyle={{ fontSize: 10 }} />
                <Line type="monotone" dataKey="GPU" stroke="#10b981" strokeWidth={2} dot={false} isAnimationActive={false} />
                <Line type="monotone" dataKey="CPU" stroke="#3b82f6" strokeWidth={2} dot={false} isAnimationActive={false} />
                <Line type="monotone" dataKey="MEM" stroke="#a855f7" strokeWidth={1.5} dot={false} strokeDasharray="4 2" isAnimationActive={false} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* ===== Row 3: System Info + Process List ===== */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* System Info */}
        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm lg:col-span-1">
          <div className="flex items-center gap-2 mb-4">
            <Server className="w-4 h-4 text-slate-600" />
            <h3 className="text-sm font-semibold text-[#1E293B]">系统信息</h3>
          </div>
          <div className="space-y-2.5 text-xs">
            {[
              { label: "主机名", value: systemInfo.hostname },
              { label: "操作系统", value: systemInfo.os },
              { label: "内核版本", value: systemInfo.kernel },
              { label: "运行时间", value: systemInfo.uptime },
              { label: "NVIDIA 驱动", value: systemInfo.nvidiaDriver },
              { label: "CUDA 版本", value: systemInfo.cudaVersion },
              { label: "PyTorch", value: systemInfo.pytorchVersion },
            ].map((item) => (
              <div key={item.label} className="flex justify-between items-center py-1 border-b border-slate-50 last:border-0">
                <span className="text-slate-400">{item.label}</span>
                <span className="font-mono text-slate-700">{item.value}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Process List */}
        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm lg:col-span-2">
          <div className="flex items-center gap-2 mb-4">
            <Layers className="w-4 h-4 text-slate-600" />
            <h3 className="text-sm font-semibold text-[#1E293B]">GPU 进程列表</h3>
            <span className="text-[10px] text-slate-400 ml-auto">
              {processes.length} 个进程
              {!hasGPU && <span className="ml-2 text-amber-500">未检测到 GPU</span>}
              {connected && hasGPU && <span className="ml-2 text-emerald-500">实时监控中</span>}
            </span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b border-slate-200">
                  <th className="text-left py-2 text-slate-400 font-medium">PID</th>
                  <th className="text-left py-2 text-slate-400 font-medium">进程名</th>
                  <th className="text-right py-2 text-slate-400 font-medium">显存占用</th>
                  <th className="text-right py-2 text-slate-400 font-medium">GPU 利用率</th>
                  <th className="text-right py-2 text-slate-400 font-medium">状态</th>
                </tr>
              </thead>
              <tbody>
                {processes.length > 0 ? processes.map((proc) => (
                  <tr key={proc.pid} className="border-b border-slate-50 hover:bg-slate-50/50">
                    <td className="py-2.5 font-mono text-slate-600">{proc.pid}</td>
                    <td className="py-2.5 text-slate-700">{proc.name}</td>
                    <td className="py-2.5 text-right font-mono text-slate-600">{proc.memory} GB</td>
                    <td className="py-2.5 text-right">
                      <div className="flex items-center justify-end gap-2">
                        <div className="w-16 h-1.5 bg-slate-100 rounded-full overflow-hidden">
                          <div
                            className="h-full rounded-full bg-emerald-400"
                            style={{ width: `${proc.utilization}%` }}
                          />
                        </div>
                        <span className="font-mono text-slate-600 w-8">{proc.utilization > 0 ? `${proc.utilization}%` : "-"}</span>
                      </div>
                    </td>
                    <td className="py-2.5 text-right">
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-medium bg-emerald-50 text-emerald-700 border border-emerald-200">
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                        运行中
                      </span>
                    </td>
                  </tr>
                )) : (
                  <tr>
                    <td colSpan={5} className="py-8 text-center text-slate-400">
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
  );
}

function safePercent(used: number, total: number) {
  if (!Number.isFinite(used) || !Number.isFinite(total) || total <= 0) return 0;
  return Math.min(100, Math.max(0, Math.round((used / total) * 100)));
}

function safeValue(value: number) {
  return Number.isFinite(value) ? value : 0;
}

function formatDuration(ms: number): string {
  if (ms < 0) return "计算中...";
  const h = Math.floor(ms / 3600000);
  const m = Math.floor((ms % 3600000) / 60000);
  const s = Math.floor((ms % 60000) / 1000);
  return `${h}h ${m}m ${s}s`;
}
