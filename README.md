# 模力创新平台

哈尔滨工业大学人工智能研究院 MiniMind 大模型实训课程平台。项目包含一个 React/Vite 前端和一个 Go/Gin 后端，后端使用 SQLite 保存用户、SSH 配置等数据，并通过 WebSocket 代理 Web SSH 与 GPU 监控数据。

## 当前状态

| 模块 | 当前情况 |
| --- | --- |
| 后端 | 可在 Windows/PowerShell 下编译和运行。SQLite 已改为纯 Go 驱动 `github.com/glebarez/sqlite`，不再要求本机安装 gcc。 |
| 前端开发服务 | 可用 `npm run dev` 启动 Vite，默认地址为 `http://127.0.0.1:3000`，并代理 `/api`、`/ws` 到后端 `9876` 端口。 |
| 前端类型检查 | `npm run check` 当前仍有已知 TypeScript 问题，主要集中在未使用的 `AuthGuard`、`User.email` 类型字段、以及缺失 `../../api/router`。 |
| 前端生产构建 | Vite 客户端构建可以完成，但 `npm run build` 的第二步会继续打包 `api/boot.ts`，当前仓库没有该文件，因此完整脚本会失败。临时只构建前端静态资源时使用 `npx vite build`。 |

## 技术栈

| 模块 | 技术 |
| --- | --- |
| 前端 | React 19、TypeScript、Vite 7、Tailwind CSS、Radix UI、React Router、Recharts、xterm |
| 后端 | Go 1.23、Gin、GORM、SQLite、JWT、gorilla/websocket、SSH |
| 数据库 | SQLite 文件，默认在系统临时目录的 `modelpower-data/modelpower.db`，也可以用 `MODELPOWER_DATA_DIR` 指定 |

## 运行环境版本

当前工程在下面这组版本中验证过：

| 工具 | 当前版本 | 说明 |
| --- | --- | --- |
| 操作系统 | Windows amd64 / PowerShell | 当前开发环境 |
| Node.js | `v20.19.0` | 前端开发服务、依赖安装、Vite 构建 |
| npm | `10.8.2` | 使用 `package-lock.json`，推荐用 `npm ci` 安装 |
| Go | `go1.23.12 windows/amd64` | 后端编译、运行、测试 |

项目声明和主要依赖版本：

| 模块 | 包/声明 | 版本 |
| --- | --- | --- |
| 前端 | `react` / `react-dom` | `^19.2.0` |
| 前端 | `typescript` | `~5.9.3` |
| 前端 | `vite` | `^7.2.4` |
| 前端 | `@vitejs/plugin-react` | `^5.1.1` |
| 前端 | `tailwindcss` | `^3.4.19` |
| 前端 | `lucide-react` | `^0.562.0` |
| 前端 | `react-router` | `^7.6.1` |
| 前端 | `recharts` | `^2.15.4` |
| 前端 | `xterm` | `^5.3.0` |
| 后端 | `go.mod` Go 版本 | `1.23` |
| 后端 | `github.com/gin-gonic/gin` | `v1.10.0` |
| 后端 | `gorm.io/gorm` | `v1.25.11` |
| 后端 | `github.com/glebarez/sqlite` | `v1.11.0` |
| 后端 | `github.com/golang-jwt/jwt/v5` | `v5.2.1` |
| 后端 | `github.com/gorilla/websocket` | `v1.5.3` |
| 后端 | `golang.org/x/crypto` | `v0.25.0` |

## 目录结构

```text
project/
  frontend/              # React/Vite 前端
    src/
      components/        # 页面和通用 UI 组件
      pages/             # 登录、首页、管理页等
      hooks/             # 登录、终端、GPU 监控相关 Hook
      services/          # REST API 封装
      data/              # 课程内容数据
    public/              # 课程图片和静态资源
    vite.config.ts       # Vite 端口、代理、别名、构建目录
    package.json

  backend/               # Go/Gin 后端
    config/              # SQLite 初始化
    handlers/            # HTTP 与 WebSocket 处理器
    middleware/          # 登录、管理员鉴权
    models/              # User、SSH 配置等模型
    monitor/             # SSH 监控采集
    utils/               # JWT、密码工具
    main.go
    go.mod

  README.md
```

## 本地开发

建议开两个 PowerShell 窗口，分别启动后端和前端。

### 1. 启动后端

```powershell
cd D:\project\大模型学习课程\project\project\backend

# 当前环境默认 Go cache 可能不可写，建议使用项目内缓存目录。
New-Item -ItemType Directory -Force -Path .gocache | Out-Null
$env:GOCACHE = (Resolve-Path .gocache).Path

# 可选：把 SQLite 数据放在项目目录，便于排查和清理。
$env:MODELPOWER_DATA_DIR = (New-Item -ItemType Directory -Force -Path .data).FullName

go run .
```

后端默认监听 `http://127.0.0.1:9876`。启动时会自动迁移数据库，并在没有管理员账号时创建默认管理员：

| 角色 | 手机号 | 密码 |
| --- | --- | --- |
| 管理员 | `13800000000` | `admin123` |

可以用下面的请求快速确认服务已启动。未登录时返回 `401` 是正常结果，说明路由和鉴权中间件已经工作。

```powershell
Invoke-WebRequest http://127.0.0.1:9876/api/auth/me
```

### 2. 启动前端

```powershell
cd D:\project\大模型学习课程\project\project\frontend
npm ci
npm run dev
```

前端默认监听 `http://127.0.0.1:3000`。`vite.config.ts` 中已经配置：

```ts
server: {
  host: "0.0.0.0",
  port: 3000,
  proxy: {
    "/api": "http://localhost:9876",
    "/ws": { target: "ws://localhost:9876", ws: true },
  },
}
```

## 常用命令

### 后端

```powershell
cd backend
New-Item -ItemType Directory -Force -Path .gocache | Out-Null
$env:GOCACHE = (Resolve-Path .gocache).Path

go test ./...
go build -o server.exe .
go run .
```

### 前端

```powershell
cd frontend
npm ci
npm run dev
npx vite build
npm run check
```

说明：

- `npx vite build` 只构建前端静态资源，输出到 `frontend/dist/public`。
- `npm run build` 当前会先完成 Vite 构建，再尝试打包不存在的 `api/boot.ts`，因此会失败。后续可以删除这段服务端打包步骤，或补齐对应的 Node/Hono 服务端入口。
- `npm run check` 当前暴露的是前端类型层面的遗留问题，不影响 Vite 开发服务器启动。

## 核心功能

| 功能 | 说明 |
| --- | --- |
| 用户注册和登录 | 手机号、姓名、身份证号注册，JWT 登录态 |
| 管理员审核 | 管理员可以审核用户注册状态 |
| SSH 配置管理 | 保存、读取、删除用户 SSH 连接配置 |
| Web SSH 终端 | 通过后端 WebSocket 代理连接学生 GPU 服务器 |
| GPU 训练监控 | 后端通过 SSH 在学生服务器执行采集命令，并推送监控数据 |
| MiniMind 课程展示 | 前端展示 5 天大模型实训课程内容 |
| 课程代码复制 | 前端提供课程命令和代码复制入口 |

## 数据和端口

| 项目 | 默认值 |
| --- | --- |
| 前端开发端口 | `3000` |
| 后端端口 | `9876`，可用 `PORT` 环境变量覆盖 |
| SQLite 数据目录 | `MODELPOWER_DATA_DIR`，未设置时使用系统临时目录下的 `modelpower-data` |
| 前端 API 基址 | 相对路径 `/api` |
| WebSocket 路径 | `/ws/ssh`、`/ws/monitor` |

GPU 监控数据不是采集后端机器本身，而是后端根据用户保存的 SSH 配置连接学生 GPU 服务器，再执行 `nvidia-smi`、`/proc/stat`、`/proc/meminfo` 等命令采集。

## 静态部署提示

当前更推荐本地开发时使用 Vite 代理。若要让 Go 后端同时托管前端静态文件，需要先只构建前端客户端：

```powershell
cd frontend
npx vite build
```

然后把 `frontend/dist/public` 内的文件复制到后端运行目录下的 `dist`：

```powershell
New-Item -ItemType Directory -Force -Path ..\backend\dist | Out-Null
Copy-Item -Recurse -Force .\dist\public\* ..\backend\dist\
```

后端代码会从 `./dist/index.html` 和 `./dist/assets` 提供静态文件。

## 常见问题

### Go 构建时提示默认缓存目录 Access is denied

在当前 Windows 环境中，默认 Go cache 目录可能不可写。先把 `GOCACHE` 指到项目内：

```powershell
New-Item -ItemType Directory -Force -Path .gocache | Out-Null
$env:GOCACHE = (Resolve-Path .gocache).Path
```

### Go 构建时提示 gcc 不存在

当前后端已经使用 `github.com/glebarez/sqlite`，正常不再依赖 gcc。如果仍出现相关错误，优先确认依赖是否更新到当前 `go.mod`，再执行：

```powershell
go mod tidy
```

### 前端启动时报 `Cannot find module 'js-tokens'` 或类似依赖缺失

这通常是 `node_modules` 损坏。先关闭正在运行的 Vite、Node、esbuild 进程，再重新安装：

```powershell
cd frontend
npm ci
```

### `npm run build` 为什么失败

当前脚本是：

```text
vite build && esbuild api/boot.ts ...
```

仓库里没有 `frontend/api/boot.ts`，所以 Vite 已经成功构建前端客户端后，第二步会失败。只需要静态前端产物时使用 `npx vite build`。

### `npm run check` 为什么失败

当前主要是前端类型和遗留服务端入口问题：

- `src/App.tsx` 中 `AuthGuard` 未使用。
- `src/components/AuthLayout.tsx` 使用了 `User.email`，但当前用户类型没有该字段。
- `src/providers/trpc.tsx` 引用了不存在的 `../../api/router`。

这些问题需要单独整理，不是后端启动或 Vite 开发服务的阻塞项。
