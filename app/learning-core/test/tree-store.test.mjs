import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtemp, readFile, readdir, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { TreeStore, edgeKey } from '../src/tree-store.mjs'

async function makeStore(snapshotLimit = 20) {
  const root = await mkdtemp(path.join(tmpdir(), 'tree-store-'))
  const store = new TreeStore(root, {
    topic: 'LLM RL',
    now: () => new Date(Date.UTC(2026, 11, 21, 7, 0, 0)),
    snapshotLimit,
  })
  await store.init()
  return { root, store }
}

test('tree store initializes files and advances revision', async () => {
  const { root, store } = await makeStore()
  try {
    const initial = await store.readTree()
    assert.equal(initial.schema, 1)
    assert.equal(initial.revision, 0)
    assert.deepEqual(initial.nodes, [])
    const { treeChanged, tree } = await store.mutate((draft) => {
      draft.nodes.push({ id: 'concept:sft', type: 'concept', status: 'proposed', title: 'SFT' })
    })
    assert.equal(treeChanged, true)
    assert.equal(tree.revision, 1)
    assert.equal(JSON.parse(await readFile(store.treePath, 'utf8')).nodes.length, 1)
  } finally {
    await rm(root, { recursive: true, force: true })
  }
})

test('tree store snapshots, keeps the newest N, and serializes concurrent mutations', async () => {
  const { root, store } = await makeStore(3)
  try {
    await Promise.all(Array.from({ length: 6 }, (_, index) => store.mutate((tree) => {
      tree.nodes.push({ id: `concept:c${index}`, type: 'concept', status: 'proposed' })
    })))
    const tree = await store.readTree()
    assert.equal(tree.nodes.length, 6)
    assert.equal(tree.revision, 6)
    const snapshots = (await readdir(store.historyDir)).filter((name) => name.endsWith('.json'))
    assert.equal(snapshots.length, 3)
  } finally {
    await rm(root, { recursive: true, force: true })
  }
})

test('tree store writes extraction and log without touching tree revision', async () => {
  const { root, store } = await makeStore()
  try {
    const before = (await store.readTree()).revision
    const { treeChanged, extractionChanged } = await store.mutate((tree, extraction) => {
      extraction.chapters.ch01 = { throughBlockId: 'ch01.b010', contentHash: 'h', lastError: null }
    })
    assert.equal(treeChanged, false)
    assert.equal(extractionChanged, true)
    assert.equal((await store.readTree()).revision, before)
    await store.appendLog({ action: 'extract', chapterId: 'ch01' })
    const log = await readFile(store.logPath, 'utf8')
    assert.match(log, /"action":"extract"/)
  } finally {
    await rm(root, { recursive: true, force: true })
  }
})

test('edgeKey canonicalizes contrast edges', () => {
  assert.equal(edgeKey('concept:b', 'contrast', 'concept:a'), 'concept:a|contrast|concept:b')
  assert.equal(edgeKey('concept:a', 'prerequisite', 'concept:b'), 'concept:a|prerequisite|concept:b')
})

test('tree store recovers from a corrupted extraction file', async () => {
  const { root, store } = await makeStore()
  try {
    await writeFile(store.extractionPath, '{broken', 'utf8')
    const extraction = await store.readExtraction()
    assert.deepEqual(extraction, { chapters: {} })
  } finally {
    await rm(root, { recursive: true, force: true })
  }
})
