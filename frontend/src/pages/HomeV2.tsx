import { useEffect, useRef, useState } from "react";
import {
  ChevronDown,
  Terminal,
  BookOpen,
  Cpu,
  Database,
  Zap,
  Rocket,
  Wifi,
  Shield,
  GraduationCap,
  Layers,
  ArrowRight,
  Play,
  Code2,
  FlaskConical,
} from "lucide-react";
import { courseV2Data as courseData } from "@/data/course.v2";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import ScrollProgress from "@/components/ScrollProgress";
import TerminalPanel from "@/components/TerminalPanel";
import CommandBlock from "@/components/CommandBlock";
import ParticleBackground from "@/components/ParticleBackground";
import GpuMonitorFloat from "@/components/GpuMonitorFloat";
import BackendStatusBannerV2 from "@/components/BackendStatusBannerV2";
import SshConfigFormV2 from "@/components/SshConfigFormV2";

const dayIcons = [BookOpen, Database, Cpu, Zap, Rocket];
const dayAccentColors = [
  "bg-emerald-50 text-emerald-700 border-emerald-200",
  "bg-blue-50 text-blue-700 border-blue-200",
  "bg-amber-50 text-amber-700 border-amber-200",
  "bg-purple-50 text-purple-700 border-purple-200",
  "bg-rose-50 text-rose-700 border-rose-200",
];
const dayIconColors = ["text-emerald-600", "text-blue-600", "text-amber-600", "text-purple-600", "text-rose-600"];
const dayIconBgColors = ["bg-emerald-100", "bg-blue-100", "bg-amber-100", "bg-purple-100", "bg-rose-100"];

function ComparisonCard({
  title,
  left,
  right,
  conclusion,
}: {
  title: string;
  left: { label: string; content: string };
  right: { label: string; content: string };
  conclusion: string;
}) {
  return (
    <div className="mt-6 rounded-xl border border-slate-200 overflow-hidden bg-white shadow-sm">
      <div className="px-5 py-3 bg-amber-50 border-b border-amber-200 flex items-center gap-2">
        <FlaskConical className="w-4 h-4 text-amber-600" />
        <h4 className="text-sm font-medium text-amber-800">{title}</h4>
      </div>
      <div className="grid md:grid-cols-2 divide-y md:divide-y-0 md:divide-x divide-slate-200">
        <div className="p-5 bg-red-50/30">
          <div className="flex items-center gap-2 mb-3">
            <span className="w-2 h-2 rounded-full bg-red-400" />
            <span className="text-xs text-red-600 font-medium uppercase tracking-wider">{left.label}</span>
          </div>
          <pre className="text-slate-700 text-sm whitespace-pre-wrap font-mono leading-relaxed">{left.content}</pre>
        </div>
        <div className="p-5 bg-green-50/30">
          <div className="flex items-center gap-2 mb-3">
            <span className="w-2 h-2 rounded-full bg-green-400" />
            <span className="text-xs text-green-600 font-medium uppercase tracking-wider">{right.label}</span>
          </div>
          <pre className="text-slate-700 text-sm whitespace-pre-wrap font-mono leading-relaxed">{right.content}</pre>
        </div>
      </div>
      <div className="px-5 py-3 bg-slate-50 border-t border-slate-200">
        <p className="text-sm text-[#37655B] font-medium">{conclusion}</p>
      </div>
    </div>
  );
}

export default function HomeV2() {
  const [expandedDays, setExpandedDays] = useState<Set<number>>(new Set([1]));
  const [visibleSections, setVisibleSections] = useState<Set<number>>(new Set());
  const observerRef = useRef<IntersectionObserver | null>(null);

  useEffect(() => {
    observerRef.current = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          const id = parseInt(entry.target.id.replace("day-", ""));
          if (entry.isIntersecting) {
            setVisibleSections((prev) => new Set(prev).add(id));
          }
        });
      },
      { threshold: 0.1, rootMargin: "-10% 0px" }
    );

    courseData.forEach((_, i) => {
      const el = document.getElementById(`day-${i + 1}`);
      if (el) observerRef.current?.observe(el);
    });

    return () => observerRef.current?.disconnect();
  }, []);

  const toggleDay = (day: number) => {
    setExpandedDays((prev) => {
      const next = new Set(prev);
      if (next.has(day)) next.delete(day);
      else next.add(day);
      return next;
    });
  };

  return (
    <div className="min-h-screen bg-white text-[#1E293B]">
      <ParticleBackground />
      <Header />
      <ScrollProgress />

      {/* ===== Hero Section ===== */}
      <section className="relative overflow-hidden bg-gradient-to-br from-[#F0FDF4] via-white to-[#EFF6FF]">
        {/* Decorative shapes */}
        <div className="absolute top-20 right-[15%] w-72 h-72 bg-[#37655B]/5 rounded-full blur-3xl" />
        <div className="absolute bottom-10 left-[10%] w-64 h-64 bg-blue-100/40 rounded-full blur-3xl" />
        <div className="absolute top-40 left-[30%] w-3 h-3 bg-[#37655B]/20 rounded-full" />
        <div className="absolute top-60 right-[25%] w-2 h-2 bg-amber-300/50 rounded-full" />

        <div className="relative max-w-[1400px] mx-auto px-6 pt-20 pb-16 lg:pl-16">
          {/* Badge */}
          <div className="inline-flex items-center gap-2 px-3 py-1.5 bg-white border border-slate-200 rounded-full mb-6 shadow-sm">
            <GraduationCap className="w-4 h-4 text-[#37655B]" />
            <span className="text-xs text-slate-600 font-medium">哈尔滨工业大学人工智能研究院</span>
          </div>

          <h1 className="text-5xl md:text-6xl font-bold tracking-tight leading-none mb-4">
            <span className="text-[#1E293B]">MiniMind</span>
            <span className="text-[#37655B]"> 教学增强</span>
            <span className="text-[#1E293B]">平台</span>
          </h1>
          <p className="text-xl md:text-2xl text-slate-500 font-light mb-5 max-w-2xl">
            V2：融合 PPT 内容的 MiniMind 实训课程平台
          </p>
          <p className="text-base text-slate-500 max-w-2xl leading-relaxed mb-8">
            本版本在原课程平台基础上加入组会 PPT 的核心讲解内容，把“模型如何工作、数据如何进入、训练如何发生、能力如何优化、服务如何部署”整理成更适合课堂讲授和自学复盘的教学路径。
          </p>

          <div className="flex flex-wrap gap-3">
            <button onClick={() => document.getElementById("course-outline")?.scrollIntoView({ behavior: "smooth" })}
              className="flex items-center gap-2 px-6 py-2.5 bg-[#37655B] hover:bg-[#2d5249] text-white rounded-lg transition-colors font-medium shadow-sm shadow-[#37655B]/20">
              <Play className="w-4 h-4" />
              开始学习
            </button>
            <button onClick={() => document.getElementById("ssh-config-section")?.scrollIntoView({ behavior: "smooth" })}
              className="flex items-center gap-2 px-6 py-2.5 bg-white text-slate-700 border border-slate-300 hover:border-[#37655B] hover:text-[#37655B] rounded-lg transition-all">
              <Terminal className="w-4 h-4" />
              配置 SSH
            </button>
          </div>

          {/* Stats */}
          <div className="mt-14 flex items-center gap-10 md:gap-16">
            {[
              { label: "课程天数", value: "5 天" },
              { label: "PPT 知识卡", value: "15+" },
              { label: "GPU 资源", value: "A100" },
            ].map((stat) => (
              <div key={stat.label} className="flex flex-col">
                <span className="text-2xl md:text-3xl font-bold text-[#1E293B]">{stat.value}</span>
                <span className="text-xs text-slate-400 mt-0.5">{stat.label}</span>
              </div>
            ))}
          </div>

          <div className="mt-8 flex items-center gap-2 text-slate-400 text-sm">
            <ChevronDown className="w-4 h-4 animate-bounce" />
            <span>向下滚动查看课程</span>
          </div>

          <div className="mt-8 max-w-3xl">
            <BackendStatusBannerV2 />
          </div>
        </div>
      </section>

      {/* ===== Course Outline ===== */}
      <section id="course-outline" className="relative py-20 lg:pl-16 bg-white">
        <div className="max-w-[1400px] mx-auto px-6">
          <div className="flex items-center gap-3 mb-2">
            <Layers className="w-5 h-5 text-[#37655B]" />
            <h2 className="text-3xl font-bold text-[#1E293B]">课程大纲</h2>
          </div>
          <p className="text-slate-500 mb-10 ml-8">5 天循序渐进，从理论到实践完整覆盖</p>

          <div className="grid gap-4">
            {courseData.map((day, index) => {
              const Icon = dayIcons[index];
              return (
                <div key={day.day}
                  className="group relative bg-white border border-slate-200 hover:border-[#37655B]/40 rounded-xl p-6 cursor-pointer transition-all duration-300 hover:shadow-md"
                  onClick={() => document.getElementById(`day-${day.day}`)?.scrollIntoView({ behavior: "smooth" })}>
                  <div className="flex items-start gap-5">
                    <div className={`flex-shrink-0 w-14 h-14 ${dayIconBgColors[index]} rounded-xl flex items-center justify-center transition-all`}>
                      <Icon className={`w-6 h-6 ${dayIconColors[index]}`} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-3 mb-1">
                        <span className={`text-xs font-mono px-2.5 py-0.5 rounded-md border ${dayAccentColors[index]}`}>
                          Day {day.day}
                        </span>
                        <h3 className="text-lg font-semibold text-[#1E293B] group-hover:text-[#37655B] transition-colors">
                          {day.title}
                        </h3>
                      </div>
                      <p className="text-slate-500 text-sm mb-2">{day.summary}</p>
                      <div className="flex flex-wrap gap-x-4 gap-y-1">
                        {day.points.map((point, i) => (
                          <span key={i} className="text-xs text-slate-400 flex items-center gap-1.5">
                            <span className="w-1 h-1 rounded-full bg-[#37655B]" />
                            {point}
                          </span>
                        ))}
                      </div>
                    </div>
                    <ArrowRight className="w-5 h-5 text-slate-300 group-hover:text-[#37655B] group-hover:translate-x-1 transition-all flex-shrink-0 mt-4" />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* ===== Day Details ===== */}
      {courseData.map((day, index) => (
        <section key={day.day} id={`day-${day.day}`}
          className={`relative py-20 lg:pl-16 ${index % 2 === 1 ? "bg-slate-50/50" : "bg-white"}`}>
          <div className={`max-w-[1400px] mx-auto px-6 transition-all duration-500 ${
            visibleSections.has(day.day) ? "opacity-100 translate-y-0" : "opacity-0 translate-y-10"
          }`}>
            {/* Day Header */}
            <div className="flex items-start gap-6 mb-10">
              <img src={day.image} alt={day.title}
                className={`w-24 h-24 md:w-28 md:h-28 object-cover rounded-xl border shadow-sm flex-shrink-0 ${dayAccentColors[index].split(" ")[2]}`} />
              <div>
                <span className={`text-xs font-mono px-2.5 py-0.5 rounded-md border ${dayAccentColors[index]}`}>Day {day.day}</span>
                <h2 className="text-2xl md:text-3xl font-bold text-[#1E293B] mt-2 mb-1">{day.title}</h2>
                <p className="text-slate-500">{day.summary}</p>
              </div>
            </div>


            {day.pptHighlights && (
              <div className="mb-10 grid md:grid-cols-3 gap-4">
                {day.pptHighlights.map((item, hi) => (
                  <div key={hi} className="bg-white border border-[#37655B]/20 rounded-xl p-5 shadow-sm">
                    <div className="text-xs font-mono tracking-wider text-[#37655B] mb-2">{item.label}</div>
                    <h3 className="text-base font-semibold text-[#1E293B] mb-2">{item.title}</h3>
                    <p className="text-sm text-slate-500 leading-relaxed">{item.detail}</p>
                  </div>
                ))}
              </div>
            )}

            {/* Theory Content */}
            <div className="mb-10">
              <button onClick={() => toggleDay(day.day)}
                className="flex items-center gap-2 text-[#1E293B] hover:text-[#37655B] transition-colors mb-5 group">
                <BookOpen className="w-5 h-5 text-[#37655B]" />
                <span className="text-base font-semibold">理论知识</span>
                <span className="text-xs text-slate-400 ml-1 group-hover:text-[#37655B] transition-colors">
                  {expandedDays.has(day.day) ? "点击收起" : "点击展开"}
                </span>
              </button>

              {expandedDays.has(day.day) && (
                <div className="space-y-6 animate-fade-in-up">
                  {day.theory.map((section, si) => (
                    <div key={si} className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-sm">
                      <div className="px-5 py-3 border-b border-slate-100 bg-slate-50/50 flex items-center gap-2">
                        <Code2 className="w-4 h-4 text-[#37655B]" />
                        <h3 className="text-[#37655B] font-medium text-sm">{section.subtitle}</h3>
                      </div>
                      <div className="p-5">
                        <div className="grid md:grid-cols-5 gap-6">
                          <div className={`${section.diagram ? "md:col-span-3" : "md:col-span-5"}`}>
                            <div className="space-y-3">
                              {section.content.map((p, pi) => (
                                <p key={pi} className="text-slate-600 text-sm leading-relaxed whitespace-pre-line">
                                  {p}
                                </p>
                              ))}
                            </div>
                            {section.code && <CommandBlock command={section.code} />}
                          </div>
                          {section.diagram && (
                            <div className="md:col-span-2">
                              <div className="bg-slate-50 border border-slate-200 rounded-lg p-4">
                                <div className="text-xs text-slate-400 mb-2 font-mono">示意图</div>
                                <pre className="text-[#37655B] text-xs font-mono whitespace-pre overflow-x-auto">
                                  {section.diagram}
                                </pre>
                              </div>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Practice Tasks */}
            <div className="bg-white border-2 border-[#37655B]/20 rounded-xl overflow-hidden shadow-sm">
              <div className="px-6 py-4 border-b border-slate-100 bg-[#37655B]/[0.03] flex items-center gap-3">
                <Terminal className="w-5 h-5 text-[#238636]" />
                <h3 className="text-base font-semibold text-[#37655B]">今日实践</h3>
                <span className="text-xs text-slate-500 bg-slate-100 px-2 py-0.5 rounded ml-2">
                  {day.practice}
                </span>
              </div>
              <div className="p-6 space-y-8">
                {day.practiceTasks.map((task, ti) => (
                  <div key={ti}>
                    <h4 className="text-[#1E293B] font-semibold mb-3 flex items-center gap-2">
                      <span className="w-6 h-6 rounded-full bg-[#37655B]/10 text-[#37655B] text-xs flex items-center justify-center font-bold">
                        {ti + 1}
                      </span>
                      {task.title}
                    </h4>
                    <div className="space-y-3 ml-8">
                      {task.steps.map((step, si) => (
                        <div key={si}>
                          <p className="text-slate-600 text-sm mb-2">{step.description}</p>
                          {step.command && <CommandBlock command={step.command} params={step.params} />}
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Comparisons */}
            {day.comparisons?.map((comp, ci) => (
              <ComparisonCard key={ci} {...comp} />
            ))}
          </div>
        </section>
      ))}

      {/* ===== VPN & SSH Config ===== */}
      <section id="ssh-config-section" className="relative py-20 bg-gradient-to-b from-slate-50 to-white lg:pl-16">
        <div className="max-w-[1400px] mx-auto px-6">
          <div className="flex items-center gap-3 mb-2">
            <Wifi className="w-5 h-5 text-[#37655B]" />
            <h2 className="text-3xl font-bold text-[#1E293B]">连接 GPU 服务器</h2>
          </div>
          <p className="text-slate-500 mb-10 max-w-2xl">
            哈工大人工智能研究院提供配备 NVIDIA A100 GPU 的服务器资源。通过 VPN 连接内网后，
            即可通过 SSH 远程登录服务器进行训练。
          </p>

          <div className="mb-6">
            <BackendStatusBannerV2 />
          </div>

          <div className="grid md:grid-cols-2 gap-6">
            {/* VPN Guide */}
            <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm">
              <h3 className="text-lg font-semibold text-[#1E293B] mb-6 flex items-center gap-2">
                <Wifi className="w-5 h-5 text-[#37655B]" />
                VPN 连接
              </h3>
              <div className="space-y-5">
                {[
                  { step: 1, title: "下载 VPN 客户端", desc: "根据你的操作系统下载对应的 VPN 客户端（OpenVPN / WireGuard）" },
                  { step: 2, title: "导入配置文件", desc: "从管理员处获取 .ovpn 或 .conf 配置文件，导入到客户端" },
                  { step: 3, title: "连接 VPN", desc: "启动 VPN 连接，确认状态显示为「已连接」" },
                  { step: 4, title: "验证连接", desc: "连接成功后，你应该能 ping 通内部服务器地址" },
                ].map((item) => (
                  <div key={item.step} className="flex items-start gap-4">
                    <span className="w-8 h-8 rounded-full bg-[#37655B]/10 text-[#37655B] text-sm font-bold flex items-center justify-center flex-shrink-0">
                      {item.step}
                    </span>
                    <div>
                      <h4 className="text-sm font-semibold text-[#1E293B] mb-0.5">{item.title}</h4>
                      <p className="text-sm text-slate-500">{item.desc}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
            <SshConfigFormV2 />
          </div>

          {/* Security Note */}
          <div className="mt-6 p-4 bg-amber-50 border border-amber-200 rounded-xl flex items-start gap-3">
            <Shield className="w-5 h-5 text-amber-600 flex-shrink-0 mt-0.5" />
            <div>
              <p className="text-sm text-amber-800 font-medium">安全提示</p>
              <p className="text-sm text-amber-700 mt-1">
                SSH 密码仅在本地存储，不会上传到服务器。建议使用 SSH 密钥认证以获得更高的安全性。
                服务器资源仅供课程学习使用，请勿进行挖矿或其他非课程相关的高负载操作。
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* ===== CTA Section ===== */}
      <section className="relative py-20 bg-white lg:pl-16 overflow-hidden">
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
          <div className="w-[400px] h-[400px] bg-[#37655B]/5 rounded-full blur-[120px]" />
        </div>
        <div className="relative max-w-[1400px] mx-auto px-6 text-center">
          <h2 className="text-3xl font-bold text-[#1E293B] mb-3">准备好开始了吗？</h2>
          <p className="text-slate-500 mb-8 max-w-xl mx-auto">
            配置好 SSH 连接后，点击 SSH 终端即可打开 Web SSH，开始你的大模型训练之旅。
          </p>
          <button onClick={() => document.getElementById("course-outline")?.scrollIntoView({ behavior: "smooth" })}
            className="px-8 py-3 bg-[#37655B] hover:bg-[#2d5249] text-white rounded-lg font-medium transition-colors shadow-lg shadow-[#37655B]/20">
            开始学习
          </button>
        </div>
      </section>

      <Footer />
      <TerminalPanel />
      <GpuMonitorFloat />
    </div>
  );
}
