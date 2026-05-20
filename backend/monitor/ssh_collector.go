package monitor

import (
	"bufio"
	"encoding/csv"
	"fmt"
	"regexp"
	"strconv"
	"strings"
	"sync"
	"time"

	"golang.org/x/crypto/ssh"
)

// SSHCollector 通过SSH连接远程服务器采集监控数据
var trainingLogPattern = regexp.MustCompile(`Epoch:\[(\d+)/(\d+)\]\((\d+)/(\d+)\),\s*loss:\s*([0-9.]+).*?lr:\s*([0-9.eE+-]+)(?:.*?epoch_time:\s*([0-9.]+)min)?`)

type SSHCollector struct {
	client    *ssh.Client
	session   *ssh.Session
	mu        sync.RWMutex
	connected bool
	host      string
}

// NewSSHCollector 创建SSH采集器
func NewSSHCollector(host string, port int, username, password string) (*SSHCollector, error) {
	config := &ssh.ClientConfig{
		User: username,
		Auth: []ssh.AuthMethod{
			ssh.Password(password),
		},
		HostKeyCallback: ssh.InsecureIgnoreHostKey(),
		Timeout:         10 * time.Second,
	}

	addr := fmt.Sprintf("%s:%d", host, port)
	client, err := ssh.Dial("tcp", addr, config)
	if err != nil {
		return nil, fmt.Errorf("SSH连接失败: %w", err)
	}

	return &SSHCollector{
		client:    client,
		connected: true,
		host:      host,
	}, nil
}

// Close 关闭SSH连接
func (c *SSHCollector) Close() {
	c.mu.Lock()
	defer c.mu.Unlock()
	c.connected = false
	if c.session != nil {
		c.session.Close()
	}
	if c.client != nil {
		c.client.Close()
	}
}

// IsConnected 是否已连接
func (c *SSHCollector) IsConnected() bool {
	c.mu.RLock()
	defer c.mu.RUnlock()
	return c.connected
}

// Host 获取连接的主机地址
func (c *SSHCollector) Host() string {
	return c.host
}

// Execute 在远程服务器上执行命令
func (c *SSHCollector) Execute(cmd string) (string, error) {
	c.mu.Lock()
	defer c.mu.Unlock()

	if !c.connected || c.client == nil {
		return "", fmt.Errorf("SSH未连接")
	}

	session, err := c.client.NewSession()
	if err != nil {
		return "", fmt.Errorf("创建session失败: %w", err)
	}
	defer session.Close()

	output, err := session.Output(cmd)
	if err != nil {
		return string(output), fmt.Errorf("命令执行失败: %w", err)
	}
	return string(output), nil
}

// ===================== Data Collection =====================

// SystemMetrics 完整的系统监控数据
type SystemMetrics struct {
	Timestamp    int64         `json:"timestamp"`
	GPU          *GPUInfo      `json:"gpu,omitempty"`
	CPU          CPUInfo       `json:"cpu"`
	Memory       MemoryInfo    `json:"memory"`
	Processes    []Process     `json:"processes"`
	System       SystemInfo    `json:"system"`
	TrainingTask *TrainingTask `json:"trainingTask,omitempty"`
	LossHistory  []LossPoint   `json:"lossHistory,omitempty"`
}

type GPUInfo struct {
	Index          int     `json:"index"`
	Name           string  `json:"name"`
	Utilization    int     `json:"utilization"`
	Temperature    int     `json:"temperature"`
	MemoryUsed     float64 `json:"memoryUsed"`
	MemoryTotal    float64 `json:"memoryTotal"`
	FanSpeed       int     `json:"fanSpeed"`
	PowerDraw      float64 `json:"powerDraw"`
	PowerLimit     float64 `json:"powerLimit"`
	ClocksGraphics int     `json:"clocksGraphics"`
	ClocksMemory   int     `json:"clocksMemory"`
}

type CPUInfo struct {
	Usage       []int   `json:"usage"`
	AvgUsage    int     `json:"avgUsage"`
	Temperature int     `json:"temperature"`
	Frequency   float64 `json:"frequency"`
}

type MemoryInfo struct {
	Used      float64 `json:"used"`
	Total     float64 `json:"total"`
	Cached    float64 `json:"cached"`
	Buffers   float64 `json:"buffers"`
	SwapUsed  float64 `json:"swapUsed"`
	SwapTotal float64 `json:"swapTotal"`
}

type Process struct {
	PID         int     `json:"pid"`
	Name        string  `json:"name"`
	GPUIndex    int     `json:"gpuIndex"`
	Memory      float64 `json:"memory"`
	Utilization int     `json:"utilization"`
}

type TrainingTask struct {
	Name         string  `json:"name"`
	Status       string  `json:"status"`
	CurrentStep  int     `json:"currentStep"`
	TotalSteps   int     `json:"totalSteps"`
	CurrentLoss  float64 `json:"currentLoss"`
	BestLoss     float64 `json:"bestLoss"`
	LearningRate float64 `json:"learningRate"`
	BatchSize    int     `json:"batchSize"`
	Epoch        int     `json:"epoch"`
	TotalEpochs  int     `json:"totalEpochs"`
	Throughput   string  `json:"throughput"`
	StartTime    int64   `json:"startTime"`
	EstimatedEnd int64   `json:"estimatedEnd"`
}

type LossPoint struct {
	Step int     `json:"step"`
	Loss float64 `json:"loss"`
	Time int64   `json:"time"`
}

type SystemInfo struct {
	Hostname     string  `json:"hostname"`
	OS           string  `json:"os"`
	Kernel       string  `json:"kernel"`
	Uptime       string  `json:"uptime"`
	NvidiaDriver string  `json:"nvidiaDriver"`
	CudaVersion  string  `json:"cudaVersion"`
	CPUCount     int     `json:"cpuCount"`
	TotalMemory  float64 `json:"totalMemory"`
}

// Collect 采集所有数据
func (c *SSHCollector) Collect() (*SystemMetrics, error) {
	if !c.IsConnected() {
		return nil, fmt.Errorf("SSH未连接")
	}

	metrics := &SystemMetrics{
		Timestamp: time.Now().Unix(),
		Processes: []Process{},
	}

	// 采集GPU（如果存在）
	gpu, procs, hasGPU := c.collectGPU()
	if hasGPU {
		metrics.GPU = gpu
		metrics.Processes = procs
	}
	metrics.Processes = c.mergeTrainingProcesses(metrics.Processes)

	// 采集CPU
	metrics.CPU = c.collectCPU()

	// 采集内存
	metrics.Memory = c.collectMemory()

	// 采集系统信息
	metrics.System = c.collectSystemInfo(hasGPU)

	task, losses := c.collectTrainingTask(metrics.Processes)
	metrics.TrainingTask = task
	metrics.LossHistory = losses

	return metrics, nil
}

// collectGPU 通过nvidia-smi采集GPU信息
func (c *SSHCollector) collectGPU() (*GPUInfo, []Process, bool) {
	output, err := c.Execute("nvidia-smi --query-gpu=name,utilization.gpu,temperature.gpu,memory.used,memory.total,power.draw,power.limit,clocks.gr,clocks.mem,fan.speed,driver_version --format=csv,noheader,nounits")
	if err != nil {
		return nil, nil, false
	}

	records := parseCSVLines(output)
	if len(records) == 0 || len(records[0]) < 11 {
		return nil, nil, false
	}
	fields := records[0]

	name := strings.TrimSpace(fields[0])
	util := parseIntField(fields[1])
	temp := parseIntField(fields[2])
	memUsedMB := parseFloatField(fields[3])
	memTotalMB := parseFloatField(fields[4])
	powerDraw := parseFloatField(fields[5])
	powerLimit := parseFloatField(fields[6])
	clockGr := parseIntField(fields[7])
	clockMem := parseIntField(fields[8])
	fanSpeed := parseIntField(fields[9])
	driver := strings.TrimSpace(fields[10])

	gpu := &GPUInfo{
		Index:          0,
		Name:           name,
		Utilization:    util,
		Temperature:    temp,
		MemoryUsed:     round(memUsedMB / 1024),
		MemoryTotal:    round(memTotalMB / 1024),
		FanSpeed:       fanSpeed,
		PowerDraw:      round(powerDraw),
		PowerLimit:     round(powerLimit),
		ClocksGraphics: clockGr,
		ClocksMemory:   clockMem,
	}

	// 采集GPU进程
	procs := c.collectGPUProcesses()

	// 保存driver版本到临时变量（通过system info返回）
	_ = driver

	return gpu, procs, true
}

// collectGPUProcesses 采集GPU进程
func (c *SSHCollector) collectGPUProcesses() []Process {
	output, err := c.Execute("nvidia-smi --query-compute-apps=pid,process_name,used_gpu_memory --format=csv,noheader,nounits")
	if err != nil {
		return []Process{}
	}

	var processes []Process
	for _, fields := range parseCSVLines(output) {
		if len(fields) < 3 {
			continue
		}
		pid := parseIntField(fields[0])
		name := strings.TrimSpace(fields[1])
		memMB := parseFloatField(fields[2])
		if pid == 0 {
			continue
		}
		if isMissingProcessName(name) {
			name = c.resolveProcessName(pid, name)
		}

		processes = append(processes, Process{
			PID:         pid,
			Name:        name,
			GPUIndex:    0,
			Memory:      round(memMB / 1024),
			Utilization: 0,
		})
	}
	return processes
}

// isMissingProcessName reports process names that need PID-based resolution.
func isMissingProcessName(name string) bool {
	normalized := strings.TrimSpace(strings.ToLower(name))
	return normalized == "" || normalized == "-" || normalized == "n/a" || normalized == "na" || normalized == "[not found]" || normalized == "not found"
}

func (c *SSHCollector) resolveProcessName(pid int, fallback string) string {
	cmd := fmt.Sprintf("cmd=$(tr '\\0' ' ' < /proc/%d/cmdline 2>/dev/null); if [ -n \"$cmd\" ]; then printf '%%s' \"$cmd\"; else ps -p %d -o command= -ww 2>/dev/null || ps -p %d -o comm= 2>/dev/null; fi", pid, pid, pid)
	output, err := c.Execute(cmd)
	if err != nil {
		return fallback
	}
	name := strings.TrimSpace(output)
	if name == "" {
		return fallback
	}
	return name
}

func (c *SSHCollector) mergeTrainingProcesses(processes []Process) []Process {
	candidates := c.collectTrainingProcesses()
	if len(candidates) == 0 {
		return processes
	}

	for i := range processes {
		if !isMissingProcessName(processes[i].Name) {
			continue
		}
		processes[i].PID = candidates[0].PID
		processes[i].Name = candidates[0].Name
		return processes
	}

	existing := make(map[int]bool, len(processes))
	for _, proc := range processes {
		existing[proc.PID] = true
	}
	for _, candidate := range candidates {
		if !existing[candidate.PID] {
			processes = append(processes, candidate)
		}
	}
	return processes
}

func (c *SSHCollector) collectTrainingProcesses() []Process {
	output, err := c.Execute("ps -eo pid=,command= -ww 2>/dev/null")
	if err != nil {
		return nil
	}

	var processes []Process
	scanner := bufio.NewScanner(strings.NewReader(output))
	for scanner.Scan() {
		line := strings.TrimSpace(scanner.Text())
		fields := strings.Fields(line)
		if len(fields) < 2 {
			continue
		}
		pid, err := strconv.Atoi(fields[0])
		if err != nil || pid == 0 {
			continue
		}
		command := strings.TrimSpace(strings.TrimPrefix(line, fields[0]))
		if !isTrainingCommand(command) {
			continue
		}
		processes = append(processes, Process{
			PID:         pid,
			Name:        command,
			GPUIndex:    0,
			Memory:      0,
			Utilization: 0,
		})
	}
	return processes
}

func isTrainingCommand(command string) bool {
	lower := strings.ToLower(command)
	if strings.Contains(lower, "grep ") || strings.Contains(lower, "rg ") {
		return false
	}
	return strings.Contains(lower, "train_pretrain") ||
		strings.Contains(lower, "train_sft") ||
		strings.Contains(lower, "train_lora") ||
		strings.Contains(lower, "train_dpo") ||
		strings.Contains(lower, "train_")
}

func (c *SSHCollector) collectTrainingTask(processes []Process) (*TrainingTask, []LossPoint) {
	var proc *Process
	for i := range processes {
		if isTrainingCommand(processes[i].Name) {
			proc = &processes[i]
			break
		}
	}
	if proc == nil {
		return nil, nil
	}

	now := time.Now()
	losses, task := c.collectLossFromProcess(proc.PID, now)
	if task == nil {
		task = &TrainingTask{
			Name:         trainingName(proc.Name),
			Status:       "running",
			Throughput:   "-",
			StartTime:    c.processStartTime(proc.PID, now),
			EstimatedEnd: now.UnixMilli(),
		}
	}
	task.Name = trainingName(proc.Name)
	task.Status = "running"
	task.BatchSize = parseCommandIntFlag(proc.Name, "--batch_size")
	task.StartTime = c.processStartTime(proc.PID, now)
	if task.EstimatedEnd == 0 {
		task.EstimatedEnd = now.UnixMilli()
	}
	return task, losses
}

func (c *SSHCollector) collectLossFromProcess(pid int, now time.Time) ([]LossPoint, *TrainingTask) {
	cmd := fmt.Sprintf("for f in /proc/%d/cwd/nohup.out /proc/%d/cwd/*.log; do if [ -r \"$f\" ]; then tail -n 300 \"$f\"; break; fi; done", pid, pid)
	output, err := c.Execute(cmd)
	if err != nil || strings.TrimSpace(output) == "" {
		return nil, nil
	}

	var losses []LossPoint
	var task *TrainingTask
	bestLoss := 0.0
	scanner := bufio.NewScanner(strings.NewReader(output))
	for scanner.Scan() {
		match := trainingLogPattern.FindStringSubmatch(scanner.Text())
		if match == nil {
			continue
		}
		epoch := parseIntField(match[1])
		totalEpochs := parseIntField(match[2])
		step := parseIntField(match[3])
		totalSteps := parseIntField(match[4])
		loss := parseFloatField(match[5])
		lr := parseFloatField(match[6])
		losses = append(losses, LossPoint{
			Step: step,
			Loss: loss,
			Time: now.UnixMilli(),
		})
		if bestLoss == 0 || loss < bestLoss {
			bestLoss = loss
		}
		task = &TrainingTask{
			Status:       "running",
			CurrentStep:  step,
			TotalSteps:   totalSteps,
			CurrentLoss:  loss,
			BestLoss:     bestLoss,
			LearningRate: lr,
			Epoch:        epoch,
			TotalEpochs:  totalEpochs,
			Throughput:   "-",
			StartTime:    c.processStartTime(pid, now),
		}
		if len(match) > 7 && strings.TrimSpace(match[7]) != "" {
			task.Throughput = strings.TrimSpace(match[7]) + "min/epoch"
		}
		if step > 0 && totalSteps > step {
			elapsed := now.UnixMilli() - task.StartTime
			task.EstimatedEnd = now.UnixMilli() + elapsed*int64(totalSteps-step)/int64(step)
		} else {
			task.EstimatedEnd = now.UnixMilli()
		}
	}
	if len(losses) > 60 {
		losses = losses[len(losses)-60:]
	}
	return losses, task
}

func (c *SSHCollector) processStartTime(pid int, now time.Time) int64 {
	output, err := c.Execute(fmt.Sprintf("ps -p %d -o etimes= 2>/dev/null", pid))
	if err != nil {
		return now.UnixMilli()
	}
	elapsedSeconds := parseIntField(output)
	if elapsedSeconds <= 0 {
		return now.UnixMilli()
	}
	return now.Add(-time.Duration(elapsedSeconds) * time.Second).UnixMilli()
}

func parseCommandIntFlag(command, flag string) int {
	fields := strings.Fields(command)
	for i, field := range fields {
		if field == flag && i+1 < len(fields) {
			return parseIntField(fields[i+1])
		}
		if strings.HasPrefix(field, flag+"=") {
			return parseIntField(strings.TrimPrefix(field, flag+"="))
		}
	}
	return 0
}

func trainingName(command string) string {
	fields := strings.Fields(command)
	for _, field := range fields {
		if strings.Contains(strings.ToLower(field), "train_") {
			parts := strings.Split(field, "/")
			return parts[len(parts)-1]
		}
	}
	if command == "" {
		return "training"
	}
	return command
}

// collectCPU collects CPU usage from /proc/stat.
func (c *SSHCollector) collectCPU() CPUInfo {
	output, err := c.Execute("cat /proc/stat")
	if err != nil {
		return CPUInfo{Usage: []int{0, 0, 0, 0, 0, 0, 0, 0}}
	}

	usages := []int{}
	scanner := bufio.NewScanner(strings.NewReader(output))
	for scanner.Scan() {
		line := scanner.Text()
		if !strings.HasPrefix(line, "cpu") || line == "cpu " {
			continue
		}
		fields := strings.Fields(line)
		if len(fields) < 8 {
			continue
		}
		user, _ := strconv.ParseFloat(fields[1], 64)
		nice, _ := strconv.ParseFloat(fields[2], 64)
		system, _ := strconv.ParseFloat(fields[3], 64)
		idle, _ := strconv.ParseFloat(fields[4], 64)
		iowait, _ := strconv.ParseFloat(fields[5], 64)
		irq, _ := strconv.ParseFloat(fields[6], 64)
		softirq, _ := strconv.ParseFloat(fields[7], 64)

		total := user + nice + system + idle + iowait + irq + softirq
		active := user + nice + system + irq + softirq
		if total > 0 {
			usage := int((active / total) * 100)
			if usage > 100 {
				usage = 100
			}
			usages = append(usages, usage)
		}
	}

	avg := 0
	if len(usages) > 0 {
		total := 0
		for _, u := range usages {
			total += u
		}
		avg = total / len(usages)
	}

	// 读取CPU频率
	freq := 2.5
	freqOutput, _ := c.Execute("cat /proc/cpuinfo | grep 'cpu MHz' | head -1")
	if idx := strings.Index(freqOutput, ":"); idx >= 0 {
		mhz, err := strconv.ParseFloat(strings.TrimSpace(freqOutput[idx+1:]), 64)
		if err == nil {
			freq = mhz / 1000
		}
	}

	return CPUInfo{
		Usage:     usages,
		AvgUsage:  avg,
		Frequency: freq,
	}
}

// collectMemory 采集内存信息
func (c *SSHCollector) collectMemory() MemoryInfo {
	output, err := c.Execute("cat /proc/meminfo")
	if err != nil {
		return MemoryInfo{}
	}

	var memTotal, memFree, memAvailable, buffers, cached, swapTotal, swapFree float64
	scanner := bufio.NewScanner(strings.NewReader(output))
	for scanner.Scan() {
		line := scanner.Text()
		fields := strings.Fields(line)
		if len(fields) < 2 {
			continue
		}
		key := strings.TrimSuffix(fields[0], ":")
		value, _ := strconv.ParseFloat(fields[1], 64)
		value = value / 1024 / 1024 // KB -> GB

		switch key {
		case "MemTotal":
			memTotal = value
		case "MemFree":
			memFree = value
		case "MemAvailable":
			memAvailable = value
		case "Buffers":
			buffers = value
		case "Cached":
			cached = value
		case "SwapTotal":
			swapTotal = value
		case "SwapFree":
			swapFree = value
		}
	}

	memUsed := memTotal - memAvailable
	if memUsed < 0 {
		memUsed = memTotal - memFree
	}

	return MemoryInfo{
		Used:      round(memUsed),
		Total:     round(memTotal),
		Cached:    round(cached),
		Buffers:   round(buffers),
		SwapUsed:  round(swapTotal - swapFree),
		SwapTotal: round(swapTotal),
	}
}

// collectSystemInfo 采集系统信息
func (c *SSHCollector) collectSystemInfo(hasGPU bool) SystemInfo {
	hostname, _ := c.Execute("hostname")
	hostname = strings.TrimSpace(hostname)
	if hostname == "" {
		hostname = "unknown"
	}

	kernel, _ := c.Execute("uname -r")
	kernel = strings.TrimSpace(kernel)

	uptime, _ := c.Execute("cat /proc/uptime | awk '{print $1}'")
	uptimeSec, _ := strconv.ParseFloat(strings.TrimSpace(uptime), 64)

	cpuCount := 8
	cpuOutput, _ := c.Execute("nproc")
	count, _ := strconv.Atoi(strings.TrimSpace(cpuOutput))
	if count > 0 {
		cpuCount = count
	}

	totalMem := readMemTotal(c)

	nvidiaDriver := "-"
	cudaVersion := "-"
	if hasGPU {
		driverOutput, _ := c.Execute("nvidia-smi --query-gpu=driver_version --format=csv,noheader,nounits | head -1")
		nvidiaDriver = strings.TrimSpace(driverOutput)
		cudaOutput, _ := c.Execute("nvcc --version | grep 'release' | sed 's/.*release //' | awk '{print $1}'")
		cudaVersion = strings.TrimSpace(cudaOutput)
	}

	return SystemInfo{
		Hostname:     hostname,
		OS:           "Linux",
		Kernel:       kernel,
		Uptime:       formatUptime(uptimeSec),
		NvidiaDriver: nvidiaDriver,
		CudaVersion:  cudaVersion,
		CPUCount:     cpuCount,
		TotalMemory:  totalMem,
	}
}

func readMemTotal(c *SSHCollector) float64 {
	output, _ := c.Execute("grep MemTotal /proc/meminfo | awk '{print $2}'")
	kb, _ := strconv.ParseFloat(strings.TrimSpace(output), 64)
	return round(kb / 1024 / 1024)
}

func formatUptime(seconds float64) string {
	d := int(seconds) / 86400
	h := (int(seconds) % 86400) / 3600
	m := (int(seconds) % 3600) / 60
	if d > 0 {
		return fmt.Sprintf("%d天 %d小时 %d分", d, h, m)
	}
	return fmt.Sprintf("%d小时 %d分", h, m)
}

func round(v float64) float64 {
	return float64(int(v*100)) / 100
}

func parseCSVLines(output string) [][]string {
	output = strings.TrimSpace(output)
	if output == "" {
		return nil
	}

	reader := csv.NewReader(strings.NewReader(output))
	reader.TrimLeadingSpace = true
	reader.FieldsPerRecord = -1
	records, err := reader.ReadAll()
	if err != nil {
		return nil
	}

	cleaned := make([][]string, 0, len(records))
	for _, record := range records {
		row := make([]string, 0, len(record))
		empty := true
		for _, field := range record {
			field = strings.TrimSpace(field)
			if field != "" {
				empty = false
			}
			row = append(row, field)
		}
		if !empty {
			cleaned = append(cleaned, row)
		}
	}
	return cleaned
}

func parseIntField(value string) int {
	value = normalizeNumberField(value)
	if value == "" {
		return 0
	}
	parsed, err := strconv.Atoi(value)
	if err == nil {
		return parsed
	}
	floatValue, err := strconv.ParseFloat(value, 64)
	if err != nil {
		return 0
	}
	return int(floatValue)
}

func parseFloatField(value string) float64 {
	value = normalizeNumberField(value)
	if value == "" {
		return 0
	}
	parsed, err := strconv.ParseFloat(value, 64)
	if err != nil {
		return 0
	}
	return parsed
}

func normalizeNumberField(value string) string {
	value = strings.TrimSpace(value)
	value = strings.TrimSuffix(value, "%")
	value = strings.TrimSpace(value)
	lower := strings.ToLower(value)
	if lower == "n/a" || lower == "na" || lower == "not supported" || lower == "[not supported]" {
		return ""
	}
	return value
}
