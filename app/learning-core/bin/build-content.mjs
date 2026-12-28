#!/usr/bin/env node
/**
 * 把 docs/curriculum/*.md 编译成阅读页用的 HTML（Pandoc + MathML），
 * 并在同一次构建里输出抽取知识树用的块索引。
 *
 * 产物：
 *   content/chapters/ch01.md          原文（给抽取 / LLM 的小节切片用）
 *   content/chapters/ch01.html        阅读页 HTML（公式为 MathML，保留 details/table）
 *   content/chapters/ch01.blocks.json 块索引：id / 文本 / hash / sectionId / 论文 refs
 *   content/chapters/index.json
 *
 * 设计见 docs/design/20-知识树-从阅读中长出的概念网络.md §3.1。
 */
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { access, mkdir, readFile, readdir, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const here = path.dirname(fileURLToPath(import.meta.url))
const repoRoot = path.resolve(here, '../../..')
const sourceDir = path.join(repoRoot, 'docs/curriculum')
const outDir = path.resolve(here, '../content/chapters')

function hoursOf(markdown) {
  const match = /课时\s*(\d+)\s*h/i.exec(markdown)
  return match ? Number(match[1]) : null
}

function titleOf(markdown) {
  const line = markdown.split('\n').find((item) => /^#\s+/.test(item))
  return line ? line.replace(/^#\s+/, '').trim() : ''
}

const BLOCK_TAGS = new Set(['p', 'h2', 'h3', 'h4', 'ul', 'ol', 'table', 'blockquote', 'pre', 'details', 'figure', 'hr'])
const VOID_TAGS = new Set(['area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta', 'param', 'source', 'track', 'wbr'])

function addBlockIds(html, chapterId) {
  let n = 0
  let last = 0
  let out = ''
  const stack = []
  const re = /<\/?([a-zA-Z][\w-]*)([^>]*)>/g
  let match
  while ((match = re.exec(html)) !== null) {
    const tag = match[1].toLowerCase()
    const closing = match[0].startsWith('</')
    out += html.slice(last, match.index)
    let token = match[0]
    if (!closing && BLOCK_TAGS.has(tag)) {
      if (stack.length === 0) {
        n += 1
        token = `<${tag} data-block-id="${chapterId}.b${String(n).padStart(3, '0')}"${match[2]}>`
      }
      if (tag !== 'hr') stack.push(tag)
    } else if (closing && BLOCK_TAGS.has(tag)) {
      const index = stack.lastIndexOf(tag)
      if (index >= 0) stack.splice(index, 1)
    }
    out += token
    last = match.index + match[0].length
  }
  out += html.slice(last)
  return out
}

function escapeAttribute(value) {
  return String(value).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;')
}

const MATERIAL_LOC_PATTERN = String.raw`(?:\s*(?:p\.|pp\.)\s*\d+(?:\s*[–-]\s*\d+)?)(?:\s*[，,、]\s*p\.\s*\d+(?:\s*[–-]\s*\d+)?)*`

function annotateMaterialPages(html) {
  const pattern = new RegExp(
    `(<a class="rlw-material" data-material="([^"]+)"[^>]*>[\\s\\S]*?<\\/a>)(<\\/code>)?(${MATERIAL_LOC_PATTERN})`,
    'g',
  )
  return html.replace(pattern, (whole, anchor, _code, closeCode, loc) => {
    if (/data-page=/.test(anchor)) return whole
    const page = /\d+/.exec(loc)?.[0] || ''
    if (!page) return whole
    const openEnd = anchor.indexOf('>')
    if (openEnd < 0) return whole
    const tagged = `${anchor.slice(0, openEnd)} data-page="${page}" data-loc="${escapeAttribute(loc.trim())}"${anchor.slice(openEnd)}`
    return tagged + (closeCode || '') + loc
  })
}

/**
 * 只替换正文文本里的讲义代号，不碰标签属性和已有链接；
 * 紧跟其后的 `p.33` / `pp.31–34` 会一并收进 data-page，阅读页打开具体页。
 */
function addMaterialLinks(html, materials, codes) {
  if (!codes.length) return html
  const sorted = [...codes].sort((a, b) => b.length - a.length)
  const pattern = new RegExp(`\\b(${sorted.map((code) => code.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')})\\b`, 'g')
  const token = /(<[^>]+>)|([^<]+)/g
  let out = ''
  let anchorDepth = 0
  let match
  while ((match = token.exec(html)) !== null) {
    if (match[1]) {
      const tag = match[1]
      if (/^<\/a\b/i.test(tag)) anchorDepth = Math.max(0, anchorDepth - 1)
      else if (/^<a\b/i.test(tag)) anchorDepth += 1
      out += tag
      continue
    }
    const text = match[2]
    if (anchorDepth > 0) {
      out += text
      continue
    }
    out += text.replace(pattern, (code) => {
      const meta = materials[code]
      if (!meta) return code
      const title = escapeAttribute(meta.title)
      const kind = escapeAttribute(meta.kind || 'lecture')
      return `<a class="rlw-material" data-material="${code}" title="${title}" data-kind="${kind}">${code}</a>`
    })
  }
  return annotateMaterialPages(out)
}

/* ------------------------------------------------------------------ */
/* 图表：把章节里 `figures/<name>` 的图片内联成 data URI               */
/* ------------------------------------------------------------------ */

const FIGURE_MIME = {
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
  '.svg': 'image/svg+xml',
}

/**
 * 章节 HTML 最终是插进阅读页 DOM 的，相对路径会按宿主页面解析。
 * 图片改由 Host 的 `/learning/api/figure` 提供；这里只把 `figures/<name>`
 * 改写成可缓存的绝对 API 地址，避免把几十张卡片图塞进同一份 HTML。
 * 只允许 figures/ 下的单个文件名，不做目录穿越。
 */
async function rewriteFigures(html, figuresDir) {
  const re = /<img\b([^>]*?)src="figures\/([^"]+)"([^>]*)>/gi
  const names = new Set()
  let match
  while ((match = re.exec(html)) !== null) names.add(match[2])
  if (!names.size) return html
  for (const name of names) {
    if (!/^[A-Za-z0-9._-]+$/.test(name)) throw new Error(`图表文件名不合法：${name}`)
    if (!FIGURE_MIME[path.extname(name).toLowerCase()]) throw new Error(`不支持的图表类型：${name}`)
    await access(path.join(figuresDir, name))
  }
  re.lastIndex = 0
  return html.replace(re, (whole, before, name, after) => {
    const url = `/learning/api/figure?name=${encodeURIComponent(name)}`
    return `<img${before}src="${url}"${after}>`
  })
}

/**
 * 给论文 / 讲义 / 代码候选补上卡片需要的元数据：
 * 论文带完整题名、作者、年份；讲义带 material 库里的完整标题。
 * 正文里的短标签保留，卡片不再要求作者把长题名抄进 Markdown。
 */
function annotateReferenceMeta(html, materials) {
  return html.replace(/<a\b([^>]*)>/gi, (whole, attrs) => {
    let materialId = ''
    const local = /\bdata-local-material="([^"]+)"/.exec(attrs)
    const dataMaterial = /\bdata-material="([^"]+)"/.exec(attrs)
    const hrefMaterial = /\bhref="material:([^"#]+)/.exec(attrs)
    materialId = local?.[1] || dataMaterial?.[1] || hrefMaterial?.[1] || ''
    if (!materialId) return whole
    const meta = materials[materialId]
    if (!meta) return whole
    let extra = ''
    if (meta.title && !/\bdata-ref-title\s*=/.test(attrs)) {
      extra += ` data-ref-title="${escapeAttribute(meta.title)}"`
    }
    if (meta.kind === 'paper') {
      if (Array.isArray(meta.authors) && meta.authors.length && !/\bdata-ref-authors\s*=/.test(attrs)) {
        const authors = meta.authors.length > 3
          ? `${meta.authors.slice(0, 3).join('; ')} et al.`
          : meta.authors.join('; ')
        extra += ` data-ref-authors="${escapeAttribute(authors)}"`
      }
      if (Number.isFinite(meta.year) && !/\bdata-ref-year\s*=/.test(attrs)) {
        extra += ` data-ref-year="${meta.year}"`
      }
    }
    return `<a${attrs}${extra}>`
  })
}

/* ------------------------------------------------------------------ */
/* 块索引                                                              */
/* ------------------------------------------------------------------ */

function decodeEntities(value) {
  return String(value || '')
    .replace(/&#x([0-9a-f]+);/gi, (_, hex) => String.fromCodePoint(parseInt(hex, 16)))
    .replace(/&#(\d+);/g, (_, dec) => String.fromCodePoint(Number(dec)))
    .replace(/&nbsp;/g, ' ')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&amp;/g, '&')
}

function parseAttributes(raw) {
  const attrs = {}
  const re = /([a-zA-Z_:][\w:.-]*)\s*=\s*(?:"([^"]*)"|'([^']*)')/g
  let match
  while ((match = re.exec(raw)) !== null) {
    attrs[match[1].toLowerCase()] = decodeEntities(match[2] ?? match[3] ?? '')
  }
  return attrs
}

function blockText(html) {
  // MathML 的 alttext 是公式的 TeX 形式，比把 MathML 标签剥成字符更适合送进抽取模型。
  const withMath = String(html || '').replace(/<math\b([^>]*)>[\s\S]*?<\/math>/gi, (whole, attrs) => {
    const parsed = parseAttributes(attrs)
    return parsed.alttext ? ` $${parsed.alttext}$ ` : whole
  })
  return decodeEntities(
    withMath
      .replace(/<style\b[\s\S]*?<\/style>/gi, ' ')
      .replace(/<script\b[\s\S]*?<\/script>/gi, ' ')
      .replace(/<[^>]+>/g, ' '),
  )
    .replace(/\s+/g, ' ')
    .trim()
}

function shortHash(value) {
  return createHash('sha256').update(String(value || '')).digest('hex').slice(0, 16)
}

/**
 * 按顶层 data-block-id 切块。addBlockIds 只给顶层块标 id，所以这里用标签栈
 * 找回每个块的完整 HTML（嵌套标签不动到外层结构）。
 */
function extractBlocks(html, chapterId) {
  const blocks = []
  let current = null
  const stack = []
  // 注：文本节点/注释里的 "<" 可能在极少数代码块里出现；目前课程内容没有，保持简单可靠。
  const tokenRe = /<(\/?)([a-zA-Z][\w-]*)([^>]*)>/g
  let match
  let cursor = 0
  const append = (text) => { if (current) current.html += text }
  while ((match = tokenRe.exec(html)) !== null) {
    const token = match[0]
    const closing = match[1] === '/'
    const tag = match[2].toLowerCase()
    const attrs = match[3]
    if (cursor < match.index) append(html.slice(cursor, match.index))
    cursor = match.index + token.length
    if (!current) {
      if (!closing && /\bdata-block-id\s*=/.test(attrs)) {
        const id = decodeEntities(/\bdata-block-id\s*=\s*"([^"]+)"/.exec(attrs)?.[1] || '')
        if (id) {
          current = { id, tag, html: '', start: match.index, end: cursor }
          stack.length = 0
          append(token)
          if (!VOID_TAGS.has(tag)) stack.push(tag)
          else {
            current.end = cursor
            blocks.push(current)
            current = null
          }
          continue
        }
      }
      continue
    }
    append(token)
    if (!closing) {
      if (!VOID_TAGS.has(tag)) stack.push(tag)
      else if (stack.length === 0) {
        current.end = cursor
        blocks.push(current)
        current = null
      }
    } else {
      const index = stack.lastIndexOf(tag)
      if (index >= 0) stack.splice(index, 1)
      if (stack.length === 0) {
        current.end = cursor
        blocks.push(current)
        current = null
      }
    }
  }
  if (current) {
    append(html.slice(cursor))
    current.end = html.length
    blocks.push(current)
  }

  let lastH2 = null
  return blocks.map((block) => {
    const tag = block.tag
    const heading = /^h[234]$/.test(tag)
    const level = heading ? Number(tag[1]) : null
    if (heading && level === 2) lastH2 = block.id
    const sectionId = heading && level === 2 ? block.id : (lastH2 || null)
    const text = blockText(block.html)
    const kind = heading
      ? 'heading'
      : tag === 'p'
        ? 'paragraph'
        : tag === 'ul' || tag === 'ol'
          ? 'list'
          : tag === 'blockquote'
            ? 'quote'
            : tag === 'table'
              ? 'table'
              : tag === 'pre'
                ? 'code'
                : tag === 'details'
                  ? 'details'
                  : tag === 'figure'
                    ? 'figure'
                    : tag === 'hr'
                      ? 'hr'
                      : 'paragraph'
    const out = {
      id: block.id,
      kind,
      sectionId,
      text,
      hash: shortHash(text),
      html: block.html,
      start: block.start,
      end: block.end,
    }
    if (heading) out.level = level
    return out
  })
}

function extractRefs(html, blocks, chapterId, materials) {
  const refs = []
  const seen = new Set()
  const blockAt = (position) => {
    let previous = null
    for (const block of blocks) {
      if (position >= block.start && position < block.end) return block
      if (block.end <= position) previous = block
      else break
    }
    return previous || blocks[0] || null
  }
  const pushRef = (block, materialId, extra = {}) => {
    const meta = materials[materialId]
    if (!meta || meta.kind !== 'paper') return
    const page = Number.isFinite(extra.page) ? extra.page : (() => {
      const loc = String(extra.loc || '')
      const found = /(?:p\.|pp\.)\s*(\d+)/.exec(loc)
      return found ? Number(found[1]) : undefined
    })()
    const key = [block.id, materialId, page ?? '', extra.highlight || '', extra.loc || ''].join('|')
    if (seen.has(key)) return
    seen.add(key)
    const ref = {
      id: `ref_${chapterId}_${String(refs.length + 1).padStart(3, '0')}`,
      sectionId: block.sectionId,
      anchorBlockId: block.id,
      kind: 'paper',
      materialId,
      title: meta.title,
      loc: extra.loc || '',
      page,
      highlight: extra.highlight || '',
      claim: extra.claim || '',
    }
    refs.push(ref)
  }

  // 候选阅读的 .rlw-refs 不在 data-block-id 块内，所以整份 HTML 扫锚点，
  // 落到它前面的那个块或包含它的块上。
  const anchorRe = /<a\b([^>]*)>([\s\S]*?)<\/a>/gi
  let anchor
  while ((anchor = anchorRe.exec(html)) !== null) {
    const attrs = parseAttributes(anchor[1])
    const kind = attrs['data-kind'] || ''
    if (kind && kind !== 'paper') continue
    let materialId = attrs['data-local-material'] || ''
    if (!materialId && attrs['data-material'] && materials[attrs['data-material']]?.kind === 'paper') {
      materialId = attrs['data-material']
    }
    if (!materialId) {
      const href = attrs.href || ''
      const found = /arxiv\.org\/(?:abs|pdf)\/(\d{4}\.\d{4,5})/.exec(href)
      if (found && materials[found[1]]?.kind === 'paper') materialId = found[1]
    }
    if (!materialId) continue
    const block = blockAt(anchor.index)
    if (!block) continue
    // 锚点后面紧跟的短句就是这条候选阅读的“claim”（如“—— 1000 条精挑数据为什么够用。”）。
    const tailEnd = html.indexOf('<', anchorRe.lastIndex)
    const tailRaw = decodeEntities(html.slice(anchorRe.lastIndex, tailEnd < 0 ? html.length : tailEnd))
    const claim = tailRaw.replace(/^[\s—\-–:：·,，。]+/, '').replace(/[。\s]+$/, '').slice(0, 80)
    pushRef(block, materialId, {
      loc: attrs['data-loc'] || '',
      page: attrs['data-page'] ? Number(attrs['data-page']) : undefined,
      highlight: attrs['data-highlight'] || '',
      claim,
    })
  }
  for (const block of blocks) {
    // 章末论文卡片 / 表格里的 arXiv 编号（可能不是链接）。
    const arxivRe = /arXiv:\s*(\d{4}\.\d{4,5})/g
    let found
    while ((found = arxivRe.exec(block.text || '')) !== null) {
      if (materials[found[1]]?.kind === 'paper') pushRef(block, found[1], { claim: '' })
    }
  }
  return refs
}

function buildBlockIndex(html, chapterId, materials) {
  const raw = extractBlocks(html, chapterId)
  const blocks = raw.map(({ html: _html, start: _start, end: _end, ...rest }) => rest)
  return {
    chapterId,
    contentHash: shortHash(html),
    blocks,
    refs: extractRefs(html, raw, chapterId, materials),
  }
}

/**
 * 保留旧块的 data-block-id：按 (kind, text hash) 对回上一版 blocks.json。
 * 删节、改写后剩下的块不会整体顺延，边注 / 知识树里引用的旧 block_id 仍然指向同一内容；
 * 新块从旧最大编号之后接着编号，不与保留的旧 id 冲突。
 */
function preserveBlockIds(html, chapterId, previousBlocks) {
  if (!Array.isArray(previousBlocks) || !previousBlocks.length) return html
  const currentBlocks = extractBlocks(html, chapterId)
  const queues = new Map()
  for (const block of previousBlocks) {
    if (!block) continue
    const key = `${block.kind}:${block.hash}`
    if (!queues.has(key)) queues.set(key, [])
    queues.get(key).push(block.id)
  }
  let maxNumber = 0
  for (const block of previousBlocks) {
    const match = /\.b(\d+)$/.exec(block.id || '')
    if (match) maxNumber = Math.max(maxNumber, Number(match[1]))
  }
  const mapping = new Map()
  for (const block of currentBlocks) {
    const key = `${block.kind}:${block.hash}`
    const queue = queues.get(key)
    const preserved = queue && queue.length ? queue.shift() : ''
    if (preserved) {
      mapping.set(block.id, preserved)
    } else {
      maxNumber += 1
      mapping.set(block.id, `${chapterId}.b${String(maxNumber).padStart(3, '0')}`)
    }
  }
  return html.replace(/data-block-id="([^"]+)"/g, (whole, id) => {
    const next = mapping.get(id)
    return next ? `data-block-id="${next}"` : whole
  })
}

async function main() {
  const files = (await readdir(sourceDir))
    .filter((name) => /^\d{2}-.*\.md$/.test(name))
    .filter((name) => !name.startsWith('_'))
    .filter((name) => !name.startsWith('00-'))
    .sort()
  if (!files.length) throw new Error(`没有找到章节：${sourceDir}`)
  await mkdir(outDir, { recursive: true })
  const materials = JSON.parse(await readFile(path.join(outDir, '../materials.json'), 'utf8'))
  // 论文素材也登记在 materials.json，但只让讲义代号（S15 / R03 / P09…）在正文里自动成链。
  const codes = Object.entries(materials)
    .filter(([, meta]) => meta.kind === 'lecture' && meta.autoLink !== false)
    .map(([code]) => code)
  const index = []
  for (const file of files) {
    const id = `ch${file.slice(0, 2)}`
    const markdown = await readFile(path.join(sourceDir, file), 'utf8')
    const title = titleOf(markdown)
    await writeFile(path.join(outDir, `${id}.md`), markdown, 'utf8')
    const blocksPath = path.join(outDir, `${id}.blocks.json`)
    let previousBlocks = []
    try {
      const previous = JSON.parse(await readFile(blocksPath, 'utf8'))
      previousBlocks = Array.isArray(previous.blocks) ? previous.blocks : []
    } catch { /* 首次构建没有上一版 */ }
    let html = execFileSync('pandoc', [
      path.join(outDir, `${id}.md`),
      '-f', 'markdown',
      '-t', 'html5',
      '--mathml',
      '--no-highlight',
      '--wrap=none',
    ], { encoding: 'utf8', maxBuffer: 32 * 1024 * 1024 })
    html = addBlockIds(html, id)
    html = addMaterialLinks(html, materials, codes)
    html = annotateReferenceMeta(html, materials)
    html = await rewriteFigures(html, path.join(outDir, '../figures'))
    if (id === 'ch01') {
      try {
        const plane = await readFile(path.join(outDir, '../figures/ch01-plane.svg'), 'utf8')
        let replaced = false
        html = html.replace(/<pre[^>]*>[\s\S]*?<\/pre>/i, (match) => {
          if (replaced || !/合格区域|详略程度|合格回答/.test(match)) return match
          replaced = true
          return `<figure class="rlw-figure">${plane}<figcaption>合格区域是一个面；★ 是 SFT 数据里实际被抽到的几个点。</figcaption></figure>`
        })
      } catch { /* 没有图就保持原样 */ }
    }
    html = preserveBlockIds(html, id, previousBlocks)
    await writeFile(path.join(outDir, `${id}.html`), html, 'utf8')
    const blocks = buildBlockIndex(html, id, materials)
    await writeFile(blocksPath, JSON.stringify(blocks, null, 2) + '\n', 'utf8')
    index.push({ id, title, file: `${id}.md`, html: `${id}.html`, hours: hoursOf(markdown) })
    console.log(`[content] ${id} ${title} (${html.length} bytes, ${blocks.blocks.length} blocks, ${blocks.refs.length} refs)`)
  }
  await writeFile(path.join(outDir, 'index.json'), JSON.stringify(index, null, 2) + '\n', 'utf8')
  console.log(`[content] ${index.length} chapters -> ${outDir}`)
}

main().catch((error) => {
  console.error(error)
  process.exitCode = 1
})
