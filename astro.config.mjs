import fs from 'node:fs'
import { fileURLToPath } from 'node:url'
import { defineConfig } from 'astro/config'
import sitemap from '@astrojs/sitemap'
import remarkMath from 'remark-math'
import rehypeKatex from 'rehype-katex'

// GitHub Pages maps /resume/ to public/resume/index.html and 301s /resume -> /resume/,
// but Astro dev 404s both: directory URLs miss the route table, and astro:server's post
// hook unshifts trailingSlashMiddleware above user middleware to 404 non-slash URLs.
// A 'post' plugin's post hook runs after astro:server's, so unshifting here lands at index 0.
const resumeIndexFile = fileURLToPath(new URL('./public/resume/index.html', import.meta.url))
const resumeDirectoryIndex = {
  name: 'resume-dev-directory-index',
  enforce: 'post',
  configureServer(server) {
    return () => {
      server.middlewares.stack.unshift({
        route: '',
        handle(req, res, next) {
          if (!req.url || !fs.existsSync(resumeIndexFile)) return next()
          const pathname = req.url.split('?')[0]
          if (pathname === '/resume/') {
            res.statusCode = 200
            res.setHeader('Content-Type', 'text/html; charset=utf-8')
            res.end(fs.readFileSync(resumeIndexFile))
            return
          }
          if (pathname === '/resume') {
            res.statusCode = 301
            res.setHeader('Location', '/resume/')
            res.end()
            return
          }
          next()
        }
      })
    }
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
