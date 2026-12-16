/* DSH Client half: main panel + sidebar entry for the RL learning workbench. */
window.__ModuleLoader__.load({
  id: '@local/rl-learning-workbench',
  factory(require) {
    const React = require('react')
    const h = React.createElement
    const PANEL_ID = 'rl-learning-workbench'
    const PET_NAME = '小梯'
    const PET_ACTIONS = [
      { id: 'jump', label: '蹦了一下' },
      { id: 'spin', label: '转了个圈' },
      { id: 'wiggle', label: '晃了晃脑袋' },
      { id: 'flip', label: '翻了个跟头' },
      { id: 'pop', label: '鼓成了小气球' },
      { id: 'love', label: '冒出了爱心' },
    ]

    const LAST_CHAPTER_KEY = 'rlw:last-chapter'
    const READ_POS_PREFIX = 'rlw:read-pos:'

    function readStored(key) {
      try { return window.localStorage.getItem(key) } catch { return null }
    }

    function writeStored(key, value) {
      try { window.localStorage.setItem(key, value) } catch { /* localStorage 不可用时静默退回 */ }
    }

    function getLastChapterId() {
      return readStored(LAST_CHAPTER_KEY) || ''
    }

    function rememberChapter(chapterId) {
      if (chapterId) writeStored(LAST_CHAPTER_KEY, chapterId)
    }

    function readSavedPosition(chapterId) {
      if (!chapterId) return null
      try {
        const raw = readStored(`${READ_POS_PREFIX}${chapterId}`)
        if (!raw) return null
        const parsed = JSON.parse(raw)
        const top = Number(parsed?.top)
        const percent = Number(parsed?.percent)
        if (!Number.isFinite(top) || !Number.isFinite(percent)) return null
        return { top: Math.max(0, top), percent: Math.max(0, Math.min(100, percent)) }
      } catch { return null }
    }

    function savePosition(chapterId, top, percent) {
      if (!chapterId) return
      writeStored(`${READ_POS_PREFIX}${chapterId}`, JSON.stringify({
        top: Math.max(0, Number(top) || 0),
        percent: Math.max(0, Math.min(100, Number(percent) || 0)),
        at: Date.now(),
      }))
    }

    const ICON_SHAPES = {
      book: [
        ['path', { d: 'M5 4h9l4 4v12H5z', strokeLinejoin: 'round' }],
        ['path', { d: 'M14 4v4h4M8 12h7M8 16h5', strokeLinecap: 'round' }],
      ],
      home: [
        ['path', { d: 'M4 11.2 12 4l8 7.2', strokeLinejoin: 'round', strokeLinecap: 'round' }],
        ['path', { d: 'M6.5 9.5V20h11V9.5M10 20v-5.5h4V20', strokeLinejoin: 'round' }],
      ],
      reader: [
        ['path', { d: 'M12 6c-2-1.5-4.5-2-7-1.7v13c2.5-.3 5 .2 7 1.7 2-1.5 4.5-2 7-1.7v-13c-2.5-.3-5 .2-7 1.7z', strokeLinejoin: 'round' }],
        ['path', { d: 'M12 6v13', strokeLinecap: 'round' }],
      ],
      tree: [
        ['circle', { cx: 12, cy: 4.5, r: 2.2 }],
        ['circle', { cx: 6, cy: 19.5, r: 2.2 }],
        ['circle', { cx: 18, cy: 19.5, r: 2.2 }],
        ['path', { d: 'M12 6.7v4.8M12 11.5 6 17.3M12 11.5l6 5.8' }],
      ],
      wiki: [
        ['path', { d: 'M6 3.5h9l3 3V20.5H6z', strokeLinejoin: 'round' }],
        ['path', { d: 'M15 3.5v3h3M9 11h6M9 14.5h6M9 18h3.5', strokeLinecap: 'round' }],
      ],
      map: [
        ['path', { d: 'M3.5 6.5 9.5 4l5 2.5L20.5 4v13.5L14.5 20l-5-2.5L3.5 20z', strokeLinejoin: 'round' }],
        ['path', { d: 'M9.5 4v13.5M14.5 6.5V20' }],
      ],
      coin: [
        ['circle', { cx: 12, cy: 12, r: 8.5 }],
        ['path', { d: 'M12 7.5l1.35 2.75 3.05.44-2.2 2.14.52 3.02L12 14.42l-2.72 1.43.52-3.02-2.2-2.14 3.05-.44z', strokeLinejoin: 'round' }],
      ],
      refresh: [
        ['path', { d: 'M20 11a8 8 0 0 0-14.7-4.3L4 8M4 4v4h4M4 13a8 8 0 0 0 14.7 4.3L20 16M20 20v-4h-4', strokeLinecap: 'round', strokeLinejoin: 'round' }],
      ],
      spark: [
        ['path', { d: 'M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z', strokeLinejoin: 'round' }],
        ['path', { d: 'M19 16l.6 2.1L21.7 19l-2.1.6L19 21.7l-.6-2.1L16.3 19l2.1-.9z', strokeLinejoin: 'round' }],
      ],
      close: [['path', { d: 'M6 6l12 12M18 6 6 18', strokeLinecap: 'round' }]],
      check: [['path', { d: 'M5 12.5l4.5 4.5L19 7', strokeLinecap: 'round', strokeLinejoin: 'round' }]],
      arrow: [['path', { d: 'M5 12h14M13 6l6 6-6 6', strokeLinecap: 'round', strokeLinejoin: 'round' }]],
      plus: [['path', { d: 'M12 5v14M5 12h14', strokeLinecap: 'round' }]],
      flag: [['path', { d: 'M6 21V4M6 5h10l-2 3 2 3H6', strokeLinecap: 'round', strokeLinejoin: 'round' }]],
      chest: [
        ['path', { d: 'M4 10.5h16V20H4zM3.5 10.5l2-5.5h13l2 5.5M12 10.5V20', strokeLinejoin: 'round' }],
        ['path', { d: 'M9 14.5h6', strokeLinecap: 'round' }],
      ],
      pencil: [
        ['path', { d: 'M4 20l4.5-1 10-10a2.1 2.1 0 0 0-3-3l-10 10z', strokeLinejoin: 'round' }],
        ['path', { d: 'M14.5 6.5l3 3', strokeLinecap: 'round' }],
      ],
      note: [
        ['path', { d: 'M5 4.5h14v15H5z', strokeLinejoin: 'round' }],
        ['path', { d: 'M8.5 9h7M8.5 13h7M8.5 17h4', strokeLinecap: 'round' }],
      ],
      trash: [
        ['path', { d: 'M4 7h16M10 7V4h4v3M6 7l1 13h10l1-13M10 11v5M14 11v5', strokeLinecap: 'round', strokeLinejoin: 'round' }],
      ],
      link: [
        ['path', { d: 'M10 14a4 4 0 0 0 5.7 0l2.6-2.6a4 4 0 0 0-5.7-5.7L11.4 7', strokeLinecap: 'round' }],
        ['path', { d: 'M14 10a4 4 0 0 0-5.7 0l-2.6 2.6a4 4 0 0 0 5.7 5.7L12.6 17', strokeLinecap: 'round' }],
      ],
      chevron: [['path', { d: 'M9 5l7 7-7 7', strokeLinecap: 'round', strokeLinejoin: 'round' }]],
    }

    function Icon(props) {
      const size = props.size || 18
      const name = props.name || 'book'
      const shapes = ICON_SHAPES[name] || ICON_SHAPES.book
      return h('svg', {
        width: size,
        height: size,
        viewBox: '0 0 24 24',
        fill: 'none',
        stroke: 'currentColor',
        strokeWidth: props.strokeWidth || 1.8,
        'aria-hidden': true,
        className: props.className,
      }, shapes.map(([tag, attrs], index) => h(tag, { key: index, ...attrs })))
    }

    function CoinIcon(props) {
      const lit = props.lit !== false
      const size = props.size || 14
      return h('svg', {
        width: size,
        height: size,
        viewBox: '0 0 16 16',
        className: `rlw-coin-icon ${lit ? 'is-lit' : 'is-off'}`,
        'aria-hidden': true,
      },
        h('circle', { cx: 8, cy: 8, r: 6.4, fill: lit ? '#FFC83D' : '#F5F0E3', stroke: lit ? '#8A5A00' : '#C7BEAA', strokeWidth: 1.2 }),
        h('circle', { cx: 8, cy: 8, r: 4.3, fill: 'none', stroke: lit ? '#FFF3C4' : '#E2D9C5', strokeWidth: 1 }),
        h('path', { d: 'M8 4.9l.9 1.9 2.1.3-1.5 1.5.4 2.1L8 9.75l-1.9 1 .4-2.1L5 7.1l2.1-.3z', fill: lit ? '#8A5A00' : '#C7BEAA' }),
      )
    }

    function PetFace(props) {
      const size = props.size || 76
      const ink = '#203127'
      return h('svg', {
        width: size,
        height: size,
        viewBox: '0 0 96 96',
        className: props.className || 'rlw-pet-face',
        'aria-hidden': true,
      },
        h('path', { d: 'M75 67c13 0 14-16 5-19', fill: 'none', stroke: '#E37B34', strokeWidth: 6, strokeLinecap: 'round' }),
        h('path', { d: 'M26 38C18 30 20 18 27 17c6-1 10 5 11 13z', fill: '#F7A547', stroke: ink, strokeWidth: 2.4, strokeLinejoin: 'round' }),
        h('path', { d: 'M70 38c8-8 6-20-1-21-6-1-10 5-11 13z', fill: '#F7A547', stroke: ink, strokeWidth: 2.4, strokeLinejoin: 'round' }),
        h('path', { d: 'M26 40c6-7 12-10 22-10s16 3 22 10', fill: 'none', stroke: ink, strokeWidth: 2.4, strokeLinecap: 'round' }),
        h('ellipse', { cx: 48, cy: 55, rx: 30, ry: 28, fill: '#F7A547', stroke: ink, strokeWidth: 2.4 }),
        h('ellipse', { cx: 48, cy: 65, rx: 20, ry: 16, fill: '#FFE8B9', opacity: .95 }),
        h('ellipse', { cx: 38.5, cy: 51, rx: 3.4, ry: 4.2, fill: ink }),
        h('ellipse', { cx: 57.5, cy: 51, rx: 3.4, ry: 4.2, fill: ink }),
        h('circle', { cx: 37.4, cy: 49.5, r: 1.15, fill: '#fff' }),
        h('circle', { cx: 56.4, cy: 49.5, r: 1.15, fill: '#fff' }),
        h('path', { d: 'M42.5 59.6c1.2 2 2.8 2.9 4.8 2.9 1.9 0 3.5-.9 4.8-2.9', fill: 'none', stroke: ink, strokeWidth: 2, strokeLinecap: 'round' }),
        h('ellipse', { cx: 27.5, cy: 60.5, rx: 5.2, ry: 3.2, fill: '#F47D56', opacity: .58 }),
        h('ellipse', { cx: 68.5, cy: 60.5, rx: 5.2, ry: 3.2, fill: '#F47D56', opacity: .58 }),
        h('path', { d: 'M28 74c12 5 28 5 40 0', fill: 'none', stroke: '#1C8B58', strokeWidth: 5, strokeLinecap: 'round' }),
        h('path', { d: 'M70 75c2 4 2 8 0 11l-4-1c1-3 1-6 0-8z', fill: '#1C8B58' }),
        h('ellipse', { cx: 37, cy: 84, rx: 8.5, ry: 5.5, fill: '#F7A547', stroke: ink, strokeWidth: 2.2 }),
        h('ellipse', { cx: 59, cy: 84, rx: 8.5, ry: 5.5, fill: '#F7A547', stroke: ink, strokeWidth: 2.2 }),
        h('path', { d: 'M48 22.5l1.1 2.4 2.6.25-2 1.7.55 2.55-2.25-1.3-2.25 1.3.55-2.55-2-1.7 2.6-.25z', fill: '#FFF1C9', opacity: .95 }),
      )
    }

    function chapterShortTitle(title) {
      return String(title || '').replace(/^第\s*\d+\s*章\s*[·:：-]?\s*/, '') || String(title || '')
    }

    /**
     * 阅读页里的内联素材/外链 → 推荐阅读数据。
     * 内联位置换成带 data-rlw-ref 的纯文本 span；serializeChapter 保存前会换回 <a>。
     */
    function extractChapterReferences(html) {
      const source = String(html || '')
      if (!source) return { html: '', refs: [] }
      const holder = document.createElement('div')
      holder.innerHTML = source
      const refs = new Map()
      const record = (key, item) => {
        const existing = refs.get(key)
        if (existing) { existing.count += 1; return }
        refs.set(key, { ...item, count: 1 })
      }
      const extraAttributes = (anchor, span) => {
        const extra = {}
        for (const name of ['target', 'rel', 'class', 'id']) {
          if (anchor.hasAttribute(name)) extra[name] = anchor.getAttribute(name)
        }
        if (Object.keys(extra).length) span.setAttribute('data-rlw-attrs', JSON.stringify(extra))
      }
      for (const anchor of [...holder.querySelectorAll('a.rlw-material, a[href]')]) {
        const material = anchor.getAttribute('data-material')
        if (material || anchor.classList.contains('rlw-material')) {
          const id = material || String(anchor.textContent || '').trim()
          if (!id) continue
          const title = anchor.getAttribute('title') || id
          record(`material:${id}`, { type: 'material', id, code: id, title })
          const span = document.createElement('span')
          span.className = 'rlw-ref-inline'
          span.setAttribute('data-rlw-ref', 'material')
          span.setAttribute('data-material', id)
          if (anchor.getAttribute('title')) span.setAttribute('data-ref-title', anchor.getAttribute('title'))
          extraAttributes(anchor, span)
          span.innerHTML = anchor.innerHTML || id
          anchor.replaceWith(span)
          continue
        }
        const href = anchor.getAttribute('href') || ''
        if (!/^https?:\/\//i.test(href)) continue
        const title = anchor.getAttribute('title') || String(anchor.textContent || '').trim() || href
        record(`external:${href}`, { type: 'external', id: href, href, title })
        const span = document.createElement('span')
        span.className = 'rlw-ref-inline'
        span.setAttribute('data-rlw-ref', 'external')
        span.setAttribute('data-href', href)
        if (anchor.getAttribute('title')) span.setAttribute('data-ref-title', anchor.getAttribute('title'))
        extraAttributes(anchor, span)
        span.innerHTML = anchor.innerHTML || href
        anchor.replaceWith(span)
      }
      return { html: holder.innerHTML, refs: [...refs.values()] }
    }

    /** 当前阅读线以上的文字，作为小梯的「上文」。 */
    function collectReadAbove(root, scroller, limit = 3200) {
      if (!root || !scroller) return { text: '', blockId: '' }
      const mainRect = scroller.getBoundingClientRect()
      const line = mainRect.top + Math.min(mainRect.height * 0.55, 520)
      const blocks = [...root.children].filter((el) => el.nodeType === 1 && !['STYLE', 'SCRIPT'].includes(el.tagName))
      const parts = []
      let blockId = ''
      for (const block of blocks) {
        const rect = block.getBoundingClientRect()
        if (!rect.height) continue
        if (rect.top > line) break
        const text = String(block.innerText || block.textContent || '').trim()
        if (!text) continue
        parts.push(text)
        blockId = block.getAttribute('data-block-id') || blockId
      }
      let text = parts.join('\n\n').trim()
      if (!text) text = String(root.innerText || root.textContent || '').trim()
      return { text: text.slice(-limit), blockId }
    }

    function petFallbackQuestion(percent) {
      const value = Math.round(Number(percent) || 0)
      if (value >= 100) return '读完了这一章。合上书，用一句话说说这一章的主线。'
      return `读到 ${value}% 了，先停一下：刚才这段里，哪一句最反直觉？`
    }

    async function api(path, options) {
      const response = await fetch(`/learning/api${path}`, {
        credentials: 'same-origin',
        ...options,
        headers: { 'content-type': 'application/json', ...(options && options.headers) },
      })
      let data
      try { data = await response.json() } catch { data = { ok: false, message: '响应不是 JSON' } }
      if (!response.ok || data.ok === false) {
        const error = new Error(data.message || data.error || `HTTP ${response.status}`)
        error.status = response.status
        throw error
      }
      return data
    }

    function App() {
      const [mode, setMode] = React.useState('home')
      const [chapterEditing, setChapterEditing] = React.useState(false)
      const [htmlNonce, setHtmlNonce] = React.useState(0)
      const [formulaEdit, setFormulaEdit] = React.useState(null)
      const [formulaDraft, setFormulaDraft] = React.useState('')
      const [selection, setSelection] = React.useState(null)
      const [mapOpen, setMapOpen] = React.useState(false)
      const [panelWidth, setPanelWidth] = React.useState(0)
      const [noteTops, setNoteTops] = React.useState({})
      const [activeNoteId, setActiveNoteId] = React.useState('')
      const [petBubble, setPetBubble] = React.useState(false)
      const [petIdx, setPetIdx] = React.useState(0)
      const [petDue, setPetDue] = React.useState([])
      const [petAnswer, setPetAnswer] = React.useState('')
      const [petSaving, setPetSaving] = React.useState(false)
      const [petAnim, setPetAnim] = React.useState('')
      const [petAnimNonce, setPetAnimNonce] = React.useState(0)
      const [petQuip, setPetQuip] = React.useState('')
      const [petQuipNonce, setPetQuipNonce] = React.useState(0)
      const petAnimRef = React.useRef(-1)
      const rootRef = React.useRef(null)
      const articleRef = React.useRef(null)
      const readerWrapRef = React.useRef(null)
      const marginRef = React.useRef(null)
      const [status, setStatus] = React.useState(null)
      const [pages, setPages] = React.useState([])
      const [pageQuery, setPageQuery] = React.useState('')
      const [chapters, setChapters] = React.useState([])
      const [tree, setTree] = React.useState(null)
      const [chapter, setChapter] = React.useState(null)
      const [chapterNotes, setChapterNotes] = React.useState([])
      const [chapterId, setChapterId] = React.useState('')
      const [noteOpen, setNoteOpen] = React.useState(false)
      const [noteQuote, setNoteQuote] = React.useState('')
      const [noteBody, setNoteBody] = React.useState('')
      const [noteSection, setNoteSection] = React.useState('')
      const [ingesting, setIngesting] = React.useState(false)
      const [ingestResult, setIngestResult] = React.useState('')
      const [slug, setSlug] = React.useState('')
      const [page, setPage] = React.useState(null)
      const [error, setError] = React.useState('')
      const [notice, setNotice] = React.useState('')
      const [loading, setLoading] = React.useState(false)
      const [editing, setEditing] = React.useState(false)
      const [draft, setDraft] = React.useState('')
      const [creating, setCreating] = React.useState(false)
      const [newSlug, setNewSlug] = React.useState('')
      const [newTitle, setNewTitle] = React.useState('')
      const [lint, setLint] = React.useState(null)
      const [addingReview, setAddingReview] = React.useState(false)
      const [rvQuestion, setRvQuestion] = React.useState('')
      const [rvPoints, setRvPoints] = React.useState('')
      const [rvSources, setRvSources] = React.useState('')
      const [rvReason, setRvReason] = React.useState('')
      const [reviewOpen, setReviewOpen] = React.useState(false)
      const [reviewItems, setReviewItems] = React.useState([])
      const [reviewIndex, setReviewIndex] = React.useState(0)
      const [answer, setAnswer] = React.useState('')
      const [reviewDone, setReviewDone] = React.useState(false)
      const [petAutoQuestion, setPetAutoQuestion] = React.useState(null)
      const [referenceSheet, setReferenceSheet] = React.useState(null)
      const [readerProgress, setReaderProgress] = React.useState(0)
      const [blockMenu, setBlockMenu] = React.useState(null)
      const [lastChapterId, setLastChapterId] = React.useState(() => getLastChapterId())
      const [justFinishedChapter, setJustFinishedChapter] = React.useState('')
      const pendingScrollRef = React.useRef(null)
      const readProgressRef = React.useRef({ chapterId: '', percent: 0, lastMilestone: 0 })
      const petBusyRef = React.useRef(false)
      const petQuestionPendingRef = React.useRef(false)
      const petQueuedQuestionRef = React.useRef(null)
      const lastOpenChapterRef = React.useRef('')
      const currentChapterIdRef = React.useRef('')
      const chapterEditingRef = React.useRef(false)
      const editDirtyRef = React.useRef(false)
      const blockSeqRef = React.useRef(0)
      const chapterNotesRef = React.useRef([])
      const petAbortRef = React.useRef(null)
      const petRequestSeqRef = React.useRef(0)
      const refTriggerRef = React.useRef(null)
      chapterNotesRef.current = chapterNotes
      currentChapterIdRef.current = chapterId
      chapterEditingRef.current = chapterEditing
      const petStep = Math.max(1, Math.min(100, Math.round(Number(status?.pet?.everyPercent) || 10)))
      petBusyRef.current = Boolean(
        petBubble || reviewOpen || chapterEditing || noteOpen || formulaEdit || selection || editing || creating || addingReview
        || ingesting || loading || referenceSheet || blockMenu || mapOpen || mode !== 'reader'
      )

      const petContextChapter = chapters.find((item) => item.id === chapterId) || chapters[0]
      const petContextTitle = chapterShortTitle(petContextChapter?.title || '')
      const petQuestions = [
        ...petDue.map((item) => ({ kind: 'review', key: item.id, text: item.question })),
        { kind: 'reflect', key: 'reflect-1', text: `合上这页，用一句话说说「${petContextTitle || '这一章'}」最想让你记住什么。` },
        { kind: 'reflect', key: 'reflect-2', text: '这一章里，有哪个结论和你读之前的直觉不一样？' },
        { kind: 'reflect', key: 'reflect-3', text: '如果现在要讲给同学听，你会先讲哪一张图、哪一个公式？' },
        { kind: 'reflect', key: 'reflect-4', text: '哪一处你只是“看懂了”，但还讲不出来？现在写一句。' },
      ]
      const petQuestion = petAutoQuestion || petQuestions[petIdx % Math.max(1, petQuestions.length)] || petQuestions[0]

      const refresh = React.useCallback(async () => {
        setLoading(true)
        setError('')
        try {
          const [s, p, c, t, d] = await Promise.all([
            api('/status'),
            api('/wiki/pages'),
            api('/chapters'),
            api('/tree'),
            api('/review/due?limit=5').catch(() => ({ items: [] })),
          ])
          setStatus(s)
          setPages(p.pages || [])
          setChapters(c.chapters || [])
          setTree(t.tree || null)
          setPetDue(d.items || [])
          if (!slug && p.pages && p.pages.length) setSlug(p.pages[0].slug)
          if (!chapterId && c.chapters && c.chapters.length) setChapterId(c.chapters[0].id)
        } catch (e) {
          setError(e.message)
        } finally {
          setLoading(false)
        }
      }, [slug])

      const openPage = React.useCallback(async (nextSlug) => {
        if (!nextSlug) return
        setSlug(nextSlug)
        setEditing(false)
        setError('')
        try {
          const data = await api(`/wiki/page?slug=${encodeURIComponent(nextSlug)}`)
          setPage(data.page)
          setDraft(data.page.content)
        } catch (e) {
          setError(e.message)
        }
      }, [])

      const openChapter = React.useCallback(async (id) => {
        if (!id) return
        const switched = lastOpenChapterRef.current !== id
        lastOpenChapterRef.current = id
        if (switched) {
          const scroller = articleRef.current?.closest('.rlw-main')
          if (scroller) scroller.scrollTop = 0
          const saved = readSavedPosition(id)
          readProgressRef.current = {
            chapterId: id,
            percent: saved?.percent || 0,
            lastMilestone: saved?.percent || 0,
          }
          setReaderProgress(Math.round(saved?.percent || 0))
          pendingScrollRef.current = { chapterId: id, top: saved?.top || 0 }
          setPetAutoQuestion(null)
          petQueuedQuestionRef.current = null
          petRequestSeqRef.current += 1
          petQuestionPendingRef.current = false
          petAbortRef.current?.abort()
          petAbortRef.current = null
          setPetBubble(false)
          setBlockMenu(null)
          setReferenceSheet(null)
        }
        setChapterId(id)
        setError('')
        try {
          const data = await api(`/chapter?id=${encodeURIComponent(id)}`)
          setChapter({
            ...data.chapter,
            markdown: data.markdown,
            html: data.html || null,
            edited: Boolean(data.edited),
            editedAt: data.editedAt || null,
          })
          setChapterNotes(data.notes || [])
          rememberChapter(id)
          setLastChapterId(id)
          setChapters((prev) => prev.map((item) => item.id === id ? { ...item, notes: (data.notes || []).length } : item))
          setChapterEditing(false)
          editDirtyRef.current = false
          setSelection(null)
          setNoteOpen(false)
          setHtmlNonce((n) => n + 1)
        } catch (e) {
          setError(e.message)
        }
      }, [])

      async function deleteNote(id) {
        if (chapterEditing) { setNotice('先保存或取消编辑，再删除边注'); return }
        if (!window.confirm('删除这条边注？')) return
        try {
          await api('/note/delete', { method: 'POST', body: JSON.stringify({ id }) })
          setNotice('边注已删除')
          if (chapter) await openChapter(chapter.id)
          await refresh()
        } catch (e) {
          setError(e.message)
        }
      }

      async function finishChapter() {
        if (!chapter) return
        if (chapterRead) return
        setLoading(true)
        setError('')
        try {
          await api('/chapter/read', {
            method: 'POST',
            body: JSON.stringify({ chapterId: chapter.id }),
          })
          setChapters((prev) => prev.map((item) => item.id === chapter.id ? { ...item, read: true } : item))
          setJustFinishedChapter(chapter.id)
          setNotice('这一章，收下了。')
          petReact('love', '这一章，收下啦。')
          await refresh()
        } catch (e) {
          setError(e.message)
        } finally {
          setLoading(false)
        }
      }

      async function saveNote() {
        if (chapterEditing) { setNotice('先保存或取消编辑，再保存边注'); return }
        if (!chapter || !noteBody.trim()) return
        setLoading(true)
        setError('')
        try {
          await api('/note', {
            method: 'POST',
            body: JSON.stringify({
              chapterId: chapter.id,
              sectionId: noteSection.trim() || undefined,
              quote: noteQuote.trim() || undefined,
              body: noteBody.trim(),
            }),
          })
          setNoteOpen(false)
          setNoteQuote('')
          setNoteBody('')
          setNoteSection('')
          setNotice('边注已保存')
          petReact('wiggle', '又长出一条边注。')
          await openChapter(chapter.id)
          await refresh()
        } catch (e) {
          setError(e.message)
        } finally {
          setLoading(false)
        }
      }

      async function ingestChapter() {
        if (!chapter) return
        setIngesting(true)
        setError('')
        setIngestResult('')
        try {
          const data = await api('/ingest', {
            method: 'POST',
            body: JSON.stringify({ chapterId: chapter.id }),
          })
          setIngestResult(`已整理：${data.pages.length} 页 Wiki，${data.reviewIds.length} 张回顾卡`)
          setNotice(`本章已整理：${data.pages.length} 页 / ${data.reviewIds.length} 张卡`)
          petReact('spin', '整理好了，我把它们收进 Wiki。')
          await refresh()
          setMode('wiki')
          if (data.pages && data.pages[0]) setSlug(data.pages[0])
        } catch (e) {
          setError(e.message)
        } finally {
          setIngesting(false)
        }
      }

      async function saveFormula() {
        if (!formulaEdit) return
        setLoading(true)
        setError('')
        try {
          const data = await api('/formula', {
            method: 'POST',
            body: JSON.stringify({ tex: formulaDraft, display: formulaEdit.display }),
          })
          const holder = document.createElement('div')
          holder.innerHTML = data.html
          const nextMath = holder.querySelector('math')
          if (formulaEdit.math && formulaEdit.math.parentNode && nextMath) {
            formulaEdit.math.replaceWith(nextMath)
          } else if (formulaEdit.block) {
            formulaEdit.block.innerHTML = data.html
          }
          if (chapterEditing) editDirtyRef.current = true
          setFormulaEdit(null)
          setNotice('公式已更新；点「保存」写回阅读页')
        } catch (e) {
          setError(e.message)
        } finally {
          setLoading(false)
        }
      }

      function handleArticleClick(event) {
        const mark = event.target.closest?.('.rlw-hl')
        if (mark) {
          const noteId = mark.getAttribute('data-note-id') || ''
          setActiveNoteId(noteId)
          const cards = [...document.querySelectorAll('.rlw-note-card')].filter((node) => node.getAttribute('data-note-id') === noteId)
          for (const card of cards) {
            card.classList.remove('is-pulse')
            void card.offsetWidth
            card.classList.add('is-pulse')
          }
          return
        }
      }

      function handleArticleMouseUp() {
        if (chapterEditing || !articleRef.current) return
        const sel = window.getSelection()
        if (!sel || sel.isCollapsed) return
        const text = sel.toString().trim()
        if (!text || !articleRef.current.contains(sel.anchorNode)) return
        const anchor = sel.anchorNode.nodeType === 1 ? sel.anchorNode : sel.anchorNode.parentElement
        const block = anchor?.closest?.('[data-block-id]')
        const range = sel.getRangeAt(0)
        const rect = range.getBoundingClientRect()
        if (!rect || (!rect.width && !rect.height)) return
        const panel = rootRef.current?.getBoundingClientRect()
        const minLeft = Math.max(10, (panel ? panel.left : 0) + 12)
        const maxRight = Math.min(window.innerWidth - 10, (panel ? panel.right : window.innerWidth) - 12)
        const popWidth = Math.min(360, Math.max(240, maxRight - minLeft))
        const center = Math.min(Math.max(rect.left + rect.width / 2, minLeft + popWidth / 2), maxRight - popWidth / 2)
        const below = rect.top < 330
        setSelection({
          quote: text.slice(0, 600),
          blockId: block?.getAttribute('data-block-id') || '',
          x: center,
          y: below ? rect.bottom + 14 : rect.top - 12,
          below,
          popWidth,
          tab: 'note',
          draft: '',
          question: '',
          answer: '',
          loading: false,
        })
      }

      async function saveSelectionNote() {
        if (chapterEditing) { setNotice('先保存或取消编辑，再收进页边'); return }
        if (!chapter || !selection || !selection.draft.trim()) return
        const current = selection
        setSelection({ ...current, loading: true })
        setError('')
        try {
          await api('/note', {
            method: 'POST',
            body: JSON.stringify({
              chapterId: chapter.id,
              sectionId: current.blockId || undefined,
              quote: current.quote || undefined,
              body: current.draft.trim(),
            }),
          })
          setSelection(null)
          setNotice('边注已收进页边')
          petReact('jump', '这一句，我替你收好了。')
          await openChapter(chapter.id)
          await refresh()
        } catch (e) {
          setError(e.message)
          setSelection({ ...current, loading: false })
        }
      }

      async function askSelection() {
        if (!chapter || !selection || !selection.question.trim()) return
        const current = selection
        setSelection({ ...current, loading: true })
        setError('')
        try {
          const data = await api('/ask', {
            method: 'POST',
            body: JSON.stringify({
              chapterId: chapter.id,
              blockId: current.blockId,
              quote: current.quote,
              question: current.question.trim(),
            }),
          })
          setSelection({ ...current, answer: data.answer, loading: false })
        } catch (e) {
          setError(e.message)
          setSelection({ ...current, loading: false })
        }
      }

      async function saveSelectionAnswer() {
        if (chapterEditing) { setNotice('先保存或取消编辑，再收进页边'); return }
        if (!chapter || !selection || !selection.answer) return
        const current = selection
        setSelection({ ...current, loading: true })
        setError('')
        try {
          await api('/note', {
            method: 'POST',
            body: JSON.stringify({
              chapterId: chapter.id,
              sectionId: current.blockId || undefined,
              quote: current.quote || undefined,
              body: `问：${current.question.trim()}\n\n答：${current.answer}`,
            }),
          })
          setSelection(null)
          setNotice('问答已存为页边注')
          petReact('pop', '问答也收进页边了。')
          await openChapter(chapter.id)
          await refresh()
        } catch (e) {
          setError(e.message)
          setSelection({ ...current, loading: false })
        }
      }

      function continueReading() {
        const next = nextChapter
        if (!next) return
        if (!canLeaveEdit(next.id)) return
        setChapterId(next.id)
        setMode('reader')
      }

      function pickChapter(id) {
        if (!id) return
        if (!canLeaveEdit(id)) return
        setChapterId(id)
        setMode('reader')
        setMapOpen(false)
      }

      function openWikiPage(slug) {
        setSlug(slug)
        setMode('wiki')
      }

      function openReferenceSheet(item, event) {
        refTriggerRef.current = (event && event.currentTarget) || document.activeElement
        setReferenceSheet(item)
      }

      function canLeaveEdit(nextChapterId) {
        if (!chapterEditingRef.current || !editDirtyRef.current) return true
        if (nextChapterId && nextChapterId === chapterId) return true
        return window.confirm('当前编辑还没保存，离开这一章会丢掉这些修改。继续？')
      }

      function startChapterEdit() {
        editDirtyRef.current = false
        setChapterEditing(true)
        setBlockMenu(null)
        setNotice('编辑模式：文字可直接改；每块右上角可移动、添加、删除')
      }

      function cancelChapterEdit() {
        setChapterEditing(false)
        editDirtyRef.current = false
        setBlockMenu(null)
        setHtmlNonce((n) => n + 1)
        setNotice('已取消编辑')
      }

      async function saveChapterEdit() {
        if (!chapter || !articleRef.current) return
        setLoading(true)
        setError('')
        try {
          const html = serializeChapter(articleRef.current)
          const data = await api('/chapter/edit', {
            method: 'POST',
            body: JSON.stringify({ chapterId: chapter.id, html }),
          })
          setChapter({ ...chapter, html: data.edit.html, edited: true })
          setChapterEditing(false)
          editDirtyRef.current = false
          setBlockMenu(null)
          setSelection(null)
          setHtmlNonce((n) => n + 1)
          setNotice('阅读页已保存；原文仍可恢复')
        } catch (e) {
          setError(e.message)
        } finally {
          setLoading(false)
        }
      }

      async function resetChapterEdit() {
        if (!chapter) return
        if (chapterEditing && editDirtyRef.current && !window.confirm('当前编辑还没保存，恢复原文会丢掉这些修改。继续？')) return
        setLoading(true)
        setError('')
        try {
          await api('/chapter/reset', {
            method: 'POST',
            body: JSON.stringify({ chapterId: chapter.id }),
          })
          await openChapter(chapter.id)
          setChapterEditing(false)
          editDirtyRef.current = false
          setBlockMenu(null)
          setSelection(null)
          setHtmlNonce((n) => n + 1)
          setNotice('已恢复原文')
        } catch (e) {
          setError(e.message)
        } finally {
          setLoading(false)
        }
      }

      function petTap() {
        if (chapterEditing && !petBubble) {
          setNotice('先保存或取消编辑，再和小梯说话')
          return
        }
        const next = (petAnimRef.current + 1) % PET_ACTIONS.length
        petAnimRef.current = next
        setPetAnim(PET_ACTIONS[next].id)
        setPetAnimNonce((n) => n + 1)
        if (!petBubble) setPetBubble(true)
      }

      function petReact(action, line) {
        if (action) {
          setPetAnim(action)
          setPetAnimNonce((n) => n + 1)
        }
        if (line) {
          setPetQuip(line)
          setPetQuipNonce((n) => n + 1)
        }
      }

      function nextPetQuestion() {
        setPetAutoQuestion(null)
        setPetIdx((index) => (index + 1) % Math.max(1, petQuestions.length))
        setPetAnswer('')
        setPetBubble(true)
      }

      function closePet() {
        setPetBubble(false)
        setPetAutoQuestion(null)
        setPetAnswer('')
        setPetIdx((index) => (index + 1) % Math.max(1, petQuestions.length))
      }

      async function savePetAnswer() {
        const question = petQuestion
        if (!question || !petAnswer.trim()) return
        if (chapterEditing) {
          setNotice('先保存或取消编辑，再把这句话收进页边')
          return
        }
        const target = chapters.find((item) => item.id === (question.chapterId || chapterId))
          || chapters.find((item) => item.id === chapterId)
          || chapters[0]
        if (!target) return
        setPetSaving(true)
        setError('')
        try {
          let sectionId = question.sectionId || 'pet'
          if (!question.sectionId && mode === 'reader' && articleRef.current) {
            const main = articleRef.current.closest('.rlw-main')
            const mainRect = main?.getBoundingClientRect()
            const rootRect = articleRef.current.getBoundingClientRect()
            if (mainRect && rootRect) {
              const center = mainRect.top + Math.min(mainRect.height, window.innerHeight - mainRect.top) * 0.42
              let best = ''
              let bestDistance = Infinity
              for (const block of articleRef.current.querySelectorAll('[data-block-id]')) {
                const rect = block.getBoundingClientRect()
                if (rect.bottom < rootRect.top || rect.top > rootRect.bottom) continue
                const distance = Math.abs(rect.top + rect.height / 2 - center)
                if (distance < bestDistance) {
                  bestDistance = distance
                  best = block.getAttribute('data-block-id') || ''
                }
              }
              if (best) sectionId = best
            }
          }
          await api('/note', {
            method: 'POST',
            body: JSON.stringify({
              chapterId: target.id,
              sectionId,
              quote: question.text,
              body: `小梯问：${question.text}\n\n我：${petAnswer.trim()}`,
            }),
          })
          setPetAnswer('')
          setPetAutoQuestion(null)
          setPetBubble(false)
          setNotice('这句话已经收进边注')
          petReact('love', '这句话，我记住了。')
          setPetIdx((index) => (index + 1) % Math.max(1, petQuestions.length))
          if (mode === 'reader' && chapterId === target.id) await openChapter(target.id)
          await refresh()
        } catch (e) {
          setError(e.message)
        } finally {
          setPetSaving(false)
        }
      }

      function openBlockMenu(after, anchor) {
        if (!anchor) return
        const panel = rootRef.current?.getBoundingClientRect()
        if (!panel) return
        const rect = anchor.getBoundingClientRect()
        const menuWidth = 148
        const menuHeight = 170
        const minLeft = panel.left + 8
        const maxLeft = Math.max(minLeft, panel.right - menuWidth - 8)
        const left = Math.max(minLeft, Math.min(rect.left - 4, maxLeft))
        const minTop = panel.top + 8
        const maxTop = Math.max(minTop, panel.bottom - menuHeight - 8)
        let top = rect.bottom + 6
        if (top > maxTop) top = rect.top - menuHeight - 6
        top = Math.max(minTop, Math.min(top, maxTop))
        setBlockMenu({
          after: after && after.isConnected ? after : null,
          anchor,
          x: left - panel.left,
          y: top - panel.top,
        })
      }

      function createBlockElement(type) {
        if (type === 'h3') {
          const heading = document.createElement('h3')
          heading.innerHTML = '<br>'
          return heading
        }
        if (type === 'quote') {
          const quote = document.createElement('blockquote')
          quote.innerHTML = '<p><br></p>'
          return quote
        }
        if (type === 'code') {
          const pre = document.createElement('pre')
          const code = document.createElement('code')
          code.innerHTML = '<br>'
          pre.appendChild(code)
          return pre
        }
        const paragraph = document.createElement('p')
        paragraph.innerHTML = '<br>'
        return paragraph
      }

      function focusBlock(block) {
        if (!block) return
        block.focus({ preventScroll: true })
        const target = block.tagName === 'BLOCKQUOTE' ? (block.querySelector('p') || block) : block
        const range = document.createRange()
        range.selectNodeContents(target)
        range.collapse(false)
        const selection = window.getSelection()
        if (selection) {
          selection.removeAllRanges()
          selection.addRange(range)
        }
        if (typeof block.scrollIntoView === 'function') block.scrollIntoView({ block: 'nearest' })
      }

      function deleteBlock(block) {
        const root = articleRef.current
        if (!block || !root || !root.contains(block)) return
        const blockId = block.getAttribute('data-block-id') || ''
        const count = blockId
          ? (chapterNotesRef.current || []).filter((note) => note.sectionId === blockId).length
          : 0
        if (count && !window.confirm(`这一块上有 ${count} 条页边注，删除后它们会失去锚点。仍然删除？`)) return
        const previous = block.previousElementSibling
        const next = block.nextElementSibling
        block.remove()
        editDirtyRef.current = true
        const focusTarget = previous || next
        if (focusTarget && focusTarget.classList?.contains('rlw-block')) {
          focusTarget.focus({ preventScroll: true })
        }
      }

      function decorateBlock(block, root = articleRef.current) {
        if (!block || !root || block.classList.contains('rlw-block')) return
        block.classList.add('rlw-block')
        const isFormula = block.tagName === 'MATH' || Boolean(block.querySelector('math[display="block"]'))
        block.setAttribute('contenteditable', isFormula ? 'false' : 'true')
        block.setAttribute('spellcheck', 'false')
        const tools = document.createElement('div')
        tools.className = 'rlw-block-tools'
        tools.contentEditable = 'false'
        tools.setAttribute('data-rlw-tools', 'true')
        if (isFormula) {
          const math = block.tagName === 'MATH' ? block : block.querySelector('math[display="block"]')
          const annotation = math?.querySelector('annotation[encoding="application/x-tex"]')?.textContent || ''
          const formulaBtn = document.createElement('button')
          formulaBtn.type = 'button'
          formulaBtn.textContent = '公式'
          formulaBtn.title = '编辑公式'
          formulaBtn.setAttribute('aria-label', '编辑公式')
          formulaBtn.addEventListener('click', (event) => {
            event.preventDefault(); event.stopPropagation()
            setFormulaEdit({ block, math, display: true })
            setFormulaDraft(annotation)
          })
          tools.append(formulaBtn)
        }
        const up = document.createElement('button')
        up.type = 'button'
        up.textContent = '↑'
        up.title = '上移'
        up.setAttribute('aria-label', '上移这一块')
        const down = document.createElement('button')
        down.type = 'button'
        down.textContent = '↓'
        down.title = '下移'
        down.setAttribute('aria-label', '下移这一块')
        const add = document.createElement('button')
        add.type = 'button'
        add.textContent = '＋'
        add.title = '在下面加一块'
        add.setAttribute('aria-label', '在下面加一块')
        add.setAttribute('aria-haspopup', 'menu')
        add.setAttribute('aria-expanded', 'false')
        const remove = document.createElement('button')
        remove.type = 'button'
        remove.textContent = '删'
        remove.title = '删除这一块'
        remove.setAttribute('aria-label', '删除这一块')
        up.addEventListener('click', (event) => { event.preventDefault(); event.stopPropagation(); editDirtyRef.current = true; moveBlock(root, block, -1) })
        down.addEventListener('click', (event) => { event.preventDefault(); event.stopPropagation(); editDirtyRef.current = true; moveBlock(root, block, 1) })
        add.addEventListener('click', (event) => { event.preventDefault(); event.stopPropagation(); openBlockMenu(block, add) })
        remove.addEventListener('click', (event) => { event.preventDefault(); event.stopPropagation(); deleteBlock(block) })
        tools.append(up, down, add, remove)
        block.prepend(tools)
      }

      function insertBlockAfter(after, type) {
        const root = articleRef.current
        if (!root) { setBlockMenu(null); return }
        const element = createBlockElement(type)
        const chapterKey = chapter?.id || 'ch'
        element.setAttribute('data-block-id', `${chapterKey}.u-${Date.now().toString(36)}-${++blockSeqRef.current}`)
        if (after && after.parentNode === root) root.insertBefore(element, after.nextSibling)
        else root.appendChild(element)
        editDirtyRef.current = true
        decorateBlock(element, root)
        setBlockMenu(null)
        focusBlock(element)
      }

      function openAddMenuAtEnd(anchor) {
        const root = articleRef.current
        if (!root) return
        const blocks = [...root.children].filter((el) => el.nodeType === 1 && !['STYLE', 'SCRIPT'].includes(el.tagName))
        openBlockMenu(blocks[blocks.length - 1] || null, anchor)
      }

      React.useEffect(() => {
        if (!chapterEditing || !articleRef.current) return
        const root = articleRef.current
        const blocks = [...root.children].filter((el) => el.nodeType === 1 && !['STYLE', 'SCRIPT'].includes(el.tagName))
        for (const block of blocks) decorateBlock(block, root)
      }, [chapterEditing, chapter?.id, htmlNonce])

      React.useEffect(() => { refresh() }, [])
      React.useEffect(() => { if (slug) openPage(slug) }, [slug])
      React.useEffect(() => {
        if (mode !== 'reader' || !chapterId) return
        if (chapter && chapter.id === chapterId) return
        openChapter(chapterId)
      }, [mode, chapterId, chapter?.id])

      React.useEffect(() => {
        if (!chapterEditing) return
        const onBeforeUnload = (event) => {
          if (!editDirtyRef.current) return
          event.preventDefault()
          event.returnValue = ''
        }
        window.addEventListener('beforeunload', onBeforeUnload)
        return () => window.removeEventListener('beforeunload', onBeforeUnload)
      }, [chapterEditing])

      React.useEffect(() => {
        const element = rootRef.current
        if (!element) return
        const measure = () => setPanelWidth(Math.round(element.getBoundingClientRect().width))
        measure()
        const observer = new ResizeObserver(measure)
        observer.observe(element)
        return () => observer.disconnect()
      }, [])

      const selectionOpen = Boolean(selection)
      React.useEffect(() => {
        if (!selectionOpen) return
        const closeOutside = (event) => {
          if (event.target.closest?.('.rlw-note-pop')) return
          setSelection(null)
        }
        const onKey = (event) => { if (event.key === 'Escape') setSelection(null) }
        const onScroll = () => setSelection(null)
        const main = articleRef.current?.closest('.rlw-main')
        document.addEventListener('mousedown', closeOutside, true)
        document.addEventListener('keydown', onKey)
        if (main) main.addEventListener('scroll', onScroll, { passive: true })
        return () => {
          document.removeEventListener('mousedown', closeOutside, true)
          document.removeEventListener('keydown', onKey)
          if (main) main.removeEventListener('scroll', onScroll)
        }
      }, [selectionOpen])

      React.useEffect(() => {
        const root = articleRef.current
        if (!root) return
        clearNoteHighlights(root)
        if (!chapter || mode !== 'reader' || chapterEditing) {
          setNoteTops({})
          return
        }
        for (const note of chapterNotes) highlightNoteInRoot(root, note)
        const recalc = () => {
          if (!root.isConnected) return
          const margin = marginRef.current
          const wrap = readerWrapRef.current
          const base = margin && margin.getClientRects().length
            ? margin.getBoundingClientRect().top
            : (wrap ? wrap.getBoundingClientRect().top + 26 : 0)
          setNoteTops(computeNoteTops(root, chapterNotes, base))
        }
        let frame = requestAnimationFrame(recalc)
        const observer = new ResizeObserver(() => {
          cancelAnimationFrame(frame)
          frame = requestAnimationFrame(recalc)
        })
        observer.observe(root)
        if (readerWrapRef.current) observer.observe(readerWrapRef.current)
        window.addEventListener('resize', recalc)
        return () => {
          cancelAnimationFrame(frame)
          observer.disconnect()
          window.removeEventListener('resize', recalc)
        }
      }, [mode, chapter?.id, chapterNotes, htmlNonce, chapterEditing, panelWidth])

      React.useEffect(() => {
        if (mode !== 'reader' || !chapter) return
        const pending = pendingScrollRef.current
        if (!pending || pending.chapterId !== chapter.id) return
        const scroller = articleRef.current?.closest('.rlw-main')
        if (!scroller) return
        pendingScrollRef.current = null
        scroller.scrollTop = Math.max(0, Math.min(pending.top, Math.max(0, scroller.scrollHeight - scroller.clientHeight)))
      }, [mode, chapter?.id])

      React.useEffect(() => {
        if (mode !== 'reader' || !chapter || !articleRef.current) return
        const root = articleRef.current
        const scroller = root.closest('.rlw-main')
        if (!scroller) return
        let frame = 0
        let lastSavedAt = 0
        const read = () => {
          if (currentChapterIdRef.current !== chapter.id) return
          const max = scroller.scrollHeight - scroller.clientHeight
          const percent = max > 0 ? Math.min(100, Math.max(0, (scroller.scrollTop / max) * 100)) : 100
          const rounded = Math.round(percent)
          setReaderProgress((current) => (current === rounded ? current : rounded))
          const state = readProgressRef.current
          if (state.chapterId !== chapter.id) {
            readProgressRef.current = { chapterId: chapter.id, percent, lastMilestone: 0 }
          } else {
            state.percent = percent
          }
          const now = Date.now()
          if (now - lastSavedAt >= 400) {
            lastSavedAt = now
            savePosition(chapter.id, scroller.scrollTop, percent)
          }
        }
        const schedule = () => {
          if (frame) return
          frame = requestAnimationFrame(() => { frame = 0; read() })
        }
        read()
        scroller.addEventListener('scroll', schedule, { passive: true })
        const observer = new ResizeObserver(schedule)
        observer.observe(scroller)
        observer.observe(root)
        window.addEventListener('resize', schedule)
        return () => {
          if (frame) cancelAnimationFrame(frame)
          scroller.removeEventListener('scroll', schedule)
          observer.disconnect()
          window.removeEventListener('resize', schedule)
          savePosition(chapter.id, scroller.scrollTop, readProgressRef.current.percent || 0)
        }
      }, [mode, chapter?.id, htmlNonce])

      React.useEffect(() => {
        if (!blockMenu) return
        if (blockMenu.anchor?.isConnected) blockMenu.anchor.setAttribute('aria-expanded', 'true')
        const items = [...document.querySelectorAll('.rlw-block-menu-item')]
        if (items[0]) items[0].focus({ preventScroll: true })
        const close = () => setBlockMenu(null)
        const onKey = (event) => {
          if (event.key === 'Escape') {
            event.preventDefault()
            if (blockMenu.anchor && blockMenu.anchor.isConnected) blockMenu.anchor.focus({ preventScroll: true })
            setBlockMenu(null)
            return
          }
          if (!items.length) return
          if (!['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key)) return
          const currentIndex = items.indexOf(document.activeElement)
          let nextIndex = 0
          if (currentIndex >= 0) {
            if (event.key === 'ArrowDown') nextIndex = (currentIndex + 1) % items.length
            else if (event.key === 'ArrowUp') nextIndex = (currentIndex - 1 + items.length) % items.length
            else if (event.key === 'End') nextIndex = items.length - 1
            else nextIndex = 0
          } else if (event.key === 'End') {
            nextIndex = items.length - 1
          }
          event.preventDefault()
          items[nextIndex].focus()
        }
        const main = articleRef.current?.closest('.rlw-main')
        if (main) main.addEventListener('scroll', close, { passive: true })
        window.addEventListener('resize', close)
        document.addEventListener('keydown', onKey)
        return () => {
          if (main) main.removeEventListener('scroll', close)
          window.removeEventListener('resize', close)
          document.removeEventListener('keydown', onKey)
          if (blockMenu.anchor?.isConnected) blockMenu.anchor.setAttribute('aria-expanded', 'false')
        }
      }, [blockMenu])

      React.useEffect(() => {
        if (!referenceSheet) return
        const onKey = (event) => { if (event.key === 'Escape') setReferenceSheet(null) }
        document.addEventListener('keydown', onKey)
        return () => {
          document.removeEventListener('keydown', onKey)
          const trigger = refTriggerRef.current
          if (trigger && trigger.isConnected) trigger.focus({ preventScroll: true })
          refTriggerRef.current = null
        }
      }, [referenceSheet])

      React.useEffect(() => {
        if (mode !== 'reader' || !chapter) return
        let stopped = false
        const tick = async () => {
          if (stopped || document.visibilityState !== 'visible') return
          if (currentChapterIdRef.current !== chapter.id) return
          if (petQuestionPendingRef.current || petBusyRef.current) return
          const queued = petQueuedQuestionRef.current
          if (queued) {
            petQueuedQuestionRef.current = null
            if (queued.chapterId === chapter.id) {
              setPetAutoQuestion(queued)
              setPetBubble(true)
            }
            return
          }
          const state = readProgressRef.current
          if (state.chapterId !== chapter.id) return
          let milestone = Math.floor((state.percent + 0.0001) / petStep) * petStep
          if (state.percent >= 99.5) milestone = 100
          if (!milestone || milestone <= state.lastMilestone) return
          const root = articleRef.current
          const scroller = root?.closest('.rlw-main')
          if (!root || !scroller) return
          const above = collectReadAbove(root, scroller)
          if (!above.text.trim()) return
          state.lastMilestone = milestone
          const seq = ++petRequestSeqRef.current
          const controller = new AbortController()
          petAbortRef.current = controller
          petQuestionPendingRef.current = true
          const stale = () => stopped || seq !== petRequestSeqRef.current || currentChapterIdRef.current !== chapter.id
          try {
            const data = await api('/pet/question', {
              method: 'POST',
              signal: controller.signal,
              body: JSON.stringify({
                chapterId: chapter.id,
                percent: Math.round(state.percent),
                readText: above.text,
              }),
            })
            if (stale()) return
            const question = {
              kind: 'progress',
              text: data?.question || petFallbackQuestion(milestone),
              percent: Number.isFinite(Number(data?.progress)) ? Number(data.progress) : milestone,
              chapterId: chapter.id,
              sectionId: above.blockId || undefined,
            }
            if (petBusyRef.current || document.visibilityState !== 'visible') {
              petQueuedQuestionRef.current = question
            } else {
              setPetAutoQuestion(question)
              setPetBubble(true)
            }
          } catch (error) {
            if (stale()) return
            const question = {
              kind: 'progress',
              text: petFallbackQuestion(milestone),
              percent: milestone,
              chapterId: chapter.id,
              sectionId: above.blockId || undefined,
            }
            if (petBusyRef.current || document.visibilityState !== 'visible') {
              petQueuedQuestionRef.current = question
            } else {
              setPetAutoQuestion(question)
              setPetBubble(true)
            }
          } finally {
            if (petAbortRef.current === controller) petAbortRef.current = null
            if (seq === petRequestSeqRef.current) petQuestionPendingRef.current = false
          }
        }
        const timer = setInterval(() => { tick().catch(() => {}) }, 4000)
        return () => {
          stopped = true
          clearInterval(timer)
          petRequestSeqRef.current += 1
          petQuestionPendingRef.current = false
          petAbortRef.current?.abort()
          petAbortRef.current = null
        }
      }, [mode, chapter?.id, petStep])

      React.useEffect(() => {
        if (!petAnim) return
        const timer = setTimeout(() => setPetAnim(''), 900)
        return () => clearTimeout(timer)
      }, [petAnim, petAnimNonce])

      React.useEffect(() => {
        if (!petQuip) return
        const timer = setTimeout(() => setPetQuip(''), 3000)
        return () => clearTimeout(timer)
      }, [petQuip, petQuipNonce])

      React.useEffect(() => {
        if (!notice) return
        const timer = setTimeout(() => setNotice(''), 4800)
        return () => clearTimeout(timer)
      }, [notice])

      React.useEffect(() => {
        if (!justFinishedChapter) return
        const timer = setTimeout(() => setJustFinishedChapter(''), 1800)
        return () => clearTimeout(timer)
      }, [justFinishedChapter])

      async function save() {
        if (!page) return
        setLoading(true)
        setError('')
        try {
          const data = await api('/wiki/page', {
            method: 'POST',
            body: JSON.stringify({
              slug: page.slug,
              content: draft,
              reason: 'ui-edit',
              allowHumanEdit: true,
            }),
          })
          setPage(data.page)
          setDraft(data.page.content)
          setEditing(false)
          setNotice('已保存；写入前快照已留')
          await refresh()
        } catch (e) {
          setError(e.message)
        } finally {
          setLoading(false)
        }
      }

      async function undo() {
        if (!page) return
        setLoading(true)
        setError('')
        try {
          const data = await api('/wiki/restore', {
            method: 'POST',
            body: JSON.stringify({ slug: page.slug }),
          })
          setPage(data.page)
          setDraft(data.page.content)
          setEditing(false)
          setNotice('已恢复到上一版')
          await refresh()
        } catch (e) {
          setError(e.message)
        } finally {
          setLoading(false)
        }
      }

      async function runLint() {
        setLoading(true)
        setError('')
        try {
          const data = await api('/wiki/lint', { method: 'POST', body: '{}' })
          setLint(data)
          setNotice(data.issues && data.issues.length ? `检查到 ${data.issues.length} 个问题` : '没有发现问题')
        } catch (e) {
          setError(e.message)
        } finally {
          setLoading(false)
        }
      }

      async function deletePage() {
        if (!page || !window.confirm(`删除页面「${page.title || page.slug}」？`)) return
        setLoading(true)
        setError('')
        try {
          await api('/wiki/delete', { method: 'POST', body: JSON.stringify({ slug: page.slug }) })
          setPage(null)
          setSlug('')
          setNotice('页面已删除')
          await refresh()
        } catch (e) {
          setError(e.message)
        } finally {
          setLoading(false)
        }
      }

      async function createPage() {
        const cleanSlug = newSlug.trim().toLowerCase()
        const title = newTitle.trim() || cleanSlug
        if (!/^[a-z0-9][a-z0-9-]*$/.test(cleanSlug)) {
          setError('slug 只能用小写字母、数字、连字符')
          return
        }
        const content = `# ${title}\n\n> 一句话：\n\n## 它解决什么问题\n\n\n## 关键机制\n\n\n## 我的理解\n\n<!-- 这一节只写你自己的话 -->\n\n## 还没想通\n\n\n## 来源\n\n`
        setLoading(true)
        setError('')
        try {
          const data = await api('/wiki/page', {
            method: 'POST',
            body: JSON.stringify({
              slug: cleanSlug,
              content,
              reason: 'create',
              allowHumanEdit: true,
            }),
          })
          setPage(data.page)
          setSlug(cleanSlug)
          setDraft(data.page.content)
          setCreating(false)
          setNewSlug('')
          setNewTitle('')
          setNotice('页面已创建')
          await refresh()
        } catch (e) {
          setError(e.message)
        } finally {
          setLoading(false)
        }
      }

      async function addReview() {
        if (!page) return
        const points = rvPoints.split(/[,，\n]/).map((v) => v.trim()).filter(Boolean)
        const sources = rvSources.split(/[,，\n]/).map((v) => v.trim()).filter(Boolean)
        if (!rvQuestion.trim() || points.length < 2 || sources.length < 1) {
          setError('回顾卡需要：问题、至少 2 个期望要点、至少 1 个来源块')
          return
        }
        setLoading(true)
        setError('')
        try {
          await api('/review/add', {
            method: 'POST',
            body: JSON.stringify({
              items: [{
                pageSlug: page.slug,
                question: rvQuestion.trim(),
                expectedPoints: points,
                sourceBlockIds: sources,
                reason: rvReason.trim() || '手动添加',
                dueAt: Date.now(),
              }],
            }),
          })
          setAddingReview(false)
          setRvQuestion('')
          setRvPoints('')
          setRvSources('')
          setRvReason('')
          setNotice('已加一张回顾卡，点右上「回顾」即可作答')
          await refresh()
        } catch (e) {
          setError(e.message)
        } finally {
          setLoading(false)
        }
      }

      async function startReview() {
        setReviewOpen(true)
        setReviewDone(false)
        setReviewIndex(0)
        setAnswer('')
        setError('')
        try {
          const data = await api('/review/due?limit=3')
          setReviewItems(data.items || [])
          if (!data.items || !data.items.length) setReviewDone(true)
        } catch (e) {
          setError(e.message)
        }
      }

      async function grade(value) {
        const item = reviewItems[reviewIndex]
        if (!item) return
        try {
          await api('/review/grade', {
            method: 'POST',
            body: JSON.stringify({ itemId: item.id, grade: value, answer }),
          })
          const next = reviewIndex + 1
          if (next >= reviewItems.length) {
            setReviewDone(true)
          } else {
            setReviewIndex(next)
            setAnswer('')
          }
          setNotice('回顾已记录，下次时间已更新')
          await refresh()
        } catch (e) {
          setError(e.message)
        }
      }

      const current = reviewItems[reviewIndex]
      const due = status ? status.due : 0
      const pageCount = pages.length
      const noteCount = status?.reviews?.notes || 0
      const latestNote = status?.recentNotes?.[0] || null
      const latestNoteChapterIndex = latestNote ? chapters.findIndex((item) => item.id === latestNote.chapterId) : -1
      const latestPage = pages[0] || null
      const personalSummary = [noteCount ? `${noteCount} 条边注` : null, pageCount ? `${pageCount} 页 Wiki` : null].filter(Boolean).join(' · ') || '还空着，等你写一句'
      const filteredPages = pageQuery.trim()
        ? pages.filter((item) => `${item.title} ${item.summary} ${item.slug}`.toLowerCase().includes(pageQuery.trim().toLowerCase()))
        : pages
      const readCount = chapters.filter((item) => item.read).length
      const pagesByChapter = {}
      for (const node of (tree?.nodes || [])) {
        if (node.kind !== 'page') continue
        for (const id of (node.chapters || [])) pagesByChapter[id] = (pagesByChapter[id] || 0) + 1
      }
      const chapterCoins = chapters.map((item) => ({
        id: item.id,
        lights: [Boolean(item.read), (item.notes || 0) > 0, (pagesByChapter[item.id] || 0) > 0],
      }))
      const totalCoins = chapters.length * 3
      const coinsLit = chapterCoins.reduce((sum, item) => sum + item.lights.filter(Boolean).length, 0)
      const currentChapterMeta = chapters.find((item) => item.id === chapter?.id)
      const chapterRead = Boolean(currentChapterMeta?.read)
      const chapterPageCount = chapter ? (pagesByChapter[chapter.id] || 0) : 0
      const chapterOrder = chapter ? chapters.findIndex((item) => item.id === chapter.id) : -1
      const nextChapterForEnd = chapter
        ? (chapters.slice(chapterOrder + 1).find((item) => !item.read) || chapters.find((item) => !item.read) || null)
        : null
      const rememberedChapter = chapters.find((item) => item.id === lastChapterId) || null
      const nextChapter = (rememberedChapter && !rememberedChapter.read)
        ? rememberedChapter
        : chapters.find((item) => !item.read) || rememberedChapter || chapters.find((item) => item.id === chapterId) || chapters[0] || null
      const ticketChapter = nextChapter
      const ticketIndex = ticketChapter ? chapters.findIndex((item) => item.id === ticketChapter.id) : -1
      const mapCompact = panelWidth > 0 && panelWidth < 940
      const hideMargins = panelWidth > 0 && panelWidth < 1080
      const narrow = panelWidth > 0 && panelWidth < 760
      const petAnimMeta = PET_ACTIONS.find((item) => item.id === petAnim)
      const chapterView = React.useMemo(() => {
        if (!chapter?.html) return { html: '', refs: [] }
        return extractChapterReferences(stripFirstHeading(chapter.html))
      }, [chapter?.id, chapter?.html])

      function renderNoteCard(note) {
        return h('article', {
          key: note.id,
          className: `rlw-note-card${activeNoteId === note.id ? ' is-active' : ''}${noteTops[note.id] !== undefined ? ' is-placed' : ''}`,
          'data-note-id': note.id,
          style: { '--rlw-note-top': `${noteTops[note.id] || 0}px` },
        },
          h('span', { className: 'rlw-note-mark', 'aria-hidden': true }, h(Icon, { name: 'note', size: 13 })),
          h('div', { className: 'rlw-note-body' }, note.body),
          h('footer', { className: 'rlw-note-foot' },
            h('span', null, note.sectionId === 'pet' || String(note.body || '').startsWith('小梯问：') ? '小梯的提问' : '页边注'),
            chapterEditing ? null : h('button', {
              type: 'button',
              className: 'rlw-note-delete',
              onClick: (event) => { event.stopPropagation(); deleteNote(note.id) },
              title: '删除这条边注',
              'aria-label': '删除这条边注',
            }, h(Icon, { name: 'trash', size: 13 })),
          ),
        )
      }

      return h('div', {
        ref: rootRef,
        className: `rlw${mapCompact ? ' rlw-compact' : ''}${hideMargins ? ' rlw-nomargin' : ''}${narrow ? ' rlw-narrow' : ''}${mapOpen ? ' rlw-map-open' : ''}`,
      },
        styleTag(),
        h('header', { className: 'rlw-head' },
          h('button', {
            type: 'button',
            className: 'rlw-brand',
            onClick: () => { setMode('home'); setMapOpen(false) },
            title: '回到总览',
          },
            h('span', { className: 'rlw-logo' }, h(Icon, { name: 'book', size: 21 })),
            h('span', { className: 'rlw-brand-text' }, h('b', null, 'RL 学习工作台'), h('small', null, 'LLM 强化学习')),
          ),
          h('nav', { className: 'rlw-tabs', 'aria-label': '工作台视图' },
            h('button', { type: 'button', className: `rlw-tab ${mode === 'home' ? 'on' : ''}`, onClick: () => { setMode('home'); setMapOpen(false) }, 'aria-label': '总览', title: '总览', 'aria-current': mode === 'home' ? 'page' : undefined }, h(Icon, { name: 'home', size: 16 }), h('span', null, '总览')),
            h('button', { type: 'button', className: `rlw-tab ${mode === 'reader' ? 'on' : ''}`, onClick: () => { setMode('reader'); setMapOpen(false) }, 'aria-label': '阅读', title: '阅读', 'aria-current': mode === 'reader' ? 'page' : undefined }, h(Icon, { name: 'reader', size: 16 }), h('span', null, '阅读')),
            h('button', { type: 'button', className: `rlw-tab ${mode === 'tree' ? 'on' : ''}`, onClick: () => { setMode('tree'); setMapOpen(false) }, 'aria-label': '知识树', title: '知识树', 'aria-current': mode === 'tree' ? 'page' : undefined }, h(Icon, { name: 'tree', size: 16 }), h('span', null, '知识树')),
            h('button', { type: 'button', className: `rlw-tab ${mode === 'wiki' ? 'on' : ''}`, onClick: () => { setMode('wiki'); setMapOpen(false) }, 'aria-label': 'Wiki', title: 'Wiki', 'aria-current': mode === 'wiki' ? 'page' : undefined }, h(Icon, { name: 'wiki', size: 16 }), h('span', null, 'Wiki')),
          ),
          h('div', { className: 'rlw-spacer' }),
          h('div', { className: 'rlw-head-right' },
            h('button', {
              type: 'button',
              className: 'rlw-icon-btn rlw-map-toggle',
              onClick: () => setMapOpen((open) => !open),
              title: mapOpen ? '收起路线图' : '打开路线图',
              'aria-label': mapOpen ? '收起路线图' : '打开路线图',
              'aria-expanded': mapOpen,
            }, h(Icon, { name: 'map', size: 20 })),
            mapCompact ? h('span', { className: 'rlw-coin-chip', title: `已点亮 ${coinsLit}/${totalCoins} 枚金币` },
              h(CoinIcon, { lit: true, size: 18 }),
              h('b', null, coinsLit),
              h('span', null, `/ ${totalCoins}`),
            ) : null,
            h('button', {
              type: 'button',
              className: 'rlw-icon-btn',
              onClick: refresh,
              disabled: loading,
              title: '刷新',
              'aria-label': '刷新',
            }, h(Icon, { name: 'refresh', size: 18, className: loading ? 'rlw-spin' : undefined })),
            due > 0
              ? h('button', { type: 'button', className: 'rlw-btn review has-due', onClick: startReview },
                  h(Icon, { name: 'spark', size: 16 }),
                  h('span', null, '回顾'),
                  h('span', { className: 'rlw-due-badge' }, String(due)),
                )
              : h('button', { type: 'button', className: 'rlw-review-quiet', onClick: startReview },
                  h(Icon, { name: 'spark', size: 15 }),
                  h('span', null, '回顾'),
                ),
          ),
        ),
        error || notice ? h('div', { className: 'rlw-toasts' },
          error ? h('div', { className: 'rlw-toast is-error', role: 'alert' },
            h('span', null, error),
            h('button', { type: 'button', className: 'rlw-toast-close', onClick: () => setError(''), 'aria-label': '关闭提示' }, h(Icon, { name: 'close', size: 14 })),
          ) : null,
          notice ? h('div', { className: 'rlw-toast', role: 'status' },
            h('span', null, notice),
            h('button', { type: 'button', className: 'rlw-toast-close', onClick: () => setNotice(''), 'aria-label': '关闭提示' }, h(Icon, { name: 'close', size: 14 })),
          ) : null,
        ) : null,
        h('div', { className: 'rlw-body' },
          h(CourseMap, {
            chapters,
            chapterId,
            chapterCoins,
            pagesByChapter,
            coinsLit,
            totalCoins,
            readCount,
            compact: mapCompact,
            open: mapOpen,
            onChapter: pickChapter,
            onHome: () => { setMode('home'); setMapOpen(false) },
            onTree: () => { setMode('tree'); setMapOpen(false) },
          }),
          h('button', {
            type: 'button',
            className: `rlw-map-scrim${mapOpen ? ' is-open' : ''}`,
            onClick: () => setMapOpen(false),
            'aria-label': '收起路线图',
            tabIndex: mapOpen ? 0 : -1,
          }),
          h('div', { className: 'rlw-stage' },
            h('div', { className: 'rlw-view', style: { display: mode === 'home' ? 'flex' : 'none' } },
              h('main', { className: 'rlw-main rlw-home' },
                h('div', { className: 'rlw-home-inner' },
                  due > 0 ? h('section', { className: 'rlw-due-banner' },
                    h('span', { className: 'rlw-due-icon' }, h(Icon, { name: 'spark', size: 18 })),
                    h('div', { className: 'rlw-due-text' },
                      h('b', null, `今天有 ${due} 张卡到期`),
                      h('span', null, '先做几道回顾，再继续读，记忆会更牢一点。'),
                    ),
                    h('button', { type: 'button', className: 'rlw-btn primary', onClick: startReview }, '先去回顾'),
                  ) : null,
                  h('section', { className: 'rlw-hero' },
                    h('div', { className: 'rlw-hero-copy' },
                      h('div', { className: 'rlw-eyebrow' }, 'LLM RL · 远征手账'),
                      h('h1', null, '把强化学习，', h('br'), '读成自己的地图。'),
                      h('p', { className: 'rlw-hero-lede' }, '一边读，一边把问题写在页边，把概念收进 Wiki；再让小梯陪你回头看一眼。'),
                      h('div', { className: 'rlw-hero-actions' },
                        h('button', { type: 'button', className: 'rlw-btn', onClick: () => setMode('tree') }, h(Icon, { name: 'tree', size: 15 }), '逛逛知识树'),
                      ),
                      h('div', { className: 'rlw-hero-progress' },
                        h('div', { className: 'rlw-hero-progress-head' },
                          h('span', null, '学习进度'),
                          h('span', null, `${readCount}/${chapters.length} 章已读`),
                        ),
                        h('div', { className: 'rlw-progress-line', 'aria-hidden': true },
                          h('span', { style: { width: `${chapters.length ? Math.round((readCount / chapters.length) * 100) : 0}%` } }),
                        ),
                        h('span', { className: 'rlw-hero-whisper' }, '一小节一小节走，地图会自己长出来。'),
                      ),
                    ),
                    ticketChapter ? h('button', { type: 'button', className: 'rlw-ticket', onClick: continueReading },
                      h('span', { className: 'rlw-ticket-top' },
                        h('span', null, ticketChapter.read ? '回头读' : '下一站'),
                        h('span', { className: 'rlw-ticket-stamp' }, h(CoinIcon, { lit: true, size: 15 })),
                      ),
                      h('span', { className: 'rlw-ticket-no' }, `CH ${String(ticketIndex + 1).padStart(2, '0')}`),
                      h('strong', { className: 'rlw-ticket-title' }, chapterShortTitle(ticketChapter.title)),
                      h('span', { className: 'rlw-ticket-meta' }, `${ticketChapter.sections ? `${ticketChapter.sections} 节 · ` : ''}${ticketChapter.hours || '—'}h · ${ticketChapter.read ? '已读' : '未读'} · ${ticketChapter.notes || 0} 条边注`),
                      h('span', { className: 'rlw-ticket-perf', 'aria-hidden': true }),
                      h('span', { className: 'rlw-ticket-cta' }, ticketChapter.read ? '再读一遍' : '先读一节', h(Icon, { name: 'arrow', size: 14 })),
                    ) : null,
                  ),
                  h('section', { className: 'rlw-pouch', 'aria-label': '我的行囊' },
                    h('div', { className: 'rlw-pouch-head' },
                      h('div', { className: 'rlw-pouch-heading' },
                        h('span', { className: 'rlw-pouch-title' }, '我的行囊'),
                        h('span', { className: 'rlw-pouch-hint' }, '路上带回来的东西'),
                      ),
                      h('span', { className: 'rlw-pouch-summary' }, personalSummary),
                    ),
                    h('div', { className: 'rlw-pouch-grid' },
                      latestNote
                        ? h('button', {
                            type: 'button',
                            className: 'rlw-pouch-card',
                            title: '回到这一章',
                            onClick: () => pickChapter(latestNote.chapterId),
                          },
                            h('span', { className: 'rlw-pouch-card-kicker' }, h(Icon, { name: 'note', size: 14 }), '最近一条边注'),
                            h('strong', { className: 'rlw-pouch-card-body' }, latestNote.body),
                            h('span', { className: 'rlw-pouch-card-meta' },
                              latestNoteChapterIndex >= 0 ? `第 ${latestNoteChapterIndex + 1} 章 · 你留下的` : '你留下的',
                            ),
                          )
                        : h('button', {
                            type: 'button',
                            className: 'rlw-pouch-card is-empty',
                            onClick: continueReading,
                            disabled: chapters.length === 0,
                          },
                            h('span', { className: 'rlw-pouch-card-kicker' }, h(Icon, { name: 'note', size: 14 }), '最近一条边注'),
                            h('strong', { className: 'rlw-pouch-card-body' }, '还没有便签。读的时候顺手留一句，它就长在这里。'),
                            h('span', { className: 'rlw-pouch-card-meta' }, '去留第一句 →'),
                          ),
                      latestPage
                        ? h('button', {
                            type: 'button',
                            className: 'rlw-pouch-card',
                            title: '打开这一页 Wiki',
                            onClick: () => openWikiPage(latestPage.slug),
                          },
                            h('span', { className: 'rlw-pouch-card-kicker' }, h(Icon, { name: 'wiki', size: 14 }), 'Wiki 里的一页'),
                            h('strong', { className: 'rlw-pouch-card-body' }, latestPage.title || latestPage.slug),
                            h('span', { className: 'rlw-pouch-card-meta' }, latestPage.summary || '还没有摘要。'),
                          )
                        : h('button', {
                            type: 'button',
                            className: 'rlw-pouch-card is-empty',
                            onClick: () => setMode('wiki'),
                          },
                            h('span', { className: 'rlw-pouch-card-kicker' }, h(Icon, { name: 'wiki', size: 14 }), 'Wiki 里的一页'),
                            h('strong', { className: 'rlw-pouch-card-body' }, 'Wiki 还空着。读完一章，点「整理本章」，它就有第一页。'),
                            h('span', { className: 'rlw-pouch-card-meta' }, '去 Wiki →'),
                          ),
                    ),
                  ),
                  h('section', { className: 'rlw-section' },
                    h('div', { className: 'rlw-section-head' },
                      h('div', null, h('h2', null, '沿途章节'), h('p', null, '每一章都在左侧路线上。读完一章，落下一枚金币。')),
                      h('button', { type: 'button', className: 'rlw-link', onClick: () => setMode('reader') }, '进入阅读', h(Icon, { name: 'arrow', size: 13 })),
                    ),
                    chapters.length === 0
                      ? h('div', { className: 'rlw-empty-paper' }, '还没有找到章节内容。')
                      : h('div', { className: 'rlw-level-grid' },
                        chapters.map((item, index) => {
                          const coins = chapterCoins.find((entry) => entry.id === item.id)?.lights || []
                          return h('button', {
                            key: item.id,
                            type: 'button',
                            className: 'rlw-level',
                            onClick: () => pickChapter(item.id),
                          },
                            h('span', { className: 'rlw-level-num' }, String(index + 1).padStart(2, '0')),
                            h('span', { className: 'rlw-level-body' },
                              h('span', { className: 'rlw-level-kicker' }, `第 ${index + 1} 章 · ${item.sections ? `${item.sections} 节` : `${item.hours || '—'}h`}`),
                              h('strong', null, chapterShortTitle(item.title)),
                              h('span', { className: 'rlw-level-meta' }, `${item.read ? '已读' : '未读'} · ${item.notes || 0} 条边注`),
                              h('span', { className: 'rlw-level-coins' }, coins.map((lit, coinIndex) => h(CoinIcon, { key: coinIndex, lit, size: 14 }))),
                            ),
                            h(Icon, { name: 'arrow', size: 18, className: 'rlw-level-arrow' }),
                          )
                        }),
                      ),
                  ),
                  pageCount > 0 ? h('section', { className: 'rlw-section' },
                    h('div', { className: 'rlw-section-head' },
                      h('div', null, h('h2', null, 'Wiki 页面'), h('p', null, '把一章读过的内容，整理成以后能查的概念页。')),
                      h('button', { type: 'button', className: 'rlw-link', onClick: () => setMode('wiki') }, '打开 Wiki', h(Icon, { name: 'arrow', size: 13 })),
                    ),
                    h('div', { className: 'rlw-wiki-grid' },
                      pages.slice(0, 4).map((item) => h('button', {
                        key: item.slug,
                        type: 'button',
                        className: 'rlw-wiki-card',
                        onClick: () => openWikiPage(item.slug),
                      },
                        h('span', { className: 'rlw-wiki-card-type' }, item.type === 'chapter' ? '章节' : '概念'),
                        h('strong', null, item.title || item.slug),
                        h('span', { className: 'rlw-wiki-card-sum' }, item.summary || '还没有摘要。'),
                        h('small', null, `${item.sources || 0} 处来源`),
                      )),
                    ),
                  ) : null,
                ),
              ),
            ),

            h('div', { className: 'rlw-view', style: { display: mode === 'tree' ? 'flex' : 'none' } },
              h('main', { className: 'rlw-main rlw-tree-wrap' },
                h('section', { className: 'rlw-page-head' },
                  h('div', { className: 'rlw-eyebrow' }, '知识地图'),
                  h('h1', null, '你的知识树'),
                  h('p', null, '每个章节长出它整理出的概念页；点概念进 Wiki，点章节回阅读。'),
                ),
                !tree
                  ? h('p', { className: 'rlw-meta' }, '加载中…')
                  : h('div', { className: 'rlw-tree' },
                    h('div', { className: 'rlw-tree-root' },
                      h('span', { className: 'rlw-tree-root-icon' }, h(Icon, { name: 'tree', size: 20 })),
                      h('div', null, h('b', null, tree.root), h('span', null, `${tree.nodes.length - 1} 个节点`)),
                    ),
                    h('div', { className: 'rlw-tree-branches' },
                      tree.nodes.filter((node) => node.kind === 'chapter').map((item) => {
                        const branchPages = tree.nodes.filter((node) => node.kind === 'page' && node.chapters && node.chapters.includes(item.chapterId))
                        return h('div', { className: 'rlw-tree-branch', key: item.id },
                          h('button', {
                            type: 'button',
                            className: 'rlw-tree-chapter',
                            onClick: () => pickChapter(item.chapterId),
                          },
                            h('span', { className: 'rlw-tree-ch-num' }, item.chapterId.replace('ch', 'CH ')),
                            h('span', { className: 'rlw-tree-ch-title' }, item.title),
                            h('span', { className: 'rlw-tree-ch-meta' }, `${item.read ? '已读' : '未读'} · ${item.notes} 边注${item.edited ? ' · 已编辑' : ''}`),
                            h(Icon, { name: 'chevron', size: 16 }),
                          ),
                          h('div', { className: 'rlw-tree-pages' },
                            branchPages.length === 0
                              ? h('span', { className: 'rlw-tree-empty' }, '还没有整理出的概念页')
                              : branchPages.map((page) => h('button', {
                                  key: page.id,
                                  type: 'button',
                                  className: 'rlw-tree-page',
                                  onClick: () => openWikiPage(page.slug),
                                },
                                  h('b', null, page.title),
                                  h('span', null, page.summary || ''),
                                  h('em', null, `${page.sources || 0} 来源`),
                                )),
                          ),
                        )
                      }),
                      (() => {
                        const unassigned = tree.nodes.filter((node) => node.kind === 'page' && (!node.chapters || node.chapters.length === 0))
                        if (!unassigned.length) return null
                        return h('div', { className: 'rlw-tree-branch' },
                          h('div', { className: 'rlw-tree-unassigned' }, '未归类'),
                          h('div', { className: 'rlw-tree-pages' }, unassigned.map((page) => h('button', {
                            key: page.id,
                            type: 'button',
                            className: 'rlw-tree-page',
                            onClick: () => openWikiPage(page.slug),
                          }, h('b', null, page.title), h('em', null, `${page.sources || 0} 来源`)))),
                        )
                      })(),
                    ),
                  ),
              ),
            ),

            h('div', { className: 'rlw-view rlw-wiki-view', style: { display: mode === 'wiki' ? 'flex' : 'none' } },
              h('aside', { className: 'rlw-list' },
                h('div', { className: 'rlw-list-head' },
                  h('div', null,
                    h('span', { className: 'rlw-list-kicker' }, 'PAGES'),
                    h('strong', null, 'Wiki 页面'),
                  ),
                  h('button', { type: 'button', className: 'rlw-link', onClick: () => setCreating(!creating) }, creating ? '取消' : '＋ 新建'),
                ),
                h('input', {
                  className: 'rlw-search',
                  value: pageQuery,
                  onChange: (e) => setPageQuery(e.target.value),
                  placeholder: '搜标题 / 摘要 / slug',
                  'aria-label': '搜索 Wiki 页面',
                }),
                creating ? h('div', { className: 'rlw-create' },
                  h('input', { value: newSlug, onChange: (e) => setNewSlug(e.target.value), placeholder: 'slug，如 policy-gradient', 'aria-label': '页面 slug' }),
                  h('input', { value: newTitle, onChange: (e) => setNewTitle(e.target.value), placeholder: '标题，如 策略梯度', 'aria-label': '页面标题' }),
                  h('button', { type: 'button', className: 'rlw-btn primary', onClick: createPage }, '创建'),
                ) : null,
                h('div', { className: 'rlw-list-scroll' },
                  filteredPages.length === 0 ? h('div', { className: 'rlw-empty-mini' }, pages.length ? '没有匹配的页面。' : '还没有 Wiki 页。点「＋ 新建」，或先读一章。') : null,
                  filteredPages.map((item) => h('button', {
                    key: item.slug,
                    type: 'button',
                    className: `rlw-item ${item.slug === slug ? 'on' : ''}`,
                    onClick: () => setSlug(item.slug),
                  },
                    h('span', { className: 'rlw-item-title' }, item.title || item.slug),
                    h('span', { className: 'rlw-item-sum' }, item.summary || ''),
                    h('span', { className: 'rlw-item-meta' }, item.type === 'chapter' ? '章节' : '概念', ' · ', `${item.sources} 来源`),
                  )),
                ),
                h('div', { className: 'rlw-list-foot' },
                  h('button', { type: 'button', className: 'rlw-link', onClick: runLint }, '检查一下'),
                ),
              ),
              h('main', { className: 'rlw-main' },
                lint ? h('div', { className: 'rlw-lint' },
                  h('b', null, `检查结果：${lint.issues.length} 个问题`),
                  lint.issues.length ? h('ul', null, lint.issues.map((issue, index) => h('li', { key: index }, `${issue.page}：${issue.message}`))) : h('p', null, '没有发现问题。'),
                  h('button', { type: 'button', className: 'rlw-link', onClick: () => setLint(null) }, '收起'),
                ) : null,
                !page ? h('div', { className: 'rlw-empty' },
                  h('span', { className: 'rlw-empty-icon' }, h(Icon, { name: 'wiki', size: 26 })),
                  h('h2', null, pages.length ? '选一页开始' : 'Wiki 还是空的'),
                  h('p', null, pages.length ? '左侧是已经整理出来的页面。' : '先读一章，再把这一章整理成 Wiki；V1 也可以直接新建一页。'),
                  h('button', { type: 'button', className: 'rlw-btn primary', onClick: () => setCreating(true) }, '新建第一页'),
                ) : h('article', { className: 'rlw-article' },
                  h('div', { className: 'rlw-doc-head' },
                    h('div', { className: 'rlw-eyebrow' }, page.type === 'chapter' ? 'CHAPTER · WIKI' : 'CONCEPT · WIKI'),
                    h('h1', null, page.title || page.slug),
                    h('div', { className: 'rlw-doc-meta' }, `${page.sources} 处来源 · ${page.slug}.md`),
                    h('div', { className: 'rlw-actions' },
                      editing
                        ? h(React.Fragment, null,
                            h('button', { type: 'button', className: 'rlw-btn primary', onClick: save, disabled: loading }, '保存'),
                            h('button', { type: 'button', className: 'rlw-btn', onClick: () => { setEditing(false); setDraft(page.content) } }, '取消'),
                          )
                        : h(React.Fragment, null,
                            h('button', { type: 'button', className: 'rlw-btn', onClick: () => setEditing(true) }, h(Icon, { name: 'pencil', size: 15 }), '编辑本页'),
                            h('button', { type: 'button', className: 'rlw-btn', onClick: undo }, '撤销上一版'),
                            h('button', { type: 'button', className: 'rlw-btn', onClick: () => setAddingReview(!addingReview) }, addingReview ? '取消回顾卡' : '＋ 回顾卡'),
                            h('button', { type: 'button', className: 'rlw-btn subtle-danger', onClick: deletePage }, h(Icon, { name: 'trash', size: 15 }), '删除'),
                          ),
                    ),
                  ),
                  addingReview ? h('div', { className: 'rlw-note-composer' },
                    h('div', { className: 'rlw-note-composer-head' },
                      h('b', null, '手动加一张回顾卡'),
                      h('span', null, 'V1；章末 ingest 后续替代'),
                    ),
                    h('input', { value: rvQuestion, onChange: (e) => setRvQuestion(e.target.value), placeholder: '问题，如：不看笔记，解释为什么……' }),
                    h('input', { value: rvPoints, onChange: (e) => setRvPoints(e.target.value), placeholder: '期望要点，用逗号分隔（至少 2 个）' }),
                    h('input', { value: rvSources, onChange: (e) => setRvSources(e.target.value), placeholder: '来源 block_id，用逗号分隔，如 ch01.3.2.p2' }),
                    h('input', { value: rvReason, onChange: (e) => setRvReason(e.target.value), placeholder: '为什么问这个（可选）' }),
                    h('button', { type: 'button', className: 'rlw-btn primary', onClick: addReview, disabled: loading }, '保存回顾卡'),
                  ) : null,
                  editing
                    ? h('textarea', {
                        className: 'rlw-editor',
                        value: draft,
                        onChange: (e) => setDraft(e.target.value),
                        spellCheck: false,
                      })
                    : h('div', { className: 'rlw-md' }, renderMarkdown(page.content)),
                ),
              ),
            ),

            h('div', { className: 'rlw-view rlw-reader-view', style: { display: mode === 'reader' ? 'flex' : 'none' } },
              h('main', { className: 'rlw-main' },
                chapter ? h('div', { className: 'rlw-reader-wrap', ref: readerWrapRef },
                  h('article', { className: 'rlw-article rlw-reading' },
                    h('div', { className: 'rlw-doc-head' },
                      h('div', { className: 'rlw-doc-topline' },
                        h('div', { className: 'rlw-eyebrow' }, 'CHAPTER · 阅读'),
                        h('span', { className: 'rlw-doc-pill' }, `${currentChapterMeta?.sections ? `${currentChapterMeta.sections} 节 · ` : ''}${chapter.hours || '—'}h`),
                      ),
                      h('h1', null, chapter.title),
                      h('div', { className: 'rlw-doc-meta' },
                        h('span', null, `${chapterNotes.length} 条页边批注`),
                        chapter.edited ? h(React.Fragment, null, h('span', { className: 'rlw-dot' }, '·'), h('span', null, '已编辑')) : null,
                      ),
                      h('div', { className: 'rlw-actions' },
                        chapterEditing
                          ? h(React.Fragment, null,
                              h('button', { type: 'button', className: 'rlw-btn primary', onClick: saveChapterEdit, disabled: loading }, '保存'),
                              h('button', { type: 'button', className: 'rlw-btn', onClick: cancelChapterEdit }, '取消'),
                              chapter.edited ? h('button', { type: 'button', className: 'rlw-btn', onClick: resetChapterEdit }, '恢复原文') : null,
                            )
                          : h(React.Fragment, null,
                              h('button', { type: 'button', className: 'rlw-btn', onClick: () => setNoteOpen(!noteOpen) }, h(Icon, { name: 'note', size: 15 }), noteOpen ? '收起' : '记一条'),
                              h('button', { type: 'button', className: 'rlw-btn', onClick: startChapterEdit }, h(Icon, { name: 'pencil', size: 15 }), '编辑页面'),
                              h('button', { type: 'button', className: 'rlw-btn primary', onClick: ingestChapter, disabled: ingesting }, h(Icon, { name: 'spark', size: 15 }), ingesting ? 'AI 整理中…' : '整理本章'),
                              chapter.edited ? h('button', { type: 'button', className: 'rlw-btn', onClick: resetChapterEdit }, '恢复原文') : null,
                            ),
                      ),
                    ),
                    h('div', {
                      className: 'rlw-read-progress',
                      role: 'progressbar',
                      'aria-label': `本章已读 ${readerProgress}%`,
                      'aria-valuemin': 0,
                      'aria-valuemax': 100,
                      'aria-valuenow': readerProgress,
                      title: `本章已读 ${readerProgress}%，每 ${petStep}% 小梯会来问一句`,
                    },
                      h('span', { className: 'rlw-read-progress-label' }, `已读 ${readerProgress}%`),
                      h('span', { className: 'rlw-read-progress-track' }, h('i', { style: { width: `${Math.min(100, Math.max(0, readerProgress))}%` } })),
                      h('span', { className: 'rlw-read-progress-hint' }, `每 ${petStep}% 小梯问一句`),
                    ),
                    ingestResult ? h('div', { className: 'rlw-reader-banner' }, h(Icon, { name: 'spark', size: 16 }), ingestResult) : null,
                    noteOpen && !chapterEditing ? h('div', { className: 'rlw-note-composer' },
                      h('div', { className: 'rlw-note-composer-head' },
                        h('b', null, '记一条页边注'),
                        h('span', null, '选一句原文，或者只写下此刻的想法。'),
                      ),
                      h('input', { value: noteSection, onChange: (e) => setNoteSection(e.target.value), placeholder: '小节，如 ch01.s3.2（可选）' }),
                      h('input', { value: noteQuote, onChange: (e) => setNoteQuote(e.target.value), placeholder: '引用原文（可选）' }),
                      h('textarea', { className: 'rlw-answer', value: noteBody, onChange: (e) => setNoteBody(e.target.value), placeholder: '写下你的想法……' }),
                      h('button', { type: 'button', className: 'rlw-btn primary', onClick: saveNote, disabled: loading || !noteBody.trim() }, '保存边注'),
                    ) : null,
                    chapterEditing ? h('div', { className: 'rlw-edit-banner' }, '编辑模式：文字可直接改；每块右上角 ↑ ↓ ＋ 删；公式块可改公式。') : null,
                    chapter.html
                      ? h('div', {
                          key: `${chapter.id}-${htmlNonce}-${chapterEditing ? 'edit' : 'view'}`,
                          ref: articleRef,
                          className: 'rlw-md rlw-html',
                          contentEditable: false,
                          onClick: handleArticleClick,
                          onMouseUp: handleArticleMouseUp,
                          onInput: () => { if (chapterEditing) editDirtyRef.current = true },
                          dangerouslySetInnerHTML: { __html: chapterView.html },
                        })
                      : h('div', {
                          key: `${chapter.id}-${htmlNonce}-${chapterEditing ? 'edit' : 'view'}`,
                          ref: articleRef,
                          className: 'rlw-md',
                          onClick: handleArticleClick,
                          onMouseUp: handleArticleMouseUp,
                          onInput: () => { if (chapterEditing) editDirtyRef.current = true },
                        }, renderMarkdown(cleanChapter(chapter.markdown))),
                    chapterEditing ? h('div', { className: 'rlw-add-block' },
                      h('button', { type: 'button', className: 'rlw-btn', 'aria-haspopup': 'menu', onClick: (event) => openAddMenuAtEnd(event.currentTarget) }, h(Icon, { name: 'plus', size: 14 }), '添加块'),
                      h('span', null, '段落 / 小标题 / 引用 / 代码'),
                    ) : null,
                    chapterView.refs.length ? h('section', { className: 'rlw-recommended', 'aria-labelledby': 'rlw-recommended-title' },
                      h('header', { className: 'rlw-recommended-head' },
                        h('div', { className: 'rlw-recommended-title' },
                          h('span', { className: 'rlw-recommended-icon' }, h(Icon, { name: 'book', size: 16 })),
                          h('span', { id: 'rlw-recommended-title' }, '推荐阅读'),
                        ),
                        h('span', { className: 'rlw-recommended-sub' }, `本章引用 ${chapterView.refs.length} 份`),
                      ),
                      h('div', { className: 'rlw-recommended-list' },
                        chapterView.refs.map((item) => h('button', {
                          key: `${item.type}:${item.id}`,
                          type: 'button',
                          className: 'rlw-recommended-item',
                          onClick: (event) => openReferenceSheet(item, event),
                          'aria-label': `${item.title}，在页内打开`,
                        },
                          h('span', { className: 'rlw-recommended-kind' }, item.type === 'material' ? '讲义' : '外链'),
                          h('span', { className: 'rlw-recommended-copy' },
                            h('b', { className: 'rlw-recommended-name' }, item.title),
                            h('span', { className: 'rlw-recommended-code' }, item.type === 'material' ? item.code : item.href),
                          ),
                          item.count > 1 ? h('span', { className: 'rlw-recommended-count' }, `引 ${item.count} 处`) : null,
                          h('span', { className: 'rlw-recommended-arrow' }, h(Icon, { name: 'chevron', size: 14 })),
                        )),
                      ),
                    ) : null,
                    h('section', { className: 'rlw-inline-notes' },
                      h('h2', null, `页边批注 · ${chapterNotes.length}`),
                      chapterNotes.length === 0
                        ? h('p', { className: 'rlw-meta' }, '选中正文里的一句话，浮窗会直接出现在它旁边。')
                        : chapterNotes.map(renderNoteCard),
                    ),
                    !chapterEditing ? h('section', {
                      className: `rlw-finish${chapterRead ? ' is-done' : ''}${justFinishedChapter === chapter.id ? ' is-fresh' : ''}`,
                      'aria-label': '章节收尾',
                    },
                      h('div', { className: `rlw-finish-stamp${chapterRead ? ' is-stamped' : ''}`, 'aria-hidden': true },
                        h(CoinIcon, { lit: chapterRead, size: 34 }),
                        h('span', null, chapterRead ? '已收下' : '待盖章'),
                      ),
                      h('div', { className: 'rlw-finish-copy' },
                        h('span', { className: 'rlw-kicker' }, chapterRead ? '本章已收下' : '章节收尾'),
                        h('h2', null, chapterRead ? '这一章，收下了。' : '读到这里，把这一章收下。'),
                        h('p', null, chapterRead
                          ? `你留下了 ${chapterNotes.length} 条边注${chapterPageCount ? `、${chapterPageCount} 页 Wiki` : ''}。`
                          : '读完再点一下；金币只认走到这里的人。'),
                        chapterRead
                          ? h('div', { className: 'rlw-finish-actions' },
                              nextChapterForEnd
                                ? h('button', {
                                    type: 'button',
                                    className: 'rlw-btn primary',
                                    onClick: () => pickChapter(nextChapterForEnd.id),
                                  }, h(Icon, { name: 'arrow', size: 15 }), `下一站：${chapterShortTitle(nextChapterForEnd.title)}`)
                                : h('button', {
                                    type: 'button',
                                    className: 'rlw-btn primary',
                                    onClick: () => setMode('tree'),
                                  }, h(Icon, { name: 'tree', size: 15 }), '整条路线走完了，看看知识树'),
                              chapterPageCount
                                ? h('button', { type: 'button', className: 'rlw-btn', onClick: () => setMode('wiki') }, '打开 Wiki')
                                : h('button', { type: 'button', className: 'rlw-btn', onClick: ingestChapter, disabled: ingesting }, ingesting ? 'AI 整理中…' : '整理本章'),
                            )
                          : h('div', { className: 'rlw-finish-actions' },
                              h('button', {
                                type: 'button',
                                className: 'rlw-btn primary',
                                onClick: finishChapter,
                                disabled: loading,
                              }, '读完了，收下这一章'),
                              h('span', { className: 'rlw-finish-note' }, '一小节一小节来，也算数。'),
                            ),
                      ),
                    ) : null,
                  ),
                  h('aside', { className: 'rlw-margin', ref: marginRef, 'aria-label': '页边批注' },
                    chapterNotes.length === 0
                      ? h('div', { className: 'rlw-margin-empty' },
                          h('span', { className: 'rlw-margin-empty-icon' }, h(Icon, { name: 'note', size: 20 })),
                          h('b', null, '选中一句话'),
                          h('span', null, '浮窗会直接出现；写下的批注会停在这一段旁边。'),
                        )
                      : chapterNotes.map(renderNoteCard),
                  ),
                ) : h('div', { className: 'rlw-empty' },
                  h('span', { className: 'rlw-empty-icon' }, h(Icon, { name: chapterId ? 'refresh' : 'reader', size: 26, className: chapterId ? 'rlw-spin' : undefined })),
                  h('h2', null, chapterId ? '正在翻开这一章…' : '选一章开始'),
                  h('p', null, chapterId ? '正文和页边批注马上加载好。' : mapCompact ? '打开路线图，挑一站开始。' : '左侧是远征路线，挑一站开始。'),
                  mapCompact && !chapterId ? h('button', { type: 'button', className: 'rlw-btn primary', onClick: () => setMapOpen(true) }, '打开路线图') : null,
                ),
              ),
            ),
          ),
        ),
        blockMenu ? h('div', { className: 'rlw-block-menu-layer' },
          h('div', { className: 'rlw-block-menu-mask', onClick: () => {
            if (blockMenu.anchor && blockMenu.anchor.isConnected) blockMenu.anchor.focus({ preventScroll: true })
            setBlockMenu(null)
          } }),
          h('div', {
            className: 'rlw-block-menu',
            style: { left: blockMenu.x, top: blockMenu.y },
            role: 'menu',
            'aria-label': '选择要添加的块',
          },
            [
              ['p', '段落', '写一段正文'],
              ['h3', '小标题', '起一个小标题'],
              ['quote', '引用', '强调一段话'],
              ['code', '代码', '放一块代码'],
            ].map(([type, label, hint]) => h('button', {
              key: type,
              type: 'button',
              role: 'menuitem',
              className: 'rlw-block-menu-item',
              onClick: () => insertBlockAfter(blockMenu.after, type),
            }, h('b', null, label), h('span', null, hint))),
          ),
        ) : null,
        referenceSheet ? h('div', { className: 'rlw-ref-layer' },
          h('div', { className: 'rlw-ref-mask', onClick: () => setReferenceSheet(null) }),
          h('aside', { className: 'rlw-ref-sheet', role: 'dialog', 'aria-modal': 'true', 'aria-label': referenceSheet.title },
            h('header', { className: 'rlw-ref-head' },
              h('div', { className: 'rlw-ref-head-main' },
                h('span', { className: 'rlw-ref-kind' }, referenceSheet.type === 'material' ? '本地讲义' : '外部阅读'),
                h('b', null, referenceSheet.title),
                h('span', { className: 'rlw-ref-sub' }, referenceSheet.type === 'material' ? referenceSheet.code : referenceSheet.href),
              ),
              h('div', { className: 'rlw-ref-head-actions' },
                referenceSheet.type === 'external' ? h('a', {
                  className: 'rlw-ref-open',
                  href: referenceSheet.href,
                  target: '_blank',
                  rel: 'noopener noreferrer',
                  title: '外链无法内嵌时的兜底：在新的标签页打开',
                }, '新标签打开') : null,
                h('button', {
                  type: 'button',
                  className: 'rlw-modal-close',
                  onClick: () => setReferenceSheet(null),
                  'aria-label': '收起阅读抽屉',
                  title: '收起阅读抽屉',
                  autoFocus: true,
                }, h(Icon, { name: 'close', size: 18 })),
              ),
            ),
            h('div', { className: 'rlw-ref-body' },
              h('iframe', {
                key: `${referenceSheet.type}:${referenceSheet.id}`,
                className: 'rlw-ref-frame',
                title: referenceSheet.title,
                src: referenceSheet.type === 'material'
                  ? `/learning/api/material/file?id=${encodeURIComponent(referenceSheet.id)}`
                  : referenceSheet.href,
              }),
            ),
            h('footer', { className: 'rlw-ref-foot' }, referenceSheet.type === 'external'
              ? '外链是否可嵌入由站点决定；若这里空白，可点右上角「新标签打开」，或关掉抽屉回到正文。'
              : '看完点右上角 × 收起，正文还停在原处。'),
          ),
        ) : null,
        h(PetDock, {
          open: petBubble,
          question: petQuestion,
          answer: petAnswer,
          saving: petSaving,
          anim: petAnim,
          nonce: petAnimNonce,
          quip: petQuip,
          quipNonce: petQuipNonce,
          animLabel: petAnimMeta ? petAnimMeta.label : '',
          onTap: petTap,
          onClose: closePet,
          onNext: nextPetQuestion,
          onAnswerChange: (event) => setPetAnswer(event.target.value),
          onAnswerSubmit: (event) => { event.preventDefault(); savePetAnswer() },
          onReview: () => { setPetBubble(false); startReview() },
        }),
        selection ? h('section', {
          className: `rlw-note-pop${selection.below ? ' is-below' : ''}`,
          style: {
            left: `${selection.x}px`,
            top: `${selection.y}px`,
            width: `${selection.popWidth}px`,
            maxHeight: `${selection.below ? Math.max(180, Math.min(400, window.innerHeight - selection.y - 14)) : Math.max(200, Math.min(360, selection.y - 14))}px`,
            transform: selection.below ? 'translate(-50%, 0)' : 'translate(-50%, -100%)',
          },
          role: 'dialog',
          'aria-label': '给选中的文字写页边注',
        },
          h('div', { className: 'rlw-pop-head' },
            h('span', { className: 'rlw-pop-grip', 'aria-hidden': true }, h(Icon, { name: 'note', size: 14 })),
            h('div', { className: 'rlw-pop-tabs', role: 'tablist', 'aria-label': '批注方式' },
              h('button', { type: 'button', role: 'tab', 'aria-selected': selection.tab === 'note', className: `rlw-pop-tab${selection.tab === 'note' ? ' on' : ''}`, onClick: () => setSelection({ ...selection, tab: 'note' }) }, '写批注'),
              h('button', { type: 'button', role: 'tab', 'aria-selected': selection.tab === 'ask', className: `rlw-pop-tab${selection.tab === 'ask' ? ' on' : ''}`, onClick: () => setSelection({ ...selection, tab: 'ask' }) }, '问 AI'),
            ),
            h('button', { type: 'button', className: 'rlw-pop-close', onClick: () => setSelection(null), 'aria-label': '关闭浮窗' }, h(Icon, { name: 'close', size: 14 })),
          ),
          h('blockquote', { className: 'rlw-pop-quote' }, selection.quote),
          selection.tab === 'note'
            ? h('div', { className: 'rlw-pop-body' },
                h('textarea', {
                  className: 'rlw-pop-input',
                  rows: 3,
                  autoFocus: true,
                  value: selection.draft,
                  onChange: (event) => setSelection({ ...selection, draft: event.target.value }),
                  placeholder: '这句话为什么重要？写一句，它会停在正文旁边。',
                  onKeyDown: (event) => {
                    if ((event.metaKey || event.ctrlKey) && event.key === 'Enter' && selection.draft.trim()) saveSelectionNote()
                  },
                }),
                h('div', { className: 'rlw-pop-actions' },
                  h('span', { className: 'rlw-pop-hint' }, '⌘ / Ctrl + Enter 保存'),
                  h('button', { type: 'button', className: 'rlw-pop-primary', onClick: saveSelectionNote, disabled: selection.loading || !selection.draft.trim() }, selection.loading ? '保存中…' : '收进页边'),
                ),
              )
            : h('div', { className: 'rlw-pop-body' },
                h('textarea', {
                  className: 'rlw-pop-input',
                  rows: 2,
                  autoFocus: true,
                  value: selection.question,
                  onChange: (event) => setSelection({ ...selection, question: event.target.value }),
                  placeholder: '就这段问一个问题……',
                  onKeyDown: (event) => {
                    if ((event.metaKey || event.ctrlKey) && event.key === 'Enter' && selection.question.trim()) askSelection()
                  },
                }),
                h('div', { className: 'rlw-pop-actions' },
                  h('span', { className: 'rlw-pop-hint' }, selection.loading ? '正在读这一章…' : selection.answer ? '已基于本章回答' : '只基于本章回答'),
                  selection.answer ? h('button', { type: 'button', className: 'rlw-pop-secondary', onClick: saveSelectionAnswer, disabled: selection.loading }, '存进页边') : null,
                  h('button', { type: 'button', className: 'rlw-pop-primary', onClick: askSelection, disabled: selection.loading || !selection.question.trim() }, selection.loading ? '回答中…' : '问 AI'),
                ),
                selection.answer ? h('div', { className: 'rlw-pop-answer' }, renderMarkdown(selection.answer)) : null,
              ),
        ) : null,
        formulaEdit ? h('div', { className: 'rlw-modal-layer', role: 'dialog', 'aria-modal': 'true', 'aria-label': '编辑公式' },
          h('div', { className: 'rlw-modal-mask', onClick: () => setFormulaEdit(null) }),
          h('section', { className: 'rlw-modal' },
            h('header', { className: 'rlw-modal-head' },
              h('div', null, h('div', { className: 'rlw-kicker' }, '编辑公式'), h('b', null, 'MathML / TeX')),
              h('button', { type: 'button', className: 'rlw-modal-close', onClick: () => setFormulaEdit(null), 'aria-label': '关闭' }, h(Icon, { name: 'close', size: 18 })),
            ),
            h('div', { className: 'rlw-modal-body' },
              h('textarea', { className: 'rlw-formula-editor', value: formulaDraft, onChange: (e) => setFormulaDraft(e.target.value), spellCheck: false, placeholder: '用 TeX 写公式，如 \\frac{1}{N}\\sum_i x_i' }),
              h('div', { className: 'rlw-grade-row' },
                h('button', { type: 'button', className: 'rlw-btn', onClick: () => setFormulaEdit(null) }, '取消'),
                h('button', { type: 'button', className: 'rlw-btn primary', onClick: saveFormula, disabled: loading }, '渲染并替换'),
              ),
              h('div', { className: 'rlw-foot-note' }, '当前版本：服务端 Pandoc 渲染为 MathML；替换后点「保存」才写入覆盖层。'),
            ),
          ),
        ) : null,
        reviewOpen ? h('div', { className: 'rlw-modal-layer', role: 'dialog', 'aria-modal': 'true', 'aria-label': '今日回顾' },
          h('div', { className: 'rlw-modal-mask', onClick: () => setReviewOpen(false) }),
          h('section', { className: 'rlw-modal' },
            h('header', { className: 'rlw-modal-head' },
              h('div', { className: 'rlw-modal-title' },
                h('span', { className: 'rlw-modal-icon' }, h(Icon, { name: 'spark', size: 18 })),
                h('div', null, h('div', { className: 'rlw-kicker' }, '今日回顾'), h('b', null, reviewDone ? '这一组完成' : reviewItems.length ? `第 ${reviewIndex + 1} / ${reviewItems.length} 题` : '加载中…')),
              ),
              h('button', { type: 'button', className: 'rlw-modal-close', onClick: () => setReviewOpen(false), 'aria-label': '关闭' }, h(Icon, { name: 'close', size: 18 })),
            ),
            reviewDone
              ? h('div', { className: 'rlw-modal-body' },
                  h('h2', null, reviewItems.length ? '这一组答完了' : '今天没有到期的回顾'),
                  h('p', null, reviewItems.length ? '下次到期时间已经更新。做得好，去地图上看看新点亮的金币吧。' : '先去读一会儿；Wiki 会继续攒问题。'),
                  h('button', { type: 'button', className: 'rlw-btn primary', onClick: () => setReviewOpen(false) }, '好'),
                )
              : current ? h('div', { className: 'rlw-modal-body' },
                  h('div', { className: 'rlw-source' }, `来自 ${current.pageSlug} · ${current.sourceBlockIds.join(' · ')}`),
                  h('h2', { className: 'rlw-question' }, current.question),
                  current.reason ? h('div', { className: 'rlw-reason' }, '为什么问这个：', current.reason) : null,
                  h('textarea', {
                    className: 'rlw-answer',
                    value: answer,
                    onChange: (e) => setAnswer(e.target.value),
                    placeholder: '用自己的话写……不用完整，先说出因果。',
                  }),
                  h('div', { className: 'rlw-grade-row' },
                    h('button', { type: 'button', className: 'rlw-btn', onClick: () => grade(0) }, '没答上来'),
                    h('button', { type: 'button', className: 'rlw-btn', onClick: () => grade(3) }, '答了个大概'),
                    h('button', { type: 'button', className: 'rlw-btn primary', onClick: () => grade(5) }, '说清了'),
                  ),
                  h('div', { className: 'rlw-foot-note' }, '答案只用于安排下次复习；不给分，不公开。'),
                ) : h('div', { className: 'rlw-modal-body' }, '加载中…'),
          ),
        ) : null,
      )
    }


    function CourseMap(props) {
      const [hop, setHop] = React.useState(0)
      const chapters = props.chapters || []
      const active = chapters.find((item) => item.id === props.chapterId) || chapters[0]
      const activeId = active ? active.id : ''
      React.useEffect(() => { setHop((value) => value + 1) }, [activeId])
      const stops = [
        { id: '__start', kind: 'start', title: '起点', hint: '从这里出发' },
        ...chapters.map((item, index) => ({ id: item.id, kind: 'chapter', chapter: item, index })),
        {
          id: '__tree',
          kind: 'treasure',
          title: '知识宝箱',
          hint: Object.values(props.pagesByChapter || {}).reduce((sum, value) => sum + value, 0) > 0
            ? '打开你的知识树'
            : '读完章节后点亮',
        },
      ]
      const x = [33, 67]
      const yStart = 62
      const step = 150
      const height = 72 + (stops.length - 1) * step + 96
      const points = stops.map((stop, index) => ({
        ...stop,
        x: x[index % 2],
        y: yStart + index * step,
        lights: stop.kind === 'chapter'
          ? ((props.chapterCoins || []).find((entry) => entry.id === stop.id)?.lights || [])
          : [],
        done: stop.kind === 'start'
          ? true
          : stop.kind === 'treasure'
            ? chapters.length > 0 && chapters.every((item) => item.read)
            : Boolean(stop.chapter.read),
      }))
      let route = ''
      points.forEach((point, index) => {
        if (index === 0) route += `M ${point.x} ${point.y}`
        else {
          const prev = points[index - 1]
          const middle = (prev.y + point.y) / 2
          route += ` C ${prev.x} ${middle} ${point.x} ${middle} ${point.x} ${point.y}`
        }
      })
      const activePoint = activeId ? points.find((point) => point.id === activeId) : null
      const pageTotal = Object.values(props.pagesByChapter || {}).reduce((sum, value) => sum + value, 0)
      const noteTotal = chapters.reduce((sum, item) => sum + (item.notes || 0), 0)
      const personalParts = [noteTotal ? `${noteTotal} 条边注` : null, pageTotal ? `${pageTotal} 页 Wiki` : null].filter(Boolean)
      const personalSummary = personalParts.length ? `你的 ${personalParts.join(' · ')}` : '读完 · 边注 · 整理'
      return h('aside', {
        className: `rlw-map${props.open ? ' is-open' : ''}`,
        'aria-label': '远征路线',
      },
        h('div', { className: 'rlw-map-head' },
          h('div', null,
            h('span', { className: 'rlw-map-kicker' }, '我的路线'),
            h('h2', null, '远征路线'),
          ),
          h('span', { className: 'rlw-map-count' }, `${props.readCount}/${chapters.length} 章`),
        ),
        h('div', { className: 'rlw-map-summary' },
          h('span', { className: 'rlw-map-summary-main' },
            h(CoinIcon, { lit: true, size: 20 }),
            h('b', null, props.coinsLit),
            h('span', null, `/ ${props.totalCoins} 枚金币`),
          ),
          h('span', { className: 'rlw-map-summary-side' }, personalSummary),
        ),
        h('div', { className: 'rlw-map-scroll' },
          h('div', { className: 'rlw-map-track', style: { height: `${height}px` } },
            h('svg', {
              className: 'rlw-map-canvas',
              viewBox: `0 0 100 ${height}`,
              preserveAspectRatio: 'none',
              'aria-hidden': true,
            },
              h('path', { className: 'rlw-maze-wall', d: `M 7 22 V 40 H 16 M 93 70 V 90 H 84 M 6 ${height - 82} V ${height - 62} H 16 M 94 ${height - 178} V ${height - 152} H 84`, vectorEffect: 'non-scaling-stroke' }),
              h('path', { className: 'rlw-route-base', d: route, vectorEffect: 'non-scaling-stroke' }),
              h('path', { className: 'rlw-route-inner', d: route, pathLength: '100', vectorEffect: 'non-scaling-stroke' }),
              h('path', { className: 'rlw-route-dots', d: route, pathLength: '100', vectorEffect: 'non-scaling-stroke' }),
            ),
            activePoint ? h('div', {
              className: 'rlw-hop',
              style: { left: `calc(${activePoint.x}% + 25px)`, top: `${activePoint.y - 31}px` },
              'aria-hidden': true,
            }, h('span', { className: 'rlw-hop-inner', key: hop }, h(PetFace, { size: 34 }))) : null,
            points.map((point, index) => {
              const isCurrent = point.kind === 'chapter' && point.id === activeId
              const label = point.kind === 'chapter'
                ? point.chapter.title
                : point.kind === 'start' ? '课程起点' : '知识宝箱'
              return h('button', {
                key: point.id,
                type: 'button',
                className: `rlw-stop is-${point.kind}${point.done ? ' is-done' : ''}${isCurrent ? ' is-current' : ''}`,
                style: { left: `${point.x}%`, top: `${point.y}px` },
                onClick: () => {
                  if (point.kind === 'chapter') props.onChapter(point.id)
                  else if (point.kind === 'start') props.onHome()
                  else props.onTree()
                },
                'aria-label': `${label}${point.kind === 'chapter' ? `，${point.done ? '已读' : '未读'}，${point.lights.filter(Boolean).length} 枚金币已点亮` : ''}`,
                'aria-current': isCurrent ? 'step' : undefined,
                title: label,
              },
                h('span', { className: 'rlw-stop-node' },
                  point.kind === 'chapter'
                    ? h('span', { className: 'rlw-stop-number' }, String(index).padStart(2, '0'))
                    : h(Icon, { name: point.kind === 'start' ? 'flag' : 'chest', size: point.kind === 'start' ? 18 : 20 }),
                  point.kind === 'chapter' && point.done
                    ? h('span', { className: 'rlw-stop-check' }, h(Icon, { name: 'check', size: 10 }))
                    : null,
                ),
                h('span', { className: 'rlw-stop-label' },
                  h('span', { className: 'rlw-stop-kicker' },
                    point.kind === 'chapter' ? `第 ${point.index + 1} 章` : point.kind === 'start' ? '从这里出发' : '知识宝箱',
                  ),
                  h('b', null, point.kind === 'chapter' ? chapterShortTitle(point.chapter.title) : point.title),
                  point.kind === 'chapter'
                    ? h('span', { className: 'rlw-stop-coins' }, point.lights.map((lit, coinIndex) => h(CoinIcon, { key: coinIndex, lit, size: 12 })))
                    : h('span', { className: 'rlw-stop-hint' }, point.kind === 'treasure' ? (point.done ? '全部点亮，打开看看' : `${pageTotal} 页 Wiki`) : '先走第一站'),
                ),
              )
            }),
          ),
          h('div', { className: 'rlw-map-guide' },
            h('b', null, '金币从哪来？'),
            h('span', null, '读完一章、留下一道页边注、整理出一页 Wiki，各落一枚。金币不是分数，是走过的印记。'),
          ),
        ),
      )
    }

    function PetDock(props) {
      const open = Boolean(props.open)
      const question = props.question
      return h('div', { className: `rlw-pet ${open ? 'is-open' : ''}`, 'data-anim': props.anim || '' },
        h('span', { className: 'rlw-sr', role: 'status', 'aria-live': 'polite' }, props.animLabel ? `小梯${props.animLabel}` : ''),
        !open && props.quip ? h('div', { className: 'rlw-pet-quip', key: props.quipNonce, 'aria-hidden': true }, props.quip) : null,
        h('span', { className: 'rlw-sr', 'aria-live': 'polite', 'aria-atomic': 'true' }, open && question?.text ? `小梯问：${question.text}` : ''),
        open ? h('section', { className: 'rlw-pet-bubble', role: 'dialog', 'aria-label': '小梯的提问' },
          h('button', { type: 'button', className: 'rlw-pet-close', onClick: props.onClose, 'aria-label': '关掉这个问题' }, h(Icon, { name: 'close', size: 14 })),
          h('div', { className: 'rlw-pet-bubble-head' },
            h('span', { className: 'rlw-pet-bubble-name' }, '小梯来问一句'),
            h('span', { className: 'rlw-pet-bubble-tag' }, question?.kind === 'review'
              ? '到期回顾'
              : question?.kind === 'progress'
                ? `读到 ${Math.round(Number(question.percent) || 0)}%`
                : '想一想'),
          ),
          h('p', { className: 'rlw-pet-question' }, question?.text || ''),
          question?.kind === 'review'
            ? h('div', { className: 'rlw-pet-actions' },
                h('button', { type: 'button', className: 'rlw-pet-primary', onClick: props.onReview }, '去答这道题'),
                h('button', { type: 'button', className: 'rlw-pet-link', onClick: props.onNext }, '换一题'),
              )
            : h('form', { className: 'rlw-pet-form', onSubmit: props.onAnswerSubmit },
                h('input', {
                  className: 'rlw-pet-input',
                  value: props.answer,
                  onChange: props.onAnswerChange,
                  placeholder: '写一句，就一句。',
                  'aria-label': '回答小梯的问题',
                }),
                h('div', { className: 'rlw-pet-actions' },
                  h('button', { type: 'submit', className: 'rlw-pet-primary', disabled: props.saving || !String(props.answer || '').trim() }, props.saving ? '收好中…' : '收下'),
                  h('button', { type: 'button', className: 'rlw-pet-link', onClick: props.onNext }, '换一题'),
                ),
              ),
        ) : null,
        h('button', {
          type: 'button',
          className: 'rlw-pet-button',
          onClick: props.onTap,
          title: '点我换个动作',
          'aria-label': '小梯：点我换个动作',
        },
          h('span', { className: `rlw-pet-figure${props.anim ? ` rlw-pet-${props.anim}` : ''}`, key: `${props.anim || 'idle'}-${props.nonce}` },
            h(PetFace, { size: 78 }),
            props.anim ? h('span', { className: 'rlw-pet-burst', 'aria-hidden': true },
              h('i'), h('i'), h('i'), h('i'),
            ) : null,
          ),
          h('span', { className: 'rlw-pet-name' }, '小梯'),
        ),
      )
    }

    function collectNoteTextNodes(root) {
      const nodes = []
      const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
        acceptNode(node) {
          if (!node.nodeValue) return NodeFilter.FILTER_REJECT
          const parent = node.parentElement
          if (!parent) return NodeFilter.FILTER_REJECT
          if (parent.closest('math, annotation, script, style, .rlw-block-tools, mark.rlw-hl')) return NodeFilter.FILTER_REJECT
          return NodeFilter.FILTER_ACCEPT
        },
      })
      while (walker.nextNode()) nodes.push(walker.currentNode)
      return nodes
    }

    function wrapTextRange(nodes, start, end, noteId) {
      let cursor = 0
      for (const node of nodes) {
        const nodeStart = cursor
        const nodeEnd = cursor + node.nodeValue.length
        cursor = nodeEnd
        if (nodeEnd <= start || nodeStart >= end) continue
        const localStart = Math.max(0, start - nodeStart)
        const localEnd = Math.min(node.nodeValue.length, end - nodeStart)
        if (localEnd <= localStart) continue
        const range = document.createRange()
        range.setStart(node, localStart)
        range.setEnd(node, localEnd)
        const mark = document.createElement('mark')
        mark.className = 'rlw-hl'
        mark.setAttribute('data-note-id', noteId)
        mark.title = '点击查看页边注'
        try { range.surroundContents(mark) } catch { /* 不适合包裹的节点就保留原文 */ }
      }
    }

    function highlightNoteInRoot(root, note) {
      const quote = String(note.quote || '').trim()
      if (!quote) return null
      let scope = null
      if (note.sectionId && note.sectionId !== 'pet') {
        scope = [...root.querySelectorAll('[data-block-id]')].find((element) => element.getAttribute('data-block-id') === note.sectionId) || null
      }
      for (const container of (scope ? [scope, root] : [root])) {
        const nodes = collectNoteTextNodes(container)
        if (!nodes.length) continue
        let combined = ''
        for (const node of nodes) combined += node.nodeValue
        const index = combined.indexOf(quote)
        if (index < 0) continue
        wrapTextRange(nodes, index, index + quote.length, note.id)
        return true
      }
      return null
    }

    function clearNoteHighlights(root) {
      for (const mark of [...root.querySelectorAll('mark.rlw-hl')]) {
        const parent = mark.parentNode
        if (!parent) continue
        while (mark.firstChild) parent.insertBefore(mark.firstChild, mark)
        parent.removeChild(mark)
        parent.normalize()
      }
    }

    function computeNoteTops(root, notes, base) {
      const entries = []
      for (const note of notes) {
        let mark = [...root.querySelectorAll('mark.rlw-hl')].find((element) => element.getAttribute('data-note-id') === note.id) || null
        if (!mark && note.sectionId && note.sectionId !== 'pet') {
          mark = [...root.querySelectorAll('[data-block-id]')].find((element) => element.getAttribute('data-block-id') === note.sectionId) || null
        }
        const anchor = mark || root.querySelector('p, h2, h3, blockquote') || root
        if (!anchor) continue
        entries.push({ note, top: anchor.getBoundingClientRect().top - base })
      }
      entries.sort((a, b) => a.top - b.top)
      const tops = {}
      let cursor = 0
      for (const entry of entries) {
        const top = Math.max(Math.max(entry.top - 8, 0), cursor)
        tops[entry.note.id] = top
        const lines = Math.min(6, Math.max(1, Math.ceil(String(entry.note.body || '').length / 15)))
        cursor = top + 62 + lines * 19
      }
      return tops
    }


    function styleTag() {
      return h('style', null, `
        .rlw {
          --ink:#1e2c23; --ink-soft:#46574c; --muted:#5f6f62;
          --paper:#fbf8ee; --surface:#fffdf7; --surface-2:#f4efe1;
          --line:#e5decc; --line-strong:#c8bea7;
          --green:#1c8b58; --green-deep:#14643e; --green-soft:#e8f4e9;
          --yellow:#ffc83d; --yellow-soft:#fff3c8;
          --peach-soft:#fcece4; --blue-soft:#eaf2fa; --coral:#ef6e56;
          --serif:"Noto Serif CJK SC","Source Han Serif SC","Songti SC",Georgia,serif;
          --sans:"Alibaba PuHuiTi 3.0","Noto Sans CJK SC","PingFang SC","Microsoft YaHei",system-ui,sans-serif;
          --mono:"JetBrains Mono",ui-monospace,"Cascadia Code",monospace;
          height:100%; min-height:0; position:relative; overflow:hidden;
          display:flex; flex-direction:column;
          background:var(--paper); color:var(--ink);
          font-family:var(--sans); font-size:14px; line-height:1.5;
          color-scheme:light;
        }
        .rlw *, .rlw *::before, .rlw *::after { box-sizing:border-box; }
        .rlw button, .rlw input, .rlw textarea { font-family:inherit; }
        .rlw button { -webkit-tap-highlight-color:transparent; }
        .rlw button:focus-visible, .rlw a:focus-visible, .rlw input:focus-visible, .rlw textarea:focus-visible, .rlw summary:focus-visible {
          outline:2px solid var(--green); outline-offset:2px;
        }
        .rlw-sr { position:absolute; width:1px; height:1px; padding:0; margin:-1px; overflow:hidden; clip:rect(0,0,0,0); white-space:nowrap; border:0; }
        .rlw-spin { animation:rlw-spin .9s linear infinite; }
        .rlw-dot { color:var(--line-strong); }

        /* header */
        .rlw-head {
          height:64px; flex:0 0 64px; display:flex; align-items:center; gap:16px;
          padding:0 22px; border-bottom:1px solid var(--line);
          background:var(--surface); position:relative; z-index:20;
        }
        .rlw-brand { border:0; background:none; padding:0; display:flex; align-items:center; gap:10px; color:inherit; cursor:pointer; text-align:left; }
        .rlw-logo { width:34px; height:34px; flex:0 0 34px; display:grid; place-items:center; border:1.5px solid var(--ink); border-radius:12px; background:var(--yellow); box-shadow:0 2px 0 var(--ink); color:var(--ink); }
        .rlw-brand-text { display:flex; flex-direction:column; gap:1px; white-space:nowrap; }
        .rlw-brand-text b { font-size:14px; letter-spacing:.01em; }
        .rlw-brand-text small { font-size:10px; letter-spacing:.06em; color:var(--muted); }
        .rlw-tabs { display:flex; gap:2px; padding:3px; border:1px solid var(--line); border-radius:14px; background:var(--surface-2); }
        .rlw-tab { height:30px; padding:0 11px; border:0; background:none; border-radius:11px; display:inline-flex; align-items:center; gap:6px; font-size:12px; color:var(--ink-soft); cursor:pointer; transition:background .16s, color .16s, box-shadow .16s; }
        .rlw-tab:hover { color:var(--ink); background:rgba(255,255,255,.55); }
        .rlw-tab.on { color:var(--ink); background:var(--surface); font-weight:600; box-shadow:0 1px 0 rgba(30,44,35,.12), 0 5px 10px -8px rgba(30,44,35,.4); }
        .rlw-spacer { flex:1; }
        .rlw-head-right { display:flex; align-items:center; gap:8px; }
        .rlw-icon-btn { width:34px; height:34px; flex:0 0 34px; display:inline-flex; align-items:center; justify-content:center; border:1px solid var(--line); border-radius:11px; background:var(--surface); color:var(--ink-soft); cursor:pointer; transition:border-color .15s, transform .12s, background .15s; }
        .rlw-icon-btn:hover { border-color:var(--line-strong); background:var(--paper); color:var(--ink); }
        .rlw-icon-btn:active { transform:scale(.94); }
        .rlw-icon-btn:disabled { opacity:.55; cursor:default; }
        .rlw-map-toggle { display:none; }
        .rlw-coin-chip { height:32px; display:inline-flex; align-items:center; gap:4px; padding:0 9px; border:1px solid #ecd8a6; border-radius:12px; background:var(--yellow-soft); color:#674700; font-variant-numeric:tabular-nums; }
        .rlw-coin-chip b { font-size:14px; }
        .rlw-coin-chip span { font-size:11px; color:#8a6a2a; }
        .rlw-coin-icon { display:inline-block; vertical-align:middle; flex:0 0 auto; }
        .rlw-coin-icon.is-off { opacity:.72; }
        .rlw-btn { height:32px; display:inline-flex; align-items:center; justify-content:center; gap:6px; padding:0 12px; border:1px solid var(--line-strong); border-radius:10px; background:var(--surface); color:var(--ink); font-size:12px; font-weight:500; white-space:nowrap; cursor:pointer; transition:transform .12s, box-shadow .12s, background .15s, border-color .15s; }
        .rlw-btn:hover { background:var(--surface-2); border-color:var(--ink-soft); }
        .rlw-btn:active { transform:translateY(1px); box-shadow:none; }
        .rlw-btn:disabled { opacity:.45; cursor:default; transform:none; }
        .rlw-btn.primary { background:var(--green-deep); border-color:var(--green-deep); color:#fffdf7; box-shadow:0 2px 0 #0c3a24; font-weight:600; }
        .rlw-btn.primary:hover { background:#0f5737; border-color:#0f5737; }
        .rlw-btn.review { background:var(--yellow); border-color:var(--ink); color:var(--ink); font-weight:600; box-shadow:0 2px 0 rgba(30,44,35,.72); }
        .rlw-btn.review:hover { background:#ffd35e; border-color:var(--ink); }
        .rlw-btn.big { height:40px; padding:0 16px; border-radius:13px; font-size:13px; }
        .rlw-btn.subtle-danger { color:#9c3f2d; }
        .rlw-due-badge { min-width:18px; height:18px; padding:0 4px; display:inline-grid; place-items:center; border-radius:999px; background:var(--coral); color:#fff; font-size:10px; line-height:1; font-variant-numeric:tabular-nums; }
        .rlw-link { border:0; background:none; padding:4px 2px; color:var(--green-deep); font-size:12px; font-weight:500; display:inline-flex; align-items:center; gap:4px; cursor:pointer; }
        .rlw-link:hover { text-decoration:underline; text-underline-offset:3px; }

        .rlw-toasts { position:absolute; top:74px; right:20px; z-index:75; display:flex; flex-direction:column; gap:8px; max-width:min(360px, calc(100% - 40px)); }
        .rlw-toast { display:flex; align-items:flex-start; gap:10px; padding:10px 12px; border:1px solid #0f1b13; border-radius:13px; background:var(--ink); color:#fbf8ee; font-size:12px; line-height:1.55; box-shadow:0 4px 0 rgba(15,27,19,.35), 0 20px 34px -22px rgba(15,27,19,.65); animation:rlw-toast-in .22s ease-out both; }
        .rlw-toast span { flex:1; }
        .rlw-toast.is-error { background:#8f3525; border-color:#5b1f14; }
        .rlw-toast-close { width:22px; height:22px; flex:0 0 22px; border:0; padding:0; display:grid; place-items:center; background:none; color:inherit; opacity:.7; cursor:pointer; border-radius:6px; }
        .rlw-toast-close:hover { opacity:1; background:rgba(255,255,255,.1); }

        /* body */
        .rlw-body { flex:1; min-height:0; display:flex; position:relative; overflow:hidden; }
        .rlw-stage { flex:1; min-width:0; min-height:0; display:flex; flex-direction:column; position:relative; }
        .rlw-view { flex:1; min-height:0; flex-direction:column; }
        .rlw-wiki-view { flex-direction:row; }
        .rlw-reader-view { flex-direction:column; }
        .rlw-main { flex:1; min-width:0; min-height:0; overflow-y:auto; scrollbar-width:thin; scrollbar-color:#d6ceb9 transparent; }
        .rlw-main::-webkit-scrollbar { width:10px; height:10px; }
        .rlw-main::-webkit-scrollbar-thumb { background:#d6ceb9; border:3px solid transparent; background-clip:content-box; border-radius:99px; }
        .rlw-map-scrim { display:none; }

        /* course map */
        .rlw-map {
          width:244px; flex:0 0 244px; min-height:0; position:relative; z-index:10;
          display:flex; flex-direction:column; border-right:1px solid var(--line);
          background-color:#f0f7ec;
          background-image:radial-gradient(rgba(28,139,88,.13) 1px, transparent 1.2px);
          background-size:16px 16px;
        }
        .rlw-map-head { padding:20px 18px 12px; display:flex; align-items:flex-start; justify-content:space-between; gap:10px; }
        .rlw-map-kicker { display:block; font-size:10px; font-weight:600; letter-spacing:.14em; color:var(--green-deep); }
        .rlw-map-head h2 { margin:3px 0 0; font-family:var(--serif); font-size:18px; line-height:1.35; letter-spacing:-.01em; }
        .rlw-map-count { margin-top:2px; padding:3px 8px; border:1px solid #c3d9c8; border-radius:999px; background:rgba(255,253,247,.75); color:var(--green-deep); font-size:10px; white-space:nowrap; font-variant-numeric:tabular-nums; }
        .rlw-map-summary { margin:0 14px 8px; padding:10px 13px; display:flex; align-items:center; justify-content:space-between; gap:8px; border-radius:15px; background:var(--ink); color:#fbf8ee; box-shadow:0 3px 0 rgba(15,27,19,.25); }
        .rlw-map-summary-main { display:flex; align-items:baseline; gap:4px; white-space:nowrap; }
        .rlw-map-summary-main .rlw-coin-icon { align-self:center; margin-right:2px; }
        .rlw-map-summary-main b { font-size:23px; line-height:1.1; font-variant-numeric:tabular-nums; }
        .rlw-map-summary-main span { font-size:10px; color:rgba(251,248,238,.65); }
        .rlw-map-summary-side { font-size:9.5px; line-height:1.4; text-align:right; color:rgba(251,248,238,.58); }
        .rlw-map-scroll { flex:1; min-height:0; overflow-y:auto; padding-bottom:10px; scrollbar-width:thin; scrollbar-color:#cddfcf transparent; }
        .rlw-map-track { position:relative; width:100%; }
        .rlw-map-canvas { position:absolute; inset:0; width:100%; height:100%; overflow:visible; z-index:0; }
        .rlw-maze-wall { fill:none; stroke:#cfe2cc; stroke-width:5; stroke-linecap:round; stroke-linejoin:round; }
        .rlw-route-base { fill:none; stroke:#cde4d1; stroke-width:18; stroke-linecap:round; stroke-linejoin:round; }
        .rlw-route-inner { fill:none; stroke:#fffdf7; stroke-width:9; stroke-linecap:round; stroke-linejoin:round; }
        .rlw-route-dots { fill:none; stroke:#1c8b58; stroke-width:3.4; stroke-linecap:round; stroke-dasharray:.8 2.6; opacity:.9; }
        .rlw-hop { position:absolute; transform:translate(-50%, -50%); pointer-events:none; z-index:5; filter:drop-shadow(0 4px 0 rgba(30,44,35,.2)); transition:left .58s cubic-bezier(.34,1.56,.64,1), top .58s cubic-bezier(.34,1.56,.64,1); }
        .rlw-hop-inner { display:block; animation:rlw-hop .62s .06s cubic-bezier(.34,1.56,.64,1) both; transform-origin:50% 90%; }
        .rlw-stop { position:absolute; transform:translate(-50%, -23px); width:142px; padding:0; border:0; background:none; display:flex; flex-direction:column; align-items:center; gap:7px; cursor:pointer; color:var(--ink); text-align:center; z-index:2; }
        .rlw-stop-node { position:relative; width:46px; height:46px; flex:0 0 46px; display:grid; place-items:center; border:2px solid var(--ink); border-radius:50%; background:var(--surface); color:var(--ink); box-shadow:0 4px 0 rgba(30,44,35,.72), inset 0 2px 0 rgba(255,255,255,.75); transition:transform .18s ease, box-shadow .18s ease, background .18s ease; }
        .rlw-stop:hover .rlw-stop-node { transform:translateY(-2px); box-shadow:0 6px 0 rgba(30,44,35,.66), inset 0 2px 0 rgba(255,255,255,.75); }
        .rlw-stop:active .rlw-stop-node { transform:translateY(2px); box-shadow:0 2px 0 rgba(30,44,35,.72), inset 0 2px 0 rgba(255,255,255,.75); }
        .rlw-stop-number { font-family:var(--mono); font-size:13px; font-weight:700; letter-spacing:.06em; }
        .rlw-stop.is-done .rlw-stop-node { background:var(--green); border-color:var(--ink); color:#fffdf7; }
        .rlw-stop.is-start.is-done .rlw-stop-node { background:var(--ink); color:#fffdf7; }
        .rlw-stop.is-current:not(.is-done) .rlw-stop-node { background:var(--yellow); color:var(--ink); }
        .rlw-stop.is-current .rlw-stop-node { box-shadow:0 4px 0 rgba(30,44,35,.72), 0 0 0 4px rgba(255,200,61,.45), inset 0 2px 0 rgba(255,255,255,.6); }
        .rlw-stop.is-treasure.is-done .rlw-stop-node { background:var(--yellow); color:#604400; }
        .rlw-stop-check { position:absolute; top:-5px; right:-5px; width:18px; height:18px; display:grid; place-items:center; border:1.5px solid var(--ink); border-radius:50%; background:var(--yellow); color:var(--ink); box-shadow:0 1px 0 rgba(30,44,35,.4); }
        .rlw-stop-label { width:100%; display:flex; flex-direction:column; align-items:center; gap:2px; padding:7px 8px 7px; border:1px solid var(--line); border-radius:12px; background:rgba(255,253,247,.93); box-shadow:0 2px 0 rgba(30,44,35,.08); transition:border-color .18s, box-shadow .18s, background .18s; }
        .rlw-stop:hover .rlw-stop-label { border-color:var(--line-strong); background:var(--surface); }
        .rlw-stop.is-current .rlw-stop-label { border-color:var(--ink); background:#fff8df; box-shadow:0 3px 0 rgba(30,44,35,.22); }
        .rlw-stop-kicker { font-size:9.5px; font-weight:600; letter-spacing:.05em; color:var(--green-deep); }
        .rlw-stop-label b { display:-webkit-box; -webkit-line-clamp:2; -webkit-box-orient:vertical; overflow:hidden; font-size:11.5px; font-weight:600; line-height:1.35; text-wrap:balance; }
        .rlw-stop-coins { display:flex; align-items:center; justify-content:center; gap:1px; margin-top:2px; }
        .rlw-stop-coins .rlw-coin-icon.is-lit { animation:rlw-coin-pop .45s .12s both; }
        .rlw-stop-hint { margin-top:2px; font-size:9.5px; line-height:1.35; color:var(--muted); }
        .rlw-map-guide { margin:8px 14px 14px; padding:10px 12px; display:flex; flex-direction:column; gap:3px; border:1px dashed #c7d9c5; border-radius:13px; background:rgba(255,253,247,.62); }
        .rlw-map-guide b { font-size:11px; color:var(--ink); }
        .rlw-map-guide span { font-size:10px; line-height:1.55; color:var(--muted); }

        /* shared page bits */
        .rlw-eyebrow { font-size:10.5px; font-weight:600; letter-spacing:.13em; color:var(--green-deep); }
        .rlw-kicker { margin-bottom:4px; font-size:10px; font-weight:600; letter-spacing:.1em; color:var(--green-deep); }
        .rlw-meta { font-size:12px; color:var(--muted); line-height:1.65; }
        .rlw-page-head { margin-bottom:22px; }
        .rlw-page-head h1 { margin:7px 0 8px; font-family:var(--serif); font-size:32px; line-height:1.3; letter-spacing:-.02em; }
        .rlw-page-head p { margin:0; max-width:600px; font-size:13px; line-height:1.75; color:var(--muted); }

        /* home */
        .rlw-home { background:var(--paper); }
        .rlw-home-inner { max-width:940px; margin:0 auto; padding:26px 28px 100px; display:flex; flex-direction:column; gap:22px; }
        .rlw-due-banner { display:flex; align-items:center; gap:12px; padding:11px 14px; border:1px solid #ecd18a; border-radius:16px; background:var(--yellow-soft); }
        .rlw-due-icon { width:34px; height:34px; flex:0 0 34px; display:grid; place-items:center; border:1px solid #dbb65e; border-radius:11px; background:#fff9e8; color:#765007; }
        .rlw-due-text { flex:1; min-width:0; display:flex; flex-direction:column; gap:1px; }
        .rlw-due-text b { font-size:12.5px; }
        .rlw-due-text span { font-size:11px; color:#856a32; }
        .rlw-hero { position:relative; overflow:hidden; display:grid; grid-template-columns:minmax(0,1.25fr) 234px; gap:26px; align-items:center; padding:32px 30px 30px; border:1.5px solid var(--ink); border-radius:27px; background:#f3f8ef; box-shadow:0 5px 0 rgba(30,44,35,.8); }
        .rlw-hero::before { content:""; position:absolute; inset:0; pointer-events:none; background-image:radial-gradient(rgba(28,139,88,.12) 1px, transparent 1.2px); background-size:18px 18px; opacity:.8; }
        .rlw-hero::after { content:""; position:absolute; right:-82px; bottom:-98px; width:260px; height:260px; border:36px solid rgba(255,200,61,.22); border-radius:50%; pointer-events:none; }
        .rlw-hero-copy, .rlw-ticket { position:relative; z-index:1; }
        .rlw-hero h1 { margin:10px 0 12px; font-family:var(--serif); font-size:37px; font-weight:700; line-height:1.27; letter-spacing:-.03em; text-wrap:balance; }
        .rlw-hero-lede { margin:0; max-width:520px; font-size:14px; line-height:1.8; color:var(--ink-soft); }
        .rlw-hero-actions { display:flex; flex-wrap:wrap; gap:9px; margin-top:18px; }
        .rlw-hero-progress { margin-top:22px; max-width:480px; display:flex; flex-direction:column; gap:7px; }
        .rlw-hero-progress-head { display:flex; align-items:center; justify-content:space-between; gap:12px; font-size:11px; color:var(--ink-soft); font-variant-numeric:tabular-nums; }
        .rlw-hero-progress-head span:first-child { display:inline-flex; align-items:center; gap:4px; }
        .rlw-hero-progress-head b { color:var(--ink); font-size:13px; }
        .rlw-hero-whisper { font-size:10.5px; line-height:1.5; color:var(--muted); }
        .rlw-progress-line { height:8px; overflow:hidden; border:1px solid #c6dccb; border-radius:99px; background:rgba(255,253,247,.75); }
        .rlw-progress-line span { display:block; height:100%; border-radius:99px; background:var(--green); transition:width .5s ease; }
        .rlw-ticket { display:flex; flex-direction:column; gap:5px; width:100%; padding:16px 17px 15px; border:1.5px solid var(--ink); border-radius:18px; background:var(--surface); color:var(--ink); text-align:left; cursor:pointer; box-shadow:0 5px 0 rgba(30,44,35,.78); transform:rotate(1.2deg); transition:transform .2s ease, box-shadow .2s ease; }
        .rlw-ticket:hover { transform:rotate(0) translateY(-2px); box-shadow:0 7px 0 rgba(30,44,35,.74); }
        .rlw-ticket:active { transform:rotate(0) translateY(2px); box-shadow:0 2px 0 rgba(30,44,35,.78); }
        .rlw-ticket-top { display:flex; align-items:center; justify-content:space-between; font-size:10px; font-weight:600; letter-spacing:.08em; color:var(--green-deep); }
        .rlw-ticket-stamp { width:26px; height:26px; display:grid; place-items:center; border:1px dashed var(--line-strong); border-radius:50%; background:var(--yellow-soft); }
        .rlw-ticket-no { margin-top:4px; font-family:var(--mono); font-size:12px; font-weight:700; letter-spacing:.14em; color:var(--green-deep); }
        .rlw-ticket-title { font-family:var(--serif); font-size:18px; line-height:1.45; letter-spacing:-.01em; display:-webkit-box; -webkit-line-clamp:3; -webkit-box-orient:vertical; overflow:hidden; }
        .rlw-ticket-meta { font-size:10.5px; color:var(--muted); }
        .rlw-ticket-perf { display:block; margin:7px -17px 2px; border-top:1.5px dashed var(--line-strong); }
        .rlw-ticket-cta { display:flex; align-items:center; justify-content:space-between; margin-top:4px; padding:7px 10px; border-radius:9px; background:var(--green-deep); color:#fffdf7; font-size:11.5px; font-weight:600; box-shadow:0 2px 0 #0c3a24; }
        .rlw-review-quiet { height:32px; display:inline-flex; align-items:center; gap:6px; padding:0 10px; border:1px solid var(--line); border-radius:10px; background:var(--surface); color:var(--ink-soft); font-size:12px; cursor:pointer; transition:border-color .15s, background .15s, color .15s; }
        .rlw-review-quiet:hover { border-color:var(--line-strong); background:var(--paper); color:var(--ink); }
        .rlw-stats { display:grid; grid-template-columns:repeat(4, minmax(0,1fr)); gap:12px; }
        .rlw-stat { display:flex; align-items:center; gap:10px; padding:13px 14px; border:1px solid var(--line); border-radius:16px; background:var(--surface); box-shadow:0 2px 0 rgba(30,44,35,.08); }
        .rlw-stat-icon { width:36px; height:36px; flex:0 0 36px; display:grid; place-items:center; border-radius:11px; background:var(--yellow-soft); color:#735008; }
        .rlw-stat[data-tone="green"] .rlw-stat-icon { background:var(--green-soft); color:var(--green-deep); }
        .rlw-stat[data-tone="peach"] .rlw-stat-icon { background:var(--peach-soft); color:#a04a2e; }
        .rlw-stat[data-tone="blue"] .rlw-stat-icon { background:var(--blue-soft); color:#315e87; }
        .rlw-stat b { display:block; font-size:22px; line-height:1.05; letter-spacing:-.02em; font-variant-numeric:tabular-nums; }
        .rlw-stat b small { font-size:11px; font-weight:500; letter-spacing:0; color:var(--muted); }
        .rlw-stat div > span { display:block; margin-top:4px; font-size:11px; color:var(--muted); }
        .rlw-pouch { display:flex; flex-direction:column; gap:12px; padding:15px 16px 14px; border:1px solid var(--line); border-radius:18px; background:rgba(255,253,247,.68); box-shadow:0 2px 0 rgba(30,44,35,.06); }
        .rlw-pouch-head { display:flex; align-items:flex-end; justify-content:space-between; gap:12px; }
        .rlw-pouch-heading { display:flex; flex-direction:column; gap:1px; min-width:96px; }
        .rlw-pouch-title { font-family:var(--serif); font-size:14px; font-weight:700; line-height:1.35; }
        .rlw-pouch-hint { font-size:9.5px; color:var(--muted); }
        .rlw-pouch-summary { font-size:10.5px; color:var(--muted); white-space:nowrap; }
        .rlw-pouch-grid { display:grid; grid-template-columns:repeat(2, minmax(0, 1fr)); gap:10px; }
        .rlw-pouch-card { display:flex; flex-direction:column; align-items:flex-start; gap:5px; min-height:92px; padding:12px 13px; border:1px dashed var(--line-strong); border-radius:14px; background:var(--surface); color:var(--ink); text-align:left; cursor:pointer; transition:transform .16s ease, border-color .16s ease, box-shadow .16s ease; }
        .rlw-pouch-card:hover { transform:translateY(-1px); border-color:var(--green); box-shadow:0 4px 0 rgba(30,44,35,.1); }
        .rlw-pouch-card:active { transform:translateY(1px); box-shadow:none; }
        .rlw-pouch-card.is-empty { border-style:dashed; background:rgba(255,253,247,.55); }
        .rlw-pouch-card-kicker { display:inline-flex; align-items:center; gap:4px; font-size:9.5px; font-weight:600; letter-spacing:.02em; color:var(--green-deep); }
        .rlw-pouch-card-body { display:-webkit-box; -webkit-line-clamp:2; -webkit-box-orient:vertical; overflow:hidden; font-size:12.5px; font-weight:600; line-height:1.55; }
        .rlw-pouch-card.is-empty .rlw-pouch-card-body { font-weight:500; color:var(--ink-soft); }
        .rlw-pouch-card-meta { display:-webkit-box; -webkit-line-clamp:1; -webkit-box-orient:vertical; overflow:hidden; margin-top:auto; font-size:10px; color:var(--muted); }
        .rlw-section { display:flex; flex-direction:column; gap:12px; }
        .rlw-section-head { display:flex; align-items:flex-end; justify-content:space-between; gap:16px; }
        .rlw-section-head h2 { margin:0; font-family:var(--serif); font-size:20px; line-height:1.35; letter-spacing:-.012em; }
        .rlw-section-head p { margin:3px 0 0; font-size:12px; line-height:1.6; color:var(--muted); }
        .rlw-section-head .rlw-link { flex:0 0 auto; padding-bottom:2px; }
        .rlw-level-grid { display:grid; grid-template-columns:repeat(2, minmax(0,1fr)); gap:12px; }
        .rlw-level { display:flex; align-items:center; gap:13px; padding:14px; border:1px solid var(--line); border-radius:16px; background:var(--surface); color:var(--ink); text-align:left; cursor:pointer; box-shadow:0 2px 0 rgba(30,44,35,.08); transition:transform .16s ease, box-shadow .16s ease, border-color .16s ease; }
        .rlw-level:hover { transform:translateY(-2px); border-color:var(--line-strong); box-shadow:0 5px 0 rgba(30,44,35,.12); }
        .rlw-level:active { transform:translateY(1px); box-shadow:none; }
        .rlw-level-num { width:42px; height:42px; flex:0 0 42px; display:grid; place-items:center; border:1px solid #bfdec8; border-radius:13px; background:var(--green-soft); color:var(--green-deep); font-family:var(--mono); font-size:13px; font-weight:700; }
        .rlw-level-body { flex:1; min-width:0; display:flex; flex-direction:column; gap:2px; }
        .rlw-level-kicker { font-size:10px; color:var(--muted); }
        .rlw-level-body strong { display:-webkit-box; -webkit-line-clamp:2; -webkit-box-orient:vertical; overflow:hidden; font-size:13px; line-height:1.5; }
        .rlw-level-meta { font-size:11px; color:var(--muted); }
        .rlw-level-coins { display:flex; align-items:center; gap:3px; margin-top:2px; }
        .rlw-level-coins .rlw-coin-icon.is-lit { animation:rlw-coin-pop .45s .1s both; }
        .rlw-level-arrow { color:var(--muted); flex:0 0 auto; }
        .rlw-wiki-grid { display:grid; grid-template-columns:repeat(2, minmax(0,1fr)); gap:12px; }
        .rlw-wiki-card { display:flex; flex-direction:column; align-items:flex-start; gap:5px; padding:14px 15px; border:1px solid var(--line); border-radius:16px; background:var(--surface); color:var(--ink); text-align:left; cursor:pointer; box-shadow:0 2px 0 rgba(30,44,35,.08); transition:transform .16s ease, box-shadow .16s ease, border-color .16s ease; }
        .rlw-wiki-card:hover { transform:translateY(-2px); border-color:var(--line-strong); box-shadow:0 5px 0 rgba(30,44,35,.12); }
        .rlw-wiki-card-type { font-size:9.5px; font-weight:600; letter-spacing:.08em; color:var(--green-deep); }
        .rlw-wiki-card strong { font-size:13px; line-height:1.45; }
        .rlw-wiki-card-sum { display:-webkit-box; -webkit-line-clamp:2; -webkit-box-orient:vertical; overflow:hidden; font-size:11.5px; line-height:1.65; color:var(--muted); }
        .rlw-wiki-card small { font-size:10px; color:var(--muted); }
        .rlw-empty-paper { display:flex; align-items:center; gap:13px; padding:18px; border:1px dashed var(--line-strong); border-radius:18px; background:var(--surface); }
        .rlw-empty-paper > div { flex:1; display:flex; flex-direction:column; gap:3px; }
        .rlw-empty-paper b { font-size:13px; }
        .rlw-empty-paper span { font-size:11.5px; line-height:1.65; color:var(--muted); }
        .rlw-empty-icon { width:46px; height:46px; flex:0 0 46px; display:grid; place-items:center; border:1px solid var(--line); border-radius:15px; background:var(--green-soft); color:var(--green-deep); }

        /* tree */
        .rlw-tree-wrap { max-width:980px; width:100%; margin:0 auto; padding:32px 28px 90px; }
        .rlw-tree { padding:22px; border:1px solid var(--line); border-radius:22px; background:var(--surface); box-shadow:0 2px 0 rgba(30,44,35,.08); }
        .rlw-tree-root { display:inline-flex; align-items:center; gap:10px; padding:10px 14px; border-radius:15px; background:var(--ink); color:#fbf8ee; box-shadow:0 3px 0 rgba(15,27,19,.25); }
        .rlw-tree-root-icon { width:30px; height:30px; display:grid; place-items:center; border-radius:10px; background:rgba(255,255,255,.12); color:var(--yellow); }
        .rlw-tree-root div { display:flex; flex-direction:column; gap:1px; }
        .rlw-tree-root b { font-size:13px; }
        .rlw-tree-root span { font-size:10px; color:rgba(251,248,238,.65); }
        .rlw-tree-branches { display:flex; flex-direction:column; gap:14px; margin-top:20px; padding-left:20px; border-left:2px dashed #d4cbb6; }
        .rlw-tree-branch { display:flex; flex-direction:column; gap:9px; }
        .rlw-tree-chapter { width:100%; display:flex; align-items:center; gap:10px; padding:12px 13px; border:1px solid var(--line); border-radius:14px; background:#f8f3e6; color:var(--ink); text-align:left; cursor:pointer; transition:border-color .15s, background .15s, transform .15s; }
        .rlw-tree-chapter:hover { border-color:var(--line-strong); background:#fffdf7; transform:translateX(2px); }
        .rlw-tree-chapter > svg { color:var(--muted); flex:0 0 auto; }
        .rlw-tree-ch-num { font-family:var(--mono); font-size:10px; font-weight:700; letter-spacing:.05em; color:var(--green-deep); flex:0 0 auto; }
        .rlw-tree-ch-title { flex:1; min-width:0; font-size:12.5px; font-weight:600; line-height:1.5; }
        .rlw-tree-ch-meta { font-size:10px; color:var(--muted); white-space:nowrap; }
        .rlw-tree-pages { display:flex; flex-direction:column; gap:8px; margin-left:24px; padding-left:14px; border-left:1.5px dashed #d4cbb6; }
        .rlw-tree-page { display:flex; flex-direction:column; gap:2px; padding:10px 12px; border:1px solid var(--line); border-radius:13px; background:var(--surface); color:var(--ink); text-align:left; cursor:pointer; transition:border-color .15s, transform .15s; }
        .rlw-tree-page:hover { border-color:var(--line-strong); transform:translateX(2px); }
        .rlw-tree-page b { font-size:12px; line-height:1.45; }
        .rlw-tree-page span { font-size:11px; line-height:1.55; color:var(--muted); }
        .rlw-tree-page em { font-style:normal; font-size:9.5px; color:var(--muted); }
        .rlw-tree-empty, .rlw-tree-unassigned { padding:3px 0; font-size:10.5px; color:var(--muted); }

        /* wiki */
        .rlw-list { width:252px; flex:0 0 252px; min-height:0; display:flex; flex-direction:column; border-right:1px solid var(--line); background:var(--surface); }
        .rlw-list-head { flex:0 0 auto; display:flex; align-items:flex-start; justify-content:space-between; gap:8px; padding:16px 16px 10px; }
        .rlw-list-head > div { display:flex; flex-direction:column; gap:2px; }
        .rlw-list-kicker { font-size:9.5px; font-weight:600; letter-spacing:.12em; color:var(--green-deep); }
        .rlw-list-head strong { font-family:var(--serif); font-size:16px; line-height:1.35; }
        .rlw-search { height:34px; margin:0 14px 9px; padding:0 10px; border:1px solid var(--line); border-radius:10px; background:var(--paper); color:var(--ink); font-size:12px; outline:none; }
        .rlw-search::placeholder { color:#6b7569; }
        .rlw-create { display:flex; flex-direction:column; gap:6px; padding:0 14px 11px; }
        .rlw-create input { height:32px; padding:0 9px; border:1px solid var(--line); border-radius:9px; background:var(--paper); color:var(--ink); font-size:11.5px; outline:none; }
        .rlw-list-scroll { flex:1; min-height:0; overflow-y:auto; padding:3px 8px 10px; }
        .rlw-item { width:100%; display:flex; flex-direction:column; gap:3px; margin-bottom:3px; padding:9px 10px; border:0; border-radius:12px; background:none; color:var(--ink); text-align:left; cursor:pointer; transition:background .14s; }
        .rlw-item:hover { background:var(--surface-2); }
        .rlw-item.on { background:var(--green-soft); box-shadow:inset 3px 0 0 var(--green); }
        .rlw-item-title { font-size:12px; font-weight:600; line-height:1.45; }
        .rlw-item.on .rlw-item-title { color:var(--green-deep); }
        .rlw-item-sum { display:-webkit-box; -webkit-line-clamp:2; -webkit-box-orient:vertical; overflow:hidden; font-size:10.5px; line-height:1.55; color:var(--muted); }
        .rlw-item-meta { font-size:9.5px; color:var(--muted); }
        .rlw-list-foot { padding:9px 14px 12px; border-top:1px solid var(--line); }
        .rlw-empty-mini { padding:15px 8px; font-size:11px; line-height:1.65; color:var(--muted); }
        .rlw-empty { max-width:460px; margin:130px auto 0; padding:0 24px; text-align:center; display:flex; flex-direction:column; align-items:center; }
        .rlw-empty .rlw-empty-icon { margin-bottom:14px; }
        .rlw-empty h2 { margin:0 0 6px; font-family:var(--serif); font-size:23px; line-height:1.35; }
        .rlw-empty p { margin:0 0 16px; font-size:12.5px; line-height:1.75; color:var(--muted); }
        .rlw-lint { margin:20px 26px 0; padding:12px 14px; border:1px solid #ecd18a; border-radius:14px; background:var(--yellow-soft); font-size:11.5px; line-height:1.6; }
        .rlw-lint ul { margin:7px 0 4px; padding-left:18px; }

        /* article / wiki page */
        .rlw-article { max-width:840px; margin:0 auto; padding:34px 38px 86px; }
        .rlw-doc-head { margin-bottom:25px; padding-bottom:20px; border-bottom:1px solid var(--line); }
        .rlw-doc-topline { display:flex; align-items:center; justify-content:space-between; gap:10px; }
        .rlw-doc-pill { padding:3px 8px; border:1px solid var(--line); border-radius:999px; background:var(--surface); color:var(--muted); font-size:10px; font-variant-numeric:tabular-nums; }
        .rlw-doc-head h1 { margin:9px 0 9px; font-family:var(--serif); font-size:31px; line-height:1.38; letter-spacing:-.022em; text-wrap:balance; }
        .rlw-doc-meta { display:flex; flex-wrap:wrap; align-items:center; gap:6px; font-size:11.5px; color:var(--muted); font-variant-numeric:tabular-nums; }
        .rlw-actions { display:flex; flex-wrap:wrap; gap:8px; margin-top:15px; }
        .rlw-editor { width:100%; min-height:480px; padding:16px; border:1px solid var(--line); border-radius:14px; background:var(--surface); color:var(--ink); font-family:var(--mono); font-size:12px; line-height:1.75; outline:none; resize:vertical; }
        .rlw-reader-banner, .rlw-edit-banner { display:flex; align-items:center; gap:8px; margin:0 0 16px; padding:10px 12px; border:1px solid #c5ddc9; border-radius:12px; background:var(--green-soft); color:var(--green-deep); font-size:11.5px; line-height:1.6; }
        .rlw-edit-banner { border-color:#ecd18a; background:var(--yellow-soft); color:#71500c; }
        .rlw-read-progress { display:flex; align-items:center; gap:10px; margin:0 0 16px; font-family:var(--sans); font-size:10.5px; color:var(--muted); }
        .rlw-read-progress-label { font-weight:600; color:var(--green-deep); font-variant-numeric:tabular-nums; white-space:nowrap; }
        .rlw-read-progress-track { flex:1; height:5px; overflow:hidden; border:1px solid #cfdbc9; border-radius:999px; background:rgba(255,253,247,.8); }
        .rlw-read-progress-track i { display:block; height:100%; border-radius:999px; background:linear-gradient(90deg, var(--green), #5fba7f); transition:width .18s ease; }
        .rlw-read-progress-hint { font-size:10.5px; white-space:nowrap; }
        .rlw-add-block { display:flex; align-items:center; gap:9px; margin:16px 0 0; padding:8px 10px; border:1px dashed var(--line-strong); border-radius:12px; background:rgba(255,253,247,.58); }
        .rlw-add-block > span { font-size:10.5px; color:var(--muted); }

        /* reading */
        .rlw-reader-wrap { max-width:960px; margin:0 auto; padding:34px 24px 110px; display:grid; grid-template-columns:minmax(0,1fr) 214px; gap:26px; align-items:start; }
        .rlw-reading { max-width:none; margin:0; padding:0; }
        .rlw-reading .rlw-doc-head { margin-bottom:26px; }
        .rlw-reading .rlw-md { position:relative; }
        .rlw-md { font-family:var(--serif); font-size:17px; line-height:1.95; color:var(--ink); overflow-wrap:anywhere; }
        .rlw-md p { margin:0 0 1em; }
        .rlw-md p:empty, .rlw-md blockquote:empty, .rlw-md li:empty { display:none; }
        .rlw-md h1 { margin:0 0 .6em; font-size:30px; line-height:1.4; }
        .rlw-md h2 { margin:1.85em 0 .55em; font-size:24px; line-height:1.42; letter-spacing:-.012em; }
        .rlw-md h3 { margin:1.5em 0 .45em; font-size:19px; line-height:1.5; }
        .rlw-md h4 { margin:1.3em 0 .4em; font-size:16px; line-height:1.55; }
        .rlw-md h2:first-child, .rlw-md h3:first-child { margin-top:0; }
        .rlw-md ul, .rlw-md ol { margin:0 0 1em; padding-left:1.4em; }
        .rlw-md li { margin-bottom:.32em; }
        .rlw-md strong { font-weight:700; }
        .rlw-md a { color:var(--green-deep); text-decoration-thickness:1px; text-underline-offset:3px; }
        .rlw-md blockquote { margin:1.35em 0; padding:10px 15px; border-left:3px solid var(--green); border-radius:0 12px 12px 0; background:var(--green-soft); color:var(--ink-soft); font-family:var(--sans); font-size:13.5px; line-height:1.82; }
        .rlw-md blockquote p:last-child { margin-bottom:0; }
        .rlw-md code { padding:2px 5px; border-radius:5px; background:#f0ebde; font-family:var(--mono); font-size:.84em; }
        .rlw-md code.math { background:var(--yellow-soft); color:#654900; font-family:"Times New Roman", var(--serif); }
        .rlw-md pre { margin:1.2em 0; padding:14px 16px; overflow-x:auto; border-radius:12px; background:var(--ink); color:#f8f4e7; font-family:var(--mono); font-size:12px; line-height:1.7; }
        .rlw-md pre code { padding:0; background:none; color:inherit; font-size:1em; }
        .rlw-md img { max-width:100%; height:auto; border-radius:12px; }
        .rlw-md hr { margin:2em 0; border:0; border-top:1px solid var(--line); }
        .rlw-md ::selection, .rlw-md::selection { background:#ffe28a; color:var(--ink); }
        .rlw-html table { display:block; max-width:100%; overflow-x:auto; border-collapse:collapse; margin:1.2em 0; font-family:var(--sans); font-size:13px; line-height:1.65; }
        .rlw-html th, .rlw-html td { min-width:96px; padding:7px 10px; border:1px solid var(--line); vertical-align:top; text-align:left; }
        .rlw-html th { background:#f4efe1; font-weight:600; }
        .rlw-html details { margin:1.1em 0; padding:10px 13px; border:1px solid var(--line); border-radius:12px; background:var(--surface); font-family:var(--sans); font-size:13px; line-height:1.75; }
        .rlw-html details[open] { border-color:var(--line-strong); }
        .rlw-html summary { cursor:pointer; color:var(--green-deep); font-weight:600; line-height:1.6; }
        .rlw-html summary::marker { color:var(--green); }
        .rlw-html math { font-size:1.08em; }
        .rlw-html math[display="block"] { display:block; margin:1em 0; padding:10px 8px; overflow-x:auto; text-align:center; background:rgba(255,253,247,.5); border-radius:10px; }
        .rlw-figure { margin:1.2em 0; }
        .rlw-figure svg { display:block; width:100%; height:auto; }
        .rlw-figure figcaption { margin-top:7px; font-family:var(--sans); font-size:11.5px; line-height:1.6; color:var(--muted); }
        .rlw-material { display:inline-block; padding:0 5px; border:1px solid #e3cf9b; border-radius:7px; background:var(--yellow-soft); color:#604400 !important; font-family:var(--sans); font-size:.76em; line-height:1.5; text-decoration:none !important; cursor:pointer; }
        .rlw-material:hover { background:#ffe9a7; border-color:#cfae57; }
        .rlw-recommended { margin:28px 0 0; padding:15px 15px 13px; border:1px solid var(--line); border-left:4px solid var(--yellow); border-radius:16px; background:var(--paper); box-shadow:0 2px 0 rgba(30,44,35,.06); }
        .rlw-recommended-head { display:flex; align-items:baseline; justify-content:space-between; gap:12px; margin-bottom:10px; }
        .rlw-recommended-title { display:flex; align-items:center; gap:8px; font-family:var(--serif); font-size:18px; line-height:1.4; color:var(--ink); }
        .rlw-recommended-icon { width:28px; height:28px; flex:0 0 28px; display:grid; place-items:center; border:1px solid var(--line-strong); border-radius:9px; background:var(--yellow-soft); color:var(--ink-soft); }
        .rlw-recommended-sub { font-size:11px; color:var(--muted); white-space:nowrap; }
        .rlw-recommended-list { display:flex; flex-direction:column; gap:7px; }
        .rlw-recommended-item { width:100%; display:flex; align-items:center; gap:10px; padding:10px 11px; border:1px solid var(--line); border-radius:12px; background:var(--surface); color:var(--ink); text-align:left; cursor:pointer; transition:border-color .15s, background .15s, transform .15s; }
        .rlw-recommended-item:hover { border-color:var(--line-strong); background:var(--yellow-soft); transform:translateY(-1px); }
        .rlw-recommended-kind { flex:0 0 auto; padding:3px 7px; border:1px solid var(--line-strong); border-radius:999px; background:var(--yellow-soft); color:var(--ink-soft); font-family:var(--sans); font-size:10px; line-height:1.4; }
        .rlw-recommended-copy { flex:1; min-width:0; display:flex; flex-direction:column; gap:2px; }
        .rlw-recommended-name { font-family:var(--sans); font-size:13px; line-height:1.5; color:var(--ink); overflow-wrap:anywhere; }
        .rlw-recommended-code { font-family:var(--mono); font-size:10.5px; line-height:1.4; color:var(--muted); overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }
        .rlw-recommended-count { flex:0 0 auto; font-size:10px; color:var(--muted); white-space:nowrap; }
        .rlw-recommended-arrow { flex:0 0 auto; display:grid; place-items:center; color:var(--muted); }
        .rlw-hl { padding:1px 0; border-radius:2px; background:#ffe28a; color:inherit; box-decoration-break:clone; -webkit-box-decoration-break:clone; cursor:pointer; transition:background .15s ease; }
        .rlw-hl:hover { background:#ffd461; }

        /* reader margin notes, medium-style */
        .rlw-margin { position:relative; min-height:600px; align-self:stretch; padding-left:20px; border-left:1px dashed var(--line); }
        .rlw-margin-empty { position:sticky; top:26px; padding:14px 13px; display:flex; flex-direction:column; gap:4px; border:1px dashed var(--line-strong); border-radius:14px; background:rgba(255,253,247,.7); color:var(--ink-soft); }
        .rlw-margin-empty-icon { width:32px; height:32px; display:grid; place-items:center; margin-bottom:2px; border:1px solid #d9c991; border-radius:10px; background:var(--yellow-soft); color:#72540a; }
        .rlw-margin-empty b { font-size:11.5px; }
        .rlw-margin-empty span:last-child { font-size:10.5px; line-height:1.6; color:var(--muted); }
        .rlw-note-card { position:absolute; left:20px; right:0; top:var(--rlw-note-top, 0px); padding:11px 11px 8px 13px; border:1px solid var(--line); border-left:3px solid var(--yellow); border-radius:0 14px 14px 0; background:var(--surface); box-shadow:0 2px 0 rgba(30,44,35,.08); transition:border-color .18s, box-shadow .18s; }
        .rlw-margin .rlw-note-card:not(.is-placed) { opacity:0; }
        .rlw-note-card.is-active { border-color:var(--ink); border-left-color:var(--green); box-shadow:0 4px 0 rgba(30,44,35,.14); }
        .rlw-note-mark { position:absolute; left:-11px; top:11px; width:22px; height:22px; display:grid; place-items:center; border:1.5px solid var(--ink); border-radius:50%; background:var(--yellow); color:var(--ink); box-shadow:0 2px 0 rgba(30,44,35,.55); }
        .rlw-note-body { display:-webkit-box; -webkit-line-clamp:6; -webkit-box-orient:vertical; overflow:hidden; white-space:pre-wrap; font-family:var(--sans); font-size:12px; line-height:1.65; color:var(--ink-soft); word-break:break-word; }
        .rlw-note-foot { display:flex; align-items:center; justify-content:space-between; gap:8px; margin-top:7px; font-size:9.5px; letter-spacing:.02em; color:var(--muted); }
        .rlw-note-delete { width:22px; height:22px; display:grid; place-items:center; padding:0; border:0; border-radius:7px; background:none; color:#9c8b72; cursor:pointer; }
        .rlw-note-delete:hover { background:var(--peach-soft); color:#9c3f2d; }
        .rlw-note-card.is-pulse { animation:rlw-note-pulse .5s ease-out; }
        .rlw-finish { display:flex; align-items:flex-start; gap:16px; margin:28px 0 8px; padding:18px 20px; border:1.5px solid var(--ink); border-radius:20px; background:#fff8e4; box-shadow:0 4px 0 rgba(30,44,35,.16); }
        .rlw-finish.is-done { background:var(--green-soft); border-color:#7eb58c; box-shadow:0 4px 0 rgba(30,44,35,.12); }
        .rlw-finish-stamp { width:66px; height:66px; flex:0 0 66px; display:flex; flex-direction:column; align-items:center; justify-content:center; gap:1px; border:1.5px dashed #c6a356; border-radius:50%; color:#87651f; font-size:9px; font-weight:600; letter-spacing:.04em; transform:rotate(-4deg); background:rgba(255,253,247,.55); }
        .rlw-finish-stamp.is-stamped { border-style:solid; border-color:#9fbf80; color:var(--green-deep); background:#fffdf7; }
        .rlw-finish-copy { flex:1; min-width:0; }
        .rlw-finish-copy .rlw-kicker { margin-bottom:3px; }
        .rlw-finish h2 { margin:0 0 4px; font-family:var(--serif); font-size:19px; line-height:1.4; }
        .rlw-finish p { margin:0; font-size:11.5px; line-height:1.65; color:var(--muted); }
        .rlw-finish-actions { display:flex; flex-wrap:wrap; align-items:center; gap:8px; margin-top:12px; }
        .rlw-finish-actions .rlw-btn.primary { max-width:100%; height:auto; min-height:32px; padding-top:6px; padding-bottom:6px; white-space:normal; text-align:left; line-height:1.4; }
        .rlw-finish-note { font-size:10.5px; color:var(--muted); }
        .rlw-finish.is-fresh .rlw-finish-stamp { animation:rlw-stamp-in .58s cubic-bezier(.34,1.56,.64,1) both; }
        .rlw-inline-notes { display:none; margin-top:38px; padding-top:24px; border-top:1px solid var(--line); }
        .rlw-inline-notes h2 { margin:0 0 12px; font-family:var(--serif); font-size:19px; }
        .rlw-inline-notes .rlw-note-card { position:relative; left:0; right:0; top:auto; margin-bottom:12px; }
        .rlw-inline-notes .rlw-note-mark { left:-10px; }

        /* selection popover */
        .rlw-note-pop { position:fixed; z-index:100; display:flex; flex-direction:column; gap:10px; padding:12px 14px 13px; border:1.5px solid #0f1b13; border-radius:16px; background:var(--ink); color:#fbf8ee; box-shadow:0 4px 0 rgba(15,27,19,.38), 0 26px 55px -22px rgba(15,27,19,.6); max-height:min(560px, calc(100vh - 80px)); animation:rlw-pop-in .16s ease-out both; }
        .rlw-note-pop::after { content:""; position:absolute; left:50%; bottom:-6px; width:12px; height:12px; border-right:1.5px solid #0f1b13; border-bottom:1.5px solid #0f1b13; background:var(--ink); transform:translateX(-50%) rotate(45deg); }
        .rlw-note-pop.is-below::after { top:-7px; bottom:auto; transform:translateX(-50%) rotate(225deg); }
        .rlw-pop-head { display:flex; align-items:center; gap:8px; }
        .rlw-pop-grip { width:24px; height:24px; flex:0 0 24px; display:grid; place-items:center; border-radius:8px; background:var(--yellow); color:var(--ink); }
        .rlw-pop-tabs { display:flex; gap:2px; padding:2px; border-radius:10px; background:rgba(255,255,255,.09); }
        .rlw-pop-tab { height:26px; padding:0 10px; border:0; border-radius:8px; background:none; color:rgba(251,248,238,.65); font-size:11px; cursor:pointer; }
        .rlw-pop-tab.on { background:#fbf8ee; color:var(--ink); font-weight:600; }
        .rlw-pop-close { width:26px; height:26px; margin-left:auto; display:grid; place-items:center; padding:0; border:0; border-radius:8px; background:none; color:rgba(251,248,238,.65); cursor:pointer; }
        .rlw-pop-close:hover { background:rgba(255,255,255,.1); color:#fff; }
        .rlw-pop-quote { margin:0; padding-left:10px; border-left:2px solid var(--yellow); color:rgba(251,248,238,.7); font-size:11.5px; line-height:1.62; display:-webkit-box; -webkit-line-clamp:3; -webkit-box-orient:vertical; overflow:hidden; }
        .rlw-pop-head, .rlw-pop-quote { flex:0 0 auto; }
        .rlw-pop-body { flex:1 1 auto; display:flex; flex-direction:column; gap:8px; min-height:0; overflow-y:auto; scrollbar-width:thin; scrollbar-color:rgba(255,255,255,.22) transparent; }
        .rlw-pop-input { width:100%; min-height:76px; padding:9px 10px; border:1px solid rgba(255,255,255,.18); border-radius:11px; background:rgba(255,255,255,.07); color:#fbf8ee; font-size:12.5px; line-height:1.65; outline:none; resize:vertical; }
        .rlw-pop-input::placeholder { color:rgba(251,248,238,.4); }
        .rlw-pop-input:focus { border-color:var(--yellow); background:rgba(255,255,255,.1); }
        .rlw-pop-actions { display:flex; align-items:center; justify-content:space-between; gap:10px; }
        .rlw-pop-hint { font-size:10px; color:rgba(251,248,238,.45); }
        .rlw-pop-primary { height:32px; padding:0 13px; border:0; border-radius:10px; background:var(--yellow); color:var(--ink); font-size:12px; font-weight:600; cursor:pointer; white-space:nowrap; }
        .rlw-pop-primary:hover { background:#ffd566; }
        .rlw-pop-primary:disabled { opacity:.42; cursor:default; }
        .rlw-pop-answer { max-height:168px; overflow-y:auto; padding:10px 12px; border-radius:12px; background:rgba(255,255,255,.065); font-size:12px; line-height:1.75; color:rgba(251,248,238,.9); scrollbar-width:thin; scrollbar-color:rgba(255,255,255,.22) transparent; }
        .rlw-pop-answer p { margin:0 0 .6em; }
        .rlw-pop-answer p:last-child { margin-bottom:0; }
        .rlw-pop-secondary { height:32px; padding:0 10px; border:1px solid rgba(255,255,255,.25); border-radius:10px; background:rgba(255,255,255,.06); color:#fbf8ee; font-size:11px; cursor:pointer; white-space:nowrap; }
        .rlw-pop-secondary:hover { background:rgba(255,255,255,.12); }
        .rlw-pop-secondary:disabled { opacity:.5; cursor:default; }

        /* note composer / block editing */
        .rlw-note-composer { margin:0 0 18px; padding:14px; display:flex; flex-direction:column; gap:7px; border:1px solid #e4cf98; border-radius:14px; background:var(--surface); box-shadow:0 2px 0 rgba(30,44,35,.06); }
        .rlw-note-composer-head { display:flex; align-items:baseline; gap:9px; flex-wrap:wrap; }
        .rlw-note-composer-head b { font-size:12px; }
        .rlw-note-composer-head span { font-size:10.5px; color:var(--muted); }
        .rlw-note-composer input { height:33px; padding:0 9px; border:1px solid var(--line); border-radius:9px; background:var(--paper); color:var(--ink); font-size:11.5px; outline:none; }
        .rlw-note-composer textarea { min-height:78px; padding:9px; border:1px solid var(--line); border-radius:10px; background:var(--paper); color:var(--ink); font-size:12px; line-height:1.65; outline:none; resize:vertical; }
        .rlw-note-composer .rlw-btn { align-self:flex-start; }
        .rlw-md .rlw-block { position:relative; border-radius:4px; }
        .rlw-md .rlw-block:hover { outline:1px dashed var(--line-strong); outline-offset:4px; }
        .rlw-md .rlw-block[contenteditable="true"]:focus { outline:2px solid var(--green); outline-offset:4px; background:rgba(255,255,255,.35); }
        .rlw-block-tools { position:absolute; top:-18px; right:-3px; z-index:9; display:none; gap:3px; }
        .rlw-block:hover > .rlw-block-tools, .rlw-block:focus-within > .rlw-block-tools { display:flex; }
        .rlw-block-tools button { height:23px; min-width:25px; padding:0 6px; border:1px solid var(--line-strong); border-radius:7px; background:var(--surface); color:var(--ink-soft); font-family:var(--sans); font-size:11px; cursor:pointer; }
        .rlw-block-tools button:hover { border-color:var(--ink); color:var(--ink); }
        .rlw-block-menu-layer { position:absolute; inset:0; z-index:94; pointer-events:none; }
        .rlw-block-menu-mask { position:absolute; inset:0; pointer-events:auto; }
        .rlw-block-menu { position:absolute; width:148px; padding:6px; border:1.5px solid var(--ink); border-radius:13px; background:var(--surface); box-shadow:0 4px 0 rgba(30,44,35,.55), 0 18px 36px -22px rgba(15,27,19,.45); pointer-events:auto; animation:rlw-pop-in .14s ease-out both; }
        .rlw-block-menu-item { width:100%; display:flex; align-items:baseline; justify-content:space-between; gap:8px; padding:7px 8px; border:0; border-radius:8px; background:none; color:var(--ink); font-family:var(--sans); text-align:left; cursor:pointer; }
        .rlw-block-menu-item:hover, .rlw-block-menu-item:focus-visible { background:var(--yellow-soft); }
        .rlw-block-menu-item b { font-size:11.5px; }
        .rlw-block-menu-item span { font-size:10.5px; color:var(--muted); white-space:nowrap; }

        /* reference drawer */
        .rlw-ref-layer { position:absolute; inset:0; z-index:95; display:flex; justify-content:flex-end; pointer-events:none; }
        .rlw-ref-mask { position:absolute; inset:0; background:rgba(22,32,25,.38); backdrop-filter:blur(1px); pointer-events:auto; }
        .rlw-ref-sheet { position:relative; width:min(760px, 88%); height:100%; display:flex; flex-direction:column; border-left:1.5px solid var(--ink); background:var(--surface); box-shadow:-20px 0 48px -28px rgba(15,27,19,.55); pointer-events:auto; animation:rlw-ref-in .22s cubic-bezier(.2,.8,.25,1) both; }
        .rlw-ref-head { display:flex; align-items:flex-start; justify-content:space-between; gap:12px; padding:16px 18px 13px; border-bottom:1px solid var(--line); }
        .rlw-ref-head-main { min-width:0; display:flex; flex-direction:column; gap:4px; }
        .rlw-ref-kind { font-size:10.5px; font-weight:600; letter-spacing:.08em; color:var(--green-deep); }
        .rlw-ref-head b { font-family:var(--serif); font-size:18px; line-height:1.45; overflow-wrap:anywhere; }
        .rlw-ref-sub { font-family:var(--mono); font-size:11px; line-height:1.5; color:var(--muted); overflow-wrap:anywhere; }
        .rlw-ref-head-actions { display:flex; align-items:center; gap:8px; }
        .rlw-ref-open { font-family:var(--sans); font-size:11px; color:var(--green-deep); white-space:nowrap; text-underline-offset:3px; }
        .rlw-ref-body { flex:1; min-height:0; background:var(--surface-2); }
        .rlw-ref-frame { display:block; width:100%; height:100%; border:0; background:#fff; }
        .rlw-ref-foot { padding:10px 18px; border-top:1px solid var(--line); background:var(--surface); font-size:11px; color:var(--muted); }
        .rlw-narrow .rlw-ref-sheet { width:100%; }
        @keyframes rlw-ref-in { from { transform:translateX(26px); opacity:.45; } to { transform:translateX(0); opacity:1; } }

        /* modals */
        .rlw-modal-layer { position:absolute; inset:0; z-index:85; display:flex; align-items:center; justify-content:center; padding:20px; }
        .rlw-modal-mask { position:absolute; inset:0; background:rgba(22,32,25,.42); backdrop-filter:blur(2px); }
        .rlw-modal { position:relative; width:590px; max-width:100%; max-height:calc(100% - 20px); overflow:auto; border:1.5px solid var(--ink); border-radius:22px; background:var(--surface); box-shadow:0 5px 0 rgba(15,27,19,.35), 0 34px 80px -28px rgba(15,27,19,.55); animation:rlw-modal-in .22s ease-out both; }
        .rlw-modal-head { display:flex; align-items:flex-start; justify-content:space-between; gap:14px; padding:17px 20px 14px; border-bottom:1px solid var(--line); }
        .rlw-modal-title { display:flex; align-items:center; gap:10px; }
        .rlw-modal-icon { width:36px; height:36px; flex:0 0 36px; display:grid; place-items:center; border:1px solid #dec27d; border-radius:12px; background:var(--yellow-soft); color:#70500b; }
        .rlw-modal-head b { font-family:var(--serif); font-size:15px; line-height:1.4; }
        .rlw-modal-close { width:32px; height:32px; flex:0 0 32px; display:grid; place-items:center; border:1px solid var(--line); border-radius:10px; background:var(--surface); color:var(--ink-soft); cursor:pointer; }
        .rlw-modal-close:hover { background:var(--surface-2); color:var(--ink); }
        .rlw-modal-body { padding:20px; }
        .rlw-modal-body h2 { margin:0 0 8px; font-family:var(--serif); font-size:23px; line-height:1.45; }
        .rlw-modal-body > p { margin:0 0 16px; font-size:12.5px; line-height:1.75; color:var(--muted); }
        .rlw-source { margin-bottom:8px; font-size:10.5px; color:var(--muted); }
        .rlw-question { margin:0 0 10px !important; font-family:var(--serif); font-size:22px !important; line-height:1.55 !important; }
        .rlw-reason { margin-bottom:12px; padding:9px 11px; border-radius:10px; background:var(--yellow-soft); color:#675012; font-size:11px; line-height:1.6; }
        .rlw-answer { width:100%; min-height:98px; padding:10px 11px; border:1px solid var(--line); border-radius:11px; background:var(--paper); color:var(--ink); font-size:12.5px; line-height:1.7; outline:none; resize:vertical; }
        .rlw-grade-row { display:flex; gap:7px; margin-top:10px; }
        .rlw-grade-row .rlw-btn { flex:1; }
        .rlw-foot-note { margin-top:10px; font-size:10px; line-height:1.6; color:var(--muted); }
        .rlw-formula-editor { width:100%; min-height:130px; padding:11px; border:1px solid var(--line); border-radius:12px; background:var(--paper); color:var(--ink); font-family:var(--mono); font-size:12px; line-height:1.65; outline:none; resize:vertical; }

        /* companion */
        .rlw-pet { position:absolute; right:22px; bottom:18px; z-index:55; display:flex; flex-direction:column; align-items:flex-end; pointer-events:none; }
        .rlw-pet > * { pointer-events:auto; }
        .rlw-pet-quip { max-width:210px; margin-bottom:8px; padding:8px 10px; border:1.5px solid var(--ink); border-radius:14px 14px 4px 14px; background:var(--surface); color:var(--ink); font-size:10.5px; line-height:1.55; box-shadow:0 3px 0 rgba(30,44,35,.16); transform-origin:bottom right; pointer-events:none; animation:rlw-pet-quip-in .22s ease-out both; }
        .rlw-pet-button { position:relative; width:96px; height:100px; padding:0; border:0; background:none; display:flex; flex-direction:column; align-items:center; justify-content:flex-end; cursor:pointer; }
        .rlw-pet-figure { display:block; width:78px; height:78px; transform-origin:50% 92%; filter:drop-shadow(0 5px 0 rgba(30,44,35,.16)); animation:rlw-pet-idle 3.4s ease-in-out infinite; }
        .rlw-pet-figure.rlw-pet-jump { animation:rlw-pet-jump .68s cubic-bezier(.34,1.56,.64,1) both; }
        .rlw-pet-figure.rlw-pet-spin { animation:rlw-pet-spin .72s cubic-bezier(.34,1.56,.64,1) both; }
        .rlw-pet-figure.rlw-pet-wiggle { animation:rlw-pet-wiggle .7s ease-in-out both; }
        .rlw-pet-figure.rlw-pet-flip { animation:rlw-pet-flip .78s cubic-bezier(.3,1.25,.5,1) both; }
        .rlw-pet-figure.rlw-pet-pop { animation:rlw-pet-pop .58s cubic-bezier(.34,1.56,.64,1) both; }
        .rlw-pet-figure.rlw-pet-love { animation:rlw-pet-love .78s ease-in-out both; }
        .rlw-pet-name { position:absolute; bottom:0; left:50%; transform:translateX(-50%); padding:2px 9px; border:1.5px solid var(--surface); border-radius:999px; background:var(--ink); color:#fbf8ee; font-size:9.5px; line-height:1.5; letter-spacing:.08em; box-shadow:0 2px 0 rgba(15,27,19,.3); }
        .rlw-pet-burst { position:absolute; inset:0; pointer-events:none; }
        .rlw-pet-burst i { position:absolute; left:39px; top:40px; width:8px; height:8px; border-radius:50%; opacity:0; animation:rlw-burst .65s ease-out both; }
        .rlw-pet-burst i:nth-child(1) { --dx:-30px; --dy:-25px; background:#ffc83d; animation-delay:.02s; }
        .rlw-pet-burst i:nth-child(2) { --dx:27px; --dy:-21px; background:#ef6e56; animation-delay:.07s; }
        .rlw-pet-burst i:nth-child(3) { --dx:-23px; --dy:8px; background:#1c8b58; animation-delay:.11s; }
        .rlw-pet-burst i:nth-child(4) { --dx:25px; --dy:12px; background:#3c6f9f; animation-delay:.15s; }
        .rlw-pet-bubble { position:relative; width:300px; max-width:min(300px, calc(100vw - 42px)); max-height:min(480px, 68vh); overflow-y:auto; margin-bottom:10px; padding:15px 16px 14px; border:1.5px solid var(--ink); border-radius:18px 18px 4px 18px; background:var(--surface); color:var(--ink); box-shadow:0 4px 0 rgba(30,44,35,.75), 0 24px 46px -30px rgba(15,27,19,.55); transform-origin:bottom right; animation:rlw-bubble-in .28s cubic-bezier(.2,.9,.3,1.2) both; }
        .rlw-pet-close { position:absolute; top:9px; right:9px; width:25px; height:25px; display:grid; place-items:center; padding:0; border:0; border-radius:8px; background:none; color:var(--muted); cursor:pointer; }
        .rlw-pet-close:hover { background:var(--surface-2); color:var(--ink); }
        .rlw-pet-bubble-head { display:flex; align-items:center; gap:6px; padding-right:24px; }
        .rlw-pet-bubble-name { font-size:10px; font-weight:600; letter-spacing:.05em; color:var(--green-deep); }
        .rlw-pet-bubble-tag { padding:2px 7px; border:1px solid #ebd089; border-radius:999px; background:var(--yellow-soft); color:#75540b; font-size:9px; }
        .rlw-pet-question { margin:9px 0 12px; font-family:var(--serif); font-size:15px; line-height:1.68; letter-spacing:-.005em; color:var(--ink); }
        .rlw-pet-form { display:flex; flex-direction:column; gap:7px; }
        .rlw-pet-input { width:100%; height:34px; padding:0 10px; border:1px solid var(--line-strong); border-radius:10px; background:var(--paper); color:var(--ink); font-size:11.5px; outline:none; }
        .rlw-pet-input::placeholder { color:#6b7569; }
        .rlw-pet-actions { display:flex; align-items:center; justify-content:flex-end; gap:8px; margin-top:7px; }
        .rlw-pet-primary { height:31px; padding:0 12px; border:1px solid var(--green-deep); border-radius:9px; background:var(--green-deep); color:#fffdf7; font-size:11px; font-weight:600; cursor:pointer; box-shadow:0 2px 0 #0b3621; }
        .rlw-pet-primary:hover { background:#0f5737; }
        .rlw-pet-primary:disabled { opacity:.42; cursor:default; }
        .rlw-pet-link { height:31px; padding:0 4px; border:0; background:none; color:var(--green-deep); font-size:10.5px; cursor:pointer; }
        .rlw-pet-link:hover { text-decoration:underline; text-underline-offset:3px; }

        /* responsive states (panel width from ResizeObserver) */
        .rlw-compact .rlw-map { position:absolute; top:0; bottom:0; left:0; z-index:46; width:min(282px, 86%); flex:none; visibility:hidden; transform:translateX(-103%); transition:transform .28s cubic-bezier(.2,.8,.2,1), visibility .28s; box-shadow:18px 0 50px -26px rgba(30,44,35,.5); }
        .rlw-compact .rlw-map.is-open { visibility:visible; transform:translateX(0); }
        .rlw-compact .rlw-map-toggle { display:inline-flex; }
        .rlw-compact .rlw-map-scrim { display:block; position:absolute; inset:0; z-index:45; padding:0; border:0; background:rgba(22,32,25,.34); cursor:pointer; opacity:0; pointer-events:none; transition:opacity .22s ease; }
        .rlw-compact .rlw-map-scrim.is-open { opacity:1; pointer-events:auto; }
        .rlw-nomargin .rlw-margin { display:none; }
        .rlw-nomargin .rlw-reader-wrap { grid-template-columns:minmax(0,1fr); max-width:760px; }
        .rlw-nomargin .rlw-inline-notes { display:block; }
        .rlw-narrow .rlw-head { gap:8px; padding:0 12px; }
        .rlw-narrow .rlw-brand-text small { display:none; }
        .rlw-narrow .rlw-tabs { gap:0; }
        .rlw-narrow .rlw-tab { padding:0 8px; }
        .rlw-narrow .rlw-tab span { display:none; }
        .rlw-narrow .rlw-coin-chip span { display:none; }
        .rlw-narrow .rlw-home-inner { padding:18px 16px 86px; gap:18px; }
        .rlw-narrow .rlw-hero { grid-template-columns:1fr; padding:24px 20px 22px; gap:18px; }
        .rlw-narrow .rlw-hero h1 { font-size:30px; }
        .rlw-narrow .rlw-ticket { transform:none; }
        .rlw-narrow .rlw-stats { grid-template-columns:repeat(2, minmax(0,1fr)); }
        .rlw-narrow .rlw-level-grid, .rlw-narrow .rlw-wiki-grid { grid-template-columns:1fr; }
        .rlw-narrow .rlw-pouch-grid { grid-template-columns:1fr; }
        .rlw-narrow .rlw-section-head { align-items:flex-start; flex-direction:column; gap:4px; }
        .rlw-narrow .rlw-section-head .rlw-link { align-self:flex-start; }
        .rlw-narrow .rlw-article { padding:24px 18px 90px; }
        .rlw-narrow .rlw-reader-wrap { padding:24px 18px 110px; }
        .rlw-narrow .rlw-doc-head h1 { font-size:27px; }
        .rlw-narrow .rlw-md { font-size:16.5px; }
        .rlw-narrow .rlw-wiki-view { flex-direction:column; }
        .rlw-narrow .rlw-list { width:100%; flex:0 0 190px; border-right:0; border-bottom:1px solid var(--line); }
        .rlw-narrow .rlw-list-scroll { display:flex; gap:6px; overflow-x:auto; overflow-y:hidden; padding:0 8px 8px; }
        .rlw-narrow .rlw-item { min-width:170px; margin-bottom:0; }
        .rlw-narrow .rlw-tree-wrap { padding:24px 16px 90px; }
        .rlw-narrow .rlw-tree { padding:15px; }
        .rlw-narrow .rlw-tree-branches { margin-top:15px; padding-left:12px; }
        .rlw-narrow .rlw-tree-pages { margin-left:8px; padding-left:10px; }
        .rlw-narrow .rlw-tree-ch-meta { display:none; }
        .rlw-narrow .rlw-pet { right:12px; bottom:10px; }
        .rlw-narrow .rlw-pet-figure { width:66px; height:66px; }
        .rlw-narrow .rlw-pet-button { width:84px; height:90px; }
        .rlw-narrow .rlw-pet-name { font-size:9px; }
        .rlw-narrow .rlw-toasts { right:12px; }
        .rlw-narrow .rlw-due-banner { flex-wrap:wrap; }
        .rlw-narrow .rlw-due-text { flex-basis:calc(100% - 50px); }

        @keyframes rlw-spin { to { transform:rotate(360deg); } }
        @keyframes rlw-hop { 0% { transform:translateY(0) scale(1); } 35% { transform:translateY(-16px) scale(1.03,.97); } 60% { transform:translateY(-5px) scale(.98,1.02); } 80% { transform:translateY(-2px) scale(1); } 100% { transform:translateY(0) scale(1); } }
        @keyframes rlw-stamp-in { 0% { transform:scale(.45) rotate(-16deg); opacity:.2; } 65% { transform:scale(1.14) rotate(4deg); opacity:1; } 100% { transform:scale(1) rotate(-4deg); opacity:1; } }
        @keyframes rlw-coin-pop { 0% { transform:scale(.3) rotate(-18deg); opacity:0; } 65% { transform:scale(1.22) rotate(4deg); opacity:1; } 100% { transform:scale(1) rotate(0); opacity:1; } }
        @keyframes rlw-note-pulse { 0% { box-shadow:0 0 0 0 rgba(28,139,88,.35); } 100% { box-shadow:0 0 0 12px rgba(28,139,88,0); } }
        @keyframes rlw-pop-in { from { opacity:0; } to { opacity:1; } }
        @keyframes rlw-toast-in { from { opacity:0; transform:translateY(-6px); } to { opacity:1; transform:translateY(0); } }
        @keyframes rlw-bubble-in { from { opacity:0; transform:translateY(8px) scale(.94); } to { opacity:1; transform:translateY(0) scale(1); } }
        @keyframes rlw-modal-in { from { opacity:0; transform:translateY(8px) scale(.985); } to { opacity:1; transform:translateY(0) scale(1); } }
        @keyframes rlw-pet-quip-in { from { opacity:0; transform:translateY(6px) scale(.96); } to { opacity:1; transform:translateY(0) scale(1); } }
        @keyframes rlw-burst { 0% { opacity:0; transform:translate(0,0) scale(.4); } 25% { opacity:1; } 100% { opacity:0; transform:translate(var(--dx), var(--dy)) scale(1); } }
        @keyframes rlw-pet-idle { 0%, 100% { transform:translateY(0) rotate(0); } 50% { transform:translateY(-3px) rotate(-1deg); } }
        @keyframes rlw-pet-jump { 0% { transform:translateY(0) scale(1); } 20% { transform:translateY(-18px) scale(.98,1.03); } 45% { transform:translateY(-27px) scale(1.03,.97); } 68% { transform:translateY(-8px) scale(1.01,.99); } 84% { transform:translateY(2px) scale(.98,1.02); } 100% { transform:translateY(0) scale(1); } }
        @keyframes rlw-pet-spin { 0% { transform:rotate(0) translateY(0) scale(1); } 42% { transform:rotate(175deg) translateY(-13px) scale(.95); } 100% { transform:rotate(360deg) translateY(0) scale(1); } }
        @keyframes rlw-pet-wiggle { 0%,100% { transform:rotate(0) translateY(0); } 16% { transform:rotate(-11deg) translateY(-3px); } 33% { transform:rotate(11deg) translateY(-2px); } 50% { transform:rotate(-8deg); } 66% { transform:rotate(8deg); } 82% { transform:rotate(-4deg); } }
        @keyframes rlw-pet-flip { 0% { transform:rotateY(0) translateY(0) scale(1); } 46% { transform:rotateY(180deg) translateY(-14px) scale(.92); } 100% { transform:rotateY(360deg) translateY(0) scale(1); } }
        @keyframes rlw-pet-pop { 0% { transform:scale(1); } 27% { transform:scale(1.16,.9); } 52% { transform:scale(.94,1.1); } 78% { transform:scale(1.06,.96); } 100% { transform:scale(1); } }
        @keyframes rlw-pet-love { 0% { transform:translateY(0) scale(1); } 28% { transform:translateY(-11px) scale(1.07); } 52% { transform:translateY(-5px) scale(1.02); } 74% { transform:translateY(-12px) scale(1.05); } 100% { transform:translateY(0) scale(1); } }
        .rlw-pet-figure.rlw-pet-jump .rlw-pet-burst i { background:#ffc83d; }
        .rlw-pet-figure.rlw-pet-jump { transform-style:preserve-3d; }

        @media (prefers-reduced-motion: reduce) {
          .rlw *, .rlw *::before, .rlw *::after { animation-duration:.01ms !important; animation-iteration-count:1 !important; transition-duration:.01ms !important; scroll-behavior:auto !important; }
        }

      `)
    }

    function moveBlock(root, block, direction) {
      if (direction < 0) {
        const previous = block.previousElementSibling
        if (previous) root.insertBefore(block, previous)
      } else {
        const next = block.nextElementSibling
        if (next) root.insertBefore(next, block)
      }
    }

    function serializeChapter(root) {
      const clone = root.cloneNode(true)
      clone.querySelectorAll('.rlw-block-tools').forEach((node) => node.remove())
      for (const span of [...clone.querySelectorAll('[data-rlw-ref]')]) {
        const kind = span.getAttribute('data-rlw-ref')
        const title = span.getAttribute('data-ref-title') || ''
        const anchor = document.createElement('a')
        if (kind === 'material') {
          const id = span.getAttribute('data-material') || String(span.textContent || '').trim()
          if (!id) continue
          anchor.className = 'rlw-material'
          anchor.setAttribute('data-material', id)
          if (title) anchor.setAttribute('title', title)
        } else if (kind === 'external') {
          const href = span.getAttribute('data-href') || ''
          if (!href) continue
          anchor.setAttribute('href', href)
          if (title) anchor.setAttribute('title', title)
        } else {
          continue
        }
        const extraRaw = span.getAttribute('data-rlw-attrs')
        if (extraRaw) {
          try {
            const extra = JSON.parse(extraRaw)
            for (const name of ['target', 'rel', 'class', 'id']) {
              if (typeof extra?.[name] === 'string') anchor.setAttribute(name, extra[name])
            }
          } catch { /* 旧版本或手改坏的属性就忽略 */ }
        }
        anchor.innerHTML = span.innerHTML
        span.replaceWith(anchor)
      }
      const blocks = [...clone.querySelectorAll('.rlw-block')]
      for (const block of blocks) {
        block.classList.remove('rlw-block')
        block.removeAttribute('contenteditable')
        block.removeAttribute('spellcheck')
      }
      return clone.innerHTML
    }

    function stripFirstHeading(html) {
      return String(html || '').replace(/^\s*<h1[^>]*>[\s\S]*?<\/h1>\s*/i, '')
    }

    function cleanChapter(markdown) {
      return String(markdown || '')
        .replace(/<summary>(.*?)<\/summary>/gs, '**$1**')
        .replace(/<\/?details>/g, '')
        .replace(/<[^>]+>/g, '')
    }

    function renderMarkdown(markdown) {
      const text = String(markdown || '').replace(/^---\n[\s\S]*?\n---\n?/, '')
      const lines = text.split('\n')
      const nodes = []
      let i = 0
      let key = 0
      let skippedTitle = false
      while (i < lines.length) {
        const line = lines[i]
        if (line.startsWith('```')) {
          const lang = line.slice(3).trim()
          const body = []
          i += 1
          while (i < lines.length && !lines[i].startsWith('```')) { body.push(lines[i]); i += 1 }
          i += 1
          nodes.push(h('pre', { key: key++ }, h('code', { 'data-lang': lang }, body.join('\n'))))
          continue
        }
        if (line.trim().startsWith('<!--')) {
          i += 1
          while (i < lines.length && !lines[i - 1].includes('-->')) i += 1
          continue
        }
        const heading = /^(#{1,4})\s+(.*)$/.exec(line)
        if (heading) {
          const level = Math.min(4, heading[1].length)
          if (level === 1 && !skippedTitle) { skippedTitle = true; i += 1; continue }
          nodes.push(h(`h${level}`, { key: key++ }, inline(heading[2])))
          i += 1
          continue
        }
        if (/^>\s?/.test(line)) {
          const body = []
          while (i < lines.length && /^>\s?/.test(lines[i])) { body.push(lines[i].replace(/^>\s?/, '')); i += 1 }
          nodes.push(h('blockquote', { key: key++ }, inline(body.join(' '))))
          continue
        }
        if (/^[-*](?:\s+|$)/.test(line)) {
          const items = []
          while (i < lines.length && /^[-*](?:\s+|$)/.test(lines[i])) { items.push(lines[i].replace(/^[-*]\s?/, '')); i += 1 }
          const clean = items.filter((item) => item.trim())
          if (clean.length) nodes.push(h('ul', { key: key++ }, clean.map((item, idx) => h('li', { key: idx }, inline(item)))))
          continue
        }
        if (/^\d+\.\s+/.test(line)) {
          const items = []
          while (i < lines.length && /^\d+\.\s+/.test(lines[i])) { items.push(lines[i].replace(/^\d+\.\s+/, '')); i += 1 }
          const clean = items.filter((item) => item.trim())
          if (clean.length) nodes.push(h('ol', { key: key++ }, clean.map((item, idx) => h('li', { key: idx }, inline(item)))))
          continue
        }
        if (/^---+$/.test(line.trim())) { nodes.push(h('hr', { key: key++ })); i += 1; continue }
        if (!line.trim()) { i += 1; continue }
        const body = [line]
        i += 1
        while (i < lines.length && lines[i].trim() && !/^(#{1,4})\s+|^[-*]\s+|^\d+\.\s+|^>|^```/.test(lines[i])) {
          body.push(lines[i]); i += 1
        }
        nodes.push(h('p', { key: key++ }, inline(body.join(' '))))
      }
      return nodes
    }

    function inline(text) {
      const out = []
      const re = /(\*\*[^*]+\*\*|`[^`]+`|\[[^\]]+\]\([^)]+\)|\$[^$]+\$)/g
      let last = 0
      let match
      let i = 0
      while ((match = re.exec(text)) !== null) {
        if (match.index > last) out.push(text.slice(last, match.index))
        const token = match[0]
        if (token.startsWith('**')) out.push(h('strong', { key: `s${i++}` }, token.slice(2, -2)))
        else if (token.startsWith('`')) out.push(h('code', { key: `c${i++}` }, token.slice(1, -1)))
        else if (token.startsWith('$')) out.push(h('code', { key: `m${i++}`, className: 'math' }, token.slice(1, -1)))
        else {
          const link = /^\[([^\]]+)\]\(([^)]+)\)$/.exec(token)
          if (link) out.push(h('a', { key: `a${i++}`, href: safeHref(link[2]), target: link[2].startsWith('http') ? '_blank' : undefined, rel: 'noreferrer' }, link[1]))
          else out.push(token)
        }
        last = match.index + token.length
      }
      if (last < text.length) out.push(text.slice(last))
      return out
    }

    function safeHref(raw) {
      const value = String(raw || '').trim()
      if (/^(https?:|mailto:|\/|#|pages\/|\.\/)/.test(value)) return value
      return '#'
    }

    return {
      inject: ['slots'],
      apply(ctx) {
        ctx.inject(['slots'], (sub) => {
          const slots = sub.slots
          if (!slots) return
          slots.inject('main', () => {
            slots.register({ name: 'main', key: PANEL_ID }, App)
          })
          slots.inject('sidebar.panellist', () => {
            slots.register({ name: 'sidebar.panellist', id: PANEL_ID, order: 45, label: '学习' }, Icon)
          })
        })
      },
    }
  },
})
