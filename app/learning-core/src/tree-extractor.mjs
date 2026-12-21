/**
 * 知识树抽取：切片、提示词、解析、校验、去重、合并、问题绑定。
 * 设计 docs/design/20 §3。纯函数 + 少量共享工具，不碰网络 / 文件。
 */
import { createHash, randomUUID } from 'node:crypto'
import { TREE_RELATION_TYPES, TREE_SOURCE_ROLES, edgeKey } from './tree-store.mjs'

export const TREE_EXTRACTION_SYSTEM = `你是课程知识树的编辑，不是作者。
只从给定片段抽取概念、关系、论文关联和问题；不补充片段外的事实，不写章节摘要，不写文章，不改写正文。
你只能输出 JSON，不加 Markdown 代码围栏，也不要解释。`

const MAX_NEW_CONCEPTS = 3
const MAX_NEW_EDGES = 8
const MAX_QUESTIONS = 4
const MAX_DEFINITION = 60
const MAX_CLAIM = 60
const MAX_TITLE = 60
const MAX_ALIASES = 4
const QUESTION_TYPES = ['recall', 'why', 'difference', 'evidence', 'apply', 'connection', 'falsify']
const QUESTION_KEYS = new Set(['recall', 'why', 'difference', 'evidence', 'apply', 'connection', 'falsify'])

/* ------------------------------------------------------------------ */
/* 读入：块索引切片                                                     */
/* ------------------------------------------------------------------ */

/**
 * 取 afterBlockId 之后到 throughBlockId（含）的块。
 * 水位缺失时从章首开始；through 缺失则取到章末。
 */
export function sliceBlocks(allBlocks, afterBlockId, throughBlockId) {
  const blocks = Array.isArray(allBlocks) ? allBlocks : []
  let start = 0
  if (afterBlockId) {
    const index = blocks.findIndex((block) => block.id === afterBlockId)
    if (index >= 0) start = index + 1
  }
  let end = blocks.length - 1
  if (throughBlockId) {
    const index = blocks.findIndex((block) => block.id === throughBlockId)
    if (index < 0) return { slice: [], start: -1, end: -1, throughBlockId: null, chapterEnd: false, unknownThrough: true }
    end = index
  }
  if (end < start) return { slice: [], start, end: start - 1, throughBlockId: throughBlockId || blocks[blocks.length - 1]?.id || null, chapterEnd: end === blocks.length - 1, unknownThrough: false }
  const slice = blocks.slice(start, end + 1)
  return {
    slice,
    start,
    end,
    throughBlockId: slice[slice.length - 1]?.id || null,
    chapterEnd: end === blocks.length - 1,
    unknownThrough: false,
  }
}

/** 切片里可送进模型的正文块（去掉空文本与标题、分隔线）。 */
export function contentBlocks(slice) {
  return (slice || []).filter((block) => !['heading', 'hr'].includes(block.kind) && String(block.text || '').trim())
}

export function nextBatchInfo(extraction, chapterId) {
  const entry = extraction?.chapters?.[chapterId] || {}
  const seq = Math.max(0, Number(entry.batchSeq) || 0) + 1
  return { seq, batchId: `ex_${chapterId}_${String(seq).padStart(2, '0')}` }
}

export function buildTreeExtractionPrompt({
  chapterId,
  chapterTitle,
  slice,
  refs,
  conceptIndex,
  notes,
  previousBatchSummary,
}) {
  const sliceIds = new Set((slice || []).map((block) => block.id))
  const lines = (slice || []).map((block) => {
    const text = String(block.text || '').replace(/\s+/g, ' ').slice(0, 900)
    return `[${block.id}] ${text}`
  })
  const refLines = (refs || [])
    .filter((ref) => sliceIds.has(ref.anchorBlockId))
    .map((ref) => `- paper:${ref.materialId} · ${ref.title}${ref.loc ? ` · ${ref.loc}` : ''}${ref.highlight ? ` · "${ref.highlight}"` : ''}`)
  const conceptLines = (conceptIndex || []).map((node) => {
    const aliases = (node.aliases || []).join(' / ')
    return `- ${node.id} · ${node.title}${aliases ? ` · ${aliases}` : ''} · ${node.definition || ''}`
  })
  const noteLines = (notes || [])
    .filter((note) => sliceIds.has(note.sectionId))
    .map((note) => `- [${note.sectionId || '未标'}] ${String(note.body || '').replace(/\s+/g, ' ').slice(0, 200)}`)

  return `章节：${chapterId} · ${chapterTitle || ''}
本次区间：${slice?.[0]?.id || '?'} – ${slice?.[slice.length - 1]?.id || '?'}

片段（按阅读顺序，带 block id）：
${lines.join('\n') || '（空）'}

本片段里的论文引用：
${refLines.join('\n') || '（无）'}

已有概念（复用这些 id，不要另建同义节点）：
${conceptLines.join('\n') || '（还没有概念）'}

用户边注（只是理解线索，不能当课程证据）：
${noteLines.join('\n') || '（无）'}
${previousBatchSummary ? `\n上一批抽取：${previousBatchSummary}\n` : ''}
请抽取本片段里的概念、关系、论文关联和问题，只输出一个 JSON 对象：
{
  "concepts": [
    {
      "id": "concept:kl-divergence",
      "action": "create",
      "title": "KL 散度",
      "aliases": ["KL divergence", "相对熵"],
      "definition": "一句话定义，不超过 60 字。",
      "occurrences": [{ "blockId": "${slice?.[0]?.id || 'ch01.b001'}", "role": "definition" }]
    },
    {
      "id": "concept:sft",
      "action": "reuse",
      "occurrences": [{ "blockId": "${slice?.[0]?.id || 'ch01.b001'}", "role": "mechanism" }]
    }
  ],
  "edges": [
    {
      "from": "concept:kl-divergence",
      "to": "concept:sft",
      "type": "prerequisite",
      "claim": "为什么相连，一句话，不超过 60 字。",
      "evidence": ["${slice?.[0]?.id || 'ch01.b001'}"]
    }
  ],
  "questions": [
    {
      "target": { "kind": "concept", "id": "concept:kl-divergence" },
      "type": "recall",
      "question": "不看笔记，用自己的话解释……",
      "expectedPoints": ["要点一", "要点二"],
      "sourceBlockIds": ["${slice?.[0]?.id || 'ch01.b001'}"],
      "reason": "为什么值得问。"
    }
  ]
}

硬规则：
- 新概念必须在本片段内有明确名称或定义，并至少有一条 occurrences；definition 一句话、不超过 60 字；aliases 不超过 4 个。
- 优先复用已有概念 id；简称、全称、中英文都放 aliases，不另建节点。片段只说「前置：X」但没展开 X 时不造带定义的 X。
- 边只用这些类型：${TREE_RELATION_TYPES.join(' / ')}，方向必须严格按类型：
  · 概念→概念 只能用 prerequisite / part_of / contrast；
  · 概念→论文 只能用 proposes / supports / critiques / implements；
  · 不允许论文→概念、论文→论文，也不要用 proposes / supports / critiques / implements 连接两个概念。
  claim 一句话、不超过 60 字；evidence 至少一条且必须在本次片段内；没有片段证据就不要连。
- 概念—论文边只用下面列出的 paper id（带 paper: 前缀），不得编造论文、DOI 或页码。
- 问题只问本批新概念、新边或本片段里再次出现的旧概念；不出选择题或 yes/no；expectedPoints 至少 2 条；sourceBlockIds 必须在片段内。
- 每个概念最多列 3 条 occurrences；只列最值得保留的来源。概念条目总共不超过 6 个（新建 + 复用）。
- 每次新概念 ≤ ${MAX_NEW_CONCEPTS}、新边 ≤ ${MAX_NEW_EDGES}、问题 ≤ ${MAX_QUESTIONS}。宁少勿多。
- 只输出 JSON。`
}

/* ------------------------------------------------------------------ */
/* 解析                                                                */
/* ------------------------------------------------------------------ */

function stripCodeFence(raw) {
  return String(raw || '').trim().replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/i, '').trim()
}

function escapeControlChars(text) {
  let out = ''
  let inString = false
  let escaped = false
  for (const char of text) {
    if (escaped) { out += char; escaped = false; continue }
    if (char === '\\') { out += char; escaped = true; continue }
    if (char === '"') { inString = !inString; out += char; continue }
    if (inString && char === '\n') { out += '\\n'; continue }
    if (inString && char === '\r') { out += '\\r'; continue }
    if (inString && char === '\t') { out += '\\t'; continue }
    out += char
  }
  return out
}

export function extractJsonObjects(text) {
  const objects = []
  let depth = 0
  let inString = false
  let escaped = false
  let beginning = -1
  for (let i = 0; i < text.length; i++) {
    const char = text[i]
    if (escaped) { escaped = false; continue }
    if (char === '\\') { escaped = true; continue }
    if (char === '"') { inString = !inString; continue }
    if (inString) continue
    if (char === '{') {
      if (depth === 0) beginning = i
      depth += 1
    } else if (char === '}') {
      depth -= 1
      if (depth === 0 && beginning >= 0) {
        objects.push(text.slice(beginning, i + 1))
        beginning = -1
      }
    }
  }
  return objects
}

export function parseTreeExtraction(raw) {
  const text = stripCodeFence(raw)
  let data = null
  try { data = JSON.parse(text) } catch { /* 再从文本里找 JSON 对象 */ }
  if (!data) {
    for (const object of extractJsonObjects(text)) {
      try { data = JSON.parse(object); break } catch {
        try { data = JSON.parse(escapeControlChars(object)); break } catch { /* 试下一个 */ }
      }
    }
  }
  if (!data || typeof data !== 'object' || Array.isArray(data)) {
    throw new Error('模型没有返回知识树 JSON')
  }
  return {
    concepts: Array.isArray(data.concepts) ? data.concepts : [],
    edges: Array.isArray(data.edges) ? data.edges : [],
    questions: Array.isArray(data.questions) ? data.questions : [],
  }
}

/* ------------------------------------------------------------------ */
/* 归一化 / 校验辅助                                                    */
/* ------------------------------------------------------------------ */

function chars(value) {
  return Array.from(String(value || '')).length
}

function cleanText(value, limit) {
  return String(value || '')
    .replace(/\s+/g, ' ')
    .replace(/^["'“”‘’]+|["'“”‘’]+$/g, '')
    .trim()
    .slice(0, limit)
}

function slugify(value) {
  const ascii = String(value || '')
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80)
  if (ascii) return ascii
  if (value) return `c-${createHash('sha1').update(String(value)).digest('hex').slice(0, 8)}`
  return ''
}

function normalizeConceptId(rawId, title, aliases) {
  let value = String(rawId || '').trim()
  if (value.startsWith('concept:')) value = value.slice('concept:'.length)
  if (!/^[a-z0-9][a-z0-9-]{0,95}$/.test(value)) {
    value = slugify(title) || slugify((aliases || [])[0]) || ''
  }
  return value ? `concept:${value}` : ''
}

function normalizePaperId(raw) {
  const value = String(raw || '').trim()
  return value.startsWith('paper:') ? value : `paper:${value}`
}

function nodeKey(node) {
  return String(node?.id || '').trim()
}

function findActiveConcept(tree, value) {
  const raw = String(value || '').trim()
  if (!raw) return null
  const id = raw.startsWith('concept:') ? raw : `concept:${raw}`
  const lower = raw.toLowerCase()
  return tree.nodes.find((node) => node.type === 'concept' && node.status !== 'archived' && (
    node.id === id
    || String(node.title || '').toLowerCase() === lower
    || (node.aliases || []).some((alias) => String(alias).toLowerCase() === lower)
  )) || null
}

function findPaperNode(tree, value) {
  const raw = String(value || '').trim()
  if (!raw) return null
  const id = normalizePaperId(raw)
  const lower = raw.toLowerCase()
  return tree.nodes.find((node) => node.type === 'paper' && node.status !== 'archived' && (
    node.id === id
    || String(node.title || '').toLowerCase() === lower
    || String(node.localMaterialId || '') === raw
    || (node.aliases || []).some((alias) => String(alias).toLowerCase() === lower)
  )) || null
}

function findAnyConcept(tree, value) {
  const raw = String(value || '').trim()
  if (!raw) return null
  const id = raw.startsWith('concept:') ? raw : `concept:${raw}`
  const lower = raw.toLowerCase()
  return tree.nodes.find((node) => node.type === 'concept' && (
    node.id === id
    || String(node.title || '').toLowerCase() === lower
    || (node.aliases || []).some((alias) => String(alias).toLowerCase() === lower)
  )) || null
}

function isSuppressed(tree, title, aliases) {
  const titles = [title, ...(aliases || [])].map((item) => String(item || '').toLowerCase()).filter(Boolean)
  if (!titles.length) return false
  return tree.nodes.some((node) => node.type === 'concept' && node.status === 'archived' && (
    titles.includes(String(node.title || '').toLowerCase())
    || (node.aliases || []).some((alias) => titles.includes(String(alias).toLowerCase()))
  ))
}

function findEdge(tree, key) {
  return tree.edges.find((edge) => edge.key === key) || null
}

function blockMap(slice) {
  return new Map((slice || []).map((block) => [block.id, block]))
}

function sourceFromBlock(block, chapterId, role) {
  return {
    chapterId,
    sectionId: block.sectionId || null,
    blockId: block.id,
    role,
    quote: String(block.text || '').slice(0, 180),
    blockHash: block.hash || '',
  }
}

function evidenceFromBlock(block, chapterId) {
  return {
    chapterId,
    blockId: block.id,
    quote: String(block.text || '').slice(0, 180),
    blockHash: block.hash || '',
  }
}

function normalizeOccurrences(value) {
  if (!Array.isArray(value)) return []
  return value.map((item) => {
    if (typeof item === 'string') return { blockId: item, role: 'mechanism' }
    const blockId = String(item?.blockId || item?.id || '').trim()
    const role = TREE_SOURCE_ROLES.includes(item?.role) ? item.role : 'mechanism'
    return blockId ? { blockId, role } : null
  }).filter(Boolean)
}

function hasPrerequisiteCycle(tree) {
  const graph = new Map()
  for (const edge of tree.edges) {
    if (edge.status === 'archived' || edge.type !== 'prerequisite') continue
    if (!graph.has(edge.from)) graph.set(edge.from, [])
    graph.get(edge.from).push(edge.to)
  }
  const visiting = new Set()
  const done = new Set()
  const visit = (node) => {
    if (visiting.has(node)) return true
    if (done.has(node)) return false
    visiting.add(node)
    for (const next of graph.get(node) || []) {
      if (visit(next)) return true
    }
    visiting.delete(node)
    done.add(node)
    return false
  }
  for (const node of graph.keys()) if (visit(node)) return true
  return false
}

function questionTargetKey(target) {
  if (!target || typeof target !== 'object') return ''
  if (target.kind === 'concept') return target.id
  if (target.kind === 'edge') return `edge:${edgeKey(target.from, target.type, target.to)}`
  return ''
}

function normalizeQuestionTarget(target, tree) {
  if (!target || typeof target !== 'object') return null
  if (target.kind === 'concept') {
    const node = findActiveConcept(tree, target.id)
    return node ? { kind: 'concept', id: node.id } : null
  }
  if (target.kind === 'edge') {
    const type = String(target.type || '')
    if (!TREE_RELATION_TYPES.includes(type)) return null
    const resolve = (value) => findActiveConcept(tree, value) || findPaperNode(tree, value)
    const fromNode = resolve(target.from)
    const toNode = resolve(target.to)
    if (!fromNode || !toNode) return null
    let from = fromNode.id
    let to = toNode.id
    if (type === 'contrast' && from > to) [from, to] = [to, from]
    const key = edgeKey(from, type, to)
    if (!findEdge(tree, key)) return null
    return { kind: 'edge', from, type, to }
  }
  return null
}

export function targetKeyOfQuestion(question) {
  return questionTargetKey(question?.target)
}

function targetConfirmed(tree, target) {
  if (!target) return false
  if (target.kind === 'concept') {
    const node = tree.nodes.find((item) => item.id === target.id)
    return node?.status === 'confirmed'
  }
  if (target.kind === 'edge') {
    const key = edgeKey(target.from, target.type, target.to)
    const edge = findEdge(tree, key)
    if (!edge || edge.status !== 'confirmed') return false
    const nodes = [edge.from, edge.to].map((id) => tree.nodes.find((node) => node.id === id))
    return nodes.every((node) => node?.type === 'paper' || node?.status === 'confirmed')
  }
  return false
}

function edgeEndpointsExist(tree, from, to) {
  return tree.nodes.some((node) => node.id === from && node.status !== 'archived')
    && tree.nodes.some((node) => node.id === to && node.status !== 'archived')
}

/* ------------------------------------------------------------------ */
/* 应用一次抽取                                                         */
/* ------------------------------------------------------------------ */

/**
 * 把模型输出合并进 tree / extraction（就地修改）。
 * 返回本次摘要 + 需要立即进入复习的题目 id（目标本来已确认的情况）。
 */
export function applyTreeExtraction({
  tree,
  extraction,
  chapterId,
  chapterTitle,
  chapterBlocks,
  slice,
  parsed,
  materials,
  notes = [],
  batchId,
  batchSeq,
  now = new Date(),
}) {
  const at = now instanceof Date ? now.toISOString() : new Date(now).toISOString()
  const sliceMap = blockMap(slice)
  const sliceIds = new Set(sliceMap.keys())
  const dropped = []
  const summary = {
    newConcepts: 0,
    newEdges: 0,
    newPapers: 0,
    newSources: 0,
    newQuestions: 0,
    reusedConcepts: 0,
    reusedEdges: 0,
    dropped: 0,
  }
  const touchedConcepts = new Set()
  const touchedEdges = new Set()
  const activatedQuestions = []

  const drop = (kind, reason, detail) => {
    summary.dropped += 1
    dropped.push({ kind, reason, ...(detail ? { detail } : {}) })
  }

  /* 1. 论文节点：来自本片段 refs，服务端确定性创建 */
  const refsInSlice = (chapterBlocks.refs || []).filter((ref) => sliceIds.has(ref.anchorBlockId))
  const seenRefs = new Set()
  for (const ref of refsInSlice) {
    const meta = materials?.[ref.materialId]
    if (!meta || meta.kind !== 'paper') continue
    const refKey = [ref.materialId, ref.anchorBlockId, ref.page ?? '', ref.loc || '', ref.highlight || ''].join('|')
    if (seenRefs.has(refKey)) continue
    seenRefs.add(refKey)
    const id = `paper:${ref.materialId}`
    let node = tree.nodes.find((item) => item.id === id)
    if (!node) {
      node = {
        id,
        type: 'paper',
        title: meta.title || ref.title || ref.materialId,
        authors: Array.isArray(meta.authors) ? meta.authors : (meta.authors ? [String(meta.authors)] : []),
        year: Number.isFinite(Number(meta.year)) ? Number(meta.year) : null,
        venue: meta.venue || 'arXiv',
        url: meta.source || `https://arxiv.org/abs/${ref.materialId}`,
        localMaterialId: ref.materialId,
        status: 'confirmed',
        createdAt: at,
        updatedAt: at,
        sources: [],
      }
      tree.nodes.push(node)
      summary.newPapers += 1
    }
    const block = sliceMap.get(ref.anchorBlockId)
    const source = {
      chapterId,
      sectionId: block?.sectionId || ref.sectionId || null,
      blockId: ref.anchorBlockId,
      page: Number.isFinite(Number(ref.page)) ? Number(ref.page) : null,
      loc: ref.loc || '',
      highlight: ref.highlight || '',
      quote: cleanText(ref.claim || block?.text || '', 180),
      blockHash: block?.hash || '',
    }
    const exists = (node.sources || []).some((item) => (
      item.chapterId === source.chapterId
      && item.blockId === source.blockId
      && Number(item.page ?? null) === Number(source.page ?? null)
      && (item.loc || '') === (source.loc || '')
      && (item.highlight || '') === (source.highlight || '')
    ))
    if (!exists) {
      node.sources.push(source)
      node.updatedAt = at
      summary.newSources += 1
    }
    touchedConcepts.add(node.id)
  }

  /* 2. 概念：复用已有 id / 标题 / 别名；新概念 proposed */
  for (const raw of parsed.concepts) {
    const title = cleanText(raw?.title || '', MAX_TITLE)
    const aliases = [...new Set((Array.isArray(raw?.aliases) ? raw.aliases : []).map((item) => cleanText(item, 40)).filter(Boolean))].slice(0, MAX_ALIASES)
    const occurrences = normalizeOccurrences(raw?.occurrences).filter((item) => sliceIds.has(item.blockId))
    const existing = findAnyConcept(tree, raw?.id) || findActiveConcept(tree, raw?.id) || (title ? findActiveConcept(tree, title) : null)
      || (aliases.length ? aliases.map((alias) => findActiveConcept(tree, alias)).find(Boolean) : null)
    if (existing) {
      if (existing.status === 'archived') {
        drop('concept', 'suppressed', existing.id)
        continue
      }
      if (!occurrences.length) {
        drop('concept', 'no-slice-occurrence', existing.id)
        continue
      }
      let added = 0
      for (const occurrence of occurrences) {
        if ((existing.sources || []).some((source) => source.blockId === occurrence.blockId)) continue
        const block = sliceMap.get(occurrence.blockId)
        if (!block) continue
        existing.sources.push(sourceFromBlock(block, chapterId, occurrence.role))
        added += 1
      }
      if (added) {
        existing.updatedAt = at
        summary.newSources += added
        touchedConcepts.add(existing.id)
        summary.reusedConcepts += 1
      } else {
        // 来源没有新增也记一次出现，方便问题绑定到本次片段里的旧概念。
        touchedConcepts.add(existing.id)
      }
      continue
    }
    if (isSuppressed(tree, title, aliases)) {
      drop('concept', 'suppressed', title)
      continue
    }
    if (!title || !occurrences.length) {
      drop('concept', 'missing-title-or-occurrence', title || raw?.id || '')
      continue
    }
    const definition = cleanText(raw?.definition || '', MAX_DEFINITION + 1)
    if (!definition || chars(definition) > MAX_DEFINITION) {
      drop('concept', 'invalid-definition', title)
      continue
    }
    if (summary.newConcepts >= MAX_NEW_CONCEPTS) {
      drop('concept', 'over-limit', title)
      continue
    }
    const id = normalizeConceptId(raw?.id, title, aliases)
    if (!id) {
      drop('concept', 'invalid-id', title)
      continue
    }
    if (tree.nodes.some((node) => node.id === id && node.status !== 'archived')) {
      drop('concept', 'id-collision', id)
      continue
    }
    const node = {
      id,
      type: 'concept',
      title,
      aliases,
      definition,
      definitionOrigin: 'ai',
      status: 'proposed',
      batchId: batchId || null,
      createdAt: at,
      updatedAt: at,
      sources: [],
    }
    for (const occurrence of occurrences) {
      const block = sliceMap.get(occurrence.blockId)
      if (!block) continue
      if (node.sources.some((source) => source.blockId === occurrence.blockId)) continue
      node.sources.push(sourceFromBlock(block, chapterId, occurrence.role))
    }
    if (!node.sources.length) {
      drop('concept', 'no-valid-source', title)
      continue
    }
    tree.nodes.push(node)
    summary.newConcepts += 1
    touchedConcepts.add(node.id)
  }

  /* 3. 边：白名单、至少一条区内证据、prerequisite 不成环、contrast 对称 */
  for (const raw of parsed.edges) {
    const type = String(raw?.type || '')
    if (!TREE_RELATION_TYPES.includes(type)) {
      drop('edge', 'invalid-type', type)
      continue
    }
    let fromRaw = raw?.from
    let toRaw = raw?.to
    let fromNode = fromRaw ? (findActiveConcept(tree, fromRaw) || findPaperNode(tree, fromRaw)) : null
    let toNode = toRaw ? (findActiveConcept(tree, toRaw) || findPaperNode(tree, toRaw)) : null
    if (!fromNode || !toNode) {
      drop('edge', 'missing-endpoint', `${fromRaw}->${toRaw}`)
      continue
    }
    const conceptEdge = ['prerequisite', 'part_of', 'contrast'].includes(type)
    const paperEdge = ['proposes', 'supports', 'critiques', 'implements'].includes(type)
    // 模型偶尔把论文—概念边写成 paper → concept；按类型语义归正为 concept → paper。
    if (paperEdge && fromNode.type === 'paper' && toNode.type === 'concept') {
      ;[fromNode, toNode] = [toNode, fromNode]
    }
    let from = fromNode.id
    let to = toNode.id
    if (conceptEdge && (fromNode.type !== 'concept' || toNode.type !== 'concept' || from === to)) {
      drop('edge', 'invalid-concept-direction', `${from}->${to}`)
      continue
    }
    if (paperEdge && (fromNode.type !== 'concept' || toNode.type !== 'paper')) {
      drop('edge', 'invalid-paper-direction', `${from}->${to}`)
      continue
    }
    if (type === 'contrast' && from > to) [from, to] = [to, from]
    const key = edgeKey(from, type, to)
    const evidenceIds = (Array.isArray(raw?.evidence) ? raw.evidence : [])
      .map((item) => typeof item === 'string' ? item : item?.blockId)
      .filter((blockId) => sliceIds.has(blockId))
    if (!evidenceIds.length) {
      drop('edge', 'no-slice-evidence', key)
      continue
    }
    const claim = cleanText(raw?.claim || '', MAX_CLAIM + 1)
    const existing = findEdge(tree, key)
    if (existing) {
      if (existing.status === 'archived') {
        drop('edge', 'suppressed', key)
        continue
      }
      let added = 0
      for (const blockId of evidenceIds) {
        if ((existing.evidence || []).some((item) => item.blockId === blockId && item.chapterId === chapterId)) continue
        const block = sliceMap.get(blockId)
        if (!block) continue
        existing.evidence.push(evidenceFromBlock(block, chapterId))
        added += 1
      }
      if (added) {
        existing.updatedAt = at
        summary.newSources += added
        touchedEdges.add(existing.key)
        summary.reusedEdges += 1
      } else {
        touchedEdges.add(existing.key)
      }
      continue
    }
    if (!claim || chars(claim) > MAX_CLAIM) {
      drop('edge', 'invalid-claim', key)
      continue
    }
    if (!edgeEndpointsExist(tree, from, to)) {
      drop('edge', 'missing-endpoint', key)
      continue
    }
    if (summary.newEdges >= MAX_NEW_EDGES) {
      drop('edge', 'over-limit', key)
      continue
    }
    const edge = {
      key,
      from,
      to,
      type,
      claim,
      evidence: evidenceIds.map((blockId) => evidenceFromBlock(sliceMap.get(blockId), chapterId)),
      status: 'proposed',
      batchId: batchId || null,
      createdAt: at,
      updatedAt: at,
    }
    tree.edges.push(edge)
    if (type === 'prerequisite' && hasPrerequisiteCycle(tree)) {
      tree.edges = tree.edges.filter((item) => item !== edge)
      drop('edge', 'prerequisite-cycle', key)
      continue
    }
    summary.newEdges += 1
    touchedEdges.add(key)
  }

  /* 4. 问题：绑定到本批新概念 / 新边 / 本片段里被触及的旧概念或边 */
  for (const raw of parsed.questions) {
    const target = normalizeQuestionTarget(raw?.target, tree)
    if (!target) {
      drop('question', 'missing-target', '')
      continue
    }
    const targetKey = questionTargetKey(target)
    const touched = target.kind === 'concept' ? touchedConcepts.has(target.id) : touchedEdges.has(targetKey.slice('edge:'.length))
    if (!touched) {
      drop('question', 'untouched-target', targetKey)
      continue
    }
    const question = cleanText(raw?.question || '', 300)
    if (!question) {
      drop('question', 'empty-question', targetKey)
      continue
    }
    if (/(?:以下哪|哪个选项|下列哪|是否|能不能|对不对|是不是)/.test(question)) {
      drop('question', 'choice-or-yesno', question.slice(0, 40))
      continue
    }
    const expectedPoints = [...new Set((Array.isArray(raw?.expectedPoints) ? raw.expectedPoints : []).map((item) => cleanText(item, 120)).filter(Boolean))]
    if (expectedPoints.length < 2) {
      drop('question', 'too-few-points', question.slice(0, 40))
      continue
    }
    const sourceBlockIds = [...new Set((Array.isArray(raw?.sourceBlockIds) ? raw.sourceBlockIds : []).map(String).filter((id) => sliceIds.has(id)))]
    if (!sourceBlockIds.length) {
      drop('question', 'no-slice-source', question.slice(0, 40))
      continue
    }
    const type = QUESTION_TYPES.includes(raw?.type) ? raw.type : 'recall'
    if (!QUESTION_KEYS.has(type)) continue
    const normalized = question.replace(/\s+/g, '').toLowerCase()
    const duplicate = tree.questions.some((item) => item.status !== 'dropped' && questionTargetKey(item.target) === targetKey && String(item.question || '').replace(/\s+/g, '').toLowerCase() === normalized)
    if (duplicate) {
      drop('question', 'duplicate', question.slice(0, 40))
      continue
    }
    if (summary.newQuestions >= MAX_QUESTIONS) {
      drop('question', 'over-limit', question.slice(0, 40))
      continue
    }
    const item = {
      id: `q_${randomUUID()}`,
      target,
      targetKey,
      type,
      question,
      expectedPoints,
      sourceBlockIds,
      reason: cleanText(raw?.reason || '', 160),
      status: targetConfirmed(tree, target) ? 'active' : 'pending',
      batchId: batchId || null,
      createdAt: at,
      updatedAt: at,
      reviewItemId: null,
    }
    tree.questions.push(item)
    summary.newQuestions += 1
    if (item.status === 'active') activatedQuestions.push(item.id)
  }

  /* 5. 推进水位 */
  const chapterEntry = extraction.chapters[chapterId] || (extraction.chapters[chapterId] = {})
  chapterEntry.contentHash = chapterBlocks.contentHash
  chapterEntry.throughBlockId = slice[slice.length - 1]?.id || chapterEntry.throughBlockId || null
  chapterEntry.lastBatchId = batchId || chapterEntry.lastBatchId || null
  chapterEntry.batchSeq = batchSeq ?? chapterEntry.batchSeq ?? 0
  chapterEntry.updatedAt = at
  chapterEntry.lastError = null
  chapterEntry.lastSummary = {
    at,
    batchId: batchId || null,
    ...summary,
  }
  chapterEntry.lastSummary.activatedQuestions = activatedQuestions.length

  const droppedReasons = {}
  for (const item of dropped) droppedReasons[item.reason] = (droppedReasons[item.reason] || 0) + 1
  summary.parsed = {
    concepts: parsed.concepts.length,
    edges: parsed.edges.length,
    questions: parsed.questions.length,
  }
  summary.droppedReasons = droppedReasons
  return {
    summary: { ...summary, dropped: dropped.length, activatedQuestions: activatedQuestions.length },
    dropped,
    activatedQuestions,
    batchId: batchId || null,
  }
}

export function treeStats(tree) {
  const nodes = Array.isArray(tree?.nodes) ? tree.nodes : []
  const edges = Array.isArray(tree?.edges) ? tree.edges : []
  const active = (item) => item.status !== 'archived'
  const concepts = nodes.filter((node) => node.type === 'concept' && active(node))
  const papers = nodes.filter((node) => node.type === 'paper' && active(node))
  const activeEdges = edges.filter(active)
  const pendingNodes = nodes.filter((node) => node.status === 'proposed')
  const pendingEdges = edges.filter((edge) => edge.status === 'proposed')
  const pendingBatches = new Set([...pendingNodes, ...pendingEdges].map((item) => item.batchId).filter(Boolean))
  return {
    concepts: concepts.length,
    papers: papers.length,
    edges: activeEdges.length,
    pending: pendingNodes.length + pendingEdges.length,
    pendingBatches: pendingBatches.size,
    proposedConcepts: pendingNodes.filter((node) => node.type === 'concept').length,
    proposedPapers: pendingNodes.filter((node) => node.type === 'paper').length,
    proposedEdges: pendingEdges.length,
    pendingQuestions: (tree?.questions || []).filter((question) => question.status === 'pending').length,
    confirmed: nodes.filter((node) => node.status === 'confirmed').length + edges.filter((edge) => edge.status === 'confirmed').length,
  }
}

export function normalizeQuestion(raw, tree, context = {}) {
  const target = normalizeQuestionTarget(raw?.target, tree)
  if (!target) return null
  return {
    id: raw?.id || `q_${randomUUID()}`,
    target,
    targetKey: questionTargetKey(target),
    type: QUESTION_TYPES.includes(raw?.type) ? raw.type : 'recall',
    question: cleanText(raw?.question || '', 300),
    expectedPoints: [...new Set((raw?.expectedPoints || []).map((item) => cleanText(item, 120)).filter(Boolean))],
    sourceBlockIds: [...new Set((raw?.sourceBlockIds || []).map(String).filter(Boolean))],
    reason: cleanText(raw?.reason || '', 160),
    status: raw?.status || 'pending',
    batchId: raw?.batchId || null,
    createdAt: raw?.createdAt || context.at || new Date().toISOString(),
    updatedAt: raw?.updatedAt || context.at || new Date().toISOString(),
    reviewItemId: raw?.reviewItemId || null,
  }
}

export { targetConfirmed, questionTargetKey }

export const TREE_LIMITS = {
  newConcepts: MAX_NEW_CONCEPTS,
  newEdges: MAX_NEW_EDGES,
  questions: MAX_QUESTIONS,
  definitionChars: MAX_DEFINITION,
  claimChars: MAX_CLAIM,
}
