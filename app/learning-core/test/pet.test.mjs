import test from 'node:test'
import assert from 'node:assert/strict'
import { Readable } from 'node:stream'
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { LearningService } from '../src/learning-service.mjs'
import { apply } from '../index.js'

const LEGACY_CONTEXT = `你是「小梯」，陪用户学 LLM 强化学习的一只橘色小动物。你的任务只有一个：根据用户刚刚读完的上文，提一个短小、具体、能让他停一下想一想的问题。

规则：
- 只使用「已读上文」里的内容，不提前问后文，不引入外部知识。
- 优先问「为什么」「两者差别」「如果……会怎样」，或者让用户用自己的话复述；不出选择题，不出能用「是/否」回答的问题。
- 问题要在一两句话内能回答，不要考细枝末节的数字或页码。
- 用中文，只输出问题本身，不超过 45 个字，不要加「问题：」前缀，不要解释。
- 如果上文没有足够信息，问：「到这儿为止，你觉得最反直觉的一点是什么？」
`

const SINGLE_QUIZ = JSON.stringify({
  type: 'single',
  question: '为什么 SFT 学不到合格回答的整个区域？',
  options: ['因为数据只覆盖了少量点', '因为模型容量太小', '因为奖励函数不可微', '因为采样温度太高'],
  answer: 'A',
  explanation: 'SFT 只在数据集里的少数回答上做极大似然，覆盖不了整个合格区域。',
})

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
    assert.match(initial, /单选题/)

    await writeFile(service.petContextPath, '我自己的小梯上下文', 'utf8')
    assert.equal(await service.petContext(), '我自己的小梯上下文')
    assert.deepEqual((await service.status()).pet.everyPercent, 10)
  } finally {
    service.close()
    await rm(root, { recursive: true, force: true })
  }
})

test('untouched v1 pet context is upgraded to the quiz-oriented default', async () => {
  const { root, service } = await makeService()
  try {
    await writeFile(service.petContextPath, LEGACY_CONTEXT, 'utf8')
    const upgraded = new LearningService({ root, topic: 'LLM RL' })
    await upgraded.init()
    try {
      assert.match(await readFile(upgraded.petContextPath, 'utf8'), /单选题/)
    } finally {
      upgraded.close()
    }
  } finally {
    service.close()
    await rm(root, { recursive: true, force: true })
  }
})

test('petQuiz uses editable context and read text, then hides answer until judged', async () => {
  const { root, service } = await makeService({ petEveryPercent: 25 })
  try {
    await writeFile(service.petContextPath, '只根据已读内容出一道原理题。', 'utf8')
    let seen = null
    const fake = async (prompt, system) => {
      seen = { prompt, system }
      return `\`\`\`json\n${SINGLE_QUIZ}\n\`\`\``
    }
    const result = await service.petQuiz({
      chapterId: 'ch01',
      percent: 30,
      readText: '合格回答构成一个面，SFT 只学到数据里的几个点。',
    }, fake)

    assert.equal(seen.system, '只根据已读内容出一道原理题。')
    assert.match(seen.prompt, /阅读进度：30%/)
    assert.match(seen.prompt, /SFT 只学到数据里的几个点/)
    assert.match(seen.prompt, /第 1 章/)
    assert.equal(result.quiz.type, 'single')
    assert.equal(result.quiz.question, '为什么 SFT 学不到合格回答的整个区域？')
    assert.deepEqual(result.quiz.options.map((item) => item.key), ['A', 'B', 'C', 'D'])
    assert.equal(result.quiz.answer, undefined)
    assert.equal(result.quiz.explanation, undefined)
    assert.equal(result.progress, 30)
    assert.equal(result.chapterId, 'ch01')
    assert.equal((await service.status()).pet.everyPercent, 25)

    const right = await service.petJudge({ quizId: result.quiz.id, answer: 'A' })
    assert.equal(right.correct, true)
    assert.equal(right.verdict, '对了。')
    assert.equal(right.explanation, undefined)

    const wrong = await service.petJudge({ quizId: result.quiz.id, answer: 'C' })
    assert.equal(wrong.correct, false)
    assert.equal(wrong.verdict, '还差一点。')
    assert.equal(wrong.answer, 'A')
    assert.equal(wrong.answerLabel, 'A. 因为数据只覆盖了少量点')
    assert.match(wrong.explanation, /合格区域/)
  } finally {
    service.close()
    await rm(root, { recursive: true, force: true })
  }
})

test('petQuiz supports true/false and retries malformed model output once', async () => {
  const { root, service } = await makeService()
  try {
    const valid = JSON.stringify({
      type: 'truefalse',
      question: 'SFT 能覆盖合格回答的整个区域。',
      answer: '错',
      explanation: 'SFT 只在数据里的少数回答上学，覆盖不了整个区域。',
    })
    let calls = 0
    const fake = async () => {
      calls += 1
      return calls === 1 ? '这不是 JSON' : valid
    }
    const result = await service.petQuiz({ chapterId: 'ch01', percent: 20, readText: 'SFT 只学到点。' }, fake)
    assert.equal(calls, 2)
    assert.equal(result.quiz.type, 'tf')
    assert.deepEqual(result.quiz.options.map((item) => item.text), ['对', '错'])

    const wrong = await service.petJudge({ quizId: result.quiz.id, answer: '对' })
    assert.equal(wrong.correct, false)
    assert.equal(wrong.answerLabel, '错')

    const right = await service.petJudge({ quizId: result.quiz.id, answer: '错' })
    assert.equal(right.correct, true)
  } finally {
    service.close()
    await rm(root, { recursive: true, force: true })
  }
})

test('petQuiz falls back to chapter text when readText is empty', async () => {
  const { root, service } = await makeService()
  try {
    const chapter = await service.readChapter('ch01')
    const snippet = String(chapter.markdown || '').trim().slice(0, 24)
    let seen = ''
    const fake = async (prompt) => {
      seen = prompt
      return SINGLE_QUIZ
    }
    await service.petQuiz({ chapterId: 'ch01', percent: 0, readText: '' }, fake)
    assert.match(seen, new RegExp(snippet.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')))
  } finally {
    service.close()
    await rm(root, { recursive: true, force: true })
  }
})

test('petJudge rejects expired quizzes and empty picks', async () => {
  const { root, service } = await makeService()
  try {
    await assert.rejects(
      () => service.petJudge({ quizId: 'missing', answer: 'A' }),
      /过期/,
    )
    const result = await service.petQuiz(
      { chapterId: 'ch01', percent: 10, readText: 'SFT 只学到数据里的几个点。' },
      async () => SINGLE_QUIZ,
    )
    await assert.rejects(
      () => service.petJudge({ quizId: result.quiz.id, answer: '' }),
      /选择一个选项/,
    )
  } finally {
    service.close()
    await rm(root, { recursive: true, force: true })
  }
})

test('petAsk answers from the read text and prior conversation', async () => {
  const { root, service } = await makeService()
  try {
    let seen = null
    const fake = async (prompt, system) => {
      seen = { prompt, system }
      return '小梯：因为 SFT 只在已有回答上做极大似然，所以学不到整个合格区域。'
    }
    const result = await service.petAsk({
      chapterId: 'ch01',
      percent: 30,
      readText: 'SFT 只学到数据里的几个点；合格回答其实构成一个面。',
      question: '那为什么不能多采一点数据？',
      history: [
        { role: 'user', text: '上一问是什么？' },
        { role: 'pet', text: 'SFT 只覆盖点。' },
      ],
    }, fake)

    assert.match(result.answer, /SFT 只在已有回答/)
    assert.equal(result.chapterId, 'ch01')
    assert.match(seen.system, /小梯/)
    assert.match(seen.prompt, /那为什么不能多采一点数据？/)
    assert.match(seen.prompt, /SFT 只覆盖点/)
    assert.match(seen.prompt, /阅读进度：30%/)

    await assert.rejects(
      () => service.petAsk({ chapterId: 'ch01', readText: 'x', question: '' }, fake),
      /想问什么/,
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
        const text = options.messages?.[0]?.content?.[0]?.text || ''
        yield {
          type: 'text-delta',
          text: /只输出一个 JSON 对象/.test(text)
            ? SINGLE_QUIZ
            : '先直接回答：因为数据只覆盖了少量点，模型学不到整个合格区域。',
        }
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

test('host routes: pet quiz, judge, ask, and legacy question', async () => {
  const { root, route, seen, dispose } = await bootRoute()
  try {
    let res = response()
    await route.handler(request('GET', '/learning/api/status'), res)
    assert.equal(res.status, 200)
    assert.equal(res.json().pet.everyPercent, 25)
    assert.match(res.json().pet.contextPath, /pet-context\.md$/)

    res = response()
    await route.handler(request('POST', '/learning/api/pet/quiz', {
      chapterId: 'ch01',
      percent: 30,
      readText: '合格回答很多，SFT 只采到少量点。',
    }), res)
    assert.equal(res.status, 200)
    const quiz = res.json().quiz
    assert.match(quiz.question, /SFT/)
    assert.equal(quiz.answer, undefined)
    assert.equal(seen.length, 1)
    assert.equal(seen[0].maxTokens, 900)
    assert.match(seen[0].system, /小梯/)

    res = response()
    await route.handler(request('POST', '/learning/api/pet/judge', {
      quizId: quiz.id,
      answer: 'A',
    }), res)
    assert.equal(res.status, 200)
    assert.equal(res.json().correct, true)

    res = response()
    await route.handler(request('POST', '/learning/api/pet/ask', {
      chapterId: 'ch01',
      percent: 30,
      readText: '合格回答很多，SFT 只采到少量点。',
      question: '为什么？',
      history: [],
    }), res)
    assert.equal(res.status, 200)
    assert.match(res.json().answer, /合格区域/)
    assert.equal(seen.length, 2)
    assert.equal(seen[1].maxTokens, 1400)

    res = response()
    await route.handler(request('POST', '/learning/api/pet/question', {
      chapterId: 'ch01',
      percent: 30,
      readText: '合格回答很多，SFT 只采到少量点。',
    }), res)
    assert.equal(res.status, 200)
    assert.match(res.json().question, /SFT/)
    assert.ok(res.json().quiz.id)
  } finally {
    dispose()
    await rm(root, { recursive: true, force: true })
  }
})
