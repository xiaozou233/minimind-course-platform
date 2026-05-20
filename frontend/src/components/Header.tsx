import { Link, useLocation } from "react-router";
import { useAuth } from "@/hooks/useAuth";
import { Terminal, LogOut, User, Shield } from "lucide-react";

export default function Header() {
  const { user, logout, isAdmin } = useAuth();
  const location = useLocation();

  if (location.pathname === "/login") return null;

  return (
    <header className="sticky top-0 z-[100] bg-white/90 backdrop-blur-md border-b border-slate-200">
      <div className="max-w-[1400px] mx-auto px-6 py-3 flex items-center justify-between">
        <Link to="/" className="flex items-center gap-2 group">
          <div className="w-8 h-8 bg-[#37655B] rounded-lg flex items-center justify-center">
            <Terminal className="w-4 h-4 text-white" />
          </div>
          <div className="flex flex-col">
            <span className="text-base font-semibold text-[#1E293B] leading-tight">模力创新平台</span>
            <span className="text-[10px] text-slate-500 leading-tight">哈尔滨工业大学人工智能研究院</span>
          </div>
        </Link>

        <div className="flex items-center gap-3">
          {isAdmin && (
            <Link to="/admin"
              className="flex items-center gap-1.5 px-3 py-1.5 text-sm text-purple-600 bg-purple-50 border border-purple-200 hover:bg-purple-100 rounded-lg transition-all">
              <Shield className="w-3.5 h-3.5" />
              <span>后台管理</span>
            </Link>
          )}

          {user ? (
            <div className="flex items-center gap-3">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-full bg-[#37655B] flex items-center justify-center">
                  <User className="w-4 h-4 text-white" />
                </div>
                <span className="text-sm text-[#1E293B] hidden sm:block">{user.name}</span>
              </div>
              <button onClick={logout}
                className="flex items-center gap-1 px-3 py-1.5 text-sm text-slate-600 border border-slate-300 hover:bg-slate-100 rounded-lg transition-all">
                <LogOut className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">退出</span>
              </button>
            </div>
          ) : (
            <Link to="/login"
              className="px-4 py-1.5 text-sm text-white bg-[#37655B] hover:bg-[#2d5249] transition-all rounded-lg">
              登录
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}
