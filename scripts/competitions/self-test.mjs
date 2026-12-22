import test from 'node:test'
import assert from 'node:assert/strict'

import { computeStatus, nextDeadlineInfo } from './lib/status.mjs'
import { dedupeItems } from './lib/dedupe.mjs'
import { isValidCompetition, normalizeItem } from './lib/normalize.mjs'
import {
  fromBeijingDateTime,
  fromEnglishDate,
  isExcludedActivity,
  isHackathon,
  cleanContestTitle,
  normalizeUrl,
  parsePrize
} from './lib/util.mjs'

const DAY = 86400000
const NOW = Date.parse('2026-12-22T04:00:00.000Z')

test('status: distinguishes registration, ongoing, upcoming, ended', () => {
  const iso = (d) => new Date(NOW + d * DAY).toISOString()
  assert.equal(
    computeStatus({ startAt: iso(-5), signupDeadline: iso(3), endAt: iso(20) }, NOW),
    'registration'
  )
  assert.equal(
    computeStatus({ startAt: iso(-5), signupDeadline: iso(-2), endAt: iso(20) }, NOW),
    'ongoing'
  )
  assert.equal(
    computeStatus({ startAt: iso(10), signupStartAt: iso(5), signupDeadline: iso(8), endAt: iso(25) }, NOW),
    'upcoming'
  )
  assert.equal(
    computeStatus({ startAt: iso(-40), signupDeadline: iso(-30), endAt: iso(-1) }, NOW),
    'ended'
  )
})

test('status: signup open even before competition start date', () => {
  const iso = (d) => new Date(NOW + d * DAY).toISOString()
  assert.equal(
    computeStatus({ startAt: iso(10), signupDeadline: iso(5), endAt: iso(20) }, NOW),
    'registration'
  )
})

test('nextDeadlineInfo picks soonest future deadline', () => {
  const iso = (d) => new Date(NOW + d * DAY).toISOString()
  const info = nextDeadlineInfo(
    { signupDeadline: iso(2), endAt: iso(10) },
    NOW
  )
  assert.equal(info.kind, 'signup')
})

test('timezone conversions: Beijing string and English date', () => {
  assert.equal(fromBeijingDateTime('2027-02-15 23:59:59'), '2027-02-15T15:59:59.000Z')
  assert.equal(fromEnglishDate('15 Oct 2026'), '2026-10-15T23:59:59.000Z')
  assert.equal(fromEnglishDate('TBD'), undefined)
})

test('non-contest activity filtering and hackathon detection', () => {
  assert.equal(isExcludedActivity('AI PC Agent Skills 征文活动'), true)
  assert.equal(isExcludedActivity('2027 ROS冬季学校招生公告'), true)
  assert.equal(isExcludedActivity('QwenPaw 开发大赛'), false)
  assert.equal(isHackathon('知乎黑客松S3'), true)
  assert.equal(isHackathon('天池工程智能大赛'), false)
})

test('prize parsing handles CNY and USD with Chinese units', () => {
  assert.equal(parsePrize('总奖金池 ¥ 500,000').prizeCny, 500000)
  assert.equal(parsePrize('$50,000').prizeCny, 360000)
  assert.equal(parsePrize('10万美元').prizeCny, 720000)
  assert.equal(parsePrize('10万元').prizeCny, 100000)
})

test('url normalization strips tracking params and keeps identity', () => {
  assert.equal(
    normalizeUrl('https://www.Kaggle.com/competitions/abc/?ref=mlcontests&utm_source=x'),
    'https://kaggle.com/competitions/abc'
  )
})

test('dedupe merges cross-source duplicate events by URL', () => {
  const nowIso = new Date(NOW).toISOString()
  const a = normalizeItem(
    {
      title: 'Ariel Data Challenge 2026',
      url: 'https://www.kaggle.com/competitions/ariel-2026?ref=mlcontests',
      platform: 'Kaggle',
      platformKey: 'kaggle',
      sourceId: 'mlcontests:1',
      confidence: 'aggregator',
      endAt: new Date(NOW + 10 * DAY).toISOString()
    },
    nowIso
  )
  const b = normalizeItem(
    {
      title: 'Ariel Data Challenge 2026',
      url: 'https://kaggle.com/competitions/ariel-2026',
      platform: 'Kaggle',
      platformKey: 'kaggle',
      sourceId: 'kaggle:ariel-2026',
      confidence: 'official_api',
      endAt: new Date(NOW + 10 * DAY).toISOString(),
      summary: 'Official API summary with much more detail about the competition.'
    },
    nowIso
  )
  a.title = b.title
  a.url = b.url
  const merged = dedupeItems([a, b])
  assert.equal(merged.length, 1)
  assert.equal(merged[0].sourceIds.length, 2)
  assert.equal(merged[0].confidence, 'official_api')
})

test('isValidCompetition rejects expired, sentinel-2099 and non-URL entries', () => {
  const nowIso = new Date(NOW).toISOString()
  const base = { title: '测试算法大赛', url: 'https://example.com/race', endAt: new Date(NOW + 10 * DAY).toISOString() }
  assert.equal(isValidCompetition(normalizeItem({ ...base, sourceId: 't:1' }, nowIso), NOW), true)
  assert.equal(
    isValidCompetition(
      normalizeItem({ ...base, endAt: '2099-12-31T15:59:59.000Z', sourceId: 't:2' }, nowIso),
      NOW
    ),
    false
  )
  assert.equal(
    isValidCompetition(
      normalizeItem({ ...base, endAt: '2020-01-01T00:00:00.000Z', sourceId: 't:3' }, nowIso),
      NOW
    ),
    false
  )
})


test('title cleanup strips promo suffix and zero prize text', () => {
  assert.equal(cleanContestTitle('2026 高德空间智能开发者大赛正式开启！'), '2026 高德空间智能开发者大赛')
  assert.equal(cleanContestTitle('VentureD黑客松2027上海站正式开启招募！'), 'VentureD黑客松2027上海站')
  assert.equal(cleanContestTitle('2026CCL系列赛'), '2026CCL系列赛')
  const n = normalizeItem({ title: '测试正规赛', url: 'https://example.com/race-1', endAt: new Date(Date.now() + 5 * DAY).toISOString(), prizeText: '¥0' }, new Date(NOW).toISOString())
  assert.equal(n.prizeText, undefined)
})
