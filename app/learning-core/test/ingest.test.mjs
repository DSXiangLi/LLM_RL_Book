import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { LearningService } from '../src/learning-service.mjs'

async function makeService() {
  const root = await mkdtemp(path.join(tmpdir(), 'ingest-'))
  const service = new LearningService({
    root,
    topic: 'LLM RL',
    now: () => new Date(Date.UTC(2026, 11, 14, 12, 0, 0)),
  })
  await service.init()
  return { root, service }
}

test('chapters are bundled and readable', async () => {
  const { root, service } = await makeService()
  try {
    const list = await service.listChapters()
    assert.equal(list.chapters.length >= 2, true)
    const chapter = await service.readChapter('ch01')
    assert.match(chapter.chapter.title, /第 1 章/)
    assert.equal(chapter.chapter.sections > 0, true)
    assert.equal(list.chapters.find((item) => item.id === 'ch01').sections > 0, true)
    assert.match(chapter.markdown, /SFT/)
    assert.match(chapter.html, /<math/)
    const opened = await service.listChapters()
    assert.equal(opened.chapters.find((item) => item.id === 'ch01').read, false)
    await service.markChapterRead('ch01')
    const after = await service.listChapters()
    assert.equal(after.chapters.find((item) => item.id === 'ch01').read, true)
  } finally {
    service.close()
    await rm(root, { recursive: true, force: true })
  }
})

test('knowledge tree attaches pages to chapters by source codes', async () => {
  const { root, service } = await makeService()
  try {
    await service.writePage('tree-test', '# Tree Test\n\n> summary\n\n## 来源\n\n- ch01.s3.2', { actor: 'ai', reason: 'test' })
    const tree = await service.getTree()
    const page = tree.tree.nodes.find((node) => node.kind === 'page')
    assert.equal(page.chapters[0], 'ch01')
    assert.equal(tree.tree.edges.some((edge) => edge.from === 'chapter:ch01' && edge.to === 'page:tree-test'), true)
  } finally {
    service.close()
    await rm(root, { recursive: true, force: true })
  }
})

test('chapter edit overlay is served and resettable', async () => {
  const { root, service } = await makeService()
  try {
    const canonical = await service.readChapter('ch01')
    assert.match(canonical.html, /<math/)
    await service.saveChapterEdit('ch01', '<p>EDITED-BY-TEST</p>')
    const edited = await service.readChapter('ch01')
    assert.equal(edited.edited, true)
    assert.match(edited.html, /EDITED-BY-TEST/)
    await service.resetChapterEdit('ch01')
    const reset = await service.readChapter('ch01')
    assert.equal(reset.edited, false)
    assert.match(reset.html, /<math/)
  } finally {
    service.close()
    await rm(root, { recursive: true, force: true })
  }
})

test('pages can be deleted and notes removed', async () => {
  const { root, service } = await makeService()
  try {
    await service.writePage('delete-me', '# Delete Me\n\n> temp', { actor: 'ai', reason: 'test' })
    await service.deletePage('delete-me')
    await assert.rejects(() => service.readPage('delete-me'))
    const note = await service.addNote({ chapterId: 'ch01', body: 'temp' })
    await service.deleteNote(note.note.id)
    assert.equal((await service.listNotes('ch01')).notes.length, 0)
  } finally {
    service.close()
    await rm(root, { recursive: true, force: true })
  }
})

test('notes are stored per chapter', async () => {
  const { root, service } = await makeService()
  try {
    await service.addNote({ chapterId: 'ch01', sectionId: 'ch01.s3.2', quote: '好是一个面', body: '我的想法' })
    const notes = await service.listNotes('ch01')
    assert.equal(notes.notes.length, 1)
    assert.equal(notes.notes[0].body, '我的想法')
  } finally {
    service.close()
    await rm(root, { recursive: true, force: true })
  }
})

test('ingest writes pages and review cards from an injected LLM', async () => {
  const { root, service } = await makeService()
  try {
    await service.addNote({ chapterId: 'ch01', sectionId: 'ch01.s3.2', body: '好是一个区域' })
    const fake = async () => JSON.stringify({
      pages: [{
        slug: 'qualified-region',
        title: '合格区域',
        content: '# 合格区域\n\n> 一句话：人类判为合格的所有回答构成的集合。\n\n## 它解决什么问题\n\nSFT 只拟合数据里的点。\n\n## 来源\n\n- ch01.s3.2 · 好是一个区域',
      }],
      reviewItems: [{
        pageSlug: 'qualified-region',
        question: '为什么说“好”是一个面而不是几个点？',
        expectedPoints: ['合格回答很多', 'SFT 只采样少量', '数据外被压低'],
        sourceBlockIds: ['ch01.s3.2'],
        reason: '你刚记了这条边注',
        type: 'why',
      }],
    })
    const result = await service.ingestChapter('ch01', fake)
    assert.deepEqual(result.pages, ['qualified-region'])
    assert.equal(result.reviewIds.length, 1)
    const page = await service.readPage('qualified-region')
    assert.match(page.page.content, /合格区域/)
    assert.match(page.page.content, /## 我的理解/)
    assert.equal(service.review.due().length, 1)
  } finally {
    service.close()
    await rm(root, { recursive: true, force: true })
  }
})

test('ingest without LLM fails with llm-unavailable', async () => {
  const { root, service } = await makeService()
  try {
    await assert.rejects(() => service.ingestChapter('ch01'), (error) => error.code === 'llm-unavailable')
  } finally {
    service.close()
    await rm(root, { recursive: true, force: true })
  }
})
