import path from "node:path"
import { fileURLToPath } from "node:url"
import fs from "node:fs/promises"
import react from "@vitejs/plugin-react"
import { defineConfig } from "vite"
import { inspectAttr } from "kimi-plugin-inspect-react"

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const v2IndexPath = path.resolve(__dirname, "index-v2.html")

function v2IndexPlugin() {
  return {
    name: "minimind-v2-index",
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        const url = req.url || "/"
        if (url === "/" || url.startsWith("/?") || url === "/index.html") {
          try {
            const template = await fs.readFile(v2IndexPath, "utf-8")
            const html = await server.transformIndexHtml(url, template)
            res.statusCode = 200
            res.setHeader("Content-Type", "text/html; charset=utf-8")
            res.end(html)
            return
          } catch (error) {
            next(error)
            return
          }
        }
        next()
      })
    },
    async closeBundle() {
      const outDir = path.resolve(__dirname, "dist-v2/public")
      await fs.copyFile(
        path.resolve(outDir, "index-v2.html"),
        path.resolve(outDir, "index.html"),
      )
    },
  }
}

export default defineConfig({
  plugins: [v2IndexPlugin(), inspectAttr(), react()],
  server: {
    host: "0.0.0.0",
    port: 3001,
    proxy: {
      "/api": "http://localhost:9876",
      "/ws": { target: "ws://localhost:9876", ws: true },
    },
  },
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
  build: {
    rollupOptions: {
      input: path.resolve(__dirname, "index-v2.html"),
    },
    outDir: path.resolve(__dirname, "dist-v2/public"),
    emptyOutDir: true,
  },
})
