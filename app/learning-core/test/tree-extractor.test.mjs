import test from 'node:test'
import assert from 'node:assert/strict'
import {
  applyTreeExtraction,
  buildTreeExtractionPrompt,
  contentBlocks,
  nextBatchInfo,
  parseTreeExtraction,
  sliceBlocks,
  treeStats,
} from '../src/tree-extractor.mjs'
import { confirmTarget, mergeConcepts, rejectTarget, updateDefinition } from '../src/tree-actions.mjs'
import { edgeKey } from '../src/tree-store.mjs'

const blocks = [
  { id: 'ch01.b001', kind: 'heading', level: 2, sectionId: 'ch01.b001', text: '1. 目标函数', hash: 'h1' },
  { id: 'ch01.b002', kind: 'paragraph', sectionId: 'ch01.b001', text: 'KL 散度衡量两个概率分布的差异。', hash: 'h2' },
  { id: 'ch01.b003', kind: 'paragraph', sectionId: 'ch01.b001', text: 'SFT 的目标函数里有一项前向 KL。', hash: 'h3' },
  { id: 'ch01.b004', kind: 'paragraph', sectionId: 'ch01.b001', text: 'SFT 在示范数据上做逐 token 最大似然训练。', hash: 'h4' },
  { id: 'ch01.b005', kind: 'paragraph', sectionId: 'ch01.b001', text: 'LIMA 用少量精挑数据做 SFT。', hash: 'h5' },
]

const refs = [{
  id: 'ref_ch01_001',
  sectionId: 'ch01.b001',
  anchorBlockId: 'ch01.b005',
  kind: 'paper',
  materialId: '2305.11206',
  title: 'LIMA: Less Is More for Alignment',
  loc: 'p.2 / §2 Alignment Data',
  page: 2,
  highlight: 'We define the Superficial Alignment Hypothesis',
  claim: '1000 条精挑数据为什么够用',
}]

const materials = {
  '2305.11206': {
    kind: 'paper',
    title: 'LIMA: Less Is More for Alignment',
    authors: ['Zhou, Chunting'],
    year: 2023,
    source: 'https://arxiv.org/abs/2305.11206',
  },
}

const chapterBlocks = { chapterId: 'ch01', contentHash: 'content-1', blocks, refs }

function emptyTree() {
  return { schema: 1, topic: 'LLM RL', revision: 0, updatedAt: '', nodes: [], edges: [], questions: [] }
}

function emptyExtraction() {
  return { chapters: {} }
}

function apply(tree, extraction, parsed, { slice = blocks.slice(1), batch = 'ex_ch01_01', batchSeq = 1 } = {}) {
  return applyTreeExtraction({
    tree,
    extraction,
    chapterId: 'ch01',
    chapterTitle: 'SFT',
    chapterBlocks,
    slice,
    parsed,
    materials,
    notes: [],
    batchId: batch,
    batchSeq,
    now: new Date('2026-12-21T07:00:00.000Z'),
  })
}

const CONCEPTS = [
  {
    id: 'concept:kl-divergence',
    action: 'create',
    title: 'KL 散度',
    aliases: ['KL divergence', '相对熵'],
    definition: '衡量两个概率分布差异的非对称量。',
    occurrences: [{ blockId: 'ch01.b002', role: 'definition' }],
  },
  {
    id: 'concept:sft',
    action: 'create',
    title: 'SFT',
    aliases: ['监督微调'],
    definition: '在示范数据上做逐 token 最大似然训练。',
    occurrences: [{ blockId: 'ch01.b004', role: 'definition' }],
  },
]

test('sliceBlocks slices after the waterline through the boundary, including headings', () => {
  const sliced = sliceBlocks(blocks, 'ch01.b001', 'ch01.b004')
  assert.deepEqual(sliced.slice.map((block) => block.id), ['ch01.b002', 'ch01.b003', 'ch01.b004'])
  assert.equal(sliced.chapterEnd, false)
  assert.equal(sliceBlocks(blocks, 'ch01.b004', 'ch01.b001').slice.length, 0)
  assert.equal(sliceBlocks(blocks, '', 'ch01.b005').chapterEnd, true)
  assert.equal(sliceBlocks(blocks, '', 'nope').unknownThrough, true)
  assert.equal(contentBlocks(blocks).length, 4)
})

test('applyTreeExtraction creates proposed concepts, paper nodes, edges and pending questions', () => {
  const tree = emptyTree()
  const extraction = emptyExtraction()
  const result = apply(tree, extraction, {
    concepts: CONCEPTS,
    edges: [
      { from: 'concept:kl-divergence', to: 'concept:sft', type: 'prerequisite', claim: '先懂 KL 才读懂 SFT 的约束项。', evidence: ['ch01.b003'] },
      { from: 'concept:sft', to: 'paper:2305.11206', type: 'supports', claim: '少量精挑数据也能对齐。', evidence: ['ch01.b005'] },
    ],
    questions: [
      { target: { kind: 'concept', id: 'concept:kl-divergence' }, type: 'recall', question: '用自己的话解释 KL 散度。', expectedPoints: ['非对称', '分布差异'], sourceBlockIds: ['ch01.b002'], reason: '前置' },
      { target: { kind: 'edge', from: 'concept:kl-divergence', type: 'prerequisite', to: 'concept:sft' }, type: 'why', question: '为什么先懂 KL 才读懂 SFT？', expectedPoints: ['前向 KL', '约束项'], sourceBlockIds: ['ch01.b003'], reason: '关系' },
    ],
  })
  assert.equal(result.summary.newConcepts, 2)
  assert.equal(result.summary.newEdges, 2)
  assert.equal(result.summary.newPapers, 1)
  assert.equal(result.summary.newQuestions, 2)
  assert.equal(tree.nodes.find((node) => node.id === 'concept:sft').status, 'proposed')
  assert.equal(tree.nodes.find((node) => node.id === 'paper:2305.11206').status, 'confirmed')
  assert.equal(tree.nodes.find((node) => node.id === 'paper:2305.11206').sources[0].page, 2)
  assert.equal(tree.nodes.find((node) => node.id === 'paper:2305.11206').sources[0].highlight, 'We define the Superficial Alignment Hypothesis')
  assert.equal(tree.edges.every((edge) => edge.status === 'proposed'), true)
  assert.equal(tree.questions.every((question) => question.status === 'pending'), true)
  assert.equal(extraction.chapters.ch01.throughBlockId, 'ch01.b005')
  assert.equal(extraction.chapters.ch01.contentHash, 'content-1')
  assert.equal(extraction.chapters.ch01.lastBatchId, 'ex_ch01_01')
  assert.equal(treeStats(tree).pending, 4)
  assert.equal(treeStats(tree).pendingQuestions, 2)
})

test('applyTreeExtraction is idempotent for the same slice and parsed output', () => {
  const tree = emptyTree()
  const extraction = emptyExtraction()
  const parsed = { concepts: CONCEPTS, edges: [], questions: [] }
  apply(tree, extraction, parsed)
  const snapshot = JSON.stringify(tree)
  const second = apply(tree, extraction, parsed, { batch: 'ex_ch01_02', batchSeq: 2 })
  assert.equal(second.summary.newConcepts, 0)
  assert.equal(second.summary.newEdges, 0)
  assert.equal(second.summary.newSources, 0)
  assert.equal(tree.nodes.length, JSON.parse(snapshot).nodes.length)
  const concept = tree.nodes.find((node) => node.id === 'concept:sft')
  assert.equal(concept.sources.length, 1)
})

test('reused confirmed concepts get new sources but keep their definition', () => {
  const tree = emptyTree()
  const extraction = emptyExtraction()
  apply(tree, extraction, { concepts: [CONCEPTS[1]], edges: [], questions: [] })
  const node = tree.nodes.find((item) => item.id === 'concept:sft')
  confirmTarget(tree, { kind: 'concept', id: 'concept:sft' })
  const before = node.definition
  const result = apply(tree, extraction, {
    concepts: [{
      id: 'concept:sft',
      action: 'reuse',
      title: 'SFT',
      definition: '模型给出的新定义，不应该覆盖已确认定义。',
      occurrences: [{ blockId: 'ch01.b005', role: 'example' }],
    }],
    edges: [],
    questions: [],
  }, { batch: 'ex_ch01_02', batchSeq: 2 })
  assert.equal(result.summary.newSources, 1)
  assert.equal(node.definition, before)
  assert.equal(node.sources.length, 2)
  assert.equal(node.status, 'confirmed')
})

test('invalid edges and questions are dropped with reasons', () => {
  const tree = emptyTree()
  const extraction = emptyExtraction()
  const result = apply(tree, extraction, {
    concepts: CONCEPTS,
    edges: [
      { from: 'concept:kl-divergence', to: 'concept:sft', type: 'related', claim: '模糊', evidence: ['ch01.b003'] },
      { from: 'concept:kl-divergence', to: 'concept:sft', type: 'prerequisite', claim: '没有证据', evidence: ['ch99.b001'] },
      { from: 'concept:kl-divergence', to: 'concept:sft', type: 'prerequisite', claim: '太长的'.repeat(30), evidence: ['ch01.b003'] },
      { from: 'concept:kl-divergence', to: 'concept:sft', type: 'prerequisite', claim: '成环', evidence: ['ch01.b003'] },
      { from: 'concept:sft', to: 'concept:kl-divergence', type: 'prerequisite', claim: '成环反向', evidence: ['ch01.b003'] },
      { from: 'concept:sft', to: 'concept:kl-divergence', type: 'supports', claim: '概念之间不能用论文关系', evidence: ['ch01.b003'] },
    ],
    questions: [
      { target: { kind: 'concept', id: 'concept:sft' }, type: 'recall', question: '以下哪个说法正确？', expectedPoints: ['a', 'b'], sourceBlockIds: ['ch01.b004'] },
      { target: { kind: 'concept', id: 'concept:sft' }, type: 'recall', question: '只有一个要点？', expectedPoints: ['a'], sourceBlockIds: ['ch01.b004'] },
      { target: { kind: 'concept', id: 'concept:sft' }, type: 'recall', question: '出处不在片段内？', expectedPoints: ['a', 'b'], sourceBlockIds: ['ch01.b001'] },
      { target: { kind: 'concept', id: 'concept:missing' }, type: 'recall', question: '目标不存在？', expectedPoints: ['a', 'b'], sourceBlockIds: ['ch01.b004'] },
    ],
  })
  const reasons = result.dropped.map((item) => item.reason)
  assert.ok(reasons.includes('invalid-type'))
  assert.ok(reasons.includes('no-slice-evidence'))
  assert.ok(reasons.includes('invalid-claim'))
  assert.ok(reasons.includes('prerequisite-cycle'))
  assert.ok(reasons.includes('invalid-paper-direction'))
  assert.ok(reasons.includes('choice-or-yesno'))
  assert.ok(reasons.includes('too-few-points'))
  assert.ok(reasons.includes('no-slice-source'))
  assert.ok(reasons.includes('missing-target'))
  assert.equal(tree.edges.length, 1, 'only the first valid prerequisite edge remains')
})

test('new concept limits and suppressed titles are enforced', () => {
  const tree = emptyTree()
  const extraction = emptyExtraction()
  const many = Array.from({ length: 5 }, (_, index) => ({
    id: `concept:c${index}`,
    action: 'create',
    title: `概念${index}`,
    definition: '一句话定义。',
    occurrences: [{ blockId: 'ch01.b002', role: 'definition' }],
  }))
  const result = apply(tree, extraction, { concepts: many, edges: [], questions: [] })
  assert.equal(result.summary.newConcepts, 3)
  assert.equal(result.dropped.filter((item) => item.reason === 'over-limit').length, 2)

  // 拒绝后的标题 / 别名进入抑制表，下一次不再提议。
  const rejected = tree.nodes.find((node) => node.id === 'concept:c0')
  const rejectedTitle = rejected.title
  tree.nodes.find((node) => node.id === 'concept:c0').status = 'proposed'
  rejectTarget(tree, { kind: 'concept', id: 'concept:c0' })
  const again = apply(tree, extraction, {
    concepts: [{ id: 'concept:c0-new', action: 'create', title: rejectedTitle, definition: '新的定义。', occurrences: [{ blockId: 'ch01.b002', role: 'definition' }] }],
    edges: [],
    questions: [],
  }, { batch: 'ex_ch01_02', batchSeq: 2 })
  assert.equal(again.summary.newConcepts, 0)
  assert.ok(again.dropped.some((item) => item.reason === 'suppressed'))
})

test('prompt includes slice ids, refs, existing concepts and notes only as clues', () => {
  const prompt = buildTreeExtractionPrompt({
    chapterId: 'ch01',
    chapterTitle: 'SFT',
    slice: blocks.slice(1, 4),
    refs,
    conceptIndex: [{ id: 'concept:sft', title: 'SFT', aliases: ['监督微调'], definition: '在示范数据上做逐 token 最大似然训练。' }],
    notes: [
      { sectionId: 'ch01.b002', body: '这里为什么可以忽略数据熵？' },
      { sectionId: 'ch01.b099', body: '片段外的边注不应出现' },
    ],
  })
  assert.match(prompt, /\[ch01\.b002\]/)
  assert.match(prompt, /已有概念/)
  assert.match(prompt, /concept:sft/)
  assert.match(prompt, /这里为什么可以忽略数据熵/)
  assert.doesNotMatch(prompt, /片段外的边注/)
  assert.doesNotMatch(prompt, /paper:2305\.11206/, 'ref outside the slice is not sent')
})

test('parseTreeExtraction accepts fenced or embedded JSON and rejects garbage', () => {
  const parsed = parseTreeExtraction('```json\n{"concepts":[],"edges":[],"questions":[]}\n```')
  assert.deepEqual(parsed, { concepts: [], edges: [], questions: [] })
  assert.throws(() => parseTreeExtraction('not json'), /知识树 JSON/)
})

test('paper edges written in reverse direction are normalized to concept → paper by title or id', () => {
  const tree = emptyTree()
  const extraction = emptyExtraction()
  const result = apply(tree, extraction, {
    concepts: CONCEPTS,
    edges: [
      { from: 'paper:2305.11206', to: 'concept:sft', type: 'supports', claim: '反向写也能归正。', evidence: ['ch01.b005'] },
      { from: 'LIMA: Less Is More for Alignment', to: 'concept:sft', type: 'supports', claim: '用标题也能解析论文。', evidence: ['ch01.b005'] },
    ],
    questions: [],
  })
  assert.equal(result.summary.newEdges, 1)
  assert.equal(result.summary.dropped, 0)
  assert.equal(tree.edges.length, 1)
  for (const edge of tree.edges) {
    assert.equal(edge.from, 'concept:sft')
    assert.equal(edge.to, 'paper:2305.11206')
    assert.equal(edge.type, 'supports')
  }
})

test('confirm edge auto-confirms its proposed endpoints; question becomes active only then', () => {
  const tree = emptyTree()
  const extraction = emptyExtraction()
  apply(tree, extraction, {
    concepts: CONCEPTS,
    edges: [{ from: 'concept:kl-divergence', to: 'concept:sft', type: 'prerequisite', claim: '先懂 KL。', evidence: ['ch01.b003'] }],
    questions: [{ target: { kind: 'edge', from: 'concept:kl-divergence', type: 'prerequisite', to: 'concept:sft' }, type: 'why', question: '为什么先懂 KL？', expectedPoints: ['前向 KL', '约束'], sourceBlockIds: ['ch01.b003'] }],
  })
  const key = edgeKey('concept:kl-divergence', 'prerequisite', 'concept:sft')
  const confirmed = confirmTarget(tree, { kind: 'edge', id: key }, new Date())
  assert.deepEqual(confirmed.confirmedEdges, [key])
  assert.equal(tree.nodes.find((node) => node.id === 'concept:sft').status, 'confirmed')
  assert.equal(tree.nodes.find((node) => node.id === 'concept:kl-divergence').status, 'confirmed')
  assert.equal(tree.questions[0].status, 'active')
})

test('reject target archives node/edges, drops its questions, and keeps suppression', () => {
  const tree = emptyTree()
  const extraction = emptyExtraction()
  apply(tree, extraction, {
    concepts: CONCEPTS,
    edges: [{ from: 'concept:kl-divergence', to: 'concept:sft', type: 'prerequisite', claim: '先懂 KL。', evidence: ['ch01.b003'] }],
    questions: [{ target: { kind: 'concept', id: 'concept:kl-divergence' }, type: 'recall', question: '解释 KL。', expectedPoints: ['a', 'b'], sourceBlockIds: ['ch01.b002'] }],
  })
  const rejected = rejectTarget(tree, { kind: 'concept', id: 'concept:kl-divergence' })
  assert.equal(tree.nodes.find((node) => node.id === 'concept:kl-divergence').status, 'archived')
  assert.equal(tree.nodes.find((node) => node.id === 'concept:kl-divergence').archivedReason, 'rejected')
  assert.equal(tree.edges[0].status, 'archived')
  assert.equal(tree.questions[0].status, 'dropped')
  assert.equal(rejected.droppedQuestions.length, 1)
})

test('batch confirm confirms proposed nodes and edges; reject batch archives them', () => {
  const tree = emptyTree()
  const extraction = emptyExtraction()
  apply(tree, extraction, {
    concepts: CONCEPTS,
    edges: [{ from: 'concept:kl-divergence', to: 'concept:sft', type: 'prerequisite', claim: '先懂 KL。', evidence: ['ch01.b003'] }],
    questions: [],
  })
  confirmTarget(tree, { kind: 'batch', batchId: 'ex_ch01_01' })
  assert.equal(tree.nodes.every((node) => node.status === 'confirmed'), true)
  assert.equal(tree.edges.every((edge) => edge.status === 'confirmed'), true)

  const tree2 = emptyTree()
  apply(tree2, emptyExtraction(), {
    concepts: [CONCEPTS[0]],
    edges: [],
    questions: [],
  })
  rejectTarget(tree2, { kind: 'batch', batchId: 'ex_ch01_01' })
  assert.equal(tree2.nodes.find((node) => node.id === 'concept:kl-divergence').status, 'archived')
})

test('merge moves sources, redirects edges and retargets questions', () => {
  const tree = emptyTree()
  const extraction = emptyExtraction()
  apply(tree, extraction, {
    concepts: CONCEPTS,
    edges: [
      { from: 'concept:kl-divergence', to: 'paper:2305.11206', type: 'supports', claim: 'A 支撑。', evidence: ['ch01.b002'] },
      { from: 'concept:sft', to: 'paper:2305.11206', type: 'supports', claim: 'B 支撑。', evidence: ['ch01.b005'] },
    ],
    questions: [{ target: { kind: 'concept', id: 'concept:kl-divergence' }, type: 'recall', question: '解释 KL。', expectedPoints: ['a', 'b'], sourceBlockIds: ['ch01.b002'] }],
  })
  const result = mergeConcepts(tree, { fromId: 'concept:kl-divergence', toId: 'concept:sft' })
  const from = tree.nodes.find((node) => node.id === 'concept:kl-divergence')
  const to = tree.nodes.find((node) => node.id === 'concept:sft')
  assert.equal(from.status, 'archived')
  assert.equal(from.mergedInto, 'concept:sft')
  assert.equal(from.archivedReason, 'merged')
  assert.equal(to.sources.length, 2)
  assert.equal(result.movedSources, 1)
  const supportEdges = tree.edges.filter((edge) => edge.to === 'paper:2305.11206' && edge.status !== 'archived')
  assert.equal(supportEdges.length, 1)
  assert.equal(supportEdges[0].from, 'concept:sft')
  assert.equal(tree.questions[0].target.id, 'concept:sft')
})

test('contrast edges are canonicalized and definitions can be edited by the user', () => {
  const tree = emptyTree()
  const extraction = emptyExtraction()
  apply(tree, extraction, {
    concepts: CONCEPTS,
    edges: [{ from: 'concept:sft', to: 'concept:kl-divergence', type: 'contrast', claim: '两者容易混。', evidence: ['ch01.b003'] }],
    questions: [],
  })
  assert.equal(tree.edges[0].key, 'concept:kl-divergence|contrast|concept:sft')
  const updated = updateDefinition(tree, { id: 'concept:sft', definition: '用户改写的定义。' })
  assert.equal(updated.definition, '用户改写的定义。')
  const node = tree.nodes.find((item) => item.id === 'concept:sft')
  assert.equal(node.definitionOrigin, 'user')
})

test('nextBatchInfo increments per chapter', () => {
  const extraction = emptyExtraction()
  assert.deepEqual(nextBatchInfo(extraction, 'ch01'), { seq: 1, batchId: 'ex_ch01_01' })
  extraction.chapters.ch01 = { batchSeq: 4 }
  assert.deepEqual(nextBatchInfo(extraction, 'ch01'), { seq: 5, batchId: 'ex_ch01_05' })
})
