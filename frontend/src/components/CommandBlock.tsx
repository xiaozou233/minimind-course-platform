import { useState } from "react";
import { Copy, Check, Send } from "lucide-react";
import { useTerminal } from "@/hooks/useTerminal";

interface CommandBlockProps {
  command: string;
  params?: { name: string; meaning: string; default: string }[];
}

export default function CommandBlock({ command, params }: CommandBlockProps) {
  const [copied, setCopied] = useState(false);
  const [sent, setSent] = useState(false);
  const { setOpen, sendCommand, isOpen } = useTerminal();

  const handleCopy = () => {
    navigator.clipboard.writeText(command).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  };

  const handleSend = () => {
    if (!isOpen) {
      setOpen(true);
      setTimeout(() => {
        sendCommand(command);
      }, 500);
    } else {
      sendCommand(command);
    }
    setSent(true);
    setTimeout(() => setSent(false), 2000);
  };

  return (
    <div className="mt-3 mb-4 rounded-lg overflow-hidden border border-[#30363D]">
      {/* Toolbar */}
      <div className="flex items-center gap-2 px-3 py-2 bg-[#161B22] border-b border-[#30363D]">
        <button
          onClick={handleCopy}
          className="flex items-center gap-1.5 px-3 py-1.5 text-xs text-[#C9D1D9] bg-[#21262D] hover:bg-[#30363D] rounded-md transition-colors border border-[#30363D]"
        >
          {copied ? <Check className="w-3.5 h-3.5 text-green-400" /> : <Copy className="w-3.5 h-3.5" />}
          {copied ? "已复制" : "复制命令"}
        </button>
        <button
          onClick={handleSend}
          className="flex items-center gap-1.5 px-3 py-1.5 text-xs text-white bg-[#238636] hover:bg-[#2EA043] rounded-md transition-colors"
        >
          {sent ? <Check className="w-3.5 h-3.5" /> : <Send className="w-3.5 h-3.5" />}
          {sent ? "已填入" : "发送到 SSH 终端"}
        </button>
      </div>

      {/* Code */}
      <pre className="bg-[#0D1117] p-4 overflow-x-auto text-sm text-[#C9D1D9] font-mono leading-relaxed">
        {command}
      </pre>

      {/* Params Table */}
      {params && params.length > 0 && (
        <div className="border-t border-[#30363D]">
          <table className="w-full text-xs">
            <thead>
              <tr className="bg-[#161B22] border-b border-[#30363D]">
                <th className="text-left py-2 px-4 text-[#8B949E] font-normal">参数</th>
                <th className="text-left py-2 px-4 text-[#8B949E] font-normal">含义</th>
                <th className="text-left py-2 px-4 text-[#8B949E] font-normal">默认值</th>
              </tr>
            </thead>
            <tbody>
              {params.map((p) => (
                <tr key={p.name} className="border-b border-[#30363D]/50 hover:bg-[#161B22]/50">
                  <td className="py-2 px-4 text-[#D29922] font-mono">{p.name}</td>
                  <td className="py-2 px-4 text-[#C9D1D9]">{p.meaning}</td>
                  <td className="py-2 px-4 text-[#8B949E] font-mono">{p.default}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
