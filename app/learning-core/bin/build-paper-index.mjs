#!/usr/bin/env node
/**
 * 从 docs/reference/05_推荐阅读论文/index.json 生成 INDEX.md。
 * 只读索引文件、只写 Markdown；PDF 的下载/替换由人工或同步脚本完成。
 */
import { readFile, writeFile, stat } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const here = path.dirname(fileURLToPath(import.meta.url))
const repoRoot = path.resolve(here, '../../..')
const libDir = path.join(repoRoot, 'docs/reference/05_推荐阅读论文')

function esc(value) {
  return String(value ?? '').replace(/\|/g, '\\|')
}

function displayName(paper) {
  const authors = paper.authors || []
  if (!authors.length) return ''
  const first = String(authors[0]).split(',')[0].trim()
  return authors.length > 1 ? `${first} et al.` : first
}

function paperLabel(paper) {
  const name = displayName(paper)
  const title = esc(paper.title || paper.id)
  const year = paper.year || '—'
  return name ? `${name} (${year}). *${title}*` : `*${title}*`
}

function sourceCell(paper) {
  if (paper.kind === 'arxiv') return `[arXiv:${paper.id}](${paper.source})`
  return `[${esc(paper.venue || 'source')}](${paper.source})`
}

async function fileExists(file) {
  try { await stat(path.join(libDir, file)); return true } catch { return false }
}

const index = JSON.parse(await readFile(path.join(libDir, 'index.json'), 'utf8'))
const papers = index.papers || []
const lines = []
const downloaded = papers.filter((paper) => paper.downloaded).length

lines.push('# 推荐阅读论文 · 本地索引')
lines.push('')
lines.push(`> 生成：${index.generatedAt || '—'} ｜ 目录：\`docs/reference/05_推荐阅读论文/\``)
lines.push(`> 共 ${papers.length} 篇：${downloaded} 篇本地 PDF，${papers.length - downloaded} 篇仅索引。`)
lines.push('> 来源：`docs/curriculum/` 第 1、2 章的「延伸阅读 · 候选」与章末「论文卡片」。')
lines.push('> 年份：arXiv 论文为首次提交年，非 arXiv 论文为出版年。')
lines.push('> 本地 PDF 仅供个人阅读；引用/再分发边界见 `docs/reference/版权与合规说明.md`。')
lines.push('')
lines.push('## 全部论文')
lines.push('')
lines.push('| 论文 | 年 | 来源 | 本地文件 | 推荐位置 |')
lines.push('|---|---|---|---|---|')
for (const paper of papers) {
  const file = paper.file || ''
  const exists = file ? await fileExists(file) : false
  let local
  if (paper.downloaded && file && exists) local = `[${file}](${file})`
  else if (file && exists) local = `[${file}](${file})（索引标记未完成）`
  else if (file) local = `\`${file}\`（未下载）${paper.note ? ` — ${esc(paper.note)}` : ''}`
  else local = paper.note ? `—（${esc(paper.note)}）` : '—'
  const positions = (paper.recommended || []).join('；') || '—'
  lines.push(`| ${paperLabel(paper)} | ${paper.year || '—'} | ${sourceCell(paper)} | ${local} | ${esc(positions)} |`)
}
lines.push('')
lines.push('## 说明')
lines.push('')
lines.push('- `index.json` 是机器可读版本，含作者列表、本地文件名、来源链接和推荐位置。')
lines.push('- 文件名规则：arXiv 论文用 `arXiv ID.pdf`；非 arXiv 用 `短名-年份.pdf`。')
lines.push('- 这些论文原本散在 `docs/reference/01_必读论文_课程指定/`、`04_补充论文/` 等目录；本轮在 `05_推荐阅读论文/` 建一份按推荐阅读整理的本地副本。')
lines.push('- 05_ 里补了若干原 54 篇之外的 arXiv 论文；许可未逐篇核对，公开前按 arXiv abs 页的 license 字段重新核对。')
lines.push('- 阅读页里的论文候选优先在抽屉打开这里的本地 PDF；抽屉右上角仍保留 arXiv / 原站链接。')
lines.push('- 新增/修改推荐后，请更新本目录的 `index.json` 与 `INDEX.md`；Markdown 可运行 `cd app/learning-core && npm run papers:index` 重新生成。')
lines.push('')
await writeFile(path.join(libDir, 'INDEX.md'), lines.join('\n'), 'utf8')
console.log(`[papers] ${papers.length} papers, ${downloaded} downloaded -> ${path.join(libDir, 'INDEX.md')}`)
