type FilterMode = 'all' | 'windows' | 'linux'

const visiblePlatforms: Record<FilterMode, Set<string>> = {
  all: new Set(['web', 'windows', 'linux', 'verify-bat', 'checksum', 'source']),
  windows: new Set(['web', 'windows', 'verify-bat', 'checksum', 'source']),
  linux: new Set(['web', 'linux', 'checksum', 'source'])
}

const modeNames: Record<FilterMode, string> = {
  all: '全部交付项',
  windows: 'Windows 可用项',
  linux: 'Linux 可用项'
}

const applyFilter = (mode: FilterMode) => {
  const root = document.querySelector<HTMLElement>('[data-dl-catalogue]')
  if (!root) return
  const allowed = visiblePlatforms[mode] ?? visiblePlatforms.all

  root.querySelectorAll<HTMLElement>('[data-dl-filter]').forEach((btn) => {
    const pressed = btn.dataset.dlFilter === mode
    btn.setAttribute('aria-pressed', pressed ? 'true' : 'false')
  })

  let totalVisibleRows = 0
  root.querySelectorAll<HTMLElement>('.dlb-row').forEach((row) => {
    const plat = row.dataset.rowPlatform ?? ''
    const show = allowed.has(plat)
    row.hidden = !show
    if (show) totalVisibleRows += 1
  })

  root.querySelectorAll<HTMLElement>('.dlb-group').forEach((group) => {
    const rows = Array.from(group.querySelectorAll<HTMLElement>('.dlb-row'))
    const anyVisible = rows.some((row) => !row.hidden)
    group.hidden = !anyVisible
  })

  root.querySelectorAll<HTMLElement>('[data-dl-folio]').forEach((folio) => {
    const rows = Array.from(folio.querySelectorAll<HTMLElement>('.dlb-row'))
    const runnable = rows.filter(
      (row) => !row.hidden && (row.dataset.rowPlatform === 'web' || row.dataset.rowPlatform === 'windows' || row.dataset.rowPlatform === 'linux')
    )
    const note = folio.querySelector<HTMLElement>('[data-availability-note]')
    if (!note) return
    if (runnable.length === 0 && mode !== 'all') {
      const name = folio.dataset.dlName || '该作品'
      const onlyWin = folio.dataset.dlPlatforms === 'windows'
      const targetLabel = mode === 'linux' ? 'Linux' : 'Windows'
      note.textContent = onlyWin
        ? `当前筛选「${targetLabel}」下，${name}没有可运行的安装包（仅发布 Windows x64 构建）。安装包条目已隐藏，下方通用校验文件仅用于核对文件完整性、不能运行；源码请点上方「GitHub ↗」。`
        : `当前筛选「${targetLabel}」下，${name}没有对应的独立安装包。下方仅保留通用校验或源码条目供查阅。`
      note.hidden = false
    } else {
      note.hidden = true
      note.textContent = ''
    }
  })

  root.querySelectorAll<HTMLElement>('[data-dl-status]').forEach((el) => {
    el.textContent = `当前显示：${modeNames[mode]} · ${totalVisibleRows} 个条目`
  })
}

const initDownloads = () => {
  const root = document.querySelector<HTMLElement>('[data-dl-catalogue]')
  if (!root) return
  const activeBtn = root.querySelector<HTMLElement>('[data-dl-filter][aria-pressed="true"]')
  const initial = (activeBtn?.dataset.dlFilter as FilterMode | undefined) || 'all'
  applyFilter(initial)

  if (document.documentElement.dataset.dlFilterBound === 'true') return
  document.documentElement.dataset.dlFilterBound = 'true'

  document.addEventListener('click', (event) => {
    const target = event.target instanceof Element ? event.target : null
    const btn = target?.closest<HTMLElement>('[data-dl-filter]')
    if (!btn) return
    const mode = (btn.dataset.dlFilter || 'all') as FilterMode
    applyFilter(mode)
  })
}

initDownloads()
document.addEventListener('DOMContentLoaded', initDownloads)
document.addEventListener('astro:page-load', initDownloads)
