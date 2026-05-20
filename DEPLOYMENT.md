# MiniMind 课程平台部署说明

本文档用于把本地可运行的 MiniMind AI 训练课程平台部署到公网。不要把真实 API Key 写入代码、前端环境变量或仓库文件。

## 1. 项目结构

- `frontend/`：React + Vite 前端，V2.1 使用 `index-v2.html` 和 `vite.v2.config.mjs`。
- `backend/`：Go + Gin 后端，提供登录、SSH 配置、WebSocket、GPU 监控和 AI 助手接口。
- MiniMind 模型 API：建议部署在学校服务器或内网机器，后端再代理或通过 SSH 隧道访问，不建议直接暴露模型端口。

## 2. 本地运行

### 前端 V2.1

```powershell
cd "C:\Users\liuzy\Desktop\project\frontend"
npm.cmd install
npm.cmd run dev:v2
```

默认访问：

```text
http://localhost:3001/
```

本地未配置 `VITE_API_BASE_URL` 时，前端默认请求 `/api`，继续使用 Vite dev proxy 转发到本地后端。

### 后端

```powershell
cd "C:\Users\liuzy\Desktop\project\backend"
$env:ASSISTANT_PROVIDER="deepseek"
$env:DEEPSEEK_API_KEY="YOUR_DEEPSEEK_API_KEY"
$env:DEEPSEEK_MODEL="deepseek-chat"
.\server-v21.exe
```

默认端口：

```text
9876
```

如果部署平台提供 `PORT`，后端会优先使用 `PORT`。

## 3. 前端部署到 Vercel

### Vercel 项目设置

- Root Directory：`frontend`
- Install Command：`npm install`
- Build Command：`npm run build:v2`
- Output Directory：`dist-v2/public`

### Vercel 环境变量

```text
VITE_API_BASE_URL=https://YOUR_BACKEND_DOMAIN/api
VITE_WS_BASE_URL=wss://YOUR_BACKEND_DOMAIN
```

说明：

- `VITE_API_BASE_URL` 必须包含 `/api`。
- `VITE_WS_BASE_URL` 不要包含 `/ws`，代码会自动拼接 `/ws/ssh` 和 `/ws/monitor`。
- 如果后端是 HTTPS，WebSocket 要使用 `wss://`。

## 4. 后端部署到 Render

### Render 项目设置

- Runtime：Go
- Root Directory：`backend`
- Build Command：`go build -o server .`
- Start Command：`./server`

### Render 环境变量

```text
PORT=10000
ASSISTANT_PROVIDER=deepseek
DEEPSEEK_API_KEY=YOUR_DEEPSEEK_API_KEY
DEEPSEEK_BASE_URL=https://api.deepseek.com
DEEPSEEK_MODEL=deepseek-chat
FRONTEND_ORIGIN=https://YOUR_FRONTEND_DOMAIN
CORS_ORIGINS=https://YOUR_FRONTEND_DOMAIN
```

Render 通常会自动提供 `PORT`，如果平台已提供，可以不手动设置。

## 5. 后端部署到 Railway

### Railway 项目设置

- Root Directory：`backend`
- Build Command：`go build -o server .`
- Start Command：`./server`

### Railway 环境变量

```text
ASSISTANT_PROVIDER=deepseek
DEEPSEEK_API_KEY=YOUR_DEEPSEEK_API_KEY
DEEPSEEK_BASE_URL=https://api.deepseek.com
DEEPSEEK_MODEL=deepseek-chat
FRONTEND_ORIGIN=https://YOUR_FRONTEND_DOMAIN
CORS_ORIGINS=https://YOUR_FRONTEND_DOMAIN
```

Railway 会提供公网域名和端口映射，前端 `VITE_API_BASE_URL` 填 Railway 后端域名加 `/api`。

## 6. 可选 Kimi 配置

如果不用 DeepSeek，改用 Kimi：

```text
ASSISTANT_PROVIDER=kimi
KIMI_API_KEY=YOUR_KIMI_API_KEY
KIMI_BASE_URL=https://api.moonshot.cn/v1
KIMI_MODEL=moonshot-v1-8k
```

## 7. CORS 配置

后端默认保留本地开发地址：

```text
http://localhost:5173
http://localhost:3000
http://localhost:3001
http://127.0.0.1:5173
http://127.0.0.1:3000
http://127.0.0.1:3001
```

线上需要配置：

```text
FRONTEND_ORIGIN=https://YOUR_FRONTEND_DOMAIN
```

如果有多个前端域名，使用逗号分隔：

```text
CORS_ORIGINS=https://YOUR_FRONTEND_DOMAIN,https://YOUR_SECOND_DOMAIN
```

## 8. 线上测试步骤

1. 打开前端公网地址，确认首页能加载。
2. 打开浏览器开发者工具，确认 API 请求发往 `https://YOUR_BACKEND_DOMAIN/api`。
3. 点击 AI 助手，输入 `你好你是谁`，确认返回不是 `HTTP 404`。
4. 登录平台，确认 `/api/auth/me` 返回正常。
5. 打开 SSH 终端，确认 WebSocket 连接地址是 `wss://YOUR_BACKEND_DOMAIN/ws/ssh`。
6. 打开 GPU 监控，确认 WebSocket 连接地址是 `wss://YOUR_BACKEND_DOMAIN/ws/monitor`。
7. 检查后端日志，确认没有 CORS 拒绝、端口错误或 API Key 缺失。

## 9. 常见问题

### AI 助手显示 HTTP 404

通常是前端仍连到了旧后端，或后端没有部署包含 `/api/assistant/chat` 的新版本。重新部署后端，并确认 `VITE_API_BASE_URL` 指向新后端。

### AI 助手显示本地规则兜底

后端已连通，但商用模型 API 没成功。检查：

- `DEEPSEEK_API_KEY` 是否配置。
- `ASSISTANT_PROVIDER` 是否为 `deepseek`。
- 后端服务器是否能访问 DeepSeek API。
- Key 是否有额度。

### 前端接口请求仍然打到 localhost

确认 Vercel 中配置了：

```text
VITE_API_BASE_URL=https://YOUR_BACKEND_DOMAIN/api
VITE_WS_BASE_URL=wss://YOUR_BACKEND_DOMAIN
```

修改环境变量后需要重新部署前端。

### WebSocket 连接失败

检查：

- `VITE_WS_BASE_URL` 是否使用 `wss://`。
- 后端平台是否支持 WebSocket。
- 后端路由 `/ws/ssh` 和 `/ws/monitor` 是否可访问。
- CORS/代理是否允许前端域名。

### CORS 报错

把前端公网域名加入后端环境变量：

```text
FRONTEND_ORIGIN=https://YOUR_FRONTEND_DOMAIN
```

或者：

```text
CORS_ORIGINS=https://YOUR_FRONTEND_DOMAIN
```

### 不要提交的内容

不要提交：

- `.env`
- `.env.local`
- 任何真实 API Key
- `node_modules/`
- `dist/`
- `dist-v2/`
- `.gocache/`
- `*.exe`
- `*.log`
