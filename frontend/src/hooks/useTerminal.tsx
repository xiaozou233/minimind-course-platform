import { createContext, useCallback, useContext, useState, type ReactNode } from "react";

interface TerminalContextType {
  isOpen: boolean;
  toggleOpen: () => void;
  setOpen: (v: boolean) => void;
  sendCommand: (cmd: string) => void;
}

const TerminalContext = createContext<TerminalContextType | null>(null);

export function TerminalProvider({ children }: { children: ReactNode }) {
  const [isOpen, setIsOpen] = useState(false);

  const setOpen = useCallback((v: boolean) => {
    setIsOpen(v);
    window.dispatchEvent(new CustomEvent(v ? "terminal-open" : "terminal-close"));
  }, []);

  const toggleOpen = useCallback(() => {
    setIsOpen(prev => {
      const next = !prev;
      window.dispatchEvent(new CustomEvent(next ? "terminal-open" : "terminal-close"));
      return next;
    });
  }, []);

  const sendCommand = useCallback((cmd: string) => {
    window.dispatchEvent(new CustomEvent("terminal-command", { detail: cmd }));
  }, []);

  return (
    <TerminalContext.Provider value={{ isOpen, toggleOpen, setOpen, sendCommand }}>
      {children}
    </TerminalContext.Provider>
  );
}

export function useTerminal() {
  const ctx = useContext(TerminalContext);
  if (!ctx) throw new Error("useTerminal must be used within TerminalProvider");
  return ctx;
}
