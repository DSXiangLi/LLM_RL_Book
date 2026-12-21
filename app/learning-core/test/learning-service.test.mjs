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

test('service exposes tree status and no longer exposes Wiki', async () => {
  const { root, service } = await makeService()
  try {
    const status = await service.status()
    assert.equal(status.ok, true)
    assert.equal(status.concepts, 0)
    assert.equal(status.papers, 0)
    assert.equal(status.edges, 0)
    assert.equal(status.pages, undefined)
    assert.equal(typeof service.writePage, 'undefined')
    const tree = await service.getTree()
    assert.deepEqual(tree.tree.nodes, [])
    assert.equal(tree.stats.pending, 0)
    assert.equal(tree.chapters.length >= 2, true)
    assert.equal(tree.chapters.find((item) => item.id === 'ch01').hasBlocks, true)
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
