import sharp from 'sharp'
import path from 'node:path'
import fs from 'node:fs'

const root = process.cwd()
const ogOut = path.join(root, 'public/og/embodied.png')
const frameDir = path.join(root, 'public/embodied/frames')

const ep = JSON.parse(fs.readFileSync(path.join(root, 'public/embodied/episodes/obj-t0-mixed.json'), 'utf8'))
const mid = ep.steps[Math.floor(ep.step * 0.45)]
const agentImg = mid.f ? path.join(frameDir, mid.f[0]) : null
const wristImg = mid.f ? path.join(frameDir, mid.f[1]) : null

const W = 1200
const H = 630
const bgSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">
  <rect width="${W}" height="${H}" fill="#f5efe1"/>
  <rect x="24" y="24" width="${W - 48}" height="${H - 48}" fill="none" stroke="#2a241b" stroke-width="1.5"/>
  <rect x="29" y="29" width="${W - 58}" height="${H - 58}" fill="none" stroke="#2a241b" stroke-width="0.6" opacity="0.7"/>
  <circle cx="64" cy="74" r="5" fill="#b73519"/>
  <text x="80" y="79" font-family="monospace" font-size="13" letter-spacing="2.5" fill="#5a4f40">CODEX MOTUS · EMBODIED INTELLIGENCE</text>
  <text x="64" y="158" font-family="serif" font-size="48" font-weight="600" fill="#151512">让机械臂在纸页里被看懂</text>
  <text x="64" y="200" font-family="Georgia, serif" font-style="italic" font-size="24" fill="#6e6250">De manu et cogitatione · TurboVLA 0.2B</text>
  <line x1="64" y1="230" x2="704" y2="230" stroke="#2a241b" stroke-width="1"/>
  <text x="64" y="302" font-family="Georgia, serif" font-style="italic" font-size="58" fill="#b73519">4.34 ms</text>
  <text x="64" y="334" font-family="sans-serif" font-size="14" fill="#514c42">文本缓存 + CUDA Graph</text>
  <text x="386" y="302" font-family="Georgia, serif" font-style="italic" font-size="58" fill="#151512">97.05%</text>
  <text x="386" y="334" font-family="sans-serif" font-size="14" fill="#514c42">官方四套件均值 · 2000 回合</text>
  <text x="64" y="418" font-family="Georgia, serif" font-style="italic" font-size="46" fill="#151512">Δmax = 0.00</text>
  <text x="64" y="450" font-family="sans-serif" font-size="14" fill="#514c42">123 个优化块影子复核全部为零 · 同起点三回合轨迹逐位一致</text>
  <rect x="64" y="500" width="11" height="11" fill="#b73519"/>
  <text x="84" y="510" font-family="monospace" font-size="13" letter-spacing="1.2" fill="#514c42">7 组实录轨迹 · 延迟显微镜 · 40 任务档案</text>
  <text x="64" y="552" font-family="Georgia, serif" font-style="italic" font-size="20" fill="#857866">hhxpoint.github.io/embodied/</text>
  <rect x="740" y="94" width="392" height="442" fill="#efe7d4" stroke="#2a241b" stroke-width="1.2"/>
</svg>`

const fgSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">
  <rect x="740" y="94" width="392" height="442" fill="none" stroke="#2a241b" stroke-width="1.2"/>
  <line x1="936" y1="99" x2="936" y2="473" stroke="#2a241b" stroke-width="1"/>
  <text x="758" y="512" font-family="monospace" font-size="12" letter-spacing="1.5" fill="#5a4f40">LIBERO · OFFICIAL 40K</text>
  <text x="758" y="530" font-family="serif" font-size="12" fill="#6e6250">腕部相机与主视角 · 真实回合实录</text>
</svg>`

const composites = [{ input: Buffer.from(bgSvg), left: 0, top: 0 }]
if (agentImg && wristImg) {
  composites.push({ input: await sharp(agentImg).resize(187, 374, { fit: 'cover' }).png().toBuffer(), left: 745, top: 99 })
  composites.push({ input: await sharp(wristImg).resize(187, 374, { fit: 'cover' }).png().toBuffer(), left: 941, top: 99 })
}
composites.push({ input: Buffer.from(fgSvg), left: 0, top: 0 })

await sharp({ create: { width: W, height: H, channels: 3, background: '#f5efe1' } })
  .composite(composites)
  .png()
  .toFile(ogOut)
console.log('wrote', ogOut)
