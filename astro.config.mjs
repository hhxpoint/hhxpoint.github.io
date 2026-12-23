import fs from 'node:fs'
import { fileURLToPath } from 'node:url'
import { defineConfig } from 'astro/config'
import sitemap from '@astrojs/sitemap'
import remarkMath from 'remark-math'
import rehypeKatex from 'rehype-katex'

// GitHub Pages serves public/resume/index.html for /resume/, but Astro dev resolves
// directory URLs through its route table first and 404s. Serve it in dev only, before routing.
const resumeIndexFile = fileURLToPath(new URL('./public/resume/index.html', import.meta.url))
const resumeDirectoryIndex = {
  name: 'resume-dev-directory-index',
  enforce: 'pre',
  configureServer(server) {
    server.middlewares.use((req, res, next) => {
      if (!req.url) return next()
      const pathname = req.url.split('?')[0]
      if ((pathname === '/resume' || pathname === '/resume/') && fs.existsSync(resumeIndexFile)) {
        res.statusCode = 200
        res.setHeader('Content-Type', 'text/html; charset=utf-8')
        res.end(fs.readFileSync(resumeIndexFile))
        return
      }
      next()
    })
  }
}

export default defineConfig({
  site: 'https://hhxpoint.github.io',
  output: 'static',
  trailingSlash: 'always',
  integrations: [
    sitemap({
      filter: (page) => !page.includes('/404') && !page.includes('/og/')
    })
  ],
  markdown: {
    remarkPlugins: [remarkMath],
    rehypePlugins: [[rehypeKatex, { strict: false, throwOnError: false }]],
    shikiConfig: {
      theme: 'github-dark-default',
      wrap: true
    }
  },
  vite: {
    plugins: [resumeDirectoryIndex],
    build: {
      assetsInlineLimit: 2048
    }
  }
})
