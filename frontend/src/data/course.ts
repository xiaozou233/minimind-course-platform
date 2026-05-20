export interface DayCourse {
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
}

export const courseData: DayCourse[] = [
  {
    day: 1,
    title: "模型是怎么工作的",
    summary: "理解 Transformer 核心结构与 Attention 机制",
    image: "/day1-transformer.jpg",
    points: [
      "Transformer 结构：Encoder-Decoder 架构概览",
      "Attention 原理：Query/Key/Value 的直觉理解",
      "RoPE 位置编码、FFN 前馈网络、Norm 归一化各自的作用",
    ],
    practice: "可视化 Attention 权重分布",
    theory: [
      {
        subtitle: "Transformer 整体结构",
        content: [
          "Transformer 由 Encoder 和 Decoder 两部分组成。Encoder 负责理解输入文本，Decoder 负责生成输出文本。",
          "核心思想：完全基于 Attention 机制，摒弃了传统的 RNN/CNN 结构。",
        ],
        diagram: `
    输入文本
       │
  [Embedding]
       │
  [Encoder xN] --→ 理解表示
       │              │
  [Decoder xN] ←─────┘
       │
    输出文本
        `,
      },
      {
        subtitle: "Attention 到底在做什么",
        content: [
          "Attention 的本质是'关联'——计算每个词与其他所有词的相关程度。",
          "Query（查询）：当前词在问'谁和我有关？'",
          "Key（键）：每个词提供一个'标签'用于被查询",
          "Value（值）：每个词的实际内容，按关联度加权求和",
          "通俗理解：Attention 就像阅读理解时，你的眼睛会在相关句子之间来回跳转。",
        ],
        code: `# Attention 的核心计算（简化版）
scores = Q @ K.T          # 计算关联度
weights = softmax(scores) # 归一化为概率
output = weights @ V      # 加权求和`,
      },
      {
        subtitle: "RoPE / FFN / Norm 的作用",
        content: [
          "RoPE（旋转位置编码）：给模型注入'位置感'，让模型知道每个词在句子中的位置，而不需要额外的位置向量。",
          "FFN（前馈网络）：对每个词进行独立的非线性变换，增加模型的表达能力。可以把它理解为'每个词的自省'。",
          "Norm（层归一化）：稳定训练过程，防止数值爆炸或消失。就像给数据做'标准化体检'。",
        ],
      },
    ],
    practiceTasks: [
      {
        title: "可视化 Attention 权重",
        steps: [
          {
            description: "使用预训练模型，加载一个句子，提取 Attention 权重矩阵",
            command: "cd ~/minimind && python scripts/visualize_attention.py --model ./model --text \"机器学习是人工智能的一个分支\"",
            params: [
              { name: "--model", meaning: "模型权重路径", default: "./model" },
              { name: "--text", meaning: "要分析的文本", default: "" },
            ],
          },
          {
            description: "观察 Attention 热力图，思考：哪些词之间的关联度最高？",
          },
        ],
      },
    ],
  },
  {
    day: 2,
    title: "数据是怎么喂进去的",
    summary: "掌握 Tokenization 与数据集构建方法",
    image: "/day2-data.jpg",
    points: [
      "Token 是什么：文本的数字表示单位",
      "Pretrain / SFT / DPO 三种数据的本质区别",
      "好数据的标准：多样性、质量、格式统一",
    ],
    practice: "制作一个小数据集（十几条即可）",
    theory: [
      {
        subtitle: "Token 到底是什么",
        content: [
          "Token 是模型能理解的'最小意义单位'。可以是字、词，甚至词的一部分。",
          "比如：'机器学习' → ['机器', '学习'] 或 ['机', '器', '学', '习']（取决于分词器）",
          "关键洞察：模型看到不是文字，而是数字 ID。分词器就是文字↔数字的翻译官。",
        ],
        code: `# 查看文本被分成多少个 token
from tokenizer import MiniMindTokenizer
tokenizer = MiniMindTokenizer("./model")
text = "你好，世界！"
tokens = tokenizer.encode(text)
print(f"文本: {text}")
print(f"Token 数量: {len(tokens)}")
print(f"Token IDs: {tokens}")`,
      },
      {
        subtitle: "三种数据的区别",
        content: [
          "Pretrain 数据：海量的无标注文本（网页、书籍、论文）。目标：让模型学会语言规律。格式：纯文本。",
          "SFT 数据：{指令, 回答} 格式的对话数据。目标：让模型学会按指令回答。格式：问答对。",
          "DPO 数据：{问题, 好回答, 差回答} 三元组。目标：让模型学会偏好'更好的回答'。格式：偏好对比。",
        ],
        diagram: `
  Pretrain          SFT              DPO
    │               │                │
  纯文本      {指令, 回答}    {问题, 好回答, 差回答}
    │               │                │
  学语言      学对话能力      学偏好排序
        `,
      },
      {
        subtitle: "什么是好数据",
        content: [
          "多样性：覆盖不同领域、不同风格、不同难度",
          "质量高：语法正确、逻辑通顺、信息准确",
          "格式统一：结构一致，便于模型学习",
          "比例合理：不同类型数据的配比要科学",
        ],
      },
    ],
    practiceTasks: [
      {
        title: "制作一个小数据集",
        steps: [
          {
            description: "创建一个 SFT 格式的 JSON 文件，包含 10-20 条问答对",
            command: `cat > ~/minimind/my_sft_data.json << 'EOF'
[
  {"instruction": "什么是机器学习？", "output": "机器学习是人工智能的一个分支，它让计算机通过数据自动学习规律，而不需要显式编程。"},
  {"instruction": "解释梯度下降", "output": "梯度下降是一种优化算法，通过不断沿损失函数的负梯度方向调整参数，来最小化损失函数。"}
]
EOF`,
          },
          {
            description: "用 tokenizer 检查你的数据，确认格式正确",
            command: "cd ~/minimind && python scripts/check_data.py --data my_sft_data.json --format sft",
          },
        ],
      },
    ],
  },
  {
    day: 3,
    title: "模型是怎么训练出来的",
    summary: "深入训练流程与参数调优（核心日）",
    image: "/day3-training.jpg",
    points: [
      "Forward / Backward：预测与纠错的核心循环",
      "Loss 是什么：模型'犯错程度'的量化指标",
      "关键参数：learning rate, batch size, epoch, optimizer",
    ],
    practice: "跑一遍训练 + 参数对比实验",
    theory: [
      {
        subtitle: "训练在做什么",
        content: [
          "Forward（前向传播）：模型看到输入 → 做出预测 → 计算预测与真实的差距（Loss）",
          "Backward（反向传播）：从 Loss 出发，倒推每个参数对错误的'贡献度'（梯度）",
          "Update（参数更新）：沿梯度反方向调整参数，减小 Loss。循环往复。",
        ],
        diagram: `
  输入数据
     │
  [Forward] → 预测结果 → 计算 Loss
     │                      │
  [Backward] ←──────── 梯度计算
     │
  [Update] 参数更新
     │
   重复...
        `,
      },
      {
        subtitle: "Loss 是什么",
        content: [
          "Loss（损失）衡量模型预测与真实答案的差距。Loss 越大 = 错得越离谱。",
          "训练的目标就是最小化 Loss。就像考试，目标是让错题越来越少。",
          "常见的 Loss：CrossEntropyLoss（分类任务）、MSELoss（回归任务）",
        ],
        code: `# Loss 计算示例
import torch.nn as nn
criterion = nn.CrossEntropyLoss()
prediction = model(input)        # 模型预测
loss = criterion(prediction, target)  # 计算损失
print(f"Loss: {loss.item()}")    # Loss 越小越好`,
      },
      {
        subtitle: "Pretrain vs SFT 训练差异",
        content: [
          "Pretrain：预测下一个词（自回归），数据量大（GB 级），训练时间长（天/周），学习率较小且递减",
          "SFT：学习指令遵循能力，数据量小（MB 级），训练时间短（小时），学习率通常更大",
          "关键区别：Pretrain 学'语言能力'，SFT 学'对话能力'。没有好的 Pretrain，SFT 效果会受限。",
        ],
      },
      {
        subtitle: "训练参数详解",
        content: [
          "Learning Rate（学习率）：参数调整的步长。太大 → 震荡不收敛；太小 → 收敛极慢。类比：走路步幅。",
          "Batch Size（批次大小）：每次更新看多少样本。太大 → 显存不够；太小 → 梯度不稳定。",
          "Epoch / Step：Epoch = 完整遍历一次数据集；Step = 一次参数更新。",
          "Max Length：输入文本的最大长度。越长 → 显存占用越大。",
          "Optimizer（AdamW）：自适应学习率的优化器，每个参数有自己的学习率调整策略。",
        ],
      },
    ],
    practiceTasks: [
      {
        title: "运行 Pretrain 训练",
        steps: [
          {
            description: "使用 mini 数据集跑预训练",
            command: "cd ~/minimind && python train_pretrain.py --data ./data/mini_pretrain.json --epochs 3 --lr 5e-4 --batch_size 4",
            params: [
              { name: "--data", meaning: "训练数据路径", default: "./data/mini_pretrain.json" },
              { name: "--epochs", meaning: "训练轮数", default: "3" },
              { name: "--lr", meaning: "学习率", default: "5e-4" },
              { name: "--batch_size", meaning: "批次大小", default: "4" },
            ],
          },
        ],
      },
      {
        title: "运行 SFT 训练",
        steps: [
          {
            description: "在预训练模型基础上进行监督微调",
            command: "cd ~/minimind && python train_sft.py --pretrain ./out/pretrain_model --data ./data/mini_sft.json --epochs 5 --lr 1e-4",
            params: [
              { name: "--pretrain", meaning: "预训练模型路径", default: "./out/pretrain_model" },
              { name: "--data", meaning: "SFT 数据路径", default: "./data/mini_sft.json" },
              { name: "--epochs", meaning: "训练轮数", default: "5" },
              { name: "--lr", meaning: "学习率（SFT 通常比 Pretrain 小）", default: "1e-4" },
            ],
          },
        ],
      },
    ],
    comparisons: [
      {
        title: "Pretrain vs SFT 模型回答对比",
        left: {
          label: "Pretrain 模型",
          content: "问：什么是机器学习？\n答：机器学习是一种学习方法，它使用学习算法来学习数据中的模式。机器学习算法可以用来...（开始重复、跑题）",
        },
        right: {
          label: "SFT 模型",
          content: "问：什么是机器学习？\n答：机器学习是人工智能的一个分支，它让计算机通过数据自动学习规律，而不需要显式编程。",
        },
        conclusion: "SFT 让模型从'会说话'变成'会回答问题'，回答更加聚焦和有用。",
      },
      {
        title: "Learning Rate 对比实验",
        left: {
          label: "lr = 1e-2（太大）",
          content: "Loss 曲线：剧烈震荡，无法下降\n结果：模型训练失败，输出乱码",
        },
        right: {
          label: "lr = 1e-4（合适）",
          content: "Loss 曲线：平稳下降\n结果：模型收敛，输出合理",
        },
        conclusion: "学习率是训练成功的关键参数。太大导致震荡，太小收敛慢。需要根据任务调整。",
      },
    ],
  },
  {
    day: 4,
    title: "怎么让模型变得更有用",
    summary: "学习 LoRA 微调与模型优化技术",
    image: "/day4-finetune.jpg",
    points: [
      "LoRA 是什么：低秩适配，高效微调方法",
      "为什么需要微调：让通用模型适配特定任务",
      "蒸馏 / DPO：模型优化的进阶手段",
    ],
    practice: "用自制数据跑 LoRA 微调",
    theory: [
      {
        subtitle: "LoRA 是什么",
        content: [
          "LoRA（Low-Rank Adaptation）：只训练少量新增参数，不修改原模型权重。",
          "核心思想：模型权重的变化量是'低秩'的——可以用两个小的矩阵来近似。",
          "优势：训练速度快、显存占用小、可以切换不同任务适配器。",
          "参数：rank（秩，控制参数量，通常 8-64）、alpha（缩放系数，通常 rank 的 2 倍）",
        ],
        diagram: `
  原权重 W (大矩阵)
     │
  + LoRA: A x B (两个小矩阵)
     │
  = W' = W + (A x B) x (alpha/rank)
     │
  只训练 A 和 B，W 冻结
        `,
      },
      {
        subtitle: "为什么需要微调",
        content: [
          "通用大模型：知识广博但不够专精，回答风格generic",
          "微调后模型：在特定领域表现更好，回答风格可定制",
          "应用场景：医疗问答、法律咨询、代码生成、客服机器人...",
        ],
      },
      {
        subtitle: "蒸馏与 DPO",
        content: [
          "蒸馏（Distillation）：让小模型学大模型的输出分布，'知识 transfer'。",
          "DPO（Direct Preference Optimization）：直接用偏好数据训练，让模型学会'什么回答更好'。",
          "二者目的相同：让模型输出质量更高。方法不同：蒸馏模仿好老师，DPO 学会分辨好坏。",
        ],
      },
    ],
    practiceTasks: [
      {
        title: "LoRA 微调实验",
        steps: [
          {
            description: "使用自制数据集进行 LoRA 微调",
            command: "cd ~/minimind && python train_lora.py --base_model ./out/sft_model --data my_sft_data.json --rank 16 --alpha 32 --epochs 10",
            params: [
              { name: "--base_model", meaning: "基础模型路径", default: "./out/sft_model" },
              { name: "--data", meaning: "微调数据", default: "" },
              { name: "--rank", meaning: "LoRA 秩，控制参数量", default: "16" },
              { name: "--alpha", meaning: "缩放系数", default: "32" },
              { name: "--epochs", meaning: "训练轮数", default: "10" },
            ],
          },
          {
            description: "对比微调前后的回答差异",
            command: "cd ~/minimind && python scripts/compare.py --base ./out/sft_model --lora ./out/lora_adapter --test_questions questions.json",
          },
        ],
      },
    ],
  },
  {
    day: 5,
    title: "怎么把模型用起来",
    summary: "掌握模型部署与 API 服务搭建",
    image: "/day5-deploy.jpg",
    points: [
      "模型生成回答的流程：采样策略解析",
      "temperature / top_p 控制输出多样性",
      "搭建 API 或 Web 服务",
    ],
    practice: "部署一个简单的 demo 服务",
    theory: [
      {
        subtitle: "模型是怎么生成回答的",
        content: [
          "自回归生成：一次生成一个 token，然后把生成的 token 拼回输入，继续生成下一个。",
          "采样过程：模型输出每个 token 的概率分布 → 根据策略选择一个 token → 重复直到生成结束标记。",
          "关键参数：max_new_tokens（最多生成多少 token）、temperature（采样随机性）、top_p（核采样阈值）",
        ],
        diagram: `
  输入: "你好"
     │
  模型预测下一个 token 概率:
  {"你": 0.3, "啊": 0.2, "!": 0.15, ...}
     │
  采样策略选择一个 token → "你"
     │
  输入变为: "你好你"
     │
  重复直到生成 <EOS>
        `,
      },
      {
        subtitle: "temperature / top_p 的作用",
        content: [
          "Temperature（温度）：控制采样随机性。\n  - temperature → 0：最确定，总是选概率最高的词（重复、死板）\n  - temperature = 1：正常随机采样\n  - temperature > 1：更随机、更有创意（可能胡说）",
          "Top-p（核采样）：只从累积概率达到 p 的最小 token 集合中采样。\n  - top_p = 0.9：只考虑概率最高的、累积达 90% 的那些 token\n  - top_p = 1.0：考虑所有 token\n  - top_p 越小 → 输出越保守、越确定",
        ],
      },
      {
        subtitle: "搭建简单服务",
        content: [
          "方式一：使用 FastAPI 搭建 REST API",
          "方式二：使用 Gradio/Streamlit 搭建 Web 界面",
          "方式三：使用 vLLM/Text Generation Inference 搭建高性能推理服务",
        ],
        code: `# FastAPI 示例
from fastapi import FastAPI
from model import MiniMind

app = FastAPI()
model = MiniMind("./out/sft_model")

@app.post("/chat")
async def chat(message: str, temperature: float = 0.7, top_p: float = 0.9):
    response = model.generate(message, temperature=temperature, top_p=top_p)
    return {"response": response}`,
      },
    ],
    practiceTasks: [
      {
        title: "启动 API 服务",
        steps: [
          {
            description: "运行 FastAPI 服务",
            command: "cd ~/minimind && python serve.py --model ./out/sft_model --port 8000",
            params: [
              { name: "--model", meaning: "模型路径", default: "./out/sft_model" },
              { name: "--port", meaning: "服务端口", default: "8000" },
            ],
          },
          {
            description: "测试 API 接口",
            command: 'curl -X POST http://localhost:8000/chat -H "Content-Type: application/json" -d \'{"message": "你好", "temperature": 0.7}\'',
          },
        ],
      },
      {
        title: "Temperature 对比实验",
        steps: [
          {
            description: "用不同 temperature 测试同一问题，观察输出风格变化",
            command: 'cd ~/minimind && python scripts/test_temperature.py --model ./out/sft_model --question "写一首关于AI的诗" --temps 0.1,0.7,1.5',
          },
        ],
      },
    ],
  },
];

export const quickCommands = [
  { label: "nvidia-smi", command: "nvidia-smi" },
  { label: "查看项目文件", command: "cd ~/minimind && ls -lh" },
  { label: "查看训练日志", command: "tail -f ~/minimind/logs/day3_sft.log" },
  { label: "查看训练进程", command: "ps -ef | grep train_ | grep -v grep" },
  { label: "查看 GPU 占用", command: "watch -n 1 nvidia-smi" },
  { label: "进入项目目录", command: "cd ~/minimind" },
];
