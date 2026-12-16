import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { ReviewStore, ReviewError, validateItem } from '../src/review-store.mjs'

async function tempStore() {
  const root = await mkdtemp(path.join(tmpdir(), 'review-'))
  let now = Date.UTC(2026, 11, 14, 12, 0, 0)
  const store = new ReviewStore(path.join(root, 'review.db'), { now: () => now })
  return {
    root,
    store,
    setNow: (value) => { now = value },
    advance: (ms) => { now += ms },
  }
}

const ITEM = {
  pageSlug: 'policy-gradient',
  question: '为什么策略梯度可以直接对 log 概率求导？',
  expectedPoints: ['log 技巧', '采样与参数解耦', '期望下的梯度'],
  sourceBlockIds: ['ch04.4.2.p1', 'ch04.4.3.p2'],
  reason: '你还没有回顾记录',
  type: 'why',
}

test('addItems validates and returns ids', async () => {
  const { root, store } = await tempStore()
  try {
    const ids = store.addItems([ITEM])
    assert.equal(ids.length, 1)
    assert.match(ids[0], /^r_/)
    assert.equal(store.stats().total, 1)
  } finally {
    store.close()
    await rm(root, { recursive: true, force: true })
  }
})

test('rejects items without expected points or sources', async () => {
  assert.throws(() => validateItem({ ...ITEM, expectedPoints: ['only one'] }), (err) => err instanceof ReviewError && err.code === 'invalid-points')
  assert.throws(() => validateItem({ ...ITEM, sourceBlockIds: [] }), (err) => err instanceof ReviewError && err.code === 'invalid-sources')
  assert.throws(() => validateItem({ ...ITEM, pageSlug: '../x' }), (err) => err instanceof ReviewError && err.code === 'invalid-page')
})

test('due returns items in priority order and respects limit', async () => {
  const { root, store, advance } = await tempStore()
  try {
    const ids = store.addItems([{ ...ITEM, question: 'A' }, { ...ITEM, question: 'B' }, { ...ITEM, question: 'C' }])
    store.grade({ itemId: ids[2], grade: 0, answer: '没答上来' })
    advance(3 * 86400000)
    const due = store.due({ limit: 2 })
    assert.equal(due.length, 2)
    assert.equal(due[0].question, 'C')
  } finally {
    store.close()
    await rm(root, { recursive: true, force: true })
  }
})

test('grade 0 resets interval and increments lapses', async () => {
  const { root, store, advance } = await tempStore()
  try {
    const [id] = store.addItems([ITEM])
    advance(2 * 86400000)
    const result = store.grade({ itemId: id, grade: 0, answer: '不知道' })
    assert.equal(result.intervalDays, 1)
    assert.equal(result.lapses, 1)
    assert.equal(result.state, 'learning')
    assert.equal(result.ease, 2.3)
    assert.equal(store.stats().attempts, 1)
  } finally {
    store.close()
    await rm(root, { recursive: true, force: true })
  }
})

test('grade 5 grows interval and ease', async () => {
  const { root, store } = await tempStore()
  try {
    const [id] = store.addItems([ITEM])
    const first = store.grade({ itemId: id, grade: 5, answer: '说清了' })
    assert.equal(first.intervalDays, 1)
    assert.equal(first.ease, 2.6)
    const second = store.grade({ itemId: id, grade: 5, answer: '又说清了' })
    assert.equal(second.intervalDays, 2.6)
    assert.equal(second.state, 'review')
  } finally {
    store.close()
    await rm(root, { recursive: true, force: true })
  }
})

test('suspended items are not due', async () => {
  const { root, store, advance } = await tempStore()
  try {
    const [id] = store.addItems([ITEM])
    store.setSuspended(id, true)
    advance(10 * 86400000)
    assert.equal(store.due().length, 0)
    assert.equal(store.getItem(id).state, 'suspended')
  } finally {
    store.close()
    await rm(root, { recursive: true, force: true })
  }
})

test('recentNotes returns newest notes first and respects limit', async () => {
  const { root, store, advance } = await tempStore()
  try {
    store.addNote({ chapterId: 'ch01', body: '第一条' })
    advance(1000)
    store.addNote({ chapterId: 'ch02', body: '第二条' })
    advance(1000)
    store.addNote({ chapterId: 'ch01', body: '第三条' })
    const recent = store.recentNotes(2)
    assert.equal(recent.length, 2)
    assert.equal(recent[0].body, '第三条')
    assert.equal(recent[1].body, '第二条')
    assert.equal(recent[0].chapterId, 'ch01')
  } finally {
    store.close()
    await rm(root, { recursive: true, force: true })
  }
})
