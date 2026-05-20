import path from "path"
const __dirname = import.meta.dirname
import react from "@vitejs/plugin-react"
import { defineConfig } from "vite"
import { inspectAttr } from 'kimi-plugin-inspect-react'

export default defineConfig({
  plugins: [inspectAttr(), react()],
  server: {
    host: "0.0.0.0",
    port: 3001,
    proxy: {
      '/api': 'http://localhost:9876',
      '/ws': { target: 'ws://localhost:9876', ws: true },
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
