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
      { id: 'nod', label: '点了点头' },
      { id: 'shake', label: '摇了摇头' },
      { id: 'sleep', label: '打了个盹' },
      { id: 'dance', label: '扭了扭身子' },
      { id: 'charge', label: '蓄了一下力' },
      { id: 'stretch', label: '伸了个懒腰' },
      { id: 'think', label: '想了想' },
    ]
    const PET_ANIM_MS = {
      jump: 760, spin: 800, wiggle: 760, flip: 860, pop: 660, love: 820,
      nod: 720, shake: 800, sleep: 2600, dance: 1300, charge: 1000, stretch: 1250, think: 1500,
    }
    const PET_QUIPS = {
      head: ['呼噜呼噜……', '这里最软，我记下了。', '摸头可以，别忘了看书。'],
      body: ['蹦一下！', '这句我陪你读完。', '抓不到我。'],
      double: ['翻个跟头，顺便考你一下。', '转个圈——题来啦！'],
      sleep: ['我眯一会儿，你慢慢读。', '坐好了，有事叫我。'],
      charge: ['蓄力中……', '再按一会儿……'],
      burst: ['噗——吓到了吗？', '满格！'],
      wheel: ['滚一圈！', '转呀转。'],
      pat: ['再摸一下。', '我在这儿呢。', '乖。'],
      quiz: ['来，看看你真懂了没。', '读到这里，考你一道。'],
      ask: ['你问，我想。', '问吧，我听着。'],
      correct: ['这题拿下了。', '嗯，抓住关键了。'],
      wrong: ['再看一眼原文。', '差一点点，别急。'],
    }
    function pickPetQuip(list) {
      const pool = Array.isArray(list) && list.length ? list : PET_QUIPS.head
      return pool[Math.floor(Math.random() * pool.length)]
    }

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
      maze: [
        ['path', { d: 'M4 5h16v14H7V8h11v8h-7v-4h3', strokeLinejoin: 'miter', strokeLinecap: 'square' }],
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
      play: [['path', { d: 'M8 5.5v13l10-6.5z', fill: 'currentColor', stroke: 'none' }]],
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
      help: [
        ['circle', { cx: 12, cy: 12, r: 8.5 }],
        ['path', { d: 'M9.5 9.3a2.6 2.6 0 1 1 3.8 2.3c-.9.5-1.3 1-1.3 2', strokeLinecap: 'round' }],
        ['circle', { cx: 12, cy: 16.5, r: 1, fill: 'currentColor', stroke: 'none' }],
      ],
      heart: [
        ['path', { d: 'M12 20s-7-4.3-7-9.3A3.9 3.9 0 0 1 12 8a3.9 3.9 0 0 1 7 2.7c0 5-7 9.3-7 9.3z', strokeLinejoin: 'round' }],
      ],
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

    function PanelIcon(props) {
      return h(Icon, { name: 'maze', size: (props && props.size) || 18, className: props && props.className })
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
        h('path', {
          d: 'M8 0.9 14.3 4.6v6.8L8 15.1 1.7 11.4V4.6z',
          fill: lit ? '#ffb547' : 'none',
          stroke: lit ? '#ffe0a0' : '#45627f',
          strokeWidth: 1,
          strokeLinejoin: 'round',
        }),
        h('path', {
          d: 'M8 4.2 11.5 6.2v3.6L8 11.8 4.5 9.8V6.2z',
          fill: lit ? '#1c1308' : 'none',
          stroke: lit ? '#ffce7e' : '#3d5874',
          strokeWidth: 0.85,
          strokeLinejoin: 'round',
        }),
        h('circle', {
          cx: 8,
          cy: 8,
          r: lit ? 1.05 : 0.8,
          fill: lit ? '#5be7ff' : 'none',
          stroke: lit ? 'none' : '#3d5874',
          strokeWidth: 0.8,
        }),
      )
    }

    function PetFace(props) {
      const size = props.size || 76
      const ink = '#07131f'
      const mood = props.mood || ''
      const eyesClosed = mood === 'happy' || mood === 'sleepy'
      const eyes = eyesClosed
        ? h('g', { className: 'rlw-pet-eyes is-closed' },
            h('path', { d: 'M33.6 51.2c1.9-3.2 6.6-3.2 8.7 0', fill: 'none', stroke: ink, strokeWidth: 1.7, strokeLinecap: 'round' }),
            h('path', { d: 'M52.8 51.2c1.9-3.2 6.6-3.2 8.7 0', fill: 'none', stroke: ink, strokeWidth: 1.7, strokeLinecap: 'round' }),
          )
        : h('g', { className: 'rlw-pet-eyes' },
            h('ellipse', { cx: 38.5, cy: 51, rx: 5.1, ry: 5.7, fill: '#eaf6ff', stroke: ink, strokeWidth: 1.3 }),
            h('ellipse', { cx: 57.5, cy: 51, rx: 5.1, ry: 5.7, fill: '#eaf6ff', stroke: ink, strokeWidth: 1.3 }),
            h('g', { className: 'rlw-pet-pupils' },
              h('ellipse', { cx: 38.5, cy: 51, rx: 2.7, ry: 3.4, fill: ink }),
              h('circle', { cx: 37.4, cy: 49.6, r: 1.05, fill: '#5be7ff' }),
              h('ellipse', { cx: 57.5, cy: 51, rx: 2.7, ry: 3.4, fill: ink }),
              h('circle', { cx: 56.4, cy: 49.6, r: 1.05, fill: '#5be7ff' }),
            ),
          )
      const mouth = mood === 'happy'
        ? h('path', { d: 'M42.8 59.2c1.5 3.1 3.5 4.4 5.2 4.4 1.7 0 3.7-1.3 5.2-4.4z', fill: '#6a3f18', stroke: ink, strokeWidth: 1.3, strokeLinejoin: 'round' })
        : mood === 'oops'
          ? h('path', { d: 'M43.2 61.5c1.6-1.7 3.1-1.7 4.7 0 1.6 1.7 3.1 1.7 4.7 0', fill: 'none', stroke: ink, strokeWidth: 1.5, strokeLinecap: 'round' })
          : mood === 'sleepy'
            ? h('path', { d: 'M44.2 61.2h7.6', fill: 'none', stroke: ink, strokeWidth: 1.5, strokeLinecap: 'round' })
            : mood === 'think'
              ? h('ellipse', { cx: 48, cy: 61.5, rx: 2.4, ry: 2.9, fill: 'none', stroke: ink, strokeWidth: 1.5 })
              : h('path', { d: 'M42.5 59.6c1.2 2 2.8 2.9 4.8 2.9 1.9 0 3.5-.9 4.8-2.9', fill: 'none', stroke: ink, strokeWidth: 1.5, strokeLinecap: 'round' })
      return h('svg', {
        width: size,
        height: size,
        viewBox: '0 0 96 96',
        className: `${props.className || 'rlw-pet-face'}${mood ? ` is-${mood}` : ''}`,
        'aria-hidden': true,
      },
        h('g', { className: 'rlw-pet-tail' },
          h('path', { d: 'M75 67c13 0 14-16 5-19', fill: 'none', stroke: '#a8641e', strokeWidth: 5, strokeLinecap: 'round' }),
          h('circle', { cx: 81.5, cy: 48.5, r: 2.4, fill: '#5be7ff', opacity: 0.9 }),
        ),
        h('g', { className: 'rlw-pet-antenna' },
          h('path', { d: 'M48 28c0-8 0-12 4-16', fill: 'none', stroke: ink, strokeWidth: 1.8, strokeLinecap: 'round' }),
          h('circle', { cx: 53, cy: 12, r: 3.2, fill: '#5be7ff', stroke: ink, strokeWidth: 1.2 }),
        ),
        h('g', { className: 'rlw-pet-ear rlw-pet-ear-l' },
          h('path', { d: 'M26 38C18 30 20 18 27 17c6-1 10 5 11 13z', fill: '#d7943f', stroke: ink, strokeWidth: 1.8, strokeLinejoin: 'round' }),
          h('path', { d: 'M26.5 34c-2-3.5-1-7.5 1-9.5 2 2 3.6 5 4.5 8.5z', fill: '#8a4f1c', opacity: 0.6 }),
        ),
        h('g', { className: 'rlw-pet-ear rlw-pet-ear-r' },
          h('path', { d: 'M70 38c8-8 6-20-1-21-6-1-10 5-11 13z', fill: '#d7943f', stroke: ink, strokeWidth: 1.8, strokeLinejoin: 'round' }),
          h('path', { d: 'M69.5 34c2-3.5 1-7.5-1-9.5-2 2-3.6 5-4.5 8.5z', fill: '#8a4f1c', opacity: 0.6 }),
        ),
        h('path', { d: 'M26 40c6-7 12-10 22-10s16 3 22 10', fill: 'none', stroke: ink, strokeWidth: 1.8, strokeLinecap: 'round' }),
        h('ellipse', { cx: 48, cy: 55, rx: 30, ry: 28, fill: '#d7943f', stroke: ink, strokeWidth: 1.8 }),
        h('ellipse', { cx: 48, cy: 65, rx: 20, ry: 16, fill: '#f1dfbd', opacity: 0.95 }),
        h('path', { d: 'M48 34l2.3 3.1-2.3 3.1-2.3-3.1z', fill: '#5be7ff', stroke: '#0b2230', strokeWidth: 1 }),
        eyes,
        mouth,
        mood === 'oops' ? h('path', { className: 'rlw-pet-sweat', d: 'M77 29c2.4 4 3.5 6.4 3.5 7.8a3.5 3.5 0 0 1-7 0c0-1.4 1.1-3.8 3.5-7.8z', fill: '#9bd0ee', stroke: '#5f97ba', strokeWidth: 1.2 }) : null,
        h('ellipse', { cx: 27.5, cy: 60.5, rx: 5.2, ry: 3.2, fill: '#d9713c', opacity: 0.4 }),
        h('ellipse', { cx: 68.5, cy: 60.5, rx: 5.2, ry: 3.2, fill: '#d9713c', opacity: 0.4 }),
        h('path', { d: 'M28 74c12 5 28 5 40 0', fill: 'none', stroke: '#278ba5', strokeWidth: 4, strokeLinecap: 'round' }),
        h('path', { d: 'M70 75c2 4 2 8 0 11l-4-1c1-3 1-6 0-8z', fill: '#278ba5' }),
        h('circle', { cx: 48, cy: 75.5, r: 3.2, fill: '#5be7ff', stroke: '#08202d', strokeWidth: 1 }),
        h('ellipse', { cx: 37, cy: 84, rx: 8.5, ry: 5.5, fill: '#b96f24', stroke: ink, strokeWidth: 1.7 }),
        h('ellipse', { cx: 59, cy: 84, rx: 8.5, ry: 5.5, fill: '#b96f24', stroke: ink, strokeWidth: 1.7 }),
      )
    }

    function chapterShortTitle(title) {
      return String(title || '').replace(/^第\s*\d+\s*章\s*[·:：-]?\s*/, '') || String(title || '')
    }

    function referenceKindLabel(item) {
      const kind = String(item?.kind || '').toLowerCase()
      if (kind === 'paper') return '论文'
      if (kind === 'code' || kind === 'github' || kind === 'repo') return '代码'
      if (kind === 'lecture' || kind === 'slides') return '讲义'
      if (item?.type === 'material') return '讲义'
      return '外链'
    }

    /**
     * 抽屉里 iframe 的地址。
     * 论文候选（带本地 PDF 的外链）和带原文高亮的素材走本地 PDF 阅读器：
     * 跳页 + 高亮 data-highlight 的原句。普通讲义仍用浏览器自带 PDF 查看器定位页码。
     */
    function referenceFrameSrc(item) {
      const page = /^\d+$/.test(String(item?.page || '')) ? String(item.page) : ''
      const localId = item?.type === 'material' ? item.id : item?.localMaterial
      const highlight = String(item?.highlight || '').trim()
      if (localId && (item.type === 'external' || highlight)) {
        const params = new URLSearchParams({ id: localId, page: page || '1' })
        if (highlight) params.set('hl', highlight)
        if (item.title) params.set('title', item.title)
        return `/learning/api/paper/view?${params.toString()}`
      }
      if (item?.type === 'material') {
        return `/learning/api/material/file?id=${encodeURIComponent(item.id)}${page ? `#page=${page}` : ''}`
      }
      if (item?.localMaterial) {
        return `/learning/api/material/file?id=${encodeURIComponent(item.localMaterial)}${page ? `#page=${page}` : ''}`
      }
      return item?.href || ''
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
        for (const name of ['target', 'rel', 'class', 'id', 'aria-label']) {
          if (anchor.hasAttribute(name)) extra[name] = anchor.getAttribute(name)
        }
        if (Object.keys(extra).length) span.setAttribute('data-rlw-attrs', JSON.stringify(extra))
      }
      const pageOf = (anchor, fragment) => {
        const explicit = String(anchor.getAttribute('data-page') || '').trim()
        const raw = explicit || String(fragment || '').trim() || String(anchor.getAttribute('data-loc') || '').trim()
        if (!raw) return ''
        return /\d+/.exec(raw)?.[0] || ''
      }
      const leadingPageOf = (value) => {
        const match = /^\s*pp?\.\s*(\d+)/i.exec(String(value || ''))
        return match ? match[1] : ''
      }
      /** 候选行里链接后面那半句「—— 它支撑的观点」；写进 span，抽屉里高亮显示。 */
      const pointOf = (anchor) => {
        const item = anchor.closest?.('.rlw-ref-item')
        if (!item) return ''
        const copy = item.cloneNode(true)
        for (const link of copy.querySelectorAll('a')) link.remove()
        return String(copy.textContent || '').replace(/^[\s—–-]+/, '').trim()
      }
      for (const anchor of [...holder.querySelectorAll('a.rlw-material, a[href]')]) {
        const href = anchor.getAttribute('href') || ''
        const materialAttr = anchor.getAttribute('data-material') || ''
        const isMaterial = Boolean(materialAttr)
          || anchor.classList.contains('rlw-material')
          || /^material:/i.test(href)
        const inRefs = Boolean(anchor.closest('.rlw-refs'))
        const anchorText = String(anchor.textContent || '').trim()
        if (isMaterial) {
          let id = materialAttr
          let fragment = ''
          if (!id && /^material:/i.test(href)) {
            const rest = href.slice(href.indexOf(':') + 1)
            const hash = rest.indexOf('#')
            id = hash >= 0 ? rest.slice(0, hash) : rest
            fragment = hash >= 0 ? rest.slice(hash + 1) : ''
          }
          if (!id) id = anchorText
          if (!id) continue
          const page = pageOf(anchor, fragment)
          const loc = anchor.getAttribute('data-loc') || (page ? `p.${page}` : '')
          const kind = anchor.getAttribute('data-kind') || 'lecture'
          const title = anchor.getAttribute('data-ref-title') || anchor.getAttribute('title') || anchorText || id
          const highlight = anchor.getAttribute('data-highlight') || ''
          const point = pointOf(anchor)
          if (!inRefs) {
            record(`material:${id}:${loc || page}`, { type: 'material', id, code: id, title, page, loc, kind, highlight, point })
          }
          const span = document.createElement('span')
          span.className = 'rlw-ref-inline'
          span.setAttribute('role', 'button')
          span.setAttribute('tabindex', '0')
          span.setAttribute('data-rlw-ref', 'material')
          span.setAttribute('data-material', id)
          span.setAttribute('data-kind', kind)
          if (page) span.setAttribute('data-page', page)
          if (loc) span.setAttribute('data-loc', loc)
          if (highlight) span.setAttribute('data-highlight', highlight)
          if (point) span.setAttribute('data-point', point)
          span.setAttribute('data-ref-title', title)
          span.setAttribute('title', loc ? `${title} · ${loc}` : title)
          if (anchor.getAttribute('aria-label')) span.setAttribute('aria-label', anchor.getAttribute('aria-label'))
          extraAttributes(anchor, span)
          span.innerHTML = anchor.innerHTML || id
          anchor.replaceWith(span)
          continue
        }
        if (!/^https?:\/\//i.test(href)) continue
        const title = anchor.getAttribute('data-ref-title') || anchor.getAttribute('title') || anchorText || href
        const loc = anchor.getAttribute('data-loc') || ''
        const kind = anchor.getAttribute('data-kind') || 'link'
        const localMaterial = anchor.getAttribute('data-local-material') || ''
        const page = String(anchor.getAttribute('data-page') || '').trim() || leadingPageOf(loc)
        const highlight = anchor.getAttribute('data-highlight') || ''
        const point = pointOf(anchor)
        if (!inRefs) {
          record(`external:${href}:${loc}:${page}`, { type: 'external', id: href, href, title, loc, kind, localMaterial, page, highlight, point })
        }
        const span = document.createElement('span')
        span.className = 'rlw-ref-inline'
        span.setAttribute('role', 'button')
        span.setAttribute('tabindex', '0')
        span.setAttribute('data-rlw-ref', 'external')
        span.setAttribute('data-href', href)
        span.setAttribute('data-kind', kind)
        if (localMaterial) span.setAttribute('data-local-material', localMaterial)
        if (loc) span.setAttribute('data-loc', loc)
        if (page) span.setAttribute('data-page', page)
        if (highlight) span.setAttribute('data-highlight', highlight)
        if (point) span.setAttribute('data-point', point)
        span.setAttribute('data-ref-title', title)
        span.setAttribute('title', loc ? `${title} · ${loc}` : title)
        if (anchor.getAttribute('aria-label')) span.setAttribute('aria-label', anchor.getAttribute('aria-label'))
        extraAttributes(anchor, span)
        span.innerHTML = anchor.innerHTML || href
        anchor.replaceWith(span)
      }
      return { html: holder.innerHTML, refs: [...refs.values()] }
    }

    /**
     * 章节目录：从正文 H2 / H3 生成，并确保每节都有可跳转的 id。
     * 只读 HTML 字符串，不改变内容。
     */
    function extractChapterToc(html) {
      const holder = document.createElement('div')
      holder.innerHTML = String(html || '')
      const toc = []
      const used = new Set()
      let n = 0
      for (const heading of [...holder.querySelectorAll('h2, h3')]) {
        n += 1
        let id = String(heading.getAttribute('id') || '').trim()
        if (!id || used.has(id)) {
          const base = id || `rlw-sec-${n}`
          id = used.has(base) ? `${base}-${n}` : base
          heading.setAttribute('id', id)
        }
        used.add(id)
        const copy = heading.cloneNode(true)
        copy.querySelectorAll('annotation').forEach((node) => node.remove())
        const text = String(copy.textContent || '').replace(/\s+/g, ' ').trim()
        if (text) toc.push({ id, level: heading.tagName === 'H3' ? 3 : 2, text })
      }
      markChapterBlocks(holder)
      return { html: holder.innerHTML, toc }
    }

    /** 给正文段落打上纸面编辑台的语义标记（实验 / 问题 / 观察）。 */
    function markChapterBlocks(root) {
      if (!root) return
      const blocks = [...root.children].filter((el) => el.nodeType === 1 && !['STYLE', 'SCRIPT'].includes(el.tagName))
      for (const block of blocks) {
        if (block.tagName !== 'P') continue
        block.classList.remove('rlw-lab', 'rlw-question', 'rlw-lab-note')
        const text = String(block.textContent || '').trimStart()
        if (/^【实验/.test(text)) block.classList.add('rlw-lab')
        else if (/^【问题】/.test(text)) block.classList.add('rlw-question')
        else if (/^【?(?:预期现象|这个实验要推翻的信念)/.test(text)) block.classList.add('rlw-lab-note')
      }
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
        if (block.matches?.('.rlw-refs, [data-rlw-inline-notes]')) continue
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
      const [mazeGameOpen, setMazeGameOpen] = React.useState(false)
      const [panelWidth, setPanelWidth] = React.useState(0)
      const [notePop, setNotePop] = React.useState(null)
      const [activeNoteId, setActiveNoteId] = React.useState('')
      const [petBubble, setPetBubble] = React.useState(false)
      const [petTab, setPetTab] = React.useState('quiz')
      const [petChallenge, setPetChallenge] = React.useState(null)
      const [petPick, setPetPick] = React.useState('')
      const [petVerdict, setPetVerdict] = React.useState(null)
      const [petQuizLoading, setPetQuizLoading] = React.useState(false)
      const [petJudging, setPetJudging] = React.useState(false)
      const [petQuizError, setPetQuizError] = React.useState('')
      const [petAnswer, setPetAnswer] = React.useState('')
      const [petSaving, setPetSaving] = React.useState(false)
      const [petAskInput, setPetAskInput] = React.useState('')
      const [petAskMessages, setPetAskMessages] = React.useState([])
      const [petAskLoading, setPetAskLoading] = React.useState(false)
      const [petAskError, setPetAskError] = React.useState('')
      const [petMood, setPetMood] = React.useState('')
      const [petMoodNonce, setPetMoodNonce] = React.useState(0)
      const [petAnim, setPetAnim] = React.useState('')
      const [petAnimNonce, setPetAnimNonce] = React.useState(0)
      const [petQuip, setPetQuip] = React.useState('')
      const [petQuipNonce, setPetQuipNonce] = React.useState(0)
      const rootRef = React.useRef(null)
      const articleRef = React.useRef(null)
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
      const [reviewDone, setReviewDone] = React.useState(false)
      const [referenceSheet, setReferenceSheet] = React.useState(null)
      const [readerProgress, setReaderProgress] = React.useState(0)
      const [tocOpen, setTocOpen] = React.useState(false)
      const [activeSection, setActiveSection] = React.useState('')
      const [blockMenu, setBlockMenu] = React.useState(null)
      const [lastChapterId, setLastChapterId] = React.useState(() => getLastChapterId())
      const [justFinishedChapter, setJustFinishedChapter] = React.useState('')
      const pendingScrollRef = React.useRef(null)
      const pendingNoteIdRef = React.useRef('')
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
      const deleteNoteRef = React.useRef(null)
      const petAbortRef = React.useRef(null)
      const petRequestSeqRef = React.useRef(0)
      const petReadCacheRef = React.useRef(null)
      const petQuizLoadingRef = React.useRef(false)
      const petManualAbortRef = React.useRef(null)
      const petManualSeqRef = React.useRef(0)
      const petAskAbortRef = React.useRef(null)
      const petAskSeqRef = React.useRef(0)
      const refTriggerRef = React.useRef(null)
      chapterNotesRef.current = chapterNotes
      deleteNoteRef.current = deleteNote
      currentChapterIdRef.current = chapterId
      chapterEditingRef.current = chapterEditing
      const petStep = Math.max(1, Math.min(100, Math.round(Number(status?.pet?.everyPercent) || 10)))
      petBusyRef.current = Boolean(
        petBubble || reviewOpen || chapterEditing || noteOpen || formulaEdit || selection || editing || creating || addingReview
        || ingesting || loading || referenceSheet || blockMenu || mapOpen || mode !== 'reader'
      )


      const refresh = React.useCallback(async () => {
        setLoading(true)
        setError('')
        try {
          let [s, p, c, t] = await Promise.all([
            api('/status'),
            api('/wiki/pages'),
            api('/chapters'),
            api('/tree'),
          ])
          // 旧版 Host 的 /status 还没有 recentNotes；用各章 notes 兜底，首页行囊才不会一直空着。
          if (!Array.isArray(s.recentNotes)) {
            const chapterList = c.chapters || []
            const noteLists = await Promise.all(chapterList.map((item) => api(`/notes?chapter=${encodeURIComponent(item.id)}`).catch(() => ({ notes: [] }))))
            const recent = noteLists
              .flatMap((item) => item.notes || [])
              .sort((a, b) => (Number(b.createdAt) || 0) - (Number(a.createdAt) || 0))
              .slice(0, 3)
            s = { ...s, recentNotes: recent }
          }
          setStatus(s)
          setPages(p.pages || [])
          setChapters(c.chapters || [])
          setTree(t.tree || null)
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
          setPetChallenge(null)
          setPetPick('')
          setPetVerdict(null)
          setPetQuizError('')
          setPetAnswer('')
          setPetQuizLoading(false)
          petQuizLoadingRef.current = false
          petManualSeqRef.current += 1
          petManualAbortRef.current?.abort()
          petManualAbortRef.current = null
          setPetAskMessages([])
          setPetAskError('')
          setPetAskLoading(false)
          petAskSeqRef.current += 1
          petAskAbortRef.current?.abort()
          petAskAbortRef.current = null
          setPetMood('')
          petReadCacheRef.current = null
          petQueuedQuestionRef.current = null
          petRequestSeqRef.current += 1
          petQuestionPendingRef.current = false
          petAbortRef.current?.abort()
          petAbortRef.current = null
          setPetBubble(false)
          setBlockMenu(null)
          setReferenceSheet(null)
          setTocOpen(false)
          setActiveSection('')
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

      function jumpToChapterSection(id) {
        const root = articleRef.current
        const scroller = root?.closest('.rlw-main')
        if (!root || !scroller || !id) return
        const heading = [...root.querySelectorAll('h2[id], h3[id]')].find((node) => node.id === id)
        if (!heading) return
        const scrollerRect = scroller.getBoundingClientRect()
        const top = heading.getBoundingClientRect().top - scrollerRect.top + scroller.scrollTop - 24
        const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches
        scroller.scrollTo({ top: Math.max(0, top), behavior: reduce ? 'auto' : 'smooth' })
        setActiveSection(id)
      }

      function currentReadingBlockId() {
        if (mode !== 'reader' || !articleRef.current) return ''
        const main = articleRef.current.closest('.rlw-main')
        const mainRect = main?.getBoundingClientRect()
        const rootRect = articleRef.current.getBoundingClientRect()
        if (!mainRect || !rootRect) return ''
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
        return best
      }

      async function saveNote() {
        if (chapterEditing) { setNotice('先保存或取消编辑，再保存边注'); return }
        if (!chapter || !noteBody.trim()) return
        setLoading(true)
        setError('')
        try {
          const typedSection = noteSection.trim()
          const blockIds = new Set([...(articleRef.current?.querySelectorAll('[data-block-id]') || [])].map((node) => node.getAttribute('data-block-id')))
          const sectionId = (typedSection && blockIds.has(typedSection) ? typedSection : '') || currentReadingBlockId() || typedSection || undefined
          const data = await api('/note', {
            method: 'POST',
            body: JSON.stringify({
              chapterId: chapter.id,
              sectionId,
              quote: noteQuote.trim() || undefined,
              body: noteBody.trim(),
            }),
          })
          pendingNoteIdRef.current = data?.note?.id || ''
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

      function inlineReference(target) {
        const element = target?.closest?.('.rlw-ref-inline[data-rlw-ref]')
        return element && articleRef.current?.contains(element) ? element : null
      }

      function openInlineReference(element, event) {
        if (!element || chapterEditingRef.current) return
        const kind = element.getAttribute('data-rlw-ref') || ''
        const title = element.getAttribute('data-ref-title') || element.getAttribute('title') || String(element.textContent || '').trim()
        const loc = element.getAttribute('data-loc') || ''
        const refKind = element.getAttribute('data-kind') || ''
        const page = element.getAttribute('data-page') || ''
        const highlight = element.getAttribute('data-highlight') || ''
        const point = element.getAttribute('data-point') || ''
        if (kind === 'material') {
          const code = element.getAttribute('data-material') || String(element.textContent || '').trim()
          if (!code) return
          openReferenceSheet({
            type: 'material', id: code, code, title: title || code,
            page, loc, kind: refKind, highlight, point,
          }, { currentTarget: element })
        } else if (kind === 'external') {
          const href = element.getAttribute('data-href') || ''
          if (!href) return
          openReferenceSheet({
            type: 'external', id: href, href, title: title || href, loc, kind: refKind,
            localMaterial: element.getAttribute('data-local-material') || '',
            page, highlight, point,
          }, { currentTarget: element })
        }
      }

      function openNotePop(noteId, rect) {
        if (!rect) return
        const panel = rootRef.current?.getBoundingClientRect()
        const minLeft = Math.max(10, (panel ? panel.left : 0) + 12)
        const maxRight = Math.min(window.innerWidth - 10, (panel ? panel.right : window.innerWidth) - 12)
        const width = Math.min(320, Math.max(220, maxRight - minLeft))
        const center = Math.min(Math.max(rect.left + rect.width / 2, minLeft + width / 2), maxRight - width / 2)
        const below = rect.top < 300
        setActiveNoteId(noteId)
        setNotePop({
          noteId,
          x: center,
          y: below ? rect.bottom + 10 : rect.top - 10,
          below,
          width,
        })
      }

      function handleArticleClick(event) {
        const ref = inlineReference(event.target)
        if (ref) {
          event.preventDefault()
          openInlineReference(ref, event)
          return
        }
        const tag = event.target.closest?.('.rlw-note-tag')
        const mark = event.target.closest?.('.rlw-hl')
        const target = tag || mark
        if (target) {
          const noteId = target.getAttribute('data-note-id') || ''
          if (noteId && chapterNotes.some((item) => item.id === noteId)) {
            event.preventDefault()
            openNotePop(noteId, target.getBoundingClientRect())
          }
          return
        }
      }

      function handleArticleKeyDown(event) {
        if (chapterEditingRef.current) return
        if (event.key !== 'Enter' && event.key !== ' ') return
        const ref = inlineReference(event.target)
        if (!ref) return
        event.preventDefault()
        openInlineReference(ref, event)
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
          const data = await api('/note', {
            method: 'POST',
            body: JSON.stringify({
              chapterId: chapter.id,
              sectionId: current.blockId || undefined,
              quote: current.quote || undefined,
              body: current.draft.trim(),
            }),
          })
          pendingNoteIdRef.current = data?.note?.id || ''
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
          const data = await api('/note', {
            method: 'POST',
            body: JSON.stringify({
              chapterId: chapter.id,
              sectionId: current.blockId || undefined,
              quote: current.quote || undefined,
              body: `问：${current.question.trim()}\n\n答：${current.answer}`,
            }),
          })
          pendingNoteIdRef.current = data?.note?.id || ''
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
        setTocOpen(false)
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

      function petReact(action, line, mood) {
        if (action) {
          setPetAnim(action)
          setPetAnimNonce((n) => n + 1)
        }
        if (line) {
          setPetQuip(line)
          setPetQuipNonce((n) => n + 1)
        }
        if (mood) {
          setPetMood(mood)
          setPetMoodNonce((n) => n + 1)
        }
      }

      /** 当前阅读线以上的内容；不在阅读页时用最近一次缓存，再不行就让服务端用本章原文。 */
      function currentPetRead() {
        if (mode === 'reader' && chapter && chapter.id === chapterId && articleRef.current) {
          const scroller = articleRef.current.closest('.rlw-main')
          const above = collectReadAbove(articleRef.current, scroller)
          if (above.text.trim()) return { percent: readerProgress, readText: above.text, sectionId: above.blockId }
        }
        const cached = petReadCacheRef.current
        if (cached && cached.chapterId === chapterId) {
          return { percent: readerProgress, readText: cached.text, sectionId: cached.blockId }
        }
        return { percent: readerProgress, readText: '', sectionId: '' }
      }

      async function legacyPetQuestion(payload, read, targetId) {
        try {
          let requestBody = payload
          if (!payload.readText) {
            // 旧 Host 不接受空 readText；不在阅读页时取本章开头给出一道题。
            try {
              const data = await api(`/chapter?id=${encodeURIComponent(targetId)}`)
              const text = String(data?.markdown || '').trim().slice(0, 3200)
              if (text) requestBody = { ...payload, readText: text }
            } catch { /* 取不到就按原样试一次 */ }
          }
          const legacy = await api('/pet/question', {
            method: 'POST',
            body: JSON.stringify(requestBody),
          })
          if (legacy?.quiz) {
            return { ...legacy.quiz, kind: 'quiz', sectionId: read.sectionId || undefined }
          }
          if (legacy?.question) {
            return {
              kind: 'open',
              text: legacy.question,
              percent: Math.round(Number(read.percent) || 0),
              chapterId: targetId,
              sectionId: read.sectionId || undefined,
            }
          }
        } catch { /* 旧 Host 也没有这个路由时走错误提示 */ }
        return null
      }

      async function requestPetQuiz() {
        if (chapterEditing) {
          setNotice('先保存或取消编辑，再让小梯出题')
          return
        }
        if (petQuizLoadingRef.current) return
        const targetId = chapterId || chapters[0]?.id
        if (!targetId) {
          petReact('shake', '先打开一章，我才有题可考你。')
          return
        }
        petQuizLoadingRef.current = true
        // 用户的主动出题优先：取消可能还在路上的进度题。
        petRequestSeqRef.current += 1
        petQuestionPendingRef.current = false
        petAbortRef.current?.abort()
        petAbortRef.current = null
        const seq = ++petManualSeqRef.current
        petManualAbortRef.current?.abort()
        const controller = new AbortController()
        petManualAbortRef.current = controller
        setPetTab('quiz')
        setPetPick('')
        setPetVerdict(null)
        setPetAnswer('')
        setPetQuizError('')
        setPetChallenge(null)
        setPetQuizLoading(true)
        petReact('think', null, 'think')
        const read = currentPetRead()
        const payload = {
          chapterId: targetId,
          percent: Math.round(Number(read.percent) || 0),
          readText: read.text || '',
        }
        try {
          let data = null
          try {
            data = await api('/pet/quiz', {
              method: 'POST',
              signal: controller.signal,
              body: JSON.stringify(payload),
            })
          } catch (error) {
            if (seq !== petManualSeqRef.current) return
            if (error?.name === 'AbortError') return
            // 后端还没重启时 /pet/quiz 可能不存在：退回旧路由，至少能出一道开放题。
            if (error?.status === 404) {
              const fallback = await legacyPetQuestion(payload, read, targetId)
              if (seq !== petManualSeqRef.current) return
              if (fallback) {
                setPetChallenge(fallback)
                setPetMood('')
                return
              }
            }
            throw error
          }
          if (seq !== petManualSeqRef.current) return
          if (!data?.quiz) throw new Error('没有拿到题目')
          setPetChallenge({ ...data.quiz, kind: 'quiz', sectionId: read.sectionId || undefined })
          setPetMood('')
        } catch (error) {
          if (seq !== petManualSeqRef.current) return
          if (error?.name === 'AbortError') return
          setPetQuizError(error?.status === 404
            ? '小梯后端还没准备好出新题，可以先点「问小梯」。'
            : (error.message || '小梯出题失败了'))
          petReact('shake', null, 'oops')
        } finally {
          if (seq === petManualSeqRef.current) {
            petQuizLoadingRef.current = false
            if (petManualAbortRef.current === controller) petManualAbortRef.current = null
            setPetQuizLoading(false)
          }
        }
      }

      function openPetTab(tab) {
        if (chapterEditing) {
          setNotice('先保存或取消编辑，再和小梯说话')
          return
        }
        setPetTab(tab)
        setPetBubble(true)
        if (tab === 'ask') {
          setPetAskError('')
          if (petAskMessages.length === 0) petReact('nod', pickPetQuip(PET_QUIPS.ask))
          return
        }
        if (!petChallenge && !petQuizLoadingRef.current) requestPetQuiz()
      }

      function openPetQuiz() {
        if (chapterEditing) {
          setNotice('先保存或取消编辑，再让小梯出题')
          return
        }
        setPetBubble(true)
        setPetTab('quiz')
        setPetQuizError('')
        const hasUnansweredQuiz = petChallenge?.kind === 'quiz' && !petVerdict
        if (!hasUnansweredQuiz && !petQuizLoadingRef.current) requestPetQuiz()
      }

      function openPetAsk() {
        openPetTab('ask')
      }

      function closePet() {
        setPetBubble(false)
        setPetAnswer('')
        setPetAskError('')
      }

      function nextPetQuiz() {
        setPetPick('')
        setPetVerdict(null)
        setPetChallenge(null)
        setPetQuizError('')
        requestPetQuiz()
      }

      async function judgePetPick() {
        const challenge = petChallenge
        if (!challenge || challenge.kind !== 'quiz' || !petPick || petVerdict || petJudging) return
        setPetJudging(true)
        setPetQuizError('')
        try {
          const data = await api('/pet/judge', {
            method: 'POST',
            body: JSON.stringify({ quizId: challenge.id, answer: petPick }),
          })
          setPetVerdict(data)
          if (data.correct) petReact('love', null, 'happy')
          else petReact('shake', null, 'oops')
        } catch (e) {
          setPetQuizError(e.message || '小梯没看清这个选项')
        } finally {
          setPetJudging(false)
        }
      }

      async function askPet(event) {
        if (event && event.preventDefault) event.preventDefault()
        const question = petAskInput.trim()
        if (!question || petAskLoading) return
        if (chapterEditing) {
          setNotice('先保存或取消编辑，再问小梯')
          return
        }
        const targetId = chapterId || chapters[0]?.id
        if (!targetId) {
          setPetAskError('先打开一章，我才有上下文。')
          return
        }
        const history = petAskMessages.slice(-6).map((item) => ({ role: item.role, text: item.text }))
        const read = currentPetRead()
        const seq = ++petAskSeqRef.current
        petAskAbortRef.current?.abort()
        const controller = new AbortController()
        petAskAbortRef.current = controller
        setPetAskError('')
        setPetAskInput('')
        setPetAskMessages((prev) => [...prev, { role: 'user', text: question }])
        setPetAskLoading(true)
        petReact('think', null, 'think')
        try {
          let data = null
          try {
            data = await api('/pet/ask', {
              method: 'POST',
              signal: controller.signal,
              body: JSON.stringify({
                chapterId: targetId,
                percent: Math.round(Number(read.percent) || 0),
                readText: read.text || '',
                question,
                history,
              }),
            })
          } catch (error) {
            // 旧 Host 没有 /pet/ask；退回章内问答，保证提问可用。
            if (error?.status !== 404 || seq !== petAskSeqRef.current) throw error
            data = await api('/ask', {
              method: 'POST',
              signal: controller.signal,
              body: JSON.stringify({ chapterId: targetId, question, quote: '' }),
            })
          }
          if (seq !== petAskSeqRef.current) return
          setPetAskMessages((prev) => [...prev, { role: 'pet', text: data.answer || '' }])
          petReact('nod', null, 'happy')
        } catch (e) {
          if (seq !== petAskSeqRef.current || e?.name === 'AbortError') return
          setPetAskError(e.message || '小梯这次没说出来')
          petReact('shake', null, 'oops')
        } finally {
          if (seq === petAskSeqRef.current) {
            if (petAskAbortRef.current === controller) petAskAbortRef.current = null
            setPetAskLoading(false)
          }
        }
      }

      function clearPetAsk() {
        petAskSeqRef.current += 1
        petAskAbortRef.current?.abort()
        petAskAbortRef.current = null
        setPetAskLoading(false)
        setPetAskMessages([])
        setPetAskError('')
      }

      async function savePetAnswer() {
        const question = petChallenge
        if (!question || question.kind !== 'open' || !petAnswer.trim()) return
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
          const data = await api('/note', {
            method: 'POST',
            body: JSON.stringify({
              chapterId: target.id,
              sectionId,
              quote: question.text,
              body: `小梯问：${question.text}\n\n我：${petAnswer.trim()}`,
            }),
          })
          pendingNoteIdRef.current = data?.note?.id || ''
          setPetAnswer('')
          setPetChallenge(null)
          setPetBubble(false)
          setNotice('这句话已经收进边注')
          petReact('love', '这句话，我记住了。')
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
        if (block.matches?.('.rlw-refs, [data-rlw-inline-notes]')) return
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
        markChapterBlocks(root)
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

      React.useEffect(() => {
        if (!tocOpen) return
        const list = document.getElementById('rlw-toc')?.querySelector('.rlw-toc-list')
        const active = list?.querySelector('.rlw-toc-item.is-active')
        if (!list || !active) return
        const listRect = list.getBoundingClientRect()
        const itemRect = active.getBoundingClientRect()
        if (itemRect.top < listRect.top) list.scrollTop += itemRect.top - listRect.top
        else if (itemRect.bottom > listRect.bottom) list.scrollTop += itemRect.bottom - listRect.bottom
      }, [tocOpen, activeSection])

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
        clearNoteTags(root)
        if (!chapter || mode !== 'reader' || chapterEditing) return
        for (const note of chapterNotes) highlightNoteInRoot(root, note)
        placeNoteTags(root, chapterNotes)
        const pendingNoteId = pendingNoteIdRef.current
        if (!pendingNoteId) return
        pendingNoteIdRef.current = ''
        requestAnimationFrame(() => {
          if (!root.isConnected) return
          const tag = [...root.querySelectorAll('.rlw-note-tag')].find((node) => node.getAttribute('data-note-id') === pendingNoteId)
          if (!tag) return
          tag.classList.remove('is-pulse')
          void tag.offsetWidth
          tag.classList.add('is-pulse')
          const scroller = root.closest('.rlw-main')
          if (!scroller) { tag.scrollIntoView({ block: 'nearest' }); return }
          const rect = tag.getBoundingClientRect()
          const box = scroller.getBoundingClientRect()
          if (rect.top >= box.top + 12 && rect.bottom <= box.bottom - 12) return
          const top = scroller.scrollTop + (rect.top - box.top) - Math.min(box.height * 0.28, 220)
          const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches
          scroller.scrollTo({ top: Math.max(0, top), behavior: reduce ? 'auto' : 'smooth' })
        })
      }, [mode, chapter?.id, chapterNotes, htmlNonce, chapterEditing, panelWidth])

      React.useEffect(() => {
        const root = articleRef.current
        if (!root) return
        for (const tag of root.querySelectorAll('.rlw-note-tag')) {
          const on = tag.getAttribute('data-note-id') === activeNoteId
          tag.classList.toggle('is-active', on)
          tag.setAttribute('aria-expanded', on ? 'true' : 'false')
        }
      }, [activeNoteId, chapterNotes, htmlNonce, mode, chapterEditing, panelWidth])

      React.useEffect(() => {
        if (!notePop) return
        if (chapterNotes.some((item) => item.id === notePop.noteId)) return
        setNotePop(null)
        setActiveNoteId('')
      }, [chapterNotes, notePop])

      React.useEffect(() => {
        setNotePop(null)
        setActiveNoteId('')
      }, [chapter?.id, mode, chapterEditing])

      const notePopOpen = Boolean(notePop)
      React.useEffect(() => {
        if (!notePopOpen) return
        const closePop = () => {
          setNotePop(null)
          setActiveNoteId('')
        }
        const closeOutside = (event) => {
          if (event.target.closest?.('.rlw-note-tag-pop')) return
          if (event.target.closest?.('.rlw-note-tag')) return
          if (event.target.closest?.('.rlw-hl')) return
          closePop()
        }
        const onKey = (event) => { if (event.key === 'Escape') closePop() }
        document.addEventListener('mousedown', closeOutside, true)
        document.addEventListener('keydown', onKey)
        const main = articleRef.current?.closest('.rlw-main')
        if (main) main.addEventListener('scroll', closePop, { passive: true })
        window.addEventListener('resize', closePop)
        return () => {
          document.removeEventListener('mousedown', closeOutside, true)
          document.removeEventListener('keydown', onKey)
          if (main) main.removeEventListener('scroll', closePop)
          window.removeEventListener('resize', closePop)
        }
      }, [notePopOpen])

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
        const headings = [...root.querySelectorAll('h2[id], h3[id]')]
        let frame = 0
        let lastSavedAt = 0
        const read = () => {
          if (currentChapterIdRef.current !== chapter.id) return
          const max = scroller.scrollHeight - scroller.clientHeight
          const percent = max > 0 ? Math.min(100, Math.max(0, (scroller.scrollTop / max) * 100)) : 100
          const rounded = Math.round(percent)
          setReaderProgress((current) => (current === rounded ? current : rounded))
          if (headings.length) {
            const line = scroller.getBoundingClientRect().top + 148
            let currentId = headings[0].id
            for (const heading of headings) {
              if (heading.getBoundingClientRect().top <= line) currentId = heading.id
              else break
            }
            setActiveSection((previous) => (previous === currentId ? previous : currentId))
          }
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
      }, [mode, chapter?.id, htmlNonce, chapterEditing])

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
        const onMessage = (event) => {
          if (event.origin !== window.location.origin) return
          if (event.data && event.data.type === 'rlw-paper-close') setReferenceSheet(null)
        }
        document.addEventListener('keydown', onKey)
        window.addEventListener('message', onMessage)
        return () => {
          document.removeEventListener('keydown', onKey)
          window.removeEventListener('message', onMessage)
          const trigger = refTriggerRef.current
          if (trigger && trigger.isConnected) trigger.focus({ preventScroll: true })
          refTriggerRef.current = null
        }
      }, [referenceSheet])

      React.useEffect(() => {
        if (mode !== 'reader' || !chapter) return
        let stopped = false
        const showChallenge = (challenge) => {
          setPetPick('')
          setPetVerdict(null)
          setPetQuizError('')
          setPetChallenge(challenge)
          setPetTab('quiz')
          setPetBubble(true)
        }
        const fallbackChallenge = (milestone, above) => ({
          kind: 'open',
          text: petFallbackQuestion(milestone),
          percent: milestone,
          chapterId: chapter.id,
          sectionId: above.blockId || undefined,
        })
        const tick = async () => {
          if (stopped || document.visibilityState !== 'visible') return
          if (currentChapterIdRef.current !== chapter.id) return
          if (petQuestionPendingRef.current || petQuizLoadingRef.current || petBusyRef.current) return
          const queued = petQueuedQuestionRef.current
          if (queued) {
            petQueuedQuestionRef.current = null
            if (queued.chapterId === chapter.id) {
              showChallenge(queued)
              petReact('pop', null, 'happy')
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
          petReadCacheRef.current = { chapterId: chapter.id, text: above.text, blockId: above.blockId || '' }
          state.lastMilestone = milestone
          const seq = ++petRequestSeqRef.current
          const controller = new AbortController()
          petAbortRef.current = controller
          petQuestionPendingRef.current = true
          const stale = () => stopped || seq !== petRequestSeqRef.current || currentChapterIdRef.current !== chapter.id
          try {
            const data = await api('/pet/quiz', {
              method: 'POST',
              signal: controller.signal,
              body: JSON.stringify({
                chapterId: chapter.id,
                percent: Math.round(state.percent),
                readText: above.text,
              }),
            })
            if (stale()) return
            const quiz = data?.quiz
            const challenge = quiz
              ? {
                  ...quiz,
                  kind: 'quiz',
                  sectionId: above.blockId || undefined,
                  percent: Number.isFinite(Number(quiz.progress)) ? Number(quiz.progress) : milestone,
                }
              : fallbackChallenge(milestone, above)
            if (petBusyRef.current || document.visibilityState !== 'visible') {
              petQueuedQuestionRef.current = challenge
            } else {
              showChallenge(challenge)
              petReact('pop', null, 'happy')
            }
          } catch (error) {
            if (stale()) return
            let challenge = null
            if (error?.status === 404) {
              try {
                const legacy = await api('/pet/question', {
                  method: 'POST',
                  signal: controller.signal,
                  body: JSON.stringify({
                    chapterId: chapter.id,
                    percent: Math.round(state.percent),
                    readText: above.text,
                  }),
                })
                if (stale()) return
                if (legacy?.question) {
                  challenge = {
                    kind: 'open',
                    text: legacy.question,
                    percent: milestone,
                    chapterId: chapter.id,
                    sectionId: above.blockId || undefined,
                  }
                }
              } catch { /* 继续用通用反思题兜底 */ }
            }
            if (stale()) return
            if (!challenge) challenge = fallbackChallenge(milestone, above)
            if (petBusyRef.current || document.visibilityState !== 'visible') {
              petQueuedQuestionRef.current = challenge
            } else {
              showChallenge(challenge)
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
        const timer = setTimeout(() => setPetAnim(''), PET_ANIM_MS[petAnim] || 900)
        return () => clearTimeout(timer)
      }, [petAnim, petAnimNonce])

      React.useEffect(() => {
        if (!petMood || petMood === 'think') return
        const timer = setTimeout(() => setPetMood(''), petMood === 'sleepy' ? 3000 : 1900)
        return () => clearTimeout(timer)
      }, [petMood, petMoodNonce])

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
          setNotice('已加一张回顾卡，点右上「回顾」即可自测')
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
            body: JSON.stringify({ itemId: item.id, grade: value }),
          })
          const next = reviewIndex + 1
          if (next >= reviewItems.length) {
            setReviewDone(true)
          } else {
            setReviewIndex(next)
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
        if (!chapter?.html) return { html: '', refs: [], toc: [] }
        const view = extractChapterReferences(stripFirstHeading(chapter.html))
        const withToc = extractChapterToc(view.html)
        return { ...view, html: withToc.html, toc: withToc.toc }
      }, [chapter?.id, chapter?.html])
      const chapterNo = /^第\s*(\d+)\s*章/.exec(chapter?.title || '')?.[1]?.padStart(2, '0') || ''
      const chapterTitle = chapterShortTitle(chapter?.title || '')
      const sectionCount = chapterView.toc.filter((item) => item.level === 2).length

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
            h('span', { className: 'rlw-logo' }, h(Icon, { name: 'maze', size: 20 })),
            h('span', { className: 'rlw-brand-text' }, h('b', null, 'RL 学习工作台'), h('small', null, 'LLM 强化学习 · 深空远征舱')),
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
            onPlay: () => { setMazeGameOpen(true); setMapOpen(false) },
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
                      h('div', { className: 'rlw-eyebrow' }, 'LLM RL · 深空远征舱'),
                      h('h1', null, '把强化学习，', h('br'), h('span', { className: 'rlw-hero-em' }, '读成自己的地图。')),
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
                    h('div', { className: 'rlw-eyebrow' }, page.type === 'chapter' ? 'SECTOR · WIKI' : 'CONCEPT · WIKI'),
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
                chapter ? h('div', { className: 'rlw-reader-wrap' },
                  h('article', { className: 'rlw-article rlw-reading', lang: 'zh-CN' },
                    h('div', { className: 'rlw-doc-head' },
                      h('button', {
                        type: 'button',
                        className: 'rlw-back',
                        onClick: () => { setMode('home'); setMapOpen(false) },
                        title: '回到总览',
                      }, h(Icon, { name: 'arrow', size: 14 }), '总览'),
                      h('div', { className: 'rlw-doc-topline' },
                        h('div', { className: 'rlw-eyebrow' }, chapterNo ? `CHAPTER ${chapterNo}` : 'CHAPTER'),
                        h('span', { className: 'rlw-doc-pill' }, `${sectionCount || currentChapterMeta?.sections ? `${sectionCount || currentChapterMeta.sections} 节 · ` : ''}${chapter.hours || '—'}h`),
                      ),
                      h('h1', null, chapterTitle || chapter.title),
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
                              chapterView.toc.length ? h('button', {
                                type: 'button',
                                className: `rlw-btn rlw-toc-toggle${tocOpen ? ' is-open' : ''}`,
                                onClick: () => setTocOpen((open) => !open),
                                'aria-expanded': tocOpen,
                                'aria-controls': 'rlw-toc',
                              }, h(Icon, { name: 'reader', size: 15 }), tocOpen ? '收起目录' : '目录') : null,
                              h('button', { type: 'button', className: 'rlw-btn', onClick: () => setNoteOpen(!noteOpen) }, h(Icon, { name: 'note', size: 15 }), noteOpen ? '收起' : '记一条'),
                              h('button', { type: 'button', className: 'rlw-btn', onClick: startChapterEdit }, h(Icon, { name: 'pencil', size: 15 }), '编辑页面'),
                              h('button', { type: 'button', className: 'rlw-btn primary', onClick: ingestChapter, disabled: ingesting }, h(Icon, { name: 'spark', size: 15 }), ingesting ? 'AI 整理中…' : '整理本章'),
                              chapter.edited ? h('button', { type: 'button', className: 'rlw-btn', onClick: resetChapterEdit }, '恢复原文') : null,
                            ),
                      ),
                    ),
                    tocOpen && chapterView.toc.length ? h('nav', { className: 'rlw-toc', id: 'rlw-toc', 'aria-label': '本章目录' },
                      h('div', { className: 'rlw-toc-head' },
                        h('b', null, '本章目录'),
                        h('span', null, `${sectionCount || 0} 节`),
                      ),
                      h('div', { className: 'rlw-toc-list' },
                        chapterView.toc.map((item) => h('button', {
                          key: item.id,
                          type: 'button',
                          className: `rlw-toc-item${item.level === 3 ? ' is-sub' : ''}${activeSection === item.id ? ' is-active' : ''}`,
                          onClick: () => jumpToChapterSection(item.id),
                          'aria-current': activeSection === item.id ? 'location' : undefined,
                        }, item.text)),
                      ),
                    ) : null,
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
                          onKeyDown: handleArticleKeyDown,
                          onMouseUp: handleArticleMouseUp,
                          onInput: () => { if (chapterEditing) editDirtyRef.current = true },
                          dangerouslySetInnerHTML: { __html: chapterView.html },
                        })
                      : h('div', {
                          key: `${chapter.id}-${htmlNonce}-${chapterEditing ? 'edit' : 'view'}`,
                          ref: articleRef,
                          className: 'rlw-md',
                          onClick: handleArticleClick,
                          onKeyDown: handleArticleKeyDown,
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
                          h('span', { className: 'rlw-recommended-kind' }, referenceKindLabel(item)),
                          h('span', { className: 'rlw-recommended-copy' },
                            h('b', { className: 'rlw-recommended-name' }, item.title),
                            h('span', { className: 'rlw-recommended-code' }, [item.type === 'material' ? item.code : item.href, item.loc].filter(Boolean).join(' · ')),
                          ),
                          item.count > 1 ? h('span', { className: 'rlw-recommended-count' }, `引 ${item.count} 处`) : null,
                          h('span', { className: 'rlw-recommended-arrow' }, h(Icon, { name: 'chevron', size: 14 })),
                        )),
                      ),
                    ) : null,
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
                h('span', { className: 'rlw-ref-kind' }, referenceKindLabel(referenceSheet)),
                h('b', null, referenceSheet.title),
                h('span', { className: 'rlw-ref-sub' },
                  referenceSheet.type === 'material'
                    ? [referenceSheet.code, referenceSheet.loc].filter(Boolean).join(' · ')
                    : [referenceSheet.href, referenceSheet.loc].filter(Boolean).join(' · ')),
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
              (referenceSheet.point || referenceSheet.highlight) ? h('div', { className: 'rlw-ref-point' },
                referenceSheet.point ? h('p', { className: 'rlw-ref-point-text' },
                  h('span', { className: 'rlw-ref-point-label' }, '对应观点'),
                  h('mark', null, referenceSheet.point),
                ) : null,
                referenceSheet.highlight ? h('p', { className: 'rlw-ref-quote' },
                  h('span', { className: 'rlw-ref-point-label' }, '原文'),
                  h('mark', null, `“${referenceSheet.highlight}”`),
                ) : null,
              ) : null,
              h('iframe', {
                key: `${referenceSheet.type}:${referenceSheet.id}:${referenceSheet.page || referenceSheet.loc || ''}:${referenceSheet.localMaterial || ''}:${referenceSheet.highlight || ''}`,
                className: 'rlw-ref-frame',
                title: referenceSheet.title,
                src: referenceFrameSrc(referenceSheet),
              }),
            ),
            h('footer', { className: 'rlw-ref-foot' }, referenceSheet.type === 'external'
              ? (referenceSheet.localMaterial
                  ? '已打开本地 PDF；需要原文或更新版本，可点右上角「新标签打开」。'
                  : '外链是否可嵌入由站点决定；若这里空白，可点右上角「新标签打开」，或关掉抽屉回到正文。')
              : '看完点右上角 × 收起，正文还停在原处。'),
          ),
        ) : null,
        h(PetDock, {
          open: petBubble,
          tab: petTab,
          challenge: petChallenge,
          pick: petPick,
          verdict: petVerdict,
          loading: petQuizLoading,
          judging: petJudging,
          quizError: petQuizError,
          answer: petAnswer,
          saving: petSaving,
          askInput: petAskInput,
          askMessages: petAskMessages,
          askLoading: petAskLoading,
          askError: petAskError,
          anim: petAnim,
          nonce: petAnimNonce,
          quip: petQuip,
          quipNonce: petQuipNonce,
          mood: petMood,
          due,
          animLabel: petAnimMeta ? petAnimMeta.label : '',
          onPlay: (action, line, mood) => petReact(action, line, mood),
          onClose: closePet,
          onTab: openPetTab,
          onAsk: openPetAsk,
          onQuiz: openPetQuiz,
          onNext: nextPetQuiz,
          onPick: (key) => { if (!petVerdict) setPetPick(key) },
          onSubmitPick: judgePetPick,
          onAnswerChange: (event) => setPetAnswer(event.target.value),
          onAnswerSubmit: (event) => { event.preventDefault(); savePetAnswer() },
          onAskInputChange: (event) => setPetAskInput(event.target.value),
          onAskSubmit: askPet,
          onClearAsk: clearPetAsk,
          onRetryQuiz: requestPetQuiz,
          onReview: () => {
            if (!due) {
              setPetBubble(false)
              petReact('wiggle', '现在没有到期的回顾卡。')
              return
            }
            setPetBubble(false)
            startReview()
          },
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
        notePop ? (() => {
          const note = chapterNotes.find((item) => item.id === notePop.noteId)
          if (!note) return null
          const order = chapterNotes.findIndex((item) => item.id === note.id) + 1
          return h('section', {
            className: `rlw-note-pop rlw-note-tag-pop${notePop.below ? ' is-below' : ''}`,
            style: {
              left: `${notePop.x}px`,
              top: `${notePop.y}px`,
              width: `${notePop.width}px`,
              maxHeight: `${notePop.below ? Math.max(180, Math.min(360, window.innerHeight - notePop.y - 14)) : Math.max(200, Math.min(380, notePop.y - 14))}px`,
              transform: notePop.below ? 'translate(-50%, 0)' : 'translate(-50%, -100%)',
            },
            role: 'dialog',
            'aria-label': `${noteKindLabel(note)} ${order}`,
          },
            h('div', { className: 'rlw-pop-head' },
              h('span', { className: 'rlw-pop-grip', 'aria-hidden': true }, h(Icon, { name: 'note', size: 14 })),
              h('b', { className: 'rlw-note-tag-pop-title' }, noteKindLabel(note)),
              h('button', {
                type: 'button',
                className: 'rlw-pop-close',
                onClick: () => { setNotePop(null); setActiveNoteId('') },
                'aria-label': '关闭边注',
                title: '关闭',
              }, h(Icon, { name: 'close', size: 14 })),
            ),
            h('div', { className: 'rlw-note-tag-pop-body' }, note.body),
            h('footer', { className: 'rlw-note-tag-pop-foot' },
              h('span', null, `第 ${order} 条 · 点正文高亮也能打开`),
              chapterEditing ? null : h('button', {
                type: 'button',
                className: 'rlw-note-delete',
                title: '删除这条边注',
                'aria-label': '删除这条边注',
                onClick: (event) => {
                  event.stopPropagation()
                  setNotePop(null)
                  setActiveNoteId('')
                  deleteNote(note.id)
                },
              }, h(Icon, { name: 'trash', size: 13 })),
            ),
          )
        })() : null,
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
                  h('h2', null, reviewItems.length ? '这一组想完了' : '今天没有到期的回顾'),
                  h('p', null, reviewItems.length ? '每个问题都在心里过了一遍就可以。下次到期时间已经更新。' : '先去读一会儿；Wiki 会继续攒问题。'),
                  h('button', { type: 'button', className: 'rlw-btn primary', onClick: () => setReviewOpen(false) }, '好'),
                )
              : current ? h('div', { className: 'rlw-modal-body' },
                  h('div', { className: 'rlw-source' }, `来自 ${current.pageSlug} · ${current.sourceBlockIds.join(' · ')}`),
                  h('h2', { className: 'rlw-question' }, current.question),
                  current.reason ? h('div', { className: 'rlw-reason' }, '为什么问这个：', current.reason) : null,
                  h('div', { className: 'rlw-review-think' },
                    h(Icon, { name: 'spark', size: 15 }),
                    h('span', null, '先在脑子里把答案过一遍，不用写下来。想清楚了，再给自己的把握选一档。'),
                  ),
                  h('div', { className: 'rlw-grade-row' },
                    h('button', { type: 'button', className: 'rlw-btn', onClick: () => grade(0) }, '没答上来'),
                    h('button', { type: 'button', className: 'rlw-btn', onClick: () => grade(3) }, '答了个大概'),
                    h('button', { type: 'button', className: 'rlw-btn primary', onClick: () => grade(5) }, '说清了'),
                  ),
                  h('div', { className: 'rlw-foot-note' }, '评分只用来安排下次复习，不记录答案，也不给别人看。'),
                ) : h('div', { className: 'rlw-modal-body' }, '加载中…'),
          ),
        ) : null,
        mazeGameOpen ? h(MazeDrift, { onClose: () => setMazeGameOpen(false) }) : null,
      )
    }


    function buildMazeWalls(height) {
      const cols = 5
      const rows = Math.max(8, Math.round(height / 38))
      const cellW = 100 / cols
      const cellH = height / rows
      let seed = 20261216
      const nextRandom = () => {
        seed = (seed * 1664525 + 1013904223) >>> 0
        return seed / 4294967296
      }
      const cells = Array.from({ length: rows * cols }, () => ({ n: true, e: true, s: true, w: true }))
      const seen = new Uint8Array(rows * cols)
      const stack = [0]
      seen[0] = 1
      while (stack.length) {
        const current = stack[stack.length - 1]
        const row = Math.floor(current / cols)
        const col = current % cols
        const options = []
        if (row > 0 && !seen[current - cols]) options.push([current - cols, 'n', 's'])
        if (row < rows - 1 && !seen[current + cols]) options.push([current + cols, 's', 'n'])
        if (col > 0 && !seen[current - 1]) options.push([current - 1, 'w', 'e'])
        if (col < cols - 1 && !seen[current + 1]) options.push([current + 1, 'e', 'w'])
        if (!options.length) { stack.pop(); continue }
        const [next, wall, back] = options[Math.floor(nextRandom() * options.length)]
        cells[current][wall] = false
        cells[next][back] = false
        seen[next] = 1
        stack.push(next)
      }
      let d = ''
      const line = (x1, y1, x2, y2) => { d += `M${x1.toFixed(2)} ${y1.toFixed(2)}L${x2.toFixed(2)} ${y2.toFixed(2)}` }
      for (let row = 0; row < rows; row += 1) {
        for (let col = 0; col < cols; col += 1) {
          const walls = cells[row * cols + col]
          const x = col * cellW
          const y = row * cellH
          if (walls.n) line(x, y, x + cellW, y)
          if (walls.w) line(x, y, x, y + cellH)
          if (row === rows - 1 && walls.s) line(x, y + cellH, x + cellW, y + cellH)
          if (col === cols - 1 && walls.e) line(x + cellW, y, x + cellW, y + cellH)
        }
      }
      return d
    }

    function routeSegment(prev, point) {
      const middle = (prev.y + point.y) / 2
      return `M ${prev.x} ${prev.y} C ${prev.x} ${middle} ${point.x} ${middle} ${point.x} ${point.y}`
    }

    function createGameMaze(cols, rows, seed) {
      let state = (Number(seed) >>> 0) || 1
      const nextRandom = () => {
        state = (state * 1664525 + 1013904223) >>> 0
        return state / 4294967296
      }
      const cells = Array.from({ length: cols * rows }, () => ({ n: true, e: true, s: true, w: true }))
      const seen = new Uint8Array(cols * rows)
      const stack = [0]
      seen[0] = 1
      while (stack.length) {
        const current = stack[stack.length - 1]
        const row = Math.floor(current / cols)
        const col = current % cols
        const options = []
        if (row > 0 && !seen[current - cols]) options.push([current - cols, 'n', 's'])
        if (row < rows - 1 && !seen[current + cols]) options.push([current + cols, 's', 'n'])
        if (col > 0 && !seen[current - 1]) options.push([current - 1, 'w', 'e'])
        if (col < cols - 1 && !seen[current + 1]) options.push([current + 1, 'e', 'w'])
        if (!options.length) { stack.pop(); continue }
        const [next, wall, back] = options[Math.floor(nextRandom() * options.length)]
        cells[current][wall] = false
        cells[next][back] = false
        seen[next] = 1
        stack.push(next)
      }
      return { cols, rows, cells }
    }

    function gameMazeNeighbors(maze, index) {
      const row = Math.floor(index / maze.cols)
      const col = index % maze.cols
      const cell = maze.cells[index]
      const out = []
      if (!cell.n && row > 0) out.push(index - maze.cols)
      if (!cell.s && row < maze.rows - 1) out.push(index + maze.cols)
      if (!cell.w && col > 0) out.push(index - 1)
      if (!cell.e && col < maze.cols - 1) out.push(index + 1)
      return out
    }

    function gameMazeDistances(maze, from) {
      const total = maze.cols * maze.rows
      const dist = new Array(total).fill(-1)
      if (from < 0 || from >= total) return dist
      dist[from] = 0
      const queue = [from]
      for (let head = 0; head < queue.length; head += 1) {
        const current = queue[head]
        for (const next of gameMazeNeighbors(maze, current)) {
          if (dist[next] !== -1) continue
          dist[next] = dist[current] + 1
          queue.push(next)
        }
      }
      return dist
    }

    function gameMazeNextStep(maze, from, to) {
      if (from === to) return -1
      const previous = new Array(maze.cols * maze.rows).fill(-1)
      previous[from] = from
      const queue = [from]
      for (let head = 0; head < queue.length; head += 1) {
        const current = queue[head]
        if (current === to) break
        for (const next of gameMazeNeighbors(maze, current)) {
          if (previous[next] !== -1) continue
          previous[next] = current
          queue.push(next)
        }
      }
      if (previous[to] === -1) return -1
      let step = to
      while (previous[step] !== from) {
        if (step === previous[step]) return -1
        step = previous[step]
      }
      return step
    }

    function gameCanStep(maze, from, to) {
      const total = maze.cols * maze.rows
      if (!Number.isInteger(to) || to < 0 || to >= total) return false
      const fromRow = Math.floor(from / maze.cols)
      const fromCol = from % maze.cols
      const row = Math.floor(to / maze.cols)
      const col = to % maze.cols
      if (Math.abs(fromRow - row) + Math.abs(fromCol - col) !== 1) return false
      if (row === fromRow - 1) return !maze.cells[from].n
      if (row === fromRow + 1) return !maze.cells[from].s
      if (col === fromCol - 1) return !maze.cells[from].w
      return !maze.cells[from].e
    }

    function revealGameCells(maze, index, target) {
      const row = Math.floor(index / maze.cols)
      const col = index % maze.cols
      for (let dr = -2; dr <= 2; dr += 1) {
        for (let dc = -2; dc <= 2; dc += 1) {
          if (Math.abs(dr) + Math.abs(dc) > 2) continue
          const nextRow = row + dr
          const nextCol = col + dc
          if (nextRow < 0 || nextRow >= maze.rows || nextCol < 0 || nextCol >= maze.cols) continue
          target.add(nextRow * maze.cols + nextCol)
        }
      }
      return target
    }

    function pickGameStars(maze, count = 3) {
      const total = maze.cols * maze.rows
      const exit = total - 1
      const dist = gameMazeDistances(maze, 0)
      const deadEnds = []
      for (let index = 1; index < exit; index += 1) {
        const cell = maze.cells[index]
        let open = 0
        if (!cell.n) open += 1
        if (!cell.s) open += 1
        if (!cell.w) open += 1
        if (!cell.e) open += 1
        if (open === 1) deadEnds.push(index)
      }
      deadEnds.sort((a, b) => (dist[a] || 0) - (dist[b] || 0))
      const chosen = []
      for (let slot = 0; slot < count && deadEnds.length; slot += 1) {
        let position = Math.floor(((slot + 0.5) / count) * deadEnds.length)
        position = Math.min(position, deadEnds.length - 1)
        while (chosen.includes(deadEnds[position]) && position < deadEnds.length - 1) position += 1
        if (!chosen.includes(deadEnds[position])) chosen.push(deadEnds[position])
      }
      if (chosen.length < count) {
        const rest = []
        for (let index = exit - 1; index > 0; index -= 1) {
          if (!chosen.includes(index)) rest.push(index)
        }
        rest.sort((a, b) => (dist[b] || 0) - (dist[a] || 0))
        for (const index of rest) {
          if (chosen.length >= count) break
          chosen.push(index)
        }
      }
      return chosen.slice(0, count)
    }

    function gameOptimalSteps(maze, stars) {
      const exit = maze.cols * maze.rows - 1
      const distances = [gameMazeDistances(maze, 0), ...stars.map((star) => gameMazeDistances(maze, star))]
      let best = null
      const used = new Array(stars.length).fill(false)
      const visit = (last, depth, totalSteps) => {
        if (depth === stars.length) {
          const remaining = distances[last][exit]
          if (remaining < 0) return
          const total = totalSteps + remaining
          if (best === null || total < best) best = total
          return
        }
        for (let index = 0; index < stars.length; index += 1) {
          if (used[index]) continue
          const step = distances[last][stars[index]]
          if (step < 0) continue
          used[index] = true
          visit(index + 1, depth + 1, totalSteps + step)
          used[index] = false
        }
      }
      visit(0, 0, 0)
      return best
    }

    function gameMazeWallPath(maze) {
      const cols = maze.cols
      const rows = maze.rows
      let d = ''
      const line = (x1, y1, x2, y2) => { d += `M${x1} ${y1}L${x2} ${y2}` }
      for (let row = 0; row < rows; row += 1) {
        for (let col = 0; col < cols; col += 1) {
          const cell = maze.cells[row * cols + col]
          if (cell.n) line(col, row, col + 1, row)
          if (cell.w) line(col, row, col, row + 1)
          if (row === rows - 1 && cell.s) line(col, row + 1, col + 1, row + 1)
          if (col === cols - 1 && cell.e) line(col + 1, row, col + 1, row + 1)
        }
      }
      return d
    }

    function gameFinishQuip(steps, optimal, backtracks) {
      const extra = optimal === null ? 0 : steps - optimal
      if (extra <= 0) return '一步没多走，像提前把迷宫背下来了。'
      if (backtracks <= 2) return '绕得不多，小梯跟得很稳。'
      if (extra > 16) return '弯绕得有点多，不过暗处都被你摸清了。'
      return '绕了一小段，也算把这段路走熟了。'
    }

    function createMazeRound(cols, rows) {
      const seed = (Date.now() ^ Math.floor(Math.random() * 0x7fffffff)) >>> 0
      const maze = createGameMaze(cols, rows, seed)
      const stars = pickGameStars(maze, 3)
      return { seed, maze, stars, optimal: gameOptimalSteps(maze, stars) }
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
      const yStart = 58
      const step = 148
      const height = 64 + (stops.length - 1) * step + 90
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
      const maze = buildMazeWalls(height)
      const route = points.map((point, index) => (index === 0 ? `M ${point.x} ${point.y}` : routeSegment(points[index - 1], point))).join(' ')
      const litRoute = points.slice(1).map((point, index) => (point.done ? routeSegment(points[index], point) : '')).filter(Boolean).join(' ')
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
            h('span', { className: 'rlw-map-kicker' }, '我的路线 · NAV'),
            h('h2', null, '远征路线'),
          ),
          h('span', { className: 'rlw-map-count' }, `${props.readCount} / ${chapters.length} 章`),
        ),
        h('div', { className: 'rlw-map-summary' },
          h('span', { className: 'rlw-map-summary-main' },
            h(CoinIcon, { lit: true, size: 18 }),
            h('b', null, props.coinsLit),
            h('span', null, `/ ${props.totalCoins} 枚金币`),
          ),
          h('span', { className: 'rlw-map-summary-side' }, personalSummary),
        ),
        h('div', { className: 'rlw-map-scroll' },
          h('div', {
            className: 'rlw-map-track',
            style: { height: `${height}px` },
            onPointerMove: (event) => {
              if (event.pointerType === 'touch') return
              const rect = event.currentTarget.getBoundingClientRect()
              event.currentTarget.style.setProperty('--mx', `${Math.round(event.clientX - rect.left)}px`)
              event.currentTarget.style.setProperty('--my', `${Math.round(event.clientY - rect.top)}px`)
            },
          },
            h('svg', {
              className: 'rlw-map-canvas',
              viewBox: `0 0 100 ${height}`,
              preserveAspectRatio: 'none',
              'aria-hidden': true,
            },
              h('path', { className: 'rlw-maze-field', d: maze, vectorEffect: 'non-scaling-stroke' }),
              h('path', { className: 'rlw-route-edge', d: route, vectorEffect: 'non-scaling-stroke' }),
              h('path', { className: 'rlw-route-cut', d: route, vectorEffect: 'non-scaling-stroke' }),
              h('path', { className: 'rlw-route-dots', d: route, pathLength: '100', vectorEffect: 'non-scaling-stroke' }),
              litRoute ? h('path', { className: 'rlw-route-lit', d: litRoute, vectorEffect: 'non-scaling-stroke' }) : null,
            ),
            activePoint ? h('span', {
              className: 'rlw-maze-lamp',
              style: { left: `${activePoint.x}%`, top: `${activePoint.y}px` },
              'aria-hidden': true,
            }) : null,
            activePoint ? h('div', {
              className: 'rlw-hop',
              style: { left: `calc(${activePoint.x}% + 24px)`, top: `${activePoint.y - 26}px` },
              'aria-hidden': true,
            }, h('span', { className: 'rlw-hop-inner', key: hop }, h(PetFace, { size: 30 }))) : null,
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
                    : h(Icon, { name: point.kind === 'start' ? 'flag' : 'chest', size: point.kind === 'start' ? 16 : 18 }),
                  point.kind === 'chapter' && point.done
                    ? h('span', { className: 'rlw-stop-check' }, h(Icon, { name: 'check', size: 9 }))
                    : null,
                ),
                h('span', { className: 'rlw-stop-label' },
                  h('span', { className: 'rlw-stop-kicker' },
                    point.kind === 'chapter' ? `第 ${point.index + 1} 章` : point.kind === 'start' ? '从这里出发' : '知识宝箱',
                  ),
                  h('b', null, point.kind === 'chapter' ? chapterShortTitle(point.chapter.title) : point.title),
                  point.kind === 'chapter'
                    ? h('span', { className: 'rlw-stop-coins' }, point.lights.map((lit, coinIndex) => h(CoinIcon, { key: coinIndex, lit, size: 11 })))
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
        props.onPlay ? h('div', { className: 'rlw-map-foot' },
          h('button', { type: 'button', className: 'rlw-map-play', onClick: props.onPlay, title: '看累了？去迷宫走一段' },
            h(Icon, { name: 'play', size: 13 }),
            '玩一会',
          ),
        ) : null,
      )
    }

    function MazeDrift(props) {
      const COLS = 9
      const ROWS = 9
      const TOTAL = COLS * ROWS
      const [round, setRound] = React.useState(() => createMazeRound(COLS, ROWS))
      const [player, setPlayer] = React.useState(0)
      const [visited, setVisited] = React.useState(() => new Set([0]))
      const [seen, setSeen] = React.useState(() => {
        const next = new Set([0])
        revealGameCells(round.maze, 0, next)
        return next
      })
      const [collected, setCollected] = React.useState(() => new Set())
      const [steps, setSteps] = React.useState(0)
      const [backtracks, setBacktracks] = React.useState(0)
      const [status, setStatus] = React.useState('playing')
      const [notice, setNotice] = React.useState('')
      const [auto, setAuto] = React.useState(false)
      const panelRef = React.useRef(null)
      const maze = round.maze
      const exitIndex = TOTAL - 1
      const allStars = collected.size === round.stars.length
      const explored = Math.round((visited.size / TOTAL) * 100)
      const wallPath = gameMazeWallPath(maze)

      React.useEffect(() => {
        if (panelRef.current) panelRef.current.focus()
      }, [])

      function newRound() {
        const next = createMazeRound(COLS, ROWS)
        const nextSeen = new Set([0])
        revealGameCells(next.maze, 0, nextSeen)
        setRound(next)
        setPlayer(0)
        setVisited(new Set([0]))
        setSeen(nextSeen)
        setCollected(new Set())
        setSteps(0)
        setBacktracks(0)
        setStatus('playing')
        setNotice('')
        setAuto(false)
      }

      function stepTo(next) {
        if (status !== 'playing') return
        if (!gameCanStep(maze, player, next)) {
          setNotice('前面是墙')
          return
        }
        const wasVisited = visited.has(next)
        const nextSeen = new Set(seen)
        revealGameCells(maze, next, nextSeen)
        const nextVisited = new Set(visited)
        nextVisited.add(next)
        let nextCollected = collected
        let gotStar = false
        if (round.stars.includes(next) && !collected.has(next)) {
          nextCollected = new Set(collected)
          nextCollected.add(next)
          gotStar = true
        }
        setSeen(nextSeen)
        setVisited(nextVisited)
        setCollected(nextCollected)
        setPlayer(next)
        setSteps(steps + 1)
        if (wasVisited) setBacktracks(backtracks + 1)
        if (next === exitIndex && nextCollected.size === round.stars.length) {
          setStatus('done')
          setAuto(false)
          setNotice('')
          return
        }
        if (gotStar) {
          setNotice(nextCollected.size === round.stars.length ? '星核齐了，出口已点亮。' : `找到一颗星核 · ${nextCollected.size}/${round.stars.length}`)
        } else if (next === exitIndex) {
          setNotice(`出口还锁着：还差 ${round.stars.length - nextCollected.size} 颗星核`)
        } else {
          setNotice('')
        }
      }

      function moveDir(dir) {
        if (status !== 'playing') return
        setAuto(false)
        const cell = maze.cells[player]
        let next = -1
        if (dir === 'n' && !cell.n) next = player - COLS
        else if (dir === 's' && !cell.s) next = player + COLS
        else if (dir === 'w' && !cell.w) next = player - 1
        else if (dir === 'e' && !cell.e) next = player + 1
        if (next < 0 || !gameCanStep(maze, player, next)) {
          setNotice('前面是墙')
          return
        }
        stepTo(next)
      }

      function handleCellClick(index) {
        if (status !== 'playing' || index === player) return
        if (!gameCanStep(maze, player, index)) {
          setNotice('只能走相邻的一格')
          return
        }
        setAuto(false)
        stepTo(index)
      }

      React.useEffect(() => {
        function onKeyDown(event) {
          if (event.key === 'Escape') {
            event.preventDefault()
            props.onClose()
            return
          }
          if (status !== 'playing') return
          const key = event.key.length === 1 ? event.key.toLowerCase() : event.key
          let dir = ''
          if (key === 'ArrowUp' || key === 'w') dir = 'n'
          else if (key === 'ArrowDown' || key === 's') dir = 's'
          else if (key === 'ArrowLeft' || key === 'a') dir = 'w'
          else if (key === 'ArrowRight' || key === 'd') dir = 'e'
          if (!dir) return
          event.preventDefault()
          moveDir(dir)
        }
        window.addEventListener('keydown', onKeyDown)
        return () => window.removeEventListener('keydown', onKeyDown)
      }, [status, player, visited, seen, collected, auto, round, steps, backtracks, props.onClose])

      React.useEffect(() => {
        if (!auto || status !== 'playing') return undefined
        const remaining = round.stars.filter((star) => !collected.has(star))
        let target = exitIndex
        if (remaining.length) {
          const distances = gameMazeDistances(maze, player)
          target = remaining.reduce((best, star) => {
            const bestDistance = distances[best]
            const starDistance = distances[star]
            return starDistance >= 0 && (bestDistance < 0 || starDistance < bestDistance) ? star : best
          }, remaining[0])
        }
        const next = gameMazeNextStep(maze, player, target)
        if (next < 0) {
          setAuto(false)
          return undefined
        }
        const timer = window.setTimeout(() => { stepTo(next) }, 240)
        return () => window.clearTimeout(timer)
      }, [auto, status, player, round, maze, collected, visited, seen, steps, backtracks, exitIndex])

      return h('div', {
        className: 'rlw-maze-layer',
        role: 'dialog',
        'aria-modal': 'true',
        'aria-label': '迷宫漫游',
      },
        h('div', { className: 'rlw-maze-scrim', 'aria-hidden': true }),
        h('section', { className: 'rlw-maze-panel', ref: panelRef, tabIndex: -1 },
          h('header', { className: 'rlw-maze-bar' },
            h('div', { className: 'rlw-maze-bar-copy' },
              h('span', { className: 'rlw-maze-kicker' }, 'MAZE DRIFT · 休息一下'),
              h('h2', null, '迷宫漫游'),
              h('p', null, '没有倒计时，也没有失败。走累了就回阅读。'),
            ),
            h('button', { type: 'button', className: 'rlw-maze-close', onClick: props.onClose, 'aria-label': '退出迷宫漫游', title: '退出迷宫漫游' }, h(Icon, { name: 'close', size: 16 })),
          ),
          h('div', { className: 'rlw-game-hud' },
            h('span', { className: 'rlw-game-stat' }, h('span', null, '步数'), h('b', null, String(steps))),
            h('span', { className: 'rlw-game-stat' }, h('span', null, '星核'), h('b', null, `${collected.size}/${round.stars.length}`)),
            h('span', { className: 'rlw-game-stat' }, h('span', null, '探明'), h('b', null, `${explored}%`)),
          ),
          h('div', { className: 'rlw-game-stage' },
            h('div', { className: 'rlw-game-board', style: { '--cols': String(COLS), '--rows': String(ROWS) } },
              h('svg', { className: 'rlw-game-walls', viewBox: `0 0 ${COLS} ${ROWS}`, preserveAspectRatio: 'none', 'aria-hidden': true },
                h('path', { d: wallPath, vectorEffect: 'non-scaling-stroke' }),
              ),
              h('div', { className: 'rlw-game-grid' },
                Array.from({ length: TOTAL }, (_, index) => {
                  const row = Math.floor(index / COLS) + 1
                  const col = (index % COLS) + 1
                  const isVisited = visited.has(index)
                  const isSeen = seen.has(index)
                  const hasStar = round.stars.includes(index) && !collected.has(index)
                  const isExit = index === exitIndex
                  const classes = ['rlw-game-cell', isVisited ? 'is-visited' : (isSeen ? 'is-seen' : 'is-hidden')]
                  return h('button', {
                    key: index,
                    type: 'button',
                    tabIndex: -1,
                    className: classes.join(' '),
                    onClick: () => handleCellClick(index),
                    'aria-label': `第 ${row} 行第 ${col} 列${index === player ? '，小梯在这里' : ''}${hasStar && isSeen ? '，这里有星核' : ''}${isExit ? '，出口' : ''}`,
                  },
                    isExit ? h('span', { className: `rlw-game-exit${allStars ? ' is-open' : ''}${isSeen ? '' : ' is-dim'}`, 'aria-hidden': true }, h(Icon, { name: 'flag', size: 15 })) : null,
                    hasStar && isSeen ? h('span', { className: 'rlw-game-star', 'aria-hidden': true }, h(Icon, { name: 'spark', size: 16 })) : null,
                    index === player ? h('span', { className: 'rlw-game-token', 'aria-hidden': true }, h(PetFace, { size: 32 })) : null,
                  )
                }),
              ),
              status === 'done' ? h('div', { className: 'rlw-game-result' },
                h('div', { className: 'rlw-game-result-card' },
                  h('span', { className: 'rlw-game-result-kicker' }, 'ROUTE COMPLETE'),
                  h('h3', null, '走完了。'),
                  h('div', { className: 'rlw-game-result-stats' },
                    h('span', null, h('b', null, String(steps)), h('small', null, '步')),
                    h('span', null, h('b', null, `${explored}%`), h('small', null, '探明')),
                    h('span', null, h('b', null, String(backtracks)), h('small', null, '回头')),
                    h('span', null, h('b', null, round.optimal === null ? '—' : String(round.optimal)), h('small', null, '最短')),
                  ),
                  h('p', { className: 'rlw-game-result-quip' }, gameFinishQuip(steps, round.optimal, backtracks)),
                  h('div', { className: 'rlw-game-result-actions' },
                    h('button', { type: 'button', className: 'rlw-btn primary', onClick: props.onClose }, '回阅读'),
                    h('button', { type: 'button', className: 'rlw-btn', onClick: newRound }, '再走一局'),
                  ),
                ),
              ) : null,
            ),
          ),
          h('div', { className: 'rlw-game-help' },
            h('span', null, '方向键 / WASD / 点相邻格'),
            h('span', { className: 'rlw-game-notice', role: 'status', 'aria-live': 'polite' }, notice || (allStars ? '出口已点亮' : '找到 3 颗星核，再走到出口')),
          ),
          h('div', { className: 'rlw-game-controls' },
            h('div', { className: 'rlw-game-dpad', role: 'group', 'aria-label': '方向控制' },
              h('span', null),
              h('button', { type: 'button', onClick: () => moveDir('n'), 'aria-label': '向上', title: '向上' }, h(Icon, { name: 'chevron', size: 18, className: 'rlw-dpad-icon is-up' })),
              h('span', null),
              h('button', { type: 'button', onClick: () => moveDir('w'), 'aria-label': '向左', title: '向左' }, h(Icon, { name: 'chevron', size: 18, className: 'rlw-dpad-icon is-left' })),
              h('span', { className: 'rlw-game-dpad-core', 'aria-hidden': true }, h(Icon, { name: 'spark', size: 14 })),
              h('button', { type: 'button', onClick: () => moveDir('e'), 'aria-label': '向右', title: '向右' }, h(Icon, { name: 'chevron', size: 18, className: 'rlw-dpad-icon is-right' })),
              h('span', null),
              h('button', { type: 'button', onClick: () => moveDir('s'), 'aria-label': '向下', title: '向下' }, h(Icon, { name: 'chevron', size: 18, className: 'rlw-dpad-icon is-down' })),
              h('span', null),
            ),
            h('div', { className: 'rlw-game-actions' },
              h('button', {
                type: 'button',
                className: `rlw-game-auto${auto ? ' is-on' : ''}`,
                onClick: () => setAuto((value) => !value),
                disabled: status !== 'playing',
                'aria-pressed': auto,
                title: '让小梯自己走一段，随时可以接手',
              }, auto ? '自己来' : '小梯代走'),
              h('button', { type: 'button', className: 'rlw-game-quit', onClick: props.onClose }, '回阅读'),
            ),
          ),
        ),
      )
    }

    function PetDock(props) {
      const open = Boolean(props.open)
      const tab = props.tab === 'ask' ? 'ask' : 'quiz'
      const challenge = props.challenge
      const verdict = props.verdict
      const mood = props.mood || ''
      const [pressing, setPressing] = React.useState(false)
      const buttonRef = React.useRef(null)
      const pressTimerRef = React.useRef(null)
      const longPressRef = React.useRef(false)
      const suppressClickRef = React.useRef(false)
      const wheelAtRef = React.useRef(0)
      const messagesRef = React.useRef(null)

      React.useEffect(() => {
        if (!open || tab !== 'ask') return
        const node = messagesRef.current
        if (node) node.scrollTop = node.scrollHeight
      }, [open, tab, props.askMessages, props.askLoading])

      React.useEffect(() => () => {
        if (pressTimerRef.current) clearTimeout(pressTimerRef.current)
      }, [])

      function clearPressTimer() {
        if (pressTimerRef.current) {
          clearTimeout(pressTimerRef.current)
          pressTimerRef.current = null
        }
      }

      function resetGaze() {
        const node = buttonRef.current
        if (!node) return
        node.style.setProperty('--look-x', '0')
        node.style.setProperty('--look-y', '0')
      }

      function handlePointerDown(event) {
        if (event.button !== 0) return
        setPressing(true)
        longPressRef.current = false
        clearPressTimer()
        pressTimerRef.current = setTimeout(() => {
          pressTimerRef.current = null
          longPressRef.current = true
          props.onPlay('charge', pickPetQuip(PET_QUIPS.charge), 'happy')
        }, 520)
      }

      function handlePointerUp(event) {
        if (event.button !== 0) return
        clearPressTimer()
        if (longPressRef.current) {
          longPressRef.current = false
          suppressClickRef.current = true
          setPressing(false)
          props.onPlay('pop', pickPetQuip(PET_QUIPS.burst), 'happy')
          window.setTimeout(() => { suppressClickRef.current = false }, 380)
          return
        }
        setPressing(false)
      }

      function handlePointerCancel() {
        clearPressTimer()
        longPressRef.current = false
        setPressing(false)
      }

      function handlePointerLeave() {
        clearPressTimer()
        longPressRef.current = false
        setPressing(false)
        resetGaze()
      }

      function handlePointerMove(event) {
        const node = buttonRef.current
        if (!node) return
        const rect = node.getBoundingClientRect()
        if (!rect.width || !rect.height) return
        const x = ((event.clientX - rect.left) / rect.width - 0.5) * 2
        const y = ((event.clientY - rect.top) / rect.height - 0.5) * 2
        node.style.setProperty('--look-x', Math.max(-1, Math.min(1, x)).toFixed(2))
        node.style.setProperty('--look-y', Math.max(-1, Math.min(1, y)).toFixed(2))
      }

      function handleClick(event) {
        if (suppressClickRef.current) {
          suppressClickRef.current = false
          event.preventDefault()
          return
        }
        const rect = event.currentTarget.getBoundingClientRect()
        const onHead = rect.height ? (event.clientY - rect.top) < rect.height * 0.56 : true
        if (onHead) {
          props.onPlay('love', pickPetQuip(PET_QUIPS.head), 'happy')
        } else {
          props.onPlay(pickPetQuip(['jump', 'pop', 'dance', 'stretch', 'wiggle']), pickPetQuip(PET_QUIPS.body), 'happy')
        }
      }

      function handleDoubleClick(event) {
        if (suppressClickRef.current) return
        event.preventDefault()
        props.onPlay('flip', pickPetQuip(PET_QUIPS.double), 'happy')
        props.onQuiz()
      }

      function handleContextMenu(event) {
        event.preventDefault()
        props.onPlay('sleep', pickPetQuip(PET_QUIPS.sleep), 'sleepy')
      }

      function handleWheel(event) {
        const now = Date.now()
        if (now - wheelAtRef.current < 320) return
        wheelAtRef.current = now
        props.onPlay(event.deltaY >= 0 ? 'spin' : 'flip', pickPetQuip(PET_QUIPS.wheel), 'happy')
      }

      function tool(config) {
        return h('button', {
          type: 'button',
          className: 'rlw-pet-tool',
          title: config.title,
          'aria-label': config.title,
          onClick: config.onClick,
        },
          h(Icon, { name: config.icon, size: 13 }),
          h('span', { className: 'rlw-pet-tool-label' }, config.label),
          config.badge ? h('span', { className: 'rlw-pet-tool-badge' }, config.badge) : null,
        )
      }

      function renderQuiz() {
        if (props.loading) {
          return h('div', { className: 'rlw-pet-wait', role: 'status' },
            h('span', { className: 'rlw-pet-wait-dots', 'aria-hidden': true }, h('i'), h('i'), h('i')),
            h('span', null, '正在翻你刚读过的这段…'),
          )
        }
        if (props.quizError && !challenge) {
          return h('div', { className: 'rlw-pet-problem', role: 'alert' },
            h('p', null, props.quizError),
            h('div', { className: 'rlw-pet-actions' },
              h('button', { type: 'button', className: 'rlw-pet-primary', onClick: props.onRetryQuiz }, '再试一次'),
              h('button', { type: 'button', className: 'rlw-pet-link', onClick: () => props.onTab('ask') }, '先问小梯'),
            ),
          )
        }
        if (!challenge) {
          return h('div', { className: 'rlw-pet-empty' },
            h('p', null, '要考考你刚读的内容吗？'),
            h('small', null, '一道单选或判断，只看原理，不考记忆。'),
            h('div', { className: 'rlw-pet-actions' },
              h('button', { type: 'button', className: 'rlw-pet-primary', onClick: props.onRetryQuiz }, '考考我'),
            ),
          )
        }
        if (challenge.kind === 'open') {
          return h(React.Fragment, null,
            h('div', { className: 'rlw-pet-bubble-meta' },
              h('span', { className: 'rlw-pet-kind' }, '想一想'),
              challenge.percent ? h('span', null, `读到 ${Math.round(Number(challenge.percent) || 0)}%`) : null,
            ),
            h('p', { className: 'rlw-pet-question' }, challenge.text),
            h('form', { className: 'rlw-pet-form', onSubmit: props.onAnswerSubmit },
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
          )
        }
        const isTf = challenge.type === 'tf'
        const options = Array.isArray(challenge.options) ? challenge.options : []
        return h(React.Fragment, null,
          h('div', { className: 'rlw-pet-bubble-meta' },
            h('span', { className: 'rlw-pet-kind' }, isTf ? '判断' : '单选'),
            challenge.percent ? h('span', null, `读到 ${Math.round(Number(challenge.percent) || 0)}%`) : null,
          ),
          h('p', { className: 'rlw-pet-question' }, challenge.question || ''),
          h('div', { className: 'rlw-pet-options', role: verdict ? 'group' : 'radiogroup', 'aria-label': '选项' },
            options.map((option) => {
              const picked = props.pick === option.key
              const isAnswer = Boolean(verdict && verdict.answer === option.key)
              const isRightPick = Boolean(verdict && verdict.correct && picked)
              const isWrongPick = Boolean(verdict && !verdict.correct && picked)
              const classNames = ['rlw-pet-option']
              if (picked) classNames.push('is-picked')
              if (isAnswer || isRightPick) classNames.push('is-answer')
              if (isWrongPick) classNames.push('is-wrong')
              return h('button', {
                key: option.key,
                type: 'button',
                role: verdict ? undefined : 'radio',
                'aria-checked': verdict ? undefined : picked,
                className: classNames.join(' '),
                disabled: Boolean(verdict) || props.judging,
                onClick: () => { if (!verdict) props.onPick(option.key) },
              },
                isTf ? null : h('span', { className: 'rlw-pet-option-key' }, option.key),
                h('span', { className: 'rlw-pet-option-text' }, option.text),
                (isAnswer || isRightPick) && verdict ? h(Icon, { name: 'check', size: 14 }) : null,
                isWrongPick ? h(Icon, { name: 'close', size: 13 }) : null,
              )
            }),
          ),
          verdict ? h('div', { className: `rlw-pet-verdict ${verdict.correct ? 'is-right' : 'is-wrong'}`, role: 'status' },
            h('b', null, verdict.correct ? '对了。' : '还差一点。'),
            verdict.correct ? null : h('span', { className: 'rlw-pet-answer' }, `答案：${verdict.answerLabel || verdict.answerText || verdict.answer || ''}`),
            verdict.correct || !verdict.explanation ? null : h('p', null, verdict.explanation),
          ) : null,
          props.quizError ? h('p', { className: 'rlw-pet-problem-line', role: 'alert' }, props.quizError) : null,
          h('div', { className: 'rlw-pet-actions' },
            verdict
              ? h('button', { type: 'button', className: 'rlw-pet-primary', onClick: props.onNext }, '再来一题')
              : h('button', { type: 'button', className: 'rlw-pet-primary', onClick: props.onSubmitPick, disabled: !props.pick || props.judging }, props.judging ? '小梯在看…' : '交给小梯'),
            verdict ? null : h('button', { type: 'button', className: 'rlw-pet-link', onClick: props.onNext, disabled: props.loading }, '换一题'),
            h('button', { type: 'button', className: 'rlw-pet-link', onClick: () => props.onTab('ask') }, '去问小梯'),
          ),
        )
      }

      function renderAsk() {
        return h('div', { className: 'rlw-pet-ask' },
          h('div', { className: 'rlw-pet-messages', ref: messagesRef, 'aria-live': 'polite' },
            props.askMessages.length === 0
              ? h('div', { className: 'rlw-pet-ask-empty' },
                  h('b', null, '这章哪里没想通？'),
                  h('span', null, '直接问我。我会先想，再答；只用你读过的内容和本章原文。'),
                )
              : props.askMessages.map((message, index) => h('div', { key: index, className: `rlw-pet-msg is-${message.role}` },
                  message.role === 'pet' ? h('span', { className: 'rlw-pet-msg-name' }, '小梯') : null,
                  h('div', { className: 'rlw-pet-msg-bubble' }, message.role === 'pet' ? renderMarkdown(message.text) : message.text),
                )),
            props.askLoading ? h('div', { className: 'rlw-pet-msg is-pet is-loading' },
              h('span', { className: 'rlw-pet-msg-name' }, '小梯'),
              h('div', { className: 'rlw-pet-msg-bubble' },
                h('span', { className: 'rlw-pet-wait-dots', 'aria-hidden': true }, h('i'), h('i'), h('i')),
                h('span', null, '想一想…'),
              ),
            ) : null,
            props.askError ? h('div', { className: 'rlw-pet-problem-line', role: 'alert' }, props.askError) : null,
          ),
          h('form', { className: 'rlw-pet-ask-form', onSubmit: props.onAskSubmit },
            h('textarea', {
              className: 'rlw-pet-textarea',
              rows: 2,
              value: props.askInput,
              onChange: props.onAskInputChange,
              placeholder: '这章哪里没想通？问小梯。',
              'aria-label': '向小梯提问',
              onKeyDown: (event) => {
                if (event.key === 'Enter' && !event.shiftKey) {
                  event.preventDefault()
                  if (String(props.askInput || '').trim() && !props.askLoading) props.onAskSubmit(event)
                }
              },
            }),
            h('div', { className: 'rlw-pet-actions' },
              h('button', { type: 'submit', className: 'rlw-pet-primary', disabled: props.askLoading || !String(props.askInput || '').trim() }, props.askLoading ? '想着…' : '问小梯'),
              props.askMessages.length ? h('button', { type: 'button', className: 'rlw-pet-link', onClick: props.onClearAsk }, '清空') : null,
              h('button', { type: 'button', className: 'rlw-pet-link', onClick: () => props.onTab('quiz') }, '考考我'),
            ),
          ),
        )
      }

      return h('div', { className: `rlw-pet ${open ? 'is-open' : ''}${mood ? ` is-${mood}` : ''}`, 'data-anim': props.anim || '' },
        h('span', { className: 'rlw-sr', role: 'status', 'aria-live': 'polite' }, props.animLabel ? `小梯${props.animLabel}` : ''),
        !open && props.quip ? h('div', { className: 'rlw-pet-quip', key: props.quipNonce, 'aria-hidden': true }, props.quip) : null,
        h('span', { className: 'rlw-sr', 'aria-live': 'polite', 'aria-atomic': 'true' }, open ? (tab === 'ask' ? '小梯的问答' : '小梯在考你') : ''),
        open ? h('section', { className: 'rlw-pet-bubble', role: 'dialog', 'aria-label': '小梯' },
          h('header', { className: 'rlw-pet-bubble-head' },
            h('span', { className: 'rlw-pet-bubble-name' }, '小梯'),
            h('div', { className: 'rlw-pet-tabs', role: 'tablist', 'aria-label': '和小梯做什么' },
              h('button', { type: 'button', role: 'tab', 'aria-selected': tab === 'quiz', className: `rlw-pet-tab${tab === 'quiz' ? ' on' : ''}`, onClick: () => props.onTab('quiz') }, '考考我'),
              h('button', { type: 'button', role: 'tab', 'aria-selected': tab === 'ask', className: `rlw-pet-tab${tab === 'ask' ? ' on' : ''}`, onClick: () => props.onTab('ask') }, '问小梯'),
            ),
            h('button', { type: 'button', className: 'rlw-pet-close', onClick: props.onClose, 'aria-label': '关掉小梯' }, h(Icon, { name: 'close', size: 14 })),
          ),
          tab === 'ask' ? renderAsk() : renderQuiz(),
        ) : null,
        h('div', { className: 'rlw-pet-tools', role: 'toolbar', 'aria-label': '小梯工具栏' },
          tool({ icon: 'help', label: '问', title: '问小梯一个问题', onClick: props.onAsk }),
          tool({ icon: 'spark', label: '考', title: '考考我：出一道单选题或判断题', onClick: props.onQuiz }),
          tool({ icon: 'heart', label: '摸', title: '摸摸小梯', onClick: () => props.onPlay('love', pickPetQuip(PET_QUIPS.pat), 'happy') }),
          tool({ icon: 'refresh', label: '回顾', title: '打开到期回顾', onClick: props.onReview, badge: props.due > 0 ? props.due : null }),
        ),
        h('button', {
          ref: buttonRef,
          type: 'button',
          className: `rlw-pet-button${pressing ? ' is-pressing' : ''}${props.anim ? ` is-${props.anim}` : ''}${mood ? ` is-${mood}` : ''}`,
          onClick: handleClick,
          onDoubleClick: handleDoubleClick,
          onContextMenu: handleContextMenu,
          onWheel: handleWheel,
          onPointerDown: handlePointerDown,
          onPointerUp: handlePointerUp,
          onPointerCancel: handlePointerCancel,
          onPointerLeave: handlePointerLeave,
          onPointerMove: handlePointerMove,
          draggable: false,
          title: '点一下摸摸 · 双击出题 · 右键打盹 · 按住蓄力 · 滚轮转圈',
          'aria-label': '小梯。点一下摸摸它，双击出题，右键让它打盹；也可以使用旁边的工具栏。',
        },
          h('span', { className: `rlw-pet-figure${props.anim ? ` rlw-pet-${props.anim}` : ''}${mood ? ` is-${mood}` : ''}`, key: `${props.anim || 'idle'}-${props.nonce}` },
            h(PetFace, { size: 78, mood }),
            props.anim && !['think', 'charge', 'sleep'].includes(props.anim) ? h('span', { className: 'rlw-pet-burst', 'aria-hidden': true },
              h('i'), h('i'), h('i'), h('i'),
            ) : null,
            mood === 'think' ? h('span', { className: 'rlw-pet-dots', 'aria-hidden': true }, h('i'), h('i'), h('i')) : null,
            mood === 'sleepy' || props.anim === 'sleep' ? h('span', { className: 'rlw-pet-zzz', 'aria-hidden': true }, 'z z z') : null,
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
          if (parent.closest('math, annotation, script, style, .rlw-block-tools, mark.rlw-hl, .rlw-refs, .rlw-note-card, .rlw-note-tag')) return NodeFilter.FILTER_REJECT
          return NodeFilter.FILTER_ACCEPT
        },
      })
      while (walker.nextNode()) nodes.push(walker.currentNode)
      return nodes
    }

    function normalizeNoteText(value) {
      return String(value || '').replace(/\s+/g, ' ').trim()
    }

    /** 在文本节点列表里找被选中文字；忽略换行 / 空白差异，避免保存后高亮丢失。 */
    function findNormalizedNoteRange(nodes, quote) {
      const target = normalizeNoteText(quote)
      if (!target) return null
      let combined = ''
      const mapped = []
      for (const node of nodes) {
        const text = String(node.nodeValue || '')
        for (let index = 0; index < text.length; index += 1) {
          const char = text[index]
          if (/\s/.test(char)) {
            if (combined && !combined.endsWith(' ')) {
              combined += ' '
              mapped.push({ node, index })
            }
          } else {
            combined += char
            mapped.push({ node, index })
          }
        }
      }
      const startIndex = combined.indexOf(target)
      if (startIndex < 0) return null
      const start = mapped[startIndex]
      const end = mapped[startIndex + target.length - 1]
      if (!start || !end) return null
      let cursor = 0
      let startOffset = -1
      let endOffset = -1
      for (const node of nodes) {
        const length = String(node.nodeValue || '').length
        if (node === start.node) startOffset = cursor + start.index
        if (node === end.node) endOffset = cursor + end.index + 1
        cursor += length
      }
      if (startOffset < 0 || endOffset < 0 || endOffset <= startOffset) return null
      return { start: startOffset, end: endOffset }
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
        const range = findNormalizedNoteRange(nodes, quote)
        if (!range) continue
        wrapTextRange(nodes, range.start, range.end, note.id)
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

    function noteKindLabel(note) {
      return note.sectionId === 'pet' || String(note.body || '').startsWith('小梯问：') ? '小梯的提问' : '页边注'
    }

    function clearNoteTags(root) {
      if (!root) return
      for (const tag of [...root.querySelectorAll('.rlw-note-tag')]) tag.remove()
    }

    function createNoteTag(note, order) {
      const tag = document.createElement('button')
      tag.type = 'button'
      tag.className = 'rlw-note-tag'
      tag.setAttribute('data-note-id', note.id)
      tag.setAttribute('aria-label', `${noteKindLabel(note)} ${order}：${String(note.body || '').slice(0, 80)}`)
      tag.title = `${noteKindLabel(note)} · 点击查看`
      tag.textContent = String(order)
      return tag
    }

    /**
     * Medium 式边注：不把注文做成正文里的大方块，只在被划的句子末尾浮一枚很小的编号标签；
     * 点标签或高亮句，才在附近弹出注文。找不到高亮句时，把标签放到它锚定的块后面。
     */
    function placeNoteTags(root, notes) {
      if (!root) return
      clearNoteTags(root)
      notes.forEach((note, index) => {
        const tag = createNoteTag(note, index + 1)
        const marks = [...root.querySelectorAll('mark.rlw-hl')].filter((mark) => mark.getAttribute('data-note-id') === note.id)
        const lastMark = marks[marks.length - 1]
        if (lastMark && lastMark.parentNode) {
          lastMark.parentNode.insertBefore(tag, lastMark.nextSibling)
          return
        }
        const block = note.sectionId && note.sectionId !== 'pet'
          ? [...root.querySelectorAll('[data-block-id]')].find((element) => element.getAttribute('data-block-id') === note.sectionId) || null
          : null
        if (block && block.parentNode && root.contains(block)) {
          block.parentNode.insertBefore(tag, block.nextSibling)
          return
        }
        root.appendChild(tag)
      })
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
        .rlw-reader-wrap { max-width:820px; margin:0 auto; padding:34px 24px 110px; display:grid; grid-template-columns:minmax(0,1fr); gap:0; align-items:start; }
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
        .rlw-note-tag { display:inline-flex; align-items:center; justify-content:center; min-width:20px; height:20px; margin:0 2px 0 5px; padding:0 4px; border:1px solid var(--line-strong); border-radius:999px; background:var(--surface); color:var(--ink-soft); font-family:var(--mono); font-size:10px; font-weight:600; line-height:1; vertical-align:super; cursor:pointer; user-select:none; -webkit-user-select:none; transition:background .15s ease, color .15s ease, border-color .15s ease; }
        .rlw-note-tag:hover, .rlw-note-tag.is-active { border-color:var(--green-deep); background:var(--green-deep); color:#fff; }
        .rlw-note-tag.is-pulse { animation:rlw-note-pulse .5s ease-out; }
        .rlw-note-tag-pop { max-width:360px; }
        .rlw-note-tag-pop-title { font-family:var(--serif); font-size:13px; font-weight:600; }
        .rlw-note-tag-pop-body { max-height:min(320px, 46vh); overflow-y:auto; white-space:pre-wrap; font-family:var(--sans); font-size:12px; line-height:1.68; word-break:break-word; }
        .rlw-note-tag-pop-foot { display:flex; align-items:center; justify-content:space-between; gap:10px; font-size:10px; }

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
        .rlw-ref-body { flex:1; min-height:0; display:flex; flex-direction:column; background:var(--surface-2); }
        .rlw-ref-point { flex:0 0 auto; display:flex; flex-direction:column; gap:4px; padding:10px 18px; border-bottom:1px solid var(--line); background:var(--surface); }
        .rlw-ref-point-text, .rlw-ref-quote { margin:0; font-size:12px; line-height:1.65; }
        .rlw-ref-quote { font-family:var(--serif); color:var(--muted); }
        .rlw-ref-point-label { display:inline-block; margin-right:8px; font-family:var(--mono); font-size:9px; letter-spacing:.1em; color:var(--green-deep); vertical-align:1px; }
        .rlw-ref-point mark { background:rgba(242,193,78,.34); color:inherit; padding:1px 2px; border-radius:3px; -webkit-box-decoration-break:clone; box-decoration-break:clone; }
        .rlw-ref-frame { display:block; flex:1; min-height:0; width:100%; height:auto; border:0; background:#fff; }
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
        .rlw-review-think { display:flex; align-items:flex-start; gap:8px; margin:12px 0 4px; padding:10px 12px; border:1px solid var(--line); border-radius:10px; background:var(--surface-2, var(--surface)); color:var(--ink-soft); font-size:11.5px; line-height:1.65; }
        .rlw-review-think svg { flex:0 0 auto; margin-top:2px; color:var(--green); }
        .rlw-answer { width:100%; min-height:98px; padding:10px 11px; border:1px solid var(--line); border-radius:11px; background:var(--paper); color:var(--ink); font-size:12.5px; line-height:1.7; outline:none; resize:vertical; }
        .rlw-grade-row { display:flex; gap:7px; margin-top:10px; }
        .rlw-grade-row .rlw-btn { flex:1; }
        .rlw-foot-note { margin-top:10px; font-size:10px; line-height:1.6; color:var(--muted); }
        .rlw-formula-editor { width:100%; min-height:130px; padding:11px; border:1px solid var(--line); border-radius:12px; background:var(--paper); color:var(--ink); font-family:var(--mono); font-size:12px; line-height:1.65; outline:none; resize:vertical; }

        /* companion */
        .rlw-pet { position:absolute; right:22px; bottom:18px; z-index:55; display:flex; flex-direction:column; align-items:flex-end; pointer-events:none; }
        .rlw-pet > * { pointer-events:auto; }
        .rlw-pet-quip { max-width:210px; margin-bottom:8px; padding:8px 10px; border:1.5px solid var(--ink); border-radius:14px 14px 4px 14px; background:var(--surface); color:var(--ink); font-size:10.5px; line-height:1.55; box-shadow:0 3px 0 rgba(30,44,35,.16); transform-origin:bottom right; pointer-events:none; animation:rlw-pet-quip-in .22s ease-out both; }
        .rlw-pet-tools { display:flex; align-items:center; gap:3px; margin-bottom:5px; padding:3px; border:1px solid var(--line-strong); border-radius:999px; background:rgba(255,253,247,.94); box-shadow:0 2px 0 rgba(30,44,35,.14); opacity:.72; transition:opacity .18s ease, transform .18s ease; }
        .rlw-pet:hover .rlw-pet-tools, .rlw-pet:focus-within .rlw-pet-tools, .rlw-pet.is-open .rlw-pet-tools { opacity:1; }
        .rlw-pet-tool { position:relative; height:30px; min-width:34px; padding:0 7px; display:inline-flex; align-items:center; justify-content:center; gap:3px; border:0; border-radius:999px; background:none; color:var(--ink-soft); font-size:9px; font-weight:600; line-height:1; cursor:pointer; transition:background .15s ease, color .15s ease, transform .12s ease; }
        .rlw-pet-tool:hover { background:var(--green-soft); color:var(--green-deep); }
        .rlw-pet-tool:active { transform:scale(.93); }
        .rlw-pet-tool-label { white-space:nowrap; }
        .rlw-pet-tool-badge { position:absolute; top:-2px; right:-2px; min-width:14px; height:14px; padding:0 3px; display:grid; place-items:center; border:1.5px solid var(--surface); border-radius:999px; background:var(--coral); color:#fff; font-size:8.5px; line-height:1; font-variant-numeric:tabular-nums; }
        .rlw-pet-button { position:relative; width:96px; height:100px; padding:0; border:0; background:none; display:flex; flex-direction:column; align-items:center; justify-content:flex-end; cursor:pointer; touch-action:manipulation; user-select:none; -webkit-user-select:none; perspective:360px; }
        .rlw-pet-button.is-pressing { cursor:grabbing; }
        .rlw-pet-figure { position:relative; display:block; width:78px; height:78px; transform-origin:50% 92%; filter:drop-shadow(0 5px 0 rgba(30,44,35,.16)); animation:rlw-pet-idle 3.4s ease-in-out infinite; transition:filter .2s ease; }
        .rlw-pet-figure > .rlw-pet-face { width:100%; height:100%; }
        .rlw-pet-face { display:block; overflow:visible; transition:transform .2s cubic-bezier(.2,.8,.2,1); }
        .rlw-pet-button:hover .rlw-pet-face { transform:translateY(-2px) rotate(-2.5deg) scale(1.03); }
        .rlw-pet-button.is-oops .rlw-pet-face { transform:rotate(2deg); }
        .rlw-pet-button.is-sleepy .rlw-pet-face, .rlw-pet-figure.is-sleepy .rlw-pet-face { transform:translateY(2px) rotate(-2deg); }
        .rlw-pet-tail { transform-box:view-box; transform-origin:74px 66px; animation:rlw-pet-tail 3.6s ease-in-out infinite; }
        .rlw-pet-ear { transform-box:view-box; }
        .rlw-pet-ear-l { transform-origin:28px 38px; animation:rlw-pet-ear-l 5.2s ease-in-out infinite; }
        .rlw-pet-ear-r { transform-origin:68px 38px; animation:rlw-pet-ear-r 5.6s ease-in-out infinite; }
        .rlw-pet-eyes { transform-box:fill-box; transform-origin:center; animation:rlw-pet-blink 5.6s ease-in-out infinite; }
        .rlw-pet-eyes.is-closed { animation:none; }
        .rlw-pet-pupils { transform:translate(calc(var(--look-x, 0) * 1.9px), calc(var(--look-y, 0) * 1.5px)); transition:transform .12s ease-out; }
        .rlw-pet-face.is-think .rlw-pet-pupils { transform:translate(1px, -1.8px); }
        .rlw-pet-sweat { animation:rlw-pet-sweat 1.5s ease-in-out both; }
        .rlw-pet-figure.rlw-pet-jump { animation:rlw-pet-jump .76s cubic-bezier(.34,1.56,.64,1) both; }
        .rlw-pet-figure.rlw-pet-spin { animation:rlw-pet-spin .8s cubic-bezier(.34,1.56,.64,1) both; }
        .rlw-pet-figure.rlw-pet-wiggle { animation:rlw-pet-wiggle .76s ease-in-out both; }
        .rlw-pet-figure.rlw-pet-flip { animation:rlw-pet-flip .86s cubic-bezier(.3,1.25,.5,1) both; transform-style:preserve-3d; }
        .rlw-pet-figure.rlw-pet-pop { animation:rlw-pet-pop .66s cubic-bezier(.34,1.56,.64,1) both; }
        .rlw-pet-figure.rlw-pet-love { animation:rlw-pet-love .82s ease-in-out both; }
        .rlw-pet-figure.rlw-pet-nod { animation:rlw-pet-nod .72s ease-in-out both; }
        .rlw-pet-figure.rlw-pet-shake { animation:rlw-pet-shake .8s ease-in-out both; }
        .rlw-pet-figure.rlw-pet-sleep { animation:rlw-pet-sleep 2.6s ease-in-out both; }
        .rlw-pet-figure.rlw-pet-dance { animation:rlw-pet-dance 1.3s ease-in-out both; }
        .rlw-pet-figure.rlw-pet-charge { animation:rlw-pet-charge 1s ease-in-out both; }
        .rlw-pet-figure.rlw-pet-stretch { animation:rlw-pet-stretch 1.25s ease-in-out both; }
        .rlw-pet-figure.rlw-pet-think { animation:rlw-pet-think 1.5s ease-in-out both; }
        .rlw-pet-figure.is-happy { filter:drop-shadow(0 5px 0 rgba(30,44,35,.16)) drop-shadow(0 0 10px rgba(255,200,61,.38)); }
        .rlw-pet-figure.is-sleepy { filter:drop-shadow(0 3px 0 rgba(30,44,35,.12)) saturate(.92); animation:rlw-pet-breathe 4.6s ease-in-out infinite; }
        .rlw-pet-button.is-pressing .rlw-pet-figure { animation:rlw-pet-squish .46s ease-in-out infinite alternate; }
        .rlw-pet-name { position:absolute; bottom:0; left:50%; transform:translateX(-50%); padding:2px 9px; border:1.5px solid var(--surface); border-radius:999px; background:var(--ink); color:#fbf8ee; font-size:9.5px; line-height:1.5; letter-spacing:.08em; box-shadow:0 2px 0 rgba(15,27,19,.3); }
        .rlw-pet-burst { position:absolute; inset:0; pointer-events:none; }
        .rlw-pet-burst i { position:absolute; left:39px; top:40px; width:8px; height:8px; border-radius:50%; opacity:0; animation:rlw-burst .65s ease-out both; }
        .rlw-pet-burst i:nth-child(1) { --dx:-30px; --dy:-25px; background:#ffc83d; animation-delay:.02s; }
        .rlw-pet-burst i:nth-child(2) { --dx:27px; --dy:-21px; background:#ef6e56; animation-delay:.07s; }
        .rlw-pet-burst i:nth-child(3) { --dx:-23px; --dy:8px; background:#1c8b58; animation-delay:.11s; }
        .rlw-pet-burst i:nth-child(4) { --dx:25px; --dy:12px; background:#3c6f9f; animation-delay:.15s; }
        .rlw-pet-figure.rlw-pet-jump .rlw-pet-burst i { background:#ffc83d; }
        .rlw-pet-figure.rlw-pet-love .rlw-pet-burst i { background:#ef6e56; }
        .rlw-pet-figure.rlw-pet-spin .rlw-pet-burst i { background:#1c8b58; }
        .rlw-pet-figure.rlw-pet-flip .rlw-pet-burst i { background:#3c6f9f; }
        .rlw-pet-figure.rlw-pet-pop .rlw-pet-burst i { background:#ffc83d; }
        .rlw-pet-dots { position:absolute; top:-5px; right:3px; display:inline-flex; align-items:center; gap:2px; padding:3px 6px; border:1px solid var(--line-strong); border-radius:999px; background:var(--surface); box-shadow:0 2px 0 rgba(30,44,35,.1); pointer-events:none; }
        .rlw-pet-dots i { width:4px; height:4px; border-radius:50%; background:var(--green); animation:rlw-pet-dot 1s ease-in-out infinite; }
        .rlw-pet-dots i:nth-child(2) { animation-delay:.16s; }
        .rlw-pet-dots i:nth-child(3) { animation-delay:.32s; }
        .rlw-pet-zzz { position:absolute; top:-8px; right:-2px; font-family:var(--mono); font-size:10px; font-weight:700; letter-spacing:.12em; color:var(--green-deep); pointer-events:none; animation:rlw-pet-zzz 2.2s ease-in-out infinite; }
        .rlw-pet-bubble { position:relative; width:320px; max-width:min(320px, calc(100vw - 42px)); max-height:min(520px, calc(100vh - 200px)); overflow-y:auto; margin-bottom:10px; padding:14px 15px 14px; border:1.5px solid var(--ink); border-radius:18px 18px 4px 18px; background:var(--surface); color:var(--ink); box-shadow:0 4px 0 rgba(30,44,35,.75), 0 24px 46px -30px rgba(15,27,19,.55); transform-origin:bottom right; animation:rlw-bubble-in .28s cubic-bezier(.2,.9,.3,1.2) both; scrollbar-width:thin; }
        .rlw-pet-close { position:absolute; top:9px; right:9px; width:25px; height:25px; display:grid; place-items:center; padding:0; border:0; border-radius:8px; background:none; color:var(--muted); cursor:pointer; }
        .rlw-pet-close:hover { background:var(--surface-2); color:var(--ink); }
        .rlw-pet-bubble-head { display:flex; align-items:center; gap:7px; padding-right:25px; }
        .rlw-pet-bubble-name { font-size:10px; font-weight:600; letter-spacing:.05em; color:var(--green-deep); white-space:nowrap; }
        .rlw-pet-tabs { display:inline-flex; align-items:center; gap:2px; padding:2px; border:1px solid var(--line); border-radius:999px; background:var(--surface-2); }
        .rlw-pet-tab { height:24px; padding:0 9px; border:0; border-radius:999px; background:none; color:var(--muted); font-size:10px; font-weight:600; line-height:1; cursor:pointer; transition:background .15s ease, color .15s ease, box-shadow .15s ease; }
        .rlw-pet-tab:hover { color:var(--ink); }
        .rlw-pet-tab.on { background:var(--surface); color:var(--ink); box-shadow:0 1px 0 rgba(30,44,35,.14); }
        .rlw-pet-bubble-meta { display:flex; align-items:center; flex-wrap:wrap; gap:6px; margin-top:10px; font-size:9.5px; color:var(--muted); }
        .rlw-pet-kind { padding:2px 7px; border:1px solid #ebd089; border-radius:999px; background:var(--yellow-soft); color:#75540b; font-size:9px; font-weight:600; }
        .rlw-pet-question { margin:9px 0 12px; font-family:var(--serif); font-size:15px; line-height:1.68; letter-spacing:-.005em; color:var(--ink); }
        .rlw-pet-bubble-meta + .rlw-pet-question { margin-top:7px; }
        .rlw-pet-options { display:flex; flex-direction:column; gap:6px; margin:0 0 2px; }
        .rlw-pet-option { width:100%; display:flex; align-items:flex-start; gap:8px; padding:9px 10px; border:1px solid var(--line-strong); border-radius:11px; background:var(--paper); color:var(--ink); text-align:left; font-size:12px; line-height:1.55; cursor:pointer; transition:border-color .15s ease, background .15s ease, box-shadow .15s ease, transform .12s ease; }
        .rlw-pet-option:hover:not(:disabled) { border-color:var(--green); background:var(--surface); transform:translateY(-1px); }
        .rlw-pet-option:disabled { cursor:default; opacity:.92; }
        .rlw-pet-option.is-picked { border-color:var(--green-deep); background:var(--green-soft); box-shadow:0 2px 0 rgba(20,100,62,.16); }
        .rlw-pet-option.is-answer { border-color:var(--green); background:var(--green-soft); color:var(--green-deep); }
        .rlw-pet-option.is-wrong { border-color:var(--coral); background:var(--peach-soft); color:#9c3f2d; }
        .rlw-pet-option > svg { flex:0 0 auto; margin-left:auto; margin-top:2px; }
        .rlw-pet-option-key { flex:0 0 20px; width:20px; height:20px; display:grid; place-items:center; border:1px solid currentColor; border-radius:7px; font-family:var(--mono); font-size:10px; font-weight:700; line-height:1; }
        .rlw-pet-option-text { flex:1; min-width:0; }
        .rlw-pet-verdict { margin-top:9px; padding:8px 10px; border:1px solid #c5ddc9; border-radius:11px; background:var(--green-soft); color:var(--green-deep); font-size:11px; line-height:1.6; }
        .rlw-pet-verdict.is-wrong { border-color:#efc4b8; background:var(--peach-soft); color:#8b3d2c; }
        .rlw-pet-verdict b { display:block; font-size:12px; }
        .rlw-pet-verdict span { display:block; font-weight:600; }
        .rlw-pet-verdict p { margin:4px 0 0; font-weight:400; color:var(--ink-soft); }
        .rlw-pet-form { display:flex; flex-direction:column; gap:7px; }
        .rlw-pet-input { width:100%; height:34px; padding:0 10px; border:1px solid var(--line-strong); border-radius:10px; background:var(--paper); color:var(--ink); font-size:11.5px; outline:none; }
        .rlw-pet-input::placeholder, .rlw-pet-textarea::placeholder { color:#6b7569; }
        .rlw-pet-textarea { width:100%; min-height:56px; padding:8px 10px; border:1px solid var(--line-strong); border-radius:10px; background:var(--paper); color:var(--ink); font-size:11.5px; line-height:1.55; outline:none; resize:vertical; }
        .rlw-pet-actions { display:flex; align-items:center; justify-content:flex-end; flex-wrap:wrap; gap:8px; margin-top:8px; }
        .rlw-pet-primary { height:31px; padding:0 12px; border:1px solid var(--green-deep); border-radius:9px; background:var(--green-deep); color:#fffdf7; font-size:11px; font-weight:600; cursor:pointer; box-shadow:0 2px 0 #0b3621; }
        .rlw-pet-primary:hover { background:#0f5737; }
        .rlw-pet-primary:disabled { opacity:.42; cursor:default; }
        .rlw-pet-link { height:31px; padding:0 4px; border:0; background:none; color:var(--green-deep); font-size:10.5px; cursor:pointer; }
        .rlw-pet-link:hover { text-decoration:underline; text-underline-offset:3px; }
        .rlw-pet-link:disabled { opacity:.4; cursor:default; text-decoration:none; }
        .rlw-pet-wait { display:flex; align-items:center; gap:8px; padding:16px 2px 6px; font-size:11px; line-height:1.6; color:var(--muted); }
        .rlw-pet-wait-dots { display:inline-flex; align-items:center; gap:3px; }
        .rlw-pet-wait-dots i { width:5px; height:5px; border-radius:50%; background:var(--green); animation:rlw-pet-dot 1s ease-in-out infinite; }
        .rlw-pet-wait-dots i:nth-child(2) { animation-delay:.16s; }
        .rlw-pet-wait-dots i:nth-child(3) { animation-delay:.32s; }
        .rlw-pet-problem { display:flex; flex-direction:column; gap:2px; padding:13px 0 2px; font-size:11.5px; line-height:1.65; color:#8b3d2c; }
        .rlw-pet-problem p { margin:0; }
        .rlw-pet-problem-line { margin:8px 0 0; font-size:10.5px; line-height:1.55; color:#8b3d2c; }
        .rlw-pet-empty { padding:14px 0 2px; }
        .rlw-pet-empty p { margin:0 0 4px; font-family:var(--serif); font-size:14px; line-height:1.5; }
        .rlw-pet-empty small { display:block; font-size:10.5px; line-height:1.65; color:var(--muted); }
        .rlw-pet-ask { display:flex; flex-direction:column; gap:8px; margin-top:10px; }
        .rlw-pet-messages { display:flex; flex-direction:column; gap:7px; max-height:230px; overflow-y:auto; padding:2px 2px 2px 0; scrollbar-width:thin; }
        .rlw-pet-ask-empty { padding:10px 2px 4px; display:flex; flex-direction:column; gap:4px; }
        .rlw-pet-ask-empty b { font-family:var(--serif); font-size:14px; font-weight:600; }
        .rlw-pet-ask-empty span { font-size:10.5px; line-height:1.6; color:var(--muted); }
        .rlw-pet-msg { display:flex; flex-direction:column; gap:2px; max-width:94%; }
        .rlw-pet-msg.is-user { align-self:flex-end; align-items:flex-end; }
        .rlw-pet-msg.is-pet { align-self:flex-start; }
        .rlw-pet-msg-name { font-size:9px; font-weight:600; letter-spacing:.05em; color:var(--green-deep); }
        .rlw-pet-msg-bubble { padding:7px 9px; border:1px solid var(--line); border-radius:12px; background:var(--paper); font-size:11.5px; line-height:1.7; color:var(--ink); overflow-wrap:anywhere; }
        .rlw-pet-msg.is-user .rlw-pet-msg-bubble { border-color:var(--green-deep); border-radius:12px 12px 4px 12px; background:var(--green-deep); color:#fffdf7; }
        .rlw-pet-msg.is-pet .rlw-pet-msg-bubble { border-radius:4px 12px 12px 12px; background:var(--surface); }
        .rlw-pet-msg.is-pet .rlw-pet-msg-bubble p { margin:0 0 .5em; }
        .rlw-pet-msg.is-pet .rlw-pet-msg-bubble p:last-child { margin-bottom:0; }
        .rlw-pet-msg.is-pet .rlw-pet-msg-bubble ul, .rlw-pet-msg.is-pet .rlw-pet-msg-bubble ol { margin:.3em 0; padding-left:1.2em; }
        .rlw-pet-msg.is-loading .rlw-pet-msg-bubble { display:flex; align-items:center; gap:6px; color:var(--muted); }
        .rlw-pet-ask-form { display:flex; flex-direction:column; gap:6px; }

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
        .rlw-narrow .rlw-pet-tools { gap:2px; padding:2px; }
        .rlw-narrow .rlw-pet-tool { height:28px; min-width:30px; padding:0 5px; font-size:8.5px; }
        .rlw-narrow .rlw-pet-bubble { width:min(320px, calc(100vw - 24px)); max-width:calc(100vw - 24px); max-height:min(460px, calc(100vh - 180px)); }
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
        @keyframes rlw-pet-idle { 0%, 100% { transform:translateY(0) rotate(0) scale(1); } 50% { transform:translateY(-3px) rotate(-1deg) scale(1.01,.99); } }
        @keyframes rlw-pet-breathe { 0%, 100% { transform:translateY(0) scale(1); } 50% { transform:translateY(2px) scale(1.02,.97); } }
        @keyframes rlw-pet-blink { 0%, 42%, 46%, 100% { transform:scaleY(1); } 44% { transform:scaleY(.12); } }
        @keyframes rlw-pet-tail { 0%, 100% { transform:rotate(-3deg); } 50% { transform:rotate(7deg); } }
        @keyframes rlw-pet-ear-l { 0%, 88%, 100% { transform:rotate(0); } 91% { transform:rotate(-9deg); } 94% { transform:rotate(3deg); } }
        @keyframes rlw-pet-ear-r { 0%, 80%, 100% { transform:rotate(0); } 84% { transform:rotate(8deg); } 88% { transform:rotate(-3deg); } }
        @keyframes rlw-pet-sweat { 0% { opacity:0; transform:translateY(-4px) scale(.6); } 30% { opacity:1; transform:translateY(0) scale(1); } 100% { opacity:0; transform:translateY(7px) scale(.9); } }
        @keyframes rlw-pet-dot { 0%, 100% { transform:translateY(0); opacity:.45; } 50% { transform:translateY(-3px); opacity:1; } }
        @keyframes rlw-pet-zzz { 0%, 100% { opacity:.35; transform:translate(0,2px) scale(.92); } 50% { opacity:1; transform:translate(3px,-3px) scale(1.06); } }
        @keyframes rlw-pet-squish { from { transform:scale(1,.98); } to { transform:scale(1.06,.9); } }
        @keyframes rlw-pet-charge { 0% { transform:translateY(0) scale(1); } 50% { transform:translateY(2px) scale(1.08,.9) rotate(-2deg); } 100% { transform:translateY(0) scale(.95,1.06) rotate(2deg); } }
        @keyframes rlw-pet-nod { 0%, 100% { transform:translateY(0) rotate(0); } 25% { transform:translateY(3px) rotate(0) scaleY(.97); } 50% { transform:translateY(0); } 75% { transform:translateY(3px) scaleY(.97); } }
        @keyframes rlw-pet-shake { 0%, 100% { transform:rotate(0); } 15% { transform:rotate(-9deg) translateY(-1px); } 30% { transform:rotate(9deg); } 45% { transform:rotate(-7deg); } 60% { transform:rotate(7deg); } 75% { transform:rotate(-4deg); } }
        @keyframes rlw-pet-sleep { 0% { transform:translateY(0) rotate(0) scale(1); } 35% { transform:translateY(4px) rotate(-4deg) scale(.98,1.02); } 70% { transform:translateY(4px) rotate(-4deg) scale(.98,1.02); } 100% { transform:translateY(0) rotate(0) scale(1); } }
        @keyframes rlw-pet-dance { 0%, 100% { transform:translateY(0) rotate(0); } 15% { transform:translateY(-5px) rotate(-8deg); } 30% { transform:translateY(0) rotate(8deg); } 45% { transform:translateY(-5px) rotate(-6deg); } 60% { transform:translateY(0) rotate(6deg); } 80% { transform:translateY(-3px) rotate(-3deg); } }
        @keyframes rlw-pet-stretch { 0%, 100% { transform:scale(1); } 35% { transform:translateY(-3px) scale(.92,1.12) rotate(-2deg); } 65% { transform:translateY(-3px) scale(.92,1.12) rotate(2deg); } }
        @keyframes rlw-pet-think { 0%, 100% { transform:translateY(0) rotate(0); } 35% { transform:translateY(-2px) rotate(-4deg); } 70% { transform:translateY(-2px) rotate(3deg); } }
        @keyframes rlw-pet-jump { 0% { transform:translateY(0) scale(1); } 20% { transform:translateY(-18px) scale(.98,1.03); } 45% { transform:translateY(-27px) scale(1.03,.97); } 68% { transform:translateY(-8px) scale(1.01,.99); } 84% { transform:translateY(2px) scale(.98,1.02); } 100% { transform:translateY(0) scale(1); } }
        @keyframes rlw-pet-spin { 0% { transform:rotate(0) translateY(0) scale(1); } 42% { transform:rotate(175deg) translateY(-13px) scale(.95); } 100% { transform:rotate(360deg) translateY(0) scale(1); } }
        @keyframes rlw-pet-wiggle { 0%,100% { transform:rotate(0) translateY(0); } 16% { transform:rotate(-11deg) translateY(-3px); } 33% { transform:rotate(11deg) translateY(-2px); } 50% { transform:rotate(-8deg); } 66% { transform:rotate(8deg); } 82% { transform:rotate(-4deg); } }
        @keyframes rlw-pet-flip { 0% { transform:rotateY(0) translateY(0) scale(1); } 46% { transform:rotateY(180deg) translateY(-14px) scale(.92); } 100% { transform:rotateY(360deg) translateY(0) scale(1); } }
        @keyframes rlw-pet-pop { 0% { transform:scale(1); } 27% { transform:scale(1.16,.9); } 52% { transform:scale(.94,1.1); } 78% { transform:scale(1.06,.96); } 100% { transform:scale(1); } }
        @keyframes rlw-pet-love { 0% { transform:translateY(0) scale(1); } 28% { transform:translateY(-11px) scale(1.07); } 52% { transform:translateY(-5px) scale(1.02); } 74% { transform:translateY(-12px) scale(1.05); } 100% { transform:translateY(0) scale(1); } }


        /* ── 深空远征舱 · 主题基础（覆盖远征手账的纸面层）────────── */
        .rlw {
          --ink:#e7f1ff; --ink-soft:#b9cbe2; --muted:#8399b6;
          --paper:#050a12; --surface:#0a1422; --surface-2:#0f1e31;
          --line:rgba(125,170,220,.16); --line-strong:rgba(125,195,255,.32);
          --green:#6cf2b0; --green-deep:#8df6c2; --green-soft:rgba(108,242,176,.10);
          --yellow:#ffb547; --yellow-soft:rgba(255,181,71,.12);
          --peach-soft:rgba(255,84,104,.10); --blue-soft:rgba(91,231,255,.10); --coral:#ff5468;
          --copper:#5be7ff; --copper-deep:#9beeff; --copper-soft:rgba(91,231,255,.12);
          --cyan:#5be7ff; --cyan-deep:#27a9c4; --cyan-soft:rgba(91,231,255,.12);
          --amber:#ffb547; --amber-soft:rgba(255,181,71,.12); --amber-deep:#c78a1f;
          --map:#030810; --map-2:#071120; --map-ink:#dcecff; --map-muted:#7f9bb9;
          --map-line:rgba(91,231,255,.16); --map-copper:#ffb547;
          --serif:var(--sans);
          --sans:"Inter","Noto Sans CJK SC","Alibaba PuHuiTi 3.0","PingFang SC","Microsoft YaHei",system-ui,sans-serif;
          --mono:"JetBrains Mono",ui-monospace,"SFMono-Regular","Cascadia Code",monospace;
          background:var(--paper); color:var(--ink); color-scheme:dark;
        }
        .rlw button:focus-visible, .rlw a:focus-visible, .rlw input:focus-visible, .rlw textarea:focus-visible, .rlw summary:focus-visible { outline:2px solid var(--copper); outline-offset:2px; }
        .rlw-main { scrollbar-color:#23384f transparent; }
        .rlw-main::-webkit-scrollbar-thumb { background:#23384f; }

        /* header */
        .rlw-head { height:54px; flex:0 0 54px; gap:20px; padding:0 20px; border-bottom:1px solid var(--line); background:var(--paper); }
        .rlw-brand { gap:11px; }
        .rlw-logo { position:relative; overflow:hidden; width:30px; height:30px; flex:0 0 30px; border:1px solid var(--ink); border-radius:4px; background:var(--ink); box-shadow:none; color:var(--copper-soft); }
        .rlw-logo::after { content:""; position:absolute; right:0; bottom:0; width:8px; height:8px; background:var(--copper); clip-path:polygon(100% 0,100% 100%,0 100%); }
        .rlw-brand-text { gap:2px; }
        .rlw-brand-text b { font-size:13px; font-weight:600; letter-spacing:.03em; }
        .rlw-brand-text small { font-family:var(--mono); font-size:8.5px; letter-spacing:.14em; color:var(--muted); }
        .rlw-tabs { height:100%; gap:24px; padding:0; border:0; border-radius:0; background:none; }
        .rlw-tab { position:relative; height:100%; padding:0 1px; gap:6px; border-radius:0; font-size:12px; color:var(--muted); }
        .rlw-tab:hover { color:var(--ink); background:none; }
        .rlw-tab.on { color:var(--ink); background:none; box-shadow:none; font-weight:600; }
        .rlw-tab.on::after { content:""; position:absolute; left:0; right:0; bottom:-1px; height:2px; background:var(--copper); }
        .rlw-tab.on svg { color:var(--copper-deep); }
        .rlw-head-right { gap:6px; }
        .rlw-icon-btn { width:32px; height:32px; flex:0 0 32px; border:1px solid transparent; border-radius:6px; background:none; color:var(--ink-soft); }
        .rlw-icon-btn:hover { border-color:var(--line); background:var(--surface); color:var(--ink); }
        .rlw-coin-chip { height:30px; gap:5px; padding:0 8px; border:1px solid var(--line); border-radius:4px; background:none; color:var(--ink); }
        .rlw-coin-chip b { font-size:13px; font-weight:600; }
        .rlw-coin-chip span { font-family:var(--mono); font-size:9px; color:var(--muted); }
        .rlw-coin-icon.is-off { opacity:.55; }
        .rlw-btn { height:31px; padding:0 11px; border:1px solid var(--line-strong); border-radius:5px; background:none; color:var(--ink); font-size:11.5px; font-weight:500; letter-spacing:.01em; box-shadow:none; }
        .rlw-btn:hover { background:var(--surface); border-color:var(--ink-soft); }
        .rlw-btn:active { transform:translateY(1px); box-shadow:none; }
        .rlw-btn.primary { background:var(--ink); border-color:var(--ink); color:#e8f2ff; box-shadow:none; font-weight:600; }
        .rlw-btn.primary:hover { background:#0c2d3b; border-color:#0c2d3b; }
        .rlw-btn.review { background:var(--coral); border-color:var(--coral); color:#e8f2ff; box-shadow:none; font-weight:600; }
        .rlw-btn.review:hover { background:#ff6b7c; border-color:#ff6b7c; }
        .rlw-btn.big { height:38px; padding:0 14px; border-radius:6px; font-size:12px; }
        .rlw-btn.subtle-danger { color:var(--coral); }
        .rlw-review-quiet { height:31px; border:1px solid transparent; border-radius:5px; background:none; color:var(--ink-soft); font-size:11.5px; }
        .rlw-review-quiet:hover { border-color:var(--line); background:var(--surface); color:var(--ink); }
        .rlw-due-badge { min-width:17px; height:17px; background:#e8f2ff; color:var(--coral); font-size:9px; }
        .rlw-link { padding:4px 0; color:var(--copper-deep); font-size:11px; letter-spacing:.02em; }
        .rlw-link:hover { text-decoration-color:var(--copper); }
        .rlw-toasts { top:64px; right:18px; gap:6px; }
        .rlw-toast { border:1px solid #0c1a29; border-radius:4px; background:var(--ink); color:#e8f2ff; box-shadow:0 18px 40px -24px rgba(0,0,0,.7); }
        .rlw-toast-close { width:20px; height:20px; border-radius:3px; }

        /* course map — the ink labyrinth */
        .rlw-map { width:264px; flex:0 0 264px; border-right:1px solid rgba(255,181,71,.18); background-color:var(--map); background-image:radial-gradient(120% 70% at 50% 0, rgba(24,84,130,.16), transparent 62%); color:var(--map-ink); }
        .rlw-map-head { padding:18px 16px 10px; gap:8px; }
        .rlw-map-kicker { font-family:var(--mono); font-size:8.5px; font-weight:500; letter-spacing:.18em; color:var(--map-copper); }
        .rlw-map-head h2 { margin:5px 0 0; font-family:var(--serif); font-size:21px; font-weight:600; letter-spacing:.01em; color:var(--map-ink); }
        .rlw-map-count { margin-top:2px; padding:3px 7px; border:1px solid rgba(255,181,71,.25); border-radius:2px; background:none; color:var(--map-muted); font-family:var(--mono); font-size:9.5px; letter-spacing:.06em; }
        .rlw-map-summary { margin:0 16px 8px; padding:11px 0; border:0; border-top:1px solid var(--map-line); border-bottom:1px solid var(--map-line); border-radius:0; background:none; color:var(--map-ink); box-shadow:none; }
        .rlw-map-summary-main { gap:5px; }
        .rlw-map-summary-main b { font-family:var(--serif); font-size:23px; font-weight:500; line-height:1; }
        .rlw-map-summary-main span { font-family:var(--mono); font-size:9px; letter-spacing:.02em; color:var(--map-muted); }
        .rlw-map-summary-side { font-family:var(--mono); font-size:9px; line-height:1.5; letter-spacing:.01em; color:var(--map-muted); }
        .rlw-map-scroll { padding-bottom:12px; scrollbar-color:#2e4035 transparent; }
        .rlw-map-scroll::-webkit-scrollbar { width:8px; }
        .rlw-map-scroll::-webkit-scrollbar-thumb { border:2px solid transparent; border-radius:99px; background:#2e4035; background-clip:content-box; }
        .rlw-map-canvas { pointer-events:none; }
        .rlw-maze-field { fill:none; stroke:rgba(91,231,255,.24); stroke-width:1.1; stroke-linecap:square; }
        .rlw-route-edge { fill:none; stroke:rgba(255,181,71,.3); stroke-width:52; stroke-linecap:round; stroke-linejoin:round; }
        .rlw-route-cut { fill:none; stroke:var(--map-2); stroke-width:49; stroke-linecap:round; stroke-linejoin:round; }
        .rlw-route-dots { fill:none; stroke:rgba(255,181,71,.36); stroke-width:1.8; stroke-linecap:round; stroke-dasharray:.4 4.2; }
        .rlw-route-lit { fill:none; stroke:var(--map-copper); stroke-width:1.8; stroke-linecap:round; stroke-linejoin:round; filter:drop-shadow(0 0 5px rgba(255,181,71,.45)); }
        .rlw-maze-lamp { position:absolute; z-index:1; width:220px; height:220px; margin:-110px 0 0 -110px; border-radius:50%; background:radial-gradient(circle, rgba(255,181,71,.16), rgba(255,181,71,.05) 42%, transparent 70%); pointer-events:none; transition:left .6s cubic-bezier(.2,.8,.2,1), top .6s cubic-bezier(.2,.8,.2,1); }
        .rlw-hop { z-index:4; filter:drop-shadow(0 6px 10px rgba(0,0,0,.35)); }
        .rlw-hop-inner { animation:rlw-hop .62s .06s cubic-bezier(.34,1.56,.64,1) both; }
        .rlw-stop { width:144px; gap:6px; transform:translate(-50%, -17px); color:var(--map-ink); }
        .rlw-stop-node { width:34px; height:34px; flex:0 0 34px; border:1px solid rgba(255,181,71,.55); border-radius:50%; background:#07111c; color:var(--map-ink); box-shadow:none; transition:transform .18s ease, box-shadow .18s ease, background .18s ease, border-color .18s ease; }
        .rlw-stop:hover .rlw-stop-node { transform:translateY(-1px); box-shadow:0 0 0 4px rgba(255,181,71,.10); }
        .rlw-stop:active .rlw-stop-node { transform:translateY(1px); box-shadow:none; }
        .rlw-stop-number { font-family:var(--mono); font-size:10px; font-weight:500; letter-spacing:.05em; }
        .rlw-stop.is-done .rlw-stop-node { background:var(--map-copper); border-color:var(--map-copper); color:#150e04; }
        .rlw-stop.is-start.is-done .rlw-stop-node { background:var(--map-copper); color:#150e04; }
        .rlw-stop.is-current:not(.is-done) .rlw-stop-node { background:var(--map-copper); color:#150e04; }
        .rlw-stop.is-current .rlw-stop-node { border-color:var(--map-copper); box-shadow:0 0 0 4px rgba(255,181,71,.14); }
        .rlw-stop.is-treasure.is-done .rlw-stop-node { background:var(--map-copper); color:#150e04; }
        .rlw-stop-check { top:-4px; right:-4px; width:15px; height:15px; border:0; background:var(--map-ink); color:#07111c; box-shadow:0 0 0 1px #07111c; }
        .rlw-stop-label { width:100%; gap:2px; padding:6px 7px 7px; border:1px solid rgba(255,181,71,.16); border-radius:3px; background:rgba(8,13,11,.82); box-shadow:none; backdrop-filter:blur(4px); transition:border-color .18s, background .18s, box-shadow .18s; }
        .rlw-stop:hover .rlw-stop-label { border-color:rgba(255,181,71,.4); background:rgba(4,10,19,.94); }
        .rlw-stop.is-current .rlw-stop-label { border-color:rgba(255,181,71,.55); background:rgba(7,17,32,.94); box-shadow:0 14px 30px -20px rgba(0,0,0,.7); }
        .rlw-stop-kicker { font-family:var(--mono); font-size:9px; font-weight:500; letter-spacing:.08em; color:var(--map-copper); }
        .rlw-stop-label b { font-size:11.5px; font-weight:500; line-height:1.42; color:var(--map-ink); }
        .rlw-stop-coins { gap:2px; margin-top:3px; }
        .rlw-stop .rlw-coin-icon.is-off { opacity:.28; }
        .rlw-stop-hint { margin-top:2px; font-size:9.5px; line-height:1.4; color:var(--map-muted); }
        .rlw-map-guide { margin:6px 16px 12px; padding:12px 0 0; gap:4px; border:0; border-top:1px solid var(--map-line); border-radius:0; background:none; }
        .rlw-map-guide b { font-size:10px; font-weight:500; letter-spacing:.04em; color:var(--map-copper); }
        .rlw-map-guide span { font-size:9.5px; line-height:1.7; color:var(--map-muted); }

        /* shared type */
        .rlw-eyebrow { display:inline-flex; align-items:center; gap:9px; font-family:var(--mono); font-size:9.5px; font-weight:600; letter-spacing:.15em; color:var(--copper-deep); }
        .rlw-eyebrow::before { content:""; width:22px; height:1px; background:var(--copper); }
        .rlw-kicker { margin-bottom:4px; font-family:var(--mono); font-size:9px; font-weight:600; letter-spacing:.12em; color:var(--copper-deep); }
        .rlw-meta { font-size:11.5px; line-height:1.7; color:var(--muted); }
        .rlw-page-head { margin-bottom:24px; }
        .rlw-page-head h1 { margin:10px 0 8px; font-family:var(--serif); font-size:34px; font-weight:600; line-height:1.3; letter-spacing:-.02em; }
        .rlw-page-head p { max-width:620px; margin:0; font-size:12px; line-height:1.75; color:var(--muted); }
        .rlw-section-head h2 { font-family:var(--serif); font-size:24px; font-weight:600; line-height:1.35; letter-spacing:-.01em; }
        .rlw-section-head p { margin-top:4px; font-size:11px; line-height:1.65; color:var(--muted); }

        /* home */
        .rlw-home { background:var(--paper); }
        .rlw-home-inner { max-width:960px; padding:30px 34px 104px; gap:26px; }
        .rlw-due-banner { gap:12px; padding:10px 14px; border:1px solid rgba(255,84,104,.3); border-left:2px solid var(--coral); border-radius:0; background:rgba(255,84,104,.36); }
        .rlw-due-icon { width:30px; height:30px; flex:0 0 30px; border:1px solid rgba(255,84,104,.3); border-radius:3px; background:none; color:var(--coral); }
        .rlw-due-text b { font-size:12px; }
        .rlw-due-text span { font-size:10.5px; color:var(--muted); }
        .rlw-due-banner .rlw-btn.primary { background:var(--coral); border-color:var(--coral); }
        .rlw-hero { grid-template-columns:minmax(0,1.15fr) 250px; gap:34px; padding:28px 0 24px; border:0; border-top:1px solid var(--ink); border-radius:0; background:none; box-shadow:none; overflow:visible; align-items:start; }
        .rlw-hero::before, .rlw-hero::after { display:none; }
        .rlw-hero h1 { margin:12px 0 13px; font-size:46px; font-weight:600; line-height:1.22; letter-spacing:-.035em; }
        .rlw-hero-lede { max-width:430px; font-size:13.5px; line-height:1.85; color:var(--ink-soft); }
        .rlw-hero-actions { margin-top:16px; gap:10px; }
        .rlw-hero-actions .rlw-btn { height:28px; padding:0; border:0; background:none; color:var(--ink-soft); box-shadow:none; }
        .rlw-hero-actions .rlw-btn:hover { background:none; color:var(--copper-deep); }
        .rlw-hero-progress { margin-top:24px; max-width:420px; gap:8px; }
        .rlw-hero-progress-head { font-family:var(--mono); font-size:9.5px; letter-spacing:.08em; color:var(--muted); }
        .rlw-hero-progress-head b, .rlw-hero-progress-head > span:last-child { font-family:var(--serif); font-size:12px; font-weight:600; letter-spacing:0; color:var(--ink); }
        .rlw-progress-line { position:relative; height:16px; overflow:visible; border:0; border-radius:0; background:repeating-linear-gradient(to right, var(--line-strong) 0 1px, transparent 1px 12.5%) 0 0 / 100% 6px no-repeat; }
        .rlw-progress-line span { position:absolute; left:0; bottom:2px; height:2px; border-radius:0; background:var(--copper); }
        .rlw-hero-whisper { font-size:10.5px; letter-spacing:.01em; color:var(--muted); }
        .rlw-ticket { position:relative; overflow:hidden; gap:6px; width:100%; padding:18px 18px 16px; border:0; border-radius:4px; background:var(--ink); color:var(--map-ink); box-shadow:0 26px 60px -36px rgba(0,0,0,.7); transform:none; transition:transform .2s ease, box-shadow .2s ease; }
        .rlw-ticket::before { content:""; position:absolute; left:0; right:0; top:0; height:2px; background:var(--copper); }
        .rlw-ticket::after { content:""; position:absolute; right:-34px; top:-34px; width:120px; height:120px; border:1px solid rgba(255,181,71,.18); border-radius:50%; pointer-events:none; }
        .rlw-ticket > * { position:relative; z-index:1; }
        .rlw-ticket:hover { transform:translateY(-2px); box-shadow:0 32px 64px -36px rgba(0,0,0,.75); }
        .rlw-ticket:active { transform:translateY(0); box-shadow:0 18px 40px -30px rgba(0,0,0,.7); }
        .rlw-ticket-top { font-family:var(--mono); font-size:9px; font-weight:500; letter-spacing:.16em; color:var(--map-copper); }
        .rlw-ticket-stamp { width:24px; height:24px; border:1px solid rgba(255,181,71,.35); border-radius:50%; background:none; }
        .rlw-ticket-no { margin-top:8px; font-family:var(--mono); font-size:10.5px; font-weight:500; letter-spacing:.18em; color:var(--map-muted); }
        .rlw-ticket-title { font-family:var(--serif); font-size:21px; line-height:1.45; letter-spacing:-.01em; color:var(--map-ink); }
        .rlw-ticket-meta { font-family:var(--mono); font-size:9.5px; line-height:1.6; letter-spacing:.02em; color:var(--map-muted); }
        .rlw-ticket-perf { margin:12px -18px 10px; border-top:1px solid rgba(255,181,71,.18); }
        .rlw-ticket-cta { margin-top:2px; padding:8px 10px; border-radius:2px; background:var(--map-copper); color:#150e04; font-size:11px; font-weight:600; box-shadow:none; }
        .rlw-pouch { gap:14px; padding:18px 0 4px; border:0; border-top:1px solid var(--line); border-bottom:1px solid var(--line); border-radius:0; background:none; box-shadow:none; }
        .rlw-pouch-heading { gap:2px; }
        .rlw-pouch-title { font-family:var(--serif); font-size:19px; font-weight:600; }
        .rlw-pouch-hint { font-size:10px; letter-spacing:.02em; color:var(--muted); }
        .rlw-pouch-summary { font-family:var(--mono); font-size:8.5px; letter-spacing:.04em; color:var(--copper-deep); }
        .rlw-pouch-grid { grid-template-columns:repeat(2, minmax(0,1fr)); gap:0; }
        .rlw-pouch-card { min-height:92px; gap:6px; padding:10px 18px 14px; border:0; border-left:1px solid var(--line); border-radius:0; background:none; box-shadow:none; transition:background .16s ease; }
        .rlw-pouch-card:first-child { border-left:0; padding-left:0; }
        .rlw-pouch-card:nth-child(2) { padding-right:0; }
        .rlw-pouch-card:hover { transform:none; border-color:var(--line); background:rgba(0,0,0,.03); box-shadow:none; }
        .rlw-pouch-card:active { transform:none; }
        .rlw-pouch-card.is-empty { border-style:solid; background:none; }
        .rlw-pouch-card-kicker { gap:5px; font-family:var(--mono); font-size:9px; font-weight:600; letter-spacing:.1em; color:var(--copper-deep); }
        .rlw-pouch-card-body { font-family:var(--serif); font-size:15px; font-weight:500; line-height:1.65; }
        .rlw-pouch-card.is-empty .rlw-pouch-card-body { font-weight:400; color:var(--muted); }
        .rlw-pouch-card-meta { margin-top:6px; font-size:10px; color:var(--muted); }
        .rlw-level-grid { grid-template-columns:1fr; gap:0; border-top:1px solid var(--line); }
        .rlw-level { gap:16px; padding:15px 2px; border:0; border-bottom:1px solid var(--line); border-radius:0; background:none; box-shadow:none; transition:background .18s ease, padding .18s ease; }
        .rlw-level:hover { transform:none; border-color:var(--line); background:rgba(0,0,0,.03); box-shadow:none; padding-left:8px; padding-right:8px; }
        .rlw-level:active { transform:none; box-shadow:none; }
        .rlw-level-num { width:34px; height:auto; flex:0 0 34px; border:0; border-radius:0; background:none; color:var(--copper-deep); font-family:var(--serif); font-size:19px; font-weight:400; }
        .rlw-level-body { gap:2px; }
        .rlw-level-kicker { font-family:var(--mono); font-size:9.5px; letter-spacing:.06em; color:var(--muted); }
        .rlw-level-body strong { font-family:var(--serif); font-size:17px; font-weight:600; line-height:1.5; }
        .rlw-level-meta { font-size:10.5px; color:var(--muted); }
        .rlw-level-coins { gap:3px; margin-top:4px; }
        .rlw-level-arrow { color:var(--line-strong); transition:transform .18s ease, color .18s ease; }
        .rlw-level:hover .rlw-level-arrow { color:var(--copper-deep); transform:translateX(3px); }
        .rlw-wiki-grid { grid-template-columns:repeat(2, minmax(0,1fr)); gap:0 28px; border-top:1px solid var(--line); }
        .rlw-wiki-card { gap:4px; padding:14px 0; border:0; border-bottom:1px solid var(--line); border-radius:0; background:none; box-shadow:none; }
        .rlw-wiki-card:hover { transform:none; border-color:var(--line); background:rgba(0,0,0,.03); box-shadow:none; }
        .rlw-wiki-card-type { font-family:var(--mono); font-size:9px; letter-spacing:.1em; color:var(--copper-deep); }
        .rlw-wiki-card strong { font-family:var(--serif); font-size:15px; font-weight:600; }
        .rlw-wiki-card-sum { font-size:11px; color:var(--muted); }
        .rlw-wiki-card small { font-family:var(--mono); font-size:8.5px; color:var(--muted); }
        .rlw-empty-paper { padding:16px 0; border:0; border-left:2px solid var(--copper); border-radius:0; background:none; }
        .rlw-empty-icon { width:42px; height:42px; flex:0 0 42px; border:1px solid var(--line); border-radius:3px; background:none; color:var(--copper-deep); }

        /* knowledge tree */
        .rlw-tree-wrap { max-width:980px; padding:34px 34px 90px; }
        .rlw-tree { padding:24px 0 0; border:0; border-top:1px solid var(--ink); border-radius:0; background:none; box-shadow:none; }
        .rlw-tree-root { gap:12px; padding:12px 15px; border-radius:3px; background:var(--ink); color:var(--map-ink); box-shadow:none; }
        .rlw-tree-root-icon { width:28px; height:28px; border-radius:2px; background:none; color:var(--map-copper); }
        .rlw-tree-root b { font-family:var(--serif); font-size:14px; font-weight:600; }
        .rlw-tree-root span { font-family:var(--mono); font-size:8px; color:var(--map-muted); }
        .rlw-tree-branches { gap:20px; margin-top:22px; padding-left:22px; border-left:1px solid var(--line); }
        .rlw-tree-branch { gap:10px; }
        .rlw-tree-chapter { gap:12px; padding:14px 2px; border:0; border-bottom:1px solid var(--line); border-radius:0; background:none; transition:background .16s ease; }
        .rlw-tree-chapter:hover { transform:none; border-color:var(--line); background:rgba(0,0,0,.03); }
        .rlw-tree-ch-num { font-family:var(--mono); font-size:9px; letter-spacing:.08em; color:var(--copper-deep); }
        .rlw-tree-ch-title { font-family:var(--serif); font-size:15px; font-weight:600; line-height:1.5; }
        .rlw-tree-ch-meta { font-family:var(--mono); font-size:9px; color:var(--muted); }
        .rlw-tree-chapter > svg { color:var(--line-strong); }
        .rlw-tree-pages { gap:10px; margin-left:18px; padding-left:20px; border-left:1px dashed var(--line-strong); }
        .rlw-tree-page { gap:3px; padding:12px 0; border:0; border-bottom:1px solid var(--line); border-radius:0; background:none; transition:background .16s ease; }
        .rlw-tree-page:hover { transform:none; border-color:var(--line); background:rgba(0,0,0,.03); }
        .rlw-tree-page b { font-family:var(--serif); font-size:14px; font-weight:600; }
        .rlw-tree-page span { font-size:10.5px; color:var(--muted); }
        .rlw-tree-page em { font-family:var(--mono); font-size:9px; color:var(--copper-deep); }
        .rlw-tree-empty, .rlw-tree-unassigned { font-family:var(--mono); font-size:8.5px; letter-spacing:.02em; color:var(--muted); }

        /* wiki list */
        .rlw-list { width:248px; flex:0 0 248px; border-right:1px solid var(--line); background:var(--paper); }
        .rlw-list-head { padding:18px 16px 10px; }
        .rlw-list-kicker { font-family:var(--mono); font-size:8.5px; letter-spacing:.16em; color:var(--copper-deep); }
        .rlw-list-head strong { font-family:var(--serif); font-size:18px; font-weight:600; }
        .rlw-search { height:32px; margin:0 14px 10px; padding:0 2px; border:0; border-bottom:1px solid var(--line-strong); border-radius:0; background:none; font-size:12px; }
        .rlw-search:focus { border-color:var(--copper); outline:none; }
        .rlw-search::placeholder { color:#6f89a6; }
        .rlw-create input { height:32px; padding:0 2px; border:0; border-bottom:1px solid var(--line-strong); border-radius:0; background:none; font-size:11.5px; outline:none; }
        .rlw-create input:focus { border-color:var(--copper); }
        .rlw-item { gap:3px; margin-bottom:0; padding:12px 14px; border-bottom:1px solid var(--line); border-radius:0; background:none; box-shadow:none; }
        .rlw-item:hover { background:rgba(0,0,0,.03); }
        .rlw-item.on { background:rgba(0,0,0,.045); box-shadow:inset 2px 0 0 var(--copper); }
        .rlw-item-title { font-family:var(--serif); font-size:14px; font-weight:600; }
        .rlw-item.on .rlw-item-title { color:var(--ink); }
        .rlw-item-sum { font-size:10px; color:var(--muted); }
        .rlw-item-meta { font-family:var(--mono); font-size:9px; letter-spacing:.02em; color:var(--muted); }
        .rlw-list-foot { padding:10px 14px 12px; border-top:1px solid var(--line); }
        .rlw-empty-mini { font-size:11px; color:var(--muted); }
        .rlw-empty { max-width:460px; margin:130px auto 0; }
        .rlw-empty h2 { font-family:var(--serif); font-size:23px; font-weight:600; }
        .rlw-empty p { font-size:12px; color:var(--muted); }
        .rlw-lint { margin:20px 26px 0; padding:12px 14px; border:1px solid var(--line); border-left:2px solid var(--copper); border-radius:0; background:none; font-size:11.5px; }

        /* articles and reading */
        .rlw-article { max-width:860px; padding:40px 44px 90px; }
        .rlw-doc-head { margin-bottom:28px; padding-bottom:22px; border-bottom:1px solid var(--line); }
        .rlw-doc-topline { gap:10px; }
        .rlw-doc-pill { padding:0; border:0; border-radius:0; background:none; color:var(--muted); font-family:var(--mono); font-size:9px; letter-spacing:.04em; }
        .rlw-doc-head h1 { margin:14px 0 12px; font-family:var(--serif); font-size:34px; font-weight:600; line-height:1.35; letter-spacing:-.025em; }
        .rlw-doc-meta { gap:6px; font-family:var(--mono); font-size:10px; letter-spacing:.02em; color:var(--muted); }
        .rlw-actions { gap:8px; margin-top:18px; }
        .rlw-editor { min-height:480px; padding:16px; border:1px solid var(--line); border-radius:3px; background:var(--surface); font-size:12px; }
        .rlw-reader-banner, .rlw-edit-banner { margin-bottom:18px; padding:10px 13px; border:0; border-left:2px solid var(--accent, var(--copper)); border-radius:0; background:rgba(255,181,71,.42); color:var(--copper-deep); font-size:11px; }
        .rlw-reader-banner { border-left-color:var(--green); background:rgba(108,242,176,.6); color:var(--green-deep); }
        .rlw-read-progress { gap:12px; margin:0 0 24px; padding:10px 0; border-top:1px solid var(--line); border-bottom:1px solid var(--line); font-family:var(--mono); font-size:9.5px; letter-spacing:.04em; color:var(--muted); }
        .rlw-read-progress-label { color:var(--copper-deep); }
        .rlw-read-progress-track { height:2px; border:0; border-radius:0; background:var(--line); }
        .rlw-read-progress-track i { border-radius:0; background:var(--copper); }
        .rlw-read-progress-hint { color:var(--muted); }
        .rlw-reader-wrap { max-width:1000px; padding:34px 28px 110px; grid-template-columns:minmax(0,1fr) 200px; gap:30px; }
        .rlw-reading .rlw-doc-head { margin-bottom:26px; }
        .rlw-md { font-size:17px; line-height:1.95; }
        .rlw-md h2 { margin:1.9em 0 .55em; font-size:25px; font-weight:600; letter-spacing:-.015em; }
        .rlw-md h3 { margin:1.55em 0 .45em; font-size:19.5px; font-weight:600; }
        .rlw-md h4 { margin:1.35em 0 .4em; font-size:16.5px; font-weight:600; }
        .rlw-md a { color:var(--ink); text-decoration-color:var(--copper); }
        .rlw-md a:hover { color:var(--copper-deep); }
        .rlw-md blockquote { margin:1.4em 0; padding:4px 0 4px 18px; border-left:2px solid var(--copper); border-radius:0; background:none; color:var(--ink-soft); font-family:var(--sans); font-size:13px; line-height:1.85; }
        .rlw-md code { background:var(--surface-2); border-radius:2px; }
        .rlw-md code.math { background:var(--copper-soft); color:#ffdca0; }
        .rlw-md pre { border-radius:3px; background:var(--ink); color:var(--map-ink); }
        .rlw-md img { border-radius:2px; }
        .rlw-md ::selection, .rlw-md::selection { background:rgba(91,231,255,.28); color:var(--ink); }
        .rlw-html th { background:var(--surface-2); }
        .rlw-html th, .rlw-html td { border-color:var(--line); }
        .rlw-html details { border-radius:2px; background:none; }
        .rlw-html details[open] { border-color:var(--line-strong); }
        .rlw-html summary { color:var(--copper-deep); }
        .rlw-html math[display="block"] { border-radius:0; background:none; }
        .rlw-figure figcaption { font-size:10.5px; color:var(--muted); }
        .rlw-material { padding:0 2px; border:0; border-bottom:1px solid var(--copper); border-radius:0; background:none; color:var(--copper-deep) !important; font-size:.78em; }
        .rlw-material:hover { background:var(--copper-soft); }
        .rlw-recommended { margin:36px 0 0; padding:20px 0 0; border:0; border-top:1px solid var(--line); border-left:0; border-radius:0; background:none; box-shadow:none; }
        .rlw-recommended-title { font-family:var(--serif); font-size:19px; font-weight:600; }
        .rlw-recommended-icon { width:26px; height:26px; border:1px solid var(--line); border-radius:2px; background:none; color:var(--copper-deep); }
        .rlw-recommended-sub { font-family:var(--mono); font-size:9px; color:var(--muted); }
        .rlw-recommended-list { gap:0; }
        .rlw-recommended-item { padding:11px 0; border:0; border-bottom:1px solid var(--line); border-radius:0; background:none; }
        .rlw-recommended-item:hover { transform:none; border-color:var(--line); background:rgba(0,0,0,.03); }
        .rlw-recommended-kind { padding:2px 6px; border:1px solid var(--line-strong); border-radius:2px; background:none; color:var(--copper-deep); font-family:var(--mono); font-size:8px; }
        .rlw-recommended-name { font-size:12.5px; }
        .rlw-recommended-code { font-family:var(--mono); font-size:9px; }
        .rlw-hl { padding:1px 0; border-radius:0; background:rgba(91,231,255,.28); box-shadow:0 1px 0 var(--copper); }
        .rlw-hl:hover { background:rgba(91,231,255,.38); }

        /* margin notes */
        .rlw-margin { padding-left:20px; border-left:1px solid var(--line); }
        .rlw-margin-empty { top:28px; padding:14px 0 0; border:0; border-top:1px solid var(--line); border-radius:0; background:none; }
        .rlw-margin-empty-icon { width:28px; height:28px; border:1px solid var(--line); border-radius:2px; background:none; color:var(--copper-deep); }
        .rlw-margin-empty b { font-family:var(--serif); font-size:13px; font-weight:600; }
        .rlw-margin-empty span:last-child { font-size:10px; line-height:1.7; color:var(--muted); }
        .rlw-note-card { padding:10px 0 10px 14px; border:0; border-left:2px solid var(--copper); border-radius:0; background:none; box-shadow:none; }
        .rlw-note-card.is-active { border-color:var(--ink); border-left-color:var(--copper); background:rgba(0,0,0,.03); box-shadow:none; }
        .rlw-note-mark { left:-11px; top:10px; width:20px; height:20px; border:0; border-radius:50%; background:var(--ink); color:var(--copper-soft); box-shadow:none; }
        .rlw-note-body { font-size:11.5px; line-height:1.7; color:var(--ink-soft); }
        .rlw-note-foot { margin-top:6px; font-family:var(--mono); font-size:8px; letter-spacing:.04em; color:var(--muted); }
        .rlw-note-delete { width:20px; height:20px; border-radius:3px; }
        .rlw-inline-notes { padding-top:26px; border-top:1px solid var(--line); }
        .rlw-inline-notes h2 { font-family:var(--serif); font-size:20px; font-weight:600; }
        .rlw-finish { gap:18px; margin:30px 0 8px; padding:20px 22px; border:0; border-radius:4px; background:var(--ink); color:var(--map-ink); box-shadow:0 24px 56px -38px rgba(0,0,0,.7); }
        .rlw-finish.is-done { border-color:transparent; background:var(--ink); box-shadow:0 24px 56px -38px rgba(0,0,0,.7); }
        .rlw-finish-stamp { width:62px; height:62px; flex:0 0 62px; border:1px dashed rgba(255,181,71,.65); border-radius:50%; background:none; color:var(--map-copper); font-family:var(--mono); font-size:8px; letter-spacing:.06em; }
        .rlw-finish-stamp.is-stamped { border-style:solid; border-color:var(--map-copper); background:var(--map-copper); color:#150e04; }
        .rlw-finish .rlw-kicker { color:var(--map-copper); }
        .rlw-finish h2 { margin:0 0 5px; font-family:var(--serif); font-size:21px; font-weight:600; color:var(--map-ink); }
        .rlw-finish p { font-size:11px; line-height:1.7; color:var(--map-muted); }
        .rlw-finish .rlw-btn { border-color:rgba(255,181,71,.35); background:none; color:var(--map-ink); }
        .rlw-finish .rlw-btn:hover { border-color:var(--map-copper); background:rgba(255,181,71,.1); }
        .rlw-finish .rlw-btn.primary { border-color:var(--map-copper); background:var(--map-copper); color:#150e04; }
        .rlw-finish .rlw-btn.primary:hover { background:#ffd07a; border-color:#ffd07a; }
        .rlw-finish-note { font-size:9.5px; color:var(--map-muted); }
        .rlw-finish.is-fresh .rlw-finish-stamp { animation:rlw-stamp-in .58s cubic-bezier(.34,1.56,.64,1) both; }

        /* note composer / block editing */
        .rlw-add-block { padding:8px 2px; border:0; border-top:1px dashed var(--line-strong); border-radius:0; background:none; }
        .rlw-add-block > span { font-size:10px; color:var(--muted); }
        .rlw-note-composer { gap:7px; margin-bottom:18px; padding:14px 16px; border:1px solid var(--line); border-left:2px solid var(--copper); border-radius:0; background:none; box-shadow:none; }
        .rlw-note-composer-head b { font-family:var(--serif); font-size:13px; }
        .rlw-note-composer-head span { font-size:10px; color:var(--muted); }
        .rlw-note-composer input { height:32px; padding:0 2px; border:0; border-bottom:1px solid var(--line-strong); border-radius:0; background:none; font-size:11.5px; outline:none; }
        .rlw-note-composer input:focus { border-color:var(--copper); }
        .rlw-note-composer textarea { min-height:78px; padding:9px 10px; border:1px solid var(--line); border-radius:2px; background:var(--surface); font-size:12px; }
        .rlw-md .rlw-block:hover { outline-color:var(--line-strong); }
        .rlw-md .rlw-block[contenteditable="true"]:focus { outline-color:var(--copper); background:rgba(255,255,255,.35); }
        .rlw-block-tools { top:-18px; right:-3px; gap:3px; }
        .rlw-block-tools button { height:22px; padding:0 6px; border:1px solid var(--line); border-radius:2px; background:var(--surface); font-size:10.5px; }
        .rlw-block-tools button:hover { border-color:var(--copper); color:var(--copper-deep); }
        .rlw-block-menu { width:152px; padding:5px; border:1px solid var(--ink); border-radius:3px; background:var(--surface); box-shadow:0 22px 46px -24px rgba(0,0,0,.5); }
        .rlw-block-menu-item { padding:7px 8px; border-radius:2px; }
        .rlw-block-menu-item:hover, .rlw-block-menu-item:focus-visible { background:var(--copper-soft); }
        .rlw-block-menu-item b { font-size:11.5px; }
        .rlw-block-menu-item span { font-family:var(--mono); font-size:8.5px; }

        /* selection popover */
        .rlw-note-pop { gap:9px; padding:12px 14px 13px; border:1px solid var(--ink); border-radius:3px; background:var(--ink); color:#e8f2ff; box-shadow:0 30px 60px -24px rgba(0,0,0,.7); }
        .rlw-note-pop::after { border-right:1px solid var(--ink); border-bottom:1px solid var(--ink); background:var(--ink); }
        .rlw-pop-grip { width:22px; height:22px; border-radius:2px; background:var(--copper); color:var(--ink); }
        .rlw-pop-tabs { padding:2px; border-radius:2px; background:rgba(255,255,255,.07); }
        .rlw-pop-tab { height:25px; border-radius:2px; color:rgba(231,241,255,.55); font-size:10px; }
        .rlw-pop-tab.on { background:var(--map-ink); color:var(--ink); }
        .rlw-pop-close { width:25px; height:25px; border-radius:2px; color:rgba(231,241,255,.55); }
        .rlw-pop-quote { padding-left:10px; border-left:2px solid var(--copper); color:rgba(231,241,255,.6); font-size:11px; }
        .rlw-pop-input { padding:9px 10px; border:1px solid rgba(231,241,255,.16); border-radius:2px; background:rgba(255,255,255,.05); font-size:12px; }
        .rlw-pop-input:focus { border-color:var(--map-copper); }
        .rlw-pop-primary { height:31px; padding:0 13px; border:0; border-radius:2px; background:var(--map-copper); color:#150e04; font-size:11px; }
        .rlw-pop-primary:hover { background:#ffd07a; }
        .rlw-pop-secondary { height:31px; border:1px solid rgba(231,241,255,.22); border-radius:2px; background:none; font-size:10.5px; }
        .rlw-pop-answer { border-radius:2px; background:rgba(255,255,255,.055); font-size:11.5px; }

        /* reference drawer & modals */
        .rlw-ref-mask { background:rgba(0,0,0,.44); }
        .rlw-ref-sheet { border-left:1px solid var(--ink); background:var(--surface); box-shadow:-20px 0 50px -28px rgba(0,0,0,.55); }
        .rlw-ref-head { padding:16px 18px 13px; border-bottom:1px solid var(--line); }
        .rlw-ref-kind { font-family:var(--mono); font-size:8.5px; letter-spacing:.12em; color:var(--copper-deep); }
        .rlw-ref-head b { font-family:var(--serif); font-size:18px; font-weight:600; }
        .rlw-ref-sub { font-family:var(--mono); font-size:9.5px; }
        .rlw-ref-open { font-size:10.5px; color:var(--copper-deep); }
        .rlw-ref-body { background:var(--paper); }
        .rlw-ref-foot { padding:10px 18px; border-top:1px solid var(--line); background:var(--surface); font-size:10px; }
        .rlw-modal { border:1px solid var(--ink); border-radius:3px; background:var(--surface); box-shadow:0 30px 80px -30px rgba(0,0,0,.55); }
        .rlw-modal-mask { background:rgba(0,0,0,.46); }
        .rlw-modal-head { padding:16px 20px 13px; border-bottom:1px solid var(--line); }
        .rlw-modal-icon { width:32px; height:32px; flex:0 0 32px; border:1px solid var(--line); border-radius:2px; background:none; color:var(--copper-deep); }
        .rlw-modal-head b { font-family:var(--serif); font-size:15px; font-weight:600; }
        .rlw-modal-close { width:30px; height:30px; border:1px solid transparent; border-radius:2px; background:none; }
        .rlw-modal-close:hover { border-color:var(--line); background:var(--paper); }
        .rlw-modal-body { padding:20px; }
        .rlw-modal-body h2 { font-family:var(--serif); font-size:22px; font-weight:600; }
        .rlw-modal-body > p { font-size:12px; color:var(--muted); }
        .rlw-question { font-size:21px !important; font-weight:600; }
        .rlw-reason { padding:9px 11px; border-left:2px solid var(--copper); border-radius:0; background:none; color:var(--ink-soft); font-size:11px; }
        .rlw-answer { min-height:98px; padding:10px 11px; border:1px solid var(--line); border-radius:2px; background:var(--paper); font-size:12px; }
        .rlw-answer:focus { border-color:var(--copper); outline:none; }
        .rlw-foot-note { font-size:9.5px; color:var(--muted); }
        .rlw-formula-editor { border:1px solid var(--line); border-radius:2px; background:var(--paper); }

        /* companion */
        .rlw-pet { right:18px; bottom:14px; }
        .rlw-pet-quip { max-width:210px; margin-bottom:8px; padding:8px 10px; border:1px solid var(--line); border-radius:8px 8px 2px 8px; background:var(--surface); color:var(--ink); font-size:10px; box-shadow:0 14px 30px -22px rgba(0,0,0,.5); }
        .rlw-pet-tools { gap:2px; margin-bottom:4px; padding:3px 4px; border:1px solid var(--line); border-radius:5px; background:rgba(8,18,32,.82); box-shadow:0 14px 30px -24px rgba(0,0,0,.45); opacity:.72; backdrop-filter:blur(10px); }
        .rlw-pet-tool { height:28px; min-width:30px; padding:0 6px; border-radius:3px; font-size:9px; color:var(--ink-soft); }
        .rlw-pet-tool:hover { background:rgba(0,0,0,.05); color:var(--copper-deep); }
        .rlw-pet-tool-badge { border-color:var(--surface); background:var(--coral); font-size:8px; }
        .rlw-pet-button { width:90px; height:96px; }
        .rlw-pet-figure { width:72px; height:72px; filter:drop-shadow(0 10px 14px rgba(0,0,0,.18)); }
        .rlw-pet-figure.is-happy { filter:drop-shadow(0 10px 14px rgba(0,0,0,.18)) drop-shadow(0 0 10px rgba(255,181,71,.35)); }
        .rlw-pet-figure.is-sleepy { filter:drop-shadow(0 8px 12px rgba(0,0,0,.14)) saturate(.9); }
        .rlw-pet-name { bottom:0; padding:2px 5px; border:0; border-radius:0; background:none; color:var(--copper-deep); font-family:var(--mono); font-size:9.5px; letter-spacing:.16em; box-shadow:none; }
        .rlw-pet-bubble { width:336px; max-width:min(336px, calc(100vw - 42px)); max-height:min(540px, calc(100vh - 190px)); margin-bottom:10px; padding:14px 15px; border:1px solid var(--line-strong); border-radius:4px; background:var(--surface); color:var(--ink); box-shadow:0 28px 60px -30px rgba(0,0,0,.55); }
        .rlw-pet-close { top:8px; right:8px; width:24px; height:24px; border-radius:2px; }
        .rlw-pet-close:hover { background:var(--surface-2); }
        .rlw-pet-bubble-name { font-family:var(--mono); font-size:8.5px; letter-spacing:.14em; color:var(--copper-deep); }
        .rlw-pet-tabs { padding:2px; border:1px solid var(--line); border-radius:2px; background:none; }
        .rlw-pet-tab { height:23px; padding:0 9px; border-radius:2px; font-size:9.5px; font-weight:500; color:var(--muted); }
        .rlw-pet-tab.on { background:var(--ink); color:var(--map-ink); box-shadow:none; }
        .rlw-pet-bubble-meta { margin-top:10px; font-family:var(--mono); font-size:9.5px; color:var(--muted); }
        .rlw-pet-kind { padding:2px 6px; border:0; border-left:2px solid var(--copper); border-radius:0; background:none; color:var(--copper-deep); font-family:var(--mono); font-size:8px; }
        .rlw-pet-question { margin:9px 0 12px; font-family:var(--serif); font-size:15px; line-height:1.7; font-weight:600; }
        .rlw-pet-options { gap:6px; }
        .rlw-pet-option { gap:8px; padding:9px 10px; border:1px solid var(--line); border-radius:2px; background:none; font-size:11.5px; }
        .rlw-pet-option:hover:not(:disabled) { border-color:var(--copper); background:rgba(255,181,71,.35); transform:none; }
        .rlw-pet-option.is-picked { border-color:var(--copper); background:var(--copper-soft); box-shadow:none; }
        .rlw-pet-option.is-answer { border-color:var(--green); background:var(--green-soft); color:var(--green-deep); }
        .rlw-pet-option.is-wrong { border-color:var(--coral); background:var(--peach-soft); color:#ff8797; }
        .rlw-pet-option-key { width:19px; height:19px; flex:0 0 19px; border:1px solid var(--line-strong); border-radius:2px; font-family:var(--mono); font-size:9px; }
        .rlw-pet-verdict { margin-top:9px; padding:8px 10px; border:1px solid var(--line); border-left:2px solid var(--green); border-radius:0; background:none; color:var(--green-deep); font-size:10.5px; }
        .rlw-pet-verdict.is-wrong { border-color:var(--line); border-left-color:var(--coral); background:none; color:#ff8797; }
        .rlw-pet-form { gap:7px; }
        .rlw-pet-input { height:33px; padding:0 2px; border:0; border-bottom:1px solid var(--line-strong); border-radius:0; background:none; font-size:11px; }
        .rlw-pet-input:focus { border-color:var(--copper); outline:none; }
        .rlw-pet-textarea { min-height:56px; padding:8px 10px; border:1px solid var(--line); border-radius:2px; background:var(--paper); font-size:11px; }
        .rlw-pet-primary { height:30px; padding:0 12px; border:1px solid var(--ink); border-radius:2px; background:var(--ink); color:#e8f2ff; font-size:10.5px; box-shadow:none; }
        .rlw-pet-primary:hover { background:#0c2d3b; }
        .rlw-pet-link { height:30px; padding:0 4px; color:var(--copper-deep); font-size:10px; }
        .rlw-pet-ask-empty b { font-family:var(--serif); font-size:14px; font-weight:600; }
        .rlw-pet-ask-empty span { font-size:10px; color:var(--muted); }
        .rlw-pet-msg-name { font-family:var(--mono); font-size:9px; letter-spacing:.1em; color:var(--copper-deep); }
        .rlw-pet-msg-bubble { padding:7px 9px; border:1px solid var(--line); border-radius:2px; background:none; font-size:11px; }
        .rlw-pet-msg.is-user .rlw-pet-msg-bubble { border-color:var(--ink); border-radius:2px; background:var(--ink); color:var(--map-ink); }
        .rlw-pet-msg.is-pet .rlw-pet-msg-bubble { border-radius:2px; background:rgba(0,0,0,.03); }
        .rlw-pet-verdict p { color:var(--ink-soft); }
        .rlw-pet-problem, .rlw-pet-problem-line { color:#ff8797; }
        .rlw-pet-dots { border-color:var(--line); border-radius:2px; background:var(--surface); box-shadow:none; }
        .rlw-pet-zzz { font-family:var(--mono); color:var(--copper-deep); }
        .rlw-pet-burst i { width:6px; height:6px; }

        .rlw-pet-burst i:nth-child(1) { background:var(--copper); }
        .rlw-pet-burst i:nth-child(2) { background:var(--coral); }
        .rlw-pet-burst i:nth-child(3) { background:var(--green); }
        .rlw-pet-burst i:nth-child(4) { background:#68c8dd; }
        .rlw-pet-figure.rlw-pet-jump .rlw-pet-burst i,
        .rlw-pet-figure.rlw-pet-pop .rlw-pet-burst i { background:var(--copper); }
        .rlw-pet-figure.rlw-pet-love .rlw-pet-burst i { background:var(--coral); }
        .rlw-pet-figure.rlw-pet-spin .rlw-pet-burst i { background:var(--green); }
        .rlw-pet-figure.rlw-pet-flip .rlw-pet-burst i { background:#68c8dd; }

        /* responsive */
        .rlw-compact .rlw-map { width:min(286px, 86%); box-shadow:24px 0 60px -24px rgba(0,0,0,.55); }
        .rlw-compact .rlw-map-scrim { background:rgba(0,0,0,.42); }
        .rlw-nomargin .rlw-inline-notes { display:block; }
        .rlw-narrow .rlw-head { gap:8px; padding:0 12px; }
        .rlw-narrow .rlw-brand-text small { display:none; }
        .rlw-narrow .rlw-tabs { gap:0; }
        .rlw-narrow .rlw-tab { padding:0 8px; }
        .rlw-narrow .rlw-tab span { display:none; }
        .rlw-narrow .rlw-coin-chip span { display:none; }
        .rlw-narrow .rlw-home-inner { padding:20px 18px 90px; gap:20px; }
        .rlw-narrow .rlw-hero { grid-template-columns:1fr; gap:22px; padding:22px 0 20px; }
        .rlw-narrow .rlw-hero h1 { font-size:34px; }
        .rlw-narrow .rlw-ticket { transform:none; }
        .rlw-narrow .rlw-pouch-grid { grid-template-columns:1fr; }
        .rlw-narrow .rlw-pouch-card { border-left:0; border-top:1px solid var(--line); padding:14px 0; }
        .rlw-narrow .rlw-pouch-card:first-child { border-top:0; }
        .rlw-narrow .rlw-pouch-card:nth-child(2) { padding-right:0; }
        .rlw-narrow .rlw-level-grid, .rlw-narrow .rlw-wiki-grid { grid-template-columns:1fr; }
        .rlw-narrow .rlw-section-head { align-items:flex-start; flex-direction:column; gap:4px; }
        .rlw-narrow .rlw-section-head .rlw-link { align-self:flex-start; }
        .rlw-narrow .rlw-article { padding:26px 20px 90px; }
        .rlw-narrow .rlw-reader-wrap { padding:26px 18px 100px; }
        .rlw-narrow .rlw-doc-head h1 { font-size:28px; }
        .rlw-narrow .rlw-md { font-size:16px; }
        .rlw-narrow .rlw-page-head h1 { font-size:29px; }
        .rlw-narrow .rlw-wiki-view { flex-direction:column; }
        .rlw-narrow .rlw-list { width:100%; flex:0 0 190px; border-right:0; border-bottom:1px solid var(--line); }
        .rlw-narrow .rlw-list-scroll { display:flex; gap:6px; overflow-x:auto; overflow-y:hidden; padding:0 8px 8px; }
        .rlw-narrow .rlw-item { min-width:170px; margin-bottom:0; border:1px solid var(--line); }
        .rlw-narrow .rlw-tree-wrap { padding:26px 18px 90px; }
        .rlw-narrow .rlw-tree { padding:18px 0 0; }
        .rlw-narrow .rlw-tree-branches { margin-top:16px; padding-left:12px; }
        .rlw-narrow .rlw-tree-pages { margin-left:8px; padding-left:12px; }
        .rlw-narrow .rlw-tree-ch-meta { display:none; }
        .rlw-narrow .rlw-pet { right:10px; bottom:8px; }
        .rlw-narrow .rlw-pet-figure { width:62px; height:62px; }
        .rlw-narrow .rlw-pet-button { width:80px; height:88px; }
        .rlw-narrow .rlw-pet-bubble { width:min(336px, calc(100vw - 24px)); max-width:calc(100vw - 24px); max-height:min(460px, calc(100vh - 180px)); }
        .rlw-narrow .rlw-toasts { right:12px; }
        .rlw-narrow .rlw-due-banner { flex-wrap:wrap; }
        .rlw-narrow .rlw-due-text { flex-basis:calc(100% - 50px); }

        /* ── 深空远征舱 · 材质与特效层（覆盖墨径/手账纸面）──────────── */
        .rlw {
          --display:"Noto Sans CJK SC","Alibaba PuHuiTi 3.0","PingFang SC","Microsoft YaHei",system-ui,sans-serif;
          background-color:#040810;
          background-image:
            radial-gradient(900px 520px at 84% -10%, rgba(44,132,206,.22), transparent 62%),
            radial-gradient(700px 460px at 0% 105%, rgba(255,181,71,.07), transparent 70%),
            radial-gradient(1px 1px at 18% 26%, rgba(182,224,255,.42), transparent 100%),
            radial-gradient(1px 1px at 72% 74%, rgba(120,205,255,.30), transparent 100%),
            linear-gradient(rgba(91,231,255,.035) 1px, transparent 1px),
            linear-gradient(90deg, rgba(91,231,255,.035) 1px, transparent 1px);
          background-size:auto, auto, 260px 260px, 360px 360px, 34px 34px, 34px 34px;
          background-position:0 0, 0 0, 0 0, 120px 60px, 0 0, 0 0;
        }
        .rlw button:focus-visible, .rlw a:focus-visible, .rlw input:focus-visible, .rlw textarea:focus-visible, .rlw summary:focus-visible { outline:2px solid var(--cyan); outline-offset:2px; }
        .rlw-main { scrollbar-color:#223b55 transparent; }
        .rlw-main::-webkit-scrollbar-thumb { background:#223b55; }

        /* header / chrome */
        .rlw-head { height:56px; flex:0 0 56px; gap:18px; padding:0 20px; border-bottom:1px solid rgba(91,231,255,.18); background:linear-gradient(180deg, rgba(5,12,22,.98), rgba(4,10,19,.9)); box-shadow:0 1px 0 rgba(91,231,255,.08), 0 18px 40px -30px #000; backdrop-filter:blur(18px); }
        .rlw-logo { width:32px; height:32px; flex:0 0 32px; clip-path:polygon(18% 0,82% 0,100% 18%,100% 82%,82% 100%,18% 100%,0 82%,0 18%); background:linear-gradient(150deg,#0d2a43,#040d18); border:0; border-radius:0; box-shadow:none; color:var(--cyan); filter:drop-shadow(0 0 10px rgba(91,231,255,.35)); }
        .rlw-logo::after { right:2px; bottom:2px; width:6px; height:6px; clip-path:none; border-radius:50%; background:var(--amber); box-shadow:0 0 8px rgba(255,181,71,.8); }
        .rlw-brand-text b { font-size:13px; font-weight:700; letter-spacing:.06em; color:#eaf5ff; }
        .rlw-brand-text small { font-family:var(--mono); font-size:8.5px; letter-spacing:.16em; color:var(--cyan); opacity:.68; }
        .rlw-tabs { gap:22px; }
        .rlw-tab { color:var(--muted); font-weight:500; letter-spacing:.03em; }
        .rlw-tab:hover { color:#eaf5ff; background:none; text-shadow:0 0 12px rgba(91,231,255,.4); }
        .rlw-tab.on { color:#f3fbff; text-shadow:0 0 14px rgba(91,231,255,.45); }
        .rlw-tab.on::after { height:2px; background:linear-gradient(90deg, transparent, var(--cyan), transparent); box-shadow:0 0 12px rgba(91,231,255,.8); }
        .rlw-tab.on svg { color:var(--cyan); }
        .rlw-head-right { gap:8px; }
        .rlw-icon-btn { width:32px; height:32px; border:1px solid rgba(125,195,255,.16); border-radius:2px; background:rgba(6,15,28,.65); color:var(--ink-soft); }
        .rlw-icon-btn:hover { border-color:rgba(91,231,255,.55); background:rgba(91,231,255,.08); color:#f2fbff; box-shadow:0 0 18px -8px rgba(91,231,255,.8); }
        .rlw-coin-chip { height:30px; border:1px solid rgba(255,181,71,.35); border-radius:2px; background:linear-gradient(180deg, rgba(255,181,71,.14), rgba(255,181,71,.04)); color:#ffe6b5; box-shadow:0 0 18px -10px rgba(255,181,71,.7); }
        .rlw-coin-chip b { color:#fff4d8; }
        .rlw-coin-chip span { color:#d8b472; }
        .rlw-coin-icon.is-lit { filter:drop-shadow(0 0 5px rgba(255,181,71,.55)); }
        .rlw-btn { height:31px; padding:0 12px; border:1px solid rgba(125,195,255,.28); border-radius:2px; background:linear-gradient(180deg, rgba(17,36,60,.8), rgba(6,15,28,.9)); color:#d7e8fb; font-size:11.5px; font-weight:600; letter-spacing:.02em; box-shadow:inset 0 1px 0 rgba(255,255,255,.05); }
        .rlw-btn:hover { background:rgba(91,231,255,.1); border-color:rgba(91,231,255,.65); color:#f5fcff; box-shadow:0 0 20px -8px rgba(91,231,255,.55), inset 0 1px 0 rgba(255,255,255,.08); }
        .rlw-btn:active { transform:translateY(1px); }
        .rlw-btn:disabled { opacity:.4; cursor:default; }
        .rlw-btn.primary { background:linear-gradient(135deg,#7bf0ff,#36c8e3 55%,#1ba9c5); border-color:#b8f6ff; color:#03131d; box-shadow:0 0 24px -6px rgba(91,231,255,.65), inset 0 1px 0 rgba(255,255,255,.55); font-weight:800; }
        .rlw-btn.primary:hover { background:linear-gradient(135deg,#9af5ff,#4bd5ee 55%,#25b7d3); border-color:#e4fcff; box-shadow:0 0 30px -4px rgba(91,231,255,.8); color:#03131d; }
        .rlw-btn.review { background:linear-gradient(135deg,#ff6478,#c7344e); border-color:#ff9eab; color:#fff5f6; box-shadow:0 0 22px -8px rgba(255,84,104,.7); font-weight:800; }
        .rlw-btn.review:hover { background:linear-gradient(135deg,#ff7c8c,#d84159); border-color:#ffb8c2; color:#fff; }
        .rlw-btn.big { height:36px; padding:0 15px; border-radius:2px; font-size:12px; }
        .rlw-btn.subtle-danger { color:#ff8797; }
        .rlw-review-quiet { height:31px; border:1px solid rgba(125,195,255,.22); border-radius:2px; background:rgba(6,15,28,.5); color:var(--ink-soft); }
        .rlw-review-quiet:hover { border-color:rgba(91,231,255,.5); background:rgba(91,231,255,.07); color:#f2fbff; }
        .rlw-due-badge { min-width:17px; height:17px; border:1px solid rgba(255,84,104,.45); background:#2a0d13; color:#ff9ca7; font-size:9px; }
        .rlw-link { color:var(--cyan); font-size:11px; font-weight:600; letter-spacing:.03em; }
        .rlw-link:hover { color:#c9f8ff; text-decoration:underline; text-decoration-color:rgba(91,231,255,.5); text-underline-offset:3px; }
        .rlw-toasts { top:66px; right:18px; gap:6px; }
        .rlw-toast { border:1px solid rgba(91,231,255,.45); border-radius:2px; background:linear-gradient(180deg,#081a2c,#050d18); color:#e8f4ff; box-shadow:0 30px 60px -25px rgba(0,0,0,.85), 0 0 28px -14px rgba(91,231,255,.5); }
        .rlw-toast.is-error { border-color:rgba(255,84,104,.6); background:linear-gradient(180deg,#2a0c13,#15060a); color:#ffd9de; }
        .rlw-toast-close { width:20px; height:20px; border-radius:2px; }

        /* 左侧迷宫：全息星图 */
        .rlw-map { width:264px; flex:0 0 264px; position:relative; overflow:hidden; border-right:1px solid rgba(91,231,255,.2); background-color:#030810; background-image:radial-gradient(120% 55% at 50% 0, rgba(30,110,160,.22), transparent 60%), radial-gradient(1px 1px at 25% 20%, rgba(140,220,255,.45), transparent 100%), linear-gradient(rgba(91,231,255,.06) 1px, transparent 1px), linear-gradient(90deg, rgba(91,231,255,.06) 1px, transparent 1px); background-size:auto, 180px 180px, 22px 22px, 22px 22px; color:var(--map-ink); box-shadow:12px 0 40px -30px rgba(0,0,0,.9), inset -1px 0 0 rgba(91,231,255,.12); }
        .rlw-map::after { content:""; position:absolute; left:0; right:0; top:-30%; height:30%; z-index:0; pointer-events:none; background:linear-gradient(180deg, transparent, rgba(91,231,255,.07), transparent); animation:rlw-map-scan 8s linear infinite; }
        .rlw-map > * { position:relative; z-index:1; }
        .rlw-map-head { padding:18px 16px 12px; gap:8px; }
        .rlw-map-kicker { font-family:var(--mono); font-size:8.5px; font-weight:500; letter-spacing:.16em; color:var(--cyan); opacity:.78; }
        .rlw-map-head h2 { margin:5px 0 0; font-family:var(--display); font-size:22px; font-weight:700; letter-spacing:.01em; color:#eff9ff; text-shadow:0 0 22px rgba(91,231,255,.28); }
        .rlw-map-count { margin-top:2px; padding:3px 8px; border:1px solid rgba(91,231,255,.32); border-radius:2px; background:rgba(91,231,255,.06); color:#a9e7f5; font-family:var(--mono); font-size:9.5px; letter-spacing:.06em; }
        .rlw-map-summary { margin:0 14px 10px; padding:11px 12px; border:1px solid rgba(255,181,71,.28); border-radius:2px; background:linear-gradient(135deg, rgba(255,181,71,.12), rgba(6,16,29,.88) 54%); color:var(--map-ink); box-shadow:inset 0 1px 0 rgba(255,255,255,.06), 0 0 24px -16px rgba(255,181,71,.7); }
        .rlw-map-summary-main { gap:5px; }
        .rlw-map-summary-main .rlw-coin-icon { margin-right:2px; }
        .rlw-map-summary-main b { font-family:var(--display); font-size:24px; font-weight:700; line-height:1; color:#ffe2a8; text-shadow:0 0 14px rgba(255,181,71,.35); }
        .rlw-map-summary-main span { font-family:var(--mono); font-size:9px; letter-spacing:.02em; color:#c7a56a; }
        .rlw-map-summary-side { font-family:var(--mono); font-size:9px; line-height:1.5; letter-spacing:.01em; color:var(--map-muted); }
        .rlw-map-scroll { padding-bottom:14px; scrollbar-color:#1c334a transparent; }
        .rlw-map-scroll::-webkit-scrollbar { width:8px; }
        .rlw-map-scroll::-webkit-scrollbar-thumb { border:2px solid transparent; border-radius:99px; background:#1c334a; background-clip:content-box; }
        .rlw-map-canvas { pointer-events:none; }
        .rlw-maze-field { fill:none; stroke:rgba(91,231,255,.22); stroke-width:1; stroke-linecap:square; }
        .rlw-route-edge { fill:none; stroke:rgba(255,181,71,.34); stroke-width:52; stroke-linecap:round; stroke-linejoin:round; }
        .rlw-route-cut { fill:none; stroke:#04101c; stroke-width:49; stroke-linecap:round; stroke-linejoin:round; }
        .rlw-route-dots { fill:none; stroke:rgba(255,181,71,.42); stroke-width:1.8; stroke-linecap:round; stroke-dasharray:.4 4.2; }
        .rlw-route-lit { fill:none; stroke:#ffb547; stroke-width:2; stroke-linecap:round; stroke-linejoin:round; filter:drop-shadow(0 0 7px rgba(255,181,71,.75)); }
        .rlw-maze-lamp { position:absolute; z-index:1; width:230px; height:230px; margin:-115px 0 0 -115px; border-radius:50%; background:radial-gradient(circle, rgba(91,231,255,.2), rgba(91,231,255,.06) 40%, transparent 70%); pointer-events:none; transition:left .6s cubic-bezier(.2,.8,.2,1), top .6s cubic-bezier(.2,.8,.2,1); animation:rlw-lamp-breathe 4.2s ease-in-out infinite; }
        .rlw-hop { z-index:4; filter:drop-shadow(0 0 11px rgba(255,181,71,.35)) drop-shadow(0 6px 12px rgba(0,0,0,.55)); }
        .rlw-hop-inner { animation:rlw-hop .62s .06s cubic-bezier(.34,1.56,.64,1) both; }
        .rlw-stop { width:144px; gap:5px; transform:translate(-50%, -19px); color:var(--map-ink); }
        .rlw-stop-node { position:relative; width:38px; height:38px; flex:0 0 38px; display:grid; place-items:center; background:none !important; border:0 !important; border-radius:0 !important; box-shadow:none !important; color:#e6f8ff; transition:transform .18s ease, filter .18s ease; }
        .rlw-stop-node::before { content:""; position:absolute; inset:0; z-index:0; clip-path:polygon(50% 0,93% 25%,93% 75%,50% 100%,7% 75%,7% 25%); background:linear-gradient(145deg, rgba(91,231,255,.95), rgba(26,108,137,.9)); }
        .rlw-stop-node::after { content:""; position:absolute; inset:2px; z-index:0; clip-path:polygon(50% 0,93% 25%,93% 75%,50% 100%,7% 75%,7% 25%); background:#06111f; }
        .rlw-stop-node > * { position:relative; z-index:1; }
        .rlw-stop:hover .rlw-stop-node { transform:translateY(-1px); filter:drop-shadow(0 0 9px rgba(91,231,255,.55)); }
        .rlw-stop:active .rlw-stop-node { transform:translateY(1px); filter:none; }
        .rlw-stop-number { font-family:var(--mono); font-size:11px; font-weight:700; letter-spacing:.04em; }
        .rlw-stop.is-done .rlw-stop-node::before, .rlw-stop.is-start.is-done .rlw-stop-node::before, .rlw-stop.is-treasure.is-done .rlw-stop-node::before { background:linear-gradient(145deg,#ffd786,#ffb13e); }
        .rlw-stop.is-done .rlw-stop-node::after, .rlw-stop.is-start.is-done .rlw-stop-node::after, .rlw-stop.is-treasure.is-done .rlw-stop-node::after { background:transparent; }
        .rlw-stop.is-done .rlw-stop-node, .rlw-stop.is-start.is-done .rlw-stop-node, .rlw-stop.is-treasure.is-done .rlw-stop-node { color:#190f04; filter:drop-shadow(0 0 9px rgba(255,181,71,.45)); }
        .rlw-stop.is-current:not(.is-done) .rlw-stop-node { color:#e6fdff; filter:drop-shadow(0 0 10px rgba(91,231,255,.85)); }
        .rlw-stop.is-current .rlw-stop-node { box-shadow:none !important; border-color:transparent !important; }
        .rlw-stop.is-current.is-done .rlw-stop-node { color:#190f04; filter:drop-shadow(0 0 10px rgba(255,181,71,.8)); }
        .rlw-stop-check { top:-5px; right:-5px; width:16px; height:16px; border:0; background:#041018; color:var(--amber); box-shadow:0 0 10px rgba(255,181,71,.55); }
        .rlw-stop-label { position:relative; width:100%; gap:2px; padding:7px 8px 8px; border:1px solid rgba(91,231,255,.22); border-radius:2px; background:linear-gradient(180deg, rgba(8,18,33,.94), rgba(4,10,19,.92)); box-shadow:0 10px 26px -12px rgba(0,0,0,.8); backdrop-filter:blur(8px); transition:border-color .18s, background .18s, box-shadow .18s; }
        .rlw-stop-label::before, .rlw-stop-label::after { content:""; position:absolute; width:8px; height:8px; pointer-events:none; opacity:.75; }
        .rlw-stop-label::before { left:-1px; top:-1px; border-left:1px solid var(--cyan); border-top:1px solid var(--cyan); }
        .rlw-stop-label::after { right:-1px; bottom:-1px; border-right:1px solid var(--amber); border-bottom:1px solid var(--amber); }
        .rlw-stop:hover .rlw-stop-label { border-color:rgba(91,231,255,.5); background:linear-gradient(180deg, rgba(10,24,42,.96), rgba(5,12,23,.94)); }
        .rlw-stop.is-current .rlw-stop-label { border-color:rgba(255,181,71,.5); background:linear-gradient(180deg, rgba(14,29,45,.96), rgba(5,13,24,.94)); box-shadow:0 0 24px -12px rgba(255,181,71,.55), 0 14px 30px -20px rgba(0,0,0,.85); }
        .rlw-stop-kicker { font-family:var(--mono); font-size:9px; font-weight:500; letter-spacing:.08em; color:var(--cyan); }
        .rlw-stop-label b { font-size:11.5px; font-weight:600; line-height:1.42; color:#eaf5ff; }
        .rlw-stop-coins { gap:2px; margin-top:3px; }
        .rlw-stop .rlw-coin-icon.is-off { opacity:.28; }
        .rlw-stop-hint { margin-top:2px; font-size:9.5px; line-height:1.4; color:var(--map-muted); }
        .rlw-map-guide { margin:6px 16px 12px; padding:12px 0 0; gap:4px; border:0; border-top:1px dashed rgba(91,231,255,.2); border-radius:0; background:none; }
        .rlw-map-guide b { font-size:10px; font-weight:600; letter-spacing:.04em; color:var(--amber); }
        .rlw-map-guide span { font-size:9.5px; line-height:1.7; color:var(--map-muted); }

        /* 标题、按钮以外的基础层级 */
        .rlw-eyebrow { display:inline-flex; align-items:center; gap:9px; font-family:var(--mono); font-size:9.5px; font-weight:600; letter-spacing:.15em; color:var(--cyan); text-shadow:0 0 14px rgba(91,231,255,.25); }
        .rlw-eyebrow::before { content:""; width:22px; height:1px; background:var(--cyan); box-shadow:0 0 8px rgba(91,231,255,.7); }
        .rlw-kicker { margin-bottom:4px; font-family:var(--mono); font-size:9px; font-weight:600; letter-spacing:.12em; color:var(--cyan); }
        .rlw-meta { font-size:11.5px; line-height:1.7; color:var(--muted); }
        .rlw-page-head { margin-bottom:24px; }
        .rlw-page-head h1 { margin:10px 0 8px; font-family:var(--display); font-size:36px; font-weight:700; line-height:1.2; letter-spacing:-.02em; color:#f2f9ff; text-shadow:0 0 28px rgba(91,231,255,.18); }
        .rlw-page-head p { max-width:620px; margin:0; font-size:12px; line-height:1.75; color:var(--muted); }
        .rlw-section-head h2 { position:relative; padding-left:13px; font-family:var(--display); font-size:23px; font-weight:700; line-height:1.35; letter-spacing:.01em; color:#eef7ff; }
        .rlw-section-head h2::before { content:""; position:absolute; left:0; top:5px; bottom:5px; width:3px; background:var(--cyan); box-shadow:0 0 14px rgba(91,231,255,.8); }
        .rlw-section-head p { margin-top:4px; font-size:11px; line-height:1.65; color:var(--muted); }

        /* 总览：任务控制台 */
        .rlw-home { background:transparent; }
        .rlw-home-inner { max-width:960px; padding:30px 34px 104px; gap:26px; }
        .rlw-due-banner { gap:12px; padding:11px 14px; border:1px solid rgba(255,84,104,.3); border-left:2px solid var(--coral); border-radius:2px; background:linear-gradient(90deg, rgba(255,84,104,.12), rgba(5,12,23,.4)); box-shadow:0 0 26px -18px rgba(255,84,104,.6); }
        .rlw-due-icon { width:30px; height:30px; flex:0 0 30px; border:1px solid rgba(255,84,104,.35); border-radius:2px; background:rgba(255,84,104,.08); color:#ff8b9a; }
        .rlw-due-text b { font-size:12px; color:#ffe9ec; }
        .rlw-due-text span { font-size:10.5px; color:#c6a6ac; }
        .rlw-due-banner .rlw-btn.primary { background:linear-gradient(135deg,#ff7184,#c7344e); border-color:#ff9eab; color:#fff; box-shadow:0 0 22px -8px rgba(255,84,104,.6); }
        .rlw-hero { position:relative; grid-template-columns:minmax(0,1.15fr) 244px; gap:28px; align-items:stretch; padding:30px 28px 26px; overflow:hidden; border:1px solid rgba(91,231,255,.2); border-radius:0; background:linear-gradient(135deg, rgba(10,24,42,.94), rgba(5,12,23,.96)); box-shadow:none; clip-path:polygon(18px 0, 100% 0, 100% calc(100% - 18px), calc(100% - 18px) 100%, 0 100%, 0 18px); filter:drop-shadow(0 30px 48px rgba(0,0,0,.55)); }
        .rlw-hero::before { display:block; content:""; position:absolute; inset:0; z-index:0; pointer-events:none; background:radial-gradient(600px 300px at 80% 0, rgba(91,231,255,.18), transparent 65%); }
        .rlw-hero::after { display:block; content:""; position:absolute; inset:0; z-index:0; pointer-events:none; opacity:.35; background-image:linear-gradient(rgba(91,231,255,.08) 1px, transparent 1px), linear-gradient(90deg, rgba(91,231,255,.08) 1px, transparent 1px); background-size:30px 30px; mask-image:linear-gradient(100deg, transparent 35%, #000 100%); -webkit-mask-image:linear-gradient(100deg, transparent 35%, #000 100%); }
        .rlw-hero-copy, .rlw-ticket { position:relative; z-index:1; }
        .rlw-hero h1 { margin:12px 0 13px; font-family:var(--display); font-size:42px; font-weight:700; line-height:1.18; letter-spacing:-.03em; color:#f4faff; text-shadow:0 0 30px rgba(91,231,255,.2); }
        .rlw-hero-em { display:inline; color:#8fefff; text-shadow:0 0 28px rgba(91,231,255,.4); }
        .rlw-hero-lede { max-width:430px; font-size:13.5px; line-height:1.85; color:#b9cbe2; }
        .rlw-hero-actions { margin-top:16px; gap:10px; }
        .rlw-hero-actions .rlw-btn { height:30px; padding:0 12px; border:1px solid rgba(91,231,255,.3); border-radius:2px; background:rgba(91,231,255,.05); color:#c9f7ff; box-shadow:none; }
        .rlw-hero-actions .rlw-btn:hover { border-color:rgba(91,231,255,.7); background:rgba(91,231,255,.12); color:#f4fdff; box-shadow:0 0 18px -8px rgba(91,231,255,.7); }
        .rlw-hero-progress { margin-top:24px; max-width:420px; gap:8px; }
        .rlw-hero-progress-head { font-family:var(--mono); font-size:9.5px; letter-spacing:.08em; color:var(--muted); }
        .rlw-hero-progress-head b, .rlw-hero-progress-head > span:last-child { font-family:var(--mono); font-size:11px; font-weight:700; letter-spacing:0; color:#c9f7ff; text-shadow:0 0 10px rgba(91,231,255,.35); }
        .rlw-progress-line { position:relative; height:12px; overflow:hidden; border:1px solid rgba(91,231,255,.2); border-radius:1px; background:repeating-linear-gradient(90deg, rgba(91,231,255,.13) 0 calc(12.5% - 3px), transparent calc(12.5% - 3px) 12.5%); }
        .rlw-progress-line span { position:absolute; inset:0 auto 0 0; height:100%; border-radius:0; background:repeating-linear-gradient(90deg, #5be7ff 0 calc(12.5% - 3px), transparent calc(12.5% - 3px) 12.5%); box-shadow:0 0 16px rgba(91,231,255,.55); }
        .rlw-hero-whisper { font-size:10.5px; letter-spacing:.01em; color:var(--muted); }
        .rlw-ticket { position:relative; overflow:hidden; gap:6px; width:100%; padding:18px 18px 16px; border:1px solid rgba(91,231,255,.32); border-radius:0; background:linear-gradient(155deg, #0d2238 0%, #07131f 55%, #050d18 100%); color:var(--map-ink); clip-path:polygon(14px 0, 100% 0, 100% calc(100% - 14px), calc(100% - 14px) 100%, 0 100%, 0 14px); box-shadow:none; filter:drop-shadow(0 24px 32px rgba(0,0,0,.55)) drop-shadow(0 0 18px rgba(91,231,255,.1)); transition:transform .2s ease, filter .2s ease; }
        .rlw-ticket::before { content:""; position:absolute; left:0; right:0; top:0; height:2px; background:linear-gradient(90deg, transparent, var(--cyan), transparent); box-shadow:0 0 14px rgba(91,231,255,.7); }
        .rlw-ticket::after { content:""; position:absolute; right:-34px; top:-34px; width:120px; height:120px; border:1px solid rgba(91,231,255,.2); border-radius:50%; pointer-events:none; }
        .rlw-ticket > * { position:relative; z-index:1; }
        .rlw-ticket:hover { transform:translateY(-2px); filter:drop-shadow(0 28px 36px rgba(0,0,0,.6)) drop-shadow(0 0 22px rgba(91,231,255,.22)); }
        .rlw-ticket:active { transform:translateY(0); }
        .rlw-ticket:focus-visible { outline:2px solid var(--cyan); outline-offset:-2px; }
        .rlw-ticket-top { font-family:var(--mono); font-size:9px; font-weight:500; letter-spacing:.16em; color:var(--cyan); }
        .rlw-ticket-stamp { width:26px; height:26px; border:1px solid rgba(255,181,71,.45); border-radius:2px; background:rgba(255,181,71,.08); clip-path:polygon(50% 0,100% 25%,100% 75%,50% 100%,0 75%,0 25%); }
        .rlw-ticket-no { margin-top:8px; font-family:var(--mono); font-size:10.5px; font-weight:600; letter-spacing:.2em; color:#ffce85; }
        .rlw-ticket-title { font-family:var(--display); font-size:20px; font-weight:700; line-height:1.38; letter-spacing:-.01em; color:#f3faff; }
        .rlw-ticket-meta { font-family:var(--mono); font-size:9.5px; line-height:1.6; letter-spacing:.02em; color:var(--map-muted); }
        .rlw-ticket-perf { margin:12px -18px 10px; border-top:1px dashed rgba(91,231,255,.2); }
        .rlw-ticket-cta { margin-top:2px; padding:9px 10px; border-radius:2px; background:linear-gradient(90deg, #6cecff, #29bfdc); color:#02131d; font-size:11px; font-weight:800; letter-spacing:.03em; box-shadow:0 0 22px -8px rgba(91,231,255,.8), inset 0 1px 0 rgba(255,255,255,.45); }
        .rlw-pouch { gap:16px; padding:18px 20px 20px; border:1px solid var(--line); border-radius:2px; background:linear-gradient(150deg, rgba(10,22,39,.9), rgba(6,14,26,.92)); box-shadow:inset 0 1px 0 rgba(91,231,255,.07), 0 26px 60px -42px #000; }
        .rlw-pouch-heading { gap:2px; }
        .rlw-pouch-title { font-family:var(--display); font-size:19px; font-weight:700; color:#eff8ff; }
        .rlw-pouch-hint { font-size:10px; letter-spacing:.02em; color:var(--muted); }
        .rlw-pouch-summary { font-family:var(--mono); font-size:8.5px; letter-spacing:.04em; color:var(--amber); }
        .rlw-pouch-grid { grid-template-columns:repeat(2, minmax(0,1fr)); gap:12px; }
        .rlw-pouch-card { position:relative; min-height:104px; gap:6px; padding:14px; border:1px solid rgba(91,231,255,.16); border-radius:2px; background:linear-gradient(160deg, rgba(9,22,38,.75), rgba(5,12,22,.85)); box-shadow:inset 0 1px 0 rgba(91,231,255,.07), 0 16px 30px -26px #000; transition:border-color .16s ease, background .16s ease, box-shadow .16s ease, transform .16s ease; }
        .rlw-pouch-card:first-child { border-left:1px solid rgba(91,231,255,.16); padding-left:14px; }
        .rlw-pouch-card:nth-child(2) { padding-right:14px; }
        .rlw-pouch-card::after { content:""; position:absolute; top:10px; right:10px; width:5px; height:5px; border-radius:50%; background:var(--cyan); box-shadow:0 0 8px rgba(91,231,255,.9); opacity:.65; }
        .rlw-pouch-card:hover { transform:translateY(-1px); border-color:rgba(91,231,255,.5); background:linear-gradient(160deg, rgba(12,30,50,.85), rgba(6,15,28,.9)); box-shadow:0 0 24px -14px rgba(91,231,255,.6), inset 0 1px 0 rgba(91,231,255,.12); }
        .rlw-pouch-card:active { transform:none; }
        .rlw-pouch-card.is-empty { border-style:dashed; background:none; }
        .rlw-pouch-card.is-empty::after { background:var(--amber); box-shadow:0 0 8px rgba(255,181,71,.7); opacity:.45; }
        .rlw-pouch-card-kicker { gap:5px; font-family:var(--mono); font-size:9px; font-weight:600; letter-spacing:.1em; color:var(--cyan); }
        .rlw-pouch-card-body { font-family:var(--sans); font-size:14.5px; font-weight:500; line-height:1.6; color:#e9f4ff; }
        .rlw-pouch-card.is-empty .rlw-pouch-card-body { font-weight:400; color:#94a9c3; }
        .rlw-pouch-card-meta { margin-top:6px; font-family:var(--mono); font-size:9px; color:var(--muted); }
        .rlw-level-grid { grid-template-columns:1fr; gap:8px; border-top:0; }
        .rlw-level { position:relative; gap:14px; padding:14px 16px; border:1px solid var(--line); border-radius:2px; background:linear-gradient(120deg, rgba(10,24,42,.65), rgba(5,12,22,.7)); box-shadow:inset 0 1px 0 rgba(91,231,255,.06); transition:border-color .18s ease, background .18s ease, box-shadow .18s ease, transform .18s ease; }
        .rlw-level::after { content:""; position:absolute; top:10px; right:10px; width:5px; height:5px; border-radius:50%; background:var(--cyan); box-shadow:0 0 8px rgba(91,231,255,.8); opacity:.45; }
        .rlw-level:hover { transform:translateX(2px); border-color:rgba(91,231,255,.5); background:linear-gradient(120deg, rgba(12,30,50,.8), rgba(6,15,28,.85)); box-shadow:0 0 26px -14px rgba(91,231,255,.55), inset 0 1px 0 rgba(91,231,255,.12); padding-left:16px; padding-right:16px; }
        .rlw-level:active { transform:translateX(2px); box-shadow:none; }
        .rlw-level-num { width:44px; height:44px; flex:0 0 44px; display:grid; place-items:center; border:1px solid rgba(255,181,71,.35); border-radius:0; background:rgba(255,181,71,.07); color:#ffd27d; font-family:var(--mono); font-size:14px; font-weight:700; clip-path:polygon(8px 0,100% 0,100% calc(100% - 8px),calc(100% - 8px) 100%,0 100%,0 8px); }
        .rlw-level-body { gap:2px; }
        .rlw-level-kicker { font-family:var(--mono); font-size:9.5px; letter-spacing:.06em; color:var(--muted); }
        .rlw-level-body strong { font-family:var(--display); font-size:16px; font-weight:700; line-height:1.45; color:#eef8ff; }
        .rlw-level-meta { font-size:10.5px; color:var(--muted); }
        .rlw-level-coins { gap:3px; margin-top:4px; }
        .rlw-level-arrow { color:var(--cyan); opacity:.65; transition:transform .18s ease, opacity .18s ease; }
        .rlw-level:hover .rlw-level-arrow { color:#e6fcff; opacity:1; transform:translateX(3px); }
        .rlw-wiki-grid { grid-template-columns:repeat(2, minmax(0,1fr)); gap:10px; border-top:0; }
        .rlw-wiki-card { gap:4px; padding:14px; border:1px solid var(--line); border-radius:2px; background:linear-gradient(160deg, rgba(10,22,39,.7), rgba(5,12,22,.78)); box-shadow:inset 0 1px 0 rgba(91,231,255,.06); }
        .rlw-wiki-card:hover { transform:translateY(-1px); border-color:rgba(91,231,255,.5); background:rgba(91,231,255,.06); box-shadow:0 0 24px -14px rgba(91,231,255,.5); }
        .rlw-wiki-card-type { font-family:var(--mono); font-size:9px; letter-spacing:.1em; color:var(--cyan); }
        .rlw-wiki-card strong { font-family:var(--display); font-size:15px; font-weight:700; color:#eef8ff; }
        .rlw-wiki-card-sum { font-size:11px; color:var(--muted); }
        .rlw-wiki-card small { font-family:var(--mono); font-size:8.5px; color:var(--muted); }
        .rlw-empty-paper { padding:16px; border:1px dashed rgba(91,231,255,.3); border-left:2px solid var(--cyan); border-radius:2px; background:rgba(6,16,29,.6); }
        .rlw-empty-icon { width:42px; height:42px; flex:0 0 42px; border:1px solid rgba(91,231,255,.28); border-radius:2px; background:rgba(91,231,255,.06); color:var(--cyan); }

        /* 知识树 / Wiki：同一套暗色仪表层 */
        .rlw-tree-wrap { max-width:980px; padding:34px 34px 90px; }
        .rlw-tree { padding:22px; border:1px solid var(--line); border-radius:2px; background:linear-gradient(160deg, rgba(8,20,36,.72), rgba(5,11,20,.8)); box-shadow:inset 0 1px 0 rgba(91,231,255,.06), 0 26px 60px -42px #000; }
        .rlw-tree-root { gap:12px; padding:12px 15px; border:1px solid rgba(91,231,255,.32); border-radius:2px; background:linear-gradient(135deg, rgba(91,231,255,.16), rgba(5,13,24,.92)); color:var(--cyan); box-shadow:0 0 26px -16px rgba(91,231,255,.5); }
        .rlw-tree-root-icon { width:28px; height:28px; border-radius:2px; background:none; color:var(--amber); }
        .rlw-tree-root b { font-family:var(--display); font-size:15px; font-weight:700; color:#effbff; }
        .rlw-tree-root span { font-family:var(--mono); font-size:8px; color:var(--muted); }
        .rlw-tree-branches { gap:16px; margin-top:22px; padding-left:22px; border-left:1px dashed rgba(91,231,255,.22); }
        .rlw-tree-branch { gap:10px; }
        .rlw-tree-chapter { gap:12px; padding:12px 14px; border:1px solid var(--line); border-radius:2px; background:rgba(7,17,30,.7); transition:border-color .16s ease, background .16s ease, box-shadow .16s ease; }
        .rlw-tree-chapter:hover { border-color:rgba(91,231,255,.45); background:rgba(91,231,255,.05); box-shadow:0 0 22px -14px rgba(91,231,255,.5); }
        .rlw-tree-ch-num { font-family:var(--mono); font-size:9px; letter-spacing:.08em; color:var(--amber); }
        .rlw-tree-ch-title { font-family:var(--display); font-size:15px; font-weight:700; line-height:1.45; color:#e8f4ff; }
        .rlw-tree-ch-meta { font-family:var(--mono); font-size:9px; color:var(--muted); }
        .rlw-tree-chapter > svg { color:var(--cyan); opacity:.65; }
        .rlw-tree-pages { gap:10px; margin-left:18px; padding-left:20px; border-left:1px dashed rgba(255,181,71,.25); }
        .rlw-tree-page { gap:3px; padding:11px 12px; border:1px solid var(--line); border-radius:2px; background:rgba(6,16,29,.6); transition:border-color .16s ease, background .16s ease; }
        .rlw-tree-page:hover { border-color:rgba(255,181,71,.4); background:rgba(255,181,71,.05); }
        .rlw-tree-page b { font-family:var(--display); font-size:14px; font-weight:700; color:#e8f4ff; }
        .rlw-tree-page span { font-size:10.5px; color:var(--muted); }
        .rlw-tree-page em { font-family:var(--mono); font-size:9px; color:var(--amber); }
        .rlw-tree-empty, .rlw-tree-unassigned { font-family:var(--mono); font-size:8.5px; letter-spacing:.02em; color:var(--muted); }
        .rlw-list { width:248px; flex:0 0 248px; border-right:1px solid var(--line); background:rgba(5,13,24,.82); }
        .rlw-list-head { padding:18px 16px 10px; }
        .rlw-list-kicker { font-family:var(--mono); font-size:8.5px; letter-spacing:.16em; color:var(--cyan); }
        .rlw-list-head strong { font-family:var(--display); font-size:19px; font-weight:700; color:#eef8ff; }
        .rlw-search { height:32px; margin:0 14px 10px; padding:0 9px; border:1px solid var(--line); border-radius:2px; background:rgba(4,11,21,.7); color:#e8f4ff; font-size:12px; }
        .rlw-search:focus { border-color:rgba(91,231,255,.55); outline:none; box-shadow:0 0 16px -8px rgba(91,231,255,.6); }
        .rlw-search::placeholder { color:#6f89a6; }
        .rlw-create input { height:32px; padding:0 9px; border:1px solid var(--line); border-radius:2px; background:rgba(4,11,21,.7); color:#e8f4ff; font-size:11.5px; outline:none; }
        .rlw-create input:focus { border-color:rgba(91,231,255,.55); }
        .rlw-item { gap:3px; margin-bottom:4px; padding:12px 14px; border:1px solid transparent; border-radius:2px; background:none; box-shadow:none; }
        .rlw-item:hover { border-color:var(--line); background:rgba(91,231,255,.05); }
        .rlw-item.on { border-color:rgba(91,231,255,.28); background:rgba(91,231,255,.09); box-shadow:inset 2px 0 0 var(--cyan); }
        .rlw-item-title { font-family:var(--display); font-size:14px; font-weight:700; color:#e9f4ff; }
        .rlw-item.on .rlw-item-title { color:#f2fbff; text-shadow:0 0 12px rgba(91,231,255,.35); }
        .rlw-item-sum { font-size:10px; color:var(--muted); }
        .rlw-item-meta { font-family:var(--mono); font-size:9px; letter-spacing:.02em; color:var(--muted); }
        .rlw-list-foot { padding:10px 14px 12px; border-top:1px solid var(--line); }
        .rlw-empty-mini { font-size:11px; color:var(--muted); }
        .rlw-empty { max-width:460px; margin:130px auto 0; }
        .rlw-empty h2 { font-family:var(--display); font-size:24px; font-weight:700; color:#eef8ff; }
        .rlw-empty p { font-size:12px; color:var(--muted); }
        .rlw-lint { margin:20px 26px 0; padding:12px 14px; border:1px solid var(--line); border-left:2px solid var(--cyan); border-radius:2px; background:rgba(6,16,29,.65); font-size:11.5px; }

        /* 阅读：数据屏 */
        .rlw-article { max-width:880px; padding:34px 36px 84px; border:1px solid var(--line); border-radius:2px; background:linear-gradient(160deg, rgba(8,20,36,.92), rgba(5,11,20,.95)); box-shadow:inset 0 1px 0 rgba(91,231,255,.08), 0 30px 70px -45px #000; }
        .rlw-doc-head { margin-bottom:26px; padding-bottom:22px; border-bottom:1px solid rgba(91,231,255,.16); }
        .rlw-doc-topline { gap:10px; }
        .rlw-doc-pill { padding:3px 8px; border:1px solid rgba(91,231,255,.2); border-radius:2px; background:rgba(91,231,255,.05); color:var(--cyan); font-family:var(--mono); font-size:9px; letter-spacing:.04em; }
        .rlw-doc-head h1 { margin:14px 0 12px; font-family:var(--display); font-size:34px; font-weight:700; line-height:1.28; letter-spacing:-.02em; color:#f3faff; text-shadow:0 0 26px rgba(91,231,255,.15); }
        .rlw-doc-meta { gap:6px; font-family:var(--mono); font-size:10px; letter-spacing:.02em; color:var(--muted); }
        .rlw-actions { gap:8px; margin-top:18px; }
        .rlw-editor { min-height:480px; padding:16px; border:1px solid var(--line); border-radius:2px; background:#06111f; color:#dbe9fa; font-size:12px; }
        .rlw-reader-banner, .rlw-edit-banner { margin-bottom:18px; padding:10px 13px; border:0; border-left:2px solid var(--amber); border-radius:0; background:rgba(255,181,71,.08); color:#ffdfae; font-size:11px; }
        .rlw-reader-banner { border-left-color:var(--green); background:rgba(108,242,176,.08); color:#baf8dc; }
        .rlw-read-progress { gap:12px; margin:0 0 24px; padding:10px 12px; border:1px solid var(--line); border-radius:2px; background:rgba(5,12,23,.6); font-family:var(--mono); font-size:9.5px; letter-spacing:.04em; color:var(--muted); }
        .rlw-read-progress-label { color:var(--cyan); text-shadow:0 0 10px rgba(91,231,255,.3); }
        .rlw-read-progress-track { height:8px; border:1px solid rgba(91,231,255,.18); border-radius:1px; background:repeating-linear-gradient(90deg, rgba(91,231,255,.1) 0 calc(10% - 2px), transparent calc(10% - 2px) 10%); overflow:hidden; }
        .rlw-read-progress-track i { height:100%; border-radius:0; background:repeating-linear-gradient(90deg, var(--cyan) 0 calc(10% - 2px), transparent calc(10% - 2px) 10%); box-shadow:0 0 14px rgba(91,231,255,.55); }
        .rlw-read-progress-hint { color:var(--muted); }
        .rlw-reader-wrap { max-width:1040px; padding:30px 28px 110px; grid-template-columns:minmax(0,1fr) 206px; gap:28px; }
        .rlw-reading .rlw-doc-head { margin-bottom:26px; }
        .rlw-md { font-family:var(--sans); font-size:16px; line-height:1.92; color:#d7e6f8; }
        .rlw-md h1, .rlw-md h2, .rlw-md h3, .rlw-md h4 { font-family:var(--display); color:#f0f8ff; font-weight:700; }
        .rlw-md h2 { margin:1.9em 0 .55em; font-size:24px; letter-spacing:-.01em; }
        .rlw-md h3 { margin:1.55em 0 .45em; font-size:19px; }
        .rlw-md h4 { margin:1.35em 0 .4em; font-size:16.5px; }
        .rlw-md a { color:var(--cyan); text-decoration-color:rgba(91,231,255,.45); }
        .rlw-md a:hover { color:#defbff; }
        .rlw-md blockquote { margin:1.4em 0; padding:10px 16px; border-left:2px solid var(--cyan); border-radius:0; background:rgba(91,231,255,.05); color:#bcd2ea; font-family:var(--sans); font-size:13px; line-height:1.85; }
        .rlw-md code { background:rgba(91,231,255,.08); border-radius:2px; color:#d8f4ff; }
        .rlw-md code.math { background:rgba(255,181,71,.1); color:#ffdfae; }
        .rlw-md pre { border:1px solid var(--line); border-radius:2px; background:#030a14; color:#d4e8fb; }
        .rlw-md img { border-radius:2px; }
        .rlw-md ::selection, .rlw-md::selection { background:rgba(91,231,255,.3); color:#fff; }
        .rlw-html th { background:rgba(91,231,255,.08); }
        .rlw-html th, .rlw-html td { border-color:var(--line); }
        .rlw-html details { border-radius:2px; background:rgba(6,16,29,.55); }
        .rlw-html details[open] { border-color:rgba(91,231,255,.35); }
        .rlw-html summary { color:var(--cyan); }
        .rlw-html math[display="block"] { border-radius:2px; background:rgba(91,231,255,.04); }
        .rlw-figure figcaption { font-size:10.5px; color:var(--muted); }
        .rlw-material { padding:0 3px; border:0; border-bottom:1px solid rgba(91,231,255,.5); border-radius:0; background:none; color:var(--cyan) !important; font-size:.78em; }
        .rlw-material:hover { background:rgba(91,231,255,.1); }
        .rlw-recommended { margin:36px 0 0; padding:20px 18px 16px; border:1px solid var(--line); border-left:2px solid var(--cyan); border-radius:2px; background:rgba(6,16,29,.6); box-shadow:inset 0 1px 0 rgba(91,231,255,.06); }
        .rlw-recommended-head { margin-bottom:10px; }
        .rlw-recommended-title { font-family:var(--display); font-size:19px; font-weight:700; color:#eff8ff; }
        .rlw-recommended-icon { width:26px; height:26px; border:1px solid rgba(91,231,255,.25); border-radius:2px; background:rgba(91,231,255,.06); color:var(--cyan); }
        .rlw-recommended-sub { font-family:var(--mono); font-size:9px; color:var(--muted); }
        .rlw-recommended-list { gap:6px; }
        .rlw-recommended-item { padding:10px 12px; border:1px solid var(--line); border-radius:2px; background:rgba(6,16,29,.55); }
        .rlw-recommended-item:hover { transform:none; border-color:rgba(91,231,255,.4); background:rgba(91,231,255,.05); }
        .rlw-recommended-kind { padding:2px 6px; border:1px solid rgba(255,181,71,.25); border-radius:2px; background:rgba(255,181,71,.06); color:#ffd18a; font-family:var(--mono); font-size:8px; }
        .rlw-recommended-name { font-size:12.5px; color:#e7f3ff; }
        .rlw-recommended-code { font-family:var(--mono); font-size:9px; color:var(--muted); }
        .rlw-hl { padding:1px 0; border-radius:0; background:rgba(91,231,255,.22); box-shadow:0 1px 0 rgba(91,231,255,.6); }
        .rlw-hl:hover { background:rgba(91,231,255,.32); }
        .rlw-margin { padding-left:18px; border-left:1px solid rgba(91,231,255,.16); }
        .rlw-margin-empty { top:28px; padding:14px 13px; border:1px dashed rgba(91,231,255,.25); border-radius:2px; background:rgba(6,16,29,.55); }
        .rlw-margin-empty-icon { width:28px; height:28px; border:1px solid rgba(91,231,255,.25); border-radius:2px; background:rgba(91,231,255,.05); color:var(--cyan); }
        .rlw-margin-empty b { font-family:var(--display); font-size:13px; font-weight:700; color:#e6f2ff; }
        .rlw-margin-empty span:last-child { font-size:10px; line-height:1.7; color:var(--muted); }
        .rlw-note-card { padding:11px 12px 9px 14px; border:1px solid rgba(91,231,255,.16); border-left:2px solid var(--amber); border-radius:2px; background:rgba(8,18,33,.88); box-shadow:0 16px 30px -24px #000; backdrop-filter:blur(8px); }
        .rlw-note-card.is-active { border-color:rgba(91,231,255,.5); border-left-color:var(--amber); background:rgba(9,23,40,.96); box-shadow:0 0 24px -14px rgba(91,231,255,.5); }
        .rlw-note-mark { left:-11px; top:11px; width:20px; height:20px; border:1px solid rgba(255,181,71,.55); border-radius:2px; background:#06111e; color:var(--amber); box-shadow:0 0 12px -2px rgba(255,181,71,.45); transform:rotate(45deg); }
        .rlw-note-mark svg { transform:rotate(-45deg); }
        .rlw-note-body { font-family:var(--sans); font-size:11.5px; line-height:1.7; color:#c7dbef; }
        .rlw-note-foot { margin-top:6px; font-family:var(--mono); font-size:8.5px; letter-spacing:.04em; color:var(--muted); }
        .rlw-note-delete { width:20px; height:20px; border-radius:2px; }
        .rlw-inline-notes { padding-top:26px; border-top:1px solid var(--line); }
        .rlw-inline-notes h2 { font-family:var(--display); font-size:20px; font-weight:700; color:#eef8ff; }
        .rlw-finish { position:relative; gap:18px; margin:30px 0 8px; padding:20px 22px; overflow:hidden; border:1px solid rgba(255,181,71,.38); border-radius:2px; background:linear-gradient(135deg, rgba(255,181,71,.1), rgba(5,12,23,.97) 38%); color:var(--map-ink); box-shadow:0 0 30px -18px rgba(255,181,71,.45), inset 0 1px 0 rgba(255,255,255,.06); }
        .rlw-finish::before { content:"SECTOR CLEAR"; position:absolute; top:11px; right:16px; font-family:var(--mono); font-size:8px; letter-spacing:.2em; color:rgba(255,181,71,.55); }
        .rlw-finish.is-done { border-color:rgba(255,181,71,.38); background:linear-gradient(135deg, rgba(255,181,71,.1), rgba(5,12,23,.97) 38%); box-shadow:0 0 30px -18px rgba(255,181,71,.45), inset 0 1px 0 rgba(255,255,255,.06); }
        .rlw-finish-stamp { width:62px; height:62px; flex:0 0 62px; border:1px dashed rgba(255,181,71,.65); border-radius:50%; background:none; color:#ffd18a; font-family:var(--mono); font-size:8px; letter-spacing:.06em; }
        .rlw-finish-stamp.is-stamped { border-style:solid; border-color:var(--amber); background:var(--amber); color:#160e03; box-shadow:0 0 18px -4px rgba(255,181,71,.6); }
        .rlw-finish .rlw-kicker { color:#ffd18a; }
        .rlw-finish h2 { margin:0 0 5px; font-family:var(--display); font-size:21px; font-weight:700; color:#f2f9ff; }
        .rlw-finish p { font-size:11px; line-height:1.7; color:#a9bdd6; }
        .rlw-finish .rlw-btn { border-color:rgba(255,181,71,.35); background:rgba(6,16,29,.5); color:#e8f4ff; }
        .rlw-finish .rlw-btn:hover { border-color:var(--amber); background:rgba(255,181,71,.1); }
        .rlw-finish .rlw-btn.primary { border-color:var(--amber); background:linear-gradient(90deg,#ffd080,#ffb547); color:#160e03; box-shadow:0 0 22px -8px rgba(255,181,71,.7); }
        .rlw-finish .rlw-btn.primary:hover { background:#ffd995; border-color:#ffd995; }
        .rlw-finish-note { font-size:9.5px; color:var(--muted); }
        .rlw-finish.is-fresh .rlw-finish-stamp { animation:rlw-stamp-in .58s cubic-bezier(.34,1.56,.64,1) both; }
        .rlw-add-block { padding:8px 2px; border:0; border-top:1px dashed rgba(91,231,255,.3); border-radius:0; background:none; }
        .rlw-add-block > span { font-size:10px; color:var(--muted); }
        .rlw-note-composer { gap:7px; margin-bottom:18px; padding:14px 16px; border:1px solid var(--line); border-left:2px solid var(--cyan); border-radius:2px; background:rgba(6,16,29,.65); box-shadow:none; }
        .rlw-note-composer-head b { font-family:var(--display); font-size:13px; font-weight:700; color:#eef8ff; }
        .rlw-note-composer-head span { font-size:10px; color:var(--muted); }
        .rlw-note-composer input { height:32px; padding:0 9px; border:1px solid var(--line); border-radius:2px; background:rgba(4,11,21,.7); color:#e8f4ff; font-size:11.5px; outline:none; }
        .rlw-note-composer input:focus { border-color:rgba(91,231,255,.55); }
        .rlw-note-composer textarea { min-height:78px; padding:9px 10px; border:1px solid var(--line); border-radius:2px; background:rgba(4,11,21,.7); color:#e8f4ff; font-size:12px; }
        .rlw-md .rlw-block:hover { outline-color:rgba(91,231,255,.32); }
        .rlw-md .rlw-block[contenteditable="true"]:focus { outline-color:var(--cyan); background:rgba(91,231,255,.05); }
        .rlw-block-tools { top:-18px; right:-3px; gap:3px; }
        .rlw-block-tools button { height:22px; padding:0 6px; border:1px solid var(--line); border-radius:2px; background:#081a2c; color:#d7e8fb; font-size:10.5px; }
        .rlw-block-tools button:hover { border-color:rgba(91,231,255,.55); color:var(--cyan); }
        .rlw-block-menu { width:152px; padding:5px; border:1px solid rgba(91,231,255,.35); border-radius:2px; background:#07131f; box-shadow:0 22px 46px -24px #000, 0 0 24px -14px rgba(91,231,255,.4); }
        .rlw-block-menu-item { padding:7px 8px; border-radius:2px; color:#e7f3ff; }
        .rlw-block-menu-item:hover, .rlw-block-menu-item:focus-visible { background:rgba(91,231,255,.1); }
        .rlw-block-menu-item b { font-size:11.5px; }
        .rlw-block-menu-item span { font-family:var(--mono); font-size:8.5px; color:var(--muted); }

        /* 划词浮窗、抽屉、回顾弹窗 */
        .rlw-note-pop { gap:9px; padding:12px 14px 13px; border:1px solid rgba(91,231,255,.45); border-radius:2px; background:linear-gradient(180deg,#081728,#050e19); color:#e8f2ff; box-shadow:0 30px 80px -26px #000, 0 0 30px -16px rgba(91,231,255,.5); }
        .rlw-note-pop::after { border-right:1px solid rgba(91,231,255,.45); border-bottom:1px solid rgba(91,231,255,.45); background:#050e19; }
        .rlw-pop-grip { width:22px; height:22px; border-radius:2px; background:var(--amber); color:#160e03; }
        .rlw-pop-tabs { padding:2px; border:1px solid var(--line); border-radius:2px; background:rgba(255,255,255,.03); }
        .rlw-pop-tab { height:25px; border-radius:2px; color:var(--muted); font-family:var(--mono); font-size:10px; }
        .rlw-pop-tab.on { background:var(--cyan); color:#03131d; font-weight:700; }
        .rlw-pop-close { width:25px; height:25px; border-radius:2px; color:var(--muted); }
        .rlw-pop-close:hover { background:rgba(91,231,255,.1); color:#fff; }
        .rlw-pop-quote { padding-left:10px; border-left:2px solid var(--amber); color:#9fc2de; font-size:11px; }
        .rlw-pop-input { padding:9px 10px; border:1px solid rgba(91,231,255,.24); border-radius:2px; background:rgba(4,12,22,.8); color:#dcecfb; font-size:12px; }
        .rlw-pop-input:focus { border-color:rgba(91,231,255,.65); box-shadow:0 0 16px -10px rgba(91,231,255,.7); }
        .rlw-pop-primary { height:31px; padding:0 13px; border:1px solid #90f2ff; border-radius:2px; background:linear-gradient(135deg,#7bf0ff,#29bfdc); color:#02131d; font-size:11px; font-weight:700; }
        .rlw-pop-primary:hover { background:#a2f7ff; }
        .rlw-pop-secondary { height:31px; border:1px solid rgba(91,231,255,.35); border-radius:2px; background:rgba(91,231,255,.05); color:#d7f5ff; font-size:10.5px; }
        .rlw-pop-answer { border-radius:2px; background:rgba(91,231,255,.06); color:#d3e6f8; font-size:11.5px; }
        .rlw-ref-mask { background:rgba(0,4,10,.72); }
        .rlw-ref-sheet { border-left:1px solid rgba(91,231,255,.35); background:linear-gradient(180deg,#0a1829,#050d18); box-shadow:-20px 0 60px -28px #000, 0 0 40px -20px rgba(91,231,255,.35); }
        .rlw-ref-head { padding:16px 18px 13px; border-bottom:1px solid var(--line); }
        .rlw-ref-kind { font-family:var(--mono); font-size:8.5px; letter-spacing:.12em; color:var(--cyan); }
        .rlw-ref-head b { font-family:var(--display); font-size:18px; font-weight:700; color:#eff8ff; }
        .rlw-ref-sub { font-family:var(--mono); font-size:9.5px; color:var(--muted); }
        .rlw-ref-open { font-size:10.5px; color:var(--cyan); }
        .rlw-ref-body { background:#030810; }
        .rlw-ref-foot { padding:10px 18px; border-top:1px solid var(--line); background:#081321; font-size:10px; color:var(--muted); }
        .rlw-modal-mask { background:rgba(0,4,10,.74); backdrop-filter:blur(4px); }
        .rlw-modal { border:1px solid rgba(91,231,255,.35); border-radius:2px; background:linear-gradient(180deg, rgba(9,22,38,.99), rgba(5,12,23,.99)); box-shadow:0 30px 90px -30px #000, 0 0 40px -18px rgba(91,231,255,.35); }
        .rlw-modal-head { padding:16px 20px 13px; border-bottom:1px solid var(--line); }
        .rlw-modal-icon { width:32px; height:32px; flex:0 0 32px; border:1px solid rgba(91,231,255,.28); border-radius:2px; background:rgba(91,231,255,.06); color:var(--cyan); }
        .rlw-modal-head b { font-family:var(--display); font-size:15px; font-weight:700; color:#eff8ff; }
        .rlw-modal-close { width:30px; height:30px; border:1px solid transparent; border-radius:2px; background:none; color:var(--ink-soft); }
        .rlw-modal-close:hover { border-color:var(--line); background:rgba(91,231,255,.06); color:#fff; }
        .rlw-modal-body { padding:20px; }
        .rlw-modal-body h2 { font-family:var(--display); font-size:22px; font-weight:700; color:#f0f9ff; }
        .rlw-modal-body > p { font-size:12px; color:var(--muted); }
        .rlw-question { font-family:var(--display); font-size:21px !important; font-weight:700; color:#f2faff; }
        .rlw-reason { padding:9px 11px; border-left:2px solid var(--amber); border-radius:0; background:rgba(255,181,71,.06); color:#d5c2a2; font-size:11px; }
        .rlw-answer { min-height:98px; padding:10px 11px; border:1px solid var(--line); border-radius:2px; background:rgba(4,11,21,.75); color:#dbe9fa; font-size:12px; }
        .rlw-answer:focus { border-color:rgba(91,231,255,.55); outline:none; box-shadow:0 0 16px -10px rgba(91,231,255,.7); }
        .rlw-foot-note { font-size:9.5px; color:var(--muted); }
        .rlw-formula-editor { border:1px solid var(--line); border-radius:2px; background:#06111f; color:#dbe9fa; }

        /* 舰载机械伴飞兽 */
        .rlw-pet { right:18px; bottom:14px; }
        .rlw-pet-quip { max-width:210px; margin-bottom:8px; padding:8px 10px; border:1px solid rgba(91,231,255,.28); border-radius:2px; background:linear-gradient(180deg,#081a2c,#050d18); color:#dcecfa; font-size:10px; box-shadow:0 14px 30px -22px #000, 0 0 20px -14px rgba(91,231,255,.4); }
        .rlw-pet-tools { gap:2px; margin-bottom:4px; padding:3px 4px; border:1px solid rgba(91,231,255,.2); border-radius:2px; background:rgba(6,15,28,.82); box-shadow:0 14px 30px -24px #000; opacity:.72; backdrop-filter:blur(10px); }
        .rlw-pet-tool { height:28px; min-width:30px; padding:0 6px; border-radius:2px; font-size:9px; color:#a9c0d9; }
        .rlw-pet-tool:hover { background:rgba(91,231,255,.08); color:var(--cyan); }
        .rlw-pet-tool-badge { border-color:#06111f; background:var(--coral); font-size:8px; }
        .rlw-pet-button { width:90px; height:96px; }
        .rlw-pet-figure { width:72px; height:72px; filter:drop-shadow(0 0 12px rgba(255,181,71,.18)) drop-shadow(0 10px 16px rgba(0,0,0,.55)); }
        .rlw-pet-figure.is-happy { filter:drop-shadow(0 0 14px rgba(255,181,71,.35)) drop-shadow(0 10px 16px rgba(0,0,0,.55)); }
        .rlw-pet-figure.is-sleepy { filter:drop-shadow(0 8px 12px rgba(0,0,0,.45)) saturate(.9); }
        .rlw-pet-antenna { transform-origin:48px 28px; animation:rlw-pet-antenna 4.5s ease-in-out infinite; }
        .rlw-pet-name { bottom:0; padding:2px 5px; border:0; border-radius:0; background:none; color:#ffd18a; font-family:var(--mono); font-size:9.5px; letter-spacing:.16em; box-shadow:none; }
        .rlw-pet-bubble { width:336px; max-width:min(336px, calc(100vw - 42px)); max-height:min(540px, calc(100vh - 190px)); margin-bottom:10px; padding:14px 15px; border:1px solid rgba(91,231,255,.32); border-radius:2px; background:linear-gradient(180deg,#091b2e,#060f1b); color:#e8f2ff; box-shadow:0 28px 70px -30px #000, 0 0 40px -18px rgba(91,231,255,.35); }
        .rlw-pet-close { top:8px; right:8px; width:24px; height:24px; border-radius:2px; color:var(--muted); }
        .rlw-pet-close:hover { background:rgba(91,231,255,.08); color:#fff; }
        .rlw-pet-bubble-name { font-family:var(--mono); font-size:8.5px; letter-spacing:.14em; color:var(--cyan); }
        .rlw-pet-tabs { padding:2px; border:1px solid var(--line); border-radius:2px; background:rgba(3,10,19,.5); }
        .rlw-pet-tab { height:23px; padding:0 9px; border-radius:2px; font-size:9.5px; font-weight:500; color:var(--muted); }
        .rlw-pet-tab.on { background:var(--cyan); color:#02131d; box-shadow:0 0 14px -4px rgba(91,231,255,.7); font-weight:700; }
        .rlw-pet-bubble-meta { margin-top:10px; font-family:var(--mono); font-size:9.5px; color:var(--muted); }
        .rlw-pet-kind { padding:2px 6px; border:0; border-left:2px solid var(--amber); border-radius:0; background:none; color:#ffd18a; font-family:var(--mono); font-size:8px; }
        .rlw-pet-question { margin:9px 0 12px; font-family:var(--display); font-size:15px; line-height:1.7; font-weight:700; color:#f1f9ff; }
        .rlw-pet-options { gap:6px; }
        .rlw-pet-option { gap:8px; padding:9px 10px; border:1px solid var(--line); border-radius:2px; background:rgba(4,11,21,.5); color:#dbeafa; font-size:11.5px; }
        .rlw-pet-option:hover:not(:disabled) { border-color:rgba(91,231,255,.5); background:rgba(91,231,255,.07); }
        .rlw-pet-option.is-picked { border-color:rgba(91,231,255,.6); background:rgba(91,231,255,.1); box-shadow:0 0 16px -8px rgba(91,231,255,.5); }
        .rlw-pet-option.is-answer { border-color:var(--green); background:rgba(108,242,176,.1); color:#b9f9dd; }
        .rlw-pet-option.is-wrong { border-color:var(--coral); background:rgba(255,84,104,.1); color:#ffb2bb; }
        .rlw-pet-option-key { width:19px; height:19px; flex:0 0 19px; border:1px solid rgba(91,231,255,.3); border-radius:2px; font-family:var(--mono); font-size:9px; }
        .rlw-pet-verdict { margin-top:9px; padding:8px 10px; border:1px solid var(--line); border-left:2px solid var(--green); border-radius:0; background:rgba(108,242,176,.06); color:#b6f7d9; font-size:10.5px; }
        .rlw-pet-verdict.is-wrong { border-color:var(--line); border-left-color:var(--coral); background:rgba(255,84,104,.06); color:#ffb2bb; }
        .rlw-pet-verdict p { color:#bcd2e9; }
        .rlw-pet-form { gap:7px; }
        .rlw-pet-input { height:33px; padding:0 9px; border:1px solid var(--line); border-radius:2px; background:rgba(4,11,21,.7); color:#e8f4ff; font-size:11px; }
        .rlw-pet-input:focus { border-color:rgba(91,231,255,.55); outline:none; }
        .rlw-pet-textarea { min-height:56px; padding:8px 10px; border:1px solid var(--line); border-radius:2px; background:rgba(4,11,21,.7); color:#e8f4ff; font-size:11px; }
        .rlw-pet-primary { height:30px; padding:0 12px; border:1px solid #8ff2ff; border-radius:2px; background:linear-gradient(135deg,#7bf0ff,#29bfdc); color:#02131d; font-size:10.5px; font-weight:700; box-shadow:0 0 18px -8px rgba(91,231,255,.6); }
        .rlw-pet-primary:hover { background:#a2f7ff; }
        .rlw-pet-link { height:30px; padding:0 4px; color:var(--cyan); font-size:10px; }
        .rlw-pet-ask-empty b { font-family:var(--display); font-size:14px; font-weight:700; color:#e9f4ff; }
        .rlw-pet-ask-empty span { font-size:10px; color:var(--muted); }
        .rlw-pet-msg-name { font-family:var(--mono); font-size:9px; letter-spacing:.1em; color:var(--cyan); }
        .rlw-pet-msg-bubble { padding:7px 9px; border:1px solid var(--line); border-radius:2px; background:rgba(6,16,29,.6); color:#dbe9fa; font-size:11px; }
        .rlw-pet-msg.is-user .rlw-pet-msg-bubble { border-color:rgba(91,231,255,.5); border-radius:2px; background:rgba(91,231,255,.12); color:#e9fcff; }
        .rlw-pet-msg.is-pet .rlw-pet-msg-bubble { border-radius:2px; background:rgba(6,16,29,.6); }
        .rlw-pet-problem, .rlw-pet-problem-line { color:#ff9aa6; }
        .rlw-pet-dots { border-color:var(--line); border-radius:2px; background:var(--surface); box-shadow:none; }
        .rlw-pet-zzz { font-family:var(--mono); color:var(--cyan); }
        .rlw-pet-burst i { width:6px; height:6px; }
        .rlw-pet-burst i:nth-child(1) { background:var(--amber); }
        .rlw-pet-burst i:nth-child(2) { background:var(--coral); }
        .rlw-pet-burst i:nth-child(3) { background:var(--cyan); }
        .rlw-pet-burst i:nth-child(4) { background:var(--green); }
        .rlw-pet-figure.rlw-pet-jump .rlw-pet-burst i, .rlw-pet-figure.rlw-pet-pop .rlw-pet-burst i { background:var(--amber); }
        .rlw-pet-figure.rlw-pet-love .rlw-pet-burst i { background:var(--coral); }
        .rlw-pet-figure.rlw-pet-spin .rlw-pet-burst i { background:var(--cyan); }
        .rlw-pet-figure.rlw-pet-flip .rlw-pet-burst i { background:var(--green); }

        /* 响应式补丁 */
        .rlw-compact .rlw-map { width:min(286px, 86%); box-shadow:18px 0 50px -22px #000; }
        .rlw-compact .rlw-map-scrim { background:rgba(0,4,10,.62); }
        .rlw-nomargin .rlw-inline-notes { display:block; }
        .rlw-narrow .rlw-head { gap:8px; padding:0 12px; }
        .rlw-narrow .rlw-brand-text small { display:none; }
        .rlw-narrow .rlw-tabs { gap:0; }
        .rlw-narrow .rlw-tab { padding:0 8px; }
        .rlw-narrow .rlw-tab span { display:none; }
        .rlw-narrow .rlw-coin-chip span { display:none; }
        .rlw-narrow .rlw-home-inner { padding:20px 16px 90px; gap:20px; }
        .rlw-narrow .rlw-hero { grid-template-columns:1fr; gap:20px; padding:24px 20px 22px; }
        .rlw-narrow .rlw-hero h1 { font-size:32px; }
        .rlw-narrow .rlw-ticket { transform:none; }
        .rlw-narrow .rlw-pouch { padding:16px 14px 16px; }
        .rlw-narrow .rlw-pouch-grid { grid-template-columns:1fr; gap:10px; }
        .rlw-narrow .rlw-pouch-card { border-left:1px solid rgba(91,231,255,.16); padding:14px; }
        .rlw-narrow .rlw-pouch-card:first-child { border-top:1px solid rgba(91,231,255,.16); padding-top:14px; }
        .rlw-narrow .rlw-pouch-card:nth-child(2) { padding-right:14px; }
        .rlw-narrow .rlw-level-grid, .rlw-narrow .rlw-wiki-grid { grid-template-columns:1fr; }
        .rlw-narrow .rlw-section-head { align-items:flex-start; flex-direction:column; gap:4px; }
        .rlw-narrow .rlw-section-head .rlw-link { align-self:flex-start; }
        .rlw-narrow .rlw-article { padding:26px 20px 90px; }
        .rlw-narrow .rlw-reader-wrap { padding:24px 16px 100px; }
        .rlw-narrow .rlw-doc-head h1 { font-size:27px; }
        .rlw-narrow .rlw-md { font-size:15.5px; }
        .rlw-narrow .rlw-page-head h1 { font-size:29px; }
        .rlw-narrow .rlw-wiki-view { flex-direction:column; }
        .rlw-narrow .rlw-list { width:100%; flex:0 0 190px; border-right:0; border-bottom:1px solid var(--line); }
        .rlw-narrow .rlw-list-scroll { display:flex; gap:6px; overflow-x:auto; overflow-y:hidden; padding:0 8px 8px; }
        .rlw-narrow .rlw-item { min-width:170px; margin-bottom:0; border-color:var(--line); }
        .rlw-narrow .rlw-tree-wrap { padding:26px 18px 90px; }
        .rlw-narrow .rlw-tree { padding:16px; }
        .rlw-narrow .rlw-tree-branches { margin-top:16px; padding-left:12px; }
        .rlw-narrow .rlw-tree-pages { margin-left:8px; padding-left:12px; }
        .rlw-narrow .rlw-tree-ch-meta { display:none; }
        .rlw-narrow .rlw-pet { right:10px; bottom:8px; }
        .rlw-narrow .rlw-pet-figure { width:62px; height:62px; }
        .rlw-narrow .rlw-pet-button { width:80px; height:88px; }
        .rlw-narrow .rlw-pet-bubble { width:min(336px, calc(100vw - 24px)); max-width:calc(100vw - 24px); max-height:min(460px, calc(100vh - 180px)); }
        .rlw-narrow .rlw-toasts { right:12px; }
        .rlw-narrow .rlw-due-banner { flex-wrap:wrap; }
        .rlw-narrow .rlw-due-text { flex-basis:calc(100% - 50px); }

        .rlw-nomargin:not(.rlw-narrow) .rlw-hero { padding:28px 22px 24px; gap:22px; }
        .rlw-nomargin:not(.rlw-narrow) .rlw-hero h1 { font-size:37px; }
        @keyframes rlw-map-scan { 0% { transform:translateY(0); opacity:0; } 12% { opacity:1; } 100% { transform:translateY(460%); opacity:0; } }
        @keyframes rlw-lamp-breathe { 0%,100% { opacity:.9; } 50% { opacity:1; } }
        @keyframes rlw-pet-antenna { 0%,100% { transform:rotate(-3deg); } 50% { transform:rotate(5deg); } }


        /* 左侧迷宫：可玩的「漫游」模式 */
        .rlw-map-track::before { content:""; position:absolute; inset:0; z-index:1; pointer-events:none; opacity:0; transition:opacity .2s ease; background:radial-gradient(150px circle at var(--mx, 50%) var(--my, 40%), rgba(91,231,255,.16), transparent 70%); }
        .rlw-map-track:hover::before { opacity:1; }
        .rlw-map-foot { flex:0 0 auto; padding:8px 16px 14px; border-top:1px solid rgba(91,231,255,.14); }
        .rlw-map-play { display:inline-flex; align-items:center; justify-content:center; gap:7px; width:100%; height:34px; margin-top:0; border:1px solid rgba(91,231,255,.35); border-radius:2px; background:linear-gradient(90deg, rgba(91,231,255,.15), rgba(255,181,71,.08)); color:#eafcff; font-family:var(--mono); font-size:10px; letter-spacing:.08em; cursor:pointer; box-shadow:0 0 20px -10px rgba(91,231,255,.6), inset 0 1px 0 rgba(255,255,255,.06); transition:border-color .16s ease, background .16s ease, transform .12s ease, box-shadow .16s ease; }
        .rlw-map-play svg { color:var(--amber); filter:drop-shadow(0 0 6px rgba(255,181,71,.6)); }
        .rlw-map-play:hover { border-color:rgba(255,181,71,.65); background:linear-gradient(90deg, rgba(91,231,255,.2), rgba(255,181,71,.14)); color:#fff; box-shadow:0 0 26px -10px rgba(255,181,71,.5); transform:translateY(-1px); }
        .rlw-map-play:active { transform:translateY(0); }

        .rlw-maze-layer { position:absolute; inset:0; z-index:120; display:flex; align-items:stretch; justify-content:flex-start; }
        .rlw-maze-scrim { position:absolute; inset:0; background:rgba(0,4,10,.68); backdrop-filter:blur(4px) saturate(120%); }
        .rlw-maze-panel { position:relative; z-index:1; width:min(540px, 94%); height:100%; display:flex; flex-direction:column; overflow-y:auto; border-right:1px solid rgba(91,231,255,.35); background:linear-gradient(155deg,#0a1a2d,#050d18 60%,#030811); color:var(--ink); box-shadow:30px 0 80px -30px rgba(0,0,0,.95), inset -1px 0 0 rgba(91,231,255,.15); animation:rlw-maze-in .26s cubic-bezier(.2,.8,.2,1) both; scrollbar-color:#223b55 transparent; }
        .rlw-maze-panel:focus { outline:none; }
        .rlw-maze-bar { display:flex; justify-content:space-between; align-items:flex-start; gap:12px; padding:18px 18px 14px; border-bottom:1px solid rgba(91,231,255,.16); }
        .rlw-maze-bar-copy { display:flex; flex-direction:column; gap:3px; }
        .rlw-maze-kicker { font-family:var(--mono); font-size:8.5px; letter-spacing:.16em; color:var(--cyan); opacity:.8; }
        .rlw-maze-bar h2 { margin:0; font-family:var(--display); font-size:26px; font-weight:700; line-height:1.2; color:#f1faff; text-shadow:0 0 22px rgba(91,231,255,.25); }
        .rlw-maze-bar p { margin:0; font-size:10.5px; line-height:1.7; color:var(--muted); }
        .rlw-maze-close { width:32px; height:32px; flex:0 0 32px; display:grid; place-items:center; border:1px solid rgba(125,195,255,.2); border-radius:2px; background:rgba(4,12,22,.6); color:var(--ink-soft); cursor:pointer; }
        .rlw-maze-close:hover { border-color:rgba(91,231,255,.55); background:rgba(91,231,255,.08); color:#fff; }
        .rlw-game-hud { display:grid; grid-template-columns:repeat(3,minmax(0,1fr)); gap:8px; margin-top:auto; padding:14px 18px 12px; }
        .rlw-game-stat { display:flex; align-items:baseline; justify-content:space-between; gap:8px; padding:8px 10px; border:1px solid rgba(91,231,255,.14); border-radius:2px; background:rgba(4,12,22,.5); font-family:var(--mono); font-size:8.5px; letter-spacing:.08em; color:var(--muted); }
        .rlw-game-stat b { font-family:var(--display); font-size:17px; font-weight:700; letter-spacing:0; color:#c7f7ff; text-shadow:0 0 12px rgba(91,231,255,.35); }
        .rlw-game-stage { flex:0 0 auto; padding:0 18px; }
        .rlw-game-board { position:relative; width:min(100%, 450px); margin:0 auto; aspect-ratio:1/1; overflow:hidden; border:1px solid rgba(91,231,255,.28); border-radius:2px; background:radial-gradient(600px 400px at 50% 0, rgba(23,85,125,.18), transparent 65%), #030810; box-shadow:inset 0 1px 0 rgba(91,231,255,.12), 0 0 34px -18px rgba(91,231,255,.5); }
        .rlw-game-board::after { content:""; position:absolute; inset:0; z-index:3; pointer-events:none; opacity:.5; background:repeating-linear-gradient(0deg, rgba(91,231,255,.035) 0 1px, transparent 1px 4px); }
        .rlw-game-walls { position:absolute; inset:0; z-index:0; width:100%; height:100%; pointer-events:none; }
        .rlw-game-walls path { fill:none; stroke:rgba(91,231,255,.52); stroke-width:1.4; stroke-linecap:square; stroke-linejoin:miter; filter:drop-shadow(0 0 2px rgba(91,231,255,.25)); }
        .rlw-game-grid { position:absolute; inset:0; z-index:1; display:grid; grid-template-columns:repeat(var(--cols), minmax(0,1fr)); grid-template-rows:repeat(var(--rows), minmax(0,1fr)); }
        .rlw-game-cell { position:relative; display:grid; place-items:center; margin:0; padding:0; border:0; border-radius:0; background:rgba(2,6,12,.58); color:inherit; font:inherit; cursor:pointer; -webkit-tap-highlight-color:transparent; transition:background .16s ease, box-shadow .16s ease; }
        .rlw-game-cell.is-seen { background:rgba(6,18,31,.26); }
        .rlw-game-cell.is-visited { background:rgba(255,181,71,.12); }
        .rlw-game-cell.is-current { background:rgba(255,181,71,.18); box-shadow:inset 0 0 0 1px rgba(255,181,71,.65), inset 0 0 16px -6px rgba(255,181,71,.7); }
        .rlw-game-cell:hover { background:rgba(91,231,255,.1); }
        .rlw-game-token { display:grid; place-items:center; width:100%; height:100%; filter:drop-shadow(0 0 9px rgba(255,181,71,.45)); animation:rlw-game-token-breathe 2.8s ease-in-out infinite; }
        .rlw-game-token svg { width:68%; height:68%; max-width:34px; max-height:34px; }
        .rlw-game-star, .rlw-game-exit { display:grid; place-items:center; width:60%; height:60%; max-width:21px; max-height:21px; }
        .rlw-game-star { color:var(--amber); filter:drop-shadow(0 0 8px rgba(255,181,71,.8)); animation:rlw-game-star-pulse 2.4s ease-in-out infinite; }
        .rlw-game-star svg { width:100%; height:100%; }
        .rlw-game-exit { border:1px solid rgba(91,231,255,.45); border-radius:2px; background:rgba(91,231,255,.06); color:var(--cyan); opacity:.75; }
        .rlw-game-exit.is-dim { opacity:.45; }
        .rlw-game-exit.is-open { color:#02131d; background:var(--amber); border-color:var(--amber); box-shadow:0 0 16px -2px rgba(255,181,71,.85); opacity:1; animation:rlw-game-exit-pulse 1.8s ease-in-out infinite; }
        .rlw-game-exit svg { width:70%; height:70%; }
        .rlw-game-result { position:absolute; inset:0; z-index:4; display:flex; align-items:center; justify-content:center; padding:18px; background:rgba(2,7,14,.78); backdrop-filter:blur(4px); animation:rlw-fade-in .2s ease-out both; }
        .rlw-game-result-card { width:100%; max-width:330px; padding:20px 20px 18px; border:1px solid rgba(255,181,71,.45); border-radius:2px; background:linear-gradient(160deg, rgba(20,34,52,.98), rgba(5,11,20,.99)); box-shadow:0 0 36px -18px rgba(255,181,71,.5), inset 0 1px 0 rgba(255,255,255,.07); text-align:left; }
        .rlw-game-result-kicker { font-family:var(--mono); font-size:8px; letter-spacing:.18em; color:var(--amber); }
        .rlw-game-result-card h3 { margin:6px 0 14px; font-family:var(--display); font-size:24px; font-weight:700; color:#f2faff; }
        .rlw-game-result-stats { display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:8px; margin-bottom:12px; }
        .rlw-game-result-stats span { display:flex; align-items:baseline; gap:5px; padding:8px 9px; border:1px solid rgba(91,231,255,.16); border-radius:2px; background:rgba(4,12,22,.5); font-family:var(--mono); font-size:8.5px; color:var(--muted); }
        .rlw-game-result-stats b { font-family:var(--display); font-size:17px; font-weight:700; color:#dffaff; }
        .rlw-game-result-stats small { font-family:var(--mono); font-size:8px; color:var(--muted); }
        .rlw-game-result-quip { margin:0 0 14px; font-size:11px; line-height:1.7; color:#b7cde5; }
        .rlw-game-result-actions { display:flex; gap:8px; }
        .rlw-game-result-actions .rlw-btn { flex:1; }
        .rlw-game-help { display:flex; justify-content:space-between; align-items:center; gap:10px; padding:10px 18px 8px; font-family:var(--mono); font-size:8.5px; letter-spacing:.02em; color:var(--muted); }
        .rlw-game-notice { color:#ffd18a; text-align:right; }
        .rlw-game-controls { display:flex; align-items:center; justify-content:space-between; gap:14px; margin-bottom:auto; padding:0 18px 20px; }
        .rlw-game-dpad { display:grid; grid-template-columns:repeat(3, 34px); grid-template-rows:repeat(3, 34px); gap:4px; }
        .rlw-game-dpad > span { display:grid; place-items:center; }
        .rlw-game-dpad button { width:34px; height:34px; display:grid; place-items:center; padding:0; border:1px solid rgba(91,231,255,.25); border-radius:2px; background:rgba(6,16,29,.7); color:var(--cyan); cursor:pointer; transition:border-color .14s ease, background .14s ease, transform .1s ease, box-shadow .14s ease; }
        .rlw-game-dpad button:hover { border-color:rgba(91,231,255,.65); background:rgba(91,231,255,.1); box-shadow:0 0 16px -8px rgba(91,231,255,.6); }
        .rlw-game-dpad button:active { transform:translateY(1px); }
        .rlw-dpad-icon.is-up { transform:rotate(-90deg); }
        .rlw-dpad-icon.is-down { transform:rotate(90deg); }
        .rlw-dpad-icon.is-left { transform:rotate(180deg); }
        .rlw-game-dpad-core { color:var(--amber); filter:drop-shadow(0 0 8px rgba(255,181,71,.6)); }
        .rlw-game-actions { display:flex; flex-direction:column; gap:8px; min-width:130px; }
        .rlw-game-auto, .rlw-game-quit { height:34px; padding:0 12px; border:1px solid rgba(91,231,255,.3); border-radius:2px; background:rgba(6,16,29,.6); color:#d9f5ff; font-family:var(--sans); font-size:11px; font-weight:600; cursor:pointer; transition:border-color .14s ease, background .14s ease, box-shadow .14s ease; }
        .rlw-game-auto:hover, .rlw-game-quit:hover { border-color:rgba(91,231,255,.65); background:rgba(91,231,255,.09); box-shadow:0 0 18px -8px rgba(91,231,255,.5); }
        .rlw-game-auto.is-on { border-color:var(--amber); color:#1a1104; background:linear-gradient(90deg,#ffd080,#ffb547); box-shadow:0 0 18px -6px rgba(255,181,71,.7); }
        .rlw-game-auto:disabled { opacity:.45; cursor:default; }
        .rlw-narrow .rlw-maze-panel { width:100%; border-right:0; }
        .rlw-narrow .rlw-maze-bar { padding:16px 14px 12px; }
        .rlw-narrow .rlw-game-hud { gap:6px; padding:12px 14px 10px; }
        .rlw-narrow .rlw-game-stage { padding:0 14px; }
        .rlw-narrow .rlw-game-help { flex-wrap:wrap; gap:4px; padding:10px 14px 6px; }
        .rlw-narrow .rlw-game-notice { text-align:left; }
        .rlw-narrow .rlw-game-controls { gap:10px; padding:0 14px 18px; }
        .rlw-narrow .rlw-game-dpad { grid-template-columns:repeat(3, 32px); grid-template-rows:repeat(3, 32px); }
        .rlw-narrow .rlw-game-dpad button { width:32px; height:32px; }
        .rlw-narrow .rlw-game-actions { min-width:110px; }
        .rlw-narrow .rlw-game-stat { padding:7px 8px; }
        .rlw-narrow .rlw-game-stat b { font-size:15px; }

        @keyframes rlw-maze-in { from { opacity:.5; transform:translateX(-26px); } to { opacity:1; transform:translateX(0); } }
        @keyframes rlw-game-token-breathe { 0%, 100% { transform:translateY(0); } 50% { transform:translateY(-1px); } }
        @keyframes rlw-game-star-pulse { 0%, 100% { opacity:.8; transform:scale(.95); } 50% { opacity:1; transform:scale(1.08); } }
        @keyframes rlw-game-exit-pulse { 0%, 100% { box-shadow:0 0 10px -2px rgba(255,181,71,.6); } 50% { box-shadow:0 0 22px -2px rgba(255,181,71,.9); } }
        @keyframes rlw-fade-in { from { opacity:0; } to { opacity:1; } }

        /* ── 章节阅读 · DesignArena 编辑纸面（见 docs/design/16）──────────── */
        .rlw {
          --rp-bg:#fffcf9; --rp-paper:#ffffff;
          --rp-ink:#292c33; --rp-body:#474443; --rp-muted:#6a645e;
          --rp-line:#e9e3da; --rp-line-strong:#d7cfc3;
          --rp-accent:#487265; --rp-accent-deep:#35594c; --rp-accent-soft:#eef4f0;
          --rp-sand:#f6f1e8;
          --rp-shadow-sm:0 1px 2px rgba(41,44,51,.06);
          --rp-shadow-lg:0 18px 40px -28px rgba(41,44,51,.38);
          --rp-serif:"Noto Serif CJK SC","Source Han Serif SC","Songti SC","STSong",Georgia,serif;
          --rp-sans:"Inter","Noto Sans CJK SC","PingFang SC","Microsoft YaHei",system-ui,sans-serif;
          --rp-mono:"JetBrains Mono",ui-monospace,"Cascadia Code",monospace;
        }
        .rlw-reader-view { color-scheme:light; container-type:inline-size; container-name:rlw-reader; }
        .rlw-reader-view .rlw-main {
          background:var(--rp-bg);
          color:var(--rp-body);
          scrollbar-color:#d9d0c3 transparent;
        }
        .rlw-reader-view .rlw-main::-webkit-scrollbar-thumb { background:#d9d0c3; }
        .rlw-reader-view button:focus-visible,
        .rlw-reader-view a:focus-visible,
        .rlw-reader-view input:focus-visible,
        .rlw-reader-view textarea:focus-visible,
        .rlw-reader-view summary:focus-visible { outline:2px solid var(--rp-accent); outline-offset:2px; }
        .rlw-reader-view .rlw-reader-wrap {
          max-width:820px;
          margin:0 auto;
          padding:26px 30px 120px;
          grid-template-columns:minmax(0,736px);
          justify-content:center;
          gap:0;
          align-items:start;
        }
        .rlw-reader-view .rlw-reading {
          width:100%;
          max-width:736px;
          margin:0;
          padding:0;
          border:0;
          border-radius:0;
          background:none;
          box-shadow:none;
        }
        .rlw-reading .rlw-doc-head {
          position:relative;
          margin:0 0 30px;
          padding:0 0 24px;
          border-bottom:1px solid var(--rp-line);
        }
        .rlw-back {
          display:inline-flex;
          align-items:center;
          gap:7px;
          margin:0 0 30px;
          padding:0;
          border:0;
          background:none;
          color:var(--rp-muted);
          font-family:var(--rp-sans);
          font-size:12.5px;
          line-height:1.3;
          cursor:pointer;
          transition:color .15s ease;
        }
        .rlw-back svg { transform:rotate(180deg); }
        .rlw-back:hover { color:var(--rp-ink); }
        .rlw-reading .rlw-doc-topline { align-items:center; gap:10px; }
        .rlw-reading .rlw-eyebrow {
          display:inline-flex;
          align-items:center;
          gap:8px;
          font-family:var(--rp-mono);
          font-size:10px;
          font-weight:500;
          letter-spacing:.15em;
          color:var(--rp-accent);
          text-shadow:none;
        }
        .rlw-reading .rlw-eyebrow::before { display:none; }
        .rlw-reading .rlw-doc-pill {
          padding:2px 8px;
          border:1px solid var(--rp-line);
          border-radius:999px;
          background:none;
          color:var(--rp-muted);
          font-family:var(--rp-mono);
          font-size:9.5px;
          letter-spacing:0;
        }
        .rlw-reading .rlw-doc-head h1 {
          margin:10px 0 12px;
          max-width:700px;
          font-family:var(--rp-serif);
          font-size:clamp(32px, 3.2vw, 44px);
          font-weight:600;
          line-height:1.22;
          letter-spacing:-.015em;
          color:var(--rp-ink);
          text-shadow:none;
          text-wrap:balance;
        }
        .rlw-reading .rlw-doc-meta {
          gap:6px;
          font-family:var(--rp-sans);
          font-size:11.5px;
          letter-spacing:0;
          color:var(--rp-muted);
        }
        .rlw-reading .rlw-actions { gap:8px; margin-top:18px; align-items:center; }
        .rlw-reading .rlw-btn {
          height:32px;
          padding:0 13px;
          border:1px solid var(--rp-line-strong);
          border-radius:999px;
          background:transparent;
          color:var(--rp-ink);
          font-family:var(--rp-sans);
          font-size:11.5px;
          font-weight:500;
          letter-spacing:0;
          box-shadow:none;
          transition:border-color .15s ease, background .15s ease, color .15s ease, transform .12s ease;
        }
        .rlw-reading .rlw-btn:hover {
          border-color:#bcb1a1;
          background:#f7f2ea;
          color:var(--rp-ink);
          box-shadow:none;
          transform:none;
        }
        .rlw-reading .rlw-btn:active { transform:scale(.98); }
        .rlw-reading .rlw-btn:disabled { opacity:.42; cursor:default; }
        .rlw-reading .rlw-btn.primary {
          border-color:var(--rp-accent);
          background:var(--rp-accent);
          color:#fff;
          font-weight:600;
          box-shadow:none;
        }
        .rlw-reading .rlw-btn.primary:hover {
          border-color:var(--rp-accent-deep);
          background:var(--rp-accent-deep);
          color:#fff;
          box-shadow:none;
        }
        .rlw-reading .rlw-btn.subtle-danger { color:#8b3d2c; }
        .rlw-reading .rlw-toc-toggle.is-open {
          border-color:var(--rp-accent);
          background:var(--rp-accent-soft);
          color:var(--rp-accent-deep);
        }
        .rlw-reader-view .rlw-toc {
          margin:0 0 24px;
          padding:16px 18px 14px;
          border:1px solid var(--rp-line);
          border-radius:14px;
          background:var(--rp-paper);
          box-shadow:var(--rp-shadow-sm), var(--rp-shadow-lg);
          animation:rlw-paper-toc .18s ease-out both;
        }
        .rlw-toc-head {
          display:flex;
          align-items:baseline;
          justify-content:space-between;
          gap:12px;
          padding:0 4px 9px;
        }
        .rlw-toc-head b {
          font-family:var(--rp-serif);
          font-size:15px;
          font-weight:600;
          color:var(--rp-ink);
        }
        .rlw-toc-head span {
          font-family:var(--rp-mono);
          font-size:9.5px;
          color:var(--rp-muted);
        }
        .rlw-toc-list {
          display:flex;
          flex-direction:column;
          gap:1px;
          max-height:300px;
          overflow-y:auto;
          scrollbar-width:thin;
          scrollbar-color:#d8cfc2 transparent;
        }
        .rlw-toc-item {
          width:100%;
          display:flex;
          align-items:baseline;
          gap:8px;
          padding:6px 8px;
          border:0;
          border-radius:7px;
          background:none;
          color:var(--rp-body);
          font-family:var(--rp-sans);
          font-size:12px;
          line-height:1.55;
          text-align:left;
          cursor:pointer;
          transition:background .15s ease, color .15s ease;
        }
        .rlw-toc-item.is-sub { padding-left:24px; font-size:11.5px; color:var(--rp-muted); }
        .rlw-toc-item:hover { background:#f7f2ea; color:var(--rp-ink); }
        .rlw-toc-item.is-active {
          background:var(--rp-accent-soft);
          color:var(--rp-accent-deep);
          font-weight:600;
        }
        .rlw-reading .rlw-read-progress {
          gap:10px;
          margin:0 0 28px;
          padding:0;
          border:0;
          background:none;
          font-family:var(--rp-sans);
          font-size:10.5px;
          letter-spacing:0;
          color:var(--rp-muted);
        }
        .rlw-reading .rlw-read-progress-label {
          font-family:var(--rp-mono);
          font-size:10px;
          font-weight:500;
          color:var(--rp-accent);
          text-shadow:none;
        }
        .rlw-reading .rlw-read-progress-track {
          height:3px;
          border:0;
          border-radius:999px;
          background:#ebe4da;
          overflow:hidden;
        }
        .rlw-reading .rlw-read-progress-track i {
          height:100%;
          border-radius:999px;
          background:var(--rp-accent);
          box-shadow:none;
          transition:width .24s ease;
        }
        .rlw-reading .rlw-read-progress-hint { font-size:10px; color:var(--rp-muted); }
        .rlw-reading .rlw-reader-banner,
        .rlw-reading .rlw-edit-banner {
          margin:0 0 20px;
          padding:10px 13px;
          border:1px solid #d7e6db;
          border-left:2px solid var(--rp-accent);
          border-radius:5px;
          background:var(--rp-accent-soft);
          color:var(--rp-accent-deep);
          font-family:var(--rp-sans);
          font-size:11.5px;
          line-height:1.65;
        }
        .rlw-reading .rlw-note-composer {
          gap:8px;
          margin:0 0 22px;
          padding:16px 18px;
          border:1px solid var(--rp-line);
          border-radius:14px;
          background:var(--rp-paper);
          box-shadow:var(--rp-shadow-sm);
        }
        .rlw-reading .rlw-note-composer-head b {
          font-family:var(--rp-serif);
          font-size:14px;
          font-weight:600;
          color:var(--rp-ink);
        }
        .rlw-reading .rlw-note-composer-head span { font-size:10.5px; color:var(--rp-muted); }
        .rlw-reading .rlw-note-composer input {
          height:34px;
          padding:0 11px;
          border:1px solid var(--rp-line);
          border-radius:8px;
          background:var(--rp-bg);
          color:var(--rp-ink);
          font-family:var(--rp-sans);
          font-size:11.5px;
        }
        .rlw-reading .rlw-note-composer input:focus { border-color:var(--rp-accent); outline:none; }
        .rlw-reading .rlw-note-composer textarea {
          min-height:82px;
          padding:10px 11px;
          border:1px solid var(--rp-line);
          border-radius:8px;
          background:var(--rp-bg);
          color:var(--rp-ink);
          font-family:var(--rp-sans);
          font-size:12px;
          line-height:1.7;
        }
        .rlw-reading .rlw-note-composer textarea:focus { border-color:var(--rp-accent); outline:none; }
        .rlw-reading .rlw-md {
          font-family:var(--rp-sans);
          font-size:17px;
          line-height:1.82;
          color:var(--rp-body);
          overflow-wrap:anywhere;
        }
        .rlw-reading .rlw-md p { margin:0 0 1.08em; text-wrap:pretty; }
        .rlw-reading .rlw-md p:empty,
        .rlw-reading .rlw-md blockquote:empty,
        .rlw-reading .rlw-md li:empty { display:none; }
        .rlw-reading .rlw-md h1,
        .rlw-reading .rlw-md h2,
        .rlw-reading .rlw-md h3,
        .rlw-reading .rlw-md h4 { color:var(--rp-ink); }
        .rlw-reading .rlw-md h2 {
          margin:2.15em 0 .72em;
          font-family:var(--rp-serif);
          font-size:30px;
          font-weight:600;
          line-height:1.36;
          letter-spacing:-.015em;
          text-wrap:balance;
          scroll-margin-top:24px;
        }
        .rlw-reading .rlw-md h2:first-child { margin-top:.55em; }
        .rlw-reading .rlw-md h3 {
          margin:1.7em 0 .45em;
          font-family:var(--rp-serif);
          font-size:22px;
          font-weight:600;
          line-height:1.48;
          letter-spacing:-.01em;
          scroll-margin-top:24px;
        }
        .rlw-reading .rlw-md h4 {
          margin:1.4em 0 .35em;
          font-family:var(--rp-sans);
          font-size:15px;
          font-weight:600;
          letter-spacing:.02em;
          color:var(--rp-accent-deep);
        }
        .rlw-reading .rlw-md strong { color:var(--rp-ink); font-weight:600; }
        .rlw-reading .rlw-md a {
          color:var(--rp-accent);
          text-decoration-color:rgba(72,114,101,.45);
          text-decoration-thickness:1px;
          text-underline-offset:3px;
        }
        .rlw-reading .rlw-md a:hover { color:var(--rp-accent-deep); text-decoration-color:currentColor; }
        .rlw-reading .rlw-md blockquote {
          margin:1.8em 0;
          padding:18px 22px;
          border:1px solid #efe8de;
          border-left:3px solid var(--rp-accent);
          border-radius:4px 12px 12px 4px;
          background:#f8f4ed;
          color:var(--rp-body);
          font-family:var(--rp-sans);
          font-size:15px;
          line-height:1.78;
        }
        .rlw-reading .rlw-md blockquote p:last-child { margin-bottom:0; }
        .rlw-reading .rlw-html > blockquote:first-child {
          margin:0 0 32px;
          padding:14px 0;
          border:0;
          border-top:1px solid var(--rp-line);
          border-bottom:1px solid var(--rp-line);
          border-radius:0;
          background:none;
          color:var(--rp-muted);
          font-family:var(--rp-sans);
          font-size:12.5px;
          line-height:1.7;
        }
        .rlw-reading .rlw-html > blockquote:first-child p { margin:0; }
        .rlw-reading .rlw-html > blockquote:first-child strong { color:var(--rp-ink); }
        .rlw-reading .rlw-md ul,
        .rlw-reading .rlw-md ol { margin:0 0 1.1em; padding-left:1.3em; }
        .rlw-reading .rlw-md li { margin-bottom:.4em; padding-left:.08em; }
        .rlw-reading .rlw-md li::marker { color:var(--rp-accent); }
        .rlw-reading .rlw-md hr {
          width:64px;
          margin:2.8em 0;
          border:0;
          border-top:1px solid var(--rp-line-strong);
        }
        .rlw-reading .rlw-md code {
          padding:1px 5px;
          border-radius:4px;
          background:#f4efe7;
          color:#463f38;
          font-family:var(--rp-mono);
          font-size:.82em;
        }
        .rlw-reading .rlw-md code.math {
          background:#f8f4ed;
          color:#3d3a35;
          font-family:var(--rp-serif);
          font-size:.92em;
        }
        .rlw-reading .rlw-md pre {
          margin:1.8em 0;
          padding:16px 18px;
          border:1px solid var(--rp-line);
          border-radius:12px;
          background:#faf7f2;
          color:#393735;
          font-family:var(--rp-mono);
          font-size:12px;
          line-height:1.75;
          box-shadow:var(--rp-shadow-sm);
        }
        .rlw-reading .rlw-md pre code { padding:0; background:none; color:inherit; font-size:1em; }
        .rlw-reading .rlw-md img {
          max-width:100%;
          height:auto;
          border-radius:14px;
          box-shadow:var(--rp-shadow-sm);
        }
        .rlw-reading .rlw-md ::selection,
        .rlw-reading .rlw-md::selection,
        .rlw-reader-view .rlw-main ::selection { background:#f3e2a4; color:var(--rp-ink); }
        .rlw-reading .rlw-html table {
          display:block;
          max-width:100%;
          margin:2em 0;
          overflow-x:auto;
          border:0;
          border-top:1px solid var(--rp-line-strong);
          border-bottom:1px solid var(--rp-line);
          border-collapse:collapse;
          border-spacing:0;
          padding:0;
          color:var(--rp-body);
          font-family:var(--rp-sans);
          font-size:13.5px;
          line-height:1.65;
        }
        .rlw-reading .rlw-html th,
        .rlw-reading .rlw-html td {
          min-width:96px;
          padding:10px 14px 10px 0;
          border:0;
          border-bottom:1px solid var(--rp-line);
          background:none;
          vertical-align:top;
          text-align:left;
        }
        .rlw-reading .rlw-html th {
          padding-top:10px;
          padding-bottom:10px;
          border-bottom:1px solid var(--rp-line-strong);
          background:none;
          color:var(--rp-muted);
          font-size:11.5px;
          font-weight:600;
          letter-spacing:.02em;
        }
        .rlw-reading .rlw-html tbody tr { transition:background .15s ease; }
        .rlw-reading .rlw-html tbody tr:hover { background:rgba(72,114,101,.045); }
        .rlw-reading .rlw-html tbody tr:last-child td { border-bottom:0; }
        .rlw-reading .rlw-html math {
          font-family:"Latin Modern Math","STIX Two Math","Cambria Math","Noto Serif CJK SC",serif;
          font-size:1.05em;
          color:var(--rp-ink);
        }
        .rlw-reading .rlw-html math[display="block"] {
          display:block;
          margin:1.25em 0;
          padding:0;
          overflow-x:auto;
          overflow-y:hidden;
          border-radius:0;
          background:transparent;
          text-align:center;
        }
        .rlw-reading .rlw-html details {
          margin:1.5em 0;
          padding:12px 16px;
          border:1px solid var(--rp-line);
          border-radius:12px;
          background:var(--rp-paper);
          color:var(--rp-body);
          font-family:var(--rp-sans);
          font-size:14px;
          line-height:1.78;
          box-shadow:var(--rp-shadow-sm);
        }
        .rlw-reading .rlw-html details > summary {
          display:flex;
          align-items:center;
          justify-content:space-between;
          gap:12px;
          margin:-12px -16px;
          padding:12px 16px;
          color:var(--rp-accent-deep);
          font-weight:600;
          list-style:none;
          cursor:pointer;
          transition:background .15s ease;
        }
        .rlw-reading .rlw-html details > summary:hover { background:#f8f4ed; }
        .rlw-reading .rlw-html details > summary::-webkit-details-marker { display:none; }
        .rlw-reading .rlw-html details > summary::after {
          content:"";
          flex:0 0 auto;
          width:7px;
          height:7px;
          margin-top:-3px;
          border-right:1.6px solid var(--rp-accent);
          border-bottom:1.6px solid var(--rp-accent);
          transform:rotate(45deg);
          transition:transform .2s ease;
        }
        .rlw-reading .rlw-html details[open] > summary {
          margin-bottom:10px;
          border-bottom:1px solid var(--rp-line);
          border-radius:10px 10px 0 0;
        }
        .rlw-reading .rlw-html details[open] > summary::after { transform:rotate(-135deg); }
        .rlw-reading .rlw-html details[open] > :not(summary) { animation:rlw-paper-detail .22s ease-out both; }
        .rlw-reading .rlw-md .rlw-lab {
          margin:2em 0;
          padding:18px 20px;
          border:1px solid #dbe8df;
          border-radius:12px;
          background:var(--rp-accent-soft);
          color:var(--rp-body);
          font-size:15px;
          line-height:1.78;
          box-shadow:var(--rp-shadow-sm);
        }
        .rlw-reading .rlw-md .rlw-lab > strong:first-child { color:var(--rp-accent-deep); }
        .rlw-reading .rlw-md .rlw-question {
          margin:1.6em 0 .75em;
          color:var(--rp-ink);
          font-weight:500;
          line-height:1.72;
        }
        .rlw-reading .rlw-md .rlw-question > strong:first-child { color:var(--rp-accent-deep); }
        .rlw-reading .rlw-md .rlw-lab-note {
          margin:-.25em 0 1.35em;
          padding-left:14px;
          border-left:2px solid var(--rp-line-strong);
          color:var(--rp-muted);
          font-size:14px;
          line-height:1.72;
        }
        .rlw-reading .rlw-ref-inline {
          padding:0 2px;
          border-bottom:1px solid rgba(72,114,101,.5);
          border-radius:2px;
          color:var(--rp-accent-deep);
          font-weight:500;
          cursor:pointer;
          transition:background .15s ease, border-color .15s ease;
        }
        .rlw-reading .rlw-ref-inline:hover { background:var(--rp-accent-soft); border-color:var(--rp-accent); }
        .rlw-reading .rlw-ref-inline:focus-visible {
          outline:2px solid var(--rp-accent);
          outline-offset:2px;
          border-radius:3px;
        }
        .rlw-reading .rlw-figure { margin:2.2em 0; }
        .rlw-reading .rlw-figure svg,
        .rlw-reading .rlw-figure img {
          display:block;
          width:100%;
          height:auto;
          border:1px solid rgba(41,44,51,.06);
          border-radius:14px;
          background:var(--rp-paper);
          box-shadow:var(--rp-shadow-sm);
        }
        .rlw-reading .rlw-figure figcaption {
          margin-top:10px;
          color:var(--rp-muted);
          font-family:var(--rp-sans);
          font-size:12px;
          line-height:1.6;
        }
        .rlw-reading .rlw-hl {
          padding:1px 0;
          border-radius:2px;
          background:#f3e2a4;
          box-shadow:none;
          color:inherit;
        }
        .rlw-reading .rlw-hl:hover { background:#f0d98c; }
        .rlw-reading .rlw-recommended {
          margin:56px 0 0;
          padding:26px 0 0;
          border:0;
          border-top:1px solid var(--rp-line-strong);
          border-radius:0;
          background:none;
          box-shadow:none;
        }
        .rlw-reading .rlw-recommended-head { margin-bottom:4px; align-items:baseline; }
        .rlw-reading .rlw-recommended-title {
          gap:8px;
          font-family:var(--rp-serif);
          font-size:21px;
          font-weight:600;
          color:var(--rp-ink);
        }
        .rlw-reading .rlw-recommended-icon {
          width:22px;
          height:22px;
          border:0;
          border-radius:0;
          background:none;
          color:var(--rp-accent);
        }
        .rlw-reading .rlw-recommended-sub { font-family:var(--rp-mono); font-size:9.5px; color:var(--rp-muted); }
        .rlw-reading .rlw-recommended-list { gap:0; }
        .rlw-reading .rlw-recommended-item {
          padding:14px 4px;
          border:0;
          border-bottom:1px solid var(--rp-line);
          border-radius:0;
          background:none;
          box-shadow:none;
          transition:background .15s ease;
        }
        .rlw-reading .rlw-recommended-item:hover {
          border-color:var(--rp-line);
          background:var(--rp-accent-soft);
          box-shadow:none;
          transform:none;
        }
        .rlw-reading .rlw-recommended-kind {
          padding:0;
          border:0;
          border-radius:0;
          background:none;
          color:var(--rp-accent);
          font-family:var(--rp-mono);
          font-size:9px;
          letter-spacing:.06em;
        }
        .rlw-reading .rlw-recommended-name { color:var(--rp-ink); font-family:var(--rp-sans); font-size:13.5px; font-weight:500; }
        .rlw-reading .rlw-recommended-code { color:var(--rp-muted); font-family:var(--rp-mono); font-size:9px; }
        .rlw-reading .rlw-recommended-count,
        .rlw-reading .rlw-recommended-arrow { color:var(--rp-muted); }
        .rlw-reading .rlw-finish {
          position:relative;
          gap:18px;
          margin:56px 0 8px;
          padding:24px;
          overflow:hidden;
          border:1px solid var(--rp-line);
          border-radius:14px;
          background:var(--rp-paper);
          color:var(--rp-ink);
          box-shadow:var(--rp-shadow-sm);
        }
        .rlw-reading .rlw-finish.is-done {
          border-color:var(--rp-line);
          background:var(--rp-paper);
          box-shadow:var(--rp-shadow-sm);
        }
        .rlw-reading .rlw-finish::before {
          content:"CHAPTER COMPLETE";
          position:absolute;
          top:14px;
          right:18px;
          color:rgba(72,114,101,.45);
          font-family:var(--rp-mono);
          font-size:8px;
          letter-spacing:.14em;
        }
        .rlw-reading .rlw-finish-stamp {
          width:62px;
          height:62px;
          flex:0 0 62px;
          border:1px dashed rgba(72,114,101,.5);
          border-radius:50%;
          background:none;
          color:var(--rp-accent-deep);
          font-family:var(--rp-mono);
          font-size:8px;
          letter-spacing:.03em;
        }
        .rlw-reading .rlw-finish-stamp.is-stamped {
          border-style:solid;
          border-color:var(--rp-accent);
          background:var(--rp-accent);
          color:#fff;
          box-shadow:none;
        }
        .rlw-reading .rlw-finish .rlw-kicker { color:var(--rp-accent); font-family:var(--rp-mono); }
        .rlw-reading .rlw-finish h2 {
          margin:0 0 5px;
          font-family:var(--rp-serif);
          font-size:25px;
          font-weight:600;
          color:var(--rp-ink);
        }
        .rlw-reading .rlw-finish p { font-size:11.5px; line-height:1.7; color:var(--rp-muted); }
        .rlw-reading .rlw-finish .rlw-btn {
          border-color:var(--rp-line-strong);
          background:none;
          color:var(--rp-ink);
          box-shadow:none;
        }
        .rlw-reading .rlw-finish .rlw-btn:hover { border-color:#bcb1a1; background:#f7f2ea; }
        .rlw-reading .rlw-finish .rlw-btn.primary {
          border-color:var(--rp-accent);
          background:var(--rp-accent);
          color:#fff;
          box-shadow:none;
        }
        .rlw-reading .rlw-finish .rlw-btn.primary:hover {
          border-color:var(--rp-accent-deep);
          background:var(--rp-accent-deep);
        }
        .rlw-reading .rlw-finish-note { color:var(--rp-muted); }
        .rlw-reading .rlw-inline-notes { border-top:1px solid var(--rp-line); }
        .rlw-reading .rlw-inline-notes h2 {
          margin:0 0 12px;
          font-family:var(--rp-serif);
          font-size:20px;
          color:var(--rp-ink);
        }
        .rlw-reading .rlw-inline-notes .rlw-note-card {
          position:relative;
          left:0;
          right:0;
          top:auto;
          margin-bottom:12px;
          background:var(--rp-paper);
        }
        .rlw-reading .rlw-add-block {
          padding:12px 0 0;
          border:0;
          border-top:1px dashed var(--rp-line);
          background:none;
        }
        .rlw-reading .rlw-add-block > span { color:var(--rp-muted); font-size:10px; }
        .rlw-reading .rlw-md .rlw-block { border-radius:4px; }
        .rlw-reading .rlw-md .rlw-block:hover { outline:1px dashed var(--rp-line-strong); outline-offset:4px; }
        .rlw-reading .rlw-md .rlw-block[contenteditable="true"]:focus {
          outline:2px solid var(--rp-accent);
          outline-offset:4px;
          background:rgba(72,114,101,.04);
        }
        .rlw-reader-view .rlw-block-tools { top:-22px; right:0; gap:4px; }
        .rlw-reader-view .rlw-block-tools button {
          height:22px;
          padding:0 6px;
          border:1px solid var(--rp-line-strong);
          border-radius:6px;
          background:var(--rp-paper);
          color:var(--rp-muted);
          font-family:var(--rp-sans);
          font-size:10.5px;
        }
        .rlw-reader-view .rlw-block-tools button:hover { border-color:var(--rp-accent); color:var(--rp-accent-deep); }
        .rlw-reader-view .rlw-block-menu {
          width:158px;
          padding:6px;
          border:1px solid var(--rp-line);
          border-radius:12px;
          background:var(--rp-paper);
          box-shadow:var(--rp-shadow-lg);
        }
        .rlw-reader-view .rlw-block-menu-item { border-radius:7px; color:var(--rp-ink); }
        .rlw-reader-view .rlw-block-menu-item:hover,
        .rlw-reader-view .rlw-block-menu-item:focus-visible { background:var(--rp-accent-soft); }
        .rlw-reader-view .rlw-block-menu-item span { color:var(--rp-muted); }
        .rlw-reading .rlw-html details + p { margin-top:0; }
        .rlw-reading .rlw-html > table + p { margin-top:1.2em; }

        /* reading rail: 页边注是白卡 + 轻影，和 DesignArena 的 sideCard 同一手感 */
        .rlw-reader-view .rlw-margin { padding-left:26px; border-left:1px solid var(--rp-line); }
        .rlw-reader-view .rlw-margin-empty {
          top:0;
          padding:18px;
          border:1px solid rgba(41,44,51,.08);
          border-radius:14px;
          background:var(--rp-paper);
          box-shadow:var(--rp-shadow-sm), var(--rp-shadow-lg);
          color:var(--rp-muted);
        }
        .rlw-reader-view .rlw-margin-empty-icon {
          width:30px;
          height:30px;
          border:0;
          border-radius:9px;
          background:var(--rp-accent-soft);
          color:var(--rp-accent);
        }
        .rlw-reader-view .rlw-margin-empty b {
          font-family:var(--rp-serif);
          font-size:15px;
          font-weight:600;
          color:var(--rp-ink);
        }
        .rlw-reader-view .rlw-margin-empty span:last-child { color:var(--rp-muted); font-size:11px; }
        .rlw-reader-view .rlw-note-card {
          left:26px;
          padding:14px 14px 11px 16px;
          border:1px solid rgba(41,44,51,.08);
          border-left:3px solid var(--rp-accent);
          border-radius:2px 12px 12px 2px;
          background:var(--rp-paper);
          box-shadow:var(--rp-shadow-sm), var(--rp-shadow-lg);
        }
        .rlw-reader-view .rlw-note-card:not(.is-placed) { opacity:0; }
        .rlw-reader-view .rlw-note-card.is-active {
          border-color:var(--rp-line-strong);
          border-left-color:var(--rp-accent);
          background:var(--rp-paper);
          box-shadow:var(--rp-shadow-sm), var(--rp-shadow-lg);
        }
        .rlw-reader-view .rlw-note-mark {
          left:-11px;
          top:14px;
          width:20px;
          height:20px;
          border:0;
          border-radius:50%;
          background:var(--rp-accent);
          color:#fff;
          box-shadow:0 0 0 3px var(--rp-bg);
          transform:none;
        }
        .rlw-reader-view .rlw-note-mark svg { transform:none; }
        .rlw-reader-view .rlw-note-body { color:var(--rp-body); font-size:12px; line-height:1.68; }
        .rlw-reader-view .rlw-note-foot { color:var(--rp-muted); font-family:var(--rp-mono); font-size:8.5px; }
        .rlw-reader-view .rlw-note-delete { border-radius:6px; color:var(--rp-muted); }
        .rlw-reader-view .rlw-note-delete:hover { background:#f7f2ea; color:#8b3d2c; }

        /* 单栏 / 没有页边轨时，边注直接贴在锚定段落下方 */
        .rlw-reader-view .rlw-note-inline-group {
          margin:4px 0 22px;
          padding-left:2px;
          display:flex;
          flex-direction:column;
          gap:8px;
        }
        .rlw-reader-view .rlw-note-inline-card {
          position:relative;
          left:auto;
          right:auto;
          top:auto;
          margin:0;
          opacity:1;
        }
        .rlw-reader-view .rlw-note-inline-card .rlw-note-body {
          display:block;
          -webkit-line-clamp:unset;
        }

        /* 段落后的延伸阅读候选：来自内容里的 .rlw-refs 块 */
        .rlw-reading .rlw-refs {
          margin:10px 0 24px;
          padding:10px 12px;
          display:flex;
          flex-direction:column;
          gap:6px;
          border-left:2px solid var(--rp-line-strong);
          border-radius:0 8px 8px 0;
          background:#fffdf9;
          color:var(--rp-muted);
          font-family:var(--rp-sans);
          font-size:12px;
          line-height:1.75;
        }
        .rlw-reading .rlw-refs::before {
          content:attr(data-label);
          color:var(--rp-muted);
          font-family:var(--rp-mono);
          font-size:9px;
          letter-spacing:.08em;
        }
        .rlw-reading .rlw-refs .rlw-ref-item { display:block; color:var(--rp-body); }
        .rlw-reading .rlw-refs .rlw-ref-inline { font-weight:500; }
        .rlw-reading .rlw-refs .rlw-ref-inline:hover { color:var(--rp-accent-deep); }

        /* 边注改为句尾小标签后，正文始终单列居中；不再有页边注轨需要收起 */
        @container rlw-reader (max-width:880px) {
          .rlw-reader-view .rlw-reader-wrap {
            max-width:820px;
            grid-template-columns:minmax(0,1fr);
            justify-content:center;
          }
          .rlw-reader-view .rlw-reading { margin:0 auto; }
        }
        .rlw-narrow .rlw-reader-view .rlw-reader-wrap { padding:20px 18px 104px; }
        .rlw-narrow .rlw-reading .rlw-doc-head h1 { font-size:34px; }
        .rlw-narrow .rlw-reading .rlw-md { font-size:16px; line-height:1.85; }
        .rlw-narrow .rlw-reading .rlw-md h2 { font-size:27px; }
        .rlw-narrow .rlw-reading .rlw-md h3 { font-size:20px; }
        .rlw-narrow .rlw-reader-view .rlw-toc { padding:14px 14px 12px; }
        .rlw-narrow .rlw-toc-list { max-height:240px; }
        .rlw-narrow .rlw-reading .rlw-read-progress-hint { display:none; }
        .rlw-narrow .rlw-reading .rlw-read-progress { margin-bottom:24px; }
        .rlw-narrow .rlw-reading .rlw-md .rlw-lab { padding:16px; }
        .rlw-narrow .rlw-reading .rlw-html table { font-size:12.5px; }
        .rlw-narrow .rlw-reading .rlw-finish { padding:20px 18px; gap:14px; }
        .rlw-narrow .rlw-reading .rlw-finish-stamp { width:54px; height:54px; flex-basis:54px; }
        .rlw-narrow .rlw-reading .rlw-doc-head { margin-bottom:24px; padding-bottom:20px; }
        .rlw-reader-view .rlw-empty { color:var(--rp-muted); }
        .rlw-reader-view .rlw-empty h2 { color:var(--rp-ink); font-family:var(--rp-serif); font-weight:600; }
        .rlw-reader-view .rlw-empty p { color:var(--rp-muted); }
        .rlw-reader-view .rlw-empty-icon {
          border:1px solid var(--rp-line);
          border-radius:14px;
          background:var(--rp-paper);
          color:var(--rp-accent);
          box-shadow:var(--rp-shadow-sm);
        }
        .rlw-reader-view .rlw-empty .rlw-btn {
          height:34px;
          padding:0 14px;
          border:1px solid var(--rp-accent);
          border-radius:999px;
          background:var(--rp-accent);
          color:#fff;
          font-family:var(--rp-sans);
          box-shadow:none;
        }

        /* 阅读相关浮层：沿用同一张纸 */
        .rlw .rlw-note-pop {
          gap:10px;
          padding:13px 14px;
          border:1px solid var(--rp-line);
          border-radius:14px;
          background:var(--rp-paper);
          color:var(--rp-ink);
          box-shadow:var(--rp-shadow-lg), 0 6px 20px -12px rgba(41,44,51,.28);
        }
        .rlw .rlw-note-pop::after {
          border-right:1px solid var(--rp-line);
          border-bottom:1px solid var(--rp-line);
          background:var(--rp-paper);
        }
        .rlw .rlw-pop-grip {
          width:22px;
          height:22px;
          border-radius:7px;
          background:var(--rp-accent-soft);
          color:var(--rp-accent);
        }
        .rlw .rlw-pop-tabs { padding:2px; border-radius:8px; background:#f5f0e8; }
        .rlw .rlw-pop-tab { height:25px; border-radius:6px; color:var(--rp-muted); font-size:10.5px; }
        .rlw .rlw-pop-tab.on { background:var(--rp-paper); color:var(--rp-ink); box-shadow:var(--rp-shadow-sm); }
        .rlw .rlw-pop-close { color:var(--rp-muted); }
        .rlw .rlw-pop-close:hover { background:#f5f0e8; color:var(--rp-ink); }
        .rlw .rlw-pop-quote { border-left:2px solid var(--rp-accent); color:var(--rp-muted); }
        .rlw .rlw-pop-body { scrollbar-color:#d8cfc2 transparent; }
        .rlw .rlw-pop-input {
          border:1px solid var(--rp-line);
          border-radius:9px;
          background:var(--rp-bg);
          color:var(--rp-ink);
        }
        .rlw .rlw-pop-input::placeholder { color:#999087; }
        .rlw .rlw-pop-input:focus { border-color:var(--rp-accent); background:var(--rp-paper); }
        .rlw .rlw-pop-hint { color:var(--rp-muted); }
        .rlw .rlw-pop-primary {
          height:32px;
          border-radius:8px;
          background:var(--rp-accent);
          color:#fff;
          font-weight:500;
        }
        .rlw .rlw-pop-primary:hover { background:var(--rp-accent-deep); }
        .rlw .rlw-pop-secondary {
          height:32px;
          border:1px solid var(--rp-line-strong);
          border-radius:8px;
          background:none;
          color:var(--rp-ink);
        }
        .rlw .rlw-pop-secondary:hover { background:#f7f2ea; }
        .rlw .rlw-pop-answer {
          border-radius:8px;
          background:#f8f4ed;
          color:var(--rp-body);
          font-size:11.5px;
        }
        .rlw .rlw-note-tag {
          border-color:rgba(72,114,101,.42);
          background:var(--rp-paper);
          color:var(--rp-accent-deep);
          box-shadow:0 1px 2px rgba(41,44,51,.08);
          font-size:10px;
          transition:background .15s ease, border-color .15s ease, color .15s ease, transform .15s ease;
        }
        .rlw .rlw-note-tag:hover,
        .rlw .rlw-note-tag:focus-visible,
        .rlw .rlw-note-tag.is-active {
          border-color:var(--rp-accent);
          background:var(--rp-accent);
          color:#fff;
          transform:translateY(-1px);
        }
        .rlw .rlw-note-tag.is-pulse { animation:rlw-note-tag-pulse .6s ease-out; }
        .rlw .rlw-note-tag-pop { max-width:320px; padding:12px 14px; }
        .rlw .rlw-note-tag-pop-title {
          font-family:var(--rp-serif);
          font-size:13px;
          font-weight:600;
          color:var(--rp-ink);
        }
        .rlw .rlw-note-tag-pop-body {
          max-height:min(320px, 46vh);
          overflow-y:auto;
          white-space:pre-wrap;
          font-family:var(--rp-sans);
          font-size:12.5px;
          line-height:1.75;
          color:var(--rp-body);
          word-break:break-word;
          scrollbar-width:thin;
          scrollbar-color:#d8cfc2 transparent;
        }
        .rlw .rlw-note-tag-pop-foot {
          display:flex;
          align-items:center;
          justify-content:space-between;
          gap:10px;
          color:var(--rp-muted);
          font-family:var(--rp-mono);
          font-size:8.5px;
          letter-spacing:.02em;
        }
        .rlw .rlw-note-tag-pop-foot .rlw-note-delete { width:24px; height:24px; border-radius:6px; color:var(--rp-muted); }
        .rlw .rlw-note-tag-pop-foot .rlw-note-delete:hover { background:#f7f2ea; color:#8b3d2c; }
        @keyframes rlw-note-tag-pulse {
          0% { box-shadow:0 0 0 0 rgba(72,114,101,.45); }
          100% { box-shadow:0 0 0 10px rgba(72,114,101,0); }
        }
        .rlw .rlw-ref-mask { background:rgba(31,36,33,.28); backdrop-filter:blur(2px); }
        .rlw .rlw-ref-sheet {
          border-left:1px solid var(--rp-line);
          background:var(--rp-bg);
          box-shadow:-24px 0 60px -34px rgba(41,44,51,.45);
        }
        .rlw .rlw-ref-head { border-bottom:1px solid var(--rp-line); background:var(--rp-bg); }
        .rlw .rlw-ref-kind { color:var(--rp-accent); font-family:var(--rp-mono); }
        .rlw .rlw-ref-head b { color:var(--rp-ink); font-family:var(--rp-serif); font-weight:600; }
        .rlw .rlw-ref-sub { color:var(--rp-muted); }
        .rlw .rlw-ref-open { color:var(--rp-accent); }
        .rlw .rlw-ref-body { background:#f7f4ee; }
        .rlw .rlw-ref-foot { border-top:1px solid var(--rp-line); background:var(--rp-bg); color:var(--rp-muted); }
        .rlw .rlw-ref-sheet .rlw-modal-close {
          border:1px solid var(--rp-line);
          border-radius:8px;
          background:var(--rp-paper);
          color:var(--rp-muted);
        }
        .rlw .rlw-ref-sheet .rlw-modal-close:hover { background:#f7f2ea; color:var(--rp-ink); }

        /* 展品进入视口：只给图、表、详情、实验卡；正文不逐段入场 */
        @keyframes rlw-paper-enter {
          from { opacity:.35; transform:translateY(10px); }
          to { opacity:1; transform:none; }
        }
        @keyframes rlw-paper-detail {
          from { opacity:0; transform:translateY(-3px); }
          to { opacity:1; transform:none; }
        }
        @keyframes rlw-paper-toc {
          from { opacity:0; transform:translateY(-5px); }
          to { opacity:1; transform:none; }
        }
        @supports (animation-timeline: view()) {
          .rlw-reading .rlw-figure,
          .rlw-reading .rlw-html > table,
          .rlw-reading .rlw-html > details,
          .rlw-reading .rlw-html > .rlw-lab {
            animation:rlw-paper-enter linear both;
            animation-timeline:view();
            animation-range:entry 0% entry 55%;
          }
        }
        @media (prefers-reduced-motion: reduce) {
          .rlw-reading .rlw-figure,
          .rlw-reading .rlw-html > table,
          .rlw-reading .rlw-html > details,
          .rlw-reading .rlw-html > .rlw-lab { animation:none; opacity:1; transform:none; }
        }
        @media print {
          .rlw-reading .rlw-figure,
          .rlw-reading .rlw-html > table,
          .rlw-reading .rlw-html > details,
          .rlw-reading .rlw-html > .rlw-lab { animation:none; opacity:1; transform:none; }
        }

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
      clone.querySelectorAll('[data-rlw-inline-notes]').forEach((node) => node.remove())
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
          if (span.getAttribute('data-kind')) anchor.setAttribute('data-kind', span.getAttribute('data-kind'))
          if (span.getAttribute('data-page')) anchor.setAttribute('data-page', span.getAttribute('data-page'))
          if (span.getAttribute('data-highlight')) anchor.setAttribute('data-highlight', span.getAttribute('data-highlight'))
          if (span.getAttribute('data-loc')) anchor.setAttribute('data-loc', span.getAttribute('data-loc'))
        } else if (kind === 'external') {
          const href = span.getAttribute('data-href') || ''
          if (!href) continue
          anchor.setAttribute('href', href)
          if (title) anchor.setAttribute('title', title)
          if (span.getAttribute('data-kind')) anchor.setAttribute('data-kind', span.getAttribute('data-kind'))
          if (span.getAttribute('data-loc')) anchor.setAttribute('data-loc', span.getAttribute('data-loc'))
          if (span.getAttribute('data-page')) anchor.setAttribute('data-page', span.getAttribute('data-page'))
          if (span.getAttribute('data-highlight')) anchor.setAttribute('data-highlight', span.getAttribute('data-highlight'))
          if (span.getAttribute('data-local-material')) anchor.setAttribute('data-local-material', span.getAttribute('data-local-material'))
        } else {
          continue
        }
        const extraRaw = span.getAttribute('data-rlw-attrs')
        if (extraRaw) {
          try {
            const extra = JSON.parse(extraRaw)
            for (const name of ['target', 'rel', 'id', 'aria-label']) {
              if (typeof extra?.[name] === 'string') anchor.setAttribute(name, extra[name])
            }
            if (typeof extra?.class === 'string' && extra.class) {
              const classes = [anchor.getAttribute('class') || '', extra.class].join(' ').trim()
              anchor.setAttribute('class', [...new Set(classes.split(/\s+/).filter(Boolean))].join(' '))
            }
          } catch { /* 旧版本或手改坏的属性就忽略 */ }
        }
        anchor.innerHTML = span.innerHTML
        span.replaceWith(anchor)
      }
      for (const node of [...clone.querySelectorAll('.rlw-lab, .rlw-question, .rlw-lab-note')]) {
        node.classList.remove('rlw-lab', 'rlw-question', 'rlw-lab-note')
        if (!node.classList.length) node.removeAttribute('class')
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
            slots.register({ name: 'sidebar.panellist', id: PANEL_ID, order: 45, label: '学习' }, PanelIcon)
          })
        })
      },
    }
  },
})
