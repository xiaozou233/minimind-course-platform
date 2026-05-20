import { useState } from "react";
import { useNavigate } from "react-router";
import { useAuth } from "@/hooks/useAuth";
import { Cpu, Eye, EyeOff, ArrowLeft, Shield } from "lucide-react";

export default function Login() {
  const navigate = useNavigate();
  const { login, register } = useAuth();
  const [isLogin, setIsLogin] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [form, setForm] = useState({
    phone: "",
    name: "",
    id_card: "",
    password: "",
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      if (isLogin) {
        await login(form.phone, form.password);
        navigate("/");
        return;
      }

      if (form.password.length < 6) {
        setError("密码至少 6 位");
        return;
      }
      if (form.id_card.length !== 18) {
        setError("身份证号必须为 18 位");
        return;
      }
      if (!/^1[3-9]\d{9}$/.test(form.phone)) {
        setError("手机号格式不正确");
        return;
      }

      await register(form);
      setIsLogin(true);
      setError("");
      setForm({ ...form, name: "", id_card: "", password: "" });
      alert("注册成功，请等待管理员审核");
    } catch (err: any) {
      setError(err.message || "操作失败");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#F0FDF4] via-white to-[#EFF6FF] flex items-center justify-center px-4">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <div className="w-16 h-16 bg-[#37655B] rounded-2xl flex items-center justify-center mx-auto mb-4 shadow-lg">
            <Cpu className="w-8 h-8 text-white" />
          </div>
          <h1 className="text-2xl font-bold text-[#1E293B]">模力创新平台</h1>
          <p className="text-sm text-slate-500 mt-1">哈尔滨工业大学人工智能研究院</p>
        </div>

        <div className="bg-white rounded-2xl shadow-xl border border-slate-200 p-8">
          <h2 className="text-xl font-semibold text-[#1E293B] mb-1">
            {isLogin ? "欢迎回来" : "注册账号"}
          </h2>
          <p className="text-sm text-slate-500 mb-6">
            {isLogin ? "登录后继续学习大模型课程" : "填写信息注册新账号"}
          </p>

          {error && (
            <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg text-sm text-red-700">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-[#1E293B] mb-1.5">手机号码</label>
              <input
                type="tel"
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                placeholder="请输入 11 位手机号"
                maxLength={11}
                className="w-full px-4 py-2.5 border border-slate-300 rounded-lg text-sm outline-none focus:border-[#37655B] focus:ring-2 focus:ring-[#37655B]/10 transition-all bg-slate-50"
                required
              />
            </div>

            {!isLogin && (
              <>
                <div>
                  <label className="block text-sm font-medium text-[#1E293B] mb-1.5">真实姓名</label>
                  <input
                    type="text"
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    placeholder="请输入真实姓名"
                    className="w-full px-4 py-2.5 border border-slate-300 rounded-lg text-sm outline-none focus:border-[#37655B] focus:ring-2 focus:ring-[#37655B]/10 transition-all bg-slate-50"
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-[#1E293B] mb-1.5">身份证号</label>
                  <input
                    type="text"
                    value={form.id_card}
                    onChange={(e) => setForm({ ...form, id_card: e.target.value })}
                    placeholder="请输入 18 位身份证号"
                    maxLength={18}
                    className="w-full px-4 py-2.5 border border-slate-300 rounded-lg text-sm outline-none focus:border-[#37655B] focus:ring-2 focus:ring-[#37655B]/10 transition-all bg-slate-50"
                    required
                  />
                </div>
              </>
            )}

            <div>
              <label className="block text-sm font-medium text-[#1E293B] mb-1.5">密码</label>
              <div className="relative">
                <input
                  type={showPassword ? "text" : "password"}
                  value={form.password}
                  onChange={(e) => setForm({ ...form, password: e.target.value })}
                  placeholder={isLogin ? "请输入密码" : "至少 6 位密码"}
                  className="w-full px-4 py-2.5 border border-slate-300 rounded-lg text-sm outline-none focus:border-[#37655B] focus:ring-2 focus:ring-[#37655B]/10 transition-all bg-slate-50 pr-10"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 bg-[#37655B] hover:bg-[#2d5249] disabled:opacity-50 text-white font-medium rounded-lg transition-colors shadow-sm"
            >
              {loading ? "请稍候..." : isLogin ? "登录" : "注册"}
            </button>
          </form>

          <div className="mt-6 text-center">
            <button
              onClick={() => { setIsLogin(!isLogin); setError(""); }}
              className="text-sm text-[#37655B] hover:underline flex items-center justify-center gap-1 mx-auto"
            >
              {isLogin ? (
                <>没有账号？<span className="font-medium">去注册</span></>
              ) : (
                <><ArrowLeft className="w-3 h-3" />已有账号？<span className="font-medium">去登录</span></>
              )}
            </button>
          </div>
        </div>

        <div className="mt-6 flex items-center justify-center">
          <button
            onClick={() => navigate("/admin")}
            className="text-xs text-slate-400 hover:text-[#37655B] flex items-center gap-1 transition-colors"
          >
            <Shield className="w-3 h-3" />
            管理员后台
          </button>
        </div>

        <p className="text-center text-xs text-slate-400 mt-4">
          注册后需管理员审核通过方可使用
        </p>
      </div>
    </div>
  );
}
