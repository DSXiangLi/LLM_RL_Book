import { getDocument, GlobalWorkerOptions, TextLayer } from '/learning/api/paper/pdfjs/pdf.min.mjs'

GlobalWorkerOptions.workerSrc = '/learning/api/paper/pdfjs/pdf.worker.min.mjs'

const params = new URLSearchParams(window.location.search)
const materialId = params.get('id') || ''
const highlightQuery = (params.get('hl') || '').trim()
const initialPage = Math.max(1, Number.parseInt(params.get('page') || '1', 10) || 1)
const title = (params.get('title') || '').trim()

const scroller = document.getElementById('scroller')
const pageEl = document.getElementById('page')
const canvas = document.getElementById('canvas')
const textLayerEl = document.getElementById('textLayer')
const pageInput = document.getElementById('pageInput')
const pageCountEl = document.getElementById('pageCount')
const prevButton = document.getElementById('prev')
const nextButton = document.getElementById('next')
const statusEl = document.getElementById('status')
const emptyEl = document.getElementById('empty')

if (title) document.title = `${title} · 原文`

let pdf = null
let pageCount = 0
let currentPage = 0
let highlightPage = 0
let renderToken = 0
let currentRenderTask = null
let resizeTimer = null

function setStatus(message) {
  statusEl.textContent = message
}

function showEmpty(message) {
  pageEl.hidden = true
  emptyEl.hidden = false
  emptyEl.textContent = message
  setStatus('')
}

function showPage() {
  pageEl.hidden = false
  emptyEl.hidden = true
}

function updateToolbar() {
  pageCountEl.textContent = String(pageCount || '…')
  pageInput.value = String(currentPage || 1)
  pageInput.max = String(pageCount || 1)
  pageInput.disabled = !pageCount
  prevButton.disabled = !pageCount || currentPage <= 1
  nextButton.disabled = !pageCount || currentPage >= pageCount
}

/** 把一个字符归一化成「只用于搜索」的形式；保留字母和数字，丢掉空白与标点。 */
function normalizeChar(ch) {
  const lowered = ch.normalize('NFKD').toLowerCase().replace(/\p{M}/gu, '')
  const ligatures = { 'ﬁ': 'fi', 'ﬂ': 'fl', 'ﬀ': 'ff', 'ﬃ': 'ffi', 'ﬄ': 'ffl', 'ﬅ': 'st', 'ﬆ': 'st' }
  const expanded = ligatures[lowered] || lowered
  let out = ''
  for (const part of expanded) {
    if (/[\p{L}\p{N}]/u.test(part)) out += part
  }
  return out
}

function normalizeQuery(value) {
  let out = ''
  for (const ch of String(value || '')) out += normalizeChar(ch)
  return out
}

/**
 * 在 PDF.js 的文本层里给 query 加高亮。
 * 搜索时忽略大小写、空白、标点和连字符（"fine-tuning" 与换行断开的 "fine- tuning" 等价），
 * 因此可以在跨 span / 跨行的地方命中；命中的原始字符被包进 <mark>。
 */
function highlightTextLayer(container, query) {
  const needle = normalizeQuery(query)
  if (!needle) return 0

  const walker = document.createTreeWalker(container, NodeFilter.SHOW_TEXT)
  const chars = []
  let haystack = ''
  let node
  while ((node = walker.nextNode()) !== null) {
    const text = node.nodeValue || ''
    let offset = 0
    for (const ch of text) {
      const normalized = normalizeChar(ch)
      for (const part of normalized) {
        haystack += part
        chars.push({ node, start: offset, end: offset + ch.length })
      }
      offset += ch.length
    }
  }
  if (!haystack) return 0

  const rangesByNode = new Map()
  let from = 0
  let matchCount = 0
  while (from <= haystack.length - needle.length) {
    const index = haystack.indexOf(needle, from)
    if (index < 0) break
    matchCount += 1
    for (let i = index; i < index + needle.length; i += 1) {
      const part = chars[i]
      let ranges = rangesByNode.get(part.node)
      if (!ranges) {
        ranges = []
        rangesByNode.set(part.node, ranges)
      }
      const last = ranges[ranges.length - 1]
      if (last && part.start <= last.end) last.end = Math.max(last.end, part.end)
      else ranges.push({ start: part.start, end: part.end })
    }
    from = index + needle.length
  }

  for (const [textNode, ranges] of rangesByNode) {
    const parent = textNode.parentNode
    const text = textNode.nodeValue || ''
    if (!parent) continue
    const merged = []
    for (const range of ranges) {
      const last = merged[merged.length - 1]
      if (last && range.start <= last.end) last.end = Math.max(last.end, range.end)
      else merged.push({ ...range })
    }
    const fragment = document.createDocumentFragment()
    let cursor = 0
    for (const range of merged) {
      if (range.start > cursor) fragment.appendChild(document.createTextNode(text.slice(cursor, range.start)))
      const mark = document.createElement('mark')
      mark.className = 'pv-hit'
      mark.textContent = text.slice(range.start, range.end)
      fragment.appendChild(mark)
      cursor = Math.max(cursor, range.end)
    }
    if (cursor < text.length) fragment.appendChild(document.createTextNode(text.slice(cursor)))
    parent.replaceChild(fragment, textNode)
  }
  return matchCount
}

function scrollToFirstHit() {
  const hit = textLayerEl.querySelector('mark.pv-hit')
  if (!hit) return
  const hitRect = hit.getBoundingClientRect()
  const scrollerRect = scroller.getBoundingClientRect()
  const target = scroller.scrollTop + (hitRect.top - scrollerRect.top) - Math.min(140, scrollerRect.height * 0.28)
  scroller.scrollTo({ top: Math.max(0, target), behavior: 'auto' })
}

async function renderPage(pageNumber) {
  if (!pdf) return
  const wanted = Math.min(Math.max(1, pageNumber), pageCount)
  const token = ++renderToken
  currentPage = wanted
  updateToolbar()
  setStatus('正在加载这一页…')

  if (currentRenderTask) {
    try { currentRenderTask.cancel() } catch { /* 已结束 */ }
    currentRenderTask = null
  }
  textLayerEl.replaceChildren()
  showPage()

  try {
    const page = await pdf.getPage(wanted)
    if (token !== renderToken) return
    const unscaled = page.getViewport({ scale: 1 })
    const availableWidth = Math.max(280, scroller.clientWidth - 28)
    const scale = Math.min(2.4, Math.max(0.35, availableWidth / unscaled.width))
    const viewport = page.getViewport({ scale })
    const ratio = Math.min(window.devicePixelRatio || 1, 2)
    const cssWidth = Math.max(1, Math.floor(viewport.width))
    const cssHeight = Math.max(1, Math.floor(viewport.height))

    canvas.width = Math.max(1, Math.floor(viewport.width * ratio))
    canvas.height = Math.max(1, Math.floor(viewport.height * ratio))
    canvas.style.width = `${cssWidth}px`
    canvas.style.height = `${cssHeight}px`
    pageEl.style.width = `${cssWidth}px`
    pageEl.style.height = `${cssHeight}px`
    pageEl.style.setProperty('--total-scale-factor', String(scale))
    pageEl.style.setProperty('--scale-factor', String(scale))
    pageEl.style.setProperty('--scale-round-x', '1px')
    pageEl.style.setProperty('--scale-round-y', '1px')

    const context = canvas.getContext('2d', { alpha: false })
    const renderTask = page.render({
      canvasContext: context,
      viewport,
      transform: ratio === 1 ? null : [ratio, 0, 0, ratio, 0, 0],
    })
    currentRenderTask = renderTask
    await renderTask.promise
    if (token !== renderToken) return
    currentRenderTask = null

    const textLayer = new TextLayer({
      textContentSource: page.streamTextContent({ includeMarkedContent: true }),
      container: textLayerEl,
      viewport,
    })
    await textLayer.render()
    if (token !== renderToken) return

    if (highlightQuery && wanted === highlightPage) {
      const hits = highlightTextLayer(textLayerEl, highlightQuery)
      if (hits > 0) {
        setStatus(`第 ${wanted} / ${pageCount} 页 · 已高亮原文 ${hits} 处`)
        scrollToFirstHit()
      } else {
        setStatus(`第 ${wanted} / ${pageCount} 页 · 本页没有搜到这句原文`)
      }
    } else {
      setStatus(`第 ${wanted} / ${pageCount} 页`)
    }
  } catch (error) {
    if (token !== renderToken) return
    if (error?.name === 'RenderingCancelledException') return
    setStatus('这一页打不开')
    showEmpty(`这一页暂时打不开：${error?.message || error}`)
  }
}

function goToPage(pageNumber) {
  const wanted = Math.min(Math.max(1, Number(pageNumber) || 1), pageCount)
  if (wanted !== currentPage) renderPage(wanted)
}

function bindControls() {
  prevButton.addEventListener('click', () => goToPage(currentPage - 1))
  nextButton.addEventListener('click', () => goToPage(currentPage + 1))
  pageInput.addEventListener('change', () => goToPage(pageInput.value))
  pageInput.addEventListener('keydown', (event) => {
    if (event.key === 'Enter') {
      event.preventDefault()
      goToPage(pageInput.value)
      pageInput.blur()
    }
  })
  document.addEventListener('keydown', (event) => {
    if (event.target instanceof HTMLInputElement) return
    if (event.key === 'ArrowLeft') goToPage(currentPage - 1)
    if (event.key === 'ArrowRight') goToPage(currentPage + 1)
    if (event.key === 'Escape') window.parent.postMessage({ type: 'rlw-paper-close' }, window.location.origin)
  })
  window.addEventListener('resize', () => {
    window.clearTimeout(resizeTimer)
    resizeTimer = window.setTimeout(() => {
      if (pdf && currentPage) renderPage(currentPage)
    }, 160)
  })
}

async function start() {
  bindControls()
  updateToolbar()
  if (!materialId) {
    showEmpty('没有指定要打开的论文。')
    return
  }
  setStatus('正在打开本地 PDF…')
  try {
    const loadingTask = getDocument({
      url: `/learning/api/material/file?id=${encodeURIComponent(materialId)}`,
      withCredentials: true,
    })
    pdf = await loadingTask.promise
    pageCount = pdf.numPages
    currentPage = Math.min(initialPage, pageCount)
    highlightPage = currentPage
    updateToolbar()
    await renderPage(currentPage)
  } catch (error) {
    setStatus('论文打不开')
    showEmpty(`本地 PDF 载入失败：${error?.message || error}`)
  }
}

start()
