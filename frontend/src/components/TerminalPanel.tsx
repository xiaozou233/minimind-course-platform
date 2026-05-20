import { useEffect, useRef, useState } from "react";
import { AlertCircle, RefreshCw, Settings, Terminal as TerminalIcon, Trash2 } from "lucide-react";
import { Terminal as XTerm } from "xterm";
import { FitAddon } from "xterm-addon-fit";
import "xterm/css/xterm.css";
import { quickCommands } from "@/data/course";
import { buildWsUrl, sshAPI } from "@/services/api";

type OutputLine = {
  type: "output" | "error" | "system";
  content: string;
};

type SshConfig = {
  host: string;
  port: number;
  username: string;
};

type PanelRect = {
  left: number;
  top: number;
  width: number;
  height: number;
};

type ResizeDirection = "n" | "s" | "e" | "w" | "ne" | "nw" | "se" | "sw";

const MIN_PANEL_WIDTH = 760;
const MIN_PANEL_HEIGHT = 460;
const VIEWPORT_PADDING = 16;

function formatSsh(config: SshConfig) {
  return `ssh ${config.username}@${config.host} -p ${config.port || 22}`;
}

function systemLine(message: string) {
  return `\r\n\x1b[36m${message}\x1b[0m\r\n`;
}

function errorLine(message: string) {
  return `\r\n\x1b[31m${message}\x1b[0m\r\n`;
}

function createCenteredRect(): PanelRect {
  const viewportWidth = window.innerWidth;
  const viewportHeight = window.innerHeight;
  const width = Math.min(1120, Math.max(MIN_PANEL_WIDTH, viewportWidth - VIEWPORT_PADDING * 2));
  const height = Math.min(680, Math.max(MIN_PANEL_HEIGHT, viewportHeight - VIEWPORT_PADDING * 2));

  return {
    left: Math.max(VIEWPORT_PADDING, Math.round((viewportWidth - width) / 2)),
    top: Math.max(VIEWPORT_PADDING, Math.round((viewportHeight - height) / 2)),
    width,
    height,
  };
}

function clampRect(rect: PanelRect): PanelRect {
  const maxWidth = Math.max(MIN_PANEL_WIDTH, window.innerWidth - VIEWPORT_PADDING * 2);
  const maxHeight = Math.max(MIN_PANEL_HEIGHT, window.innerHeight - VIEWPORT_PADDING * 2);
  const width = Math.min(Math.max(rect.width, MIN_PANEL_WIDTH), maxWidth);
  const height = Math.min(Math.max(rect.height, MIN_PANEL_HEIGHT), maxHeight);
  const left = Math.min(Math.max(rect.left, VIEWPORT_PADDING), window.innerWidth - width - VIEWPORT_PADDING);
  const top = Math.min(Math.max(rect.top, VIEWPORT_PADDING), window.innerHeight - height - VIEWPORT_PADDING);

  return { left, top, width, height };
}

export default function TerminalPanel() {
  const [isOpen, setIsOpen] = useState(false);
  const [isConnected, setIsConnected] = useState(false);
  const [isConnecting, setIsConnecting] = useState(false);
  const [showConfigHint, setShowConfigHint] = useState(false);
  const [hasConnectError, setHasConnectError] = useState(false);
  const [savedConfig, setSavedConfig] = useState<SshConfig | null>(null);
  const [sshInput, setSshInput] = useState("");
  const [sshPassword, setSshPassword] = useState("");
  const [panelRect, setPanelRect] = useState<PanelRect>(() => createCenteredRect());

  const wsRef = useRef<WebSocket | null>(null);
  const xtermRef = useRef<XTerm | null>(null);
  const fitAddonRef = useRef<FitAddon | null>(null);
  const terminalElRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const pendingDataRef = useRef<string[]>([]);
  const sshReadyRef = useRef(false);
  const resizeRef = useRef<{
    dir: ResizeDirection;
    startX: number;
    startY: number;
    startRect: PanelRect;
  } | null>(null);
  const moveRef = useRef<{
    startX: number;
    startY: number;
    startRect: PanelRect;
  } | null>(null);

  const writeTerminal = (data: string) => {
    xtermRef.current?.write(data);
  };

  const sendResize = () => {
    const term = xtermRef.current;
    const ws = wsRef.current;
    if (!term || ws?.readyState !== WebSocket.OPEN) return;
    ws.send(JSON.stringify({ type: "resize", cols: term.cols, rows: term.rows }));
  };

  const fitTerminal = () => {
    try {
      fitAddonRef.current?.fit();
      sendResize();
    } catch {
      // The terminal may not have measurable dimensions during first paint.
    }
  };

  useEffect(() => {
    if (!terminalElRef.current || xtermRef.current) return;

    const term = new XTerm({
      cursorBlink: true,
      convertEol: false,
      fontFamily: "Consolas, 'Cascadia Mono', 'Courier New', monospace",
      fontSize: 13,
      lineHeight: 1.35,
      scrollback: 5000,
      theme: {
        background: "#0D1117",
        foreground: "#C9D1D9",
        cursor: "#A0C4BC",
        selectionBackground: "#37655B66",
        black: "#0D1117",
        red: "#ff7b72",
        green: "#7ee787",
        yellow: "#d29922",
        blue: "#79c0ff",
        magenta: "#d2a8ff",
        cyan: "#a5d6ff",
        white: "#c9d1d9",
      },
    });
    const fitAddon = new FitAddon();
    term.loadAddon(fitAddon);
    term.open(terminalElRef.current);
    term.onData((data) => sendTerminalData(data));
    xtermRef.current = term;
    fitAddonRef.current = fitAddon;

    const terminalElement = terminalElRef.current;
    const preventPageWheel = (event: WheelEvent) => {
      event.stopPropagation();
      if (event.cancelable) {
        event.preventDefault();
      }
    };
    terminalElement.addEventListener("wheel", preventPageWheel, { passive: false });

    requestAnimationFrame(() => {
      fitTerminal();
      term.focus();
    });

    const onResize = () => fitTerminal();
    window.addEventListener("resize", onResize);
    return () => {
      window.removeEventListener("resize", onResize);
      terminalElement.removeEventListener("wheel", preventPageWheel);
      term.dispose();
      xtermRef.current = null;
      fitAddonRef.current = null;
    };
  }, []);

  useEffect(() => {
    if (isOpen && !showConfigHint) {
      requestAnimationFrame(() => {
        fitTerminal();
        xtermRef.current?.focus();
      });
    }
  }, [isOpen, showConfigHint]);

  useEffect(() => {
    if (!isOpen || showConfigHint) return;
    requestAnimationFrame(() => fitTerminal());
  }, [panelRect, isOpen, showConfigHint]);

  useEffect(() => {
    const onResize = () => {
      setPanelRect((rect) => clampRect(rect));
      requestAnimationFrame(() => fitTerminal());
    };
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);

  useEffect(() => {
    const onMouseMove = (event: MouseEvent) => {
      if (resizeRef.current) {
        const { dir, startX, startY, startRect } = resizeRef.current;
        const dx = event.clientX - startX;
        const dy = event.clientY - startY;
        let next = { ...startRect };

        if (dir.includes("e")) {
          next.width = startRect.width + dx;
        }
        if (dir.includes("s")) {
          next.height = startRect.height + dy;
        }
        if (dir.includes("w")) {
          const width = startRect.width - dx;
          next.width = width;
          next.left = startRect.left + dx;
        }
        if (dir.includes("n")) {
          const height = startRect.height - dy;
          next.height = height;
          next.top = startRect.top + dy;
        }

        if (next.width < MIN_PANEL_WIDTH && dir.includes("w")) {
          next.left = startRect.left + startRect.width - MIN_PANEL_WIDTH;
        }
        if (next.height < MIN_PANEL_HEIGHT && dir.includes("n")) {
          next.top = startRect.top + startRect.height - MIN_PANEL_HEIGHT;
        }

        setPanelRect(clampRect(next));
        return;
      }

      if (moveRef.current) {
        const { startX, startY, startRect } = moveRef.current;
        setPanelRect(clampRect({
          ...startRect,
          left: startRect.left + event.clientX - startX,
          top: startRect.top + event.clientY - startY,
        }));
      }
    };

    const onMouseUp = () => {
      resizeRef.current = null;
      moveRef.current = null;
      document.body.style.cursor = "";
      document.body.style.userSelect = "";
      fitTerminal();
    };

    window.addEventListener("mousemove", onMouseMove);
    window.addEventListener("mouseup", onMouseUp);
    return () => {
      window.removeEventListener("mousemove", onMouseMove);
      window.removeEventListener("mouseup", onMouseUp);
      document.body.style.cursor = "";
      document.body.style.userSelect = "";
    };
  }, []);

  const closeSocket = () => {
    if (wsRef.current) {
      wsRef.current.onclose = null;
      wsRef.current.close();
      wsRef.current = null;
    }
    sshReadyRef.current = false;
    setIsConnected(false);
    setIsConnecting(false);
  };

  const scrollToConfig = () => {
    setIsOpen(false);
    setTimeout(() => {
      document.getElementById("ssh-config-section")?.scrollIntoView({ behavior: "smooth" });
    }, 100);
  };

  const parseSsh = (input: string) => {
    const match = input.trim().match(/^ssh\s+([^@\s]+)@([^\s]+?)(?:\s+-p\s+(\d+))?$/);
    if (match) {
      return { username: match[1], host: match[2], port: parseInt(match[3] || "22", 10) };
    }
    const parts = input.trim().split("@");
    if (parts.length === 2) {
      return { username: parts[0], host: parts[1], port: 22 };
    }
    return null;
  };

  const sendTerminalData = (data: string) => {
    const ws = wsRef.current;
    if (ws?.readyState === WebSocket.OPEN && sshReadyRef.current) {
      ws.send(JSON.stringify({ type: "data", content: data }));
      return;
    }
    if (isConnecting) {
      pendingDataRef.current.push(data);
    }
  };

  const sendCommand = (command: string) => {
    const shouldRun = command.startsWith("__RUN__:");
    const rawCommand = shouldRun ? command.slice("__RUN__:".length) : command;
    const normalizedCommand = rawCommand.replace(/\r?\n\s*/g, " ").trim();
    sendTerminalData(shouldRun ? `${normalizedCommand}\r` : normalizedCommand);
  };

  const clearTerminal = () => {
    xtermRef.current?.clear();
    xtermRef.current?.focus();
  };

  const openWebSocket = (config: SshConfig) => {
    closeSocket();
    setShowConfigHint(false);
    setHasConnectError(false);
    setIsConnecting(true);
    setIsConnected(false);
    sshReadyRef.current = false;

    xtermRef.current?.clear();
    writeTerminal(systemLine(`Connecting to ${config.username}@${config.host}:${config.port}...`));

    const token = localStorage.getItem("token") || "";
    const wsUrl = buildWsUrl(`/ws/ssh?token=${encodeURIComponent(token)}`);
    const ws = new WebSocket(wsUrl);
    wsRef.current = ws;

    ws.onopen = () => {
      setIsConnecting(true);
      setTimeout(sendResize, 50);
    };

    ws.onmessage = (event) => {
      const msg = JSON.parse(event.data) as OutputLine;

      if (msg.type === "system" && msg.content === "SSH connected.") {
        sshReadyRef.current = true;
        setIsConnecting(false);
        setIsConnected(true);
        setTimeout(sendResize, 50);
        const pending = [...pendingDataRef.current];
        pendingDataRef.current = [];
        pending.forEach((data) => ws.send(JSON.stringify({ type: "data", content: data })));
        return;
      }

      if (msg.type === "error") {
        setIsConnecting(false);
        setIsConnected(false);
        setHasConnectError(true);
        writeTerminal(errorLine(msg.content));
        return;
      }

      if (msg.type === "system") {
        writeTerminal(systemLine(msg.content));
        return;
      }

      writeTerminal(msg.content);
    };

    ws.onclose = (event) => {
      const wasReady = sshReadyRef.current;
      sshReadyRef.current = false;
      setIsConnecting(false);
      setIsConnected(false);
      const reason = event.reason ? ` (${event.reason})` : "";
      writeTerminal(systemLine(`Connection closed.${reason}`));
      if (!wasReady) {
        setHasConnectError(true);
      }
    };

    ws.onerror = () => {
      setIsConnecting(false);
      setIsConnected(false);
      setHasConnectError(true);
      writeTerminal(errorLine("WebSocket 连接失败，请检查后端服务和 /ws 代理配置。"));
    };
  };

  const loadSavedConfig = async () => {
    const data = await sshAPI.getConfig();
    if (!data?.host || !data?.username) {
      setSavedConfig(null);
      return null;
    }
    const config = {
      host: data.host,
      port: data.port || 22,
      username: data.username,
    };
    setSavedConfig(config);
    setSshInput(formatSsh(config));
    return config;
  };

  const connectPanelConfig = async () => {
    const parsed = parseSsh(sshInput);
    if (!parsed) {
      writeTerminal(errorLine("SSH 地址格式不正确，例如：ssh user@172.21.1.101 -p 20305"));
      return;
    }

    try {
      await sshAPI.saveConfig({
        host: parsed.host,
        port: parsed.port,
        username: parsed.username,
        password: sshPassword || undefined,
      });
      const config = { host: parsed.host, port: parsed.port, username: parsed.username };
      setSavedConfig(config);
      setShowConfigHint(false);
      setTimeout(() => openWebSocket(config), 0);
    } catch (err: any) {
      writeTerminal(errorLine(err.message || "保存 SSH 配置失败"));
    }
  };

  const connectSavedConfig = async () => {
    try {
      const config = savedConfig || await loadSavedConfig();
      if (!config) {
        setShowConfigHint(true);
        setHasConnectError(false);
        return;
      }
      openWebSocket(config);
    } catch (err: any) {
      setShowConfigHint(true);
      setHasConnectError(true);
      writeTerminal(errorLine(err.message || "读取 SSH 配置失败，请先保存配置。"));
    }
  };

  const openTerminal = async () => {
    setPanelRect((rect) => isOpen ? clampRect(rect) : createCenteredRect());
    setIsOpen(true);
    if (!isConnected && !isConnecting) {
      await connectSavedConfig();
    }
  };

  const startResize = (dir: ResizeDirection) => (event: React.MouseEvent) => {
    if (event.button !== 0) return;
    event.preventDefault();
    event.stopPropagation();
    resizeRef.current = {
      dir,
      startX: event.clientX,
      startY: event.clientY,
      startRect: panelRect,
    };
    document.body.style.cursor = dir.includes("n") && dir.includes("e") || dir.includes("s") && dir.includes("w")
      ? "nesw-resize"
      : dir.includes("n") && dir.includes("w") || dir.includes("s") && dir.includes("e")
      ? "nwse-resize"
      : dir.includes("e") || dir.includes("w")
      ? "ew-resize"
      : "ns-resize";
    document.body.style.userSelect = "none";
  };

  const startMove = (event: React.MouseEvent) => {
    if (event.button !== 0) return;
    const target = event.target as HTMLElement;
    if (target.closest("button")) return;
    event.preventDefault();
    moveRef.current = {
      startX: event.clientX,
      startY: event.clientY,
      startRect: panelRect,
    };
    document.body.style.cursor = "move";
    document.body.style.userSelect = "none";
  };

  useEffect(() => {
    const handleOpen = () => { void openTerminal(); };
    const handleClose = () => setIsOpen(false);
    const handleConfigSaved = () => {
      void loadSavedConfig().then((config) => {
        if (isOpen && config) openWebSocket(config);
      });
    };
    const handleConfigDeleted = () => {
      closeSocket();
      setSavedConfig(null);
      setShowConfigHint(true);
      setHasConnectError(false);
      xtermRef.current?.clear();
    };
    const handleCommand = (event: Event) => {
      const command = (event as CustomEvent<string>).detail;
      void openTerminal().then(() => {
        if (command) sendCommand(command);
      });
    };

    window.addEventListener("terminal-open", handleOpen);
    window.addEventListener("terminal-close", handleClose);
    window.addEventListener("ssh-config-saved", handleConfigSaved);
    window.addEventListener("ssh-config-deleted", handleConfigDeleted);
    window.addEventListener("terminal-command", handleCommand);
    return () => {
      window.removeEventListener("terminal-open", handleOpen);
      window.removeEventListener("terminal-close", handleClose);
      window.removeEventListener("ssh-config-saved", handleConfigSaved);
      window.removeEventListener("ssh-config-deleted", handleConfigDeleted);
      window.removeEventListener("terminal-command", handleCommand);
    };
  }, [isOpen, isConnected, isConnecting, savedConfig]);

  useEffect(() => {
    if (isOpen && !isConnected && !isConnecting && !savedConfig) {
      void connectSavedConfig();
    }
  }, [isOpen]);

  return (
    <>
      {!isOpen && (
      <button onClick={() => { void openTerminal(); }}
        className="fixed bottom-4 right-4 z-[200] flex items-center gap-2 px-4 py-3 bg-[#37655B] hover:bg-[#2d5249] text-white rounded-lg shadow-lg transition-all">
        <TerminalIcon className="w-5 h-5" />
        <span className="text-sm font-medium hidden sm:inline">SSH 终端</span>
        <span className={`w-2 h-2 rounded-full ${isConnected ? "bg-green-400" : isConnecting ? "bg-blue-300" : "bg-amber-400"}`} />
      </button>
      )}

    <div
      ref={panelRef}
      className={`fixed z-[260] bg-[#0D1117] border border-[#30363D] rounded-xl shadow-2xl flex flex-col overflow-hidden ${isOpen ? "" : "hidden"}`}
      style={{
        left: panelRect.left,
        top: panelRect.top,
        width: panelRect.width,
        height: panelRect.height,
      }}
    >
      <div className="absolute inset-x-2 top-0 h-2 cursor-ns-resize z-10" onMouseDown={startResize("n")} />
      <div className="absolute inset-x-2 bottom-0 h-2 cursor-ns-resize z-10" onMouseDown={startResize("s")} />
      <div className="absolute inset-y-2 left-0 w-2 cursor-ew-resize z-10" onMouseDown={startResize("w")} />
      <div className="absolute inset-y-2 right-0 w-2 cursor-ew-resize z-10" onMouseDown={startResize("e")} />
      <div className="absolute left-0 top-0 h-4 w-4 cursor-nwse-resize z-20" onMouseDown={startResize("nw")} />
      <div className="absolute right-0 top-0 h-4 w-4 cursor-nesw-resize z-20" onMouseDown={startResize("ne")} />
      <div className="absolute left-0 bottom-0 h-4 w-4 cursor-nesw-resize z-20" onMouseDown={startResize("sw")} />
      <div className="absolute right-0 bottom-0 h-5 w-5 cursor-nwse-resize z-20" onMouseDown={startResize("se")}>
        <div className="absolute bottom-1 right-1 h-3 w-3 border-b-2 border-r-2 border-[#8B949E]/70 rounded-br-sm" />
      </div>

      <div className="flex items-center justify-between px-4 py-3 border-b border-[#30363D] cursor-move select-none" onMouseDown={startMove}>
        <div className="flex items-center gap-3 min-w-0">
          <TerminalIcon className="w-4 h-4 text-[#A0C4BC] shrink-0" />
          <span className="text-sm font-medium text-white shrink-0">Web SSH 实训终端</span>
          <span className={`text-xs px-2 py-0.5 rounded-full shrink-0 ${
            isConnected
              ? "bg-green-500/15 text-green-400 border border-green-500/30"
              : isConnecting
              ? "bg-blue-500/15 text-blue-300 border border-blue-500/30"
              : "bg-amber-500/15 text-amber-400 border border-amber-500/30"
          }`}>
            {isConnected ? "已连接" : isConnecting ? "连接中" : "未连接"}
          </span>
          {savedConfig && (
            <span className="hidden sm:inline text-xs text-[#8B949E] font-mono truncate">{formatSsh(savedConfig)}</span>
          )}
        </div>
        <button onClick={() => setIsOpen(false)}
          className="text-[#8B949E] hover:text-white transition-colors px-3 py-1 text-sm border border-[#30363D] hover:border-[#8B949E] rounded">
          关闭
        </button>
      </div>

      <div className="px-4 py-2 border-b border-[#30363D] text-xs text-[#8B949E]">
        这是完整交互式终端，支持 Tab 补全、方向键、Ctrl+C、vim/top/less 等 SSH 交互。
      </div>

      <div className={`flex-1 items-center justify-center p-8 ${showConfigHint ? "flex" : "hidden"}`}>
          <div className="w-full max-w-md space-y-5">
            <div>
              <h3 className="text-xl font-medium text-white mb-1">填写超算平台给你的 SSH 信息</h3>
              <p className="text-sm text-[#8B949E]">
                保存后，平台会通过后端 Web SSH 代理连接远程服务器。
              </p>
            </div>
            <div>
              <label className="block text-sm text-[#8B949E] mb-2">SSH 地址</label>
              <input
                type="text"
                value={sshInput}
                onChange={(e) => setSshInput(e.target.value)}
                className="w-full px-4 py-3 bg-[#161B22] border border-[#30363D] rounded-lg text-white text-sm outline-none focus:border-[#37655B] transition-colors"
                placeholder="ssh user@host -p port"
              />
            </div>
            <div>
              <label className="block text-sm text-[#8B949E] mb-2">SSH 密码</label>
              <input
                type="password"
                value={sshPassword}
                onChange={(e) => setSshPassword(e.target.value)}
                className="w-full px-4 py-3 bg-[#161B22] border border-[#30363D] rounded-lg text-white text-sm outline-none focus:border-[#37655B] transition-colors"
                placeholder="已保存密码可留空；需要修改密码时填写"
              />
            </div>
            <div className="flex gap-3">
              <button onClick={connectPanelConfig}
                className="flex-1 py-3 bg-[#238636] hover:bg-[#2EA043] text-white font-medium rounded-lg transition-colors">
                连接到 Web SSH
              </button>
              <button onClick={scrollToConfig}
                className="px-4 py-3 border border-[#30363D] hover:border-[#8B949E] text-[#C9D1D9] rounded-lg transition-colors flex items-center justify-center">
                <Settings className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>

      <div className={`flex-1 min-h-0 ${showConfigHint ? "hidden" : "flex"}`}>
          <div className="flex-1 flex flex-col min-w-0">
            <div className="flex-1 min-h-0 p-3 overflow-hidden" onClick={() => xtermRef.current?.focus()}>
              <div ref={terminalElRef} className="h-full w-full overscroll-contain" />
              {hasConnectError && (
                <div className="mt-3 flex flex-wrap gap-2 font-sans">
                  <button onClick={() => { void connectSavedConfig(); }}
                    className="inline-flex items-center gap-2 px-3 py-2 bg-[#238636] hover:bg-[#2EA043] text-white text-sm rounded-lg transition-colors">
                    <RefreshCw className="w-4 h-4" />
                    重新连接
                  </button>
                  <button onClick={() => setShowConfigHint(true)}
                    className="inline-flex items-center gap-2 px-3 py-2 border border-[#30363D] hover:border-[#8B949E] text-[#C9D1D9] text-sm rounded-lg transition-colors">
                    <Settings className="w-4 h-4" />
                    返回配置
                  </button>
                  <button onClick={scrollToConfig}
                    className="inline-flex items-center gap-2 px-3 py-2 border border-[#30363D] hover:border-[#8B949E] text-[#C9D1D9] text-sm rounded-lg transition-colors">
                    <Settings className="w-4 h-4" />
                    页面配置
                  </button>
                </div>
              )}
            </div>
          </div>
          <div className="w-56 border-l border-[#30363D] p-4 flex flex-col gap-3 overflow-auto">
            <h4 className="text-sm font-medium text-white">快捷命令</h4>
            <button onClick={clearTerminal}
              className="text-left px-3 py-2 bg-[#161B22] hover:bg-[#1C2128] border border-[#30363D] hover:border-[#37655B] rounded-lg text-xs text-[#C9D1D9] hover:text-white transition-all inline-flex items-center gap-2">
              <Trash2 className="w-3.5 h-3.5 text-[#A0C4BC]" />
              一键清屏
            </button>
            {quickCommands.map((qc, i) => (
              <button key={i} onClick={() => sendCommand(qc.command)}
                disabled={!isConnected}
                className="text-left px-3 py-2 bg-[#161B22] hover:bg-[#1C2128] disabled:opacity-40 border border-[#30363D] hover:border-[#37655B] rounded-lg text-xs text-[#C9D1D9] hover:text-white transition-all font-mono">
                {qc.command}
              </button>
            ))}
            <div className="mt-auto p-3 bg-[#161B22] rounded-lg border border-[#30363D]">
              <p className="text-xs text-[#8B949E] leading-relaxed">
                <AlertCircle className="w-3.5 h-3.5 inline mr-1 text-[#A0C4BC]" />
                在终端里直接按 Tab、方向键或 Ctrl+C 即可发送到远程 SSH。
              </p>
            </div>
          </div>
        </div>
    </div>
    </>
  );
}
