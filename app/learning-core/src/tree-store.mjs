/**
 * 知识树的文件存储（设计 docs/design/20 §2.6）。
 *
 * - tree.json        唯一的树：nodes + edges + questions + meta
 * - extraction.json  每章抽取到哪、内容 hash、最近错误
 * - log.jsonl        追加式操作记录
 * - .history/        最近 20 份 tree.json 快照
 *
 * Host 单写者：本模块用一个进程内队列串行化所有 mutate；写临时文件后原子替换。
 */
import { appendFile, mkdir, readFile, readdir, rename, writeFile } from 'node:fs/promises'
import { existsSync } from 'node:fs'
import path from 'node:path'
import { randomUUID } from 'node:crypto'

const SNAPSHOT_LIMIT = 20

export class TreeError extends Error {
  constructor(code, message, status) {
    super(message)
    this.name = 'TreeError'
    this.code = code
    this.status = status
  }
}

export class TreeStore {
  /**
   * @param {string} root
   * @param {{topic?:string, now?:() => Date, snapshotLimit?: number}} [options]
   */
  constructor(root, options = {}) {
    this.root = path.resolve(root)
    this.topic = options.topic || 'LLM RL'
    this.now = options.now || (() => new Date())
    this.snapshotLimit = Math.max(1, Math.min(100, Number(options.snapshotLimit) || SNAPSHOT_LIMIT))
    this.#queue = Promise.resolve()
  }

  #queue

  get treePath() { return path.join(this.root, 'tree.json') }
  get extractionPath() { return path.join(this.root, 'extraction.json') }
  get logPath() { return path.join(this.root, 'log.jsonl') }
  get historyDir() { return path.join(this.root, '.history') }

  async init() {
    await mkdir(this.root, { recursive: true })
    await mkdir(this.historyDir, { recursive: true })
    if (!existsSync(this.treePath)) {
      await this.#atomicWrite(this.treePath, JSON.stringify(this.#defaultTree(), null, 2) + '\n')
    }
    if (!existsSync(this.extractionPath)) {
      await this.#atomicWrite(this.extractionPath, JSON.stringify({ chapters: {} }, null, 2) + '\n')
    }
    return this
  }

  #defaultTree() {
    return {
      schema: 1,
      topic: this.topic,
      revision: 0,
      updatedAt: this.now().toISOString(),
      nodes: [],
      edges: [],
      questions: [],
    }
  }

  async readTree() {
    let raw
    try {
      raw = JSON.parse(await readFile(this.treePath, 'utf8'))
    } catch (error) {
      if (error?.code === 'ENOENT') return this.#defaultTree()
      throw new TreeError('tree-corrupt', `知识树文件无法解析：${error.message}`)
    }
    return normalizeTree(raw, this.topic)
  }

  async readExtraction() {
    try {
      const raw = JSON.parse(await readFile(this.extractionPath, 'utf8'))
      return raw && typeof raw === 'object' ? { chapters: raw.chapters && typeof raw.chapters === 'object' ? raw.chapters : {} } : { chapters: {} }
    } catch (error) {
      if (error?.code === 'ENOENT') return { chapters: {} }
      // extraction.json 丢了最多导致重抽；不要让它卡住整棵树。
      return { chapters: {} }
    }
  }

  /**
   * 串行化的一次读-改-写。handler(tree, extraction) 可以同步或异步；
   * 只有内容真的变了才会写文件、递增 revision 并留快照。
   */
  async mutate(handler) {
    const run = async () => {
      const tree = await this.readTree()
      const extraction = await this.readExtraction()
      const beforeTree = JSON.stringify(tree)
      const beforeExtraction = JSON.stringify(extraction)
      const result = await handler(tree, extraction)
      const treeChanged = JSON.stringify(tree) !== beforeTree
      const extractionChanged = JSON.stringify(extraction) !== beforeExtraction
      if (treeChanged) {
        tree.revision = Number(tree.revision || 0) + 1
        tree.updatedAt = this.now().toISOString()
        await this.#snapshot()
        await this.#atomicWrite(this.treePath, JSON.stringify(tree, null, 2) + '\n')
      }
      if (extractionChanged) {
        await this.#atomicWrite(this.extractionPath, JSON.stringify(extraction, null, 2) + '\n')
      }
      return { result, treeChanged, extractionChanged, tree, extraction }
    }
    const next = this.#queue.then(run, run)
    this.#queue = next.then(() => undefined, () => undefined)
    return next
  }

  async appendLog(entry) {
    const line = JSON.stringify({ at: this.now().toISOString(), ...entry }) + '\n'
    await appendFile(this.logPath, line, 'utf8')
  }

  async #snapshot() {
    if (!existsSync(this.treePath)) return
    const existing = await readFile(this.treePath, 'utf8')
    const stamp = this.now().toISOString().replace(/[:.]/g, '-')
    const name = `tree-${stamp}-${randomUUID().slice(0, 8)}.json`
    await this.#atomicWrite(path.join(this.historyDir, name), existing)
    const files = (await readdir(this.historyDir)).filter((name) => name.startsWith('tree-') && name.endsWith('.json')).sort()
    while (files.length > this.snapshotLimit) {
      const oldest = files.shift()
      try {
        const { unlink } = await import('node:fs/promises')
        await unlink(path.join(this.historyDir, oldest))
      } catch { /* 清理旧快照失败不影响本次写入 */ }
    }
  }

  async #atomicWrite(file, content) {
    const tmp = `${file}.${process.pid}.${randomUUID()}.tmp`
    await writeFile(tmp, content, 'utf8')
    await rename(tmp, file)
  }
}

function normalizeTree(raw, topic) {
  const tree = raw && typeof raw === 'object' ? raw : {}
  return {
    schema: 1,
    topic: typeof tree.topic === 'string' && tree.topic ? tree.topic : topic,
    revision: Number.isFinite(tree.revision) ? tree.revision : 0,
    updatedAt: typeof tree.updatedAt === 'string' ? tree.updatedAt : new Date(0).toISOString(),
    nodes: Array.isArray(tree.nodes) ? tree.nodes : [],
    edges: Array.isArray(tree.edges) ? tree.edges : [],
    questions: Array.isArray(tree.questions) ? tree.questions : [],
  }
}

export const TREE_RELATION_TYPES = ['prerequisite', 'part_of', 'contrast', 'proposes', 'supports', 'critiques', 'implements']
export const TREE_SOURCE_ROLES = ['definition', 'mechanism', 'example', 'failure', 'contrast', 'practice']

export function edgeKey(from, type, to) {
  if (type === 'contrast' && String(from) > String(to)) return `${to}|${type}|${from}`
  return `${from}|${type}|${to}`
}
