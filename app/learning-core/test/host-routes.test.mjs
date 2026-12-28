import test from 'node:test'
import assert from 'node:assert/strict'
import { Readable } from 'node:stream'
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { apply } from '../index.js'

async function boot(overrides = {}) {
  const root = await mkdtemp(path.join(tmpdir(), 'host-'))
  let route
  const ctx = {
    logger: { info() {} },
    effect(fn) { return fn() },
    webServer: {
      register(next) { route = next; return () => {} },
    },
  }
  const dispose = await apply(ctx, { root, topic: 'LLM RL', ...overrides })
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

test('host routes: T1 lab auto-start reports a missing lab directory', async () => {
  const missingLab = path.join(tmpdir(), `missing-t1-lab-${Date.now()}`)
  const { root, route, dispose } = await boot({ labDir: missingLab })
  try {
    const res = await call(route, 'POST', '/learning/api/lab/t1/start')
    assert.equal(res.status, 500)
    assert.match(res.json().message, /找不到 T1 控制台/)
  } finally {
    dispose()
    await rm(root, { recursive: true, force: true })
  }
})

test('host routes: status, tree state and no Wiki routes', async () => {
  const { root, route, dispose } = await boot()
  try {
    let res = await call(route, 'GET', '/learning/api/status')
    assert.equal(res.status, 200)
    const status = res.json()
    assert.equal(status.concepts, 0)
    assert.equal(status.pages, undefined)

    res = await call(route, 'GET', '/learning/api/tree')
    assert.equal(res.status, 200)
    assert.deepEqual(res.json().tree.nodes, [])
    assert.equal(res.json().chapters.some((item) => item.id === 'ch01' && item.hasBlocks), true)

    res = await call(route, 'GET', '/learning/api/tree/state')
    assert.equal(res.status, 200)
    assert.equal(res.json().stats.concepts, 0)

    res = await call(route, 'GET', '/learning/api/wiki/pages')
    assert.equal(res.status, 404)
    res = await call(route, 'POST', '/learning/api/wiki/page', { slug: 'x', content: 'x' })
    assert.equal(res.status, 404)
    res = await call(route, 'POST', '/learning/api/ingest', { chapterId: 'ch01' })
    assert.equal(res.status, 404)
  } finally {
    dispose()
    await rm(root, { recursive: true, force: true })
  }
})

test('host routes: chapter card figures are served from content/figures', async () => {
  const { root, route, dispose } = await boot()
  try {
    let res = await call(route, 'GET', '/learning/api/figure?name=ch02-xiong2025-p8-claim.png')
    assert.equal(res.status, 200)
    assert.equal(res.headers['content-type'], 'image/png')
    assert.ok(Buffer.isBuffer(res.body) && res.body.length > 1000)

    res = await call(route, 'GET', '/learning/api/figure?name=../package.json')
    assert.equal(res.status, 400)
    res = await call(route, 'GET', '/learning/api/figure?name=missing.png')
    assert.equal(res.status, 404)
  } finally {
    dispose()
    await rm(root, { recursive: true, force: true })
  }
})

test('host routes: confirm, reject and definition edits on the tree', async () => {
  const { root, route, dispose } = await boot()
  try {
    const treeFile = path.join(root, 'tree', 'tree.json')
    const tree = JSON.parse(await readFile(treeFile, 'utf8'))
    tree.nodes.push({
      id: 'concept:sft',
      type: 'concept',
      title: 'SFT',
      aliases: [],
      definition: '在示范数据上做最大似然训练。',
      definitionOrigin: 'ai',
      status: 'proposed',
      batchId: 'ex_ch01_01',
      createdAt: '2026-12-21T07:00:00.000Z',
      updatedAt: '2026-12-21T07:00:00.000Z',
      sources: [{ chapterId: 'ch01', sectionId: 'ch01.b002', blockId: 'ch01.b003', role: 'definition', quote: 'SFT', blockHash: 'x' }],
    })
    await writeFile(treeFile, JSON.stringify(tree, null, 2), 'utf8')

    let res = await call(route, 'POST', '/learning/api/tree/definition', { id: 'concept:sft', definition: '我的定义。' })
    assert.equal(res.status, 200)
    assert.equal(res.json().definition, '我的定义。')

    res = await call(route, 'POST', '/learning/api/tree/confirm', { kind: 'concept', id: 'concept:sft' })
    assert.equal(res.status, 200)
    assert.deepEqual(res.json().confirmedNodes, ['concept:sft'])

    res = await call(route, 'POST', '/learning/api/tree/confirm', { kind: 'concept', id: 'concept:missing' })
    assert.equal(res.status, 404)
    res = await call(route, 'POST', '/learning/api/tree/reject', { kind: 'concept', id: 'concept:missing' })
    assert.equal(res.status, 404)

    res = await call(route, 'POST', '/learning/api/tree/reject', { kind: 'concept', id: 'concept:sft' })
    assert.equal(res.status, 200)
    res = await call(route, 'GET', '/learning/api/tree')
    assert.equal(res.json().tree.nodes.find((node) => node.id === 'concept:sft').status, 'archived')

    res = await call(route, 'POST', '/learning/api/tree/merge', { fromId: 'concept:sft' })
    assert.equal(res.status, 400)
    res = await call(route, 'POST', '/learning/api/tree/ingest', {})
    assert.equal(res.status, 400)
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
    let res = await call(route, 'POST', '/learning/api/tree/confirm', { kind: 'nope', id: 'x' })
    assert.equal(res.status, 400)
    assert.equal(res.json().ok, false)

    res = await call(route, 'GET', '/learning/api/tree/confirm')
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
