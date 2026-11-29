import fs from 'node:fs/promises'
import path from 'node:path'

const root = process.cwd()
const publicDir = path.join(root, 'public')

const redirects = [
  ['2026/03/03/斯坦福cs336', '/writing/cs336-notes/'],
  ['2026/02/23/天梯赛', '/writing/ladder-string-simulation/'],
  ['2026/02/23/机器学习', '/writing/machine-learning-notes/'],
  ['2026/02/23/hello-world', '/writing/'],
  ['2024/02/24/模式识别核心：数理基础与公式完全解析', '/writing/pattern-recognition/'],
  ['archives', '/writing/'],
  ['categories', '/writing/'],
  ['tags', '/writing/'],
  ['chat', '/about/'],
  ['particle', '/'],
  ['oj', '/']
]

const escape = (value) =>
  value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;')

for (const [from, to] of redirects) {
  const dir = path.join(publicDir, from)
  await fs.mkdir(dir, { recursive: true })
  const absolute = `https://hhxpoint.github.io${to}`
  const html = `<!doctype html>
<html lang="zh-CN">
<head>
  <meta charset="utf-8">
  <meta name="robots" content="noindex">
  <meta http-equiv="refresh" content="0; url=${escape(to)}">
  <link rel="canonical" href="${absolute}">
  <title>页面已迁移 · 黄瀚轩</title>
  <script>location.replace(${JSON.stringify(to)})</script>
</head>
<body>
  <p>这一页已经迁移到 <a href="${escape(to)}">${escape(to)}</a>。</p>
</body>
</html>
`
  await fs.writeFile(path.join(dir, 'index.html'), html, 'utf8')
}

console.log(`redirects ready: ${redirects.length}`)
