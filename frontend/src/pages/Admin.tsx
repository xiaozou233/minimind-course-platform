import { useEffect, useState } from "react";
import { useNavigate } from "react-router";
import { useAuth } from "@/hooks/useAuth";
import { authAPI, adminAPI } from "@/services/api";
import Header from "@/components/Header";
import {
  Users, UserCheck, UserX, Clock, Shield, ArrowLeft,
  CheckCircle2, XCircle, AlertCircle, LogIn, Eye, EyeOff
} from "lucide-react";

interface UserItem {
  id: number;
  phone: string;
  name: string;
  id_card: string;
  status: string;
  role: string;
  created_at: string;
}

function AdminLogin() {
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const data = await authAPI.login({ phone, password });
      if (data.user?.role !== "admin") {
        localStorage.removeItem("token");
        setError("该账号不是管理员，无法进入后台");
        return;
      }
      localStorage.setItem("token", data.token);
      window.location.reload();
    } catch (err: any) {
      setError(err.message || "登录失败");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#F0FDF4] via-white to-[#EFF6FF] flex items-center justify-center px-4">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <div className="w-16 h-16 bg-[#37655B] rounded-2xl flex items-center justify-center mx-auto mb-4 shadow-lg">
            <Shield className="w-8 h-8 text-white" />
          </div>
          <h1 className="text-2xl font-bold text-[#1E293B]">管理员后台</h1>
          <p className="text-sm text-slate-500 mt-1">模力创新平台</p>
        </div>

        <div className="bg-white rounded-2xl shadow-xl border border-slate-200 p-8">
          <h2 className="text-lg font-semibold text-[#1E293B] mb-1">管理员登录</h2>
          <p className="text-sm text-slate-500 mb-6">请输入管理员账号和密码</p>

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
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="请输入管理员手机号"
                maxLength={11}
                className="w-full px-4 py-2.5 border border-slate-300 rounded-lg text-sm outline-none focus:border-[#37655B] focus:ring-2 focus:ring-[#37655B]/10 transition-all bg-slate-50"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-[#1E293B] mb-1.5">密码</label>
              <div className="relative">
                <input
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="请输入密码"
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
              className="w-full py-2.5 bg-[#37655B] hover:bg-[#2d5249] disabled:opacity-50 text-white font-medium rounded-lg transition-colors shadow-sm flex items-center justify-center gap-2"
            >
              <LogIn className="w-4 h-4" />
              {loading ? "登录中..." : "登录"}
            </button>
          </form>

          <div className="mt-6 text-center">
            <button
              onClick={() => navigate("/login")}
              className="text-sm text-[#37655B] hover:underline flex items-center justify-center gap-1 mx-auto"
            >
              <ArrowLeft className="w-3 h-3" />
              返回用户登录
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function Admin() {
  const navigate = useNavigate();
  const { user, isAdmin, isLoading } = useAuth();
  const [users, setUsers] = useState<UserItem[]>([]);
  const [stats, setStats] = useState({ total: 0, pending: 0, approved: 0, rejected: 0 });
  const [dataLoading, setDataLoading] = useState(true);

  const loadData = async () => {
    try {
      setDataLoading(true);
      const [usersData, statsData] = await Promise.all([
        adminAPI.getUsers(),
        adminAPI.getStats(),
      ]);
      setUsers(usersData);
      setStats(statsData);
    } catch (err) {
      console.error(err);
    } finally {
      setDataLoading(false);
    }
  };

  useEffect(() => {
    if (isAdmin) {
      loadData();
    }
  }, [isAdmin]);

  const handleStatus = async (id: number, status: string) => {
    try {
      await adminAPI.updateStatus(id, status);
      loadData();
    } catch (err: any) {
      alert(err.message);
    }
  };

  if (isLoading) {
    return <div className="min-h-screen bg-slate-50 flex items-center justify-center text-slate-500">加载中...</div>;
  }

  if (!user || !isAdmin) {
    return <AdminLogin />;
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <Header />

      <div className="max-w-[1400px] mx-auto px-6 py-8">
        <div className="flex items-center gap-3 mb-8">
          <Shield className="w-6 h-6 text-[#37655B]" />
          <h1 className="text-2xl font-bold text-[#1E293B]">后台管理</h1>
          <div className="ml-auto flex items-center gap-3">
            <button onClick={loadData}
              className="text-sm px-3 py-1.5 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors text-slate-600">
              刷新数据
            </button>
            <button onClick={() => navigate("/")}
              className="text-sm text-[#37655B] hover:underline flex items-center gap-1">
              <ArrowLeft className="w-4 h-4" />返回课程
            </button>
          </div>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
          {[
            { label: "总用户", value: stats.total, icon: Users, color: "bg-blue-50 text-blue-600" },
            { label: "待审核", value: stats.pending, icon: Clock, color: "bg-amber-50 text-amber-600" },
            { label: "已通过", value: stats.approved, icon: UserCheck, color: "bg-green-50 text-green-600" },
            { label: "已拒绝", value: stats.rejected, icon: UserX, color: "bg-red-50 text-red-600" },
          ].map((stat) => (
            <div key={stat.label} className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-slate-500">{stat.label}</p>
                  <p className="text-2xl font-bold text-[#1E293B] mt-1">{stat.value}</p>
                </div>
                <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${stat.color}`}>
                  <stat.icon className="w-5 h-5" />
                </div>
              </div>
            </div>
          ))}
        </div>

        <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
            <h2 className="text-lg font-semibold text-[#1E293B]">用户列表</h2>
            <span className="text-sm text-slate-500">共 {users.length} 人</span>
          </div>

          {dataLoading ? (
            <div className="p-8 text-center text-slate-500">加载中...</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200">
                    <th className="text-left py-3 px-4 font-medium text-slate-600">ID</th>
                    <th className="text-left py-3 px-4 font-medium text-slate-600">姓名</th>
                    <th className="text-left py-3 px-4 font-medium text-slate-600">手机号</th>
                    <th className="text-left py-3 px-4 font-medium text-slate-600">身份证号</th>
                    <th className="text-left py-3 px-4 font-medium text-slate-600">角色</th>
                    <th className="text-left py-3 px-4 font-medium text-slate-600">状态</th>
                    <th className="text-left py-3 px-4 font-medium text-slate-600">注册时间</th>
                    <th className="text-left py-3 px-4 font-medium text-slate-600">操作</th>
                  </tr>
                </thead>
                <tbody>
                  {users.map((u) => (
                    <tr key={u.id} className="border-b border-slate-100 hover:bg-slate-50/50">
                      <td className="py-3 px-4 text-slate-600">{u.id}</td>
                      <td className="py-3 px-4 font-medium text-[#1E293B]">{u.name}</td>
                      <td className="py-3 px-4 text-slate-600 font-mono">{u.phone}</td>
                      <td className="py-3 px-4 text-slate-500 font-mono">{u.id_card}</td>
                      <td className="py-3 px-4">
                        <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${
                          u.role === "admin"
                            ? "bg-purple-50 text-purple-700 border border-purple-200"
                            : "bg-slate-100 text-slate-600 border border-slate-200"
                        }`}>
                          {u.role === "admin" ? "管理员" : "学生"}
                        </span>
                      </td>
                      <td className="py-3 px-4">
                        <span className={`inline-flex items-center gap-1 text-xs px-2 py-0.5 rounded-full font-medium ${
                          u.status === "approved"
                            ? "bg-green-50 text-green-700 border border-green-200"
                            : u.status === "pending"
                            ? "bg-amber-50 text-amber-700 border border-amber-200"
                            : "bg-red-50 text-red-700 border border-red-200"
                        }`}>
                          {u.status === "approved" ? <CheckCircle2 className="w-3 h-3" />
                            : u.status === "pending" ? <AlertCircle className="w-3 h-3" />
                            : <XCircle className="w-3 h-3" />}
                          {u.status === "approved" ? "已通过" : u.status === "pending" ? "待审核" : "已拒绝"}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-slate-500 text-xs">
                        {u.created_at ? new Date(u.created_at).toLocaleDateString() : "-"}
                      </td>
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-2">
                          {u.status === "pending" && (
                            <>
                              <button onClick={() => handleStatus(u.id, "approved")}
                                className="text-xs px-3 py-1.5 bg-green-50 text-green-700 border border-green-200 rounded-lg hover:bg-green-100 transition-colors font-medium">
                                通过
                              </button>
                              <button onClick={() => handleStatus(u.id, "rejected")}
                                className="text-xs px-3 py-1.5 bg-red-50 text-red-700 border border-red-200 rounded-lg hover:bg-red-100 transition-colors font-medium">
                                拒绝
                              </button>
                            </>
                          )}
                          {u.status === "rejected" && (
                            <button onClick={() => handleStatus(u.id, "approved")}
                              className="text-xs px-3 py-1.5 bg-green-50 text-green-700 border border-green-200 rounded-lg hover:bg-green-100 transition-colors font-medium">
                              重新通过
                            </button>
                          )}
                          {u.status === "approved" && (
                            <span className="text-xs text-slate-400">已审核</span>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {users.length === 0 && (
                <div className="p-8 text-center text-slate-400">暂无用户</div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
