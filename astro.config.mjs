import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { defineConfig } from 'astro/config'
import sitemap from '@astrojs/sitemap'
import remarkMath from 'remark-math'
import rehypeKatex from 'rehype-katex'

// GitHub Pages maps /<dir>/ to public/<dir>/index.html and 301s /<dir> -> /<dir>/,
// but Astro dev 404s both: directory URLs miss the route table, and astro:server's post
// hook unshifts trailingSlashMiddleware above user middleware to 404 non-slash URLs.
// A 'post' plugin's post hook runs after astro:server's, so unshifting here lands at index 0.
const publicDir = fileURLToPath(new URL('./public', import.meta.url))
const publicDirectoryIndex = {
  name: 'public-dev-directory-index',
  enforce: 'post',
  configureServer(server) {
    return () => {
      server.middlewares.stack.unshift({
        route: '',
        handle(req, res, next) {
          if (!req.url) return next()
          const pathname = decodeURIComponent(req.url.split('?')[0])
          const trimmed = pathname.replace(/\/+$/, '').slice(1)
          if (!/^(?:resume|papers|play\/[a-z0-9_-]+)$/i.test(trimmed)) return next()
          if (!fs.existsSync(path.join(publicDir, trimmed, 'index.html'))) return next()
          if (pathname !== `/${trimmed}/`) {
            res.statusCode = 301
            res.setHeader('Location', `/${trimmed}/${req.url.includes('?') ? `?${req.url.split('?').slice(1).join('?')}` : ''}`)
            res.end()
            return
          }
          res.statusCode = 200
          res.setHeader('Content-Type', 'text/html; charset=utf-8')
          res.end(fs.readFileSync(path.join(publicDir, trimmed, 'index.html')))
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
    plugins: [publicDirectoryIndex],
    worker: {
      format: 'es'
    },
    build: {
      assetsInlineLimit: 2048
    }
  }
})
