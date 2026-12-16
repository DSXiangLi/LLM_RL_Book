import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtemp, readFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'
import {
  WikiStore,
  WikiError,
  describePage,
  preserveHumanSection,
  getSection,
} from '../src/wiki-store.mjs'

async function tempStore() {
  const root = await mkdtemp(path.join(tmpdir(), 'wiki-'))
  let tick = 0
  const store = new WikiStore(root, {
    topic: 'LLM RL',
    now: () => new Date(Date.UTC(2026, 11, 14, 12, 4, tick++)),
  })
  await store.init()
  return { root, store }
}

const PAGE = `# 策略梯度

> 一句话：把不可导的采样变成可导的 log 概率。

## 它解决什么问题

监督学习有标签，RL 只有奖励。

## 我的理解

策略梯度是对「产生动作的概率」求导。

## 来源

- ch04.4.2.p1 · §4.2 策略梯度定理
- ch04.4.3.p2 · §4.3 baseline
`

test('init creates AGENTS/index/log and pages dir', async () => {
  const { root, store } = await tempStore()
  try {
    const agents = await readFile(path.join(root, 'AGENTS.md'), 'utf8')
    assert.match(agents, /index\.md/)
    const index = await readFile(path.join(root, 'index.md'), 'utf8')
    assert.match(index, /LLM RL Wiki/)
    const status = await store.status()
    assert.equal(status.pages, 0)
  } finally {
    await rm(root, { recursive: true, force: true })
  }
})

test('writePage writes, snapshots and refreshes index/log', async () => {
  const { root, store } = await tempStore()
  try {
    await store.writePage('policy-gradient', PAGE, { reason: 'ingest' })
    const page = await store.readPage('policy-gradient')
    assert.equal(page.title, '策略梯度')
    assert.equal(page.sources, 2)
    assert.equal(page.type, 'concept')

    const index = await readFile(path.join(root, 'index.md'), 'utf8')
    assert.match(index, /\[策略梯度\]\(pages\/policy-gradient\.md\)/)
    assert.match(index, /sources: 2/)

    const log = await readFile(path.join(root, 'log.md'), 'utf8')
    assert.match(log, /wiki\.write \| outcome=applied/)
    assert.match(log, /page=policy-gradient/)

    // overwrite to create a snapshot
    const next = PAGE.replace('监督学习有标签，RL 只有奖励。', '监督学习有标签，RL 只有奖励，无法直接反传。')
    await store.writePage('policy-gradient', next, { reason: 'ingest' })
    const restored = await store.restorePage('policy-gradient')
    assert.match(restored.content, /监督学习有标签，RL 只有奖励。/)
    assert.match(restored.content, /resume|策略梯度/)
  } finally {
    await rm(root, { recursive: true, force: true })
  }
})

test('writePage preserves the human section when AI omits it', async () => {
  const { root, store } = await tempStore()
  try {
    await store.writePage('policy-gradient', PAGE)
    const aiPage = `# 策略梯度

> 一句话：更新后的定义。

## 它解决什么问题

新的解释。

## 来源

- ch04.4.2.p1 · §4.2 策略梯度定理
`
    const saved = await store.writePage('policy-gradient', aiPage, { reason: 'ingest' })
    assert.equal(saved.content.includes('策略梯度是对「产生动作的概率」求导。'), true)
    assert.match(saved.content, /## 我的理解/)
    assert.match(saved.content, /新的解释/)
  } finally {
    await rm(root, { recursive: true, force: true })
  }
})

test('writePage supports explicit human edits', async () => {
  const { root, store } = await tempStore()
  try {
    await store.writePage('policy-gradient', PAGE)
    const userPage = PAGE.replace('策略梯度是对「产生动作的概率」求导。', '用户改过的一句话。')
    const saved = await store.writePage('policy-gradient', userPage, { allowHumanEdit: true, actor: 'user' })
    assert.match(saved.content, /用户改过的一句话。/)
  } finally {
    await rm(root, { recursive: true, force: true })
  }
})

test('lint reports missing sources and orphans', async () => {
  const { root, store } = await tempStore()
  try {
    await store.writePage('a', '# A\n\n## 我的理解\n\n我的想法。\n\n## 来源\n\n')
    await store.writePage('b', '# B\n\n> 简介。\n\n## 我的理解\n\n想法。\n\n## 来源\n\n- ch01.1.1.p1\n')
    const report = await store.lint()
    assert.equal(report.pages, 2)
    assert.equal(report.issues.some((i) => i.kind === 'no-sources' && i.page === 'a'), true)
    assert.equal(report.issues.some((i) => i.kind === 'orphan'), true)
  } finally {
    await rm(root, { recursive: true, force: true })
  }
})

test('invalid slug is rejected', async () => {
  const { root, store } = await tempStore()
  try {
    await assert.rejects(() => store.readPage('../etc/passwd'), (err) => err instanceof WikiError && err.code === 'invalid-slug')
    await assert.rejects(() => store.writePage('Bad Slug', PAGE), (err) => err instanceof WikiError && err.code === 'invalid-slug')
  } finally {
    await rm(root, { recursive: true, force: true })
  }
})

test('describePage and preserveHumanSection helpers', () => {
  const info = describePage(PAGE)
  assert.equal(info.title, '策略梯度')
  assert.equal(info.sources, 2)
  assert.match(info.summary, /不可导的采样/)

  const oldPage = '## 我的理解\n\n旧的话。\n\n## 来源\n\n- ch01.1.p1\n'
  const next = '# 新页\n\n## 来源\n\n- ch02.2.p1\n'
  const merged = preserveHumanSection(oldPage, next)
  assert.match(merged, /旧的话。/)
  assert.equal(getSection(merged, '我的理解').body, '旧的话。')
})
