import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { existsSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { LearningService } from '../src/learning-service.mjs'

async function makeService(prepare) {
  const root = await mkdtemp(path.join(tmpdir(), 'tree-service-'))
  if (prepare) await prepare(root)
  const service = new LearningService({
    root,
    topic: 'LLM RL',
    referenceDir: null,
    now: () => new Date(Date.UTC(2026, 11, 21, 7, 0, 0)),
  })
  await service.init()
  return { root, service }
}

async function chapterBlocks(chapterId) {
  const file = path.join(process.cwd(), 'content/chapters', `${chapterId}.blocks.json`)
  return JSON.parse(await readFile(file, 'utf8'))
}

function promptIds(prompt) {
  return [...String(prompt).matchAll(/^\[(ch\d+\.b\d+)\]/gm)].map((match) => match[1])
}

function conceptAnswer({ id, title, definition = '一句话定义。', question = true }) {
  return async (prompt) => {
    const ids = promptIds(prompt)
    const blockId = ids.find(Boolean) || 'ch01.b001'
    return JSON.stringify({
      concepts: ids.length ? [{
        id,
        action: 'create',
        title,
        aliases: [],
        definition,
        occurrences: [{ blockId, role: 'definition' }],
      }] : [],
      edges: [],
      questions: question && ids.length ? [{
        target: { kind: 'concept', id },
        type: 'recall',
        question: `用自己的话解释 ${title}。`,
        expectedPoints: ['要点一', '要点二'],
        sourceBlockIds: [blockId],
        reason: '核心概念',
      }] : [],
    })
  }
}

test('reading section boundary grows proposed concepts; confirm enables the question for review', async () => {
  const { root, service } = await makeService()
  try {
    const blocks = await chapterBlocks('ch01')
    const boundary = blocks.blocks[20].id
    let calls = 0
    const llm = async (prompt, system) => {
      calls += 1
      assert.match(String(system), /知识树的编辑/)
      return conceptAnswer({ id: 'concept:sft', title: 'SFT' })(prompt)
    }
    const queued = await service.requestTreeIngest({ chapterId: 'ch01', throughBlockId: boundary, reason: 'section' }, llm)
    assert.equal(queued.queued, true)
    await service.waitForTree('ch01')
    assert.equal(calls, 1)
    let view = await service.getTree()
    assert.equal(view.stats.concepts, 1)
    assert.equal(view.stats.pending, 1)
    assert.equal(view.stats.pendingQuestions, 1)
    assert.equal(view.chapters.find((item) => item.id === 'ch01').throughBlockId, boundary)
    assert.equal(view.chapters.find((item) => item.id === 'ch01').lastError, null)

    // 还没确认时问题不进入复习队列。
    let due = await service.due(10)
    assert.equal(due.items.length, 0)

    // 同一片段重复触发不会重复抽取。
    await service.requestTreeIngest({ chapterId: 'ch01', throughBlockId: boundary, reason: 'section' }, llm)
    await service.waitForTree('ch01')
    assert.equal(calls, 1)

    const confirmed = await service.confirmTree({ kind: 'concept', id: 'concept:sft' })
    assert.deepEqual(confirmed.confirmedNodes, ['concept:sft'])
    assert.equal(confirmed.activatedQuestions.length, 1)
    view = await service.getTree()
    assert.equal(view.tree.nodes.find((node) => node.id === 'concept:sft').status, 'confirmed')
    assert.equal(view.tree.questions[0].status, 'active')
    assert.ok(view.tree.questions[0].reviewItemId)

    due = await service.due(10)
    assert.equal(due.items.length, 1)
    assert.equal(due.items[0].targetKind, 'concept')
    assert.equal(due.items[0].targetId, 'concept:sft')

    const itemId = due.items[0].id
    await service.grade(itemId, 0)
    const weak = service.review.weakTargets()
    assert.equal(weak.length, 1)
    assert.equal(weak[0].targetKind, 'concept')
    assert.equal(weak[0].targetId, 'concept:sft')
    await service.grade(itemId, 5)
    await service.grade(itemId, 5)
    assert.equal(service.review.weakTargets().length, 0, '两次连续答好回到稳定')
  } finally {
    service.close()
    await rm(root, { recursive: true, force: true })
  }
})

test('non-chapter-end boundary with fewer than two body blocks waits for a bigger slice', async () => {
  const { root, service } = await makeService()
  try {
    const blocks = await chapterBlocks('ch01')
    let calls = 0
    const llm = conceptAnswer({ id: 'concept:sft', title: 'SFT' })
    const wrapped = (prompt, system) => { calls += 1; return llm(prompt, system) }
    // b002 之前只有 b001 一块正文（quote），不足 2 块。
    await service.requestTreeIngest({ chapterId: 'ch01', throughBlockId: blocks.blocks[1].id, reason: 'section' }, wrapped)
    await service.waitForTree('ch01')
    assert.equal(calls, 0)
    let view = await service.getTree()
    assert.equal(view.chapters.find((item) => item.id === 'ch01').throughBlockId, null)

    // 下一个边界把前面的块一起带上。
    const later = blocks.blocks[3].id
    await service.requestTreeIngest({ chapterId: 'ch01', throughBlockId: later, reason: 'section' }, wrapped)
    await service.waitForTree('ch01')
    assert.equal(calls, 1)
    view = await service.getTree()
    assert.equal(view.chapters.find((item) => item.id === 'ch01').throughBlockId, later)
  } finally {
    service.close()
    await rm(root, { recursive: true, force: true })
  }
})

test('only one extraction per chapter runs at a time and the furthest boundary is kept', async () => {
  const { root, service } = await makeService()
  try {
    const blocks = await chapterBlocks('ch01')
    const boundaries = [blocks.blocks[40].id, blocks.blocks[70].id]
    const prompts = []
    let running = 0
    let maxRunning = 0
    const llm = async (prompt) => {
      running += 1
      maxRunning = Math.max(maxRunning, running)
      prompts.push(prompt)
      await new Promise((resolve) => setTimeout(resolve, 40))
      running -= 1
      return JSON.stringify({ concepts: [], edges: [], questions: [] })
    }
    await service.requestTreeIngest({ chapterId: 'ch01', throughBlockId: boundaries[0], reason: 'section' }, llm)
    await service.requestTreeIngest({ chapterId: 'ch01', throughBlockId: boundaries[1], reason: 'section' }, llm)
    await service.waitForTree('ch01')
    assert.equal(maxRunning, 1)
    assert.equal(prompts.length, 2)
    const view = await service.getTree()
    assert.equal(view.chapters.find((item) => item.id === 'ch01').throughBlockId, boundaries[1])
  } finally {
    service.close()
    await rm(root, { recursive: true, force: true })
  }
})

test('chapter 2 extraction can connect to confirmed chapter 1 concepts', async () => {
  const { root, service } = await makeService()
  try {
    const ch1 = await chapterBlocks('ch01')
    const ch2 = await chapterBlocks('ch02')
    const first = conceptAnswer({ id: 'concept:sft', title: 'SFT', question: false })
    await service.requestTreeIngest({ chapterId: 'ch01', throughBlockId: ch1.blocks[20].id, reason: 'section' }, first)
    await service.waitForTree('ch01')
    await service.confirmTree({ kind: 'concept', id: 'concept:sft' })

    const ch2PromptCalls = []
    const second = async (prompt) => {
      ch2PromptCalls.push(prompt)
      const ids = promptIds(prompt)
      const blockId = ids.find(Boolean)
      return JSON.stringify({
        concepts: [{
          id: 'concept:rlvr',
          action: 'create',
          title: 'RLVR',
          aliases: [],
          definition: '用可验证奖励做强化学习训练。',
          occurrences: [{ blockId, role: 'definition' }],
        }],
        edges: [{
          from: 'concept:sft',
          to: 'concept:rlvr',
          type: 'prerequisite',
          claim: 'SFT 提供了 RLVR 的起点策略。',
          evidence: [blockId],
        }],
        questions: [],
      })
    }
    await service.requestTreeIngest({ chapterId: 'ch02', throughBlockId: ch2.blocks[25].id, reason: 'section' }, second)
    await service.waitForTree('ch02')
    assert.match(ch2PromptCalls[0], /concept:sft/)
    const view = await service.getTree()
    const edge = view.tree.edges.find((item) => item.key === 'concept:sft|prerequisite|concept:rlvr')
    assert.ok(edge)
    assert.equal(edge.status, 'proposed')
    assert.equal(edge.evidence[0].chapterId, 'ch02')
  } finally {
    service.close()
    await rm(root, { recursive: true, force: true })
  }
})

test('rejected concept titles are suppressed in later extractions', async () => {
  const { root, service } = await makeService()
  try {
    const blocks = await chapterBlocks('ch01')
    const first = conceptAnswer({ id: 'concept:sft', title: 'SFT', question: false })
    await service.requestTreeIngest({ chapterId: 'ch01', throughBlockId: blocks.blocks[20].id, reason: 'section' }, first)
    await service.waitForTree('ch01')
    await service.rejectTree({ kind: 'concept', id: 'concept:sft' })

    const second = conceptAnswer({ id: 'concept:sft-again', title: 'SFT', question: false })
    await service.requestTreeIngest({ chapterId: 'ch01', throughBlockId: blocks.blocks[50].id, reason: 'section' }, second)
    await service.waitForTree('ch01')
    const view = await service.getTree()
    assert.equal(view.tree.nodes.filter((node) => node.type === 'concept' && node.status !== 'archived').length, 0)
    assert.equal(view.stats.concepts, 0)
    assert.equal(view.tree.nodes.find((node) => node.id === 'concept:sft').archivedReason, 'rejected')
  } finally {
    service.close()
    await rm(root, { recursive: true, force: true })
  }
})

test('content hash changes mark the chapter for reorganizing and force re-extracts from the start', async () => {
  const { root, service } = await makeService()
  try {
    const blocks = await chapterBlocks('ch01')
    const prompts = []
    const llm = async (prompt) => {
      prompts.push(prompt)
      return JSON.stringify({ concepts: [], edges: [], questions: [] })
    }
    await service.requestTreeIngest({ chapterId: 'ch01', throughBlockId: blocks.blocks[20].id, reason: 'section' }, llm)
    await service.waitForTree('ch01')
    await service.tree.mutate((tree, extraction) => {
      extraction.chapters.ch01.contentHash = 'old-hash'
    })
    let view = await service.getTree()
    assert.equal(view.chapters.find((item) => item.id === 'ch01').needsReorg, true)

    await service.requestTreeIngest({ chapterId: 'ch01', throughBlockId: blocks.blocks[50].id, reason: 'section' }, llm)
    await service.waitForTree('ch01')
    assert.ok(prompts[1].includes(`[${blocks.blocks[0].id}]`), 're-extraction starts from the first block after a source update')
    view = await service.getTree()
    assert.equal(view.chapters.find((item) => item.id === 'ch01').needsReorg, false)
  } finally {
    service.close()
    await rm(root, { recursive: true, force: true })
  }
})

test('force reorganize resets the waterline while keeping confirmed concepts; sources are marked stale', async () => {
  const { root, service } = await makeService()
  try {
    const blocks = await chapterBlocks('ch01')
    const first = conceptAnswer({ id: 'concept:sft', title: 'SFT', question: false })
    await service.requestTreeIngest({ chapterId: 'ch01', throughBlockId: blocks.blocks[20].id, reason: 'section' }, first)
    await service.waitForTree('ch01')
    await service.confirmTree({ kind: 'concept', id: 'concept:sft' })

    let view = await service.getTree()
    assert.equal(view.tree.nodes.find((node) => node.id === 'concept:sft').sources[0].stale, false)
    // 模拟块 hash 变化。
    await service.tree.mutate((tree) => {
      tree.nodes.find((node) => node.id === 'concept:sft').sources[0].blockHash = 'changed'
    })
    view = await service.getTree()
    assert.equal(view.tree.nodes.find((node) => node.id === 'concept:sft').sources[0].stale, true)

    let calls = []
    const llm = async (prompt) => { calls.push(promptIds(prompt)[0]); return JSON.stringify({ concepts: [], edges: [], questions: [] }) }
    await service.retryTree({ chapterId: 'ch01', force: true }, llm)
    await service.waitForTree('ch01')
    assert.equal(calls[0], blocks.blocks[0].id)
    view = await service.getTree()
    assert.equal(view.tree.nodes.find((node) => node.id === 'concept:sft').status, 'confirmed')
    assert.equal(view.chapters.find((item) => item.id === 'ch01').covered, true)
  } finally {
    service.close()
    await rm(root, { recursive: true, force: true })
  }
})

test('legacy wiki directory is archived on init and never read again', async () => {
  const { root, service } = await makeService(async (root) => {
    await mkdir(path.join(root, 'wiki', 'pages'), { recursive: true })
    await writeFile(path.join(root, 'wiki', 'pages', 'old.md'), '# 我的理解\n\n旧笔记\n', 'utf8')
  })
  try {
    assert.equal(existsSync(path.join(root, 'wiki')), false)
    assert.equal(existsSync(path.join(root, 'wiki-archive', 'pages', 'old.md')), true)
    const status = await service.status()
    assert.equal(status.pages, undefined)
  } finally {
    service.close()
    await rm(root, { recursive: true, force: true })
  }
})

test('review cards without a tree target keep working (old pageSlug cards)', async () => {
  const { root, service } = await makeService()
  try {
    const added = await service.addReviewItems([{
      pageSlug: 'policy-gradient',
      question: '旧卡问题？',
      expectedPoints: ['a', 'b'],
      sourceBlockIds: ['ch01.b001'],
      dueAt: 0,
    }])
    const due = await service.due(5)
    assert.equal(due.items[0].id, added.ids[0])
    assert.equal(due.items[0].targetKind, null)
    const graded = await service.grade(added.ids[0], 3)
    assert.equal(graded.item.intervalDays, 1)
  } finally {
    service.close()
    await rm(root, { recursive: true, force: true })
  }
})

test('extraction without LLM fails with llm-unavailable', async () => {
  const { root, service } = await makeService()
  try {
    const blocks = await chapterBlocks('ch01')
    await assert.rejects(
      () => service.requestTreeIngest({ chapterId: 'ch01', throughBlockId: blocks.blocks[20].id, reason: 'section' }),
      (error) => error.code === 'llm-unavailable',
    )
  } finally {
    service.close()
    await rm(root, { recursive: true, force: true })
  }
})

test('merge retargets active review cards and thin questions', async () => {
  const { root, service } = await makeService()
  try {
    const blocks = await chapterBlocks('ch01')
    const llm = async (prompt) => {
      const blockId = promptIds(prompt)[0]
      return JSON.stringify({
        concepts: [
          { id: 'concept:kl-divergence', action: 'create', title: 'KL 散度', aliases: ['KL divergence'], definition: '衡量两个分布差异的量。', occurrences: [{ blockId, role: 'definition' }] },
          { id: 'concept:sft', action: 'create', title: 'SFT', aliases: [], definition: '在示范数据上做最大似然训练。', occurrences: [{ blockId, role: 'definition' }] },
        ],
        edges: [],
        questions: [{
          target: { kind: 'concept', id: 'concept:kl-divergence' },
          type: 'recall',
          question: '解释 KL 散度。',
          expectedPoints: ['a', 'b'],
          sourceBlockIds: [blockId],
        }],
      })
    }
    await service.requestTreeIngest({ chapterId: 'ch01', throughBlockId: blocks.blocks[20].id, reason: 'section' }, llm)
    await service.waitForTree('ch01')
    await service.confirmTree({ kind: 'concept', id: 'concept:kl-divergence' })
    let due = await service.due(5)
    assert.equal(due.items[0].targetId, 'concept:kl-divergence')

    await service.mergeConcept({ fromId: 'concept:kl-divergence', toId: 'concept:sft' })
    due = await service.due(5)
    assert.equal(due.items.length, 1)
    assert.equal(due.items[0].targetId, 'concept:sft')
    const view = await service.getTree()
    assert.equal(view.tree.nodes.find((node) => node.id === 'concept:kl-divergence').mergedInto, 'concept:sft')
  } finally {
    service.close()
    await rm(root, { recursive: true, force: true })
  }
})

test('malformed extraction output is retried once with a shorter JSON request', async () => {
  const { root, service } = await makeService()
  try {
    const blocks = await chapterBlocks('ch01')
    let calls = 0
    const llm = async (prompt) => {
      calls += 1
      if (calls === 1) return '{"concepts":[{"id":"concept:x"'
      assert.match(String(prompt), /概念条目总共不超过 4 个/)
      return JSON.stringify({
        concepts: [{
          id: 'concept:retry-ok',
          action: 'create',
          title: '重试成功',
          aliases: [],
          definition: '一次重试后得到的概念。',
          occurrences: [{ blockId: promptIds(prompt)[0], role: 'definition' }],
        }],
        edges: [],
        questions: [],
      })
    }
    await service.requestTreeIngest({ chapterId: 'ch01', throughBlockId: blocks.blocks[20].id, reason: 'section' }, llm)
    await service.waitForTree('ch01')
    assert.equal(calls, 2)
    const view = await service.getTree()
    assert.equal(view.stats.concepts, 1)
    assert.equal(view.chapters.find((item) => item.id === 'ch01').lastError, null)
  } finally {
    service.close()
    await rm(root, { recursive: true, force: true })
  }
})
