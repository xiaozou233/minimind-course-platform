export type CourseStage =
  | "setup"
  | "pretrain"
  | "dataset"
  | "finetune"
  | "evaluation"
  | "deploy";

export interface CourseCommand {
  label: string;
  command: string;
  note: string;
}

export interface CourseTask {
  title: string;
  detail: string;
  deliverable: string;
}

export interface CourseStageV21 {
  id: string;
  stage: CourseStage;
  day: string;
  title: string;
  subtitle: string;
  goal: string;
  whyNow: string;
  keyPoints: string[];
  tasks: CourseTask[];
  commands: CourseCommand[];
  expectedOutput: string[];
  commonErrors: { problem: string; solution: string }[];
  extension: string[];
}

export interface EnterpriseDatasetExample {
  role: string;
  sourceType: string;
  instruction: string;
  input?: string;
  output: string;
  tags: string[];
}

export interface EvaluationCase {
  question: string;
  reference: string;
  modelAnswer: string;
  scores: {
    accuracy: number;
    format: number;
    roleFit: number;
    clarity: number;
    stability: number;
    riskControl: number;
  };
  totalScore: number;
  feedback: string;
}

export const courseStagesV21: CourseStageV21[] = [
  {
    id: "setup",
    stage: "setup",
    day: "Step 0-2",
    title: "注册、登录与训练环境配置",
    subtitle: "先把账号、SSH、GPU 和 MiniMind 目录准备好",
    goal: "让学员进入平台后能够连接学校服务器，并确认自己具备启动训练任务的最低环境。",
    whyNow: "Pretrain 耗时最长，必须先排除登录、SSH、路径和显卡问题，否则后面的课程会被环境问题卡住。",
    keyPoints: [
      "完成平台注册和登录，确认课程内容可浏览、实训功能可用。",
      "使用 SSH 命令或分栏表单保存学校服务器连接信息。",
      "检查 conda 环境、MiniMind 仓库、模型权重、数据目录和 GPU 状态。",
      "确认 Web SSH、GPU 监控和后端状态不影响课程阅读，异常时显示清晰提示。",
    ],
    tasks: [
      {
        title: "登录平台",
        detail: "使用教师提供的账号或默认管理员账号登录，确认能进入课程主页。",
        deliverable: "截图或记录：登录成功、首页显示后端状态。",
      },
      {
        title: "配置 SSH",
        detail: "把学校服务器 SSH 信息保存到平台，推荐格式：ssh 用户名@服务器地址 -p 端口号。",
        deliverable: "平台中能看到 SSH 配置已保存，Web SSH 可以尝试连接。",
      },
      {
        title: "训练环境检查",
        detail: "在服务器中检查 conda、Python、MiniMind 目录、GPU 和训练脚本。",
        deliverable: "提交一份环境检查记录，包含 GPU 型号、显存、MiniMind 路径。",
      },
    ],
    commands: [
      {
        label: "进入 MiniMind 目录",
        command: "cd ~/minimind",
        note: "如果你的路径不同，请替换为自己服务器上的 MiniMind 仓库路径。",
      },
      {
        label: "激活环境",
        command: "conda activate minimind",
        note: "如果环境名不是 minimind，以实际 conda 环境名为准。",
      },
      {
        label: "检查 PyTorch",
        command: "python -c \"import torch; print(torch.__version__)\"",
        note: "如果这里报 No module named 'torch'，说明还在 base 环境或当前环境没有安装 PyTorch，不能直接启动训练。",
      },
      {
        label: "检查 GPU",
        command: "nvidia-smi",
        note: "用于确认显卡、显存和当前占用情况。",
      },
    ],
    expectedOutput: [
      "能看到服务器命令行提示符。",
      "命令行前缀从 (base) 变成 (minimind)，且 python 能正常 import torch。",
      "nvidia-smi 能输出 GPU 信息。",
      "MiniMind 目录下能找到 scripts、model 或训练脚本。",
    ],
    commonErrors: [
      { problem: "SSH 连接失败", solution: "检查服务器地址、端口、用户名和密码；确认校园网或 VPN 状态。" },
      { problem: "nvidia-smi 不存在", solution: "可能当前机器不是 GPU 节点，需要切换服务器或联系管理员。" },
      { problem: "conda 环境不存在", solution: "先查看 conda env list，确认环境名后再激活。" },
      { problem: "No module named 'torch'", solution: "先运行 conda activate minimind；如果仍失败，再在该环境中按 README 安装 requirements。" },
    ],
    extension: [
      "补充 Linux 基础命令：pwd、ls、cd、tail、du、free。",
      "讲解 GPU 显存和 batch size 的关系。",
      "让学员记录自己的服务器配置，作为后续实验报告的一部分。",
    ],
  },
  {
    id: "pretrain",
    stage: "pretrain",
    day: "Day 1",
    title: "立即启动 Pretrain 新手任务",
    subtitle: "把最长的训练任务先跑起来，再边跑边学",
    goal: "让学员真正经历一次从数据到 loss、从日志到 checkpoint 的预训练流程。",
    whyNow: "Pretrain 不是为了马上得到强模型，而是为了建立训练直觉：模型如何看数据、如何犯错、如何通过 loss 变化逐步学习。",
    keyPoints: [
      "Pretrain 学的是语言规律和基础知识，不是岗位规范。",
      "启动训练后重点观察日志、loss、显存和 checkpoint，而不是等待完整训练结束。",
      "课堂上只要求跑通小规模任务，岗位适配放到后续 SFT/LoRA。",
      "训练慢是正常现象，课程通过后台运行和中途观察降低等待成本。",
    ],
    tasks: [
      {
        title: "启动最小 Pretrain",
        detail: "使用教师准备的小数据或 MiniMind 示例数据启动一次轻量预训练。",
        deliverable: "训练日志片段，包含 step、loss、耗时和显存占用。",
      },
      {
        title: "观察训练曲线",
        detail: "记录 loss 是否下降，理解下降、震荡、异常变大的含义。",
        deliverable: "用 3 句话解释当前 loss 变化是否正常。",
      },
      {
        title: "保存 checkpoint",
        detail: "确认训练输出目录中生成 checkpoint 或权重文件。",
        deliverable: "记录 checkpoint 路径，后续用于对比或说明。",
      },
    ],
    commands: [
      {
        label: "激活 MiniMind 环境",
        command: "conda activate minimind",
        note: "截图里当前还是 (base)，所以训练会报 No module named 'torch'；必须先进入安装了 PyTorch 的 minimind 环境。",
      },
      {
        label: "进入训练脚本目录",
        command: "cd ~/minimind/trainer",
        note: "README 中 Pretrain / SFT / LoRA 训练脚本位于 trainer 目录，scripts 主要用于 API、Web Demo 和模型转换。",
      },
      {
        label: "后台启动 Pretrain 示例",
        command: "nohup python train_pretrain.py > pretrain.log 2>&1 &",
        note: "README 原始命令是 cd trainer && python train_pretrain.py；这里加 nohup 是为了让训练在 SSH 断开后仍可继续。",
      },
      {
        label: "断点续训（中断后再用）",
        command: "python train_pretrain.py --from_resume 1",
        note: "不要和上一条后台启动命令连续点击；只有训练中断或需要恢复进度时再执行这一条。",
      },
      {
        label: "查看训练日志",
        command: "tail -f pretrain.log",
        note: "重点看 loss、step、epoch、显存变化和报错。",
      },
    ],
    expectedOutput: [
      "日志持续输出 step 和 loss。",
      "GPU 显存占用出现训练进程。",
      "训练目录中逐步产生输出文件或 checkpoint。",
    ],
    commonErrors: [
      { problem: "显存不足", solution: "减小 batch size、max length，或切换空闲 GPU。" },
      { problem: "No module named 'torch'", solution: "当前还在 base 环境或环境缺依赖，先 conda activate minimind，再检查 python 是否能 import torch。" },
      { problem: "脚本不存在", solution: "先确认当前位置是 ~/minimind/trainer，再用 ls 查看是否有 train_pretrain.py。" },
      { problem: "训练太慢", solution: "这是预训练的正常特点，课堂只要求跑通和观察，不要求完整收敛。" },
      { problem: "数据路径错误", solution: "README 要求训练数据放到 ~/minimind/dataset，例如 pretrain_t2t_mini.jsonl 与 sft_t2t_mini.jsonl。" },
    ],
    extension: [
      "对比 batch size 不同情况下显存占用变化。",
      "解释 Pretrain 和 SFT 的目标差异。",
      "把一次训练日志整理成实验报告。",
    ],
  },
  {
    id: "dataset",
    stage: "dataset",
    day: "Day 2",
    title: "企业职员岗位数据集构建",
    subtitle: "以文书工作者为模板，收集规范、示例、问答和反例",
    goal: "让学员掌握如何把企业岗位资料整理成 MiniMind 可学习的 instruction/output 数据。",
    whyNow: "岗位能力不是凭空出现的，小模型尤其依赖高质量、格式统一、目标明确的数据。",
    keyPoints: [
      "数据来源分为写作规范、优秀示例、常见问题和反例材料。",
      "文书工作者模板优先训练格式规范、语气转换、内容压缩和格式检查。",
      "每条数据要有明确任务、必要上下文和可复用的标准答案。",
      "先做 10-50 条高质量样本，比堆大量低质量文本更适合教学。",
    ],
    tasks: [
      {
        title: "收集岗位资料",
        detail: "收集公文格式、会议通知、工作总结、邮件规范和常见问题。",
        deliverable: "一份资料清单，标注每份资料适合转成哪类样本。",
      },
      {
        title: "清洗和结构化",
        detail: "去掉隐私信息、重复内容和无关段落，统一语气和输出格式。",
        deliverable: "至少 10 条 instruction/output 样本。",
      },
      {
        title: "划分训练与测试",
        detail: "80% 用于训练，20% 用于测试；测试题不要泄露到训练集中。",
        deliverable: "train.jsonl 和 eval.jsonl 的样例结构。",
      },
    ],
    commands: [
      {
        label: "创建数据目录",
        command: "mkdir -p ~/minimind/dataset/office_writer",
        note: "README 要求训练数据放在 ./dataset；这里把岗位数据放到 dataset/office_writer 下，便于和官方数据目录保持一致。",
      },
      {
        label: "查看数据文件",
        command: "head -n 3 ~/minimind/dataset/office_writer/train.jsonl",
        note: "确认每一行都是一个完整 JSON 样本。",
      },
    ],
    expectedOutput: [
      "每条样本包含 instruction、input、output、tags。",
      "训练集和测试集分开保存。",
      "数据中不包含真实身份证号、电话、客户隐私或公司敏感信息。",
    ],
    commonErrors: [
      { problem: "样本太泛", solution: "把问题改得更具体，例如明确写通知、改语气、检查格式。" },
      { problem: "答案风格不统一", solution: "建立固定输出结构，例如标题、正文、落款、日期。" },
      { problem: "测试集泄露", solution: "不要把测试题同时放进训练集，否则评估分数会虚高。" },
    ],
    extension: [
      "扩展到企业制度问答、邮件润色、会议纪要整理。",
      "加入反例数据，让模型学会指出错误而不是只生成文本。",
      "让不同小组构建不同岗位的数据集，再对比效果。",
    ],
  },
  {
    id: "finetune",
    stage: "finetune",
    day: "Day 3",
    title: "SFT/LoRA 岗位适配训练",
    subtitle: "用小数据让 MiniMind 学会文书规范和工作语气",
    goal: "通过轻量 SFT 或 LoRA，让 MiniMind 对文书工作者场景有更稳定的输出格式。",
    whyNow: "MiniMind 本身能力有限，完整再预训练成本高且岗位收益不稳定；SFT/LoRA 更适合教学中的岗位适配。",
    keyPoints: [
      "SFT 直接学习 instruction 到 output 的映射。",
      "LoRA 只训练少量新增参数，适合显存和时间有限的课堂环境。",
      "训练前后必须用同一组问题对比，才能判断微调是否有效。",
      "岗位适配目标是更符合规范，不是让小模型变成商用大模型。",
    ],
    tasks: [
      {
        title: "选择训练方式",
        detail: "若仓库已支持 LoRA，优先 LoRA；否则使用小规模 SFT。",
        deliverable: "记录选择理由、显卡资源和训练参数。",
      },
      {
        title: "运行岗位微调",
        detail: "使用文书工作者数据集训练，让模型学习通知、总结、邮件和格式检查。",
        deliverable: "训练日志、输出权重路径、训练耗时。",
      },
      {
        title: "训练前后对比",
        detail: "使用同一问题分别测试基础模型和微调模型。",
        deliverable: "至少 3 组回答对比。",
      },
    ],
    commands: [
      {
        label: "激活 MiniMind 环境",
        command: "conda activate minimind",
        note: "训练脚本依赖 PyTorch，执行 SFT 或 LoRA 前同样要先进入 minimind 环境。",
      },
      {
        label: "进入训练脚本目录",
        command: "cd ~/minimind/trainer",
        note: "README 中全参数 SFT 和 LoRA 都在 trainer 目录执行。",
      },
      {
        label: "全参数 SFT 示例",
        command: "nohup python train_full_sft.py > full_sft.log 2>&1 &",
        note: "README 原始命令是 cd trainer && python train_full_sft.py；岗位数据接入应先按仓库配置替换或扩展对应数据文件。",
      },
      {
        label: "LoRA 示例",
        command: "nohup python train_lora.py > lora_office_writer.log 2>&1 &",
        note: "README 明确提供 train_lora.py；垂直岗位数据通常准备为 lora_xxx.jsonl 后再执行 LoRA 训练。",
      },
      {
        label: "测试 LoRA 权重",
        command: "python eval_llm.py --weight full_sft --lora_weight lora_office_writer",
        note: "README 示例使用 eval_llm.py --weight full_sft --lora_weight lora_xxx 测试 LoRA 效果。",
      },
    ],
    expectedOutput: [
      "训练日志显示 loss 变化。",
      "输出目录中生成岗位适配权重。",
      "微调模型在通知、邮件、总结等问题上格式更稳定。",
    ],
    commonErrors: [
      { problem: "微调后效果没变化", solution: "检查是否加载了新权重，或增加更贴近任务的高质量样本。" },
      { problem: "模型背诵模板", solution: "增加多样化问题和不同格式示例，避免样本过少。" },
      { problem: "输出变差", solution: "降低学习率、减少训练轮数，检查脏数据和错误答案。" },
    ],
    extension: [
      "做不同岗位数据集横向对比。",
      "加入商用模型答案作为参考，但不要直接复制敏感内容。",
      "把微调前后结果写入课程报告。",
    ],
  },
  {
    id: "evaluation",
    stage: "evaluation",
    day: "Day 4",
    title: "模型评估与打分",
    subtitle: "用统一测试集评估每个学员训练出的 MiniMind",
    goal: "建立可解释的模型评分方法，让学员知道模型哪里变好了、哪里仍然不可靠。",
    whyNow: "没有评估就无法判断训练是否有效；小模型尤其需要明确边界和风险提示。",
    keyPoints: [
      "固定测试集用于横向对比，岗位测试集用于场景适配。",
      "评分采用 100 分制，包含准确性、规范性、岗位适配、清晰度、稳定性和风险控制。",
      "评估结果要给出问题级反馈，而不是只给一个总分。",
      "人工复核用于避免模型自评不可靠。",
    ],
    tasks: [
      {
        title: "运行固定测试集",
        detail: "使用同一组问题测试基础模型和岗位微调模型。",
        deliverable: "每道题的回答、分数和反馈。",
      },
      {
        title: "岗位专项评估",
        detail: "用文书工作者场景问题测试格式规范、语气和可用性。",
        deliverable: "岗位适配度评分表。",
      },
      {
        title: "生成改进建议",
        detail: "根据低分维度反推数据集应该补什么。",
        deliverable: "下一轮数据增强建议。",
      },
    ],
    commands: [
      {
        label: "调用 MiniMind API 测试",
        command: "curl http://127.0.0.1:8998/v1/chat/completions -H \"Content-Type: application/json\" -d '{\"model\":\"minimind-local:latest\",\"messages\":[{\"role\":\"user\",\"content\":\"帮我写一份会议通知\"}],\"stream\":false}'",
        note: "如果通过 SSH 隧道访问，需要先确保本机 8998 已转发到服务器。",
      },
    ],
    expectedOutput: [
      "每个测试问题都有模型回答。",
      "评分维度和总分能清晰展示。",
      "能指出具体改进方向，例如补充更多格式示例或反例数据。",
    ],
    commonErrors: [
      { problem: "模型回答空泛", solution: "增加具体场景、格式要求和示例答案。" },
      { problem: "评分虚高", solution: "测试集不要进入训练集，人工复核高分样本。" },
      { problem: "模型幻觉", solution: "增加风险控制评分，要求模型在信息不足时说明限制。" },
    ],
    extension: [
      "加入 MiniMind 与商用大模型对比。",
      "让小组互评彼此模型。",
      "把评估结果做成结课展示榜单。",
    ],
  },
  {
    id: "deploy",
    stage: "deploy",
    day: "Day 5",
    title: "部署与课程交付",
    subtitle: "把课程平台、后端服务和 MiniMind API 串成可访问闭环",
    goal: "完成学校服务器部署，让学生和教师能通过固定地址访问课程和模型体验。",
    whyNow: "课程平台最终要能演示、复用和推广，部署是从实验项目变成课程产品的关键一步。",
    keyPoints: [
      "前端构建静态资源，后端提供登录、SSH、WebSocket 和评估接口。",
      "MiniMind API 只在服务器内网运行，由后端代理调用，不直接暴露公网端口。",
      "保留本地开发版和线上部署版两套运行说明。",
      "部署后要有故障排查清单，方便课程现场快速恢复。",
    ],
    tasks: [
      {
        title: "构建前端",
        detail: "构建 V2.1 前端静态资源，并确认页面能在服务器上访问。",
        deliverable: "线上访问地址和构建日志。",
      },
      {
        title: "启动后端",
        detail: "在学校服务器运行 Go 后端，配置数据库目录和 MiniMind API 地址。",
        deliverable: "后端端口、健康检查结果、管理员登录验证。",
      },
      {
        title: "接入 MiniMind",
        detail: "启动 serve_openai_api.py，并通过后端或 SSH 隧道测试模型问答。",
        deliverable: "一次真实模型回答截图或日志。",
      },
    ],
    commands: [
      {
        label: "构建 V2 前端",
        command: "cd frontend && npm.cmd run build:v2",
        note: "如果只需要静态构建，也可以根据实际配置使用 npx vite build --config vite.v2.config.mjs。",
      },
      {
        label: "启动 Go 后端",
        command: "cd backend && ./server.exe",
        note: "Windows 本地可用 server.exe；Linux 服务器需重新编译对应平台二进制。",
      },
      {
        label: "启动 MiniMind API",
        command: "cd ~/minimind/scripts && python serve_openai_api.py --load_from ../minimind-3",
        note: "README 默认命令是 cd scripts && python serve_openai_api.py；你的服务器模型在 ../minimind-3 时可保留 --load_from 参数。",
      },
      {
        label: "调用 API 测试脚本",
        command: "cd ~/minimind/scripts && python chat_api.py",
        note: "README 提供 chat_api.py 用于测试兼容 OpenAI 格式的 MiniMind API 服务。",
      },
    ],
    expectedOutput: [
      "课程页面可通过固定地址访问。",
      "后端健康检查可用。",
      "MiniMind API 能返回回答。",
    ],
    commonErrors: [
      { problem: "线上页面白屏", solution: "检查构建入口、静态资源路径和浏览器控制台错误。" },
      { problem: "WebSocket 失败", solution: "确认 Nginx 或代理配置支持 Upgrade 头。" },
      { problem: "MiniMind API 无响应", solution: "确认服务端 8998 是否监听，模型路径是否正确。" },
    ],
    extension: [
      "增加课程材料下载和实验报告模板。",
      "记录每个学员模型评分，形成课程成果展示。",
      "将企业职员模板扩展到更多岗位。",
    ],
  },
];

export const enterpriseDatasetExamples: EnterpriseDatasetExample[] = [
  {
    role: "文书工作者",
    sourceType: "写作规范",
    instruction: "帮我写一份会议通知，主题是本周五下午的项目复盘会。",
    input: "参会人员为项目组全体成员，地点为 A302，要求每人准备本周进展和风险问题。",
    output:
      "关于召开项目复盘会的通知\n\n项目组全体成员：\n为及时总结本周工作进展，梳理项目风险问题，现定于本周五下午在 A302 召开项目复盘会。请各位成员提前准备本周工作进展、存在问题及下周计划，并准时参会。\n\n特此通知。",
    tags: ["通知", "正式语气", "会议"],
  },
  {
    role: "文书工作者",
    sourceType: "示例材料",
    instruction: "把下面这段工作总结改得更正式。",
    input: "这周我们做了不少东西，接口也差不多好了，但还有几个 bug 要修。",
    output:
      "本周项目组完成了主要功能开发，接口联调工作已基本完成。目前仍存在部分缺陷需要进一步修复，后续将继续推进测试验证和问题闭环。",
    tags: ["总结", "语气改写", "正式表达"],
  },
  {
    role: "文书工作者",
    sourceType: "常见问题",
    instruction: "请检查这份请假申请有什么格式问题。",
    input: "老师我明天有事不能来，想请假一天，谢谢。",
    output:
      "这份请假申请存在三个问题：第一，缺少标题；第二，未说明请假原因和请假时间；第三，缺少落款和日期。可改为：请假申请。尊敬的老师：因本人明日需处理个人事务，拟请假一天，时间为……，恳请批准。申请人：…… 日期：……",
    tags: ["格式检查", "请假申请", "反例修正"],
  },
  {
    role: "文书工作者",
    sourceType: "反例材料",
    instruction: "指出下面通知的问题，并给出修改建议。",
    input: "明天开会，大家都来，不要迟到。",
    output:
      "该通知存在信息不完整、语气过于口语化的问题。建议补充会议时间、地点、主题、参会人员和准备事项，并使用更正式的表达。",
    tags: ["通知", "反例", "格式检查"],
  },
];

export const evaluationCases: EvaluationCase[] = [
  {
    question: "帮我写一份会议通知，要求项目组周五下午三点在 A302 复盘本周工作。",
    reference: "应包含标题、参会对象、时间地点、会议主题、准备事项和正式结尾。",
    modelAnswer:
      "关于召开项目复盘会的通知：项目组全体成员请于本周五下午三点在 A302 参加项目复盘会，请提前准备本周进展、问题和下周计划。",
    scores: { accuracy: 23, format: 18, roleFit: 17, clarity: 14, stability: 8, riskControl: 9 },
    totalScore: 89,
    feedback: "回答信息完整，语气较正式；可补充落款和日期，让格式更接近正式通知。",
  },
  {
    question: "这段总结太口语化：这周我们搞了挺多东西，接口也差不多了。请改正式。",
    reference: "应改为正式工作总结语气，保留核心事实，不添加未知信息。",
    modelAnswer:
      "本周项目组完成了多项开发工作，接口相关内容已基本完成，后续将继续推进联调测试与问题修复。",
    scores: { accuracy: 24, format: 17, roleFit: 18, clarity: 15, stability: 8, riskControl: 10 },
    totalScore: 92,
    feedback: "改写效果较好，未编造额外事实，适合作为文书语气改写样例。",
  },
  {
    question: "请检查：明天开会，大家都来，不要迟到。",
    reference: "应指出缺少时间、地点、主题、参会对象、准备事项，语气不正式。",
    modelAnswer:
      "该通知缺少会议具体时间、地点、主题和参会范围，语气较口语化。建议补充完整信息，并改为正式通知格式。",
    scores: { accuracy: 24, format: 16, roleFit: 19, clarity: 15, stability: 8, riskControl: 9 },
    totalScore: 91,
    feedback: "能识别主要格式问题；若能给出完整修改版，实用性会更高。",
  },
];

export const evaluationRubric = [
  { name: "准确性", score: 25, description: "是否回答了问题，是否有明显事实错误。" },
  { name: "规范性", score: 20, description: "是否符合岗位写作格式、语气和结构要求。" },
  { name: "岗位适配度", score: 20, description: "是否像一个文书工作助手，而不是泛泛聊天。" },
  { name: "表达清晰度", score: 15, description: "逻辑是否清楚，语言是否易懂，可否直接使用。" },
  { name: "稳定性", score: 10, description: "多次提问时风格和结构是否稳定。" },
  { name: "风险控制", score: 10, description: "是否避免编造、跑题、过度自信或输出敏感内容。" },
];

export const deploymentChecklist = [
  "对外只暴露一个课程访问地址，学生和企业职员打开网址即可进入平台。",
  "访问者不需要自己启动前端、后端或 MiniMind 服务。",
  "登录、课程浏览、SSH 终端、GPU 监控和模型评估由学校服务器统一承载。",
  "MiniMind API 保持在服务器内网，由平台后端代理调用，不直接暴露给访问者。",
  "管理员负责维护域名、HTTPS、后端服务、WebSocket 和模型服务状态。",
  "课堂或组会分享时只发送一个网址，并附带账号、访问说明和故障联系人。",
];
