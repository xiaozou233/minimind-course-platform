# V2 启动脚本说明

V2 不覆盖原入口。可以使用下面的显式命令启动：

```powershell
cd "C:\Users\liuzy\Desktop\project\frontend"
npm.cmd run dev:v2
```

如果 `package.json` 中尚未包含脚本，也可以直接运行：

```powershell
npx vite --config vite.v2.config.mjs --configLoader runner
```

默认访问地址：

```text
http://127.0.0.1:3001/
```
