/**
 * V1 文件版 Wiki 存储。
 *
 * 设计约束（见 docs/design/08-LLM-Wiki-V1轻量实现.md）：
 * - 页面是 Markdown 文件，不存 SQLite；
 * - index.md 由本模块生成，不手写；
 * - log.md 只由本模块追加，agent 不直接改；
 * - `## 我的理解` 是用户区，AI 写入时保留旧内容。
 */
import { appendFile, mkdir, readFile, readdir, rm, writeFile } from 'node:fs/promises'
import { existsSync } from 'node:fs'
import path from 'node:path'

const SLUG_RE = /^[a-z0-9][a-z0-9-]{0,95}$/
const HISTORY_LIMIT = 20
const SECTION_HUMAN = '我的理解'
const SECTION_SOURCES = '来源'

export class WikiError extends Error {
  constructor(code, message) {
    super(message)
    this.name = 'WikiError'
    this.code = code
  }
}

const DEFAULT_AGENTS = `# LLM RL Wiki

## 规则
- \`index.md\` 与 \`log.md\` 由 Host 维护，不要手改。
- 一个概念一页；先更新已有页，再新建；页面保持扁平。
- 每条课程性断言必须有 \`block_id\` 来源；区分事实与推断。
- \`## 我的理解\` 只来自用户边注，AI 不能改。
- 矛盾显式保留，标「未解决」。
- 不复制 PDF / 视频；只存路径、页码、时间戳。
`

const DEFAULT_INDEX = `# LLM RL Wiki

内容目录由 Host 生成。先读这里，再读具体页面。

## 概念

- _还没有页面。_

## 章节

- _还没有页面。_
`

/**
 * @typedef {{slug:string,title:string,type:string,summary:string,sources:number,path:string}} PageInfo
 * @typedef {{slug:string,title:string,type:string,summary:string,sources:number,content:string}} Page
 */

export class WikiStore {
  /**
   * @param {string} root wiki 根目录
   * @param {{topic?:string, now?:() => Date}} [options]
   */
  constructor(root, options = {}) {
    this.root = path.resolve(root)
    this.topic = options.topic || 'LLM RL'
    this.now = options.now || (() => new Date())
  }

  get pagesDir() { return path.join(this.root, 'pages') }
  get historyDir() { return path.join(this.root, '.history') }
  get indexPath() { return path.join(this.root, 'index.md') }
  get logPath() { return path.join(this.root, 'log.md') }
  get agentsPath() { return path.join(this.root, 'AGENTS.md') }

  async init() {
    await mkdir(this.pagesDir, { recursive: true })
    await mkdir(this.historyDir, { recursive: true })
    await mkdir(path.join(this.root, 'raw'), { recursive: true })
    await ensureFile(this.agentsPath, DEFAULT_AGENTS)
    await ensureFile(this.indexPath, DEFAULT_INDEX.replace('# LLM RL Wiki', `# ${this.topic} Wiki`))
    await ensureFile(this.logPath, '# Change Log\n')
    return this.status()
  }

  async status() {
    const pages = await this.listPages()
    return {
      root: this.root,
      topic: this.topic,
      pages: pages.length,
      indexPath: this.indexPath,
      logPath: this.logPath,
    }
  }

  /** @returns {Promise<PageInfo[]>} */
  async listPages() {
    if (!existsSync(this.pagesDir)) return []
    const entries = await readdir(this.pagesDir, { withFileTypes: true })
    const pages = []
    for (const entry of entries) {
      if (!entry.isFile() || !entry.name.endsWith('.md')) continue
      const slug = entry.name.slice(0, -3)
      const content = await readFile(path.join(this.pagesDir, entry.name), 'utf8')
      pages.push({ slug, ...describePage(content), path: `pages/${entry.name}` })
    }
    return pages.sort((a, b) => a.title.localeCompare(b.title, 'zh-CN'))
  }

  /** @param {string} slug @returns {Promise<Page>} */
  async readPage(slug) {
    assertSlug(slug)
    const file = path.join(this.pagesDir, `${slug}.md`)
    if (!existsSync(file)) throw new WikiError('not-found', `页面不存在：${slug}`)
    const content = await readFile(file, 'utf8')
    return { slug, ...describePage(content), content }
  }

  /**
   * 写入/更新一页。
   * 默认保留旧的 `## 我的理解`，除非明确传 allowHumanEdit。
   * @param {string} slug
   * @param {string} content
   * @param {{reason?:string, summary?:string, actor?:'ai'|'user'|'host', allowHumanEdit?:boolean}} [options]
   */
  async writePage(slug, content, options = {}) {
    assertSlug(slug)
    if (typeof content !== 'string' || !content.trim()) {
      throw new WikiError('invalid-content', '页面内容不能为空')
    }
    await mkdir(this.pagesDir, { recursive: true })
    await mkdir(this.historyDir, { recursive: true })

    const file = path.join(this.pagesDir, `${slug}.md`)
    let next = content.trimEnd() + '\n'
    if (existsSync(file) && !options.allowHumanEdit) {
      const previous = await readFile(file, 'utf8')
      next = preserveHumanSection(previous, next)
    }

    if (existsSync(file)) {
      await this.#snapshot(slug, await readFile(file, 'utf8'))
    }
    await writeFile(file, next, 'utf8')
    await this.refreshIndex()
    await this.appendLog({
      phase: 'wiki.write',
      outcome: 'applied',
      metadata: {
        page: slug,
        actor: options.actor || 'ai',
        reason: options.reason || 'manual',
      },
      summary: options.summary || `写入页面「${slug}」`,
    })
    return this.readPage(slug)
  }

  /**
   * 删除一页（保留快照，便于手动找回）。
   * @param {string} slug
   */
  async deletePage(slug) {
    assertSlug(slug)
    const file = path.join(this.pagesDir, `${slug}.md`)
    if (!existsSync(file)) throw new WikiError('not-found', `页面不存在：${slug}`)
    await this.#snapshot(slug, await readFile(file, 'utf8'))
    await rm(file)
    await this.refreshIndex()
    await this.appendLog({
      phase: 'wiki.delete',
      outcome: 'applied',
      metadata: { page: slug },
      summary: `删除页面「${slug}」`,
    })
    return { ok: true }
  }

  /**
   * 恢复最近一次快照。
   * @param {string} slug
   */
  async restorePage(slug) {
    assertSlug(slug)
    const dir = path.join(this.historyDir, slug)
    if (!existsSync(dir)) throw new WikiError('no-history', `没有历史版本：${slug}`)
    const files = (await readdir(dir)).filter((f) => f.endsWith('.md')).sort()
    if (!files.length) throw new WikiError('no-history', `没有历史版本：${slug}`)
    const latest = files[files.length - 1]
    const content = await readFile(path.join(dir, latest), 'utf8')
    await this.writePage(slug, content, {
      allowHumanEdit: true,
      actor: 'host',
      reason: 'undo',
      summary: `恢复「${slug}」到 ${latest.replace(/\.md$/, '')}`,
    })
    await this.appendLog({
      phase: 'wiki.undo',
      outcome: 'applied',
      metadata: { page: slug, snapshot: latest },
      summary: `撤销并恢复「${slug}」`,
    })
    return this.readPage(slug)
  }

  async refreshIndex() {
    const pages = await this.listPages()
    const groups = { concept: [], chapter: [], other: [] }
    for (const page of pages) {
      const key = page.type === 'chapter' ? 'chapter' : page.type === 'concept' ? 'concept' : 'other'
      groups[key].push(page)
    }
    const lines = [`# ${this.topic} Wiki`, '', '内容目录由 Host 生成。先读这里，再读具体页面。', '']
    lines.push('## 概念', '')
    lines.push(...formatGroup(groups.concept), '')
    lines.push('## 章节', '')
    lines.push(...formatGroup(groups.chapter), '')
    if (groups.other.length) {
      lines.push('## 其它', '')
      lines.push(...formatGroup(groups.other), '')
    }
    const text = lines.join('\n').replace(/\n{3,}/g, '\n\n').trimEnd() + '\n'
    await writeFile(this.indexPath, text, 'utf8')
    return text
  }

  /**
   * @param {{phase:string,outcome:string,metadata?:Record<string,unknown>,summary?:string}} entry
   */
  async appendLog(entry) {
    const now = this.now()
    const date = now.toISOString().slice(0, 10)
    const timestamp = now.toISOString()
    const meta = Object.entries(entry.metadata || {})
      .filter(([, v]) => v !== undefined && v !== null)
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([k, v]) => `${k}=${fmt(v)}`)
    const header = [`outcome=${fmt(entry.outcome)}`, ...meta].join(' ')
    const summary = normalize(entry.summary || '').slice(0, 320) || 'No summary.'
    const block = `\n## [${date}] ${entry.phase} | ${header}\n- timestamp: ${timestamp}\n- summary: ${summary}\n`
    await appendFileSafe(this.logPath, block)
    return block
  }

  /**
   * 只报告，不自动修。
   * @returns {Promise<{pages:number, issues:Array<{kind:string,page:string,message:string}>}>}
   */
  async lint() {
    const pages = await this.listPages()
    const full = []
    for (const page of pages) {
      full.push({ ...page, content: await readFile(path.join(this.root, page.path), 'utf8') })
    }
    const issues = []
    const titles = new Map()
    const inbound = new Map(pages.map((p) => [p.slug, 0]))
    for (const page of full) {
      if (!page.title) issues.push({ kind: 'no-title', page: page.slug, message: '缺少 H1 标题' })
      if (!page.sources) issues.push({ kind: 'no-sources', page: page.slug, message: '缺少「## 来源」或来源为空' })
      if (!hasSection(page.content, SECTION_HUMAN)) {
        issues.push({ kind: 'no-human-section', page: page.slug, message: '缺少「## 我的理解」用户区' })
      }
      const titleKey = normalize(page.title).toLowerCase()
      if (titles.has(titleKey)) {
        issues.push({ kind: 'duplicate-title', page: page.slug, message: `标题与 ${titles.get(titleKey)} 重复` })
      } else {
        titles.set(titleKey, page.slug)
      }
      for (const target of extractPageLinks(page.content)) {
        if (inbound.has(target)) inbound.set(target, inbound.get(target) + 1)
      }
    }
    for (const [slug, count] of inbound) {
      if (count === 0 && full.length > 1) {
        issues.push({ kind: 'orphan', page: slug, message: '没有其它页面链接到它' })
      }
    }
    return { pages: full.length, issues }
  }

  async #snapshot(slug, content) {
    const dir = path.join(this.historyDir, slug)
    await mkdir(dir, { recursive: true })
    const stamp = this.now().toISOString().replace(/[:.]/g, '-')
    await writeFile(path.join(dir, `${stamp}.md`), content, 'utf8')
    const files = (await readdir(dir)).filter((f) => f.endsWith('.md')).sort()
    for (const file of files.slice(0, Math.max(0, files.length - HISTORY_LIMIT))) {
      await rm(path.join(dir, file), { force: true })
    }
  }
}

/** @param {string} topic @param {string} [root] */
export async function initWiki(root, options = {}) {
  const store = new WikiStore(root, options)
  await store.init()
  return store
}

/**
 * 解析页面的一行元信息。
 * @param {string} content
 */
export function describePage(content) {
  const fm = parseFrontmatter(content)
  const title = fm.title || firstHeading(content) || ''
  const summary = fm.summary || firstQuote(content) || firstParagraph(content) || '暂无摘要'
  const type = fm.type || 'concept'
  const sources = countSources(content)
  return { title, type, summary: truncate(summary, 150), sources }
}

/** @param {string} content */
export function parseFrontmatter(content) {
  if (!content.startsWith('---\n')) return {}
  const end = content.indexOf('\n---', 4)
  if (end < 0) return {}
  const body = content.slice(4, end)
  const data = {}
  for (const line of body.split('\n')) {
    const m = /^([A-Za-z0-9_-]+):\s*(.*)$/.exec(line.trim())
    if (m) data[m[1]] = m[2].replace(/^["']|["']$/g, '')
  }
  return data
}

/** @param {string} content */
export function firstHeading(content) {
  for (const line of stripFrontmatter(content).split('\n')) {
    const m = /^#\s+(.+?)\s*$/.exec(line)
    if (m) return m[1].trim()
  }
  return ''
}

/** @param {string} content */
export function firstQuote(content) {
  for (const line of stripFrontmatter(content).split('\n')) {
    if (line.startsWith('## ')) break
    const m = /^>\s+(.+?)\s*$/.exec(line)
    if (m) return m[1].replace(/^一句话[:：]\s*/, '').trim()
  }
  return ''
}

/** @param {string} content */
export function firstParagraph(content) {
  let inCode = false
  let inComment = false
  for (const line of stripFrontmatter(content).split('\n')) {
    const t = line.trim()
    if (t.startsWith('```')) { inCode = !inCode; continue }
    if (inCode) continue
    if (t.startsWith('<!--')) { inComment = true; continue }
    if (inComment) { if (t.includes('-->')) inComment = false; continue }
    if (!t || t.startsWith('#') || t.startsWith('>') || t.startsWith('- ') || t.startsWith('* ')) continue
    return t
  }
  return ''
}

/** @param {string} content */
export function countSources(content) {
  const lines = stripFrontmatter(content).split('\n')
  const start = lines.findIndex((l) => l.trim() === `## ${SECTION_SOURCES}`)
  if (start < 0) return 0
  let count = 0
  for (const line of lines.slice(start + 1)) {
    if (line.startsWith('## ')) break
    const t = line.trim()
    if (!t || t.startsWith('<!--')) continue
    if (/^[-*]\s+/.test(t)) count += 1
  }
  return count
}

/** @param {string} content @param {string} name */
export function hasSection(content, name) {
  return new RegExp(`^##\\s+${escapeRegExp(name)}\\s*$`, 'm').test(stripFrontmatter(content))
}

/**
 * 取一个 `## name` 区段的正文（不含标题）。
 * @param {string} content @param {string} name
 */
export function getSection(content, name) {
  const lines = content.split('\n')
  const start = lines.findIndex((l) => l.trim() === `## ${name}`)
  if (start < 0) return null
  let end = lines.length
  for (let i = start + 1; i < lines.length; i++) {
    if (/^##\s+/.test(lines[i])) { end = i; break }
  }
  return { start, end, body: lines.slice(start + 1, end).join('\n').trim() }
}

/**
 * 把旧页面的 `## 我的理解` 放回新内容。
 * 新内容没有这一节时，追加到「## 还没想通」/「## 来源」之前。
 * @param {string} previous @param {string} next
 */
export function preserveHumanSection(previous, next) {
  const old = getSection(previous, SECTION_HUMAN)
  if (!old) return next
  const incoming = getSection(next, SECTION_HUMAN)
  if (incoming) {
    const lines = next.split('\n')
    lines.splice(incoming.start + 1, incoming.end - incoming.start - 1, '', old.body, '')
    return lines.join('\n')
  }
  const marker = /^##\s+(还没想通|与其它概念|来源)\s*$/m.exec(next)
  const section = `\n## ${SECTION_HUMAN}\n\n${old.body}\n`
  if (marker) {
    return next.slice(0, marker.index) + section + '\n' + next.slice(marker.index)
  }
  return next.trimEnd() + '\n' + section
}

/** @param {string} content */
export function stripFrontmatter(content) {
  if (!content.startsWith('---\n')) return content
  const end = content.indexOf('\n---', 4)
  if (end < 0) return content
  return content.slice(end + 4)
}

/** @param {string} content */
export function extractPageLinks(content) {
  const out = []
  for (const m of content.matchAll(/\]\(pages\/([a-z0-9][a-z0-9-]*)\.md\)/g)) out.push(m[1])
  return out
}

function formatGroup(pages) {
  if (!pages.length) return ['- _还没有页面。_']
  return pages.map((p) => {
    const meta = p.sources ? ` _(sources: ${p.sources})_` : ''
    return `- [${p.title || p.slug}](pages/${p.slug}.md) - ${p.summary}${meta}`
  })
}

function assertSlug(slug) {
  if (typeof slug !== 'string' || !SLUG_RE.test(slug)) {
    throw new WikiError('invalid-slug', `页面 slug 不合法：${String(slug)}`)
  }
}

async function ensureFile(file, content) {
  if (existsSync(file)) return
  await mkdir(path.dirname(file), { recursive: true })
  await writeFile(file, content, { encoding: 'utf8', flag: 'wx' })
}

async function appendFileSafe(file, block) {
  await mkdir(path.dirname(file), { recursive: true })
  await appendFile(file, block, 'utf8')
}

function normalize(value) {
  return String(value ?? '').replace(/\s+/g, ' ').trim()
}

function truncate(text, max) {
  const value = normalize(text)
  return value.length <= max ? value : value.slice(0, max - 1).trimEnd() + '…'
}

function fmt(value) {
  const text = normalize(value)
  if (!text) return '""'
  return /[^a-zA-Z0-9_.:/+-]/.test(text) ? `"${text.replace(/"/g, "'")}"` : text
}

function escapeRegExp(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}
