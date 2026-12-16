#!/usr/bin/env node
/**
 * V1 手动验收 CLI。全部输出 JSON，方便接进 Host / 测试。
 *
 *   node bin/learning-wiki.mjs init --root /tmp/wiki
 *   node bin/learning-wiki.mjs write --root /tmp/wiki --slug policy-gradient --file page.md
 *   node bin/learning-wiki.mjs index --root /tmp/wiki
 *   node bin/learning-wiki.mjs lint --root /tmp/wiki
 *   node bin/learning-wiki.mjs due --db /tmp/review.db
 *   node bin/learning-wiki.mjs grade --db /tmp/review.db --id r_x --grade 5 --answer "说清了"
 */
import { readFile } from 'node:fs/promises'
import process from 'node:process'
import { WikiStore } from '../src/wiki-store.mjs'

const commands = {
  init, status, index, lint, page, write, undo, due, grade, stats,
}

async function main() {
  const [command, ...rest] = process.argv.slice(2)
  const fn = commands[command]
  if (!fn) {
    console.error(`unknown command: ${command || '(none)'}\ncommands: ${Object.keys(commands).join(', ')}`)
    process.exitCode = 2
    return
  }
  const args = parseArgs(rest)
  try {
    const result = await fn(args)
    console.log(JSON.stringify(result, null, 2))
  } catch (error) {
    console.error(JSON.stringify({ ok: false, code: error.code || 'error', message: error.message }, null, 2))
    process.exitCode = 1
  }
}

async function init(args) {
  const root = required(args, 'root')
  const store = new WikiStore(root, { topic: args.topic || 'LLM RL' })
  await store.init()
  return { ok: true, ...(await store.status()) }
}

async function status(args) {
  const store = new WikiStore(required(args, 'root'), { topic: args.topic || 'LLM RL' })
  return { ok: true, ...(await store.status()) }
}

async function index(args) {
  const store = new WikiStore(required(args, 'root'), { topic: args.topic || 'LLM RL' })
  const text = await store.refreshIndex()
  return { ok: true, indexPath: store.indexPath, pages: (await store.listPages()).length, bytes: Buffer.byteLength(text) }
}

async function lint(args) {
  const store = new WikiStore(required(args, 'root'), { topic: args.topic || 'LLM RL' })
  return { ok: true, ...(await store.lint()) }
}

async function page(args) {
  const store = new WikiStore(required(args, 'root'), { topic: args.topic || 'LLM RL' })
  const page = await store.readPage(required(args, 'slug'))
  return { ok: true, page }
}

async function write(args) {
  const store = new WikiStore(required(args, 'root'), { topic: args.topic || 'LLM RL' })
  const content = args.file ? await readFile(args.file, 'utf8') : args.content
  if (!content) throw new Error('write 需要 --file 或 --content')
  const page = await store.writePage(required(args, 'slug'), content, {
    reason: args.reason || 'cli',
    actor: args.actor || 'user',
    allowHumanEdit: args.allowHumanEdit === 'true',
  })
  return { ok: true, page }
}

async function undo(args) {
  const store = new WikiStore(required(args, 'root'), { topic: args.topic || 'LLM RL' })
  const page = await store.restorePage(required(args, 'slug'))
  return { ok: true, restored: page }
}

async function due(args) {
  const { ReviewStore } = await import('../src/review-store.mjs')
  const store = new ReviewStore(required(args, 'db'))
  try {
    const items = store.due({ limit: Number(args.limit || 3) })
    return { ok: true, due: items, stats: store.stats() }
  } finally {
    store.close()
  }
}

async function grade(args) {
  const { ReviewStore } = await import('../src/review-store.mjs')
  const store = new ReviewStore(required(args, 'db'))
  try {
    const item = store.grade({
      itemId: required(args, 'id'),
      grade: Number(required(args, 'grade')),
      answer: args.answer || '',
    })
    return { ok: true, item }
  } finally {
    store.close()
  }
}

async function stats(args) {
  const { ReviewStore } = await import('../src/review-store.mjs')
  const store = new ReviewStore(required(args, 'db'))
  try {
    return { ok: true, ...store.stats() }
  } finally {
    store.close()
  }
}

function parseArgs(argv) {
  const out = {}
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i]
    if (!arg.startsWith('--')) continue
    const key = arg.slice(2)
    const next = argv[i + 1]
    if (next && !next.startsWith('--')) {
      out[key] = next
      i += 1
    } else {
      out[key] = true
    }
  }
  return out
}

function required(args, key) {
  if (args[key] === undefined || args[key] === true) throw new Error(`缺少 --${key}`)
  return String(args[key])
}

main()
