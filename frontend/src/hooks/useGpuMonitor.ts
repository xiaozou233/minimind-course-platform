import { useEffect, useRef, useState } from "react";
import { buildWsUrl } from "@/services/api";

export interface GpuData {
  index: number;
  name: string;
  utilization: number;
  temperature: number;
  memoryUsed: number;
  memoryTotal: number;
  fanSpeed: number;
  powerDraw: number;
  powerLimit: number;
  clocksGraphics: number;
  clocksMemory: number;
}

export interface CpuData {
  usage: number[];
  avgUsage: number;
  temperature: number;
  frequency: number;
}

export interface MemoryData {
  used: number;
  total: number;
  cached: number;
  buffers: number;
  swapUsed: number;
  swapTotal: number;
}

export interface ProcessData {
  pid: number;
  name: string;
  gpuIndex: number;
  memory: number;
  utilization: number;
}

export interface SystemInfoData {
  hostname: string;
  os: string;
  kernel: string;
  uptime: string;
  nvidiaDriver: string;
  cudaVersion: string;
  pytorchVersion?: string;
  cpuCount: number;
  totalMemory: number;
}

export interface LossPoint {
  step: number;
  loss: number;
  time: number;
}

export interface HistoryPoint {
  time: string;
  gpuUtil: number;
  gpuTemp: number;
  gpuMem: number;
  cpuAvg: number;
  memUsed: number;
}

interface TrainingTask {
  name: string;
  status: "running" | "paused" | "completed" | "failed";
  currentStep: number;
  totalSteps: number;
  currentLoss: number;
  bestLoss: number;
  learningRate: number;
  batchSize: number;
  epoch: number;
  totalEpochs: number;
  throughput: string;
  startTime: number;
  estimatedEnd: number;
}

function createDefaultTask(): TrainingTask {
  return {
    name: "未检测到训练任务",
    status: "paused",
    currentStep: 0,
    totalSteps: 0,
    currentLoss: 0,
    bestLoss: 0,
    learningRate: 0,
    batchSize: 0,
    epoch: 0,
    totalEpochs: 0,
    throughput: "-",
    startTime: Date.now(),
    estimatedEnd: Date.now(),
  };
}

function getWsUrl(): string {
  const token = localStorage.getItem("token") || "";
  return buildWsUrl(`/ws/monitor?token=${encodeURIComponent(token)}`);
}

export function useGpuMonitor() {
  const [gpus, setGpus] = useState<GpuData[]>([]);
  const [cpu, setCpu] = useState<CpuData>({
    usage: [],
    avgUsage: 0,
    temperature: 0,
    frequency: 0,
  });
  const [memory, setMemory] = useState<MemoryData>({
    used: 0,
    total: 0,
    cached: 0,
    buffers: 0,
    swapUsed: 0,
    swapTotal: 0,
  });
  const [processes, setProcesses] = useState<ProcessData[]>([]);
  const [systemInfo, setSystemInfo] = useState<SystemInfoData>({
    hostname: "-",
    os: "-",
    kernel: "-",
    uptime: "-",
    nvidiaDriver: "-",
    cudaVersion: "-",
    cpuCount: 0,
    totalMemory: 0,
  });
  const [connected, setConnected] = useState(false);
  const [hasGPU, setHasGPU] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [connectionKey, setConnectionKey] = useState(0);
  const [task, setTask] = useState<TrainingTask>({
    name: "未检测到训练任务",
    status: "paused",
    currentStep: 0,
    totalSteps: 0,
    currentLoss: 0,
    bestLoss: 0,
    learningRate: 0,
    batchSize: 0,
    epoch: 0,
    totalEpochs: 0,
    throughput: "-",
    startTime: Date.now(),
    estimatedEnd: Date.now(),
  });
  const [lossHistory, setLossHistory] = useState<LossPoint[]>([]);
  const [utilHistory, setUtilHistory] = useState<HistoryPoint[]>([]);
  const wsRef = useRef<WebSocket | null>(null);

  useEffect(() => {
    let closedByEffect = false;
    const ws = new WebSocket(getWsUrl());
    wsRef.current = ws;

    ws.onopen = () => {
      setConnected(true);
      setError(null);
    };

    ws.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data);
        if (data.error) {
          console.error("[Monitor]", data.error);
          setError(data.error);
          setConnected(false);
          return;
        }
        setError(null);

        if (data.gpu) {
          setGpus([{
            index: data.gpu.index || 0,
            name: data.gpu.name || "NVIDIA GPU",
            utilization: data.gpu.utilization || 0,
            temperature: data.gpu.temperature || 0,
            memoryUsed: data.gpu.memoryUsed || 0,
            memoryTotal: data.gpu.memoryTotal || 0,
            fanSpeed: data.gpu.fanSpeed || 0,
            powerDraw: data.gpu.powerDraw || 0,
            powerLimit: data.gpu.powerLimit || 0,
            clocksGraphics: data.gpu.clocksGraphics || 0,
            clocksMemory: data.gpu.clocksMemory || 0,
          }]);
          setHasGPU(true);
        } else {
          setGpus([]);
          setHasGPU(false);
        }

        if (data.cpu) {
          setCpu({
            usage: data.cpu.usage || [],
            avgUsage: data.cpu.avgUsage || 0,
            temperature: data.cpu.temperature || 0,
            frequency: data.cpu.frequency || 0,
          });
        }

        if (data.memory) {
          setMemory({
            used: data.memory.used || 0,
            total: data.memory.total || 0,
            cached: data.memory.cached || 0,
            buffers: data.memory.buffers || 0,
            swapUsed: data.memory.swapUsed || 0,
            swapTotal: data.memory.swapTotal || 0,
          });
        }

        if (data.processes) {
          setProcesses(data.processes.map((p: any) => ({
            pid: p.pid || 0,
            name: p.name || "-",
            gpuIndex: p.gpuIndex || 0,
            memory: p.memory || 0,
            utilization: p.utilization || 0,
          })));
        }

        if (data.trainingTask) {
          setTask({
            name: data.trainingTask.name || "训练任务",
            status: data.trainingTask.status || "running",
            currentStep: data.trainingTask.currentStep || 0,
            totalSteps: data.trainingTask.totalSteps || 0,
            currentLoss: data.trainingTask.currentLoss || 0,
            bestLoss: data.trainingTask.bestLoss || 0,
            learningRate: data.trainingTask.learningRate || 0,
            batchSize: data.trainingTask.batchSize || 0,
            epoch: data.trainingTask.epoch || 0,
            totalEpochs: data.trainingTask.totalEpochs || 0,
            throughput: data.trainingTask.throughput || "-",
            startTime: data.trainingTask.startTime || Date.now(),
            estimatedEnd: data.trainingTask.estimatedEnd || Date.now(),
          });
        } else {
          setTask(createDefaultTask());
        }

        if (data.lossHistory) {
          setLossHistory(data.lossHistory.map((p: any) => ({
            step: p.step || 0,
            loss: p.loss || 0,
            time: p.time || Date.now(),
          })));
        } else {
          setLossHistory([]);
        }

        if (data.system) {
          setSystemInfo({
            hostname: data.system.hostname || "-",
            os: data.system.os || "-",
            kernel: data.system.kernel || "-",
            uptime: data.system.uptime || "-",
            nvidiaDriver: data.system.nvidiaDriver || "-",
            cudaVersion: data.system.cudaVersion || "-",
            pytorchVersion: data.system.pytorchVersion || "-",
            cpuCount: data.system.cpuCount || 0,
            totalMemory: data.system.totalMemory || 0,
          });
        }

        const nowStr = new Date().toLocaleTimeString("zh-CN", { hour12: false });
        setUtilHistory(prev => {
          const next = [...prev, {
            time: nowStr,
            gpuUtil: data.gpu?.utilization || 0,
            gpuTemp: data.gpu?.temperature || 0,
            gpuMem: data.gpu?.memoryTotal ? Math.round((data.gpu.memoryUsed / data.gpu.memoryTotal) * 100) : 0,
            cpuAvg: data.cpu?.avgUsage || 0,
            memUsed: data.memory?.total ? Math.round((data.memory.used / data.memory.total) * 100) : 0,
          }];
          return next.length > 60 ? next.slice(-60) : next;
        });
      } catch (err) {
        console.error("[Monitor] Parse error:", err);
      }
    };

    ws.onclose = () => {
      if (!closedByEffect) {
        setConnected(false);
      }
    };

    ws.onerror = (err) => {
      console.error("[Monitor] WebSocket error:", err);
      setConnected(false);
      setError("监控连接失败，请先登录并配置 SSH");
    };

    return () => {
      closedByEffect = true;
      ws.close();
    };
  }, [connectionKey]);

  useEffect(() => {
    const reconnect = () => {
      wsRef.current?.close();
      setConnectionKey((key) => key + 1);
    };
    const clear = () => {
      wsRef.current?.close();
      setGpus([]);
      setProcesses([]);
      setConnected(false);
      setHasGPU(false);
      setError("SSH config not found");
    };

    window.addEventListener("ssh-config-saved", reconnect);
    window.addEventListener("ssh-config-deleted", clear);
    return () => {
      window.removeEventListener("ssh-config-saved", reconnect);
      window.removeEventListener("ssh-config-deleted", clear);
    };
  }, []);

  return {
    gpus,
    cpu,
    memory,
    task,
    lossHistory,
    utilHistory,
    systemInfo,
    connected,
    hasGPU,
    processes,
    error,
  };
}
