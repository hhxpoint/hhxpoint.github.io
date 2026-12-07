#!/usr/bin/env node
// 受限网络下用 gh api 可靠同步文件到 GitHub 仓库的模板。
// 用法：node sync-gh-files.mjs
// 按需修改 OWNER / REPO / BRANCH / FILES。
// 铁律：写完回读校验；代理/直连交替重试；SHA 分开读；base64 保留 padding；幂等防重复插入。

import { execFileSync } from 'node:child_process'
import fs from 'node:fs'

const OWNER = 'hhxpoint'
const REPO = 'hhxpoint.github.io'
const BRANCH = 'main'
const API = `repos/${OWNER}/${REPO}/contents`
const FILES = [
  // { rel: 'resume/src/foo.ts', local: 'C:/path/to/foo.ts', message: 'feat: update foo' }
]

function api(args, direct) {
  const env = direct
    ? { ...process.env, HTTPS_PROXY: '', HTTP_PROXY: '', https_proxy: '', http_proxy: '' }
    : process.env
  return execFileSync('gh', ['api', ...args], {
    encoding: 'utf8', env, stdio: ['ignore', 'pipe', 'pipe'], maxBuffer: 64 * 1024 * 1024
  })
}

function retry(fn, label, times = 24) {
  let last
  for (let i = 0; i < times; i++) {
    try { return fn(i % 2 === 0) } catch (e) { last = e }
  }
  throw new Error(`${label} 失败: ${last?.stderr || last?.message}`)
}

function readRemote(rel) {
  const content = retry((direct) => api([`${API}/${rel}`, '--jq', '.content'], direct), `读取 ${rel}`).trim()
  const sha = retry((direct) => api([`${API}/${rel}`, '--jq', '.sha'], direct), `读取 ${rel} sha`)
    .trim().replace(/"/g, '')
  return { body: Buffer.from(content, 'base64').toString('utf8'), sha }
}

function put(rel, content, sha, message) {
  const encoded = Buffer.from(content, 'utf8').toString('base64') // 保留 padding
  const args = ['--method', 'PUT', `${API}/${rel}`,
    '-f', `message=${message}`, '-f', `branch=${BRANCH}`, '-f', `content=${encoded}`]
  if (sha) args.push('-f', `sha=${sha}`)
  return retry((direct) => api(args, direct), `写入 ${rel}`)
}

// 安全修改：传 transform(body)->newBody；若返回原 body 则跳过（幂等）
function patch(rel, transform, message) {
  const { body, sha } = readRemote(rel)
  const updated = transform(body)
  if (updated === body) { console.log(`${rel}: 已是最新，跳过`); return }
  put(rel, updated, sha, message)
  console.log(`${rel}: 已更新`)
}

for (const file of FILES) {
  if (file.patch) {
    patch(file.rel, file.patch, file.message)
    continue
  }
  const content = fs.readFileSync(file.local, 'utf8')
  const { body, sha } = readRemote(file.rel)
  if (body === content) { console.log(`${file.rel}: 内容一致，跳过`); continue }
  put(file.rel, content, sha, file.message)
  console.log(`${file.rel}: 已同步`)
  // 回读校验（B1：不信任返回值）
  const verify = readRemote(file.rel)
  if (verify.body !== content) throw new Error(`${file.rel}: 回读校验失败`)
}

console.log('全部同步完成')
