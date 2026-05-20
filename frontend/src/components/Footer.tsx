import { Github, BookOpen, MessageSquare, Cpu } from "lucide-react";

export default function Footer() {
  return (
    <footer className="bg-white border-t border-slate-200">
      <div className="max-w-[1400px] mx-auto px-6 py-10">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-[#37655B]/10 rounded-lg flex items-center justify-center">
              <Cpu className="w-5 h-5 text-[#37655B]" />
            </div>
            <div>
              <span className="text-lg font-semibold text-[#1E293B] block">模力创新平台</span>
              <span className="text-xs text-slate-500">哈尔滨工业大学人工智能研究院</span>
            </div>
          </div>

          <div className="flex items-center gap-6">
            <a href="https://github.com/jingyaogong/minimind" target="_blank" rel="noopener noreferrer"
              className="flex items-center gap-2 text-sm text-slate-500 hover:text-[#37655B] transition-colors">
              <Github className="w-4 h-4" />
              <span>课程代码仓库</span>
            </a>
            <a href="#" className="flex items-center gap-2 text-sm text-slate-500 hover:text-[#37655B] transition-colors">
              <BookOpen className="w-4 h-4" />
              <span>课程文档</span>
            </a>
            <a href="#" className="flex items-center gap-2 text-sm text-slate-500 hover:text-[#37655B] transition-colors">
              <MessageSquare className="w-4 h-4" />
              <span>问题反馈</span>
            </a>
          </div>
        </div>

        <div className="mt-8 pt-6 border-t border-slate-200 text-center">
          <p className="text-xs text-slate-400">
            &copy; 2025 哈尔滨工业大学人工智能研究院 - 模力创新平台
          </p>
        </div>
      </div>
    </footer>
  );
}
