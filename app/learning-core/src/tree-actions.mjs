/**
 * 知识树的状态迁移：确认、拒绝、合并、改定义，以及题目生效 / 撤销。
 * 设计 docs/design/20 §2.5、§4.2、§5.3。
 * 就地修改传入的 tree，由 TreeStore.mutate 负责原子落盘。
 */
import { randomUUID } from 'node:crypto'
import { TreeError, edgeKey } from './tree-store.mjs'

function iso(now) {
  return now instanceof Date ? now.toISOString() : new Date(now || Date.now()).toISOString()
}

function nodeById(tree, id) {
  return tree.nodes.find((node) => node.id === id) || null
}

function edgeByKey(tree, key) {
  return tree.edges.find((edge) => edge.key === key) || null
}

function targetKey(target) {
  if (target?.kind === 'concept') return target.id
  if (target?.kind === 'edge') return `edge:${edgeKey(target.from, target.type, target.to)}`
  return ''
}

function targetIsConfirmed(tree, target) {
  if (target?.kind === 'concept') return nodeById(tree, target.id)?.status === 'confirmed'
  if (target?.kind === 'edge') {
    const edge = edgeByKey(tree, edgeKey(target.from, target.type, target.to))
    if (!edge || edge.status !== 'confirmed') return false
    return [edge.from, edge.to].every((id) => {
      const node = nodeById(tree, id)
      return node && node.status !== 'archived' && (node.type === 'paper' || node.status === 'confirmed')
    })
  }
  return false
}

/** 待确认题目里，目标已经确认的转为 active。返回本次生效的题目。 */
export function activateQuestions(tree, now = new Date()) {
  const at = iso(now)
  const activated = []
  for (const question of tree.questions || []) {
    if (question.status !== 'pending') continue
    if (!targetIsConfirmed(tree, question.target)) continue
    question.status = 'active'
    question.activatedAt = at
    question.updatedAt = at
    activated.push(question)
  }
  return activated
}

/** 目标已归档 / 不存在 / 被删的题目一起作废；返回需要暂停的复习卡 id。 */
function dropQuestionsForTargets(tree, isTargetGone, now, reason) {
  const at = iso(now)
  const dropped = []
  for (const question of tree.questions || []) {
    if (question.status === 'dropped') continue
    if (!isTargetGone(question.target)) continue
    question.status = 'dropped'
    question.droppedReason = reason
    question.updatedAt = at
    dropped.push(question)
  }
  return dropped
}

function confirmNode(tree, node, at, result) {
  if (!node) throw new TreeError('not-found', '节点不存在', 404)
  if (node.status === 'archived') throw new TreeError('archived', '这个节点已经归档，不能确认', 400)
  if (node.type === 'paper') {
    if (node.status !== 'confirmed') { node.status = 'confirmed'; node.updatedAt = at }
    return
  }
  if (node.status !== 'confirmed') {
    node.status = 'confirmed'
    node.updatedAt = at
    result.confirmedNodes.push(node.id)
  }
}

function confirmEdge(tree, edge, at, result) {
  if (!edge) throw new TreeError('not-found', '这条关系不存在', 404)
  if (edge.status === 'archived') throw new TreeError('archived', '这条关系已经归档，不能确认', 400)
  const endpoints = [edge.from, edge.to].map((id) => nodeById(tree, id))
  if (endpoints.some((node) => !node || node.status === 'archived')) {
    throw new TreeError('missing-endpoint', '关系的端点不存在或已归档', 400)
  }
  for (const node of endpoints) confirmNode(tree, node, at, result)
  if (edge.status !== 'confirmed') {
    edge.status = 'confirmed'
    edge.updatedAt = at
    result.confirmedEdges.push(edge.key)
  }
}

/**
 * 确认节点 / 边 / 整批。确认边时自动确认它的新端点（设计 §5.2）。
 * @param {{kind:'concept'|'paper'|'edge'|'batch', id?:string, batchId?:string}} input
 */
export function confirmTarget(tree, input, now = new Date()) {
  const at = iso(now)
  const result = { confirmedNodes: [], confirmedEdges: [], activatedQuestions: [] }
  const kind = input?.kind
  if (kind === 'concept' || kind === 'paper') {
    confirmNode(tree, nodeById(tree, input.id), at, result)
  } else if (kind === 'edge') {
    confirmEdge(tree, edgeByKey(tree, input.id), at, result)
  } else if (kind === 'batch') {
    const batchId = input.batchId
    if (!batchId) throw new TreeError('invalid-batch', '缺少 batchId', 400)
    for (const node of tree.nodes) {
      if (node.status === 'proposed' && node.batchId === batchId) confirmNode(tree, node, at, result)
    }
    for (const edge of tree.edges) {
      if (edge.status === 'proposed' && edge.batchId === batchId) confirmEdge(tree, edge, at, result)
    }
  } else {
    throw new TreeError('invalid-kind', '只能确认概念、论文、关系或整批', 400)
  }
  result.activatedQuestions = activateQuestions(tree, now).map((question) => question.id)
  return result
}

function archiveNode(tree, node, at, reason, extra = {}) {
  node.status = 'archived'
  node.archivedReason = reason
  node.archivedAt = at
  node.updatedAt = at
  Object.assign(node, extra)
  for (const edge of tree.edges) {
    if (edge.status === 'archived') continue
    if (edge.from !== node.id && edge.to !== node.id) continue
    edge.status = 'archived'
    edge.archivedReason = 'endpoint-archived'
    edge.archivedAt = at
    edge.updatedAt = at
  }
}

/**
 * 拒绝 / 删除。proposed 的进拒绝抑制；confirmed 的删除后不再参与展示。
 * 被拒绝节点的标题和别名会留在归档里，后续抽取据此抑制（§2.5）。
 */
export function rejectTarget(tree, input, now = new Date()) {
  const at = iso(now)
  const kind = input?.kind
  const droppedQuestions = []
  const isGone = (target) => {
    if (target?.kind === 'concept') return !nodeById(tree, target.id) || nodeById(tree, target.id).status === 'archived'
    if (target?.kind === 'edge') {
      const edge = edgeByKey(tree, edgeKey(target.from, target.type, target.to))
      return !edge || edge.status === 'archived'
    }
    return false
  }
  if (kind === 'concept' || kind === 'paper') {
    const node = nodeById(tree, input.id)
    if (!node) throw new TreeError('not-found', '节点不存在', 404)
    archiveNode(tree, node, at, 'rejected')
    droppedQuestions.push(...dropQuestionsForTargets(tree, isGone, now, 'target-rejected'))
  } else if (kind === 'edge') {
    const edge = edgeByKey(tree, input.id)
    if (!edge) throw new TreeError('not-found', '这条关系不存在', 404)
    edge.status = 'archived'
    edge.archivedReason = 'rejected'
    edge.archivedAt = at
    edge.updatedAt = at
    droppedQuestions.push(...dropQuestionsForTargets(tree, isGone, now, 'target-rejected'))
  } else if (kind === 'batch') {
    const batchId = input.batchId
    if (!batchId) throw new TreeError('invalid-batch', '缺少 batchId', 400)
    for (const node of tree.nodes) {
      if (node.status === 'proposed' && node.batchId === batchId) archiveNode(tree, node, at, 'rejected')
    }
    for (const edge of tree.edges) {
      if (edge.status === 'proposed' && edge.batchId === batchId) {
        edge.status = 'archived'
        edge.archivedReason = 'rejected'
        edge.archivedAt = at
        edge.updatedAt = at
      }
    }
    droppedQuestions.push(...dropQuestionsForTargets(tree, isGone, now, 'target-rejected'))
  } else {
    throw new TreeError('invalid-kind', '只能拒绝概念、论文、关系或整批', 400)
  }
  return {
    droppedQuestions: droppedQuestions.map((question) => question.id),
    reviewItemIds: droppedQuestions.map((question) => question.reviewItemId).filter(Boolean),
  }
}

/**
 * 合并两个概念：来源和边改指目标，源节点归档并记 mergedInto。
 * 返回需要改指的复习卡目标。
 */
export function mergeConcepts(tree, input, now = new Date()) {
  const at = iso(now)
  const from = nodeById(tree, input?.fromId)
  const to = nodeById(tree, input?.toId)
  if (!from || from.type !== 'concept') throw new TreeError('not-found', '要合并的概念不存在', 404)
  if (!to || to.type !== 'concept') throw new TreeError('not-found', '目标概念不存在', 404)
  if (from.id === to.id) throw new TreeError('invalid-merge', '不能合并到自己', 400)
  if (from.status === 'archived' || to.status === 'archived') throw new TreeError('archived', '不能合并已归档的概念', 400)

  let movedSources = 0
  for (const source of from.sources || []) {
    if ((to.sources || []).some((item) => item.blockId === source.blockId)) continue
    to.sources.push({ ...source })
    movedSources += 1
  }
  to.updatedAt = at

  const keyMap = new Map()
  const retargets = []
  const merged = []
  for (const edge of tree.edges) {
    if (edge.status === 'archived') continue
    if (edge.from !== from.id && edge.to !== from.id) continue
    const oldKey = edge.key
    let a = edge.from === from.id ? to.id : edge.from
    let b = edge.to === from.id ? to.id : edge.to
    if (a === b) {
      edge.status = 'archived'
      edge.archivedReason = 'merged'
      edge.mergedInto = null
      edge.archivedAt = at
      edge.updatedAt = at
      continue
    }
    if (edge.type === 'contrast' && a > b) [a, b] = [b, a]
    const newKey = edgeKey(a, edge.type, b)
    const existing = edgeByKey(tree, newKey)
    if (existing && existing !== edge) {
      if (existing.status === 'archived') {
        edge.status = 'archived'
        edge.archivedReason = 'merged'
        edge.mergedInto = newKey
        edge.archivedAt = at
        edge.updatedAt = at
        continue
      }
      for (const evidence of edge.evidence || []) {
        if ((existing.evidence || []).some((item) => item.blockId === evidence.blockId && item.chapterId === evidence.chapterId)) continue
        existing.evidence.push({ ...evidence })
      }
      if (edge.status === 'confirmed' || existing.status === 'confirmed') existing.status = 'confirmed'
      existing.updatedAt = at
      edge.status = 'archived'
      edge.archivedReason = 'merged'
      edge.mergedInto = newKey
      edge.archivedAt = at
      edge.updatedAt = at
      keyMap.set(oldKey, newKey)
      merged.push(oldKey)
      continue
    }
    edge.from = a
    edge.to = b
    edge.key = newKey
    edge.updatedAt = at
    keyMap.set(oldKey, newKey)
  }

  from.status = 'archived'
  from.archivedReason = 'merged'
  from.mergedInto = to.id
  from.archivedAt = at
  from.updatedAt = at

  for (const question of tree.questions || []) {
    if (question.status === 'dropped') continue
    if (question.target?.kind === 'concept' && question.target.id === from.id) {
      question.target = { kind: 'concept', id: to.id }
      question.targetKey = targetKey(question.target)
      question.updatedAt = at
      retargets.push({ question, target: question.target })
    } else if (question.target?.kind === 'edge') {
      const oldKey = edgeKey(question.target.from, question.target.type, question.target.to)
      const newKey = keyMap.get(oldKey)
      if (!newKey) continue
      const edge = edgeByKey(tree, newKey)
      if (!edge || edge.status === 'archived') {
        question.status = 'dropped'
        question.droppedReason = 'merged-target-gone'
        question.updatedAt = at
        continue
      }
      question.target = { kind: 'edge', from: edge.from, type: edge.type, to: edge.to }
      question.targetKey = targetKey(question.target)
      question.updatedAt = at
      retargets.push({ question, target: question.target })
    }
  }

  // 合并后可能出现同目标同问题，去重只留最早一条。
  const seen = new Set()
  for (const question of tree.questions || []) {
    if (question.status === 'dropped') continue
    const key = `${questionTargetKey(question)}|${String(question.question || '').replace(/\s+/g, '').toLowerCase()}`
    if (seen.has(key)) {
      question.status = 'dropped'
      question.droppedReason = 'merged-duplicate'
      question.updatedAt = at
    } else {
      seen.add(key)
    }
  }

  activateQuestions(tree, now)
  return {
    movedSources,
    mergedEdges: merged,
    retargets: retargets.map((item) => ({
      questionId: item.question.id,
      reviewItemId: item.question.reviewItemId || null,
      targetKind: item.target.kind,
      targetId: item.target.kind === 'concept' ? item.target.id : edgeKey(item.target.from, item.target.type, item.target.to),
    })),
  }
}

function questionTargetKey(question) {
  return targetKey(question?.target)
}

/** 用户手改概念定义（原稿语义不变，definitionOrigin 标为 user）。 */
export function updateDefinition(tree, input, now = new Date()) {
  const node = nodeById(tree, input?.id)
  if (!node || node.type !== 'concept') throw new TreeError('not-found', '概念不存在', 404)
  if (node.status === 'archived') throw new TreeError('archived', '这个概念已经归档', 400)
  const definition = String(input?.definition || '').replace(/\s+/g, ' ').trim()
  if (!definition) throw new TreeError('invalid-definition', '定义不能为空', 400)
  if (Array.from(definition).length > 120) throw new TreeError('invalid-definition', '定义最多 120 字', 400)
  node.definition = definition
  node.definitionOrigin = 'user'
  node.updatedAt = iso(now)
  return { id: node.id, definition: node.definition }
}

export { targetKey, targetIsConfirmed }

export function makeQuestionId() {
  return `q_${randomUUID()}`
}
