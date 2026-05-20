# MiniMind AI 训练课程平台 V2.1 交付说明

## 本次优化目标

V2.1 将平台从“课程展示页”推进为“AI 训练课程平台”：

- 注册、登录、SSH/GPU 配置后，立即进入 Pretrain 新手引导。
- Pretrain 作为耗时最长的训练任务先启动，学员在训练运行期间继续学习数据、SFT/LoRA、模型评估和部署。
- 企业职员模板默认选择“文书工作者”，指导学员收集规范资料、整理 instruction/output 数据，并用于轻量 SFT/LoRA。
- 新增模型评估方法，用固定测试集、岗位测试集和人工 rubric 对学员训练出的 MiniMind 打分。

## 新增文件

- `frontend/src/data/course.v21.ts`：V2.1 结构化课程数据、企业文书数据集样例、评估样例和部署清单。
- `frontend/src/pages/HomeV21.tsx`：V2.1 独立首页，避免复用旧 V2 中的乱码 Header/Footer。
- `docs/minimind-course-v21-delivery.md`：本说明文件。

## 修改文件

- `frontend/src/AppV2.tsx`：将 V2 根路由 `/` 指向 `HomeV21`。
- `frontend/index-v2.html`：页面标题更新为 `MiniMind AI 训练课程平台 V2.1`。

## 运行方式

```powershell
cd "C:\Users\liuzy\Desktop\project\frontend"
npm.cmd run dev:v2
```

访问：

```text
http://localhost:3001/
```

如需后端能力：

```powershell
cd "C:\Users\liuzy\Desktop\project\backend"
.\server.exe
```

## 验收重点

- 页面中文不乱码。
- 首页显示 `MiniMind AI 训练课程平台 V2.1`。
- 课程顺序包含：注册配置、Pretrain、新岗位数据集、SFT/LoRA、模型评估、部署。
- 企业数据集区展示“文书工作者”样例。
- 模型评估区展示 100 分制 rubric、测试题、模型回答和反馈。
- 不影响原始 `npm run dev` 的 3000 版本。
