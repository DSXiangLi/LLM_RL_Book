#!/usr/bin/env node
/**
 * 把 docs/curriculum/*.md 编译成阅读页用的 HTML（Pandoc + MathML）。
 *
 * 产物：
 *   content/chapters/ch01.md   原文（给 ingest / LLM）
 *   content/chapters/ch01.html 阅读页 HTML（公式为 MathML，保留 details/table）
 *   content/chapters/index.json
 */
import { execFileSync } from 'node:child_process'
import { mkdir, readFile, readdir, writeFile } from 'node:fs/promises'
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
    await writeFile(path.join(outDir, `${id}.html`), html, 'utf8')
    index.push({ id, title, file: `${id}.md`, html: `${id}.html`, hours: hoursOf(markdown) })
    console.log(`[content] ${id} ${title} (${html.length} bytes)`)
  }
  await writeFile(path.join(outDir, 'index.json'), JSON.stringify(index, null, 2) + '\n', 'utf8')
  console.log(`[content] ${index.length} chapters -> ${outDir}`)
}

main().catch((error) => {
  console.error(error)
  process.exitCode = 1
})
