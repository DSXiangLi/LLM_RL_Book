import test from 'node:test'
import assert from 'node:assert/strict'
import { Readable } from 'node:stream'
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { LearningService } from '../src/learning-service.mjs'
import { apply } from '../index.js'

async function makeService(options = {}) {
  const root = await mkdtemp(path.join(tmpdir(), 'pet-'))
  const service = new LearningService({ root, topic: 'LLM RL', ...options })
  await service.init()
  return { root, service }
}

test('pet context file is created once and can be edited', async () => {
  const { root, service } = await makeService()
  try {
    const initial = await readFile(service.petContextPath, 'utf8')
    assert.match(initial, /小梯/)
    assert.match(initial, /已读上文/)

    await writeFile(service.petContextPath, '我自己的小梯上下文', 'utf8')
    assert.equal(await service.petContext(), '我自己的小梯上下文')
    assert.deepEqual((await service.status()).pet.everyPercent, 10)
  } finally {
    service.close()
    await rm(root, { recursive: true, force: true })
  }
})

test('pet question uses the editable context and the already-read text', async () => {
  const { root, service } = await makeService({ petEveryPercent: 25 })
  try {
    await writeFile(service.petContextPath, '只问一个关于已读内容的问题。', 'utf8')
    let seen = null
    const fake = async (prompt, system) => {
      seen = { prompt, system }
      return '**小梯**：问题：为什么说“好”是一个面？'
    }
    const result = await service.petQuestion({
      chapterId: 'ch01',
      percent: 30,
      readText: '合格回答构成一个面，SFT 只学到数据里的几个点。',
    }, fake)

    assert.equal(seen.system, '只问一个关于已读内容的问题。')
    assert.match(seen.prompt, /阅读进度：30%/)
    assert.match(seen.prompt, /SFT 只学到数据里的几个点/)
    assert.match(seen.prompt, /第 1 章/)
    assert.equal(result.question, '为什么说“好”是一个面？')
    assert.equal(result.progress, 30)
    assert.equal(result.chapterId, 'ch01')
    assert.equal((await service.status()).pet.everyPercent, 25)
  } finally {
    service.close()
    await rm(root, { recursive: true, force: true })
  }
})

test('pet question rejects missing already-read text', async () => {
  const { root, service } = await makeService()
  try {
    await assert.rejects(
      () => service.petQuestion({ chapterId: 'ch01', percent: 10, readText: '' }, async () => '问题'),
      /已读上文/,
    )
  } finally {
    service.close()
    await rm(root, { recursive: true, force: true })
  }
})

async function bootRoute() {
  const root = await mkdtemp(path.join(tmpdir(), 'pet-route-'))
  let route
  const seen = []
  const ctx = {
    logger: { info() {} },
    effect(fn) { return fn() },
    webServer: { register(next) { route = next; return () => {} } },
    llm: {
      listProviders: () => [{ id: 'fake' }],
      listModels: async () => [{ id: 'fake-model' }],
      async *stream(options) {
        seen.push(options)
        yield { type: 'text-delta', text: '读到这儿，你会怎样向同学复述合格区域？' }
      },
    },
  }
  const dispose = await apply(ctx, { root, topic: 'LLM RL', pet: { everyPercent: 25 } })
  return { root, route, seen, dispose }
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
    writeHead(status) { this.status = status },
    end(body) { this.body = body || '' },
    json() { return JSON.parse(this.body) },
  }
}

test('host route: pet question uses configured step and LLM', async () => {
  const { root, route, seen, dispose } = await bootRoute()
  try {
    let res = response()
    await route.handler(request('GET', '/learning/api/status'), res)
    assert.equal(res.status, 200)
    assert.equal(res.json().pet.everyPercent, 25)
    assert.match(res.json().pet.contextPath, /pet-context\.md$/)

    res = response()
    await route.handler(request('POST', '/learning/api/pet/question', {
      chapterId: 'ch01',
      percent: 30,
      readText: '合格回答很多，SFT 只采到少量点。',
    }), res)
    assert.equal(res.status, 200)
    assert.match(res.json().question, /合格区域/)
    assert.equal(res.json().progress, 30)
    assert.equal(seen.length, 1)
    assert.equal(seen[0].maxTokens, 220)
    assert.match(seen[0].system, /小梯/)
  } finally {
    dispose()
    await rm(root, { recursive: true, force: true })
  }
})
