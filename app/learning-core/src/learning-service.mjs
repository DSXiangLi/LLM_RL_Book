/**
 * Host-facing service: one object the DSH plugin routes and tools can share.
 * No HTTP / no DSH imports so it stays unit-testable.
 */
import path from 'node:path'
import { randomUUID } from 'node:crypto'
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
    this.petQuizzes = new Map()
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
      // 旧版默认稿只会问开放题；用户没改过时，升级成新的出题说明。
      try {
        const existing = await readFile(this.petContextPath, 'utf8')
        if (normalizePetContextText(existing) === normalizePetContextText(LEGACY_PET_CONTEXT_DEFAULT)) {
          await writeFile(this.petContextPath, PET_CONTEXT_DEFAULT, 'utf8')
        }
      } catch { /* 读不到就保持原样，下次再试 */ }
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
   * 兼容旧调用：出题并顺带返回题干。新流程请用 petQuiz。
   */
  async petQuestion(input, llm) {
    const result = await this.petQuiz(input, llm)
    return { ...result, question: result.quiz.question }
  }

  /**
   * 用「已读上文」出一道单选或判断题。答案与解析先留在服务端，判卷时才返回。
   * llm(prompt, system) 由 Host 注入，服务本身可单测。
   */
  async petQuiz(input, llm) {
    await this.init()
    if (typeof llm !== 'function') {
      const error = new Error('当前 Host 没有可用的 LLM；小梯暂时不能出题')
      error.code = 'llm-unavailable'
      throw error
    }
    const chapterId = String(input?.chapterId || '').trim()
    if (!chapterId) throw new Error('缺少章节')
    const chapter = await this.readChapter(chapterId)
    const percent = clampPercent(input?.percent)
    const readText = String(input?.readText || '').trim().slice(-PET_READ_LIMIT)
    const contextText = readText || String(chapter.markdown || '').trim().slice(0, PET_READ_LIMIT)
    if (!contextText) throw new Error('还没有可用的阅读内容')
    const context = (await this.petContext()).slice(0, 12_000)
    const prompt = buildPetQuizPrompt({
      chapterId,
      chapterTitle: chapter.chapter.title,
      percent,
      readText: contextText,
    })
    let quiz
    try {
      quiz = parsePetQuiz(await llm(prompt, context))
    } catch (firstError) {
      const retryPrompt = `${prompt}

上一次输出无法使用（${firstError.message || firstError}）。请严格按上面的 JSON 格式重新出一道题，只输出 JSON。`
      quiz = parsePetQuiz(await llm(retryPrompt, context))
    }
    const id = randomUUID()
    const record = {
      id,
      ...quiz,
      progress: percent,
      chapterId,
      chapterTitle: chapter.chapter.title,
      createdAt: Date.now(),
    }
    this.petQuizzes.set(id, record)
    this.prunePetQuizzes()
    return {
      ok: true,
      quiz: publicPetQuiz(record),
      progress: percent,
      chapterId,
      chapterTitle: chapter.chapter.title,
    }
  }

  /**
   * 判一道选择题。判卷只回一句短评；答错才附上正确答案与解析。
   */
  async petJudge(input) {
    this.prunePetQuizzes()
    const quizId = String(input?.quizId || '').trim()
    if (!quizId) throw new Error('缺少 quizId')
    const record = this.petQuizzes.get(quizId)
    if (!record) {
      const error = new Error('这道题已经过期了，让小梯再出一道')
      error.code = 'quiz-not-found'
      error.status = 404
      throw error
    }
    const picked = normalizePetPick(record, input?.answer)
    if (!picked) {
      const error = new Error('请选择一个选项')
      error.status = 400
      throw error
    }
    if (picked === record.answer) {
      return { ok: true, correct: true, verdict: '对了。', picked }
    }
    const answerText = optionText(record, record.answer)
    return {
      ok: true,
      correct: false,
      verdict: '还差一点。',
      picked,
      answer: record.answer,
      answerText,
      answerLabel: record.type === 'tf' ? answerText : `${record.answer}. ${answerText}`,
      explanation: record.explanation,
    }
  }

  /**
   * 反向交互：用户提问，交给 Host 注入的 LLM 推理后回答。
   */
  async petAsk(input, llm) {
    await this.init()
    if (typeof llm !== 'function') {
      const error = new Error('当前 Host 没有可用的 LLM；小梯暂时不能回答')
      error.code = 'llm-unavailable'
      throw error
    }
    const chapterId = String(input?.chapterId || '').trim()
    if (!chapterId) throw new Error('缺少章节')
    const question = String(input?.question || '').trim().slice(0, 1200)
    if (!question) throw new Error('想问什么？')
    const chapter = await this.readChapter(chapterId)
    const percent = clampPercent(input?.percent)
    const readText = String(input?.readText || '').trim().slice(-PET_ASK_READ_LIMIT)
    const contextText = readText || String(chapter.markdown || '').trim().slice(0, PET_ASK_READ_LIMIT)
    if (!contextText) throw new Error('还没有可用的阅读内容')
    const history = normalizePetHistory(input?.history)
    const prompt = buildPetAskPrompt({
      chapterId,
      chapterTitle: chapter.chapter.title,
      percent,
      readText: contextText,
      history,
      question,
    })
    const answer = cleanPetAnswer(await llm(prompt, PET_ASK_SYSTEM))
    if (!answer) throw new Error('小梯这次没有说话')
    return { ok: true, answer, chapterId, chapterTitle: chapter.chapter.title }
  }

  prunePetQuizzes(now = Date.now()) {
    for (const [id, record] of this.petQuizzes) {
      if (now - record.createdAt > PET_QUIZ_TTL_MS) this.petQuizzes.delete(id)
    }
    while (this.petQuizzes.size > PET_QUIZ_MAX) {
      const first = this.petQuizzes.keys().next().value
      this.petQuizzes.delete(first)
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
    this.petQuizzes.clear()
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
const PET_ASK_READ_LIMIT = 4800
const PET_QUIZ_TTL_MS = 45 * 60 * 1000
const PET_QUIZ_MAX = 80

/**
 * 写入 ~/.dsh/learning/pet-context.md 的默认稿。
 * 它只是一个初始值：Host 每次出题都重新读文件，用户可以直接改这个文件。
 */
const PET_CONTEXT_DEFAULT = `你是「小梯」，陪用户学 LLM 强化学习的一只橘色小动物。你会根据用户刚读过的内容，出一道单选题或判断题，考他有没有真正理解原理、能不能把原理用到一个新情形里。

出题规则：
- 只使用「已读上文」里的内容，不提前问后文，不引入外部知识。
- 考原理、成立条件、反例和迁移应用：优先问「为什么这样做」「换一个条件会怎样」「两种做法的关键差别」「哪种情形会失效」，不出只靠背数字或抄公式的题。
- 单选题 3–4 个选项，只有一个正确；干扰项要像样，但能被原文和原理排除。判断题要针对一个常见误解。
- 不考页码、人名、精确数字、缩写拼写这类细节。
- 用中文；公式用 Unicode，不用 LaTeX。
- 按用户消息里的 JSON 格式输出，只输出题目，不要解释。`

/** v1 的默认稿只会问开放题；没被用户改过时自动升级。 */
const LEGACY_PET_CONTEXT_DEFAULT = `你是「小梯」，陪用户学 LLM 强化学习的一只橘色小动物。你的任务只有一个：根据用户刚刚读完的上文，提一个短小、具体、能让他停一下想一想的问题。

规则：
- 只使用「已读上文」里的内容，不提前问后文，不引入外部知识。
- 优先问「为什么」「两者差别」「如果……会怎样」，或者让用户用自己的话复述；不出选择题，不出能用「是/否」回答的问题。
- 问题要在一两句话内能回答，不要考细枝末节的数字或页码。
- 用中文，只输出问题本身，不超过 45 个字，不要加「问题：」前缀，不要解释。
- 如果上文没有足够信息，问：「到这儿为止，你觉得最反直觉的一点是什么？」
`

function normalizePetContextText(value) {
  return String(value || '').replace(/\r\n/g, '\n').trim()
}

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

function buildPetQuizPrompt({ chapterId, chapterTitle, percent, readText }) {
  return `章节：${chapterId} · ${chapterTitle}
用户阅读进度：${percent}%

用户刚刚读到的上文（按阅读顺序，最后一段是当前阅读位置）：
"""
${readText}
"""

请根据这段已读内容，出一道能检验「是否真正理解原理、能否用到新情形」的题：
- 只出 1 题；类型二选一："single"（单选，3–4 个选项）或 "truefalse"（判断，对/错）。
- 只考这段已读内容：不提前问后文，不引入外部知识。
- 优先考原理、成立条件、反例、迁移应用；不要考页码、人名、精确数字、缩写这类记忆细节，也不要出「以上都对」。
- 单选题只有一个正确选项，干扰项要像样但要能被原文和原理排除。
- 题干要短、清楚；判断题针对一个常见误解。
- 用中文；公式用 Unicode，不用 LaTeX。
- 解析 1–2 句，说明正确选项为什么对，以及最常见的误解。

只输出一个 JSON 对象，不要 Markdown，不要解释：
{
  "type": "single",
  "question": "题干",
  "options": ["选项一", "选项二", "选项三", "选项四"],
  "answer": "B",
  "explanation": "为什么 B 对，以及最容易错在哪里。"
}

判断题格式：
{"type":"truefalse","question":"题干","answer":"对","explanation":"为什么对或错。"}`
}

const PET_ASK_SYSTEM = `你是「小梯」，陪用户学 LLM 强化学习的一只橘色小动物，也是严谨的学习伙伴。回答要有推理依据，直接、简洁、不绕弯。只基于给出的上下文和公认的 RL 原理说话；不确定或不在这章里的要明确说明。中文回答，不用 Markdown 标题或粗体，公式用 Unicode。`

function buildPetAskPrompt({ chapterTitle, percent, readText, history, question }) {
  const historyText = history.length
    ? history.map((item) => `${item.role === 'user' ? '用户' : '小梯'}：${item.text}`).join('\n')
    : '（还没有聊过）'
  return `章节：${chapterTitle}
用户阅读进度：${percent}%

用户刚刚读到的上文（按阅读顺序，最后一段是当前位置）：
"""
${readText}
"""

之前的对话：
${historyText}

用户现在问：${question}

请认真推理后回答：
1. 先用 2–4 句直接回答问题；
2. 如果答案依赖原文，补一句「依据：」并指出上文哪里支持；
3. 如果上文没有直接讲到，先说「这段没直接讲」，再按 RL 原理给出简短推理，明确标出这是推理，不要编造原文；
4. 如果用户的问题里有错误前提，先温和指出；
5. 中文，600 字以内，纯文本，不要 Markdown 标题或粗体，公式用 Unicode；不要反问用户。`
}

function normalizePetHistory(value) {
  if (!Array.isArray(value)) return []
  const out = []
  for (const item of value.slice(-8)) {
    const text = String(item?.text || item?.content || '').trim().slice(0, 600)
    if (!text) continue
    out.push({ role: item?.role === 'user' ? 'user' : 'pet', text })
  }
  return out.slice(-6)
}

function cleanPetText(value, limit) {
  return String(value || '')
    .replace(/\r/g, '')
    .replace(/\s+/g, ' ')
    .replace(/\*\*|__|`/g, '')
    .trim()
    .slice(0, limit)
}

function cleanPetAnswer(raw) {
  let text = String(raw || '').replace(/\r\n/g, '\n').trim()
  text = text.replace(/^```[a-zA-Z]*\s*/, '').replace(/```$/, '').trim()
  text = text.replace(/^(?:小梯|回答|答)\s*[：:]\s*/, '')
  if (!text) return ''
  return text.slice(0, 2000)
}

function stripCodeFence(raw) {
  return String(raw || '').trim().replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/i, '').trim()
}

function cleanPetOption(value) {
  const raw = value && typeof value === 'object'
    ? (value.text ?? value.label ?? value.content ?? '')
    : value
  return cleanPetText(raw, 120)
    .replace(/^[A-Da-d][.、:：)）]\s*/, '')
    .replace(/^[（(][A-Da-d][)）]\s*/, '')
}

function normalizeTruthAnswer(value) {
  if (typeof value === 'boolean') return value ? 'T' : 'F'
  if (typeof value === 'number') return value === 1 ? 'T' : value === 0 ? 'F' : ''
  const text = String(value ?? '').trim().toLowerCase().replace(/[。.!！\s]/g, '')
  if (['t', 'true', '对', '正确', '是', 'yes', 'y', '1'].includes(text)) return 'T'
  if (['f', 'false', '错', '错误', '不对', '不是', '否', 'no', 'n', '0'].includes(text)) return 'F'
  return ''
}

function normalizeChoiceAnswer(value, options) {
  if (typeof value === 'number' && Number.isInteger(value)) {
    if (value === 0) return options[0]?.key || ''
    const index = value - 1
    if (index >= 0 && index < options.length) return options[index].key
    return ''
  }
  const raw = String(value ?? '').trim()
  if (!raw) return ''
  const upper = raw.toUpperCase()
  if (options.some((option) => option.key === upper)) return upper
  const normalized = raw.replace(/\s+/g, '')
  const byText = options.find((option) => option.text.replace(/\s+/g, '') === normalized)
  if (byText) return byText.key
  const digit = /^([1-9])$/.exec(raw)
  if (digit) {
    const index = Number(digit[1]) - 1
    if (index >= 0 && index < options.length) return options[index].key
  }
  const embedded = /(?:选项?|^|[^A-Za-z])\s*([A-Da-d])(?:\s*[.、:：)）]|$)/.exec(raw)
  if (embedded) {
    const key = embedded[1].toUpperCase()
    if (options.some((option) => option.key === key)) return key
  }
  return ''
}

function normalizePetPick(record, value) {
  if (record.type === 'tf') return normalizeTruthAnswer(value)
  const raw = String(value ?? '').trim()
  if (!raw) return ''
  const upper = raw.toUpperCase()
  if (record.options.some((option) => option.key === upper)) return upper
  const byText = record.options.find((option) => option.text === raw)
  return byText ? byText.key : ''
}

function optionText(record, key) {
  return record.options.find((option) => option.key === key)?.text || ''
}

function parsePetQuiz(raw) {
  const text = stripCodeFence(raw)
  let data = null
  try { data = JSON.parse(text) } catch { /* 再从文本里找 JSON 对象 */ }
  if (!data) {
    for (const object of extractJsonObjects(text)) {
      try { data = JSON.parse(object); break } catch { /* 试下一个 */ }
    }
  }
  if (!data || typeof data !== 'object' || Array.isArray(data)) throw new Error('模型没有返回题目 JSON')

  const question = cleanPetText(data.question ?? data.prompt ?? data.stem ?? '', 220)
  if (!question) throw new Error('题目缺少题干')

  const rawType = String(data.type ?? '').trim().toLowerCase()
  const rawOptions = Array.isArray(data.options)
    ? data.options
    : Array.isArray(data.choices)
      ? data.choices
      : []
  let type = 'single'
  if (/true|false|tf|judge|boolean|判断|对错/.test(rawType)) type = 'tf'
  else if (/single|choice|单选/.test(rawType)) type = 'single'
  else if (!rawType && /判断|对错|是否正确/.test(question) && rawOptions.length === 2) type = 'tf'

  let options
  let answer
  if (type === 'tf') {
    options = [
      { key: 'T', text: '对' },
      { key: 'F', text: '错' },
    ]
    answer = normalizeTruthAnswer(data.answer ?? data.correct ?? data.correctAnswer ?? data.answerKey)
  } else {
    const texts = rawOptions.map(cleanPetOption).filter(Boolean)
    if (texts.length < 2) throw new Error('单选题需要 2 个以上选项')
    if (new Set(texts).size !== texts.length) throw new Error('单选题选项重复')
    options = texts.slice(0, 4).map((value, index) => ({ key: 'ABCD'[index], text: value }))
    answer = normalizeChoiceAnswer(data.answer ?? data.correct ?? data.correctAnswer ?? data.answerKey ?? data.answerIndex, options)
  }
  if (!answer) throw new Error('题目缺少正确选项')

  const explanation = cleanPetText(
    data.explanation ?? data.rationale ?? data.why ?? data.solution ?? data.reason ?? '',
    500,
  )
  if (!explanation) throw new Error('题目缺少解析')

  return { type, question, options, answer, explanation }
}

function publicPetQuiz(record) {
  return {
    id: record.id,
    kind: 'quiz',
    type: record.type,
    question: record.question,
    options: record.options.map((option) => ({ key: option.key, text: option.text })),
    progress: record.progress,
    chapterId: record.chapterId,
    chapterTitle: record.chapterTitle,
  }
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
