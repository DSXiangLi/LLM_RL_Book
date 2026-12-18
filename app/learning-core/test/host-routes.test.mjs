import test from 'node:test'
import assert from 'node:assert/strict'
import { Readable } from 'node:stream'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { apply } from '../index.js'

async function boot() {
  const root = await mkdtemp(path.join(tmpdir(), 'host-'))
  let route
  const ctx = {
    logger: { info() {} },
    effect(fn) { return fn() },
    webServer: {
      register(next) { route = next; return () => {} },
    },
  }
  const dispose = await apply(ctx, { root, topic: 'LLM RL' })
  return { root, route, dispose }
}

function request(method, url, body) {
  const req = Readable.from(body === undefined ? [] : [Buffer.from(JSON.stringify(body))])
  req.method = method
  req.url = url
  return req
}

function response() {
  return {
    status: 0,
    body: '',
    headers: {},
    writeHead(status, headers = {}) { this.status = status; this.headers = headers },
    end(body) { this.body = body || '' },
    json() { return JSON.parse(this.body) },
  }
}

async function call(route, method, url, body) {
  const res = response()
  await route.handler(request(method, url, body), res)
  return res
}

test('host routes: status, write, read, lint', async () => {
  const { root, route, dispose } = await boot()
  try {
    let res = await call(route, 'GET', '/learning/api/status')
    assert.equal(res.status, 200)
    assert.equal(res.json().pages, 0)

    const page = `# 策略梯度\n\n> 一句话。\n\n## 我的理解\n\n想法。\n\n## 来源\n\n- ch04.4.2.p1\n`
    res = await call(route, 'POST', '/learning/api/wiki/page', {
      slug: 'policy-gradient', content: page, reason: 'test', allowHumanEdit: true,
    })
    assert.equal(res.status, 200)
    assert.equal(res.json().page.title, '策略梯度')

    res = await call(route, 'GET', '/learning/api/wiki/page?slug=policy-gradient')
    assert.equal(res.status, 200)
    assert.match(res.json().page.content, /策略梯度/)

    res = await call(route, 'POST', '/learning/api/wiki/lint', {})
    assert.equal(res.status, 200)
    assert.equal(Array.isArray(res.json().issues), true)
  } finally {
    dispose()
    await rm(root, { recursive: true, force: true })
  }
})

test('host routes: local paper viewer shell and pdf.js assets are served', async () => {
  const { root, route, dispose } = await boot()
  try {
    let res = await call(route, 'GET', '/learning/api/paper/view?id=2305.11206&page=2&hl=abc')
    assert.equal(res.status, 200)
    assert.match(res.headers['content-type'], /text\/html/)
    assert.match(String(res.body), /paper\/viewer\.js/)

    res = await call(route, 'GET', '/learning/api/paper/viewer.js')
    assert.equal(res.status, 200)
    assert.match(res.headers['content-type'], /javascript/)
    assert.match(String(res.body), /highlightTextLayer/)

    res = await call(route, 'GET', '/learning/api/paper/viewer.css')
    assert.equal(res.status, 200)
    assert.match(res.headers['content-type'], /text\/css/)

    res = await call(route, 'GET', '/learning/api/paper/pdfjs/pdf.min.mjs')
    assert.equal(res.status, 200)
    assert.match(res.headers['content-type'], /javascript/)
    assert.ok(res.body.length > 100000, 'pdf.js bundle should be served in full')

    res = await call(route, 'GET', '/learning/api/paper/nope.js')
    assert.equal(res.status, 404)
  } finally {
    dispose()
    await rm(root, { recursive: true, force: true })
  }
})

test('host routes: review add, due and grade', async () => {
  const { root, route, dispose } = await boot()
  try {
    let res = await call(route, 'POST', '/learning/api/review/add', {
      items: [{
        pageSlug: 'policy-gradient',
        question: '为什么？',
        expectedPoints: ['a', 'b'],
        sourceBlockIds: ['ch04.4.2.p1'],
      }],
    })
    assert.equal(res.status, 200)
    const id = res.json().ids[0]

    res = await call(route, 'POST', '/learning/api/review/grade', { itemId: id, grade: 5, answer: '说清了' })
    assert.equal(res.status, 200)
    assert.equal(res.json().item.intervalDays, 1)

    res = await call(route, 'GET', '/learning/api/review/due?limit=3')
    assert.equal(res.status, 200)
    assert.equal(res.json().items.length, 0)
  } finally {
    dispose()
    await rm(root, { recursive: true, force: true })
  }
})

test('host routes: bad body and not found', async () => {
  const { root, route, dispose } = await boot()
  try {
    let res = await call(route, 'POST', '/learning/api/wiki/page', { slug: 'Bad Slug', content: 'x' })
    assert.equal(res.status, 400)
    assert.equal(res.json().ok, false)

    res = await call(route, 'GET', '/learning/api/wiki/page?slug=missing')
    assert.equal(res.status, 404)
  } finally {
    dispose()
    await rm(root, { recursive: true, force: true })
  }
})

test('host routes: opening a chapter does not mark it read; explicit completion does', async () => {
  const { root, route, dispose } = await boot()
  try {
    let res = await call(route, 'GET', '/learning/api/chapters')
    assert.equal(res.status, 200)
    assert.equal(res.json().chapters.find((item) => item.id === 'ch01').read, false)

    res = await call(route, 'GET', '/learning/api/chapter?id=ch01')
    assert.equal(res.status, 200)
    res = await call(route, 'GET', '/learning/api/chapters')
    assert.equal(res.json().chapters.find((item) => item.id === 'ch01').read, false)

    res = await call(route, 'POST', '/learning/api/chapter/read', { chapterId: 'ch01' })
    assert.equal(res.status, 200)
    assert.equal(res.json().read, true)
    res = await call(route, 'GET', '/learning/api/chapters')
    assert.equal(res.json().chapters.find((item) => item.id === 'ch01').read, true)

    res = await call(route, 'POST', '/learning/api/chapter/read', { chapterId: 'missing' })
    assert.equal(res.status, 404)
  } finally {
    dispose()
    await rm(root, { recursive: true, force: true })
  }
})
