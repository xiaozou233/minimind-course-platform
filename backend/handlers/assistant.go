package handlers

import (
	"bytes"
	"encoding/json"
	"fmt"
	"io"
	"net/http"
	"os"
	"strings"
	"time"

	"github.com/gin-gonic/gin"
)

type AssistantChatRequest struct {
	Provider string             `json:"provider"`
	Stage    string             `json:"stage"`
	Message  string             `json:"message" binding:"required"`
	History  []AssistantMessage `json:"history"`
}

type AssistantMessage struct {
	Role    string `json:"role"`
	Content string `json:"content"`
}

type AssistantChatResponse struct {
	Answer   string   `json:"answer"`
	Commands []string `json:"commands"`
	Provider string   `json:"provider"`
	Mode     string   `json:"mode"`
}

type openAIChatRequest struct {
	Model       string             `json:"model"`
	Messages    []AssistantMessage `json:"messages"`
	Temperature float64            `json:"temperature"`
}

type openAIChatResponse struct {
	Choices []struct {
		Message AssistantMessage `json:"message"`
	} `json:"choices"`
	Error *struct {
		Message string `json:"message"`
	} `json:"error,omitempty"`
}

func AssistantChat(c *gin.Context) {
	var req AssistantChatRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	req.Message = strings.TrimSpace(req.Message)
	if req.Message == "" {
		c.JSON(http.StatusBadRequest, gin.H{"error": "message is required"})
		return
	}
	if len([]rune(req.Message)) > 4000 {
		c.JSON(http.StatusBadRequest, gin.H{"error": "message is too long"})
		return
	}

	answer, commands, provider, err := callCommercialAssistant(req)
	if err != nil {
		fallbackAnswer, fallbackCommands := localAssistantFallback(req.Stage, req.Message)
		c.JSON(http.StatusOK, AssistantChatResponse{
			Answer:   fallbackAnswer + "\n\n商用模型暂未接通，当前使用平台内置规则兜底。后端原因：" + err.Error(),
			Commands: fallbackCommands,
			Provider: provider,
			Mode:     "mock",
		})
		return
	}

	c.JSON(http.StatusOK, AssistantChatResponse{
		Answer:   answer,
		Commands: commands,
		Provider: provider,
		Mode:     "api",
	})
}

func callCommercialAssistant(req AssistantChatRequest) (string, []string, string, error) {
	provider := strings.ToLower(strings.TrimSpace(req.Provider))
	if provider == "" || provider == "auto" {
		provider = strings.ToLower(os.Getenv("ASSISTANT_PROVIDER"))
	}
	if provider == "" {
		provider = "deepseek"
	}

	baseURL, apiKey, model := providerConfig(provider)
	if apiKey == "" {
		return "", nil, provider, fmt.Errorf("missing %s API key", strings.ToUpper(provider))
	}

	messages := []AssistantMessage{{Role: "system", Content: assistantSystemPrompt(req.Stage)}}
	if len(req.History) > 6 {
		req.History = req.History[len(req.History)-6:]
	}
	for _, item := range req.History {
		if item.Role == "user" || item.Role == "assistant" {
			messages = append(messages, AssistantMessage{Role: item.Role, Content: item.Content})
		}
	}
	messages = append(messages, AssistantMessage{Role: "user", Content: req.Message})

	payload := openAIChatRequest{
		Model:       model,
		Messages:    messages,
		Temperature: 0.2,
	}
	body, _ := json.Marshal(payload)

	client := &http.Client{Timeout: 45 * time.Second}
	httpReq, err := http.NewRequest(http.MethodPost, strings.TrimRight(baseURL, "/")+"/chat/completions", bytes.NewReader(body))
	if err != nil {
		return "", nil, provider, err
	}
	httpReq.Header.Set("Content-Type", "application/json")
	httpReq.Header.Set("Authorization", "Bearer "+apiKey)

	resp, err := client.Do(httpReq)
	if err != nil {
		return "", nil, provider, err
	}
	defer resp.Body.Close()

	respBody, _ := io.ReadAll(io.LimitReader(resp.Body, 2*1024*1024))
	var parsed openAIChatResponse
	_ = json.Unmarshal(respBody, &parsed)

	if resp.StatusCode < 200 || resp.StatusCode >= 300 {
		if parsed.Error != nil && parsed.Error.Message != "" {
			return "", nil, provider, fmt.Errorf(parsed.Error.Message)
		}
		return "", nil, provider, fmt.Errorf("assistant api status %d", resp.StatusCode)
	}
	if len(parsed.Choices) == 0 || strings.TrimSpace(parsed.Choices[0].Message.Content) == "" {
		return "", nil, provider, fmt.Errorf("empty assistant response")
	}

	answer := strings.TrimSpace(parsed.Choices[0].Message.Content)
	return answer, extractCommands(answer), provider, nil
}

func providerConfig(provider string) (baseURL string, apiKey string, model string) {
	switch provider {
	case "kimi", "moonshot":
		baseURL = firstNonEmpty(os.Getenv("KIMI_BASE_URL"), "https://api.moonshot.cn/v1")
		apiKey = os.Getenv("KIMI_API_KEY")
		model = firstNonEmpty(os.Getenv("KIMI_MODEL"), "moonshot-v1-8k")
	default:
		baseURL = firstNonEmpty(os.Getenv("DEEPSEEK_BASE_URL"), "https://api.deepseek.com")
		apiKey = os.Getenv("DEEPSEEK_API_KEY")
		model = firstNonEmpty(os.Getenv("DEEPSEEK_MODEL"), "deepseek-chat")
	}
	return
}

func assistantSystemPrompt(stage string) string {
	return `你是 MiniMind AI 训练课程平台的课程助教，当前课程阶段：` + stage + `。
你的任务是帮助学生完成 SSH、conda、GPU、Pretrain、SFT/LoRA、岗位数据集制作、模型评估和部署排障。
回答必须使用中文，尽量简洁，按以下结构输出：
1. 当前问题原因
2. 下一步建议
3. 可复制命令
4. 风险提醒

不要让学生执行危险删除命令，不要编造不存在的 MiniMind 脚本。
课程默认命令参考：
- 激活环境：conda activate minimind
- 检查 PyTorch：python -c "import torch; print(torch.__version__)"
- Pretrain：cd ~/minimind/trainer && python train_pretrain.py
- 断点续训：python train_pretrain.py --from_resume 1
- SFT：cd ~/minimind/trainer && python train_full_sft.py
- LoRA：cd ~/minimind/trainer && python train_lora.py
- MiniMind API：cd ~/minimind/scripts && python serve_openai_api.py --load_from ../minimind-3
- API 测试：cd ~/minimind/scripts && python chat_api.py
如果不确定，先要求学生检查当前目录、conda 环境、数据集文件和完整报错。`
}

func localAssistantFallback(stage string, message string) (string, []string) {
	lower := strings.ToLower(message)
	switch {
	case strings.Contains(lower, "no module named 'torch'") || strings.Contains(lower, "no module named torch"):
		return "这是 Python 环境问题：当前环境没有 PyTorch，通常是还在 base 环境，或者 minimind 环境依赖没装好。先激活 minimind 环境，再检查 torch。", []string{
			"conda activate minimind",
			"python -c \"import torch; print(torch.__version__)\"",
		}
	case strings.Contains(lower, "filenotfound") || strings.Contains(lower, "data_files") || strings.Contains(lower, "dataset"):
		return "这是数据集路径问题：训练脚本已经启动，但找不到 args.data_path 指向的数据文件。MiniMind README 要求默认数据放在 ~/minimind/dataset。", []string{
			"cd ~/minimind",
			"ls dataset",
			"find ~/minimind/dataset -maxdepth 2 -type f | head",
		}
	case strings.Contains(lower, "address already in use") || strings.Contains(lower, "8998"):
		return "这是端口占用问题：8998 上可能已经有 MiniMind API 在运行。先测试接口，确认能用就不需要重复启动。", []string{
			"curl http://127.0.0.1:8998/v1/models",
			"cd ~/minimind/scripts && python chat_api.py",
		}
	case strings.Contains(lower, "cuda") || strings.Contains(lower, "out of memory") || strings.Contains(lower, "oom"):
		return "这是显存问题：训练参数超过了当前 GPU 显存。先查看显存占用，再考虑降低 batch size、max length 或换空闲 GPU。", []string{
			"nvidia-smi",
			"ps -ef | grep train_ | grep -v grep",
		}
	default:
		return "我可以先按课程排障顺序帮你定位：先确认当前阶段、SSH 是否连接、conda 环境、MiniMind 目录、数据集和完整报错。把终端最后 20 行报错粘给我，判断会更准。", []string{
			"pwd",
			"conda env list",
			"python -c \"import torch; print(torch.__version__)\"",
			"cd ~/minimind && ls",
		}
	}
}

func extractCommands(answer string) []string {
	lines := strings.Split(answer, "\n")
	commands := make([]string, 0, 4)
	inCode := false
	for _, line := range lines {
		trimmed := strings.TrimSpace(line)
		if strings.HasPrefix(trimmed, "```") {
			inCode = !inCode
			continue
		}
		if inCode && looksLikeCommand(trimmed) {
			commands = append(commands, trimmed)
		}
		if len(commands) >= 6 {
			break
		}
	}
	return commands
}

func looksLikeCommand(line string) bool {
	if line == "" || strings.HasPrefix(line, "#") {
		return false
	}
	prefixes := []string{"cd ", "python ", "python3 ", "conda ", "pip ", "nvidia-smi", "tail ", "ls", "find ", "curl ", "ps ", "nohup "}
	for _, prefix := range prefixes {
		if line == prefix[:len(prefix)] || strings.HasPrefix(line, prefix) {
			return true
		}
	}
	return false
}

func firstNonEmpty(values ...string) string {
	for _, value := range values {
		if value != "" {
			return value
		}
	}
	return ""
}
