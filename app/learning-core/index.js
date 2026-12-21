/**
 * DSH Host half of the RL learning workbench.
 *
 * 暴露知识树（文件版）+ 阅读 / 边注 / 复习 over /learning/api/*。
 * Wiki 已删除（docs/design/20）。
 */
import os from 'node:os'
import { spawn } from 'node:child_process'
import path from 'node:path'
import { createReadStream } from 'node:fs'
import { readFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { LearningService } from './src/learning-service.mjs'
import { TreeError } from './src/tree-store.mjs'
import { ReviewError } from './src/review-store.mjs'

export const name = 'rl-learning-workbench'
export const inject = ['webServer', 'llm']

const API_PREFIX = '/learning/api'
const MAX_BODY = 2 * 1024 * 1024
const PLUGIN_ROOT = path.dirname(fileURLToPath(import.meta.url))
const PUBLISHED_FILES = new Map([
  ['/paper/view', ['viewer/paper-viewer.html', 'text/html; charset=utf-8']],
  ['/paper/viewer.css', ['viewer/paper-viewer.css', 'text/css; charset=utf-8']],
  ['/paper/viewer.js', ['viewer/paper-viewer.js', 'text/javascript; charset=utf-8']],
  ['/paper/pdfjs/pdf.min.mjs', ['viewer/pdfjs/pdf.min.mjs', 'text/javascript; charset=utf-8']],
  ['/paper/pdfjs/pdf.worker.min.mjs', ['viewer/pdfjs/pdf.worker.min.mjs', 'text/javascript; charset=utf-8']],
])

export function apply(ctx, config = {}) {
  return ctx.effect(async () => {
    const root = expandRoot(config.root || '~/.dsh/learning')
    const topic = String(config.topic || 'LLM RL')
    const referenceDir = config.referenceDir || '/home/lixiang/Desktop/LLM_RL_Book-main/docs/reference'
    const petEveryPercent = config.pet?.everyPercent
    const service = new LearningService({ root, topic, referenceDir, petEveryPercent })
    const llmConfig = { provider: config.provider, model: config.model }
    await service.init()
    ctx.logger?.info?.(`[learning] ready at ${root}`)

    const dispose = ctx.webServer.register({
      kind: 'prefix',
      path: API_PREFIX,
      auth: 'required',
      handler: (req, res) => handle(service, llmConfig, ctx, req, res),
    })

    return () => {
      try { dispose() } catch { /* already disposed */ }
      service.close()
    }
  }, 'rl-learning-workbench: routes')
}

async function handle(service, llmConfig, ctx, req, res) {
  try {
    const url = new URL(req.url || '/', 'http://learning.invalid')
    const route = url.pathname.slice(API_PREFIX.length) || '/'
    const method = (req.method || 'GET').toUpperCase()

    if (method === 'GET' && PUBLISHED_FILES.has(route)) {
      const [relative, contentType] = PUBLISHED_FILES.get(route)
      const body = await readFile(path.join(PLUGIN_ROOT, relative))
      res.writeHead(200, {
        'content-type': contentType,
        'cache-control': 'private, no-cache',
        'x-content-type-options': 'nosniff',
      })
      res.end(body)
      return
    }
    if (method === 'GET' && route === '/status') return json(res, 200, await service.status())
    if (method === 'GET' && route === '/tree') return json(res, 200, await service.getTree())
    if (method === 'GET' && route === '/tree/state') return json(res, 200, await service.getTreeState())
    if (method === 'POST' && route === '/tree/ingest') {
      const body = await readJson(req)
      return json(res, 200, await service.requestTreeIngest({
        chapterId: required(body.chapterId, 'chapterId'),
        throughBlockId: body.throughBlockId,
        reason: body.reason,
      }, treeLlm(ctx, llmConfig)))
    }
    if (method === 'POST' && route === '/tree/retry') {
      const body = await readJson(req)
      return json(res, 200, await service.retryTree({
        chapterId: required(body.chapterId, 'chapterId'),
        force: Boolean(body.force),
      }, treeLlm(ctx, llmConfig)))
    }
    if (method === 'POST' && route === '/tree/confirm') {
      const body = await readJson(req)
      return json(res, 200, await service.confirmTree(body))
    }
    if (method === 'POST' && route === '/tree/reject') {
      const body = await readJson(req)
      return json(res, 200, await service.rejectTree(body))
    }
    if (method === 'POST' && route === '/tree/merge') {
      const body = await readJson(req)
      return json(res, 200, await service.mergeConcept({
        fromId: required(body.fromId, 'fromId'),
        toId: required(body.toId, 'toId'),
      }))
    }
    if (method === 'POST' && route === '/tree/definition') {
      const body = await readJson(req)
      return json(res, 200, await service.updateTreeDefinition({
        id: required(body.id, 'id'),
        definition: required(body.definition, 'definition'),
      }))
    }
    if (method === 'GET' && route === '/material') {
      return json(res, 200, { ok: true, material: await service.getMaterial(required(url.searchParams.get('id'), 'id')) })
    }
    if (method === 'GET' && route === '/material/file') {
      const material = await service.getMaterial(required(url.searchParams.get('id'), 'id'))
      res.writeHead(200, {
        'content-type': 'application/pdf',
        'content-disposition': `inline; filename*=UTF-8''${encodeURIComponent(path.basename(material.absPath))}`,
        'cache-control': 'private, max-age=3600',
      })
      createReadStream(material.absPath).on('error', () => res.destroy()).pipe(res)
      return
    }
    if (method === 'GET' && route === '/chapters') return json(res, 200, await service.listChapters())
    if (method === 'GET' && route === '/chapter') {
      return json(res, 200, await service.readChapter(required(url.searchParams.get('id'), 'id')))
    }
    if (method === 'POST' && route === '/note') {
      const body = await readJson(req)
      return json(res, 200, await service.addNote({
        chapterId: required(body.chapterId, 'chapterId'),
        sectionId: body.sectionId,
        quote: body.quote,
        body: required(body.body, 'body'),
      }))
    }
    if (method === 'POST' && route === '/note/delete') {
      const body = await readJson(req)
      return json(res, 200, await service.deleteNote(required(body.id, 'id')))
    }
    if (method === 'GET' && route === '/notes') {
      return json(res, 200, await service.listNotes(required(url.searchParams.get('chapter'), 'chapter')))
    }
    if (method === 'POST' && route === '/ask') {
      const body = await readJson(req)
      const question = required(body.question, 'question')
      const chapter = body.chapterId ? await service.readChapter(required(body.chapterId, 'chapterId')) : null
      const answer = await askLlm(ctx, llmConfig, {
        chapterTitle: chapter?.chapter?.title || '',
        blockId: body.blockId || '',
        quote: body.quote || '',
        question,
        context: chapter ? contextAround(chapter.markdown, body.quote || '') : '',
      })
      return json(res, 200, { ok: true, answer })
    }
    if (method === 'POST' && route === '/formula') {
      const body = await readJson(req)
      const tex = required(body.tex, 'tex').slice(0, 4000)
      const display = Boolean(body.display)
      return json(res, 200, { ok: true, html: await renderFormula(tex, display) })
    }
    if (method === 'POST' && route === '/pet/question') {
      const body = await readJson(req)
      const percent = Number(body.percent)
      if (!Number.isFinite(percent)) throw httpError(400, 'percent 必须是数字')
      const question = await service.petQuestion(
        {
          chapterId: required(body.chapterId, 'chapterId'),
          percent,
          readText: typeof body.readText === 'string' ? body.readText : '',
        },
        (prompt, system) => runLlm(ctx, llmConfig, prompt, system, {
          label: '小梯出题',
          maxTokens: 900,
          temperature: 0.6,
        }),
      )
      return json(res, 200, question)
    }
    if (method === 'POST' && route === '/pet/quiz') {
      const body = await readJson(req)
      const percent = Number(body.percent)
      if (!Number.isFinite(percent)) throw httpError(400, 'percent 必须是数字')
      const quiz = await service.petQuiz(
        {
          chapterId: required(body.chapterId, 'chapterId'),
          percent,
          readText: typeof body.readText === 'string' ? body.readText : '',
        },
        (prompt, system) => runLlm(ctx, llmConfig, prompt, system, {
          label: '小梯出题',
          maxTokens: 900,
          temperature: 0.6,
        }),
      )
      return json(res, 200, quiz)
    }
    if (method === 'POST' && route === '/pet/judge') {
      const body = await readJson(req)
      return json(res, 200, await service.petJudge({
        quizId: required(body.quizId, 'quizId'),
        answer: body.answer,
      }))
    }
    if (method === 'POST' && route === '/pet/ask') {
      const body = await readJson(req)
      const percent = Number(body.percent)
      const answer = await service.petAsk(
        {
          chapterId: required(body.chapterId, 'chapterId'),
          percent: Number.isFinite(percent) ? percent : 0,
          readText: typeof body.readText === 'string' ? body.readText : '',
          question: required(body.question, 'question'),
          history: Array.isArray(body.history) ? body.history : [],
        },
        (prompt, system) => runLlm(ctx, llmConfig, prompt, system, {
          label: '小梯回答',
          maxTokens: 1400,
          temperature: 0.3,
        }),
      )
      return json(res, 200, answer)
    }
    if (method === 'POST' && route === '/chapter/read') {
      const body = await readJson(req)
      return json(res, 200, await service.markChapterRead(required(body.chapterId, 'chapterId')))
    }
    if (method === 'POST' && route === '/chapter/edit') {
      const body = await readJson(req)
      return json(res, 200, await service.saveChapterEdit(
        required(body.chapterId, 'chapterId'),
        required(body.html, 'html'),
      ))
    }
    if (method === 'POST' && route === '/chapter/reset') {
      const body = await readJson(req)
      return json(res, 200, await service.resetChapterEdit(required(body.chapterId, 'chapterId')))
    }
    if (method === 'GET' && route === '/review/due') {
      const limit = Number(url.searchParams.get('limit') || 3)
      return json(res, 200, await service.due(Math.max(1, Math.min(20, limit))))
    }
    if (method === 'POST' && route === '/review/grade') {
      const body = await readJson(req)
      return json(res, 200, await service.grade(
        required(body.itemId, 'itemId'),
        Number(body.grade),
        body.answer,
      ))
    }
    if (method === 'POST' && route === '/review/add') {
      const body = await readJson(req)
      if (!Array.isArray(body.items)) throw httpError(400, 'items 必须是数组')
      return json(res, 200, await service.addReviewItems(body.items))
    }
    return json(res, 404, { ok: false, error: 'not-found', path: route })
  } catch (error) {
    const status = statusFor(error)
    return json(res, status, {
      ok: false,
      error: error.code || 'error',
      message: error.message || String(error),
    })
  }
}

function statusFor(error) {
  if (error?.status) return error.status
  if (error instanceof TreeError) return error.status || (error.code === 'not-found' ? 404 : 400)
  if (error?.code === 'chapter-not-found') return 404
  if (error?.code === 'llm-unavailable') return 503
  if (error?.code === 'llm-failed') return 502
  if (error instanceof ReviewError) {
    if (error.code === 'not-found') return 404
    return 400
  }
  return 500
}

function json(res, status, value) {
  const body = JSON.stringify(value)
  res.writeHead(status, {
    'content-type': 'application/json; charset=utf-8',
    'cache-control': 'no-store',
    'x-content-type-options': 'nosniff',
  })
  res.end(body)
}

async function readJson(req) {
  const chunks = []
  let size = 0
  for await (const chunk of req) {
    size += chunk.length
    if (size > MAX_BODY) throw httpError(413, '请求体过大')
    chunks.push(chunk)
  }
  if (!chunks.length) return {}
  try {
    return JSON.parse(Buffer.concat(chunks).toString('utf8'))
  } catch {
    throw httpError(400, '请求体不是合法 JSON')
  }
}

function required(value, field) {
  if (typeof value !== 'string' || !value.trim()) throw httpError(400, `缺少 ${field}`)
  return value
}

function contextAround(markdown, quote) {
  const needle = String(quote || '').trim().slice(0, 80)
  if (needle) {
    const index = markdown.indexOf(needle)
    if (index >= 0) return markdown.slice(Math.max(0, index - 1800), index + needle.length + 2200)
  }
  return markdown.slice(0, 7000)
}

async function askLlm(ctx, config, input) {
  const prompt = `你是 RL 学习助教。请只根据下面的课程原文回答，不要编造原文没有的结论。

章节：${input.chapterTitle || '未知'}
块：${input.blockId || '未标'}
用户选区：${input.quote || '（无）'}
用户问题：${input.question}

课程原文节选：
"""
${input.context}
"""

要求：
1. 先用 2–4 句直接回答；
2. 再写「依据」，指出原文里哪一处支撑；
3. 如果原文不足以回答，明确说「这章没有直接讲」，不要补外部知识；
4. 中文，控制在 300 字内；用纯文本，不要 Markdown 粗体，不要 LaTeX，公式用 Unicode。`
  return runLlm(ctx, config, prompt, '你是严谨的 RL 学习助教，只基于给定课程原文回答。')
}

async function renderFormula(tex, display) {
  const markdown = display ? `$$${tex}$$` : `$${tex}$`
  const child = spawn('pandoc', ['-f', 'markdown', '-t', 'html5', '--mathml', '--wrap=none'], { stdio: ['pipe', 'pipe', 'pipe'] })
  let stdout = ''
  let stderr = ''
  child.stdout.on('data', (chunk) => { stdout += chunk })
  child.stderr.on('data', (chunk) => { stderr += chunk })
  child.stdin.end(markdown)
  const code = await new Promise((resolve) => child.on('close', resolve))
  if (code !== 0) throw httpError(502, `公式渲染失败：${stderr || `pandoc exit ${code}`}`)
  return stdout.trim()
}

function treeLlm(ctx, llmConfig) {
  return (prompt, system) => runLlm(ctx, llmConfig, prompt, system, {
    label: '整理知识树',
    maxTokens: 8000,
    temperature: 0.2,
  })
}

async function runLlm(ctx, config, prompt, system, options = {}) {

  const llm = ctx.llm
  if (!llm || typeof llm.stream !== 'function' || typeof llm.listProviders !== 'function') {
    const error = new Error('当前 Host 没有可用的 LLM 服务，AI 整理暂不可用')
    error.code = 'llm-unavailable'
    throw error
  }
  try {
    const providers = llm.listProviders()
    const provider = config.provider || providers.find((item) => item.id)?.id
    if (!provider) throw new Error('没有已注册的 LLM provider')
    const models = await llm.listModels(provider)
    const model = config.model || models.find((item) => item.id)?.id
    if (!model) throw new Error(`provider ${provider} 没有可用模型`)
    ctx.logger?.info?.(`[learning] ${options.label || 'AI 整理'} using ${provider}/${model}`)
    const controller = new AbortController()
    const timer = setTimeout(() => controller.abort(), 120_000)
    let text = ''
    let blockEndText = ''
    const types = new Set()
    try {
      for await (const chunk of llm.stream({
        provider,
        model,
        system,
        messages: [{ role: 'user', content: [{ type: 'text', text: prompt }] }],
        temperature: options.temperature ?? 0.2,
        maxTokens: options.maxTokens ?? 8000,
        signal: controller.signal,
      })) {
        types.add(chunk.type)
        if (chunk.type === 'text-delta') text += chunk.text
        if (chunk.type === 'block-end' && chunk.block && chunk.block.type === 'text') blockEndText += chunk.block.text || ''
      }
      ctx.logger?.info?.(`[learning] ${options.label || 'AI 整理'} chunks: ${[...types].join(',')} text=${text.length}`)
    } finally {
      clearTimeout(timer)
    }
    if (!text.trim()) text = blockEndText
    if (!text.trim()) throw new Error(`模型没有返回文本（chunks=${[...types].join(',') || 'none'}）`)
    return text
  } catch (error) {
    const failure = new Error(`${options.label || 'AI 整理'}失败：${error.message || String(error)}`)
    failure.code = 'llm-failed'
    throw failure
  }
}

function httpError(status, message) {
  const error = new Error(message)
  error.status = status
  return error
}

function expandRoot(value) {
  if (value === '~') return os.homedir()
  if (value.startsWith('~/')) return path.join(os.homedir(), value.slice(2))
  return path.resolve(value)
}
