import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { LearningService } from '../src/learning-service.mjs'

async function makeService() {
  const root = await mkdtemp(path.join(tmpdir(), 'learning-'))
  const service = new LearningService({
    root,
    topic: 'LLM RL',
    now: () => new Date(Date.UTC(2026, 11, 14, 12, 0, 0)),
  })
  await service.init()
  return { root, service }
}

const PAGE = `# 政策梯度

> 一句话：演示页。

## 我的理解

我的想法。

## 来源

- ch04.4.2.p1
`

test('service exposes status, pages and writes', async () => {
  const { root, service } = await makeService()
  try {
    const status = await service.status()
    assert.equal(status.ok, true)
    assert.equal(status.pages, 0)
    const written = await service.writePage('policy-gradient', PAGE, { reason: 'test' })
    assert.equal(written.page.title, '政策梯度')
    const list = await service.listPages()
    assert.equal(list.pages.length, 1)
    const index = await service.readIndex()
    assert.match(index.markdown, /政策梯度/)
  } finally {
    service.close()
    await rm(root, { recursive: true, force: true })
  }
})

test('service validates review items and grades', async () => {
  const { root, service } = await makeService()
  try {
    const added = await service.addReviewItems([{
      pageSlug: 'policy-gradient',
      question: '为什么 log 概率能接回梯度？',
      expectedPoints: ['log 技巧', '采样解耦'],
      sourceBlockIds: ['ch04.4.2.p1'],
    }])
    assert.equal(added.ids.length, 1)
    const graded = await service.grade(added.ids[0], 5, '说清了')
    assert.equal(graded.item.intervalDays, 1)
    assert.equal(service.review.stats().attempts, 1)
  } finally {
    service.close()
    await rm(root, { recursive: true, force: true })
  }
})

test('reading a chapter does not complete it; explicit completion is idempotent', async () => {
  const { root, service } = await makeService()
  try {
    await service.readChapter('ch01')
    assert.equal(Boolean(service.review.getChapterRead('ch01')), false)
    await service.markChapterRead('ch01')
    assert.equal(Boolean(service.review.getChapterRead('ch01')), true)
    const again = await service.markChapterRead('ch01')
    assert.equal(again.read, true)
    await assert.rejects(() => service.markChapterRead('missing'), /章节不存在/)
  } finally {
    service.close()
    await rm(root, { recursive: true, force: true })
  }
})
