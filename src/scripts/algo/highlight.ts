import type { Lang } from '../../lib/algo/types'

export function escapeHtml(value: unknown): string {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

const CPP_KEYWORDS = new Set([
  'if', 'else', 'for', 'while', 'do', 'return', 'break', 'continue', 'switch', 'case', 'default',
  'class', 'struct', 'public', 'private', 'protected', 'const', 'constexpr', 'static', 'virtual',
  'new', 'delete', 'true', 'false', 'nullptr', 'using', 'namespace', 'template', 'typename', 'auto',
  'int', 'long', 'short', 'double', 'float', 'char', 'bool', 'void', 'unsigned', 'size_t', 'string'
])

const CPP_TYPES = new Set([
  'vector', 'queue', 'stack', 'deque', 'priority_queue', 'unordered_map', 'unordered_set', 'map',
  'set', 'pair', 'tuple', 'string', 'Node', 'TreeNode', 'ListNode', 'Solution', 'MinStack'
])

const PY_KEYWORDS = new Set([
  'if', 'elif', 'else', 'for', 'while', 'return', 'break', 'continue', 'pass', 'def', 'class',
  'import', 'from', 'as', 'in', 'is', 'not', 'and', 'or', 'True', 'False', 'None', 'lambda',
  'with', 'try', 'except', 'finally', 'raise', 'yield', 'global', 'nonlocal', 'del', 'assert'
])

const PY_BUILTINS = new Set([
  'int', 'str', 'float', 'list', 'dict', 'set', 'tuple', 'bool', 'len', 'range', 'enumerate', 'zip',
  'sorted', 'reversed', 'min', 'max', 'sum', 'abs', 'print', 'input', 'ord', 'chr', 'all', 'any'
])

export function highlightLine(line: string, lang: Lang): string {
  let out = ''
  let i = 0
  while (i < line.length) {
    if (lang === 'cpp' && line.startsWith('//', i)) {
      out += `<span class="tok-com">${escapeHtml(line.slice(i))}</span>`
      break
    }
    if (lang === 'py' && line[i] === '#') {
      out += `<span class="tok-com">${escapeHtml(line.slice(i))}</span>`
      break
    }
    if (lang === 'cpp' && line.slice(i).match(/^\s*#include/)) {
      const m = line.slice(i).match(/^\s*#include\s*(?:<[^>]+>|"[^"]+")?/)
      if (m) {
        out += `<span class="tok-pre">${escapeHtml(m[0])}</span>`
        i += m[0].length
        continue
      }
    }
    const ch = line[i]
    if (ch === '"' || ch === "'") {
      let j = i + 1
      while (j < line.length && line[j] !== ch) {
        if (line[j] === '\\') j++
        j++
      }
      j = Math.min(line.length, j + 1)
      out += `<span class="tok-str">${escapeHtml(line.slice(i, j))}</span>`
      i = j
      continue
    }
    const num = line.slice(i).match(/^(?:\d+(?:\.\d+)?|0x[\da-fA-F]+)/)
    if (num && (i === 0 || !/[A-Za-z0-9_]/.test(line[i - 1]))) {
      out += `<span class="tok-num">${num[0]}</span>`
      i += num[0].length
      continue
    }
    const ident = line.slice(i).match(/^[A-Za-z_][A-Za-z0-9_]*/)
    if (ident) {
      const word = ident[0]
      const isCall = line.slice(i + word.length).trimStart().startsWith('(')
      let cls = ''
      if (lang === 'cpp' && CPP_KEYWORDS.has(word)) cls = 'tok-kw'
      else if (lang === 'py' && PY_KEYWORDS.has(word)) cls = 'tok-kw'
      else if (lang === 'cpp' && CPP_TYPES.has(word)) cls = 'tok-type'
      else if (lang === 'py' && PY_BUILTINS.has(word)) cls = 'tok-type'
      else if (isCall) cls = 'tok-fn'
      out += cls ? `<span class="${cls}">${word}</span>` : escapeHtml(word)
      i += word.length
      continue
    }
    out += escapeHtml(ch)
    i++
  }
  return out || '&nbsp;'
}
