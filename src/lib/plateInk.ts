export const INK = '#2a241b'
export const SOFT = '#5a4f40'
export const SEPIA = '#6e6250'
export const MUTED = '#857866'
export const RED = '#b73519'
export const PAPER = '#f5efe1'
export const HI = '#fbf7ee'
export const DEEP = '#efe7d4'
export const SIDE = '#e7decb'
export const CHAMBER = '#f7f2e7'

export const CN = "'Noto Serif SC', 'Source Han Serif SC', 'Songti SC', serif"
export const LA = "'Instrument Serif', Georgia, serif"
export const MONO = "'JetBrains Mono Variable', 'JetBrains Mono', Consolas, monospace"
export const RUBRIC = "'Ma Shan Zheng', 'Noto Serif SC', serif"

export const arrowHead = (fx: number, fy: number, tx: number, ty: number, s = 6.5): string => {
  const dx = tx - fx
  const dy = ty - fy
  const len = Math.hypot(dx, dy) || 1
  const ux = dx / len
  const uy = dy / len
  const bx = tx - ux * s
  const by = ty - uy * s
  const nx = -uy * s * 0.46
  const ny = ux * s * 0.46
  const f = (n: number) => n.toFixed(1)
  return `M${f(bx + nx)} ${f(by + ny)}L${f(tx)} ${f(ty)}L${f(bx - nx)} ${f(by - ny)}`
}

export const crossMark = (cx: number, cy: number, r = 7): string =>
  `M${cx - r} ${cy - r}L${cx + r} ${cy + r}M${cx - r} ${cy + r}L${cx + r} ${cy - r}`

export const ticksV = (
  x0: number,
  count: number,
  step: number,
  yTop: number,
  hShort: number,
  hLong: number,
  every: number
): string => {
  const parts: string[] = []
  for (let i = 0; i < count; i++) {
    const x = +(x0 + i * step).toFixed(2)
    const h = i % every === 0 ? hLong : hShort
    parts.push(`M${x} ${yTop}V${+(yTop + h).toFixed(2)}`)
  }
  return parts.join('')
}
