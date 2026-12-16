/**
 * Host-facing service: one object the DSH plugin routes and tools can share.
 * No HTTP / no DSH imports so it stays unit-testable.
 */
import path from 'node:path'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { WikiStore } from './wiki-store.mjs'
import { ReviewStore, validateItem } from './review-store.mjs'

function countSections(html) {
  return (String(html || '').match(/<h2[\s>]/gi) || []).length
}

export class LearningService {
  /**
   * @param {{root?:string, topic?:string, now?:() => Date}} [options]
   */
  constructor(options = {}) {
    this.root = path.resolve(options.root || path.join(process.env.HOME || '.', '.dsh/learning'))
    this.topic = options.topic || 'LLM RL'
    this.referenceDir = options.referenceDir || null
    this.contentDir = fileURLToPath(new URL('../content/chapters/', import.meta.url))
    this.wiki = new WikiStore(path.join(this.root, 'wiki'), { topic: this.topic })
    this.review = new ReviewStore(path.join(this.root, 'workbench.db'), {
      now: options.now ? () => options.now().getTime() : undefined,
    })
    this.petEveryPercent = normalizePetStep(options.petEveryPercent)
    this.petContextPath = path.join(this.root, 'pet-context.md')
    this.#ready = false
  }

  #ready = false

  async init() {
    if (this.#ready) return this
    await this.wiki.init()
    await mkdir(this.root, { recursive: true })
    try {
      await writeFile(this.petContextPath, PET_CONTEXT_DEFAULT, { encoding: 'utf8', flag: 'wx' })
    } catch (error) {
      if (error?.code !== 'EEXIST') throw error
    }
    this.#ready = true
    return this
  }

  async status() {
    await this.init()
    const pages = await this.wiki.listPages()
    return {
      ok: true,
      root: this.root,
      topic: this.topic,
      pages: pages.length,
      due: this.review.stats().due,
      reviews: this.review.stats(),
      recentNotes: this.review.recentNotes(3),
      pet: {
        everyPercent: this.petEveryPercent,
        contextPath: this.petContextPath,
      },
    }
  }

  async getMaterial(id) {
    await this.init()
    if (!this.referenceDir) throw new Error('没有配置 referenceDir')
    const materials = JSON.parse(await readFile(path.join(this.contentDir, '../materials.json'), 'utf8'))
    const meta = materials[id]
    if (!meta) throw new Error(`素材不存在：${id}`)
    const absPath = path.resolve(this.referenceDir, meta.file)
    const base = path.resolve(this.referenceDir)
    if (!absPath.startsWith(base + path.sep)) throw new Error('素材路径不合法')
    return { id, title: meta.title, file: meta.file, absPath }
  }

  /** 固定的小梯提问 context；用户直接编辑这个文件，下一次提问就生效。 */
  async petContext() {
    await this.init()
    let text = ''
    try { text = await readFile(this.petContextPath, 'utf8') } catch (error) {
      if (error?.code !== 'ENOENT') throw error
    }
    return text.trim() || PET_CONTEXT_DEFAULT
  }

  /**
   * 用「已读上文」生成一个问题。llm(prompt, system) 由 Host 注入，服务本身可单测。
   */
  async petQuestion(input, llm) {
    await this.init()
    if (typeof llm !== 'function') {
      const error = new Error('当前 Host 没有可用的 LLM；小梯暂时不能提问')
      error.code = 'llm-unavailable'
      throw error
    }
    const chapterId = String(input?.chapterId || '').trim()
    if (!chapterId) throw new Error('缺少章节')
    const chapter = await this.readChapter(chapterId)
    const percent = clampPercent(input?.percent)
    const readText = String(input?.readText || '').trim().slice(-PET_READ_LIMIT)
    if (!readText) throw new Error('还没有可用的已读上文')
    const context = (await this.petContext()).slice(0, 12_000)
    const prompt = buildPetQuestionPrompt({
      chapterId,
      chapterTitle: chapter.chapter.title,
      percent,
      readText,
    })
    const raw = await llm(prompt, context)
    const question = cleanPetQuestion(raw)
    if (!question) throw new Error('模型没有给出问题')
    return {
      ok: true,
      question,
      progress: percent,
      chapterId,
      chapterTitle: chapter.chapter.title,
    }
  }

  async getTree() {
    await this.init()
    const chapters = (await this.listChapters()).chapters
    const pages = await this.wiki.listPages()
    const chapterIds = new Set(chapters.map((chapter) => chapter.id))
    const nodes = [
      { id: 'root', kind: 'root', title: this.topic },
      ...chapters.map((chapter) => ({
        id: `chapter:${chapter.id}`,
        kind: 'chapter',
        title: chapter.title,
        chapterId: chapter.id,
        notes: chapter.notes,
        edited: chapter.edited,
        read: chapter.read,
      })),
    ]
    const edges = chapters.map((chapter) => ({ from: 'root', to: `chapter:${chapter.id}` }))
    for (const meta of pages) {
      const page = await this.wiki.readPage(meta.slug)
      const content = page?.content || ''
      const found = [...new Set((content.match(/\bch\d{2}\b/g) || []).filter((id) => chapterIds.has(id)))]
      const parent = found.length ? `chapter:${found[0]}` : 'root'
      nodes.push({
        id: `page:${meta.slug}`,
        kind: 'page',
        title: meta.title || meta.slug,
        slug: meta.slug,
        summary: meta.summary || '',
        pageType: meta.type || 'concept',
        sources: meta.sources || 0,
        chapters: found,
      })
      edges.push({ from: parent, to: `page:${meta.slug}` })
    }
    return { ok: true, tree: { root: this.topic, nodes, edges } }
  }

  async listChapters() {
    await this.init()
    const index = JSON.parse(await readFile(path.join(this.contentDir, 'index.json'), 'utf8'))
    const chapters = []
    for (const chapter of index) {
      const htmlFile = chapter.html || chapter.file.replace(/\.md$/, '.html')
      let html = ''
      try { html = await readFile(path.join(this.contentDir, htmlFile), 'utf8') } catch { /* 没有 HTML 时保留 0 节 */ }
      chapters.push({
        ...chapter,
        sections: countSections(html),
        notes: this.review.listNotes(chapter.id).length,
        edited: Boolean(this.review.getChapterEdit(chapter.id)),
        read: Boolean(this.review.getChapterRead(chapter.id)),
      })
    }
    return { ok: true, chapters }
  }

  async readChapter(id) {
    await this.init()
    const index = JSON.parse(await readFile(path.join(this.contentDir, 'index.json'), 'utf8'))
    const chapter = index.find((entry) => entry.id === id)
    if (!chapter) throw new Error(`章节不存在：${id}`)
    const markdown = await readFile(path.join(this.contentDir, chapter.file), 'utf8')
    const htmlFile = chapter.html || chapter.file.replace(/\.md$/, '.html')
    let html = null
    try { html = await readFile(path.join(this.contentDir, htmlFile), 'utf8') } catch { /* 老内容没有 html 时回退 Markdown */ }
    const edit = this.review.getChapterEdit(id)
    return {
      ok: true,
      chapter: { ...chapter, sections: countSections(html) },
      markdown,
      html: edit ? edit.html : html,
      canonicalHtml: html,
      edited: Boolean(edit),
      editedAt: edit ? edit.updatedAt : null,
      notes: this.review.listNotes(id),
    }
  }

  /**
   * 用户明确收下一章后才标记为读完。
   * 打开/读取章节本身不再改变完成状态，避免“点开即读完”的虚假进度。
   */
  async markChapterRead(id) {
    await this.init()
    const index = JSON.parse(await readFile(path.join(this.contentDir, 'index.json'), 'utf8'))
    const chapter = index.find((entry) => entry.id === id)
    if (!chapter) {
      const error = new Error(`章节不存在：${id}`)
      error.code = 'chapter-not-found'
      throw error
    }
    this.review.markChapterRead(id)
    return { ok: true, chapterId: id, read: true }
  }

  async saveChapterEdit(chapterId, html) {
    await this.init()
    const clean = sanitizeEditedHtml(html)
    const edit = this.review.saveChapterEdit(chapterId, clean)
    await this.wiki.appendLog({
      phase: 'chapter.edit',
      outcome: 'saved',
      metadata: { chapter: chapterId },
      summary: `保存 ${chapterId} 的阅读页编辑`,
    })
    return { ok: true, edit }
  }

  async resetChapterEdit(chapterId) {
    await this.init()
    this.review.resetChapterEdit(chapterId)
    await this.wiki.appendLog({
      phase: 'chapter.edit',
      outcome: 'reset',
      metadata: { chapter: chapterId },
      summary: `恢复 ${chapterId} 的原文`,
    })
    return { ok: true }
  }

  async addNote(input) {
    await this.init()
    return { ok: true, note: this.review.addNote(input) }
  }

  async deleteNote(id) {
    await this.init()
    this.review.deleteNote(id)
    return { ok: true }
  }

  async listNotes(chapterId) {
    await this.init()
    return { ok: true, notes: this.review.listNotes(chapterId) }
  }

  /**
   * One ingest pass. `llm(prompt, system) -> Promise<string>` is injected so
   * the service stays testable; the Host supplies ctx.llm.
   */
  async ingestChapter(chapterId, llm) {
    await this.init()
    if (typeof llm !== 'function') {
      const error = new Error('当前 Host 没有可用的 LLM；章末 ingest 暂不可用')
      error.code = 'llm-unavailable'
      throw error
    }
    const chapter = await this.readChapter(chapterId)
    const pages = await this.wiki.listPages()
    const notes = chapter.notes
    const source = chapter.markdown.slice(0, 28_000)
    const prompt = buildIngestPrompt({
      chapterId,
      chapterTitle: chapter.chapter.title,
      source,
      truncated: chapter.markdown.length > source.length,
      notes,
      pages,
    })
    const raw = await llm(prompt, INGEST_SYSTEM)
    const plan = parseIngestPlan(raw)
    const written = []
    for (const page of plan.pages) {
      const rawContent = page.content.trim().startsWith('#')
        ? page.content
        : `# ${page.title || page.slug}\n\n${page.content}`
      const content = sanitizeAiPage(rawContent)
      written.push(await this.wiki.writePage(page.slug, content, {
        actor: 'ai',
        reason: `ingest:${chapterId}`,
        summary: `从 ${chapterId} 整理页面「${page.title || page.slug}」`,
      }))
    }
    const allowed = new Set(written.map((page) => page.slug))
    const items = []
    for (const item of plan.reviewItems) {
      if (!allowed.has(item.pageSlug)) continue
      const candidate = { ...item, dueAt: this.review.now() }
      try {
        validateItem(candidate)
        items.push(candidate)
      } catch { /* 跳过不合格的问题卡，不让整次 ingest 失败 */ }
    }
    const ids = items.length ? this.review.addItems(items) : []
    await this.wiki.appendLog({
      phase: 'ingest.apply',
      outcome: 'applied',
      metadata: { chapter: chapterId, pages: written.length, reviews: ids.length },
      summary: `从 ${chapterId} 整理 ${written.length} 页、${ids.length} 张回顾卡`,
    })
    return { ok: true, pages: written.map((page) => page.slug), reviewIds: ids }
  }

  async deletePage(slug) {
    await this.init()
    return this.wiki.deletePage(slug)
  }

  async listPages() {
    await this.init()
    return { ok: true, pages: await this.wiki.listPages() }
  }

  async readIndex() {
    await this.init()
    const { readFile } = await import('node:fs/promises')
    return { ok: true, markdown: await readFile(this.wiki.indexPath, 'utf8') }
  }

  async readPage(slug) {
    await this.init()
    return { ok: true, page: await this.wiki.readPage(slug) }
  }

  async writePage(slug, content, options = {}) {
    await this.init()
    const page = await this.wiki.writePage(slug, content, {
      actor: options.actor || 'user',
      reason: options.reason || 'api',
      summary: options.summary,
      allowHumanEdit: Boolean(options.allowHumanEdit),
    })
    return { ok: true, page }
  }

  async restorePage(slug) {
    await this.init()
    return { ok: true, page: await this.wiki.restorePage(slug) }
  }

  async lint() {
    await this.init()
    return { ok: true, ...(await this.wiki.lint()) }
  }

  async due(limit = 3) {
    await this.init()
    return { ok: true, items: this.review.due({ limit }), stats: this.review.stats() }
  }

  async grade(itemId, grade, answer = '') {
    await this.init()
    return { ok: true, item: this.review.grade({ itemId, grade, answer }) }
  }

  async addReviewItems(items) {
    await this.init()
    const ids = this.review.addItems(items)
    return { ok: true, ids, stats: this.review.stats() }
  }

  close() {
    try { this.review.close() } catch { /* already closed */ }
  }
}

function sanitizeEditedHtml(html) {
  return String(html || '')
    .replace(/<script\b[\s\S]*?<\/script>/gi, '')
    .replace(/\son[a-z]+\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi, '')
    .replace(/javascript:/gi, '')
    .trim()
}

const PET_READ_LIMIT = 3200

/**
 * 写入 ~/.dsh/learning/pet-context.md 的默认稿。
 * 它只是一个初始值：Host 每次提问都重新读文件，用户可以直接改这个文件。
 */
const PET_CONTEXT_DEFAULT = `你是「小梯」，陪用户学 LLM 强化学习的一只橘色小动物。你的任务只有一个：根据用户刚刚读完的上文，提一个短小、具体、能让他停一下想一想的问题。

规则：
- 只使用「已读上文」里的内容，不提前问后文，不引入外部知识。
- 优先问「为什么」「两者差别」「如果……会怎样」，或者让用户用自己的话复述；不出选择题，不出能用「是/否」回答的问题。
- 问题要在一两句话内能回答，不要考细枝末节的数字或页码。
- 用中文，只输出问题本身，不超过 45 个字，不要加「问题：」前缀，不要解释。
- 如果上文没有足够信息，问：「到这儿为止，你觉得最反直觉的一点是什么？」
`

function normalizePetStep(value) {
  const step = Number(value)
  if (!Number.isFinite(step)) return 10
  return Math.min(100, Math.max(1, Math.round(step)))
}

function clampPercent(value) {
  const percent = Number(value)
  if (!Number.isFinite(percent)) return 0
  return Math.min(100, Math.max(0, Math.round(percent)))
}

function buildPetQuestionPrompt({ chapterId, chapterTitle, percent, readText }) {
  return `章节：${chapterId} · ${chapterTitle}
用户阅读进度：${percent}%

用户刚刚读到的上文（按阅读顺序，最后一段是当前阅读位置）：
"""
${readText}
"""

请只根据这段已读上文，向用户提一个问题。只输出问题本身。`
}

/** 模型偶尔会加前缀、引号或 Markdown；这里只留下一个短问题。 */
function cleanPetQuestion(raw) {
  let text = String(raw || '').replace(/\r/g, '').trim()
  text = text.replace(/^```[a-zA-Z]*\s*/, '').replace(/```$/, '').trim()
  const firstLine = text.split('\n').map((line) => line.trim()).find(Boolean) || ''
  text = firstLine
    .replace(/^[-*•]\s+/, '')
    .replace(/^(?:\d+[.、)]\s*)?/, '')
    .replace(/\*\*|__|`/g, '')
    .replace(/^(?:(?:小梯|问题|提问|问)\s*[：:]\s*)+/, '')
    .replace(/^["'“”‘’「」《》]+|["'“”‘’「」《》]+$/g, '')
    .trim()
  if (!text) return ''
  return text.slice(0, 120)
}

const INGEST_SYSTEM = `你是 RL 学习工作台的知识编辑。只输出 JSON，不要解释。课程文本是唯一事实来源；不确定就省略，不要编造。`

function buildIngestPrompt({ chapterId, chapterTitle, source, truncated, notes, pages }) {
  const notesText = notes.length
    ? notes.map((note, index) => `${index + 1}. [${note.sectionId || '未标节'}] ${note.quote ? `引用：${note.quote}\n` : ''}${note.body}`).join('\n')
    : '（本章还没有用户边注）'
  const pagesText = pages.length
    ? pages.map((page) => `- ${page.slug}：${page.title}`).join('\n')
    : '（Wiki 还没有页面）'
  return `请把下面这一章整理成个人 Wiki 页面，并生成回顾问题。

章节：${chapterId} · ${chapterTitle}
${truncated ? '注意：课程原文已截断，只基于可见部分整理。' : ''}

已有 Wiki 页面：
${pagesText}

用户边注：
${notesText}

课程原文（Markdown）：
"""
${source}
"""

输出 JSON（不要 Markdown 代码围栏）：
{
  "pages": [
    {
      "slug": "小写-连字符",
      "title": "页面标题",
      "content": "# 页面标题\n\n> 一句话\n\n## 它解决什么问题\n...\n\n## 关键机制\n...\n\n## 与其它概念\n...\n\n## 还没想通\n...\n\n## 来源\n- ${chapterId}.s3.2 · 本节标题"
    }
  ],
  "reviewItems": [
    {
      "pageSlug": "与 pages 里的 slug 一致",
      "question": "不看笔记，解释……",
      "expectedPoints": ["要点1", "要点2", "要点3"],
      "sourceBlockIds": ["${chapterId}.s3.2"],
      "reason": "为什么问这个人",
      "type": "why"
    }
  ]
}

硬规则：
- pages 1–2 个；每页 content 控制在 800–1400 个汉字；不要复制整章，不要贴长表格。
- 优先更新已有页面而不是新建碎片。
- 每个 page 必须省略「## 我的理解」这一节，Host 会保留用户原话。
- 每条课程性断言都要能在来源里找到；不要引入外部事实。
- 公式尽量用 Unicode / 纯文本（π、θ、Σ、≤、∇），不要用 LaTeX；必须写公式时用反引号包起来。
- reviewItems 3–4 条；每条至少 2 个 expectedPoints 和 1 个 sourceBlockIds。
- 问题不出选择题、不出 yes/no；优先 why / difference / apply。
- 章节号/小节号可以用 ${chapterId}.s3.2 这种形式。`
}

function sanitizeAiPage(content) {
  const withoutHuman = content.replace(/^##\s+我的理解\s*$[\s\S]*?(?=^##\s|\s*$)/m, '').replace(/\n{3,}/g, '\n\n').trimEnd()
  const section = '## 我的理解\n\n<!-- 这一节只写你自己的话；AI 不会改 -->\n'
  const marker = /^##\s+(来源|还没想通|与其它概念)\s*$/m.exec(withoutHuman)
  if (marker) return `${withoutHuman.slice(0, marker.index)}${section}\n${withoutHuman.slice(marker.index)}`
  return `${withoutHuman}\n\n${section}`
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

function extractJsonObjects(text) {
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

function parseIngestPlan(raw) {
  const text = String(raw || '').replace(/^```(?:json)?\s*/i, '').replace(/```\s*$/i, '').trim()
  const objects = extractJsonObjects(text)
  if (!objects.length) throw new Error('AI 没有返回 JSON 对象')
  const parsedObjects = []
  for (const object of objects) {
    try {
      parsedObjects.push(JSON.parse(object))
    } catch {
      try { parsedObjects.push(JSON.parse(escapeControlChars(object))) } catch { /* skip broken object */ }
    }
  }
  if (!parsedObjects.length) throw new Error('AI 返回的 JSON 无法解析')
  const pages = []
  const reviewItems = []
  const seenPages = new Set()
  const seenQuestions = new Set()
  for (const parsed of parsedObjects) {
    for (const page of Array.isArray(parsed.pages) ? parsed.pages : []) {
      const slug = String(page?.slug || '')
      if (!seenPages.has(slug) && /^[a-z0-9][a-z0-9-]{0,95}$/.test(slug) && String(page.content || '').trim()) {
        seenPages.add(slug)
        pages.push(page)
      }
    }
    for (const item of Array.isArray(parsed.reviewItems) ? parsed.reviewItems : []) {
      const question = String(item?.question || '')
      if (!seenQuestions.has(question)) {
        seenQuestions.add(question)
        reviewItems.push(item)
      }
    }
  }
  if (!pages.length) throw new Error('AI 没有返回任何合法 Wiki 页面')
  return { pages, reviewItems }
}

export async function openLearningService(options = {}) {
  return new LearningService(options).init()
}
