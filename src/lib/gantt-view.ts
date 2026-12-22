import type { CompetitionItem } from '../types/competition'
import { beijingYmd, computeStatus, nextDeadlineInfo, trackLabel } from './competitions'

function esc(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
}

export function renderGanttHtml(items: CompetitionItem[], rangeDays: number, nowMs: number): string {
  const todayStr = beijingYmd(new Date(nowMs))
  const t0 = Date.parse(`${todayStr}T00:00:00+08:00`)
  const t1 = t0 + rangeDays * 86400000
  const span = t1 - t0
  const pct = (ms: number) => Math.min(100, Math.max(0, ((ms - t0) / span) * 100))

  const active = items
    .filter((it) => computeStatus(it, nowMs) !== 'ended')
    .filter((it) => {
      const s = it.startAt ? Date.parse(it.startAt) : t0
      const e = it.endAt ? Date.parse(it.endAt) : Date.parse(it.signupDeadline || '') || t0 + 30 * 86400000
      return e >= t0 && s <= t1
    })
    .sort((a, b) => {
      const na = nextDeadlineInfo(a, nowMs)?.ts || Infinity
      const nb = nextDeadlineInfo(b, nowMs)?.ts || Infinity
      return na - nb
    })
    .slice(0, 24)

  // axis ticks every ~ week
  const stepDays = rangeDays <= 45 ? 5 : rangeDays <= 90 ? 10 : 20
  let ticks = ''
  const tickPcts: number[] = []
  for (let d = 0; d <= rangeDays; d += stepDays) {
    const t = t0 + d * 86400000
    const m = new Date(t + 8 * 3600000).getUTCMonth() + 1
    const day = new Date(t + 8 * 3600000).getUTCDate()
    tickPcts.push(pct(t))
    ticks += `<span class="gantt-tick mono" style="left:${pct(t)}%"><i></i>${String(m).padStart(2, '0')}.${String(day).padStart(2, '0')}</span>`
  }

  if (!active.length) {
    return `<div class="gantt-empty"><p class="display">当前筛选条件下，这个时间窗内没有进行中的赛程。</p><p>试着放宽时间窗（90 / 180 天）或清除筛选条件。</p></div>`
  }

  const rows = active.map((item) => {
    const s = item.startAt ? Date.parse(item.startAt) : item.signupStartAt ? Date.parse(item.signupStartAt) : t0
    const e = item.endAt ? Date.parse(item.endAt) : item.signupDeadline ? Date.parse(item.signupDeadline) : t1
    const regS = item.signupStartAt ? Date.parse(item.signupStartAt) : s
    const regE = item.signupDeadline ? Date.parse(item.signupDeadline) : NaN
    const l = pct(Math.max(s, t0))
    const r = pct(Math.min(e, t1))
    const w = Math.max(1.4, r - l)
    const hasRegBand = Number.isFinite(regE) && regE > t0 && regS < t1
    const bandL = hasRegBand ? pct(Math.max(regS, t0, s)) : 0
    const bandW = hasRegBand ? Math.max(0.8, Math.min(100, pct(regE)) - bandL) : 0
    const regMark = Number.isFinite(regE) && regE >= t0 && regE <= t1
    const status = computeStatus(item, nowMs)
    const shortTitle = item.title.length > 22 ? `${item.title.slice(0, 22)}…` : item.title
    const sub = `${item.endAt ? item.endAt.slice(5, 10).replace('-', '.') : '—'} 结束 · ${trackLabel(item.tracks[0] || 'general')}`

    return `<div class="gantt-row" data-gantt-row="${item.slug}">
      <div class="gantt-row__label">
        <a href="/competitions/${item.slug}/" title="${esc(item.title)}">${esc(shortTitle)}</a>
        <span class="mono">${esc(sub)}</span>
      </div>
      <div class="gantt-row__track">
        <div class="gantt-bar ${status === 'registration' ? 'is-reg' : 'is-run'}" style="left:${f1(l)}%;width:${f1(w)}%" title="${esc(item.title)}"></div>
        ${hasRegBand ? `<div class="gantt-band" style="left:${f1(bandL)}%;width:${f1(bandW)}%" title="报名窗口"></div>` : ''}
        ${regMark ? `<span class="gantt-mark gantt-mark--signup" style="left:${f1(pct(regE))}%" title="报名截止 ${esc(item.signupDeadline!.slice(0, 10))}"></span>` : ''}
        ${e >= t0 && e <= t1 ? `<span class="gantt-mark gantt-mark--end" style="left:${f1(pct(e))}%" title="比赛结束"></span>` : ''}
      </div>
    </div>`
  }).join('')

  return `<div class="gantt-inner">
    <div class="gantt-axis">
      <div class="gantt-axis__label mono">TIMELINE · 未来 ${rangeDays} 天</div>
      <div class="gantt-axis__track">${ticks}</div>
    </div>
    <div class="gantt-body">
      ${tickPcts.map((p) => `<i class="gantt-vline" style="left:calc(272px + (100% - 272px) * ${(p / 100).toFixed(4)})"></i>`).join('')}
      <div class="gantt-today-line" style="left:272px" data-today-line><span class="mono">今天 ${todayStr.slice(5).replace('-', '.')}</span></div>
      ${rows}
    </div>
  </div>`
}

function f1(n: number): string {
  return (Math.round(n * 10) / 10).toString()
}
