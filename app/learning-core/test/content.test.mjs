import test from 'node:test'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { readFile, stat } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')

async function readChapter(id) {
  return readFile(path.join(root, 'content/chapters', `${id}.html`), 'utf8')
}

test('chapter reading HTML keeps existing note anchors stable', async () => {
  const html = await readChapter('ch01')
  // 旧边注在 ch01.b043 / b007 / b048 上；这轮正文重写后 block_id 保持不变（对应文字已更新）。
  assert.match(html, /data-block-id="ch01\.b043".{0,240}核对/)
  assert.match(html, /data-block-id="ch01\.b007".{0,160}SFT 的损失到底在约束什么/)
  assert.match(html, /data-block-id="ch01\.b048".{0,200}预期现象|data-block-id="ch01\.b048".{0,200}σ/)
})

test('I5 keeps a mount point for the interactive experiment', async () => {
  const html = await readChapter('ch02')
  assert.match(html, /<div class="rlw-experiment" data-rlw-experiment="i5"><\/div>/)
})

test('chapter 1 keeps mount points for the three lab windows', async () => {
  const html = await readChapter('ch01')
  for (const kind of ['i1', 'i2', 'i3']) {
    assert.match(html, new RegExp(`<div class="rlw-experiment" data-rlw-experiment="${kind}"></div>`))
  }
  const anchors = [...html.matchAll(/<p[^>]*data-block-id="ch01\.(?:b029|b046|b073)"[^>]*>/g)]
  assert.equal(anchors.length, 3, 'experiment paragraphs keep their original block anchors')
})

test('inline reading candidates have precise locations and no block-level wrappers', async () => {
  for (const [id, minBlocks] of [['ch01', 7], ['ch02', 14]]) {
    const html = await readChapter(id)
    const blocks = [...html.matchAll(/<div class="rlw-refs"[^>]*>([\s\S]*?)<\/div>/g)]
    assert.ok(blocks.length >= minBlocks, `${id} needs at least ${minBlocks} candidate blocks`)
    const all = blocks.map((match) => match[1]).join('')
    // 块内不能有 <p>/<ul>/<table> 等会拿 data-block-id 的标签，否则会挤动旧边注锚点。
    assert.doesNotMatch(all, /<(?:p|ul|ol|table|blockquote|pre|details|figure)(?:\s|>)/i)
    assert.match(all, /data-kind="paper"/)
    assert.match(all, /data-kind="lecture"/)
    assert.match(all, /data-kind="code"/)
    assert.match(all, /data-loc="[^"]+"/)
  }
})

test('body material links carry page numbers and materials index is complete', async () => {
  const html = await readChapter('ch01')
  assert.match(html, /<a class="rlw-material" data-material="S15"[^>]*data-page="33"[^>]*>S15<\/a>/)
  const materials = JSON.parse(await readFile(path.join(root, 'content/materials.json'), 'utf8'))
  for (const code of ['S15', 'S16', 'R03', 'P03', 'P08', 'B02', 'B14', 'M5']) {
    assert.ok(materials[code], `missing lecture material ${code}`)
    assert.equal(materials[code].kind, 'lecture')
    assert.match(materials[code].file, /\.pdf$/)
  }
})

test('paper candidates open local copies and the paper library index is complete', async () => {
  const html = (await readChapter('ch01')) + (await readChapter('ch02'))
  const paperAnchors = [...html.matchAll(/<a class="rlw-ref" data-kind="paper"[^>]*>/g)].map((m) => m[0])
  // 候选按观点筛选后每章只留代表作；这里守住「不重复堆论文」。
  assert.ok(paperAnchors.length >= 20)
  const ids = paperAnchors.map((anchor) => /data-local-material="([^"]+)"/.exec(anchor)?.[1] || '')
  assert.equal(new Set(ids).size, ids.length, '同一篇论文不应在候选里重复出现')
  for (const anchor of paperAnchors) {
    assert.match(anchor, /data-local-material="[^"]+"/, `paper candidate missing local copy: ${anchor}`)
    assert.match(anchor, /data-page="\d+"/, `paper candidate missing page: ${anchor}`)
    assert.match(anchor, /data-highlight="[^"]+"/, `paper candidate missing highlight: ${anchor}`)
  }
  const materials = JSON.parse(await readFile(path.join(root, 'content/materials.json'), 'utf8'))
  const libraryDir = path.resolve(root, '../../docs/reference/05_推荐阅读论文')
  for (const anchor of paperAnchors) {
    const id = /data-local-material="([^"]+)"/.exec(anchor)[1]
    const meta = materials[id]
    assert.ok(meta, `paper material missing: ${id}`)
    assert.equal(meta.kind, 'paper')
    assert.match(meta.file, /^05_推荐阅读论文\//)
    await stat(path.resolve(root, '../../docs/reference', meta.file))
  }

  // 高亮句必须真的出现在它指向的那一页上（用 pdftotext 的阅读顺序核对）。
  // 没装 pdftotext 的机器跳过这一段，不阻断其余内容测试。
  const norm = (value) => String(value)
    .replace(/[ﬁﬂﬀﬃﬄ]/g, (ch) => ({ 'ﬁ': 'fi', 'ﬂ': 'fl', 'ﬀ': 'ff', 'ﬃ': 'ffi', 'ﬄ': 'ffl' }[ch]))
    .normalize('NFKD')
    .toLowerCase()
    .replace(/\p{M}/gu, '')
    .replace(/[^\p{L}\p{N}]/gu, '')
  let extracted = true
  for (const anchor of paperAnchors) {
    const id = /data-local-material="([^"]+)"/.exec(anchor)[1]
    const page = /data-page="(\d+)"/.exec(anchor)[1]
    const highlight = /data-highlight="([^"]+)"/.exec(anchor)[1].replace(/&amp;/g, '&')
    let text = ''
    try {
      text = execFileSync('pdftotext', ['-f', page, '-l', page, path.join(libraryDir, `${id}.pdf`), '-'], { maxBuffer: 32 * 1024 * 1024 }).toString('utf8')
    } catch (error) {
      if (error?.code === 'ENOENT') { extracted = false; break }
      throw error
    }
    assert.ok(norm(text).includes(norm(highlight)), `${id} p.${page} 上搜不到高亮句：${highlight}`)
  }
  if (!extracted) console.log('[content] 未安装 pdftotext，跳过论文高亮句核对')

  const index = JSON.parse(await readFile(path.join(libraryDir, 'index.json'), 'utf8'))
  assert.ok(index.papers.length >= 40)
  for (const paper of index.papers) {
    if (!paper.downloaded) continue
    assert.ok(paper.file, `downloaded paper missing file field: ${paper.id}`)
    await stat(path.join(libraryDir, paper.file))
  }
})


test('knowledge-tree block index matches reading HTML and paper refs resolve locally', async () => {
  const materials = JSON.parse(await readFile(path.join(root, 'content/materials.json'), 'utf8'))
  for (const id of ['ch01', 'ch02']) {
    const html = await readChapter(id)
    const index = JSON.parse(await readFile(path.join(root, 'content/chapters', `${id}.blocks.json`), 'utf8'))
    assert.equal(index.chapterId, id)
    const htmlIds = [...html.matchAll(/data-block-id="([^"]+)"/g)].map((match) => match[1])
    assert.deepEqual(index.blocks.map((block) => block.id), htmlIds, `${id}: block ids must match HTML order`)
    for (const block of index.blocks) {
      assert.ok(block.kind, `${block.id} needs a kind`)
      if (block.kind !== 'hr') assert.ok(block.text.length > 0, `${block.id} needs text for extraction`)
      assert.match(block.hash, /^[0-9a-f]{16}$/)
      if (block.kind === 'heading' && block.level === 2) assert.equal(block.sectionId, block.id)
      else if (block.sectionId) assert.ok(htmlIds.includes(block.sectionId), `${block.id} sectionId points at a real h2`)
    }
    assert.ok(index.refs.length > 0, `${id} should extract paper refs`)
    for (const ref of index.refs) {
      assert.equal(materials[ref.materialId]?.kind, 'paper', `ref ${ref.id} must resolve to a local paper`)
      assert.ok(htmlIds.includes(ref.anchorBlockId), `ref ${ref.id} must anchor to a reading block`)
      assert.equal(ref.title, materials[ref.materialId].title)
    }
  }
})
