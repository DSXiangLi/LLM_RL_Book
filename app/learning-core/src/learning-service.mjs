/**
 * Host-facing service: one object the DSH plugin routes and tools can share.
 * No HTTP / no DSH imports so it stays unit-testable.
 *
 * 知识树（docs/design/20）：章节只作为证据来源，树存概念 / 论文 / 关系 / 问题；
 * Wiki 已删除，旧目录在 init 时归档为 wiki-archive/。
 */
import path from 'node:path'
import { randomUUID } from 'node:crypto'
import { existsSync } from 'node:fs'
import { mkdir, readFile, rename, writeFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { TreeStore, TreeError, edgeKey } from './tree-store.mjs'
import { ReviewStore, validateItem } from './review-store.mjs'
import {
  TREE_EXTRACTION_SYSTEM,
  applyTreeExtraction,
  buildTreeExtractionPrompt,
  contentBlocks,
  nextBatchInfo,
  parseTreeExtraction,
  sliceBlocks,
  treeStats,
} from './tree-extractor.mjs'
import { confirmTarget, mergeConcepts, rejectTarget, updateDefinition as updateTreeDefinition } from './tree-actions.mjs'

function countSections(html) {
  return (String(html || '').match(/<h2[\s>]/gi) || []).length
}

function sourceIsStale(source, blocksByChapter) {
  const chapter = blocksByChapter.get(source.chapterId)
  if (!chapter) return true
  const block = (chapter.blocks || []).find((item) => item.id === source.blockId)
  if (!block) return true
  if (source.blockHash) return block.hash !== source.blockHash
  return false
}

export class LearningService {
  /**
   * @param {{root?:string, topic?:string, referenceDir?:string, now?:() => Date}} [options]
   */
  constructor(options = {}) {
    this.root = path.resolve(options.root || path.join(process.env.HOME || '.', '.dsh/learning'))
    this.topic = options.topic || 'LLM RL'
    this.referenceDir = options.referenceDir || null
    this.contentDir = fileURLToPath(new URL('../content/chapters/', import.meta.url))
    this.tree = new TreeStore(path.join(this.root, 'tree'), { topic: this.topic, now: options.now })
    this.review = new ReviewStore(path.join(this.root, 'workbench.db'), {
      now: options.now ? () => options.now().getTime() : undefined,
    })
    this.petEveryPercent = normalizePetStep(options.petEveryPercent)
    this.petContextPath = path.join(this.root, 'pet-context.md')
    this.petQuizzes = new Map()
    this.treeJobs = new Map()
    this.#ready = false
  }

  #ready = false

  async init() {
    if (this.#ready) return this
    await this.tree.init()
    await mkdir(this.root, { recursive: true })
    await this.#archiveLegacyWiki()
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

  /** 旧 Wiki 目录不硬删，改名归档，不再参与任何流程（设计 §6.2）。 */
  async #archiveLegacyWiki() {
    const legacy = path.join(this.root, 'wiki')
    if (!existsSync(legacy)) return
    let target = path.join(this.root, 'wiki-archive')
    if (existsSync(target)) target = path.join(this.root, `wiki-archive-${Date.now()}`)
    try {
      await rename(legacy, target)
      await this.tree.appendLog({ action: 'wiki.archive', from: legacy, to: target })
    } catch { /* 归档失败不影响学习工作台；旧目录保留但不再读写 */ }
  }

  async status() {
    await this.init()
    const stats = treeStats(await this.tree.readTree())
    const reviews = this.review.stats()
    return {
      ok: true,
      root: this.root,
      topic: this.topic,
      due: reviews.due,
      reviews,
      recentNotes: this.review.recentNotes(3),
      concepts: stats.concepts,
      papers: stats.papers,
      edges: stats.edges,
      pending: stats.pending,
      tree: stats,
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

  async #requireChapter(id) {
    const index = JSON.parse(await readFile(path.join(this.contentDir, 'index.json'), 'utf8'))
    const chapter = index.find((entry) => entry.id === id)
    if (!chapter) {
      const error = new Error(`章节不存在：${id}`)
      error.code = 'chapter-not-found'
      error.status = 404
      throw error
    }
    return chapter
  }

  async #readingThemes() {
    try {
      return JSON.parse(await readFile(path.join(this.contentDir, 'reading-themes.json'), 'utf8'))
    } catch (error) {
      if (error?.code === 'ENOENT') return {}
      throw error
    }
  }

  async #chapterBlocks(chapterId) {
    const file = path.join(this.contentDir, `${chapterId}.blocks.json`)
    try {
      return JSON.parse(await readFile(file, 'utf8'))
    } catch (error) {
      if (error?.code === 'ENOENT') {
        throw new TreeError('blocks-missing', `缺少 ${chapterId} 的块索引，请先运行 npm run content:build`, 400)
      }
      throw error
    }
  }

  async #materials() {
    return JSON.parse(await readFile(path.join(this.contentDir, '../materials.json'), 'utf8'))
  }

  #jobView(chapterId) {
    const job = this.treeJobs.get(chapterId)
    return {
      running: Boolean(job?.running),
      pendingThrough: job?.pending?.throughBlockId || null,
      lastResult: job?.lastResult || null,
      lastError: job?.lastError || null,
    }
  }

  #jobsView() {
    const jobs = {}
    for (const chapterId of this.treeJobs.keys()) jobs[chapterId] = this.#jobView(chapterId)
    return jobs
  }

  async #chapterStates(extraction, tree) {
    const index = JSON.parse(await readFile(path.join(this.contentDir, 'index.json'), 'utf8'))
    const states = []
    const blocksByChapter = new Map()
    for (const chapter of index) {
      let blocks = null
      try { blocks = await this.#chapterBlocks(chapter.id) } catch { /* 没有块索引时只显示本章还不能整理 */ }
      if (blocks) blocksByChapter.set(chapter.id, blocks)
      const entry = extraction.chapters?.[chapter.id] || {}
      const lastBlockId = blocks?.blocks?.[blocks.blocks.length - 1]?.id || null
      states.push({
        id: chapter.id,
        title: chapter.title,
        hasBlocks: Boolean(blocks),
        sections: (blocks?.blocks || [])
          .filter((block) => block.kind === 'heading' && block.level === 2)
          .map((block) => ({ id: block.id, text: block.text })),
        contentHash: blocks?.contentHash || null,
        extractedHash: entry.contentHash || null,
        throughBlockId: entry.throughBlockId || null,
        lastBlockId,
        covered: Boolean(lastBlockId && entry.throughBlockId === lastBlockId),
        needsReorg: Boolean(entry.contentHash && blocks && entry.contentHash !== blocks.contentHash),
        lastError: entry.lastError || null,
        lastSummary: entry.lastSummary || null,
        updatedAt: entry.updatedAt || null,
        running: Boolean(this.treeJobs.get(chapter.id)?.running),
        pendingThrough: this.treeJobs.get(chapter.id)?.pending?.throughBlockId || null,
      })
    }
    // 来源失效检测：block hash 对不上 / 块已不存在（设计 §2.7）。
    for (const node of tree.nodes || []) {
      for (const source of node.sources || []) {
        source.stale = sourceIsStale(source, blocksByChapter)
      }
    }
    for (const edge of tree.edges || []) {
      for (const evidence of edge.evidence || []) {
        evidence.stale = sourceIsStale(evidence, blocksByChapter)
      }
    }
    return { states, blocksByChapter }
  }

  /** 完整树视图：节点、边、问题、抽取状态、薄弱目标、边注与来源失效标记。 */
  async getTree() {
    await this.init()
    const tree = await this.tree.readTree()
    const extraction = await this.tree.readExtraction()
    const { states } = await this.#chapterStates(extraction, tree)
    return {
      ok: true,
      tree,
      extraction,
      stats: treeStats(tree),
      weakTargets: this.review.weakTargets(),
      chapters: states,
      notes: this.review.allNotes(),
      jobs: this.#jobsView(),
    }
  }

  /** 轻量状态：阅读页 / 树页轮询用，不返回整棵树。 */
  async getTreeState() {
    await this.init()
    const tree = await this.tree.readTree()
    const extraction = await this.tree.readExtraction()
    const { states } = await this.#chapterStates(extraction, tree)
    return {
      ok: true,
      stats: treeStats(tree),
      extraction,
      chapters: states,
      weakTargets: this.review.weakTargets(),
      jobs: this.#jobsView(),
    }
  }

  async listChapters() {
    await this.init()
    const index = JSON.parse(await readFile(path.join(this.contentDir, 'index.json'), 'utf8'))
    const extraction = await this.tree.readExtraction()
    const themes = await this.#readingThemes()
    const chapters = []
    for (const chapter of index) {
      const htmlFile = chapter.html || chapter.file.replace(/\.md$/, '.html')
      let html = ''
      try { html = await readFile(path.join(this.contentDir, htmlFile), 'utf8') } catch { /* 没有 HTML 时保留 0 节 */ }
      let blocks = null
      try { blocks = await this.#chapterBlocks(chapter.id) } catch { /* 未构建块索引 */ }
      const entry = extraction.chapters?.[chapter.id] || {}
      chapters.push({
        ...chapter,
        ...(themes[chapter.id] || {}),
        sections: countSections(html),
        notes: this.review.listNotes(chapter.id).length,
        edited: Boolean(this.review.getChapterEdit(chapter.id)),
        read: Boolean(this.review.getChapterRead(chapter.id)),
        lastBlockId: blocks?.blocks?.[blocks.blocks.length - 1]?.id || null,
        treeThroughBlockId: entry.throughBlockId || null,
        treeError: entry.lastError || null,
      })
    }
    return { ok: true, chapters }
  }

  async readChapter(id) {
    await this.init()
    const chapter = await this.#requireChapter(id)
    const theme = (await this.#readingThemes())[chapter.id] || {}
    const markdown = await readFile(path.join(this.contentDir, chapter.file), 'utf8')
    const htmlFile = chapter.html || chapter.file.replace(/\.md$/, '.html')
    let html = null
    try { html = await readFile(path.join(this.contentDir, htmlFile), 'utf8') } catch { /* 老内容没有 html 时回退 Markdown */ }
    let blocks = null
    try { blocks = await this.#chapterBlocks(id) } catch { /* 未构建块索引 */ }
    const edit = this.review.getChapterEdit(id)
    return {
      ok: true,
      chapter: { ...chapter, ...theme, sections: countSections(html) },
      markdown,
      html: edit ? edit.html : html,
      canonicalHtml: html,
      edited: Boolean(edit),
      editedAt: edit ? edit.updatedAt : null,
      notes: this.review.listNotes(id),
      lastBlockId: blocks?.blocks?.[blocks.blocks.length - 1]?.id || null,
      blocksCount: blocks?.blocks?.length || 0,
    }
  }

  /**
   * 用户明确收下一章后才标记为读完。
   * 打开/读取章节本身不再改变完成状态，避免“点开即读完”的虚假进度。
   */
  async markChapterRead(id) {
    await this.init()
    await this.#requireChapter(id)
    this.review.markChapterRead(id)
    return { ok: true, chapterId: id, read: true }
  }

  async saveChapterEdit(chapterId, html) {
    await this.init()
    await this.#requireChapter(chapterId)
    const clean = sanitizeEditedHtml(html)
    const edit = this.review.saveChapterEdit(chapterId, clean)
    return { ok: true, edit }
  }

  async resetChapterEdit(chapterId) {
    await this.init()
    this.review.resetChapterEdit(chapterId)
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

  /* ---------------------------- 知识树 ---------------------------- */

  /**
   * 请求按小节边界整理（设计 §3.2）。Host 侧后台队列：
   * 同一章同时只跑一个任务；运行中收到更远的边界只记最大的，结束再补跑。
   */
  async requestTreeIngest(input, llm) {
    await this.init()
    if (typeof llm !== 'function') {
      const error = new Error('当前 Host 没有可用的 LLM；知识树暂时不能整理')
      error.code = 'llm-unavailable'
      throw error
    }
    const chapterId = String(input?.chapterId || '').trim()
    if (!chapterId) throw new TreeError('invalid-chapter', '缺少 chapterId', 400)
    await this.#requireChapter(chapterId)
    const blocks = await this.#chapterBlocks(chapterId)
    const throughBlockId = String(input?.throughBlockId || blocks.blocks[blocks.blocks.length - 1]?.id || '').trim()
    const index = blocks.blocks.findIndex((block) => block.id === throughBlockId)
    if (index < 0) throw new TreeError('unknown-block', `块不存在：${throughBlockId}`, 400)
    const reason = ['section', 'chapter', 'manual', 'retry'].includes(input?.reason) ? input.reason : 'section'
    let job = this.treeJobs.get(chapterId)
    if (!job) {
      job = { running: false, pending: null, lastResult: null, lastError: null, promise: null }
      this.treeJobs.set(chapterId, job)
    }
    if (!job.pending || index > job.pending.index) job.pending = { throughBlockId, index, reason }
    else if (reason === 'manual' || reason === 'chapter') job.pending = { throughBlockId, index, reason }
    if (!job.running) job.promise = this.#pumpTree(chapterId, llm, job)
    return { ok: true, queued: true, chapterId, throughBlockId, jobs: this.#jobsView() }
  }

  async #pumpTree(chapterId, llm, job) {
    job.running = true
    try {
      while (job.pending) {
        const target = job.pending
        job.pending = null
        const result = await this.#ingestTreeSlice(chapterId, target.throughBlockId, target.reason, llm)
        job.lastResult = result
        job.lastError = null
        if (result?.skipped) break
      }
    } catch (error) {
      job.lastError = error?.message || String(error)
      try {
        await this.tree.mutate((tree, extraction) => {
          const entry = extraction.chapters[chapterId] || (extraction.chapters[chapterId] = {})
          entry.lastError = job.lastError
          entry.updatedAt = new Date().toISOString()
        })
        await this.tree.appendLog({ action: 'extract.failed', chapterId, error: job.lastError })
      } catch { /* 记录失败不覆盖原错误 */ }
    } finally {
      job.running = false
      job.promise = null
      if (job.pending) job.promise = this.#pumpTree(chapterId, llm, job)
    }
  }

  async #ingestTreeSlice(chapterId, throughBlockId, reason, llm) {
    const chapter = await this.#requireChapter(chapterId)
    const chapterBlocks = await this.#chapterBlocks(chapterId)
    const tree = await this.tree.readTree()
    const extraction = await this.tree.readExtraction()
    const entry = extraction.chapters?.[chapterId] || {}
    const contentChanged = Boolean(entry.contentHash && entry.contentHash !== chapterBlocks.contentHash)
    const afterBlockId = contentChanged ? '' : (entry.throughBlockId || '')
    const sliced = sliceBlocks(chapterBlocks.blocks, afterBlockId, throughBlockId)
    if (sliced.unknownThrough) throw new TreeError('unknown-block', `块不存在：${throughBlockId}`, 400)
    const body = contentBlocks(sliced.slice)
    const lastBlockId = chapterBlocks.blocks[chapterBlocks.blocks.length - 1]?.id || null
    const chapterEnd = sliced.chapterEnd || throughBlockId === lastBlockId
    if (!sliced.slice.length || !body.length) {
      // 章末只剩标题 / 分隔线时不必调用模型；把水位推到边界，标为已整理。
      if (!body.length && chapterEnd && sliced.throughBlockId) {
        await this.tree.mutate((tree, extraction) => {
          const entry = extraction.chapters[chapterId] || (extraction.chapters[chapterId] = {})
          entry.throughBlockId = sliced.throughBlockId
          entry.contentHash = chapterBlocks.contentHash
          entry.updatedAt = new Date().toISOString()
          entry.lastError = null
        })
      }
      return { skipped: true, reason: 'empty', chapterId }
    }
    // 非章末的小切片先等等：攒到下一个边界一起抽，避免每节一两个块就调用模型。
    if (!chapterEnd && body.length < 2 && !['manual', 'chapter', 'retry'].includes(reason)) {
      return { skipped: true, reason: 'too-few', chapterId }
    }
    const conceptIndex = tree.nodes
      .filter((node) => node.type === 'concept' && node.status !== 'archived')
      .map((node) => ({ id: node.id, title: node.title, aliases: node.aliases || [], definition: node.definition || '' }))
    const notes = this.review.listNotes(chapterId)
    const prompt = buildTreeExtractionPrompt({
      chapterId,
      chapterTitle: chapter.title,
      slice: sliced.slice,
      refs: chapterBlocks.refs || [],
      conceptIndex,
      notes,
    })
    let raw = await llm(prompt, TREE_EXTRACTION_SYSTEM)
    let parsed
    try {
      parsed = parseTreeExtraction(raw)
    } catch (firstError) {
      // 模型偶尔会输出被截断的 JSON；用更短的输出要求重试一次，仍失败才保留水位并记错误。
      const retryPrompt = `${prompt}

上一次输出无法解析（${firstError.message || firstError}）。请重新输出一个完整、合法的 JSON 对象：
- 概念条目总共不超过 4 个，每个概念 occurrences 最多 2 条；
- 边最多 8 条，问题最多 4 条；
- 只输出 JSON，不要解释，不要 Markdown。`
      const retryRaw = await llm(retryPrompt, TREE_EXTRACTION_SYSTEM)
      try {
        parsed = parseTreeExtraction(retryRaw)
        raw = retryRaw
      } catch (secondError) {
        await this.tree.appendLog({
          action: 'extract.invalid',
          chapterId,
          throughBlockId,
          rawLength: String(raw || '').length,
          raw: String(raw || '').slice(0, 1200),
          rawTail: String(raw || '').slice(-500),
          retryRawLength: String(retryRaw || '').length,
          retryRawTail: String(retryRaw || '').slice(-500),
        })
        throw secondError
      }
    }
    const materials = await this.#materials()
    const { result } = await this.tree.mutate((mutTree, mutExtraction) => {
      const current = mutExtraction.chapters?.[chapterId] || {}
      if (!contentChanged && (current.throughBlockId || '') !== (entry.throughBlockId || '')) {
        throw new TreeError('stale-slice', '抽取期间水位发生变化，本次结果已丢弃', 409)
      }
      const info = nextBatchInfo(mutExtraction, chapterId)
      return applyTreeExtraction({
        tree: mutTree,
        extraction: mutExtraction,
        chapterId,
        chapterTitle: chapter.title,
        chapterBlocks,
        slice: sliced.slice,
        parsed,
        materials,
        notes,
        batchId: info.batchId,
        batchSeq: info.seq,
        now: new Date(),
      })
    })
    await this.tree.appendLog({
      action: 'extract',
      chapterId,
      throughBlockId: sliced.throughBlockId,
      batchId: result.batchId,
      reason,
      summary: result.summary,
      dropped: (result.dropped || []).slice(0, 40),
    })
    await this.#syncTreeQuestions()
    return { skipped: false, chapterId, ...result }
  }

  /** 等后台队列把这一章的当前任务跑完（测试 / 重试用）。 */
  async waitForTree(chapterId) {
    for (let round = 0; round < 100; round += 1) {
      const job = this.treeJobs.get(chapterId)
      if (!job) return
      if (job.promise) await job.promise
      else if (!job.running && !job.pending) return
    }
  }

  /** 已生效但还没进复习队列的题目，补建 review_item 并回填 reviewItemId。 */
  async #syncTreeQuestions() {
    await this.tree.mutate((tree) => {
      for (const question of tree.questions || []) {
        if (question.status !== 'active' || question.reviewItemId) continue
        const target = question.target || {}
        let targetKind = ''
        let targetId = ''
        if (target.kind === 'concept') { targetKind = 'concept'; targetId = target.id }
        else if (target.kind === 'edge') { targetKind = 'edge'; targetId = edgeKey(target.from, target.type, target.to) }
        if (!targetKind || !targetId) continue
        const candidate = {
          pageSlug: '',
          targetKind,
          targetId,
          treeQuestionId: question.id,
          question: question.question,
          expectedPoints: question.expectedPoints,
          sourceBlockIds: question.sourceBlockIds,
          reason: question.reason,
          type: question.type,
          dueAt: this.review.now(),
        }
        try {
          validateItem(candidate)
          const [reviewItemId] = this.review.addItems([candidate])
          question.reviewItemId = reviewItemId
          question.updatedAt = new Date().toISOString()
        } catch { /* 不合格的问题卡跳过，不让整次确认失败 */ }
      }
    })
  }

  async confirmTree(input) {
    await this.init()
    const { result } = await this.tree.mutate((tree) => confirmTarget(tree, input || {}, new Date()))
    await this.tree.appendLog({ action: 'confirm', ...(input || {}), confirmedNodes: result.confirmedNodes, confirmedEdges: result.confirmedEdges })
    await this.#syncTreeQuestions()
    return { ok: true, ...result }
  }

  async rejectTree(input) {
    await this.init()
    const { result } = await this.tree.mutate((tree) => rejectTarget(tree, input || {}, new Date()))
    for (const itemId of result.reviewItemIds) {
      try { this.review.setSuspended(itemId, true) } catch { /* 旧卡可能已不存在 */ }
    }
    await this.tree.appendLog({ action: 'reject', ...(input || {}), droppedQuestions: result.droppedQuestions })
    return { ok: true, ...result }
  }

  async mergeConcept(input) {
    await this.init()
    const { result } = await this.tree.mutate((tree) => mergeConcepts(tree, input || {}, new Date()))
    for (const retarget of result.retargets) {
      if (!retarget.reviewItemId) continue
      try { this.review.retarget(retarget.reviewItemId, retarget.targetKind, retarget.targetId) } catch { /* 卡不存在时忽略 */ }
    }
    await this.tree.appendLog({ action: 'merge', ...(input || {}), movedSources: result.movedSources, mergedEdges: result.mergedEdges })
    await this.#syncTreeQuestions()
    return { ok: true, ...result }
  }

  async updateTreeDefinition(input) {
    await this.init()
    const { result } = await this.tree.mutate((tree) => updateTreeDefinition(tree, input || {}, new Date()))
    await this.tree.appendLog({ action: 'definition', id: result.id, origin: 'user' })
    return { ok: true, ...result }
  }

  /** 手动「整理本章」/ 重新整理 / 失败重试。force 时把本章水位归零再整章抽。 */
  async retryTree(input, llm) {
    await this.init()
    const chapterId = String(input?.chapterId || '').trim()
    if (!chapterId) throw new TreeError('invalid-chapter', '缺少 chapterId', 400)
    await this.#requireChapter(chapterId)
    const blocks = await this.#chapterBlocks(chapterId)
    const lastBlockId = blocks.blocks[blocks.blocks.length - 1]?.id || null
    if (!lastBlockId) throw new TreeError('blocks-missing', '这一章还没有块索引', 400)
    if (input?.force) {
      await this.tree.mutate((tree, extraction) => {
        const entry = extraction.chapters?.[chapterId] || (extraction.chapters[chapterId] = {})
        entry.throughBlockId = ''
        entry.contentHash = ''
        entry.lastError = null
        entry.updatedAt = new Date().toISOString()
      })
      await this.tree.appendLog({ action: 'reorganize', chapterId })
    }
    return this.requestTreeIngest({ chapterId, throughBlockId: lastBlockId, reason: input?.force ? 'manual' : 'retry' }, llm)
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
    this.treeJobs.clear()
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


export async function openLearningService(options = {}) {
  return new LearningService(options).init()
}
