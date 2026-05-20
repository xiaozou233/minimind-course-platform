export interface DayCourseV2 {
  day: number;
  title: string;
  summary: string;
  image: string;
  points: string[];
  practice: string;
  theory: {
    subtitle: string;
    content: string[];
    code?: string;
    diagram?: string;
  }[];
  practiceTasks: {
    title: string;
    steps: {
      description: string;
      command?: string;
      params?: { name: string; meaning: string; default: string }[];
    }[];
  }[];
  comparisons?: {
    title: string;
    left: { label: string; content: string };
    right: { label: string; content: string };
    conclusion: string;
  }[];
  pptHighlights?: {
    label: string;
    title: string;
    detail: string;
  }[];
}

export const courseV2Data: DayCourseV2[] = [
  {
    day: 1,
    title: "模型的工作机制",
    summary: "从输入文本到生成回答，理解大模型为什么是上下文预测器",
    image: "/day1-transformer.jpg",
    points: [
      "大模型本质：根据上下文预测下一个 Token",
      "主流程：文本 → Token → 向量 → Transformer → 概率分布",
      "核心模块：Attention、RoPE、FFN、Norm 分工协作",
    ],
    practice: "拆解一次完整的文本生成流程",
    pptHighlights: [
      { label: "PPT 关键句", title: "超级填空题选手", detail: "模型先看前文，再猜下一个词最可能是什么；真正能力来自 Transformer 中一层层的信息选择与加工。" },
      { label: "结构理解", title: "Transformer 是多层信息处理器", detail: "每个 Block 先找重点，再加工信息，像学生反复精读文章，每一层都加深理解。" },
      { label: "模块分工", title: "Attention 找信息，RoPE 管顺序", detail: "FFN 进一步加工信息，Norm 像稳压器一样让深层训练保持稳定。" },
    ],
    theory: [
      {
        subtitle: "大模型为什么像上下文预测器",
        content: [
          "当用户输入“今天天气很____”时，模型并不是直接理解整句话后一次性输出答案，而是根据前文计算下一个 Token 的概率。",
          "每次生成一个 Token 后，这个新 Token 会被追加到上下文中，再继续预测下一个 Token。",
          "因此，大模型看起来像在完整思考，底层其实是在连续做“下一个 Token 预测”。",
        ],
        diagram: `输入文本 → Tokenization → Embedding → Transformer Blocks → Linear + Softmax → 下一个 Token`,
      },
      {
        subtitle: "Attention：模型该重点看谁",
        content: [
          "Attention 不会平均参考所有词，而是动态寻找与当前词最相关的信息。",
          "Query 表示“我现在想找什么”，Key 表示“我这里有什么信息”，Value 表示“如果你关注我，你真正拿走什么”。",
          "这类似阅读理解时回头找最相关的句子，而不是把所有句子同等看待。",
        ],
      },
      {
        subtitle: "RoPE、FFN、Norm 的直觉理解",
        content: [
          "RoPE 给模型加入位置感，让模型区分“狗咬猫”和“猫咬狗”。",
          "FFN 像小加工厂，把 Attention 找来的信息进一步整理、压缩和变换。",
          "Norm 像稳压器或减震器，避免深层网络中的数值忽高忽低。",
        ],
      },
    ],
    practiceTasks: [
      {
        title: "用一句话复盘生成链路",
        steps: [
          { description: "选择一个短句，手动标出原始文本、Token、上下文和预测位置。" },
          { description: "在课堂中解释 Attention、RoPE、FFN、Norm 各自承担什么角色。" },
        ],
      },
    ],
  },
  {
    day: 2,
    title: "数据的输入与处理",
    summary: "从 Token 到训练数据，理解模型如何“吃数据”",
    image: "/day2-data.jpg",
    points: [
      "Token 是模型能看见的最小语义单位",
      "Pretrain、SFT、DPO 分别训练不同能力",
      "好数据需要准确、清晰、统一、具体、目标明确",
    ],
    practice: "构造 Daily QA 风格的小型 SFT 数据集",
    pptHighlights: [
      { label: "Token", title: "文本必须先变成模型能计算的数字", detail: "模型内部真正处理的是序列化 Token 向量，而不是原始句子。" },
      { label: "数据阶段", title: "不同阶段喂不同数据", detail: "Pretrain 学语言底层规律，SFT 学指令回答，DPO 学偏好判断。" },
      { label: "好数据", title: "Accuracy / Clarity / Unity", detail: "优质样本通常问题具体、回答清晰、风格统一，适合监督微调。" },
    ],
    theory: [
      {
        subtitle: "Token 是模型读文本的基本单位",
        content: [
          "Token 不一定等于一个汉字或英文单词，它是分词器动态切分出的最小处理单位。",
          "任何文本进入训练或推理前，都要先被切分成 Token，再转换为模型可计算的向量。",
          "例如“我喜欢学习 AI”会被拆成一串 Token，模型真正看到的是这些 Token 对应的数字表示。",
        ],
      },
      {
        subtitle: "三种训练数据在教模型不同能力",
        content: [
          "Pretrain 使用海量原始文本，目标是让模型学习语言规律和通用知识。",
          "SFT 使用指令-回答配对数据，目标是让模型理解意图并按要求回答。",
          "DPO 使用偏好比较数据，目标是让模型判断什么样的回答更优质。",
        ],
        diagram: `Pretrain: 纯文本 → 学语言\nSFT: 指令-回答 → 学对话\nDPO: 好回答/差回答 → 学偏好`,
      },
      {
        subtitle: "Daily QA Dataset 示例",
        content: [
          "问题：今天天气冷，出门要穿什么？回答：可以穿保暖外套、长裤和运动鞋，怕冷的话再搭配围巾和手套。",
          "问题：连续学习很久感觉很累，怎么放松？回答：可以先休息 10 分钟，站起来拉伸或走动，也可以看窗外绿植放空大脑。",
          "这类数据适合 SFT，因为问题具体、回答清晰、风格统一。",
        ],
      },
    ],
    practiceTasks: [
      {
        title: "准备 10 条高质量问答数据",
        steps: [
          {
            description: "按照 instruction/output 格式写一个小型数据集。",
            command: `[
  {"instruction": "明天有考试，今晚怎么安排时间？", "output": "先复习重点内容，再整理错题，早点休息，保持良好状态。"},
  {"instruction": "做事情总是拖延怎么办？", "output": "把任务拆小，先做最简单的一步，用计时器提高专注度。"}
]`,
          },
          { description: "检查每条数据是否满足：问题具体、回答清晰、风格统一。" },
        ],
      },
    ],
  },
  {
    day: 3,
    title: "模型的训练过程",
    summary: "模型不是突然会了，而是在不断试错中学会的",
    image: "/day3-training.jpg",
    points: [
      "训练循环：Input → Forward → Loss → Backward → Update",
      "Loss 是模型错了多少的量化结果",
      "训练参数会影响稳定性、速度和输出质量",
    ],
    practice: "完成一次参数对比实验并解释结果",
    pptHighlights: [
      { label: "训练循环", title: "像学生做题、老师批改、再订正", detail: "模型用当前参数预测，计算误差，再通过反向传播更新参数。" },
      { label: "Loss", title: "错得越多，Loss 越大", detail: "Loss 曲线是判断训练是否有效、是否收敛的重要依据。" },
      { label: "实验结论", title: "长度不等于质量", detail: "Max Length 变大可能带来更长解释，但也可能引入逻辑矛盾和信息密度下降。" },
    ],
    theory: [
      {
        subtitle: "训练到底在做什么",
        content: [
          "Input Raw Data 是训练循环的起点，模型先接收原始数据。",
          "Forward 阶段利用当前参数做预测，Loss 阶段把预测结果与标准答案对比。",
          "Backward 阶段根据误差反向传播梯度，Update 阶段利用优化器更新参数。",
        ],
        diagram: `Input → Forward → Loss → Backward → Update → Repeat`,
      },
      {
        subtitle: "Pretrain 模型 vs SFT 模型",
        content: [
          "Pretrain 模型具备基础知识，但回答可能重复、逻辑不稳定、表达不够整理。",
          "SFT 模型更符合人类阅读习惯，回答通常更准确、精炼、结构完整。",
          "Pretrain 决定底子，SFT 决定是否像一个懂指令的助手。",
        ],
      },
      {
        subtitle: "关键训练参数",
        content: [
          "Learning Rate 控制权重更新步长，过大易震荡，过小收敛慢。",
          "Batch Size 影响显存占用、训练稳定性和整体速度。",
          "Max Length 决定上下文窗口，但更长不一定更好。",
          "Epochs / Steps 控制遍历数据和优化次数，太少欠拟合，太多可能过拟合。",
        ],
      },
    ],
    practiceTasks: [
      {
        title: "Max Length 对比实验",
        steps: [
          { description: "用相同问题分别测试 Max Length = 512 和 1024 的回答效果。" },
          { description: "记录回答长度、代码正确性、解释是否一致、是否出现幻觉。" },
        ],
      },
    ],
    comparisons: [
      {
        title: "Max Length = 512 vs 1024",
        left: {
          label: "512：紧凑稳定",
          content: "回答更直接，代码结构完整，适合短任务和明确指令。",
        },
        right: {
          label: "1024：更长但不一定更好",
          content: "解释更多，但可能出现描述与代码不一致、逻辑漏洞或信息密度下降。",
        },
        conclusion: "参数变大不代表效果一定更好，必须结合任务类型和实际表现选择。",
      },
    ],
  },
  {
    day: 4,
    title: "模型能力的优化与对齐",
    summary: "从微调到对齐，让模型更贴近任务需求",
    image: "/day4-finetune.jpg",
    points: [
      "微调让通用模型适配具体任务",
      "LoRA 低成本训练少量新增参数",
      "蒸馏压缩能力，DPO 学习人类偏好",
    ],
    practice: "设计一个 LoRA 风格适配实验",
    pptHighlights: [
      { label: "微调", title: "给通才做岗位培训", detail: "在保留通用能力的基础上，让模型快速掌握特定任务的规则与表达风格。" },
      { label: "LoRA", title: "低成本微调", detail: "只训练少量新增参数，让模型更高效地适配目标任务。" },
      { label: "DPO", title: "偏好对齐", detail: "通过好回答和差回答的比较，让模型学习人类更满意的输出。" },
    ],
    theory: [
      {
        subtitle: "为什么需要微调",
        content: [
          "预训练模型像通才，具备广泛知识，但在特定场景下输出风格可能不稳定。",
          "微调像岗位培训，让模型在保留基础能力的同时，更适合具体任务。",
          "课程中微调的重点不是让模型神奇变强，而是观察模型输出是否更贴近目标风格。",
        ],
      },
      {
        subtitle: "LoRA、蒸馏、DPO 分别在做什么",
        content: [
          "LoRA：低秩适应，只训练少量新增参数，适合低算力下的任务适配。",
          "蒸馏：让小模型学习大模型的输出分布，以较低推理成本保留核心能力。",
          "DPO：用偏好数据直接教模型区分优劣回答。",
        ],
      },
      {
        subtitle: "LoRA 小实验观察点",
        content: [
          "微调前：回答可能偏通用，像百科解释。",
          "微调后：回答更贴近设定语气、任务风格或课程目标。",
          "实验总结：LoRA 不一定让模型彻底变强，但可以让模型更贴近特定任务。",
        ],
      },
    ],
    practiceTasks: [
      {
        title: "设计 LoRA 对比问题",
        steps: [
          { description: "准备 2-3 个固定问题，例如“什么是 LoRA？”“为什么需要微调？”" },
          { description: "比较微调前后回答的清晰度、风格一致性和任务贴合度。" },
        ],
      },
    ],
  },
  {
    day: 5,
    title: "模型的部署与应用",
    summary: "从生成回答到 API 服务，让模型真正被调用起来",
    image: "/day5-deploy.jpg",
    points: [
      "生成回答是一步步预测下一个 Token",
      "temperature/top_p 控制输出风格而非知识本身",
      "MiniMind 可封装成 OpenAI 风格 API 服务",
    ],
    practice: "跑通 MiniMind API 调用最小闭环",
    pptHighlights: [
      { label: "生成逻辑", title: "逐字接龙式计算", detail: "模型不是一次构思整段话，而是根据上下文一步步预测最合理的下一个 Token。" },
      { label: "采样参数", title: "temperature 像冒险程度", detail: "参数低更稳定严谨，参数高更多样发散，但更容易产生幻觉。" },
      { label: "部署闭环", title: "训练决定会什么，API 决定怎么被调用", detail: "通过 serve_openai_api.py 启动服务，再用 chat_api.py 发起请求，完成模型到产品的最小闭环。" },
    ],
    theory: [
      {
        subtitle: "模型是怎么生成回答的",
        content: [
          "用户输入先被 Tokenizer 拆成 Token，模型基于当前上下文计算词表中所有可能 Token 的概率。",
          "选出一个 Token 后追加到上下文，再重复预测，直到满足结束条件。",
          "这就是模型看起来像在思考整句话，但底层其实在做连续 Token 预测的原因。",
        ],
      },
      {
        subtitle: "temperature / top_p 控制什么",
        content: [
          "较低 temperature/top_p 会让输出更保守、稳定、贴近标准答案。",
          "较高 temperature/top_p 会让输出更自由、多样，可能出现更有创意的表达，也更容易幻觉。",
          "这些参数不改变模型学到了什么，只改变模型如何把话说出来。",
        ],
      },
      {
        subtitle: "MiniMind API 服务闭环",
        content: [
          "第一步：加载本地 MiniMind 模型权重，准备 tokenizer 和推理逻辑。",
          "第二步：使用 serve_openai_api.py 启动服务，监听 8998 端口。",
          "第三步：客户端通过 chat_api.py 或 HTTP 请求访问 /v1/chat/completions。",
          "第四步：模型返回回答，完成“模型加载 → 服务启动 → 请求调用 → 返回结果”的闭环。",
        ],
        code: `cd ~/minimind/scripts
python3 serve_openai_api.py --load_from ../minimind-3

curl http://127.0.0.1:8998/v1/chat/completions \\
  -H "Content-Type: application/json" \\
  -d '{"model":"minimind-local:latest","messages":[{"role":"user","content":"你好"}],"stream":false}'`,
      },
    ],
    practiceTasks: [
      {
        title: "启动并验证 MiniMind API",
        steps: [
          { description: "在服务器上启动 OpenAI 兼容 API 服务。", command: "cd ~/minimind/scripts && python3 serve_openai_api.py --load_from ../minimind-3" },
          { description: "用 curl 或前端页面调用接口，确认能返回模型回答。" },
        ],
      },
    ],
  },
];

export const quickCommandsV2 = [
  { label: "进入 MiniMind", command: "cd ~/minimind" },
  { label: "进入 scripts", command: "cd ~/minimind/scripts" },
  { label: "查看 GPU", command: "nvidia-smi" },
  { label: "启动 MiniMind API", command: "cd ~/minimind/scripts && python3 serve_openai_api.py --load_from ../minimind-3" },
  { label: "查看训练进程", command: "ps -ef | grep train_ | grep -v grep" },
  { label: "查看端口 8998", command: "ss -lntp | grep 8998" },
];
