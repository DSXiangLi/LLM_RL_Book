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

/** 按 div 嵌套提取 .rlw-refs 块，避免嵌套卡片被非贪婪正则截断。 */
function extractRefsBlocks(html) {
  const blocks = []
  const startRe = /<div class="rlw-refs"[^>]*>/g
  let match
  while ((match = startRe.exec(html)) !== null) {
    let depth = 0
    for (let i = match.index; i < html.length; i += 1) {
      if (html.startsWith('<div', i)) depth += 1
      else if (html.startsWith('</div>', i)) {
        depth -= 1
        if (depth === 0) {
          blocks.push(html.slice(match.index, i + 6))
          break
        }
      }
    }
  }
  return blocks
}

test('chapter reading HTML keeps existing note anchors stable', async () => {
  const html = await readChapter('ch01')
  // 旧边注在 ch01.b043 / b007 / b048 上；这轮正文重写后 block_id 保持不变（对应文字已更新）。
  assert.match(html, /data-block-id="ch01\.b043".{0,240}核对/)
  assert.match(html, /data-block-id="ch01\.b007".{0,160}SFT 的损失到底在约束什么/)
  assert.match(html, /data-block-id="ch01\.b048".{0,200}预期现象|data-block-id="ch01\.b048".{0,200}σ/)
})

test('both chapters drop pre-check and post-reading sections', async () => {
  for (const id of ['ch01', 'ch02']) {
    const html = await readChapter(id)
    for (const title of ['前置检查', '自测', '常见误解', '可证伪判断', '论文卡片']) {
      assert.doesNotMatch(
        html,
        new RegExp(`<h2[^>]*>[^<]*${title}`),
        `${id} still has the deleted section: ${title}`,
      )
    }
  }
})

test('chapter 1 keeps only the T1 entry and moves the lab brief into the training viewport', async () => {
  const html = await readChapter('ch01')
  assert.match(html, /<h2[^>]*>[^<]*动手训练 T1/)
  assert.match(html, /<div class="rlw-experiment" data-rlw-experiment="t1" data-lab-url="http:\/\/127\.0\.0\.1:8765"><\/div>/)
  for (const phrase of ['被推翻的信念', '必做对照', '训练台会把你猜的和实际并排对照', '这一章的「训练环节」']) {
    assert.doesNotMatch(html, new RegExp(phrase), `T1 core text should live in the lab viewport, not the reading page: ${phrase}`)
  }
})

test('T1 entry opens the training viewport and embeds the lab shell', async () => {
  const client = await readFile(path.join(root, 'client.js'), 'utf8')
  assert.match(client, /if \(kind === 't1'\) return mountT1Lab\(host\)/)
  assert.match(client, /const labBase = \(host\.getAttribute\('data-lab-url'\)/)
  assert.match(client, /dialog\.className = 'rlw-lab-dialog rlw-t1-dialog'/)
  assert.match(client, /iframe\.src = embedUrl/)
  assert.match(client, /const embedUrl = `\$\{openUrl\}\?embed=1`/)
  assert.match(client, /api\('\/lab\/t1\/start'/)
  assert.match(client, /rlw-t1-loading/)
})

test('chapter 2 mounts the I4/I6 experiments and no longer mounts the moved I5', async () => {
  const html = await readChapter('ch02')
  for (const kind of ['i4', 'i6']) {
    assert.match(html, new RegExp(`<div class="rlw-experiment" data-rlw-experiment="${kind}"></div>`))
  }
  assert.doesNotMatch(html, /data-rlw-experiment="i5"/)
})

test('chapter 2 moves the Xiong 2025 highlights into the paper card source', async () => {
  const html = await readChapter('ch02')
  // 精读内容不再是章末独立块，而是延伸阅读里 Xiong 论文卡片的展开内容。
  assert.doesNotMatch(html, /id="rlw-paper-section"/)
  assert.doesNotMatch(html, /论文精读：RAFT\+\+ 对 GRPO/)
  assert.match(html, /class="rlw-paper-extra"/)
  assert.match(html, /class="rlw-paper-table"/)
  assert.doesNotMatch(html, />论文卡片<\/a>/)
  assert.match(html, /data-local-material="2504\.11343"[^>]*data-page="8"/)
  assert.match(html, /RAFT\+\+ 与 GRPO 的最终平均准确率只差 0\.2 和 0\.8 个百分点/)
  // 阅读页是插进宿主 DOM 的：图片走 Host 的 figure 路由，不能留相对路径或把图片塞进 HTML。
  assert.doesNotMatch(html, /src="figures\//)
  assert.doesNotMatch(html, /src="data:image\//)
  const images = [...html.matchAll(/<img\b[^>]*src="\/learning\/api\/figure\?name=/g)]
  assert.ok(images.length >= 17, 'chapter 2 cards plus the Xiong card figures should carry key-info screenshots')
})

test('every paper, lecture and code candidate in both chapters carries one key-info screenshot', async () => {
  for (const [id, min] of [['ch01', 7], ['ch02', 14]]) {
    const html = await readChapter(id)
    const candidates = [...html.matchAll(/<a\b[^>]*>/g)].map((match) => match[0])
      .filter((anchor) => /class="[^"]*\brlw-ref\b/.test(anchor) && /data-kind="(?:paper|lecture|code)"/.test(anchor))
    // The local training-lab entry (T1) is not a paper/lecture/code candidate
    // and intentionally keeps a plain link instead of a source excerpt image.
    const labCandidates = candidates.filter((anchor) => /data-loc="labs\//.test(anchor))
    const extras = [...html.matchAll(/class="rlw-paper-extra"/g)]
    const images = [...html.matchAll(/<img\b[^>]*src="\/learning\/api\/figure\?name=/g)]
    const withScreenshot = candidates.length - labCandidates.length
    assert.ok(candidates.length >= min, `${id} should keep at least ${min} curated candidates`)
    assert.equal(extras.length, withScreenshot, `${id}: each paper/lecture/code candidate should have one .rlw-paper-extra`)
    assert.ok(images.length >= withScreenshot, `${id}: each paper/lecture/code candidate should point at a key-info screenshot`)
  }
})

test('paper anchors carry card metadata and every paper gets a card', async () => {
  for (const [id, minPapers] of [['ch01', 7], ['ch02', 14]]) {
    const html = await readChapter(id)
    const anchors = [...html.matchAll(/<a\b[^>]*data-kind="paper"[^>]*>/g)].map((match) => match[0])
    assert.ok(anchors.length >= minPapers)
    for (const anchor of anchors) {
      assert.match(anchor, /data-ref-title="[^"]+"/, `${id} paper anchor missing title: ${anchor.slice(0, 120)}`)
      assert.match(anchor, /data-ref-authors="[^"]+"/, `${id} paper anchor missing authors: ${anchor.slice(0, 120)}`)
      assert.match(anchor, /data-ref-year="\d{4}"/, `${id} paper anchor missing year: ${anchor.slice(0, 120)}`)
    }
  }
})

test('review-modal question styles stay scoped and do not resize chapter questions', async () => {
  const client = await readFile(path.join(root, 'client.js'), 'utf8')
  // 章节段落也用 .rlw-question；review modal 的字号规则必须限定在 .rlw-modal-body 内。
  const globalRules = client.match(/^[ \t]*\.rlw-question[ \t]*\{/gm) || []
  assert.deepEqual(globalRules, [], 'unscoped .rlw-question rules would override chapter question typography')
  assert.match(client, /\.rlw-modal-body \.rlw-question \{/)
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
  for (const [id, minBlocks] of [['ch01', 6], ['ch02', 12]]) {
    const html = await readChapter(id)
    const blocks = extractRefsBlocks(html)
    assert.ok(blocks.length >= minBlocks, `${id} needs at least ${minBlocks} candidate blocks`)
    const all = blocks.join('')
    // 块内不能有 <p>/<ul>/<table> 等会拿 data-block-id 的标签，否则会挤动旧边注锚点。
    assert.doesNotMatch(all, /<(?:p|ul|ol|table|blockquote|pre|details|figure)(?:\s|>)/i)
    assert.match(all, /data-kind="paper"/)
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
  const paperAnchors = [...html.matchAll(/<a\b[^>]*>/g)].map((m) => m[0])
    .filter((anchor) => /class="[^"]*\brlw-ref\b/.test(anchor) && /data-kind="paper"/.test(anchor))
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

test('chapter reading themes stay within the designed layouts and palettes', async () => {
  const themes = JSON.parse(await readFile(path.join(root, 'content/chapters/reading-themes.json'), 'utf8'))
  const layouts = new Set(['base', 'spread', 'broadsheet', 'ledger', 'marginal'])
  const palettes = new Set(['blue', 'red', 'green', 'magenta', 'amber', 'violet'])
  for (const [id, theme] of Object.entries(themes)) {
    assert.ok(layouts.has(theme.layout), `${id}: unknown layout ${theme.layout}`)
    assert.ok(palettes.has(theme.palette), `${id}: unknown palette ${theme.palette}`)
    for (const question of theme.questions || []) {
      assert.equal(typeof question.text, 'string')
      assert.ok(question.text.trim().length > 0)
    }
    for (const item of theme.evidence?.items || []) {
      assert.equal(typeof item.key, 'string')
      assert.equal(typeof item.label, 'string')
      assert.equal(typeof item.value, 'string')
    }
  }
  assert.equal(themes.ch02.layout, 'spread')
  assert.equal(themes.ch02.palette, 'red')
  assert.equal(themes.ch02.questions.length, 3)
  assert.equal(themes.ch02.evidence.items.length, 2)
})
