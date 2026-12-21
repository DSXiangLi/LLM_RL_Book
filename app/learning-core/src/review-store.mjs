/**
 * V1 复习调度：两张表，够跑 SM-2。
 * 见 docs/design/08-LLM-Wiki-V1轻量实现.md §3.5。
 */
import { DatabaseSync } from 'node:sqlite'
import { randomUUID } from 'node:crypto'
import { mkdirSync } from 'node:fs'
import path from 'node:path'

export class ReviewError extends Error {
  constructor(code, message) {
    super(message)
    this.name = 'ReviewError'
    this.code = code
  }
}

const DAY = 86_400_000
const MIN_EASE = 1.3
const MAX_EASE = 3.0

/**
 * @typedef {{question:string,expectedPoints:string[],sourceBlockIds:string[],pageSlug?:string,targetKind?:string,targetId?:string,treeQuestionId?:string,reason?:string,type?:string,dueAt?:number}} NewItem
 */

export class ReviewStore {
  /**
   * @param {string} file
   * @param {{now?:() => number}} [options]
   */
  constructor(file, options = {}) {
    this.file = file === ':memory:' ? ':memory:' : path.resolve(file)
    this.now = options.now || (() => Date.now())
    if (this.file !== ':memory:') mkdirSync(path.dirname(this.file), { recursive: true })
    this.db = new DatabaseSync(this.file)
    this.db.exec('PRAGMA journal_mode = WAL')
    this.#migrate()
  }

  #migrate() {
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS review_item (
        id TEXT PRIMARY KEY,
        page_slug TEXT NOT NULL,
        question TEXT NOT NULL,
        expected_points_json TEXT NOT NULL,
        source_block_ids_json TEXT NOT NULL,
        reason TEXT,
        type TEXT NOT NULL DEFAULT 'recall',
        due_at INTEGER NOT NULL,
        interval_days REAL NOT NULL DEFAULT 0,
        ease REAL NOT NULL DEFAULT 2.5,
        lapses INTEGER NOT NULL DEFAULT 0,
        state TEXT NOT NULL DEFAULT 'new',
        created_at INTEGER NOT NULL
      );
      CREATE INDEX IF NOT EXISTS review_item_due ON review_item(state, due_at);
      CREATE TABLE IF NOT EXISTS review_attempt (
        id TEXT PRIMARY KEY,
        item_id TEXT NOT NULL,
        answer_md TEXT NOT NULL DEFAULT '',
        grade INTEGER NOT NULL,
        created_at INTEGER NOT NULL
      );
      CREATE INDEX IF NOT EXISTS review_attempt_item ON review_attempt(item_id, created_at);
      CREATE TABLE IF NOT EXISTS note (
        id TEXT PRIMARY KEY,
        chapter_id TEXT NOT NULL,
        section_id TEXT,
        quote TEXT NOT NULL DEFAULT '',
        body TEXT NOT NULL,
        created_at INTEGER NOT NULL
      );
      CREATE INDEX IF NOT EXISTS note_chapter ON note(chapter_id, created_at);
      CREATE TABLE IF NOT EXISTS chapter_read (
        chapter_id TEXT PRIMARY KEY,
        opened_at INTEGER NOT NULL
      );
      CREATE TABLE IF NOT EXISTS chapter_edit (
        chapter_id TEXT PRIMARY KEY,
        html TEXT NOT NULL,
        updated_at INTEGER NOT NULL
      );
    `)
    // 知识树：新复习卡绑定到概念 / 边；旧卡的 page_slug 继续可用。
    const columns = new Set(this.db.prepare('PRAGMA table_info(review_item)').all().map((row) => row.name))
    for (const [name, type] of [['target_kind', 'TEXT'], ['target_id', 'TEXT'], ['tree_question_id', 'TEXT']]) {
      if (!columns.has(name)) this.db.exec(`ALTER TABLE review_item ADD COLUMN ${name} ${type}`)
    }
    this.db.exec(`
      CREATE INDEX IF NOT EXISTS review_item_target ON review_item(target_kind, target_id);
      CREATE INDEX IF NOT EXISTS review_item_tree_question ON review_item(tree_question_id);
    `)
  }

  /**
   * @param {NewItem[]} items
   * @returns {string[]}
   */
  addItems(items) {
    if (!Array.isArray(items) || items.length === 0) {
      throw new ReviewError('invalid-items', '至少提供一张问题卡')
    }
    const ids = []
    const insert = this.db.prepare(`
      INSERT INTO review_item
        (id, page_slug, question, expected_points_json, source_block_ids_json,
         reason, type, due_at, created_at, target_kind, target_id, tree_question_id)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `)
    const now = this.now()
    this.db.exec('BEGIN')
    try {
      for (const item of items) {
        validateItem(item)
        const id = `r_${randomUUID()}`
        const dueAt = Number.isFinite(item.dueAt) ? item.dueAt : now + DAY
        insert.run(
          id,
          item.pageSlug || '',
          item.question.trim(),
          JSON.stringify(item.expectedPoints.map((p) => String(p).trim()).filter(Boolean)),
          JSON.stringify(item.sourceBlockIds.map((b) => String(b).trim()).filter(Boolean)),
          item.reason ? String(item.reason).trim() : null,
          item.type || 'recall',
          dueAt,
          now,
          item.targetKind || null,
          item.targetId || null,
          item.treeQuestionId || null,
        )
        ids.push(id)
      }
      this.db.exec('COMMIT')
    } catch (error) {
      this.db.exec('ROLLBACK')
      throw error
    }
    return ids
  }

  /**
   * @param {{now?:number, limit?:number}} [options]
   */
  due(options = {}) {
    const now = Number.isFinite(options.now) ? options.now : this.now()
    const limit = clampInt(options.limit ?? 3, 1, 20)
    const rows = this.db.prepare(`
      SELECT * FROM review_item
      WHERE state != 'suspended' AND due_at <= ?
      ORDER BY lapses DESC, due_at ASC, created_at ASC
      LIMIT ?
    `).all(now, limit)
    return rows.map(rowToItem)
  }

  /** @param {string} id */
  getItem(id) {
    const row = this.db.prepare('SELECT * FROM review_item WHERE id = ?').get(id)
    return row ? rowToItem(row) : null
  }

  /**
   * @param {{itemId:string, grade:0|3|5, answer?:string, now?:number}} input
   */
  grade(input) {
    const { itemId, grade } = input
    if (![0, 3, 5].includes(grade)) {
      throw new ReviewError('invalid-grade', 'grade 只能是 0 / 3 / 5')
    }
    const item = this.getItem(itemId)
    if (!item) throw new ReviewError('not-found', `问题卡不存在：${itemId}`)
    const now = Number.isFinite(input.now) ? input.now : this.now()

    let interval = item.intervalDays
    let ease = item.ease
    let lapses = item.lapses
    let state = item.state

    if (grade < 3) {
      interval = 1
      ease = Math.max(MIN_EASE, ease - 0.2)
      lapses += 1
      state = 'learning'
    } else {
      interval = interval === 0 ? 1 : interval * ease
      ease = clamp(ease + (grade === 5 ? 0.1 : 0), MIN_EASE, MAX_EASE)
      state = 'review'
    }
    interval = Math.min(interval, 3650)
    const dueAt = now + Math.round(interval * DAY)

    this.db.exec('BEGIN')
    try {
      this.db.prepare(`
        UPDATE review_item
        SET due_at = ?, interval_days = ?, ease = ?, lapses = ?, state = ?
        WHERE id = ?
      `).run(dueAt, interval, ease, lapses, state, itemId)
      this.db.prepare(`
        INSERT INTO review_attempt (id, item_id, answer_md, grade, created_at)
        VALUES (?, ?, ?, ?, ?)
      `).run(`a_${randomUUID()}`, itemId, String(input.answer ?? ''), grade, now)
      this.db.exec('COMMIT')
    } catch (error) {
      this.db.exec('ROLLBACK')
      throw error
    }

    return { ...this.getItem(itemId), nextDueAt: dueAt }
  }

  /** @param {string} itemId @param {boolean} suspended */
  setSuspended(itemId, suspended) {
    const result = this.db.prepare('UPDATE review_item SET state = ? WHERE id = ?')
      .run(suspended ? 'suspended' : 'new', itemId)
    if (result.changes === 0) throw new ReviewError('not-found', `问题卡不存在：${itemId}`)
    return this.getItem(itemId)
  }

  /**
   * @param {{chapterId:string, sectionId?:string, quote?:string, body:string}} input
   */
  addNote(input) {
    const chapterId = String(input.chapterId || '').trim()
    const body = String(input.body || '').trim()
    if (!chapterId) throw new ReviewError('invalid-chapter', 'chapterId 不能为空')
    if (!body) throw new ReviewError('invalid-note', '边注正文不能为空')
    const id = `n_${randomUUID()}`
    this.db.prepare(`
      INSERT INTO note (id, chapter_id, section_id, quote, body, created_at)
      VALUES (?, ?, ?, ?, ?, ?)
    `).run(id, chapterId, input.sectionId ? String(input.sectionId) : null, String(input.quote || ''), body, this.now())
    return { id, chapterId, sectionId: input.sectionId || null, quote: input.quote || '', body, createdAt: this.now() }
  }

  deleteNote(id) {
    this.db.prepare('DELETE FROM note WHERE id = ?').run(id)
  }

  /** @param {string} chapterId */
  listNotes(chapterId) {
    return this.db.prepare(`
      SELECT * FROM note WHERE chapter_id = ? ORDER BY created_at ASC
    `).all(chapterId).map((row) => ({
      id: row.id,
      chapterId: row.chapter_id,
      sectionId: row.section_id,
      quote: row.quote,
      body: row.body,
      createdAt: row.created_at,
    }))
  }

  /** 最近留下的边注，用于首页「留下的痕迹」。 */
  recentNotes(limit = 3) {
    const safeLimit = Math.max(1, Math.min(20, Math.round(Number(limit) || 3)))
    return this.db.prepare(`
      SELECT * FROM note ORDER BY created_at DESC, id DESC LIMIT ?
    `).all(safeLimit).map((row) => ({
      id: row.id,
      chapterId: row.chapter_id,
      sectionId: row.section_id,
      quote: row.quote,
      body: row.body,
      createdAt: row.created_at,
    }))
  }

  /** 所有章节的边注，供知识树检查卡按来源块列“相关边注”。 */
  allNotes(limit = 1000) {
    const safeLimit = Math.max(1, Math.min(5000, Math.round(Number(limit) || 1000)))
    return this.db.prepare(`
      SELECT * FROM note ORDER BY created_at DESC, id DESC LIMIT ?
    `).all(safeLimit).map((row) => ({
      id: row.id,
      chapterId: row.chapter_id,
      sectionId: row.section_id,
      quote: row.quote,
      body: row.body,
      createdAt: row.created_at,
    }))
  }

  /** @param {string} chapterId */
  getChapterEdit(chapterId) {
    const row = this.db.prepare('SELECT * FROM chapter_edit WHERE chapter_id = ?').get(chapterId)
    return row ? { html: row.html, updatedAt: row.updated_at } : null
  }

  /** @param {string} chapterId @param {string} html */
  saveChapterEdit(chapterId, html) {
    const body = String(html || '').trim()
    if (!body) throw new ReviewError('invalid-edit', '编辑内容不能为空')
    this.db.prepare(`
      INSERT INTO chapter_edit (chapter_id, html, updated_at)
      VALUES (?, ?, ?)
      ON CONFLICT(chapter_id) DO UPDATE SET html = excluded.html, updated_at = excluded.updated_at
    `).run(chapterId, body, this.now())
    return { chapterId, html: body, updatedAt: this.now() }
  }

  /** @param {string} chapterId */
  resetChapterEdit(chapterId) {
    this.db.prepare('DELETE FROM chapter_edit WHERE chapter_id = ?').run(chapterId)
  }

  markChapterRead(chapterId) {
    this.db.prepare(`
      INSERT INTO chapter_read (chapter_id, opened_at) VALUES (?, ?)
      ON CONFLICT(chapter_id) DO UPDATE SET opened_at = excluded.opened_at
    `).run(chapterId, this.now())
  }

  getChapterRead(chapterId) {
    return this.db.prepare('SELECT * FROM chapter_read WHERE chapter_id = ?').get(chapterId) || null
  }

  /** 把一张已存在的复习卡改挂到另一个树目标（概念合并时用）。 */
  retarget(itemId, targetKind, targetId) {
    const result = this.db.prepare('UPDATE review_item SET target_kind = ?, target_id = ? WHERE id = ?')
      .run(targetKind || null, targetId || null, itemId)
    if (result.changes === 0) throw new ReviewError('not-found', `问题卡不存在：${itemId}`)
    return this.getItem(itemId)
  }

  /**
   * 按知识树目标汇总掌握状态（不写回 tree.json）。
   * 规则（设计 §5.3）：最近一次 grade < 3，或该目标累计 ≥ 2 次 lapse → 薄弱；
   * 连续两次答好则回到稳定。
   */
  targetMastery() {
    const items = this.db.prepare(`
      SELECT * FROM review_item
      WHERE target_kind IS NOT NULL AND target_id IS NOT NULL AND state != 'suspended'
      ORDER BY created_at ASC
    `).all()
    const groups = new Map()
    for (const row of items) {
      const key = `${row.target_kind}|${row.target_id}`
      if (!groups.has(key)) {
        groups.set(key, { targetKind: row.target_kind, targetId: row.target_id, attempts: [], itemIds: [] })
      }
      const group = groups.get(key)
      group.itemIds.push(row.id)
      const attempts = this.db.prepare(`
        SELECT grade, created_at FROM review_attempt WHERE item_id = ? ORDER BY created_at DESC, rowid DESC
      `).all(row.id)
      for (const attempt of attempts) group.attempts.push({ grade: attempt.grade, createdAt: attempt.created_at })
    }
    const out = []
    for (const group of groups.values()) {
      group.attempts.sort((a, b) => b.createdAt - a.createdAt)
      const lastTwo = group.attempts.slice(0, 2)
      const lapses = group.attempts.filter((attempt) => attempt.grade < 3).length
      const lastGrade = group.attempts[0]?.grade ?? null
      const stableAgain = lastTwo.length === 2 && lastTwo.every((attempt) => attempt.grade >= 3)
      const weak = !stableAgain && (lastGrade !== null && lastGrade < 3 || lapses >= 2)
      out.push({
        targetKind: group.targetKind,
        targetId: group.targetId,
        weak,
        lastGrade,
        lapses,
        attempts: group.attempts.length,
        lastAttemptAt: group.attempts[0]?.createdAt ?? null,
        itemIds: group.itemIds,
      })
    }
    return out
  }

  weakTargets() {
    return this.targetMastery().filter((entry) => entry.weak)
  }

  stats() {
    const total = this.db.prepare('SELECT COUNT(*) AS n FROM review_item').get().n
    const due = this.db.prepare('SELECT COUNT(*) AS n FROM review_item WHERE state != \'suspended\' AND due_at <= ?').get(this.now()).n
    const attempts = this.db.prepare('SELECT COUNT(*) AS n FROM review_attempt').get().n
    const notes = this.db.prepare('SELECT COUNT(*) AS n FROM note').get().n
    return { total, due, attempts, notes }
  }

  close() {
    this.db.close()
  }
}

export function openReviewStore(file, options = {}) {
  return new ReviewStore(file, options)
}

/**
 * @param {NewItem} item
 */
export function validateItem(item) {
  if (!item || typeof item !== 'object') throw new ReviewError('invalid-item', '问题卡必须是对象')
  const hasTarget = Boolean(item.targetKind && item.targetId)
  if (hasTarget) {
    if (!['concept', 'paper', 'edge'].includes(item.targetKind)) {
      throw new ReviewError('invalid-target', 'targetKind 必须是 concept / paper / edge')
    }
    if (typeof item.targetId !== 'string' || !item.targetId.trim()) {
      throw new ReviewError('invalid-target', 'targetId 不能为空')
    }
  } else if (!item.pageSlug || !/^[a-z0-9][a-z0-9-]{0,95}$/.test(item.pageSlug)) {
    throw new ReviewError('invalid-page', 'pageSlug 不合法（或提供 targetKind / targetId）')
  }
  if (!item.question || !String(item.question).trim()) {
    throw new ReviewError('invalid-question', '问题不能为空')
  }
  if (!Array.isArray(item.expectedPoints) || item.expectedPoints.filter((p) => String(p).trim()).length < 2) {
    throw new ReviewError('invalid-points', 'expectedPoints 至少 2 条')
  }
  if (!Array.isArray(item.sourceBlockIds) || item.sourceBlockIds.filter((b) => String(b).trim()).length < 1) {
    throw new ReviewError('invalid-sources', 'sourceBlockIds 至少 1 条')
  }
}

function rowToItem(row) {
  return {
    id: row.id,
    pageSlug: row.page_slug,
    targetKind: row.target_kind || null,
    targetId: row.target_id || null,
    treeQuestionId: row.tree_question_id || null,
    question: row.question,
    expectedPoints: JSON.parse(row.expected_points_json),
    sourceBlockIds: JSON.parse(row.source_block_ids_json),
    reason: row.reason,
    type: row.type,
    dueAt: row.due_at,
    intervalDays: row.interval_days,
    ease: row.ease,
    lapses: row.lapses,
    state: row.state,
    createdAt: row.created_at,
  }
}

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value))
}

function clampInt(value, min, max) {
  return Math.round(clamp(Number(value) || min, min, max))
}
