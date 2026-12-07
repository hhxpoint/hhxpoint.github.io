import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// 子应用挂载在主站 /resume/ 路径下；构建产物写入站点 public/resume，
// 由 Astro 的静态构建原样复制到 dist/resume，复用现有 Pages 工作流。
export default defineConfig({
  base: '/resume/',
  plugins: [react()],
  build: {
    outDir: '../public/resume',
    emptyOutDir: true,
    assetsDir: 'assets',
    cssCodeSplit: false,
    chunkSizeWarningLimit: 900
  }
})
