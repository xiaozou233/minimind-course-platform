# MiniMind 平台失败原因诊断

## 结论

当前失败不是前端页面无法打开，而是后端服务没有成功启动。

- 前端 `http://127.0.0.1:3000/` 可以返回 200，说明 Vite 前端服务可用。
- 后端 `http://127.0.0.1:9876/api/auth/me` 无法连接，说明 Go/Gin 后端没有监听 `9876`。
- 前端的 `/api` 和 `/ws` 都通过 Vite 代理到 `localhost:9876`，所以登录、保存 SSH、Web SSH、GPU 监控都会失败。

## 直接证据

后端启动时执行：

```powershell
cd "C:\Users\liuzy\Desktop\project\backend"
$env:GOCACHE = (Resolve-Path .gocache).Path
& "C:\Program Files\Go\bin\go.exe" run .
```

失败点出现在 Go 依赖下载：

```text
Get "https://proxy.golang.org/...": connectex: A connection attempt failed
```

这说明问题主要是网络无法访问 Go 官方模块代理，不是业务代码语法错误。

## 建议修复顺序

### 方案 1：优先运行已编译后端

项目内已有 `backend/server.exe`，可以先尝试直接运行：

```powershell
cd "C:\Users\liuzy\Desktop\project\backend"
.\server.exe
```

如果看到：

```text
Server running on port 9876
```

说明后端已启动。

### 方案 2：使用国内 Go 代理后再源码运行

```powershell
cd "C:\Users\liuzy\Desktop\project\backend"
$env:GOCACHE = (Resolve-Path .gocache).Path
$env:GOPROXY = "https://goproxy.cn,direct"
& "C:\Program Files\Go\bin\go.exe" run .
```

### 方案 3：确认前端代理链路

前端 Vite 配置中：

```ts
proxy: {
  "/api": "http://localhost:9876",
  "/ws": { target: "ws://localhost:9876", ws: true },
}
```

因此只要后端没启动，Web SSH 按钮就会表现为连接失败。

## 后续优化建议

- 在前端 Web SSH 配置界面直接展示“后端未连接”的错误提示，而不是只写入终端区域。
- 后端增加 `/api/health`，前端打开页面时自动检测服务状态。
- README 中补充 Windows 下 Go 代理配置，减少首次启动失败概率。
