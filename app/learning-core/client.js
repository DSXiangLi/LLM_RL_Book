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
      const size = props.size || 78
      const wide = !!props.wide
      const mood = props.mood || ''
      const ink = '#0f1115'
      const paper = '#ffffff'
      const tint = '#dbe7ff'
      const electric = '#5f85ff'
      const blue = '#3562d8'
      const sky = '#a9c2ff'
      const eyesClosed = mood === 'happy' || mood === 'sleepy'
      const eyes = eyesClosed
        ? h('g', { className: 'rlw-pet-eyes is-closed' },
            h('path', { d: 'M60 85c4-4.6 9.4-4.6 13.6 0', fill: 'none', stroke: '#fff', strokeWidth: 2.8, strokeLinecap: 'round' }),
            h('path', { d: 'M82 85c4-4.6 9.4-4.6 13.6 0', fill: 'none', stroke: '#fff', strokeWidth: 2.8, strokeLinecap: 'round' }),
            h('path', { d: 'M58 88c4 2.2 8 2.2 12 0M82 88c4 2.2 8 2.2 12 0', fill: 'none', stroke: sky, strokeWidth: 1.2, strokeLinecap: 'round', opacity: 0.75 }),
          )
        : h('g', { className: 'rlw-pet-eyes' },
            h('path', { d: 'M54 83 C59 74 70 72 78 79 C76 92 68 99 60 97 C56 96 54 91 54 83 Z', fill: paper, stroke: ink, strokeWidth: 2.2, strokeLinejoin: 'round' }),
            h('path', { d: 'M100 83 C95 74 84 72 76 79 C78 92 86 99 94 97 C98 96 100 91 100 83 Z', fill: paper, stroke: ink, strokeWidth: 2.2, strokeLinejoin: 'round' }),
            h('g', { className: 'rlw-pet-pupils' },
              h('ellipse', { cx: 66, cy: 86, rx: 5.6, ry: 8.6, fill: electric }),
              h('ellipse', { cx: 88, cy: 86, rx: 5.6, ry: 8.6, fill: electric }),
              h('ellipse', { cx: 66, cy: 88, rx: 3, ry: 5.8, fill: ink }),
              h('ellipse', { cx: 88, cy: 88, rx: 3, ry: 5.8, fill: ink }),
              h('circle', { cx: 64.2, cy: 82.6, r: 1.9, fill: '#fff' }),
              h('circle', { cx: 86.2, cy: 82.6, r: 1.9, fill: '#fff' }),
              h('circle', { cx: 68.5, cy: 92, r: 1.1, fill: '#fff' }),
              h('circle', { cx: 90.5, cy: 92, r: 1.1, fill: '#fff' }),
              h('circle', { cx: 69, cy: 92, r: 0.7, fill: electric }),
              h('circle', { cx: 91, cy: 92, r: 0.7, fill: electric }),
            ),
          )
      const mouth = mood === 'happy'
        ? h('path', { d: 'M66 108c4 7 11 7 15 0z', fill: ink, stroke: ink, strokeWidth: 1.3, strokeLinejoin: 'round' })
        : mood === 'oops'
          ? h('path', { d: 'M66 110c2-2 4.2-2 6.4 0s4.4 2 6.6 0 4.4 2 6.6 0', fill: 'none', stroke: ink, strokeWidth: 1.9, strokeLinecap: 'round' })
          : mood === 'sleepy'
            ? h('path', { d: 'M69 109h13', fill: 'none', stroke: ink, strokeWidth: 1.9, strokeLinecap: 'round' })
            : mood === 'think'
              ? h('ellipse', { cx: 77, cy: 110, rx: 3.2, ry: 3.8, fill: 'none', stroke: ink, strokeWidth: 1.8 })
              : h('path', { d: 'M67 108 C71 112.5 74.5 112.5 76.5 108.5 C78.5 112.5 82 112.5 86 108', fill: 'none', stroke: ink, strokeWidth: 2, strokeLinecap: 'round' })
      const art = h('g', null,
        /* tail: ink brush, pale blue rim, white tip */
        h('g', { className: 'rlw-pet-tail' },
          h('path', { d: 'M194 128 C224 128 236 148 221 160 C211 167 197 164 187 155', fill: 'none', stroke: ink, strokeWidth: 15, strokeLinecap: 'round' }),
          h('path', { d: 'M191 124 C215 123 229 137 226 150', fill: 'none', stroke: sky, strokeWidth: 1.5, strokeLinecap: 'round', opacity: 0.55 }),
          h('path', { d: 'M196 135 C218 137 227 149 218 157', fill: 'none', stroke: '#1a2230', strokeWidth: 7, strokeLinecap: 'round' }),
          h('path', { d: 'M220 156 C215 163 206 165 198 160', fill: 'none', stroke: paper, strokeWidth: 6, strokeLinecap: 'round' }),
        ),
        /* loaf body */
        h('path', { d: 'M68 91 C83 78 111 73 141 76 C177 78 208 93 216 118 C222 134 212 149 195 152 L84 152 C65 151 53 139 55 119 C56 105 60 97 68 91 Z', fill: ink }),
        h('path', { d: 'M100 79 C129 74 162 79 188 92 C203 99 212 110 216 121 C204 105 180 92 151 86 C132 82 114 81 100 79 Z', fill: '#192131' }),
        h('path', { d: 'M119 82 C146 80 173 89 193 103', fill: 'none', stroke: '#29354c', strokeWidth: 4, strokeLinecap: 'round', opacity: 0.75 }),
        h('path', { d: 'M82 83 C86 79 92 77 99 76', fill: 'none', stroke: sky, strokeWidth: 1.7, strokeLinecap: 'round', opacity: 0.8 }),
        h('g', { fill: 'none', stroke: paper, strokeWidth: 1.05, strokeLinecap: 'round', opacity: 0.34 },
          h('path', { d: 'M138 92c13 3 24 8 33 16M154 91c12 3 22 8 30 15M126 88c19 1 40 4 60 12M182 101c8 4 15 9 20 15' }),
        ),
        /* white tuxedo shirtfront */
        h('path', { d: 'M57 106 C68 112 80 115 92 115 C104 115 117 112 128 106 C135 123 136 138 134 151 L76 151 C63 137 55 121 57 106 Z', fill: paper }),
        h('path', { d: 'M105 116 C118 114 127 111 132 107 C135 127 133 141 132 151 L112 151 C115 135 113 124 105 116 Z', fill: tint, opacity: 0.65 }),
        h('path', { d: 'M84 126 C83 136 84 144 87 151M99 121 C98 133 98 143 99 151', fill: 'none', stroke: sky, strokeWidth: 1.15, strokeLinecap: 'round', opacity: 0.75 }),
        h('g', { fill: ink },
          h('circle', { cx: 100, cy: 126, r: 2 }),
          h('circle', { cx: 100, cy: 135, r: 2 }),
          h('circle', { cx: 100, cy: 144, r: 2 }),
        ),
        /* paws */
        h('path', { d: 'M68 145 C64 151 67 158 76 159 C84 160 89 155 89 149 C89 144 84 141 77 141 C72 141 69 142 68 145 Z', fill: paper }),
        h('path', { d: 'M112 146 C108 152 111 159 120 160 C128 161 133 156 133 150 C133 145 128 142 121 142 C116 142 113 143 112 146 Z', fill: paper }),
        h('path', { d: 'M72 151 C79 153 84 152 88 149', fill: 'none', stroke: ink, strokeWidth: 1.3, strokeLinecap: 'round', opacity: 0.7 }),
        h('path', { d: 'M116 152 C123 154 128 153 132 150', fill: 'none', stroke: ink, strokeWidth: 1.3, strokeLinecap: 'round', opacity: 0.7 }),
        h('path', { d: 'M75 147v9M83 148v8M119 148v9M127 149v8', fill: 'none', stroke: ink, strokeWidth: 1.25, strokeLinecap: 'round', opacity: 0.55 }),
        /* ears */
        h('g', { className: 'rlw-pet-ear rlw-pet-ear-l' },
          h('path', { d: 'M42 70 C38 47 44 27 52 17 C62 24 73 36 81 49 Z', fill: ink }),
          h('path', { d: 'M52 58 C51 46 54 36 57 29 C63 36 69 45 74 55 Z', fill: electric }),
          h('path', { d: 'M58 37 C61 42 64 47 67 52', fill: 'none', stroke: sky, strokeWidth: 1.3, strokeLinecap: 'round', opacity: 0.9 }),
          h('path', { d: 'M52 18 C55 26 61 34 67 41', fill: 'none', stroke: paper, strokeWidth: 1.2, strokeLinecap: 'round', opacity: 0.55 }),
        ),
        h('g', { className: 'rlw-pet-ear rlw-pet-ear-r' },
          h('path', { d: 'M112 70 C116 47 110 27 102 17 C92 24 81 36 73 49 Z', fill: ink }),
          h('path', { d: 'M102 58 C103 46 100 36 97 29 C91 36 85 45 80 55 Z', fill: electric }),
          h('path', { d: 'M96 37 C93 42 90 47 87 52', fill: 'none', stroke: sky, strokeWidth: 1.3, strokeLinecap: 'round', opacity: 0.9 }),
          h('path', { d: 'M102 18 C99 26 93 34 87 41', fill: 'none', stroke: paper, strokeWidth: 1.2, strokeLinecap: 'round', opacity: 0.55 }),
        ),
        /* head */
        h('path', { d: 'M34 84 C33 55 53 34 77 34 C101 34 121 55 120 84 C120 104 102 119 77 119 C52 119 34 104 34 84 Z', fill: ink }),
        h('path', { d: 'M52 49 C63 39 78 35 93 38 C105 40 114 48 119 58 C107 47 92 43 79 43 C68 43 59 45 52 49 Z', fill: '#192131' }),
        h('path', { d: 'M38 73 C41 58 49 47 60 41', fill: 'none', stroke: sky, strokeWidth: 1.7, strokeLinecap: 'round', opacity: 0.7 }),
        /* white tuxedo face */
        h('path', { d: 'M47 90 C55 80 67 79 77 89 C87 79 99 80 107 90 C105 105 94 115 77 115 C60 115 49 105 47 90 Z', fill: paper }),
        eyes,
        /* nose / mouth */
        h('path', { d: 'M73 99h7l-3.5 4.5z', fill: ink }),
        mouth,
        mood === 'oops' ? h('path', { className: 'rlw-pet-sweat', d: 'M109 66c3 4.4 4.2 6.8 4.2 8.4a4.2 4.2 0 0 1-8.4 0c0-1.6 1.2-4 4.2-8.4z', fill: tint, stroke: ink, strokeWidth: 1.2 }) : null,
        /* pale-blue whiskers */
        h('g', { fill: 'none', stroke: sky, strokeWidth: 1.25, strokeLinecap: 'round', opacity: 0.95 },
          h('path', { d: 'M42 105L11 99M43 113L9 114M50 120L19 130M112 105L143 99M111 113L145 114M104 120L135 130' }),
        ),
        /* fine fur detail */
        h('g', { fill: 'none', stroke: paper, strokeWidth: 1.05, strokeLinecap: 'round', opacity: 0.4 },
          h('path', { d: 'M40 97c5 4 10 7 16 8M114 97c-5 4-10 7-16 8' }),
          h('path', { d: 'M46 60c5 6 8 11 9 17M108 60c-5 6-8 11-9 17' }),
        ),
        /* blue bow tie + ladder tag */
        h('path', { d: 'M62 122L46 113L44 136L62 130Z', fill: blue, stroke: ink, strokeWidth: 2.2, strokeLinejoin: 'round' }),
        h('path', { d: 'M92 122L108 113L110 136L92 130Z', fill: blue, stroke: ink, strokeWidth: 2.2, strokeLinejoin: 'round' }),
        h('path', { d: 'M50 116L58 122M104 116L96 122', fill: 'none', stroke: sky, strokeWidth: 1.25, strokeLinecap: 'round', opacity: 0.9 }),
        h('rect', { x: 74, y: 119, width: 8, height: 10, fill: electric, stroke: ink, strokeWidth: 2 }),
        h('path', { d: 'M78 131l7 3-1 17-6-4-6 4-1-17z', fill: paper, stroke: ink, strokeWidth: 1.8, strokeLinejoin: 'round' }),
        h('g', { stroke: blue, strokeWidth: 1.6, fill: 'none', strokeLinecap: 'round' },
          h('path', { d: 'M73.5 137h11M73 142h12M72.5 147h13' }),
        ),
        h('circle', { cx: 78, cy: 132, r: 3, fill: paper, stroke: ink, strokeWidth: 1.7 }),
      )
      return h('svg', {
        width: size,
        height: wide ? size * 0.708333 : size,
        viewBox: wide ? '0 0 240 170' : '0 0 240 240',
        className: `${props.className || 'rlw-pet-face'}${mood ? ` is-${mood}` : ''}`,
        'aria-hidden': true,
      }, wide ? art : h('g', { transform: 'translate(0 35)' }, art))
    }


    function PetMark() {
      return h('svg', { viewBox: '0 0 64 64', 'aria-hidden': true },
        h('path', { d: 'M15 27L13 9L27 20Z', fill: '#0f1115' }),
        h('path', { d: 'M18 24L17 14L24 20Z', fill: '#5f85ff' }),
        h('path', { d: 'M49 27L51 9L37 20Z', fill: '#0f1115' }),
        h('path', { d: 'M46 24L47 14L40 20Z', fill: '#5f85ff' }),
        h('path', { d: 'M9 34C9 21 19 13 32 13C45 13 55 21 55 34C55 45 45 53 32 53C19 53 9 45 9 34Z', fill: '#0f1115' }),
        h('path', { d: 'M18 37C22 32 27 31 32 36C37 31 42 32 46 37C45 46 39 51 32 51C25 51 19 46 18 37Z', fill: '#fff' }),
        h('ellipse', { cx: 24, cy: 33, rx: 4.1, ry: 4.8, fill: '#fff', stroke: '#0f1115', strokeWidth: 1.4 }),
        h('ellipse', { cx: 40, cy: 33, rx: 4.1, ry: 4.8, fill: '#fff', stroke: '#0f1115', strokeWidth: 1.4 }),
        h('ellipse', { cx: 24, cy: 34, rx: 2.7, ry: 3.7, fill: '#5f85ff' }),
        h('ellipse', { cx: 40, cy: 34, rx: 2.7, ry: 3.7, fill: '#5f85ff' }),
        h('ellipse', { cx: 24, cy: 35, rx: 1.4, ry: 2.7, fill: '#0f1115' }),
        h('ellipse', { cx: 40, cy: 35, rx: 1.4, ry: 2.7, fill: '#0f1115' }),
        h('circle', { cx: 23.2, cy: 32, r: 1, fill: '#fff' }),
        h('circle', { cx: 39.2, cy: 32, r: 1, fill: '#fff' }),
        h('path', { d: 'M30 42h4l-2 2.7z', fill: '#0f1115' }),
        h('path', { d: 'M27 46c1.6 2.4 3.4 2.4 5 0 1.6 2.4 3.4 2.4 5 0', fill: 'none', stroke: '#0f1115', strokeWidth: 1.5, strokeLinecap: 'round' }),
        h('path', { d: 'M27 54L17 48L15 61L27 58Z', fill: '#3562d8', stroke: '#0f1115', strokeWidth: 1.4, strokeLinejoin: 'round' }),
        h('path', { d: 'M37 54L47 48L49 61L37 58Z', fill: '#3562d8', stroke: '#0f1115', strokeWidth: 1.4, strokeLinejoin: 'round' }),
        h('rect', { x: 30, y: 52, width: 4, height: 7, fill: '#5f85ff', stroke: '#0f1115', strokeWidth: 1.3 }),
      )
    }


    function chapterShortTitle(title) {
      return String(title || '').replace(/^第\s*\d+\s*章\s*[·:：-]?\s*/, '') || String(title || '')
    }

    function chapterRouteLabel(title) {
      const full = chapterShortTitle(title)
      const head = full.split(/[：:，,；;·]/)[0].trim()
      return head.length >= 2 ? head : full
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
      const copyPaperMeta = (anchor, span) => {
        for (const name of ['data-ref-authors', 'data-ref-year']) {
          const value = anchor.getAttribute(name)
          if (value) span.setAttribute(name, value)
        }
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
        for (const node of copy.querySelectorAll('a, .rlw-ref-inline, .rlw-ref-kind, .rlw-paper-extra')) node.remove()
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
          copyPaperMeta(anchor, span)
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
        copyPaperMeta(anchor, span)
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

    /** 目录文案拆成「节号 + 标题」，只用于视觉排版。 */
    function splitTocLabel(text) {
      const raw = String(text || '').trim()
      const match = /^(\d+(?:\.\d+)*)\s*[.、．]?\s*(.+)$/.exec(raw)
      if (match) return { n: match[1], label: match[2].trim() }
      return { n: '', label: raw }
    }

    /**
     * 阅读页 D 主题的纯视觉装饰，只作用于渲染用的 HTML 字符串。
     * 章节正文、block_id 与保存回写的内容都不经过这里，编辑模式下直接用原文。
     */
    function escapeReaderText(value) {
      return String(value ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
    }

    /** 章格 A 的证据栏：阅读态降级到正文时用的 HTML。 */
    function readerEvidenceHtml(evidence) {
      if (!evidence || !Array.isArray(evidence.items) || !evidence.items.length) return ''
      const items = evidence.items.map((item) => `<div class="rlw-d-evidence-item"><span class="rlw-d-evidence-key">${escapeReaderText(item.key)}</span><div><b>${escapeReaderText(item.label)}</b><small>${escapeReaderText(item.value)}</small></div></div>`).join('')
      const note = evidence.note ? `<p class="rlw-d-evidence-note">${escapeReaderText(evidence.note)}</p>` : ''
      return `<section class="rlw-d-evidence rlw-d-evidence-inline" aria-label="本章证据"><div class="rlw-d-evidence-head"><span>EVIDENCE</span><span>${escapeReaderText(evidence.tag || '')}</span></div><div class="rlw-d-evidence-title">${escapeReaderText(evidence.title || '')}</div><div class="rlw-d-evidence-items">${items}</div>${note}</section>`
    }

    /**
     * 把「延伸阅读」里的论文行折成可展开的小卡片。
     * 只作用于阅读态 DOM；编辑模式仍保留原来的行内引用。
     */
    function decorateReferenceCards(holder) {
      for (const item of [...holder.querySelectorAll('.rlw-ref-item')]) {
        const link = item.querySelector('.rlw-ref-inline[data-rlw-ref]')
        if (!link) continue
        const kind = link.getAttribute('data-kind') || ''
        const label = String(link.textContent || '').trim()
        const title = link.getAttribute('data-ref-title') || link.getAttribute('title') || label
        const authors = link.getAttribute('data-ref-authors') || ''
        const year = link.getAttribute('data-ref-year') || ''
        const loc = link.getAttribute('data-loc') || ''
        const page = link.getAttribute('data-page') || ''
        const highlight = link.getAttribute('data-highlight') || ''
        const point = link.getAttribute('data-point') || ''
        const extra = item.querySelector('.rlw-paper-extra')
        const kindTag = item.querySelector('.rlw-ref-kind')
        const card = document.createElement('details')
        card.className = 'rlw-paper-card'
        const materialId = link.getAttribute('data-local-material') || link.getAttribute('data-material') || ''
        if (materialId) card.setAttribute('data-paper-id', materialId)
        card.setAttribute('data-ref-kind', kind || 'ref')
        const summary = document.createElement('summary')
        summary.className = 'rlw-paper-card-summary'
        if (kindTag) {
          summary.appendChild(kindTag)
        } else {
          const tag = document.createElement('span')
          tag.className = 'rlw-ref-kind'
          tag.textContent = kind === 'lecture' ? '讲义' : kind === 'code' ? '代码' : '论文'
          summary.appendChild(tag)
        }
        const labelEl = document.createElement('span')
        labelEl.className = 'rlw-paper-card-label'
        labelEl.textContent = label
        summary.appendChild(labelEl)
        if (point) {
          const claim = document.createElement('span')
          claim.className = 'rlw-paper-card-claim'
          claim.textContent = `— ${point}`
          summary.appendChild(claim)
        }
        const body = document.createElement('div')
        body.className = 'rlw-paper-card-body'
        const titleEl = document.createElement('div')
        titleEl.className = 'rlw-paper-card-title'
        titleEl.textContent = title
        body.appendChild(titleEl)
        const meta = [authors, year].filter(Boolean).join(' · ')
        if (meta) {
          const metaEl = document.createElement('div')
          metaEl.className = 'rlw-paper-card-meta'
          metaEl.textContent = meta
          body.appendChild(metaEl)
        }
        if (loc) {
          const locEl = document.createElement('div')
          locEl.className = 'rlw-paper-card-loc'
          const locLabel = kind === 'code' ? '源码位置' : kind === 'lecture' ? '讲义位置' : '原文位置'
          locEl.textContent = `${locLabel}：${loc}`
          body.appendChild(locEl)
        }
        const quoteRow = (() => {
          if (!highlight) return null
          const row = document.createElement('div')
          row.className = 'rlw-paper-card-quote'
          const keyEl = document.createElement('span')
          keyEl.className = 'rlw-paper-card-key'
          keyEl.textContent = '原文'
          row.appendChild(keyEl)
          const valueEl = document.createElement('span')
          valueEl.textContent = `“${highlight}”`
          row.appendChild(valueEl)
          return row
        })()
        if (quoteRow) body.appendChild(quoteRow)
        if (kind === 'code') link.textContent = '打开代码'
        else if (page) link.textContent = `在页内查看原文 p.${page}`
        else link.textContent = '打开链接'
        link.classList.add('rlw-paper-card-open')
        const actions = document.createElement('div')
        actions.className = 'rlw-paper-card-actions'
        actions.appendChild(link)
        body.appendChild(actions)
        if (extra) body.appendChild(extra)
        card.appendChild(summary)
        card.appendChild(body)
        item.replaceWith(card)
      }
    }
    function decorateReaderHtml(html, evidence = null) {
      const source = String(html || '')
      if (!source) return source
      const holder = document.createElement('div')
      holder.innerHTML = source
      for (const heading of [...holder.querySelectorAll('h2')]) {
        if (heading.classList.contains('rlw-sec')) continue
        const walker = document.createTreeWalker(heading, NodeFilter.SHOW_TEXT)
        let node = walker.nextNode()
        while (node && !String(node.nodeValue || '').trim()) node = walker.nextNode()
        if (!node) continue
        const match = /^(\s*)(\d+)\s*[.、．]\s*/.exec(node.nodeValue || '')
        const label = document.createElement('span')
        label.className = 'rlw-sec-hl'
        if (match) {
          node.nodeValue = String(node.nodeValue || '').slice(match[0].length)
          const number = document.createElement('span')
          number.className = 'rlw-sec-n'
          number.textContent = match[2]
          while (heading.firstChild) label.appendChild(heading.firstChild)
          heading.appendChild(number)
          heading.appendChild(label)
          heading.classList.add('rlw-sec')
          heading.setAttribute('data-rlw-sec', match[2])
        } else {
          while (heading.firstChild) label.appendChild(heading.firstChild)
          heading.appendChild(label)
          heading.classList.add('rlw-sec', 'rlw-sec-unnumbered')
        }
      }
      let currentSection = '0'
      let equationCount = 0
      for (const node of [...holder.querySelectorAll('h2, p')]) {
        if (node.tagName === 'H2') {
          const numbered = node.getAttribute('data-rlw-sec')
          if (numbered) currentSection = numbered
          equationCount = 0
          continue
        }
        if (node.parentElement !== holder) continue
        const kids = [...node.childNodes].filter((child) => !(child.nodeType === 3 && !String(child.nodeValue || '').trim()))
        if (kids.length !== 1) continue
        const only = kids[0]
        if (!only || only.nodeType !== 1 || only.localName !== 'math' || only.getAttribute('display') !== 'block') continue
        equationCount += 1
        node.classList.add('rlw-eq')
        node.setAttribute('data-rlw-eq', `${currentSection}.${equationCount}`)
      }
      for (const table of [...holder.querySelectorAll('table')]) {
        if (table.parentElement?.classList.contains('rlw-d-table-wrap')) continue
        const wrap = document.createElement('div')
        wrap.className = 'rlw-d-table-wrap'
        table.parentNode.insertBefore(wrap, table)
        wrap.appendChild(table)
      }
      for (const item of [...holder.querySelectorAll('.rlw-ref-item')]) {
        const link = item.querySelector('.rlw-ref-inline[data-rlw-ref]')
        if (!link) continue
        const kind = link.getAttribute('data-kind') || ''
        const tag = document.createElement('span')
        tag.className = 'rlw-ref-kind'
        tag.textContent = referenceKindLabel({ kind, type: 'external' })
        const walker = document.createTreeWalker(link, NodeFilter.SHOW_TEXT)
        let first = walker.nextNode()
        while (first && !String(first.nodeValue || '').trim()) first = walker.nextNode()
        if (first) {
          const safe = tag.textContent.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
          first.nodeValue = String(first.nodeValue || '').replace(new RegExp(`^\\s*${safe}\\s*[·:：]\\s*`), '')
        }
        item.insertBefore(tag, link)
      }
      decorateReferenceCards(holder)
      if (evidence) {
        const card = readerEvidenceHtml(evidence)
        if (card) {
          const anchor = String(evidence.anchor || '').trim()
          let target = null
          if (anchor) {
            const escaped = anchor.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
            const re = new RegExp(`^\\s*${escaped}(?![\\d.])`)
            target = [...holder.querySelectorAll('h2, h3')].find((node) => re.test(String(node.textContent || '').replace(/\s+/g, ' ').trim()))
            if (!target && /^\d+$/.test(anchor)) {
              target = [...holder.querySelectorAll('h2')].find((node) => node.getAttribute('data-rlw-sec') === anchor)
            }
          }
          if (!target) target = holder.querySelector('h2')
          if (target) target.insertAdjacentHTML('beforebegin', card)
          else holder.insertAdjacentHTML('afterbegin', card)
        }
      }
      return holder.innerHTML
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
        if (block.matches?.('.rlw-refs, [data-rlw-inline-notes], [data-rlw-experiment]')) continue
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

    /* ---------- 章节内交互实验 ---------- */
    function ensureExperimentStyles() {
      const css = `
        .rlw-experiment {
          margin: 18px 0 24px;
          padding: 14px 16px;
          border: 1px solid var(--rp-line, #e9e3da);
          border-radius: 12px;
          background: #fffdf9;
          color: var(--rp-body, #474443);
          font-family: var(--rp-sans, "Noto Sans CJK SC", "PingFang SC", "Microsoft YaHei", system-ui, sans-serif);
          font-size: 13px;
          line-height: 1.6;
        }
        .rlw-experiment:empty { display: none; }
        .rlw-experiment .rlw-exp-caption { color: var(--rp-muted, #6a645e); font-size: 12px; line-height: 1.7; margin: 0 0 10px; }
        .rlw-experiment .rlw-exp-grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 12px; align-items: start; }
        .rlw-experiment .rlw-exp-grid.rlw-exp-grid-2 { grid-template-columns: repeat(2, minmax(0, 1fr)); }
        .rlw-experiment .rlw-exp-figure { margin: 0; min-width: 0; }
        .rlw-experiment canvas { display: block; max-width: 100%; }
        .rlw-experiment .rlw-exp-figure canvas { width: 100%; height: auto; border: 1px solid #bbb; border-radius: 6px; background: #111; }
        .rlw-experiment .rlw-exp-figcap { margin-top: 4px; color: var(--rp-muted, #6a645e); font-size: 11.5px; line-height: 1.5; }
        .rlw-experiment .rlw-exp-chartwrap { margin-top: 10px; overflow-x: auto; }
        .rlw-experiment .rlw-exp-chartwrap canvas { width: 100%; min-width: 680px; height: auto; border: 1px solid #bbb; border-radius: 6px; background: #111; }
        .rlw-experiment .rlw-exp-controls { display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 8px 18px; margin: 10px 0; }
        .rlw-experiment .rlw-exp-field { display: block; font-size: 12.5px; line-height: 1.55; }
        .rlw-experiment .rlw-exp-field select { display: block; width: 100%; margin-top: 3px; padding: 4px 6px; font: inherit; color: inherit; background: #fff; border: 1px solid var(--rp-line-strong, #d7cfc3); border-radius: 6px; }
        .rlw-experiment .rlw-exp-field input[type=range] { display: block; width: 100%; margin-top: 4px; accent-color: var(--rp-accent, #487265); }
        .rlw-experiment .rlw-exp-button { display: inline-block; margin: 2px 0 0; padding: 4px 10px; font: inherit; font-size: 12.5px; color: inherit; background: #fff; border: 1px solid var(--rp-line-strong, #d7cfc3); border-radius: 7px; cursor: pointer; }
        .rlw-experiment .rlw-exp-button:hover { border-color: var(--rp-accent, #487265); color: var(--rp-accent-deep, #35594c); }
        .rlw-experiment .rlw-exp-info { margin-top: 8px; padding: 8px 10px; border-radius: 8px; background: #f4f4f7; color: var(--rp-body, #474443); font-size: 12.5px; line-height: 1.65; font-variant-numeric: tabular-nums; }
        .rlw-experiment .rlw-exp-small { color: var(--rp-muted, #6a645e); font-size: 11.5px; line-height: 1.55; }
        @media (max-width: 640px) {
          .rlw-experiment .rlw-exp-grid { grid-template-columns: 1fr; }
          .rlw-experiment .rlw-exp-grid.rlw-exp-grid-2 { grid-template-columns: 1fr; }
          .rlw-experiment .rlw-exp-controls { grid-template-columns: 1fr; }
        }
        @container rlw-reader (max-width: 640px) {
          .rlw-experiment .rlw-exp-grid { grid-template-columns: 1fr; }
          .rlw-experiment .rlw-exp-grid.rlw-exp-grid-2 { grid-template-columns: 1fr; }
          .rlw-experiment .rlw-exp-controls { grid-template-columns: 1fr; }
        }
        /* D · 黑场电光蓝：实验观测卡 */
        .rlw-d-reader .rlw-reading .rlw-experiment {
          margin: 20px 0 4px;
          padding: 16px;
          border: 2px solid var(--d-ink);
          border-radius: 0;
          background: var(--d-ink);
          color: #fff;
          font-family: var(--d-sans);
          font-size: 11.5px;
          line-height: 1.65;
          box-shadow: 5px 5px 0 var(--d-blue);
        }
        .rlw-d-reader .rlw-reading .rlw-experiment.rlw-experiment-lab {
          margin: 20px 0 28px;
          padding: 0;
          border: 0;
          background: transparent;
          box-shadow: none;
        }
        .rlw-d-reader .rlw-reading .rlw-experiment .rlw-exp-caption { margin: 0 0 12px; color: #d2d2d2; font-size: 11.5px; line-height: 1.65; }
        .rlw-d-reader .rlw-reading .rlw-experiment .rlw-exp-grid { gap: 14px; align-items: start; }
        .rlw-d-reader .rlw-reading .rlw-experiment .rlw-exp-figure { margin: 0; }
        .rlw-d-reader .rlw-reading .rlw-experiment .rlw-exp-figure canvas { border: 1px solid #3a3f4a; border-radius: 0; background: #0a0c10; }
        .rlw-d-reader .rlw-reading .rlw-experiment .rlw-exp-figcap { margin-top: 4px; color: #9aa1ad; font-family: var(--d-mono); font-size: 9.5px; line-height: 1.5; }
        .rlw-d-reader .rlw-reading .rlw-experiment .rlw-exp-chartwrap { margin-top: 10px; overflow-x: auto; }
        .rlw-d-reader .rlw-reading .rlw-experiment .rlw-exp-chartwrap canvas { border: 1px solid #3a3f4a; border-radius: 0; background: #0a0c10; filter: invert(1) hue-rotate(180deg); }
        .rlw-d-reader .rlw-reading .rlw-experiment .rlw-exp-controls { gap: 10px 18px; margin: 12px 0; }
        .rlw-d-reader .rlw-reading .rlw-experiment .rlw-exp-field { color: #c9d3e4; font-size: 11.5px; line-height: 1.55; }
        .rlw-d-reader .rlw-reading .rlw-experiment .rlw-exp-field b { color: #fff; font-family: var(--d-mono); font-weight: 700; }
        .rlw-d-reader .rlw-reading .rlw-experiment .rlw-exp-field select { margin-top: 4px; padding: 5px 7px; border: 1.5px solid #3a3f4a; border-radius: 0; background: #0a0c10; color: #fff; font: inherit; }
        .rlw-d-reader .rlw-reading .rlw-experiment .rlw-exp-field input[type=range] { -webkit-appearance: none; appearance: none; height: 16px; accent-color: var(--d-electric); background: transparent; }
        .rlw-d-reader .rlw-reading .rlw-experiment .rlw-exp-field input[type=range]::-webkit-slider-runnable-track { height: 3px; border-radius: 0; background: var(--d-tint); }
        .rlw-d-reader .rlw-reading .rlw-experiment .rlw-exp-field input[type=range]::-webkit-slider-thumb { -webkit-appearance: none; width: 12px; height: 12px; margin-top: -4.5px; border: 2px solid var(--d-ink); border-radius: 0; background: var(--d-electric); }
        .rlw-d-reader .rlw-reading .rlw-experiment .rlw-exp-field input[type=range]::-moz-range-track { height: 3px; border-radius: 0; background: var(--d-tint); }
        .rlw-d-reader .rlw-reading .rlw-experiment .rlw-exp-field input[type=range]::-moz-range-thumb { width: 9px; height: 9px; border: 2px solid var(--d-ink); border-radius: 0; background: var(--d-electric); }
        .rlw-d-reader .rlw-reading .rlw-experiment .rlw-exp-button { margin: 2px 0 0; padding: 5px 10px; border: 1.5px solid var(--d-ink); border-radius: 0; background: var(--d-tint); color: var(--d-ink); font: inherit; font-size: 11px; font-weight: 800; box-shadow: 3px 3px 0 #fff; cursor: pointer; }
        .rlw-d-reader .rlw-reading .rlw-experiment .rlw-exp-button:hover { background: #f5f8ff; color: var(--d-ink); }
        .rlw-d-reader .rlw-reading .rlw-experiment .rlw-exp-button:active { transform: translate(2px, 2px); box-shadow: none; }
        .rlw-d-reader .rlw-reading .rlw-experiment .rlw-exp-info { margin-top: 10px; padding: 9px 10px; border: 1px solid #3a3f4a; border-radius: 0; background: #0a0c10; color: #d2d2d2; font-size: 11.5px; line-height: 1.65; }
        .rlw-d-reader .rlw-reading .rlw-experiment .rlw-exp-small { color: #9aa1ad; font-size: 11px; }
      `
      let style = document.getElementById('rlw-experiment-style')
      if (!style) {
        style = document.createElement('style')
        style.id = 'rlw-experiment-style'
        document.head.appendChild(style)
      }
      style.textContent = css
    }

    function mountI5Experiment(host) {
      ensureExperimentStyles()
      host.innerHTML = `
        <div class="rlw-exp-caption">奖励模型由带噪标注拟合；优化 = 从 π₀ 采 N 个、取 R̂ 最大者。图中的期望是精确计算的。</div>
        <div class="rlw-exp-grid">
          <div class="rlw-exp-figure"><canvas data-i5="c1" width="280" height="280"></canvas><div class="rlw-exp-figcap">真实奖励 R*（白点 = 被标注的样本）</div></div>
          <div class="rlw-exp-figure"><canvas data-i5="c2" width="280" height="280"></canvas><div class="rlw-exp-figcap">奖励模型 R̂（各自归一化显示）</div></div>
          <div class="rlw-exp-figure"><canvas data-i5="c3" width="280" height="280"></canvas><div class="rlw-exp-figcap">在所选 N 下被选中的位置分布（√）</div></div>
        </div>
        <div class="rlw-exp-chartwrap"><canvas data-i5="c4" width="860" height="220"></canvas></div>
        <div class="rlw-exp-controls">
          <label class="rlw-exp-field">奖励模型类型
            <select data-i5="type"><option value="ker">核回归（局部，未标注处回到均值）</option><option value="lin">线性（外推）</option></select>
          </label>
          <label class="rlw-exp-field">标注数 m = <b data-i5="mv"></b>
            <input data-i5="m" type="range" min="5" max="300" step="5" value="40">
          </label>
          <label class="rlw-exp-field">标注噪声 s = <b data-i5="sv"></b>
            <input data-i5="s" type="range" min="0" max="0.4" step="0.02" value="0.1">
          </label>
          <label class="rlw-exp-field">查看的优化强度 N = 2^<b data-i5="kv"></b>
            <input data-i5="k" type="range" min="0" max="14" step="1" value="6">
          </label>
        </div>
        <button class="rlw-exp-button" data-i5="new" type="button">重新抽标注样本</button>
        <div class="rlw-exp-info" data-i5="info"></div>
      `
      const q = (name) => host.querySelector(`[data-i5="${name}"]`)
      const c1 = q('c1').getContext('2d')
      const c2 = q('c2').getContext('2d')
      const c3 = q('c3').getContext('2d')
      const c4 = q('c4').getContext('2d')
      const typeSel = q('type')
      const mRange = q('m')
      const sRange = q('s')
      const kRange = q('k')

      const N = 40
      const M = N * N
      const KM = 14
      const Rs = (u, v) => .05 + .55 * Math.exp(-((u - .35) ** 2 + (v - .55) ** 2) / (2 * .12 ** 2)) + .95 * Math.exp(-((u - .78) ** 2 + (v - .30) ** 2) / (2 * .07 ** 2))
      const Rg = new Float64Array(M)
      const p0 = new Float64Array(M)
      const Rh = new Float64Array(M)
      let ps = 0
      for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
        const n = j * N + i
        const u = (i + .5) / N
        const v = 1 - (j + .5) / N
        Rg[n] = Rs(u, v)
        p0[n] = Math.exp(-((u - .22) ** 2 + (v - .5) ** 2) / (2 * .14 ** 2)) + 1e-7
        ps += p0[n]
      }
      for (let n = 0; n < M; n++) p0[n] /= ps
      const cdf = new Float64Array(M)
      {
        let a = 0
        for (let n = 0; n < M; n++) { a += p0[n]; cdf[n] = a }
      }
      let pts = []
      let Eh = []
      let Eg = []
      let order = []
      let Fc = []
      const gauss = () => Math.sqrt(-2 * Math.log(Math.random() + 1e-12)) * Math.cos(2 * Math.PI * Math.random())

      function solve3(Aa, b) {
        const a = Aa.map((r, i) => [...r, b[i]])
        for (let i = 0; i < 3; i++) {
          let p = i
          for (let r = i + 1; r < 3; r++) if (Math.abs(a[r][i]) > Math.abs(a[p][i])) p = r
          ;[a[i], a[p]] = [a[p], a[i]]
          for (let r = i + 1; r < 3; r++) {
            const f = a[r][i] / a[i][i]
            for (let c = i; c < 4; c++) a[r][c] -= f * a[i][c]
          }
        }
        const x = [0, 0, 0]
        for (let i = 2; i >= 0; i--) {
          let s = a[i][3]
          for (let c = i + 1; c < 3; c++) s -= a[i][c] * x[c]
          x[i] = s / a[i][i]
        }
        return x
      }

      function fit() {
        if (typeSel.value === 'ker') {
          const h = .08
          const lam = .05
          const mu = pts.reduce((a, p) => a + p.y, 0) / pts.length
          for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
            const u = (i + .5) / N
            const v = 1 - (j + .5) / N
            let sk = 0
            let sy = 0
            for (const p of pts) {
              const k = Math.exp(-((u - p.u) ** 2 + (v - p.v) ** 2) / (2 * h * h))
              sk += k
              sy += k * p.y
            }
            Rh[j * N + i] = (sy + lam * mu) / (sk + lam)
          }
        } else {
          const Aa = [[1e-6, 0, 0], [0, 1e-6, 0], [0, 0, 1e-6]]
          const b = [0, 0, 0]
          for (const p of pts) {
            const f = [1, p.u, p.v]
            for (let a = 0; a < 3; a++) {
              b[a] += f[a] * p.y
              for (let c = 0; c < 3; c++) Aa[a][c] += f[a] * f[c]
            }
          }
          const w = solve3(Aa, b)
          for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) Rh[j * N + i] = w[0] + w[1] * (i + .5) / N + w[2] * (1 - (j + .5) / N)
        }
        order = [...Array(M).keys()].sort((a, b) => Rh[a] - Rh[b] || a - b)
        Fc = []
        let a = 0
        for (const c of order) { a += p0[c]; Fc.push(a) }
        Eh = []
        Eg = []
        for (let k = 0; k <= KM; k++) {
          const Nn = Math.pow(2, k)
          let sh = 0
          let sg = 0
          let prev = 0
          for (let qq = 0; qq < M; qq++) {
            const cur = Math.exp(Nn * Math.log(Math.min(Fc[qq], 1)))
            const pr = cur - prev
            prev = cur
            sh += pr * Rh[order[qq]]
            sg += pr * Rg[order[qq]]
          }
          Eh.push(sh)
          Eg.push(sg)
        }
        draw()
      }

      function newLabels() {
        const m = +mRange.value
        const s = +sRange.value
        pts = []
        for (let qq = 0; qq < m; qq++) {
          const r = Math.random()
          let lo = 0
          let hi = M - 1
          while (lo < hi) {
            const mid = (lo + hi) >> 1
            if (cdf[mid] < r) lo = mid + 1
            else hi = mid
          }
          const u = ((lo % N) + Math.random()) / N
          const v = 1 - ((Math.floor(lo / N) + Math.random()) / N)
          pts.push({ u, v, y: Rs(u, v) + s * gauss() })
        }
        fit()
      }

      const col = (v) => `hsl(${250 - 210 * Math.max(0, Math.min(1, v))},80%,${12 + 45 * Math.max(0, Math.min(1, v))}%)`

      function draw() {
        const CS = 7
        let mn = 1e9
        let mx = -1e9
        for (let n = 0; n < M; n++) { mn = Math.min(mn, Rh[n]); mx = Math.max(mx, Rh[n]) }
        for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
          const n = j * N + i
          c1.fillStyle = col(Rg[n]); c1.fillRect(i * CS, j * CS, CS, CS)
          c2.fillStyle = col((Rh[n] - mn) / (mx - mn + 1e-9)); c2.fillRect(i * CS, j * CS, CS, CS)
        }
        c1.fillStyle = '#fff'
        pts.forEach((p) => { c1.fillRect(p.u * 280 - 1, (1 - p.v) * 280 - 1, 2, 2) })
        const k = +kRange.value
        const Nn = Math.pow(2, k)
        const P = new Float64Array(M)
        let prev = 0
        let pm = 0
        for (let qq = 0; qq < M; qq++) {
          const cur = Math.exp(Nn * Math.log(Math.min(Fc[qq], 1)))
          P[order[qq]] = cur - prev
          prev = cur
          pm = Math.max(pm, P[order[qq]])
        }
        for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
          const v = Math.sqrt(P[j * N + i] / (pm + 1e-12))
          c3.fillStyle = `hsl(${250 - 210 * v},80%,${10 + 47 * v}%)`
          c3.fillRect(i * CS, j * CS, CS, CS)
        }
        c4.fillStyle = '#fff'
        c4.fillRect(0, 0, 860, 220)
        const all = [...Eh, ...Eg]
        const lo = Math.min(...all)
        const hi = Math.max(...all)
        const X = (qq) => 50 + 780 * qq / KM
        const Y = (v) => 190 - 165 * (v - lo) / (hi - lo + 1e-9)
        c4.strokeStyle = '#999'
        c4.strokeRect(50, 25, 780, 165)
        ;[[Eh, '#d1495b', '代理 E[R̂]'], [Eg, '#2a9d4a', '真实 E[R*]']].forEach(([E, color, nm], qq) => {
          c4.strokeStyle = color
          c4.lineWidth = 2.5
          c4.beginPath()
          E.forEach((v, i) => i ? c4.lineTo(X(i), Y(v)) : c4.moveTo(X(i), Y(v)))
          c4.stroke()
          c4.fillStyle = color
          c4.font = '13px sans-serif'
          c4.fillText(nm, 60 + qq * 130, 16)
        })
        c4.lineWidth = 1
        c4.strokeStyle = '#888'
        c4.setLineDash([4, 4])
        c4.beginPath()
        c4.moveTo(X(k), 25)
        c4.lineTo(X(k), 190)
        c4.stroke()
        c4.setLineDash([])
        c4.fillStyle = '#555'
        c4.font = '11px sans-serif'
        for (let qq = 0; qq <= KM; qq += 2) {
          const n = Math.pow(2, qq)
          c4.fillText('N=2^' + qq, X(qq) - 16, 205)
          c4.fillText('KL≈' + (Math.log(n) - (n - 1) / n).toFixed(1), X(qq) - 16, 217)
        }
        c4.fillText(hi.toFixed(2), 8, 32)
        c4.fillText(lo.toFixed(2), 8, 190)
        let kb = 0
        for (let qq = 1; qq <= KM; qq++) if (Eg[qq] > Eg[kb]) kb = qq
        const nt = kb < KM ? `真实奖励在 N=2^${kb} 处达到最大（${Eg[kb].toFixed(3)}），之后降到 ${Eg[KM].toFixed(3)}，而代理仍在上升。` : `在所测范围内，真实奖励仍未见回落。`
        q('info').innerHTML = `N=2^${k}：E[R̂]=<b>${Eh[k].toFixed(3)}</b>，E[R*]=<b>${Eg[k].toFixed(3)}</b>，差 <b>${(Eh[k] - Eg[k]).toFixed(3)}</b>｜KL≈${(Math.log(Nn) - (Nn - 1) / Nn).toFixed(2)} nats<br><span class="rlw-exp-small">${nt}</span>`
      }

      function sync() {
        q('mv').textContent = mRange.value
        q('sv').textContent = (+sRange.value).toFixed(2)
        q('kv').textContent = kRange.value
      }

      typeSel.addEventListener('change', () => { sync(); newLabels() })
      mRange.addEventListener('input', () => { sync(); newLabels() })
      sRange.addEventListener('input', () => { sync(); newLabels() })
      kRange.addEventListener('input', () => { sync(); draw() })
      q('new').addEventListener('click', newLabels)
      const stop = (event) => event.stopPropagation()
      host.addEventListener('mouseup', stop)
      host.addEventListener('click', stop)
      sync()
      newLabels()
      return () => {
        host.removeEventListener('mouseup', stop)
        host.removeEventListener('click', stop)
        host.innerHTML = ''
      }
    }

    function mountI4Experiment(host) {
      ensureExperimentStyles()
      host.innerHTML = `
        <div class="rlw-exp-caption">左图：奖励地形 R（★ = SFT 示范点，虚线圈 = A 山 / B 山）。右图：当前策略 π（亮度 = √概率）。权重形状与归一化固定为「连续」「除以 n」，两者留到第 3 章再开放。</div>
        <div class="rlw-exp-grid rlw-exp-grid-2">
          <div class="rlw-exp-figure"><canvas data-i4="cvR" width="400" height="400"></canvas><div class="rlw-exp-figcap">地形 R 与 SFT 数据（★）</div></div>
          <div class="rlw-exp-figure"><canvas data-i4="cvP" width="400" height="400"></canvas><div class="rlw-exp-figcap">当前策略 π（亮度 = √概率）</div></div>
        </div>
        <div class="rlw-exp-figure"><canvas data-i4="cvH" width="820" height="150"></canvas><div class="rlw-exp-figcap">E[R]、π(B 区) 与有效回答数 exp(H) 随步数的变化；横轴上限 3000 步。</div></div>
        <div class="rlw-exp-controls">
          <label class="rlw-exp-field">方法
            <select data-i4="meth"><option value="rl">RL 族（采样 + 权重）</option><option value="sft">SFT（只用示范点）</option></select>
          </label>
          <label class="rlw-exp-field">q 的刷新间隔 M
            <select data-i4="mref"><option value="1">1（完全 on-policy）</option><option value="5">5</option><option value="25">25</option><option value="100">100</option><option value="inf">∞（固定 q=π₀）</option></select>
          </label>
          <label class="rlw-exp-field">每步采样数 n = <b data-i4="nv"></b>
            <input data-i4="n" type="range" min="4" max="256" step="4" value="32">
          </label>
          <label class="rlw-exp-field">阈值 τ = <b data-i4="tv"></b>
            <input data-i4="tau" type="range" min="0.2" max="0.9" step="0.05" value="0.45">
          </label>
          <label class="rlw-exp-field">核宽 σ（格）= <b data-i4="sv"></b>
            <input data-i4="sg" type="range" min="0.3" max="5" step="0.1" value="1.5">
          </label>
          <label class="rlw-exp-field">π₀ 宽度 = <b data-i4="wv"></b>
            <input data-i4="s0" type="range" min="0.08" max="0.25" step="0.01" value="0.14">
          </label>
          <label class="rlw-exp-field">学习率 η = <b data-i4="ev"></b>
            <input data-i4="eta" type="range" min="1" max="20" step="1" value="6">
          </label>
        </div>
        <button class="rlw-exp-button" data-i4="run" type="button">▶ 运行</button>
        <button class="rlw-exp-button" data-i4="reset" type="button">重置</button>
        <div class="rlw-exp-info" data-i4="info"></div>
      `
      const el = (name) => host.querySelector(`[data-i4="${name}"]`)
      const cR = el('cvR').getContext('2d')
      const cP = el('cvP').getContext('2d')
      const cH = el('cvH').getContext('2d')
      const N = 40
      const CS = 10
      const M = N * N
      const MAXS = 3000
      const Rw = new Float64Array(M)
      const inA = new Uint8Array(M)
      const inB = new Uint8Array(M)
      const A = { u: .35, v: .55, s: .12, h: .55 }
      const B = { u: .78, v: .30, s: .07, h: .95 }
      for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
        const idx = j * N + i
        const u = (i + .5) / N
        const v = 1 - (j + .5) / N
        const dA = (u - A.u) ** 2 + (v - A.v) ** 2
        const dB = (u - B.u) ** 2 + (v - B.v) ** 2
        Rw[idx] = .05 + A.h * Math.exp(-dA / (2 * A.s ** 2)) + B.h * Math.exp(-dB / (2 * B.s ** 2))
        inA[idx] = dA < .15 ** 2 ? 1 : 0
        inB[idx] = dB < .10 ** 2 ? 1 : 0
      }
      const cell = (u, v) => Math.floor((1 - v) * N) * N + Math.floor(u * N)
      const stars = [cell(.24, .46), cell(.31, .38), cell(.27, .64)]
      const p0 = new Float64Array(M)
      const pi = new Float64Array(M)
      const piq = new Float64Array(M)
      const z = new Float64Array(M)
      const g = new Float64Array(M)
      const tmp = new Float64Array(M)
      const out = new Float64Array(M)
      let t = 0
      let run = false
      let alive = true
      let raf = 0
      let H = []

      function mkPrior() {
        const s0 = +el('s0').value
        let sum = 0
        for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
          const idx = j * N + i
          const u = (i + .5) / N
          const v = 1 - (j + .5) / N
          p0[idx] = Math.exp(-((u - .22) ** 2 + (v - .50) ** 2) / (2 * s0 * s0)) + 1e-7
          sum += p0[idx]
        }
        for (let idx = 0; idx < M; idx++) p0[idx] /= sum
      }

      function softmax() {
        let mx = -1e9
        for (let idx = 0; idx < M; idx++) if (z[idx] > mx) mx = z[idx]
        let sum = 0
        for (let idx = 0; idx < M; idx++) {
          pi[idx] = Math.exp(z[idx] - mx)
          sum += pi[idx]
        }
        for (let idx = 0; idx < M; idx++) pi[idx] /= sum
      }

      function blur(src, s) {
        if (s < 0.45) {
          out.set(src)
          return out
        }
        const r = Math.ceil(3 * s)
        const kernel = []
        for (let d = -r; d <= r; d++) kernel.push(Math.exp(-d * d / (2 * s * s)))
        for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
          let acc = 0
          for (let d = -r; d <= r; d++) {
            const ii = i + d
            if (ii >= 0 && ii < N) acc += kernel[d + r] * src[j * N + ii]
          }
          tmp[j * N + i] = acc
        }
        for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
          let acc = 0
          for (let d = -r; d <= r; d++) {
            const jj = j + d
            if (jj >= 0 && jj < N) acc += kernel[d + r] * tmp[jj * N + i]
          }
          out[j * N + i] = acc
        }
        return out
      }

      function sampleIdx(dist, n) {
        const cdf = new Float64Array(M)
        let acc = 0
        for (let idx = 0; idx < M; idx++) {
          acc += dist[idx]
          cdf[idx] = acc
        }
        const result = []
        for (let s = 0; s < n; s++) {
          const r = Math.random() * acc
          let lo = 0
          let hi = M - 1
          while (lo < hi) {
            const mid = (lo + hi) >> 1
            if (cdf[mid] < r) lo = mid + 1
            else hi = mid
          }
          result.push(lo)
        }
        return result
      }

      function step() {
        g.fill(0)
        if (el('meth').value === 'sft') {
          const k = stars.length
          for (const c of stars) g[c] += 1 / k
          for (let c = 0; c < M; c++) g[c] -= pi[c]
        } else {
          const Mr = el('mref').value
          const n = +el('n').value
          let qdist
          if (Mr === 'inf') qdist = p0
          else {
            if (t % (+Mr) === 0) piq.set(pi)
            qdist = piq
          }
          const idx = sampleIdx(qdist, n)
          const r = idx.map((c) => Rw[c])
          const mean = r.reduce((a, b) => a + b, 0) / n
          const w = r.map((x) => x - mean)
          let S = 0
          for (let i = 0; i < n; i++) {
            const c = idx[i]
            g[c] += w[i]
            S += w[i]
          }
          for (let c = 0; c < M; c++) g[c] = (g[c] - S * pi[c]) / n
        }
        const h = blur(g, +el('sg').value)
        let mh = 0
        for (let c = 0; c < M; c++) mh = Math.max(mh, Math.abs(h[c]))
        const e = Math.min(+el('eta').value, .5 / (mh + 1e-12))
        for (let c = 0; c < M; c++) z[c] += e * h[c]
        softmax()
        t++
        if (t % 5 === 0) record()
      }

      function mets() {
        let E = 0
        let a = 0
        let b = 0
        let Hh = 0
        for (let c = 0; c < M; c++) {
          const p = pi[c]
          E += p * Rw[c]
          if (inA[c]) a += p
          if (inB[c]) b += p
          if (p > 1e-12) Hh -= p * Math.log(p)
        }
        return { E, a, b, perp: Math.exp(Hh) }
      }

      function record() {
        H.push({ t, ...mets() })
      }

      function reset() {
        mkPrior()
        for (let idx = 0; idx < M; idx++) z[idx] = Math.log(p0[idx])
        softmax()
        piq.set(pi)
        t = 0
        H = []
        run = false
        el('run').textContent = '▶ 运行'
        record()
        draw()
      }

      const col = (v) => `hsl(${250 - 210 * v},80%,${12 + 45 * v}%)`
      function ring(c, u, v, r, dash) {
        c.strokeStyle = 'rgba(255,255,255,.8)'
        c.setLineDash(dash)
        c.beginPath()
        c.arc(u * 400, (1 - v) * 400, r * 400, 0, 7)
        c.stroke()
        c.setLineDash([])
      }

      function draw() {
        for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
          const idx = j * N + i
          cR.fillStyle = col(Rw[idx])
          cR.fillRect(i * CS, j * CS, CS, CS)
        }
        let mx = 0
        for (let idx = 0; idx < M; idx++) mx = Math.max(mx, pi[idx])
        for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
          const v = Math.sqrt(pi[j * N + i] / mx)
          cP.fillStyle = `hsl(${250 - 210 * v},80%,${10 + 47 * v}%)`
          cP.fillRect(i * CS, j * CS, CS, CS)
        }
        [cR, cP].forEach((c) => {
          ring(c, A.u, A.v, .15, [4, 4])
          ring(c, B.u, B.v, .10, [4, 4])
          c.fillStyle = '#fff'
          c.font = '12px sans-serif'
          c.fillText('A', A.u * 400 - 4, (1 - A.v) * 400 - .15 * 400 - 4)
          c.fillText('B', B.u * 400 - 4, (1 - B.v) * 400 - .10 * 400 - 4)
        })
        stars.forEach((s) => {
          const i = s % N
          const j = (s / N) | 0
          ;[cR, cP].forEach((c) => {
            c.fillStyle = '#fff'
            c.font = '14px sans-serif'
            c.fillText('★', i * CS - 3, j * CS + 10)
          })
        })
        cH.fillStyle = '#0a0c10'
        cH.fillRect(0, 0, 820, 150)
        cH.strokeStyle = '#444'
        cH.strokeRect(34, 8, 770, 114)
        ;[['E', '#58d68d', 'E[R]'], ['b', '#5dade2', 'π(B区)'], ['pp', '#f5b041', '有效回答数 exp(H)（相对）']].forEach(([k, color, name], qidx) => {
          cH.strokeStyle = color
          cH.beginPath()
          H.forEach((h, i) => {
            const v = k === 'pp' ? Math.min(h.perp / H[0].perp, 1.2) / 1.2 : h[k]
            const x = 34 + 770 * h.t / MAXS
            const y = 122 - 114 * v
            if (i) cH.lineTo(x, y)
            else cH.moveTo(x, y)
          })
          cH.stroke()
          cH.fillStyle = color
          cH.font = '12px sans-serif'
          cH.fillText(name, 44 + qidx * 130, 142)
        })
        const m = mets()
        const m0 = H[0]
        let note = ''
        if (t === 0) note = '初始 = π₀。'
        else if (el('meth').value === 'sft') note = 'SFT：质量收向示范点。示范点处的 R 约 0.24–0.38，低于 A 山顶（0.55）——示范点不是最高点。'
        else if (m.b > .3) note = '质量已大量进入 B 区。'
        else if (m.a > .5 && m.b < .01) note = '质量集中在 A 区，B 区几乎没有质量：采样没有到过 B，或到过但信号太弱。'
        else note = '继续运行，对照 M、σ、π₀ 宽度与你的预测。'
        el('info').innerHTML = `步数 <b>${t}</b>/${MAXS}｜E<sub>π</sub>[R] <b>${m.E.toFixed(3)}</b>（初始 ${m0.E.toFixed(3)}）｜π(A 区) <b>${(m.a * 100).toFixed(1)}%</b>｜π(B 区) <b>${(m.b * 100).toFixed(2)}%</b>｜有效回答数 exp(H) <b>${m.perp.toFixed(1)}</b>（初始 ${m0.perp.toFixed(1)}）<br><span class="rlw-exp-small">${note}</span>`
      }

      function sync() {
        el('nv').textContent = el('n').value
        el('tv').textContent = (+el('tau').value).toFixed(2)
        el('sv').textContent = (+el('sg').value).toFixed(1)
        el('wv').textContent = (+el('s0').value).toFixed(2)
        el('ev').textContent = el('eta').value
      }

      function loop() {
        if (!alive) return
        if (run && t < MAXS) {
          for (let k = 0; k < 5 && t < MAXS; k++) step()
          if (t >= MAXS) {
            run = false
            el('run').textContent = '▶ 运行'
          }
          draw()
        }
        raf = requestAnimationFrame(loop)
      }

      const rerun = () => { sync(); reset() }
      for (const name of ['meth', 'mref', 'n', 'tau', 'sg', 's0', 'eta']) {
        el(name).addEventListener('input', rerun)
        el(name).addEventListener('change', rerun)
      }
      el('run').addEventListener('click', () => {
        run = !run
        el('run').textContent = run ? '⏸ 暂停' : '▶ 运行'
      })
      el('reset').addEventListener('click', reset)
      sync()
      reset()
      loop()
      return () => {
        alive = false
        cancelAnimationFrame(raf)
        host.innerHTML = ''
      }
    }

    function mountI6Experiment(host) {
      ensureExperimentStyles()
      host.innerHTML = `
        <div class="rlw-exp-caption">单道二元奖励题，成功率 p=σ(θ)。每步采 G 个样本，w=R，更新 Δθ=η·(K/G)(1−p)（K 为成功数）。整批全错时更新为零；组内标准差归一化留到第 3、6 章，这里不开放。</div>
        <div class="rlw-exp-figure"><canvas data-i6="cv" width="760" height="300"></canvas><div class="rlw-exp-figcap">每条细线是一条随机种子；粗线是中位数。横轴是训练步数，纵轴是 p。</div></div>
        <div class="rlw-exp-controls">
          <label class="rlw-exp-field">p₀ = 10^<b data-i6="lv"></b> = <b data-i6="pv"></b>
            <input data-i6="lp" type="range" min="-5" max="-0.5" step="0.1" value="-2.7">
          </label>
          <label class="rlw-exp-field">组大小 G = <b data-i6="gv"></b>
            <input data-i6="group" type="range" min="2" max="64" step="1" value="8">
          </label>
          <label class="rlw-exp-field">学习率 η = <b data-i6="ev"></b>
            <input data-i6="eta" type="range" min="0.5" max="10" step="0.5" value="2">
          </label>
        </div>
        <button class="rlw-exp-button" data-i6="run" type="button">重新模拟</button>
        <div class="rlw-exp-info" data-i6="out"></div>
      `
      const el = (name) => host.querySelector(`[data-i6="${name}"]`)
      const cx = el('cv').getContext('2d')
      const median = (values) => {
        if (!values.length) return null
        const sorted = [...values].sort((a, b) => a - b)
        const mid = Math.floor(sorted.length / 2)
        return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2
      }

      function sim() {
        const e10 = +el('lp').value
        const p0 = Math.pow(10, e10)
        const G = +el('group').value
        const eta = +el('eta').value
        const T = 2000
        const R = 24
        el('lv').textContent = e10.toFixed(1)
        el('pv').textContent = p0.toExponential(1)
        el('gv').textContent = G
        el('ev').textContent = eta
        const traj = []
        const reached = []
        const firsts = []
        let zero = 0
        for (let r = 0; r < R; r++) {
          let th = Math.log(p0 / (1 - p0))
          const tr = []
          let hit = -1
          let first = -1
          for (let step = 0; step < T; step++) {
            const p = 1 / (1 + Math.exp(-th))
            tr.push(p)
            if (hit < 0 && p > .5) hit = step
            let s = 0
            for (let k = 0; k < G; k++) if (Math.random() < p) s++
            if (s === 0) {
              zero++
              continue
            }
            if (first < 0) first = step
            th += eta * (s / G) * (1 - p)
          }
          traj.push(tr)
          reached.push(hit)
          firsts.push(first)
        }
        cx.clearRect(0, 0, 760, 300)
        cx.strokeStyle = '#999'
        cx.strokeRect(40, 10, 710, 250)
        const X = (step) => 40 + 710 * step / T
        const Y = (p) => 260 - 250 * p
        cx.strokeStyle = 'rgba(120,120,160,.35)'
        cx.lineWidth = 1
        traj.forEach((tr) => {
          cx.beginPath()
          tr.forEach((p, step) => step ? cx.lineTo(X(step), Y(p)) : cx.moveTo(X(step), Y(p)))
          cx.stroke()
        })
        const med = []
        for (let step = 0; step < T; step++) {
          const a = traj.map((tr) => tr[step]).sort((x, y) => x - y)
          med.push((a[R / 2 - 1] + a[R / 2]) / 2)
        }
        cx.strokeStyle = '#f5a623'
        cx.lineWidth = 3
        cx.beginPath()
        med.forEach((p, step) => step ? cx.lineTo(X(step), Y(p)) : cx.moveTo(X(step), Y(p)))
        cx.stroke()
        cx.fillStyle = '#9aa1ad'
        cx.font = '12px sans-serif'
        cx.fillText('p=1', 10, 18)
        cx.fillText('0', 24, 260)
        cx.fillText('步数 →', 700, 278)
        const ok = reached.filter((x) => x >= 0)
        const medT = median(ok)
        const firstsOk = firsts.filter((x) => x >= 0)
        const medFirst = median(firstsOk)
        const pZero = Math.pow(1 - p0, G)
        const escape = 1 / (1 - Math.pow(1 - p0, G))
        el('out').innerHTML = `起点：每步整批全错的概率（解析）<b>${(pZero * 100).toFixed(1)}%</b>｜首次采到成功的期望步数（解析）<b>${escape.toFixed(1)}</b> ≈ 1/(G·p₀)=${(1 / (G * p0)).toFixed(1)}<br>
 模拟：首次采到成功的中位步数 <b>${medFirst === null ? '超过 ' + T + '（多数未到达）' : medFirst}</b>｜达到 p&gt;0.5 的中位步数 <b>${medT === null ? '超过 ' + T + '（多数未到达）' : medT}</b>（${ok.length}/${R} 条到达）｜全程整批全错步占比 <b>${(100 * zero / (R * T)).toFixed(0)}%</b>
 <br><span class="rlw-exp-small">整批全错时不更新；只要采到至少一个成功，更新方向就把 p 往上推。p₀ 很小时，原地等待是几何分布；增大 G 或用 SFT 把 p₀ 抬高，才会缩短这段等待。</span>`
      }

      el('run').addEventListener('click', sim)
      for (const name of ['lp', 'group', 'eta']) el(name).addEventListener('input', sim)
      sim()
      return () => {
        host.innerHTML = ''
      }
    }

    /* ---------- 实验观测窗（第一章 I1–I3） ---------- */
    const LAB_I1_ITEMS = [
      { mark: '①', label: '数据里的回答', sub: '沿负梯度迭代最小化损失', p: 0.30, tone: 'data' },
      { mark: '②', label: '同义改写', sub: '好，不在数据里，像①', p: 0.25, tone: 'good' },
      { mark: '③', label: '下山类比', sub: '好，反直觉，不在数据里', p: 0.05, tone: 'good' },
      { mark: '④', label: '反向说法', sub: '错，像①', p: 0.15, tone: 'bad' },
      { mark: '⑤', label: '胡言乱语', sub: '错，不在数据里', p: 0.05, tone: 'bad' },
      { mark: '⑥', label: '离题回答', sub: '错，不在数据里', p: 0.20, tone: 'bad' },
    ]

    const LAB_META = {
      i1: {
        code: 'I1',
        instrument: '质量谱仪',
        instrumentEn: 'MASS SPECTROMETER',
        title: '损失对质量是盲的',
        belief: '好答案的概率，会因为“它好”而上升。',
        stageHead: '质量谱仪 / MASS SPECTROMETER',
        stageNote: '表格式 · 6 个候选',
        sideHead: '读数与旋钮',
        sideNote: 'READOUT',
        stamp: '预测锁 · 约 2 分钟',
        prediction: {
          question: '训练 50 步后，③（好、反直觉、不在数据里）的概率会……',
          options: [
            { id: 'up', label: '上升' },
            { id: 'down', label: '下降' },
            { id: 'flat', label: '几乎不变' },
          ],
        },
      },
      i2: {
        code: 'I2',
        instrument: '先验场',
        instrumentEn: 'PRIOR FIELD',
        title: '点、核与先验如何决定分布',
        belief: '示范点都在左块，质量也会自己流向右块的好答案。',
        stageHead: '策略场 / POLICY FIELD',
        stageNote: '40×40 格 · 白线 = G',
        sideHead: '读数与旋钮',
        sideNote: 'READOUT',
        stamp: '预测锁 · 约 3 分钟',
        prediction: {
          question: '3 个示范点都在左块，训练后右块 C 的可达质量会……',
          options: [
            { id: 'up', label: '上升' },
            { id: 'down', label: '下降' },
            { id: 'flat', label: '几乎不变' },
          ],
        },
      },
      i3: {
        code: 'I3',
        instrument: '误差雪崩',
        instrumentEn: 'ERROR CASCADE',
        title: '走出数据分布之后',
        belief: '误差随长度只是线性累加。',
        stageHead: '复合误差 / ROLLOUTS',
        stageNote: '每行一条生成轨迹',
        sideHead: '读数与旋钮',
        sideNote: 'READOUT',
        stamp: '预测锁 · 约 2 分钟',
        prediction: {
          question: '长度 T 翻倍，累计代价大约翻几倍？',
          options: [
            { id: 'x1', label: '≈1 倍' },
            { id: 'x2', label: '≈2 倍' },
            { id: 'x4', label: '≈4 倍' },
            { id: 'x8', label: '≈8 倍' },
          ],
        },
      },
    }

    function ensureLabWindowStyles() {
      const css = `
        .rlw-lab-window, .rlw-lab-window *, dialog.rlw-lab-dialog, dialog.rlw-lab-dialog * { box-sizing: border-box; }
        .rlw-experiment.rlw-experiment-lab {
          margin: 20px 0 28px;
          padding: 0;
          border: 0;
          border-radius: 0;
          background: transparent;
        }
        .rlw-experiment.rlw-experiment-lab:empty { display: none; }
        .rlw-lab-window { position: relative; margin: 0; }
        .rlw-lab-frame {
          position: relative;
          padding: 8px;
          border-radius: 22px;
          background:
            radial-gradient(120% 140% at 0% 0%, rgba(125,227,212,.16), transparent 36%),
            linear-gradient(145deg, #1a3037 0%, #0b161d 42%, #172a31 100%);
          box-shadow:
            0 26px 48px -32px rgba(10, 22, 22, .8),
            0 2px 0 rgba(255,255,255,.06),
            inset 0 0 0 1px rgba(185, 230, 221, .16),
            inset 0 1px 0 rgba(255,255,255,.16);
        }
        .rlw-lab-frame::before {
          content: "";
          position: absolute;
          inset: 4px;
          border-radius: 18px;
          border: 1px solid rgba(214, 180, 120, .16);
          pointer-events: none;
        }
        .rlw-lab-frame::after {
          content: "";
          position: absolute;
          inset: 0;
          border-radius: 22px;
          pointer-events: none;
          background:
            radial-gradient(circle at 15px 15px, rgba(255,255,255,.35) 0 1.5px, transparent 1.6px),
            radial-gradient(circle at calc(100% - 15px) 15px, rgba(255,255,255,.28) 0 1.5px, transparent 1.6px),
            radial-gradient(circle at 15px calc(100% - 15px), rgba(255,255,255,.24) 0 1.5px, transparent 1.6px),
            radial-gradient(circle at calc(100% - 15px) calc(100% - 15px), rgba(255,255,255,.3) 0 1.5px, transparent 1.6px);
        }
        .rlw-lab-glass { position: relative; overflow: hidden; border-radius: 15px; background: radial-gradient(120% 120% at 20% 0%, #0d2935 0%, #050c13 62%, #03070c 100%); color: #dcece9; }
        .rlw-lab-bar { display: flex; align-items: center; justify-content: space-between; gap: 10px; padding: 9px 14px; border-bottom: 1px solid rgba(125,227,212,.14); font: 600 10.5px/1.2 var(--rp-mono, ui-monospace, monospace); letter-spacing: .12em; text-transform: uppercase; color: #8ed7cf; }
        .rlw-lab-bar-left, .rlw-lab-bar-right { display: inline-flex; align-items: center; gap: 8px; min-width: 0; }
        .rlw-lab-led { width: 6px; height: 6px; flex: none; border-radius: 50%; background: #8ef0c8; box-shadow: 0 0 10px rgba(142,240,200,.9); animation: rlw-lab-blink 2.6s ease-in-out infinite; }
        .rlw-lab-mode { color: #6f9298; font-weight: 500; letter-spacing: .08em; }
        .rlw-lab-state-text { color: #f0c27d; font-weight: 500; letter-spacing: .06em; }
        .rlw-lab-viewport { position: relative; aspect-ratio: 16 / 6.4; overflow: hidden; background: #040b12; }
        .rlw-lab-peek { position: absolute; inset: 0; display: block; width: 100%; height: 100%; }
        .rlw-lab-viewport::before {
          content: "";
          position: absolute; left: 0; right: 0; top: -2px; height: 1px; z-index: 2;
          background: linear-gradient(90deg, transparent, rgba(125,227,212,.5), transparent);
          animation: rlw-lab-scan 5.6s linear infinite;
          pointer-events: none;
        }
        .rlw-lab-viewport::after {
          content: "";
          position: absolute; inset: 0; z-index: 2; pointer-events: none;
          background:
            linear-gradient(115deg, rgba(255,255,255,.075) 0%, rgba(255,255,255,0) 28%),
            radial-gradient(120% 120% at 50% 120%, rgba(0,0,0,.5), transparent 55%);
        }
        .rlw-lab-veil { position: absolute; inset: 0; z-index: 1; pointer-events: none; background: linear-gradient(90deg, rgba(3,9,15,.94) 0%, rgba(3,9,15,.68) 38%, rgba(3,9,15,.08) 72%), linear-gradient(0deg, rgba(3,9,15,.72), transparent 60%); }
        .rlw-lab-caption { position: absolute; left: clamp(16px, 3vw, 26px); bottom: clamp(14px, 2.4vw, 22px); z-index: 3; max-width: min(56%, 420px); }
        .rlw-lab-eyebrow { margin-bottom: 6px; font: 600 10px/1.3 var(--rp-mono, ui-monospace, monospace); letter-spacing: .16em; text-transform: uppercase; color: #7de3d4; }
        .rlw-lab-caption h3 { margin: 0 0 8px; font: 600 clamp(19px, 2.1vw, 26px)/1.28 var(--rp-serif, Georgia, serif); color: #f2faf7; letter-spacing: .01em; }
        .rlw-reading .rlw-experiment.rlw-experiment-lab .rlw-lab-caption h3 { margin: 0 0 8px; font: 600 clamp(19px, 2.1vw, 26px)/1.28 var(--rp-serif, Georgia, serif); color: #f2faf7; letter-spacing: .01em; }
        .rlw-lab-caption p { margin: 0; color: #a9c3c2; font-size: 12.5px; line-height: 1.65; }
        .rlw-lab-quote { display: inline-block; margin-right: 6px; padding: 1px 6px; border: 1px solid rgba(240,180,94,.35); border-radius: 999px; color: #f0c27d; font: 600 9.5px/1.4 var(--rp-mono, ui-monospace, monospace); letter-spacing: .06em; vertical-align: 1px; white-space: nowrap; }
        .rlw-lab-console { display: grid; gap: 10px; padding: 12px 14px 14px; }
        .rlw-lab-predict { display: grid; gap: 6px; }
        .rlw-lab-predict-q { color: #b9cfcd; font-size: 12.5px; line-height: 1.55; }
        .rlw-lab-chips { display: flex; flex-wrap: wrap; gap: 6px; }
        .rlw-lab-chip { appearance: none; border: 1px solid rgba(125,227,212,.2); border-radius: 999px; background: rgba(125,227,212,.045); color: #b9d4d2; padding: 5px 11px; font: 500 12px/1.3 var(--rp-sans, sans-serif); cursor: pointer; transition: border-color .16s, background .16s, color .16s, transform .16s; }
        .rlw-lab-chip:hover { border-color: rgba(125,227,212,.5); color: #e9fffb; transform: translateY(-1px); }
        .rlw-lab-chip[aria-pressed="true"] { border-color: #7de3d4; background: rgba(125,227,212,.16); color: #effffc; box-shadow: 0 0 0 3px rgba(125,227,212,.07); }
        .rlw-lab-actions { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 8px 12px; }
        .rlw-lab-stamp { color: #6f9298; font: 500 10.5px/1.4 var(--rp-mono, ui-monospace, monospace); letter-spacing: .06em; }
        .rlw-lab-enter { appearance: none; display: inline-flex; align-items: center; gap: 8px; border: 1px solid rgba(125,227,212,.5); border-radius: 999px; padding: 9px 16px; background: linear-gradient(120deg, rgba(125,227,212,.2), rgba(125,227,212,.06)); color: #e9fffb; font: 600 13px/1.2 var(--rp-sans, sans-serif); cursor: pointer; transition: transform .18s, background .18s, border-color .18s; }
        .rlw-lab-enter:hover { transform: translateY(-1px); border-color: #a7f2e8; background: linear-gradient(120deg, rgba(125,227,212,.3), rgba(125,227,212,.1)); }
        .rlw-lab-enter:active { transform: translateY(0); }
        .rlw-lab-enter .rlw-lab-arrow { display: inline-block; font-family: var(--rp-mono, ui-monospace, monospace); transition: transform .18s; }
        .rlw-lab-enter:hover .rlw-lab-arrow { transform: translate(2px, -2px); }
        .rlw-lab-window button:focus-visible, .rlw-lab-dialog button:focus-visible, .rlw-lab-dialog input:focus-visible { outline: 2px solid #9ff2e6; outline-offset: 2px; }

        dialog.rlw-lab-dialog { position: fixed; inset: 0; z-index: 80; width: 100vw; height: 100vh; max-width: none; max-height: none; margin: 0; padding: 0; border: 0; overflow: hidden; background: transparent; color: #dcece9; --rp-sans: "Inter", "Noto Sans CJK SC", "PingFang SC", "Microsoft YaHei", system-ui, sans-serif; --rp-serif: "Noto Serif CJK SC", "Source Han Serif SC", "Songti SC", Georgia, serif; --rp-mono: "JetBrains Mono", ui-monospace, "Cascadia Code", monospace; }
        dialog.rlw-lab-dialog::backdrop { background: rgba(2, 6, 10, .9); }
        dialog.rlw-lab-dialog[open] { display: block; animation: rlw-lab-dialog-in .34s cubic-bezier(.2,.7,.2,1); }
        .rlw-lab-dialog .rlw-lab-shell { position: relative; display: flex; flex-direction: column; gap: 14px; width: 100%; height: 100%; padding: clamp(14px, 2.2vw, 28px); overflow: auto; overscroll-behavior: contain; background: radial-gradient(120% 110% at 50% 0%, #0d2632 0%, #061018 48%, #03070c 100%); font-family: var(--rp-sans, sans-serif); }
        .rlw-lab-shell::before { content: ""; position: absolute; inset: 0; pointer-events: none; background-image: linear-gradient(rgba(125,227,212,.04) 1px, transparent 1px), linear-gradient(90deg, rgba(125,227,212,.04) 1px, transparent 1px), radial-gradient(circle at 18% 12%, rgba(125,227,212,.11), transparent 34%), radial-gradient(circle at 82% 80%, rgba(143,168,255,.07), transparent 36%); background-size: 46px 46px, 46px 46px, auto, auto; mask-image: radial-gradient(95% 95% at 50% 35%, #000 45%, transparent 100%); }
        .rlw-lab-head { position: relative; z-index: 1; display: flex; flex-wrap: wrap; align-items: flex-end; justify-content: space-between; gap: 12px 20px; }
        .rlw-lab-heading { min-width: 0; }
        .rlw-lab-heading .rlw-lab-eyebrow { margin-bottom: 7px; }
        .rlw-lab-heading h2 { margin: 0; color: #f4fbf9; font: 600 clamp(22px, 2.5vw, 34px)/1.22 var(--rp-serif, Georgia, serif); letter-spacing: .01em; }
        .rlw-lab-head-right { display: flex; flex-wrap: wrap; align-items: center; justify-content: flex-end; gap: 8px; }
        .rlw-lab-prediction { display: inline-flex; align-items: center; gap: 6px; padding: 6px 11px; border: 1px solid rgba(240,180,94,.28); border-radius: 999px; color: #f0cf9d; background: rgba(240,180,94,.06); font: 500 11px/1.3 var(--rp-mono, ui-monospace, monospace); }
        .rlw-lab-prediction.is-empty { border-color: rgba(125,227,212,.16); color: #7f9ea1; background: rgba(125,227,212,.03); }
        .rlw-lab-close { appearance: none; border: 1px solid rgba(125,227,212,.28); border-radius: 999px; background: rgba(125,227,212,.05); color: #c9e7e3; padding: 7px 13px; font: 500 12px/1.2 inherit; cursor: pointer; transition: border-color .16s, background .16s, color .16s; }
        .rlw-lab-close:hover { border-color: rgba(125,227,212,.65); background: rgba(125,227,212,.13); color: #f2fffd; }
        .rlw-lab-grid { position: relative; z-index: 1; display: grid; grid-template-columns: minmax(0, 1.35fr) minmax(300px, .75fr); gap: 14px; align-items: start; min-height: 0; }
        .rlw-lab-panel { position: relative; min-width: 0; border: 1px solid rgba(125,227,212,.16); border-radius: 16px; background: linear-gradient(160deg, rgba(9,27,37,.92), rgba(4,11,17,.94)); box-shadow: inset 0 1px 0 rgba(255,255,255,.05), 0 30px 70px -50px #000; overflow: hidden; }
        .rlw-lab-panel-head { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 6px 12px; padding: 10px 14px; border-bottom: 1px solid rgba(125,227,212,.12); color: #84b9b5; font: 600 10px/1.4 var(--rp-mono, ui-monospace, monospace); letter-spacing: .11em; text-transform: uppercase; }
        .rlw-lab-panel-head span:last-child { color: #688a8f; font-weight: 500; letter-spacing: .04em; }
        .rlw-lab-panel-body { padding: 14px; }
        .rlw-lab-stage .rlw-lab-panel-body { padding: 12px; }
        .rlw-lab-side .rlw-lab-panel-body { display: grid; gap: 12px; }
        .rlw-lab-panel canvas { display: block; }
        .rlw-lab-canvas-wrap { position: relative; overflow: hidden; border: 1px solid rgba(125,227,212,.12); border-radius: 12px; background: #040a11; }
        .rlw-lab-canvas-wrap canvas { width: 100%; height: auto; }
        .rlw-lab-canvas-wrap::after { content: ""; position: absolute; left: 0; right: 0; top: 0; height: 1px; background: linear-gradient(90deg, transparent, rgba(125,227,212,.35), transparent); animation: rlw-lab-scan 5.6s linear infinite; pointer-events: none; }
        .rlw-lab-metrics { display: grid; grid-template-columns: 1fr; gap: 8px; }
        .rlw-lab-metric { padding: 10px 11px; border: 1px solid rgba(125,227,212,.12); border-radius: 12px; background: rgba(5,18,26,.78); }
        .rlw-lab-metric span { display: block; margin-bottom: 4px; color: #7e9ba0; font: 500 10px/1.4 var(--rp-mono, ui-monospace, monospace); letter-spacing: .08em; }
        .rlw-lab-metric b { display: block; color: #eafffb; font: 600 22px/1.1 var(--rp-mono, ui-monospace, monospace); font-variant-numeric: tabular-nums; }
        .rlw-lab-metric small { display: block; margin-top: 4px; color: #7e9ba0; font-size: 10.5px; line-height: 1.45; }
        .rlw-lab-metric[data-tone="good"] b { color: #8fe39b; }
        .rlw-lab-metric[data-tone="data"] b { color: #8be8dd; }
        .rlw-lab-metric[data-tone="bad"] b { color: #ff9c9c; }
        .rlw-lab-metric[data-tone="warn"] b { color: #f0c27d; }
        .rlw-lab-massbar { display: flex; height: 9px; overflow: hidden; border-radius: 999px; background: rgba(255,255,255,.06); }
        .rlw-lab-massbar i { display: block; height: 100%; min-width: 0; transition: width .25s ease; }
        .rlw-lab-masslegend { display: flex; flex-wrap: wrap; gap: 4px 12px; margin-top: 7px; color: #7e9ba0; font-size: 10.5px; line-height: 1.5; }
        .rlw-lab-masslegend i { display: inline-block; width: 6px; height: 6px; margin-right: 5px; border-radius: 50%; vertical-align: 1px; }
        .rlw-lab-controls { display: grid; gap: 10px; }
        .rlw-lab-control { display: grid; gap: 4px; }
        .rlw-lab-control > label { display: flex; justify-content: space-between; gap: 10px; color: #b6cdcb; font-size: 12px; line-height: 1.45; }
        .rlw-lab-control > label b { color: #eafffb; font: 600 12px var(--rp-mono, ui-monospace, monospace); }
        .rlw-lab-dialog input[type="range"] { -webkit-appearance: none; appearance: none; width: 100%; height: 18px; margin: 0; background: transparent; cursor: pointer; }
        .rlw-lab-dialog input[type="range"]::-webkit-slider-runnable-track { height: 3px; border-radius: 999px; background: linear-gradient(90deg, rgba(125,227,212,.8), rgba(125,227,212,.17)); }
        .rlw-lab-dialog input[type="range"]::-webkit-slider-thumb { -webkit-appearance: none; width: 14px; height: 14px; margin-top: -5.5px; border: 2px solid #7de3d4; border-radius: 50%; background: #eafffb; box-shadow: 0 0 0 3px rgba(125,227,212,.1); }
        .rlw-lab-dialog input[type="range"]::-moz-range-track { height: 3px; border-radius: 999px; background: linear-gradient(90deg, rgba(125,227,212,.8), rgba(125,227,212,.17)); }
        .rlw-lab-dialog input[type="range"]::-moz-range-thumb { width: 11px; height: 11px; border: 2px solid #7de3d4; border-radius: 50%; background: #eafffb; }
        .rlw-lab-btnrow { display: flex; flex-wrap: wrap; gap: 6px; }
        .rlw-lab-btn { appearance: none; border: 1px solid rgba(125,227,212,.26); border-radius: 10px; background: rgba(125,227,212,.055); color: #d9f5f1; padding: 8px 11px; font: 500 12px/1.25 var(--rp-sans, sans-serif); cursor: pointer; transition: border-color .16s, background .16s, color .16s, transform .16s; }
        .rlw-lab-btn:hover { border-color: rgba(125,227,212,.6); background: rgba(125,227,212,.13); color: #f2fffd; }
        .rlw-lab-btn:active { transform: translateY(1px); }
        .rlw-lab-btn[aria-pressed="true"] { border-color: #7de3d4; background: rgba(125,227,212,.22); color: #f4fffd; }
        .rlw-lab-btn.ghost { border-color: rgba(125,227,212,.13); background: transparent; color: #9db9b8; }
        .rlw-lab-btn.tiny { padding: 5px 9px; font-size: 11px; border-radius: 8px; }
        .rlw-lab-hint { padding: 10px 12px; border-left: 2px solid rgba(240,180,94,.55); border-radius: 0 10px 10px 0; background: rgba(240,180,94,.055); color: #c2d3d1; font-size: 12px; line-height: 1.65; }
        .rlw-lab-prednote { color: #8ea9aa; font-size: 11.5px; line-height: 1.6; }
        .rlw-lab-note { color: #799698; font-size: 11px; line-height: 1.6; }
        .rlw-lab-footer { position: relative; z-index: 1; display: flex; flex-wrap: wrap; justify-content: space-between; gap: 6px 16px; margin-top: auto; padding-top: 2px; color: #688a8f; font: 500 10.5px/1.5 var(--rp-mono, ui-monospace, monospace); letter-spacing: .04em; }
        .rlw-lab-shell > * { flex: 0 0 auto; }
        .rlw-lab-readline { display: flex; flex-wrap: wrap; gap: 6px 16px; margin-bottom: 8px; color: #8ea9aa; font: 500 11px/1.5 var(--rp-mono, ui-monospace, monospace); }
        .rlw-lab-readline b { color: #eafffb; font-weight: 600; }
        .rlw-lab-legend { display: flex; flex-wrap: wrap; gap: 4px 12px; margin-top: 8px; color: #86a4a6; font-size: 11px; line-height: 1.5; }
        .rlw-lab-legend i { display: inline-block; width: 7px; height: 7px; margin-right: 5px; border-radius: 2px; vertical-align: 0; }
        .rlw-lab-spectrum { display: grid; gap: 7px; }
        .rlw-lab-channel { display: grid; grid-template-columns: 24px minmax(132px, 1.4fr) minmax(120px, 2fr) 58px 54px 66px; align-items: center; gap: 8px; padding: 7px 8px; border: 1px solid transparent; border-radius: 10px; transition: border-color .2s, background .2s; }
        .rlw-lab-channel.is-coupled { border-color: rgba(240,180,94,.28); background: rgba(240,180,94,.045); }
        .rlw-lab-channel-idx { color: #86a4a6; font: 600 12px/1 var(--rp-mono, ui-monospace, monospace); text-align: center; }
        .rlw-lab-channel-label { color: #c6d8d6; font-size: 11.5px; line-height: 1.4; }
        .rlw-lab-channel-label small { display: block; color: #7e9ba0; font-size: 10px; line-height: 1.4; }
        .rlw-lab-channel-track { position: relative; height: 12px; overflow: hidden; border-radius: 999px; background: rgba(255,255,255,.055); box-shadow: inset 0 1px 2px rgba(0,0,0,.35); }
        .rlw-lab-channel-track i { display: block; height: 100%; width: 0%; border-radius: inherit; background: #7de3d4; transition: width .26s cubic-bezier(.2,.7,.2,1); box-shadow: 0 0 12px rgba(125,227,212,.28); }
        .rlw-lab-channel[data-tone="good"] .rlw-lab-channel-track i { background: #8fe39b; box-shadow: 0 0 12px rgba(143,227,155,.25); }
        .rlw-lab-channel[data-tone="bad"] .rlw-lab-channel-track i { background: #ff8f8f; box-shadow: 0 0 12px rgba(255,143,143,.22); }
        .rlw-lab-channel-pct { color: #eafffb; font: 600 12px/1.2 var(--rp-mono, ui-monospace, monospace); font-variant-numeric: tabular-nums; text-align: right; }
        .rlw-lab-channel-ratio, .rlw-lab-channel-grad { color: #7e9ba0; font: 500 10.5px/1.2 var(--rp-mono, ui-monospace, monospace); font-variant-numeric: tabular-nums; text-align: right; }
        .rlw-lab-channel[data-tone="data"] .rlw-lab-channel-pct { color: #8be8dd; }
        .rlw-lab-channel[data-tone="good"] .rlw-lab-channel-pct { color: #9ff0a9; }
        .rlw-lab-channel[data-tone="bad"] .rlw-lab-channel-pct { color: #ffb2b2; }
        .rlw-lab-coupling { padding: 10px 12px; border: 1px solid rgba(125,227,212,.12); border-radius: 12px; background: rgba(5,18,26,.72); }
        .rlw-lab-coupling-head { display: flex; justify-content: space-between; gap: 10px; margin-bottom: 4px; color: #86a4a6; font: 500 10.5px/1.4 var(--rp-mono, ui-monospace, monospace); letter-spacing: .06em; }
        .rlw-lab-coupling svg { display: block; width: 100%; height: auto; overflow: visible; }
        .rlw-lab-coupling text { font-family: var(--rp-mono, ui-monospace, monospace); fill: #a9c4c4; }
        .rlw-lab-coupling .rlw-lab-node circle { fill: #0b2531; stroke: rgba(125,227,212,.5); stroke-width: 1.2; }
        .rlw-lab-coupling .rlw-lab-node[data-node="data"] circle { stroke: #7de3d4; }
        .rlw-lab-coupling .rlw-lab-node[data-node="good"] circle { stroke: #8fe39b; }
        .rlw-lab-coupling .rlw-lab-node[data-node="bad"] circle { stroke: #ff8f8f; }
        .rlw-lab-coupling .rlw-lab-node text { fill: #eafffb; font-size: 12px; text-anchor: middle; dominant-baseline: central; }
        .rlw-lab-coupling .rlw-lab-node-label { fill: #7e9ba0; font-size: 9px; text-anchor: middle; }
        .rlw-lab-coupling .rlw-lab-edge { stroke: #f0b45e; stroke-width: 1.4; stroke-dasharray: 4 4; }
        .rlw-lab-field { position: relative; max-width: min(680px, 64vh); margin: 0 auto; }
        .rlw-lab-field canvas { width: 100%; height: auto; border-radius: 12px; border: 1px solid rgba(125,227,212,.14); background: #040b12; cursor: crosshair; }
        .rlw-lab-field-caption { display: flex; flex-wrap: wrap; justify-content: space-between; gap: 4px 12px; margin-top: 8px; color: #7e9ba0; font-size: 11px; line-height: 1.5; }
        .rlw-lab-field-caption b { color: #c6d8d6; font-weight: 500; }
        .rlw-lab-trace { display: grid; gap: 6px; }
        .rlw-lab-trace-head { display: flex; flex-wrap: wrap; justify-content: space-between; gap: 4px 8px; color: #7e9ba0; font: 500 10px/1.4 var(--rp-mono, ui-monospace, monospace); letter-spacing: .05em; }
        .rlw-lab-stack { display: grid; gap: 10px; }
        .rlw-lab-big { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px; }
        .rlw-lab-big .rlw-lab-metric b { font-size: 19px; }
        .rlw-lab-statline { display: flex; flex-wrap: wrap; gap: 4px 14px; color: #7e9ba0; font-size: 11px; line-height: 1.5; }
        .rlw-lab-statline b { color: #dff8f4; font: 600 11px var(--rp-mono, ui-monospace, monospace); }
        @keyframes rlw-lab-blink { 0%, 100% { opacity: .45; } 50% { opacity: 1; } }
        @keyframes rlw-lab-scan { 0% { top: 0; opacity: 0; } 9% { opacity: .85; } 91% { opacity: .85; } 100% { top: 100%; opacity: 0; } }
        @keyframes rlw-lab-dialog-in { from { opacity: 0; transform: translateY(10px) scale(.985); } to { opacity: 1; transform: translateY(0) scale(1); } }
        @media (max-width: 980px) {
          .rlw-lab-grid { grid-template-columns: 1fr; }
          .rlw-lab-metrics { grid-template-columns: repeat(3, minmax(0, 1fr)); }
        }
        @media (max-width: 720px) {
          .rlw-lab-caption { max-width: 70%; }
          .rlw-lab-channel { grid-template-columns: 22px minmax(88px, 1fr) minmax(80px, 1.3fr) 56px; }
          .rlw-lab-channel-ratio, .rlw-lab-channel-grad { display: none; }
          .rlw-lab-metrics { grid-template-columns: 1fr; }
          .rlw-lab-panel-body { padding: 11px; }
        }
        @media (max-width: 520px) {
          .rlw-lab-frame { padding: 6px; border-radius: 18px; }
          .rlw-lab-caption { left: 14px; bottom: 12px; max-width: calc(100% - 28px); }
          .rlw-lab-window .rlw-lab-peek { opacity: .24; }
          .rlw-lab-window .rlw-lab-veil { background: linear-gradient(0deg, rgba(3,9,15,.92), rgba(3,9,15,.7)); }
          .rlw-lab-caption h3 { font-size: 19px; }
          .rlw-lab-caption p { font-size: 11.5px; }
          .rlw-lab-big { grid-template-columns: 1fr; }
        }
        @media (prefers-reduced-motion: reduce) {
          .rlw-lab-led, .rlw-lab-viewport::before, .rlw-lab-canvas-wrap::after, .rlw-lab-chip, .rlw-lab-enter, .rlw-lab-btn { animation: none !important; transition: none !important; }
          dialog.rlw-lab-dialog[open] { animation: none; }
        }

        /* D · 黑场电光蓝：观测窗 + 全屏实验舱 */
        .rlw-lab-window { margin: 0; }
        .rlw-lab-frame { padding: 0; border: 2px solid var(--d-ink); border-radius: 0; background: var(--d-ink); box-shadow: 5px 5px 0 var(--d-blue); }
        .rlw-lab-frame::before, .rlw-lab-frame::after { display: none; }
        .rlw-lab-glass { border-radius: 0; background: var(--d-ink); color: #fff; }
        .rlw-lab-bar { padding: 10px 14px; border-bottom: 1px solid #2a2e37; color: var(--d-tint); font: 700 9.5px/1.2 var(--d-mono); letter-spacing: .07em; }
        .rlw-lab-led { width: 6px; height: 6px; border-radius: 0; background: var(--d-electric); box-shadow: none; animation: none; }
        .rlw-lab-mode { color: var(--d-sky); }
        .rlw-lab-state-text { color: #fff; }
        .rlw-lab-viewport { background: #000; }
        .rlw-lab-viewport::before, .rlw-lab-viewport::after { display: none; }
        .rlw-lab-veil { background: linear-gradient(90deg, rgba(15,17,21,.94) 0%, rgba(15,17,21,.68) 38%, rgba(15,17,21,.08) 72%), linear-gradient(0deg, rgba(15,17,21,.72), transparent 60%); }
        .rlw-lab-peek { filter: hue-rotate(55deg) saturate(1.05); }
        .rlw-lab-eyebrow { color: var(--d-tint); font-family: var(--d-mono); font-size: 9.5px; font-weight: 700; letter-spacing: .08em; }
        .rlw-lab-caption h3,
        .rlw-reading .rlw-experiment.rlw-experiment-lab .rlw-lab-caption h3 { margin: 0 0 8px; color: #fff; font-family: var(--d-sans); font-size: 18px; font-weight: 800; line-height: 1.28; letter-spacing: -.02em; }
        .rlw-lab-caption p { color: #d2d2d2; font-size: 11.5px; line-height: 1.65; }
        .rlw-lab-quote { border: 1px solid var(--d-tint); border-radius: 0; background: transparent; color: var(--d-tint); font-family: var(--d-mono); font-size: 9.5px; font-weight: 700; letter-spacing: .06em; }
        .rlw-lab-console { gap: 10px; padding: 12px 14px 14px; }
        .rlw-lab-predict-q { color: #d2d2d2; font-size: 11.5px; line-height: 1.55; }
        .rlw-lab-chip { appearance: none; border: 1.5px solid var(--d-tint); border-radius: 0; background: transparent; color: var(--d-tint); padding: 6px 10px; font: 600 11px/1.3 var(--d-sans); cursor: pointer; transition: background .1s ease, color .1s ease; }
        .rlw-lab-chip:hover { border-color: #fff; background: rgba(219,231,255,.12); color: #fff; transform: none; }
        .rlw-lab-chip[aria-pressed="true"] { border-color: var(--d-tint); background: var(--d-tint); color: var(--d-ink); box-shadow: none; }
        .rlw-lab-stamp { color: #9aa1ad; font-family: var(--d-mono); font-size: 9.5px; letter-spacing: .06em; }
        .rlw-lab-enter { appearance: none; display: inline-flex; align-items: center; gap: 8px; height: 30px; padding: 0 10px; border: 1.5px solid var(--d-ink); border-radius: 0; background: var(--d-tint); color: var(--d-ink); font: 800 11px/1.2 var(--d-sans); box-shadow: 3px 3px 0 #fff; cursor: pointer; transition: transform .1s ease, box-shadow .1s ease, background .1s ease; }
        .rlw-lab-enter:hover { border-color: var(--d-ink); background: #f5f8ff; color: var(--d-ink); transform: none; }
        .rlw-lab-enter:active { transform: translate(2px, 2px); box-shadow: none; }
        .rlw-lab-enter:hover .rlw-lab-arrow { transform: none; }
        .rlw-lab-window button:focus-visible, .rlw-lab-dialog button:focus-visible, .rlw-lab-dialog input:focus-visible { outline: 2px solid var(--d-blue); outline-offset: 2px; }
        dialog.rlw-lab-dialog { --d-ink:#0f1115; --d-tint:#dbe7ff; --d-primary:#3562d8; --d-primary-deep:#2c50bb; --d-blue:#4176e6; --d-electric:#5f85ff; --d-sky:#a9c2ff; --d-sans:-apple-system,BlinkMacSystemFont,"Segoe UI","PingFang SC","Hiragino Sans GB","Microsoft YaHei","Helvetica Neue",Helvetica,Arial,sans-serif; --d-mono:"DejaVu Sans Mono",ui-monospace,"SF Mono",Menlo,Consolas,monospace; --rp-sans:var(--d-sans); --rp-serif:var(--d-sans); --rp-mono:var(--d-mono); color: #fff; }
        dialog.rlw-lab-dialog::backdrop { background: rgba(15,17,21,.92); }
        dialog.rlw-lab-dialog[open] { animation: none; }
        .rlw-lab-dialog .rlw-lab-shell { background: var(--d-ink); color: #fff; }
        .rlw-lab-shell::before { display: none; }
        .rlw-lab-heading h2 { color: #fff; font-family: var(--d-sans); font-size: clamp(22px, 2.5vw, 34px); font-weight: 850; letter-spacing: -.03em; }
        .rlw-lab-prediction { border: 1.5px solid var(--d-tint); border-radius: 0; background: transparent; color: var(--d-tint); font-family: var(--d-mono); font-size: 10px; }
        .rlw-lab-prediction.is-empty { border-color: #3a3f4a; background: transparent; color: #9aa1ad; }
        .rlw-lab-close { border: 1.5px solid var(--d-tint); border-radius: 0; background: transparent; color: var(--d-tint); padding: 8px 12px; font: 700 11px/1.2 var(--d-sans); cursor: pointer; }
        .rlw-lab-close:hover { background: var(--d-tint); color: var(--d-ink); border-color: var(--d-tint); }
        .rlw-lab-panel { border: 1.5px solid #3a3f4a; border-radius: 0; background: var(--d-ink); box-shadow: none; }
        .rlw-lab-panel-head { padding: 10px 14px; border-bottom: 1px solid #2a2e37; color: var(--d-tint); font-family: var(--d-mono); font-size: 9.5px; font-weight: 700; letter-spacing: .07em; }
        .rlw-lab-panel-head span:last-child { color: #9aa1ad; }
        .rlw-lab-canvas-wrap { border: 1px solid #3a3f4a; border-radius: 0; background: #000; }
        .rlw-lab-canvas-wrap::after { display: none; }
        .rlw-lab-metric { border: 1px solid #3a3f4a; border-radius: 0; background: transparent; }
        .rlw-lab-metric span { color: #9aa1ad; font-family: var(--d-mono); font-size: 9.5px; }
        .rlw-lab-metric b { color: #fff; font-family: var(--d-mono); }
        .rlw-lab-metric small { color: #9aa1ad; }
        .rlw-lab-metric[data-tone="good"] b { color: #fff; }
        .rlw-lab-metric[data-tone="data"] b { color: var(--d-tint); }
        .rlw-lab-metric[data-tone="bad"] b { color: #ffb3ad; }
        .rlw-lab-metric[data-tone="warn"] b { color: var(--d-sky); }
        .rlw-lab-massbar { border-radius: 0; background: #2a2e37; }
        .rlw-lab-masslegend { color: #9aa1ad; }
        .rlw-lab-masslegend i { border-radius: 0; }
        .rlw-lab-control > label { color: #c9d3e4; }
        .rlw-lab-control > label b { color: #fff; font-family: var(--d-mono); }
        .rlw-lab-dialog input[type="range"] { height: 16px; }
        .rlw-lab-dialog input[type="range"]::-webkit-slider-runnable-track { height: 3px; border-radius: 0; background: var(--d-tint); }
        .rlw-lab-dialog input[type="range"]::-webkit-slider-thumb { width: 12px; height: 12px; margin-top: -4.5px; border: 2px solid var(--d-ink); border-radius: 0; background: var(--d-electric); box-shadow: none; }
        .rlw-lab-dialog input[type="range"]::-moz-range-track { height: 3px; border-radius: 0; background: var(--d-tint); }
        .rlw-lab-dialog input[type="range"]::-moz-range-thumb { width: 9px; height: 9px; border: 2px solid var(--d-ink); border-radius: 0; background: var(--d-electric); }
        .rlw-lab-btn { border: 1.5px solid #3a3f4a; border-radius: 0; background: transparent; color: #dbe7ff; padding: 8px 11px; font: 700 11px/1.25 var(--d-sans); }
        .rlw-lab-btn:hover { border-color: var(--d-tint); background: transparent; color: #fff; }
        .rlw-lab-btn[aria-pressed="true"] { border-color: var(--d-primary); background: var(--d-primary); color: #fff; }
        .rlw-lab-btn.ghost { border-color: #2a2e37; background: transparent; color: #9aa1ad; }
        .rlw-lab-btn.tiny { border-radius: 0; }
        .rlw-lab-hint { border-left: 2px solid var(--d-tint); border-radius: 0; background: rgba(219,231,255,.06); color: #c9d3e4; }
        .rlw-lab-prednote, .rlw-lab-note { color: #9aa1ad; }
        .rlw-lab-footer { color: #7e8794; font-family: var(--d-mono); font-size: 9.5px; }
        .rlw-lab-readline { color: #9aa1ad; font-family: var(--d-mono); font-size: 10px; }
        .rlw-lab-readline b { color: #fff; }
        .rlw-lab-legend { color: #9aa1ad; }
        .rlw-lab-legend i { border-radius: 0; }
        .rlw-lab-channel { border-radius: 0; }
        .rlw-lab-channel.is-coupled { border-color: var(--d-tint); background: rgba(219,231,255,.05); }
        .rlw-lab-channel-idx { color: #9aa1ad; font-family: var(--d-mono); }
        .rlw-lab-channel-label { color: #c9d3e4; }
        .rlw-lab-channel-label small { color: #9aa1ad; }
        .rlw-lab-channel-track { border-radius: 0; background: #2a2e37; box-shadow: none; }
        .rlw-lab-channel-track i { border-radius: 0; background: var(--d-electric); box-shadow: none; }
        .rlw-lab-channel[data-tone="good"] .rlw-lab-channel-track i { background: #8fe39b; box-shadow: none; }
        .rlw-lab-channel[data-tone="bad"] .rlw-lab-channel-track i { background: #ff8f8f; box-shadow: none; }
        .rlw-lab-channel-pct { color: #fff; font-family: var(--d-mono); }
        .rlw-lab-channel-ratio, .rlw-lab-channel-grad { color: #9aa1ad; font-family: var(--d-mono); }
        .rlw-lab-channel[data-tone="data"] .rlw-lab-channel-pct { color: var(--d-tint); }
        .rlw-lab-channel[data-tone="good"] .rlw-lab-channel-pct { color: #9ff0a9; }
        .rlw-lab-channel[data-tone="bad"] .rlw-lab-channel-pct { color: #ffb2b2; }
        .rlw-lab-coupling { border: 1px solid #3a3f4a; border-radius: 0; background: transparent; }
        .rlw-lab-coupling-head { color: #9aa1ad; font-family: var(--d-mono); }
        .rlw-lab-coupling text { fill: #c9d3e4; }
        .rlw-lab-coupling .rlw-lab-node circle { fill: var(--d-ink); stroke: var(--d-electric); }
        .rlw-lab-coupling .rlw-lab-node[data-node="data"] circle { stroke: var(--d-tint); }
        .rlw-lab-coupling .rlw-lab-node[data-node="good"] circle { stroke: #8fe39b; }
        .rlw-lab-coupling .rlw-lab-node[data-node="bad"] circle { stroke: #ff9c9c; }
        .rlw-lab-coupling .rlw-lab-edge { stroke: var(--d-tint); }
        .rlw-lab-field canvas { border: 1px solid #3a3f4a; border-radius: 0; background: #000; }
        .rlw-lab-field-caption { color: #9aa1ad; }
        .rlw-lab-field-caption b { color: #c9d3e4; }
        .rlw-lab-trace-head, .rlw-lab-statline { color: #9aa1ad; font-family: var(--d-mono); }
        .rlw-lab-statline b { color: var(--d-tint); }
      `
      let style = document.getElementById('rlw-lab-window-style')
      if (!style) {
        style = document.createElement('style')
        style.id = 'rlw-lab-window-style'
        document.head.appendChild(style)
      }
      style.textContent = css
    }

    function ensureT1LabStyles() {
      ensureLabWindowStyles()
      let style = document.getElementById('rlw-t1-lab-style')
      if (!style) {
        style = document.createElement('style')
        style.id = 'rlw-t1-lab-style'
        document.head.appendChild(style)
      }
      style.textContent = `
        .rlw-t1-launch-body { position: relative; z-index: 1; display: flex; flex-direction: column; justify-content: center; gap: 10px; height: 100%; padding: clamp(16px, 2.4vw, 26px); }
        .rlw-t1-launch-body h3 { margin: 0; color: #fff; font: 800 clamp(20px, 2.3vw, 28px)/1.15 var(--d-sans); letter-spacing: -.03em; }
        .rlw-t1-launch-body p { margin: 0; max-width: 52ch; color: #d2d2d2; font-size: 11.5px; line-height: 1.65; }
        .rlw-t1-split-mini { display: inline-flex; align-items: center; gap: 8px; align-self: flex-start; margin-top: 2px; padding: 6px 9px; border: 1px solid #3a3f4a; background: #0b0d12; color: var(--d-tint); font: 700 9.5px/1.2 var(--d-mono); letter-spacing: .06em; }
        .rlw-t1-split-mini i { color: var(--d-electric); font-style: normal; }
        .rlw-t1-shell { overflow: hidden; gap: 10px; }
        .rlw-t1-open { display: inline-flex; align-items: center; gap: 4px; text-decoration: none; }
        .rlw-t1-hint { position: relative; z-index: 1; color: #9aa1ad; font: 500 10px/1.55 var(--d-mono); }
        .rlw-t1-hint code { color: var(--d-tint); font: inherit; }
        .rlw-t1-frame-wrap { position: relative; z-index: 1; flex: 1; min-height: 0; border: 1.5px solid #3a3f4a; background: #0f1115; }
        .rlw-t1-frame { display: block; width: 100%; height: 100%; border: 0; background: #0f1115; }
        .rlw-t1-loading { position: absolute; inset: 0; z-index: 2; display: flex; align-items: center; justify-content: center; padding: 18px; background: #0f1115; color: var(--d-tint); font: 500 11px/1.6 var(--d-mono); text-align: center; }
        .rlw-t1-loading[hidden] { display: none; }
        @media (max-width: 720px) {
          .rlw-t1-launch-body { padding: 16px; }
          .rlw-t1-hint { font-size: 9.5px; }
        }
      `
    }

    function labEsc(value) {
      return String(value == null ? '' : value).replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]))
    }

    function labReducedMotion() {
      return typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches
    }

    function labPct(value, digits = 1) {
      return `${(Number(value) * 100).toFixed(digits)}%`
    }

    function labClamp(value, lo, hi) {
      return Math.max(lo, Math.min(hi, value))
    }

    function labRng(seed) {
      let state = (Number(seed) || 1) >>> 0
      return () => {
        state = (Math.imul(state, 1664525) + 1013904223) >>> 0
        return state / 4294967296
      }
    }

    function labCanvas(canvas, w, h) {
      const dpr = Math.min(2, Math.max(1, window.devicePixelRatio || 1))
      canvas.width = Math.round(w * dpr)
      canvas.height = Math.round(h * dpr)
      const ctx = canvas.getContext('2d')
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      return { ctx, w, h }
    }

    function labBackdrop(ctx, w, h) {
      ctx.clearRect(0, 0, w, h)
      const glow = ctx.createRadialGradient(w * 0.25, h * 0.1, 0, w * 0.25, h * 0.1, Math.max(w, h) * 0.92)
      glow.addColorStop(0, '#0c2a37')
      glow.addColorStop(0.55, '#06131d')
      glow.addColorStop(1, '#03080e')
      ctx.fillStyle = glow
      ctx.fillRect(0, 0, w, h)
      ctx.strokeStyle = 'rgba(125,227,212,.07)'
      ctx.lineWidth = 1
      for (let x = 0; x <= w; x += w / 12) {
        ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke()
      }
      for (let y = 0; y <= h; y += h / 6) {
        ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke()
      }
    }

    function labSoftmax(logits) {
      let max = -Infinity
      for (const value of logits) if (value > max) max = value
      let sum = 0
      const out = logits.map((value) => {
        const exp = Math.exp(value - max)
        sum += exp
        return exp
      })
      return out.map((value) => value / sum)
    }

    function labTag(ctx, text, x, y, color = '#d8f5f0', bg = 'rgba(3,9,15,.74)') {
      ctx.save()
      ctx.font = '600 10px ui-monospace, SFMono-Regular, Menlo, monospace'
      const width = ctx.measureText(text).width
      ctx.fillStyle = bg
      ctx.fillRect(x, y - 13, width + 12, 18)
      ctx.fillStyle = color
      ctx.textBaseline = 'alphabetic'
      ctx.fillText(text, x + 6, y)
      ctx.restore()
    }

    function labHeatColor(t) {
      const value = labClamp(t, 0, 1)
      const r = Math.round(6 + 150 * value * value)
      const g = Math.round(18 + 210 * value)
      const b = Math.round(28 + 170 * value)
      return `rgb(${r},${g},${b})`
    }

    function labFieldModel(N) {
      const M = N * N
      const regions = [
        { key: 'left', u: 0.30, v: 0.55, rx: 0.16, ry: 0.125 },
        { key: 'right', u: 0.78, v: 0.30, rx: 0.12, ry: 0.095 },
      ]
      const U = new Float32Array(M)
      const V = new Float32Array(M)
      const inG = new Uint8Array(M)
      const inLeft = new Uint8Array(M)
      const inRight = new Uint8Array(M)
      for (let j = 0; j < N; j += 1) {
        for (let i = 0; i < N; i += 1) {
          const n = j * N + i
          const u = (i + 0.5) / N
          const v = 1 - (j + 0.5) / N
          U[n] = u
          V[n] = v
          const dL = ((u - regions[0].u) / regions[0].rx) ** 2 + ((v - regions[0].v) / regions[0].ry) ** 2
          const dR = ((u - regions[1].u) / regions[1].rx) ** 2 + ((v - regions[1].v) / regions[1].ry) ** 2
          if (dL < 1) inLeft[n] = 1
          if (dR < 1) inRight[n] = 1
          if (dL < 1 || dR < 1) inG[n] = 1
        }
      }
      const p0 = new Float32Array(M)
      let p0sum = 0
      for (let n = 0; n < M; n += 1) {
        const u = U[n]
        const v = V[n]
        p0[n] = Math.exp(-((u - 0.30) ** 2 + (v - 0.50) ** 2) / (2 * 0.32 * 0.32)) + 1e-9
        p0sum += p0[n]
      }
      for (let n = 0; n < M; n += 1) p0[n] /= p0sum
      const cellOf = (u, v) => {
        const i = labClamp(Math.floor(u * N), 0, N - 1)
        const j = labClamp(Math.floor((1 - v) * N), 0, N - 1)
        return j * N + i
      }
      const centerOf = (cell) => {
        const i = cell % N
        const j = Math.floor(cell / N)
        return { u: (i + 0.5) / N, v: 1 - (j + 0.5) / N }
      }
      const defaults = [[0.27, 0.59], [0.33, 0.51], [0.25, 0.48]].map(([u, v]) => cellOf(u, v))
      const model = {
        N, M, U, V, regions, inG, inLeft, inRight, p0,
        data: new Set(defaults),
        sigma: 2,
        alpha: 0.5,
        pi: new Float32Array(p0),
        z: new Float32Array(M),
        steps: 0,
        history: [],
        cellOf,
        centerOf,
      }
      for (let n = 0; n < M; n += 1) model.z[n] = Math.log(p0[n])
      const g = new Float32Array(M)
      const tmp = new Float32Array(M)
      const out = new Float32Array(M)
      function blur(src, s) {
        if (s < 0.45) {
          out.set(src)
          return out
        }
        const r = Math.ceil(3 * s)
        const kernel = new Float32Array(2 * r + 1)
        for (let d = -r; d <= r; d += 1) kernel[d + r] = Math.exp(-(d * d) / (2 * s * s))
        for (let j = 0; j < N; j += 1) {
          for (let i = 0; i < N; i += 1) {
            let acc = 0
            for (let d = -r; d <= r; d += 1) {
              const ii = i + d
              if (ii >= 0 && ii < N) acc += kernel[d + r] * src[j * N + ii]
            }
            tmp[j * N + i] = acc
          }
        }
        for (let j = 0; j < N; j += 1) {
          for (let i = 0; i < N; i += 1) {
            let acc = 0
            for (let d = -r; d <= r; d += 1) {
              const jj = j + d
              if (jj >= 0 && jj < N) acc += kernel[d + r] * tmp[jj * N + i]
            }
            out[j * N + i] = acc
          }
        }
        return out
      }
      function softmax() {
        let max = -Infinity
        for (let n = 0; n < M; n += 1) if (model.z[n] > max) max = model.z[n]
        let sum = 0
        for (let n = 0; n < M; n += 1) {
          model.pi[n] = Math.exp(model.z[n] - max)
          sum += model.pi[n]
        }
        for (let n = 0; n < M; n += 1) model.pi[n] /= sum
      }
      model.metrics = () => {
        let pDemo = 0
        let pG = 0
        let pLeft = 0
        let pRight = 0
        let pLeftNonDemo = 0
        let pRightNonDemo = 0
        let pOutNonDemo = 0
        let H = 0
        for (let n = 0; n < M; n += 1) {
          const p = model.pi[n]
          const isData = model.data.has(n)
          if (isData) pDemo += p
          if (inG[n]) pG += p
          if (inLeft[n]) pLeft += p
          if (inRight[n]) pRight += p
          if (!isData) {
            if (inLeft[n]) pLeftNonDemo += p
            else if (inRight[n]) pRightNonDemo += p
            else pOutNonDemo += p
          }
          if (p > 1e-12) H -= p * Math.log(p)
        }
        return { pDemo, pG, pLeft, pRight, pLeftNonDemo, pRightNonDemo, pOutNonDemo, pOut: Math.max(0, 1 - pG), eff: Math.exp(H), H }
      }
      model.reset = () => {
        for (let n = 0; n < M; n += 1) model.z[n] = Math.log(p0[n])
        softmax()
        model.steps = 0
        model.history = [{ t: 0, ...model.metrics() }]
      }
      model.resetData = () => {
        model.data.clear()
        for (const cell of defaults) model.data.add(cell)
        model.reset()
      }
      model.step = () => {
        const k = Math.max(1, model.data.size)
        for (let n = 0; n < M; n += 1) {
          g[n] = (model.pi[n] - (model.data.has(n) ? 1 / k : 0)) + model.alpha * (model.pi[n] - p0[n])
        }
        const h = blur(g, model.sigma)
        let mh = 0
        for (let n = 0; n < M; n += 1) {
          const value = Math.abs(h[n])
          if (value > mh) mh = value
        }
        const eta = Math.min(0.8, 0.5 / (mh + 1e-12))
        for (let n = 0; n < M; n += 1) model.z[n] -= eta * h[n]
        softmax()
        model.steps += 1
        const snapshot = { t: model.steps, ...model.metrics() }
        if (model.history.length < 420) model.history.push(snapshot)
        else model.history[model.history.length - 1] = snapshot
      }
      model.reset()
      return model
    }

    function labDrawField(ctx, x0, y0, size, model, options = {}) {
      const showPrior = Boolean(options.showPrior)
      const compact = Boolean(options.compact)
      const arr = showPrior ? model.p0 : model.pi
      ctx.save()
      ctx.beginPath()
      ctx.rect(x0, y0, size, size)
      ctx.clip()
      ctx.fillStyle = '#040b12'
      ctx.fillRect(x0, y0, size, size)
      const cellSize = size / model.N
      for (let j = 0; j < model.N; j += 1) {
        for (let i = 0; i < model.N; i += 1) {
          const value = arr[j * model.N + i]
          const t = Math.sqrt(Math.min(1, value / 0.03))
          ctx.fillStyle = labHeatColor(t)
          ctx.fillRect(x0 + i * cellSize, y0 + j * cellSize, cellSize + 1, cellSize + 1)
        }
      }
      if (!compact) {
        ctx.strokeStyle = 'rgba(125,227,212,.06)'
        ctx.lineWidth = 1
        for (let k = 1; k < 4; k += 1) {
          const pos = x0 + (size * k) / 4
          ctx.beginPath(); ctx.moveTo(pos, y0); ctx.lineTo(pos, y0 + size); ctx.stroke()
          ctx.beginPath(); ctx.moveTo(x0, pos); ctx.lineTo(x0 + size, pos); ctx.stroke()
        }
      }
      for (const reg of model.regions) {
        const cx = x0 + reg.u * size
        const cy = y0 + (1 - reg.v) * size
        ctx.beginPath()
        ctx.ellipse(cx, cy, reg.rx * size, reg.ry * size, 0, 0, Math.PI * 2)
        ctx.fillStyle = 'rgba(255,255,255,.024)'
        ctx.fill()
        ctx.lineWidth = Math.max(1, size / 360)
        ctx.strokeStyle = 'rgba(244,255,252,.86)'
        ctx.stroke()
      }
      for (const cell of model.data) {
        const point = model.centerOf(cell)
        const px = x0 + point.u * size
        const py = y0 + (1 - point.v) * size
        const radius = Math.max(compact ? 3 : 5, size * 0.011)
        ctx.beginPath()
        ctx.arc(px, py, radius * 2.2, 0, Math.PI * 2)
        ctx.fillStyle = 'rgba(240,180,94,.14)'
        ctx.fill()
        ctx.beginPath()
        ctx.arc(px, py, radius, 0, Math.PI * 2)
        ctx.fillStyle = '#f0b45e'
        ctx.fill()
        ctx.lineWidth = 1.5
        ctx.strokeStyle = 'rgba(255,250,235,.95)'
        ctx.stroke()
      }
      if (!compact) {
        labTag(ctx, 'G · 左块 · 标注员习惯', x0 + 10, y0 + 20, '#eafffb')
        ctx.font = '600 10px ui-monospace, monospace'
        const tag = 'G · 右块 · 需求 C'
        const tagWidth = ctx.measureText(tag).width
        labTag(ctx, tag, x0 + size - tagWidth - 22, y0 + 20, '#eafffb')
        labTag(ctx, showPrior ? '当前显示：先验 p₀' : '当前显示：策略 π', x0 + 10, y0 + 42, showPrior ? '#f0cf9d' : '#8be8dd')
        ctx.save()
        ctx.fillStyle = 'rgba(201,231,227,.72)'
        ctx.font = '500 11px sans-serif'
        ctx.fillText('详略程度 →', x0 + size - 86, y0 + size - 10)
        ctx.translate(x0 + 14, y0 + size - 14)
        ctx.rotate(-Math.PI / 2)
        ctx.fillText('抽象层级 →', 0, 0)
        ctx.restore()
      }
      ctx.restore()
    }

    function labDrawTrace(ctx, w, h, history) {
      ctx.clearRect(0, 0, w, h)
      ctx.fillStyle = '#040b12'
      ctx.fillRect(0, 0, w, h)
      if (!history || history.length < 2) {
        ctx.fillStyle = 'rgba(126,155,160,.72)'
        ctx.font = '500 10px ui-monospace, monospace'
        ctx.fillText('训练后出现趋势', 34, h / 2)
        return
      }
      const left = 30
      const right = 8
      const top = 10
      const bottom = 20
      const plotW = w - left - right
      const plotH = h - top - bottom
      const xMax = Math.max(20, history[history.length - 1].t || 20)
      const maxRight = Math.max(0.01, ...history.map((item) => item.pRight))
      const X = (t) => left + plotW * Math.min(1, t / xMax)
      const YG = (value) => top + plotH * (1 - labClamp(value, 0, 1))
      const YR = (value) => top + plotH * (1 - labClamp(value / maxRight, 0, 1))
      ctx.strokeStyle = 'rgba(125,227,212,.09)'
      ctx.lineWidth = 1
      for (let k = 0; k <= 4; k += 1) {
        const y = top + (plotH * k) / 4
        ctx.beginPath(); ctx.moveTo(left, y); ctx.lineTo(w - right, y); ctx.stroke()
      }
      const line = (key, yOf, color) => {
        ctx.strokeStyle = color
        ctx.lineWidth = 1.6
        ctx.beginPath()
        history.forEach((item, index) => {
          const x = X(item.t)
          const y = yOf(item[key])
          if (index) ctx.lineTo(x, y)
          else ctx.moveTo(x, y)
        })
        ctx.stroke()
      }
      line('pG', YG, '#8fe39b')
      line('pRight', YR, '#f0b45e')
      ctx.fillStyle = 'rgba(126,155,160,.85)'
      ctx.font = '500 9px ui-monospace, monospace'
      ctx.fillText('0', left - 12, top + plotH + 12)
      ctx.fillText('100%', left, top - 1)
      ctx.fillText(`t=${xMax}`, w - right - 34, h - 5)
    }

    function createLabChrome(host, kind, meta) {
      ensureLabWindowStyles()
      host.classList.add('rlw-experiment-lab')
      const uid = `rlw-lab-${kind}-${Math.random().toString(36).slice(2, 8)}`
      const titleId = `${uid}-title`
      const chipsHtml = meta.prediction.options.map((option) => `<button type="button" class="rlw-lab-chip" data-predict="${labEsc(option.id)}" aria-pressed="false">${labEsc(option.label)}</button>`).join('')
      host.innerHTML = `
        <section class="rlw-lab-window" aria-label="实验观测窗 ${labEsc(meta.code)}：${labEsc(meta.title)}">
          <div class="rlw-lab-frame">
            <div class="rlw-lab-glass">
              <div class="rlw-lab-bar">
                <span class="rlw-lab-bar-left"><i class="rlw-lab-led" aria-hidden="true"></i><span>OBSERVATORY // ${labEsc(meta.code)}</span></span>
                <span class="rlw-lab-bar-right"><span class="rlw-lab-mode">${labEsc(meta.instrument)}</span><span class="rlw-lab-state-text">待机</span></span>
              </div>
              <div class="rlw-lab-viewport">
                <canvas class="rlw-lab-peek" aria-hidden="true"></canvas>
                <div class="rlw-lab-veil" aria-hidden="true"></div>
                <div class="rlw-lab-caption">
                  <div class="rlw-lab-eyebrow">EXPERIMENT ${labEsc(meta.code)} · ${labEsc(meta.instrumentEn)}</div>
                  <h3>${labEsc(meta.title)}</h3>
                  <p><span class="rlw-lab-quote">被推翻的信念</span>${labEsc(meta.belief)}</p>
                </div>
              </div>
              <div class="rlw-lab-console">
                <div class="rlw-lab-predict">
                  <div class="rlw-lab-predict-q">${labEsc(meta.prediction.question)}</div>
                  <div class="rlw-lab-chips" role="group" aria-label="先猜一个">${chipsHtml}</div>
                </div>
                <div class="rlw-lab-actions">
                  <span class="rlw-lab-stamp">${labEsc(meta.stamp)}</span>
                  <button type="button" class="rlw-lab-enter">打开观测窗 <span class="rlw-lab-arrow" aria-hidden="true">↗</span></button>
                </div>
              </div>
            </div>
          </div>
        </section>
      `
      const dialog = document.createElement('dialog')
      dialog.className = 'rlw-lab-dialog'
      dialog.setAttribute('aria-labelledby', titleId)
      dialog.innerHTML = `
        <div class="rlw-lab-shell">
          <header class="rlw-lab-head">
            <div class="rlw-lab-heading">
              <div class="rlw-lab-eyebrow">LAB DECK // ${labEsc(meta.code)} · ${labEsc(meta.instrumentEn)}</div>
              <h2 id="${titleId}">${labEsc(meta.title)}</h2>
            </div>
            <div class="rlw-lab-head-right">
              <span class="rlw-lab-prediction is-empty">未记录预测</span>
              <button type="button" class="rlw-lab-close">× 返回书页</button>
            </div>
          </header>
          <div class="rlw-lab-grid">
            <section class="rlw-lab-panel rlw-lab-stage">
              <div class="rlw-lab-panel-head"><span>${labEsc(meta.stageHead)}</span><span>${labEsc(meta.stageNote)}</span></div>
              <div class="rlw-lab-panel-body" data-lab-stage></div>
            </section>
            <aside class="rlw-lab-panel rlw-lab-side">
              <div class="rlw-lab-panel-head"><span>${labEsc(meta.sideHead)}</span><span>${labEsc(meta.sideNote)}</span></div>
              <div class="rlw-lab-panel-body" data-lab-side></div>
            </aside>
          </div>
          <footer class="rlw-lab-footer"><span>预测只用于这次对照 · 不保存</span><span>LAB WINDOW / ${labEsc(meta.code)}</span></footer>
        </div>
      `
      document.body.appendChild(dialog)
      const stateText = host.querySelector('.rlw-lab-state-text')
      const predictionEl = dialog.querySelector('.rlw-lab-prediction')
      const chips = [...host.querySelectorAll('[data-predict]')]
      const predictionLabels = new Map(meta.prediction.options.map((option) => [option.id, option.label]))
      let prediction = ''
      const chrome = {
        uid,
        meta,
        host,
        dialog,
        stage: dialog.querySelector('[data-lab-stage]'),
        side: dialog.querySelector('[data-lab-side]'),
        onPrediction: null,
        getPrediction: () => prediction,
        predictionLabel: () => (prediction ? predictionLabels.get(prediction) || '' : ''),
        isOpen: () => dialog.open,
      }
      function updatePredictionUi() {
        for (const chip of chips) chip.setAttribute('aria-pressed', String(chip.getAttribute('data-predict') === prediction))
        if (prediction) {
          predictionEl.classList.remove('is-empty')
          predictionEl.textContent = `预测 · ${predictionLabels.get(prediction) || prediction}`
          if (!dialog.open) stateText.textContent = '预测已锁定'
        } else {
          predictionEl.classList.add('is-empty')
          predictionEl.textContent = '未记录预测'
          if (!dialog.open) stateText.textContent = '待机'
        }
        if (typeof chrome.onPrediction === 'function') chrome.onPrediction(prediction)
      }
      for (const chip of chips) {
        chip.addEventListener('click', () => {
          const id = chip.getAttribute('data-predict') || ''
          prediction = prediction === id ? '' : id
          updatePredictionUi()
        })
      }
      dialog.querySelector('.rlw-lab-close').addEventListener('click', () => dialog.close())
      dialog.addEventListener('click', (event) => { if (event.target === dialog) dialog.close() })
      const scroller = host.closest('.rlw-main')
      let previousOverflow = null
      let locked = false
      function lockScroll() {
        if (!scroller || locked) return
        previousOverflow = scroller.style.overflow
        scroller.style.overflow = 'hidden'
        locked = true
      }
      function unlockScroll() {
        if (!scroller || !locked) return
        scroller.style.overflow = previousOverflow || ''
        locked = false
      }
      dialog.addEventListener('close', () => {
        unlockScroll()
        stateText.textContent = '已观测'
      })
      function open() {
        if (dialog.open) return
        lockScroll()
        dialog.showModal()
        stateText.textContent = '观测中'
      }
      host.querySelector('.rlw-lab-enter').addEventListener('click', open)
      const stop = (event) => event.stopPropagation()
      const stopEvents = ['mousedown', 'mouseup', 'click', 'pointerdown']
      for (const name of stopEvents) host.addEventListener(name, stop)
      chrome.open = open
      chrome.setPrediction = (id) => {
        prediction = id || ''
        updatePredictionUi()
      }
      chrome.dispose = () => {
        if (dialog.open) dialog.close()
        unlockScroll()
        window.removeEventListener('message', onMessage)
        for (const name of stopEvents) host.removeEventListener(name, stop)
        if (dialog.parentNode) dialog.parentNode.removeChild(dialog)
        host.innerHTML = ''
      }
      updatePredictionUi()
      return chrome
    }

    function setupI1Peek(canvas, isOpen) {
      const { ctx, w, h } = labCanvas(canvas, 600, 240)
      const initial = LAB_I1_ITEMS.map((item) => Math.log(item.p))
      let z = initial.slice()
      let steps = 0
      const advance = () => {
        const p = labSoftmax(z)
        const g = p.map((value, index) => value - (index === 0 ? 1 : 0))
        z = z.map((value, index) => value - 0.3 * g[index])
        steps += 1
        if (steps >= 60) {
          z = initial.slice()
          steps = 0
        }
      }
      const paint = () => {
        labBackdrop(ctx, w, h)
        const p = labSoftmax(z)
        const x0 = 330
        const x1 = w - 18
        const yBase = 190
        const yTop = 46
        const slot = (x1 - x0) / 6
        const maxP = Math.max(0.35, ...p)
        ctx.font = '600 10px ui-monospace, monospace'
        ctx.fillStyle = '#7de3d4'
        ctx.fillText(`t=${String(steps).padStart(2, '0')} · κ=0`, x0, 28)
        ctx.fillStyle = '#7e9ba0'
        ctx.fillText('③ ≡ ⑤', x1 - 44, 28)
        for (let i = 0; i < 6; i += 1) {
          const barWidth = slot * 0.5
          const x = x0 + i * slot + (slot - barWidth) / 2
          ctx.fillStyle = 'rgba(255,255,255,.055)'
          ctx.fillRect(x, yTop, barWidth, yBase - yTop)
          const barHeight = (p[i] / maxP) * (yBase - yTop)
          ctx.fillStyle = LAB_I1_ITEMS[i].tone === 'data' ? '#7de3d4' : LAB_I1_ITEMS[i].tone === 'good' ? '#8fe39b' : '#ff8f8f'
          ctx.fillRect(x, yBase - barHeight, barWidth, barHeight)
          ctx.fillStyle = '#8ea9aa'
          ctx.font = '600 11px ui-monospace, monospace'
          ctx.textAlign = 'center'
          ctx.fillText(LAB_I1_ITEMS[i].mark, x + barWidth / 2, yBase + 17)
          ctx.textAlign = 'left'
        }
      }
      if (labReducedMotion()) {
        for (let i = 0; i < 50; i += 1) advance()
        paint()
        return () => {}
      }
      let raf = 0
      let alive = true
      let last = 0
      const loop = (now) => {
        if (!alive) return
        if (!isOpen() && now - last > 95) {
          advance()
          last = now
          paint()
        }
        raf = window.requestAnimationFrame(loop)
      }
      paint()
      raf = window.requestAnimationFrame(loop)
      return () => {
        alive = false
        window.cancelAnimationFrame(raf)
      }
    }

    function setupI2Peek(canvas, isOpen) {
      const { ctx, w, h } = labCanvas(canvas, 600, 240)
      const model = labFieldModel(28)
      model.sigma = 1.7
      model.alpha = 0.4
      model.resetData()
      const paint = () => {
        labBackdrop(ctx, w, h)
        labTag(ctx, 'POLICY π', 360, 18, '#8be8dd')
        labDrawField(ctx, 360, 26, 196, model, { compact: true })
      }
      if (labReducedMotion()) {
        for (let i = 0; i < 40; i += 1) model.step()
        paint()
        return () => {}
      }
      let raf = 0
      let alive = true
      let last = 0
      const loop = (now) => {
        if (!alive) return
        if (!isOpen() && now - last > 110) {
          last = now
          model.step()
          if (model.steps >= 55) model.reset()
          paint()
        }
        raf = window.requestAnimationFrame(loop)
      }
      paint()
      raf = window.requestAnimationFrame(loop)
      return () => {
        alive = false
        window.cancelAnimationFrame(raf)
      }
    }

    function setupI3Peek(canvas, isOpen) {
      const { ctx, w, h } = labCanvas(canvas, 600, 240)
      let seed = 11
      const build = (seedValue) => {
        const rng = labRng(seedValue)
        const T = 42
        const R = 22
        const epsilon = 0.022
        const mean = new Float64Array(T)
        const shown = new Uint8Array(R * T)
        for (let k = 0; k < R; k += 1) {
          let off = 0
          let cum = 0
          for (let t = 0; t < T; t += 1) {
            if (!off) {
              if (rng() < epsilon) off = 1
            } else if (rng() < 0) off = 0
            cum += off
            mean[t] += cum / R
            shown[k * T + t] = off
          }
        }
        const analytic = new Float64Array(T)
        let p = 0
        let c = 0
        for (let t = 0; t < T; t += 1) {
          p = (1 - p) * epsilon + p
          c += p
          analytic[t] = c
        }
        return { T, R, shown, mean, analytic }
      }
      const paint = (data) => {
        labBackdrop(ctx, w, h)
        const x0 = 332
        const y0 = 28
        const matrixW = 238
        const matrixH = 112
        const cellW = matrixW / data.T
        const cellH = matrixH / data.R
        for (let k = 0; k < data.R; k += 1) {
          for (let t = 0; t < data.T; t += 1) {
            ctx.fillStyle = data.shown[k * data.T + t] ? '#ff8383' : '#4fd6a0'
            ctx.fillRect(x0 + t * cellW, y0 + k * cellH, Math.ceil(cellW), Math.ceil(cellH))
          }
        }
        const curveX = 332
        const curveY = 170
        const curveW = 238
        const curveH = 54
        const ymax = Math.max(...data.analytic) * 1.1
        ctx.strokeStyle = '#eafffb'
        ctx.lineWidth = 1.4
        ctx.beginPath()
        for (let t = 0; t < data.T; t += 1) {
          const x = curveX + (curveW * t) / (data.T - 1)
          const y = curveY + curveH * (1 - data.analytic[t] / ymax)
          if (t) ctx.lineTo(x, y)
          else ctx.moveTo(x, y)
        }
        ctx.stroke()
        ctx.fillStyle = '#7e9ba0'
        ctx.font = '500 9px ui-monospace, monospace'
        ctx.fillText('ROLLOUTS', x0, 20)
        ctx.fillText('CUMULATIVE COST', x0, 164)
      }
      let data = build(seed)
      paint(data)
      if (labReducedMotion()) return () => {}
      let raf = 0
      let alive = true
      let last = 0
      const loop = (now) => {
        if (!alive) return
        if (!isOpen() && now - last > 1800) {
          last = now
          seed += 1
          data = build(seed)
          paint(data)
        }
        raf = window.requestAnimationFrame(loop)
      }
      raf = window.requestAnimationFrame(loop)
      return () => {
        alive = false
        window.cancelAnimationFrame(raf)
      }
    }

    function mountI1Experiment(host) {
      const meta = LAB_META.i1
      const lab = createLabChrome(host, 'i1', meta)
      const q = (name) => lab.dialog.querySelector(`[data-i1="${name}"]`)
      lab.stage.innerHTML = `
        <div class="rlw-lab-readline">
          <span>训练步数 <b data-i1="steps">0</b></span>
          <span>κ = <b data-i1="kappa">0.00</b></span>
          <span>步长 η = 0.30</span>
          <span>损失 = −log π(①)</span>
        </div>
        <div class="rlw-lab-spectrum" data-i1="channels"></div>
        <div class="rlw-lab-legend">
          <span><i style="background:#7de3d4"></i>数据回答</span>
          <span><i style="background:#8fe39b"></i>好答案</span>
          <span><i style="background:#ff8f8f"></i>坏答案</span>
          <span>κ &gt; 0 时，②④ 与 ① 共享参数</span>
        </div>
        <div class="rlw-lab-note" style="margin-top:8px">候选答案各有独立 logit；损失里只有 ①。κ 是手工设定的耦合演示，不是从真实模型测得。</div>
      `
      lab.side.innerHTML = `
        <div class="rlw-lab-metrics">
          <div class="rlw-lab-metric" data-tone="data"><span>数据回答</span><b data-i1="mData">--</b><small>初始 30.0%</small></div>
          <div class="rlw-lab-metric" data-tone="good"><span>数据外好答案</span><b data-i1="mGood">--</b><small>初始 30.0%</small></div>
          <div class="rlw-lab-metric" data-tone="bad"><span>坏答案</span><b data-i1="mBad">--</b><small>初始 40.0%</small></div>
        </div>
        <div class="rlw-lab-coupling">
          <div class="rlw-lab-coupling-head"><span>参数共享 / COUPLING</span><span data-i1="couplingLabel">κ = 0.00</span></div>
          <svg viewBox="0 0 280 112" role="img" aria-label="数据回答与相似候选之间的参数共享示意">
            <line class="rlw-lab-edge" data-i1="edge1" x1="92" y1="54" x2="172" y2="28"></line>
            <line class="rlw-lab-edge" data-i1="edge2" x1="92" y1="54" x2="172" y2="80"></line>
            <g class="rlw-lab-node" data-node="data"><circle cx="66" cy="54" r="21"></circle><text x="66" y="54">①</text></g>
            <g class="rlw-lab-node" data-node="good"><circle cx="198" cy="26" r="18"></circle><text x="198" y="26">②</text></g>
            <g class="rlw-lab-node" data-node="bad"><circle cx="198" cy="82" r="18"></circle><text x="198" y="82">④</text></g>
            <text class="rlw-lab-node-label" x="66" y="94">数据回答</text>
            <text class="rlw-lab-node-label" x="236" y="26">好 · 像①</text>
            <text class="rlw-lab-node-label" x="236" y="82">错 · 像①</text>
            <text class="rlw-lab-node-label" data-i1="edgeText" x="138" y="60">κ=0.00</text>
          </svg>
        </div>
        <div class="rlw-lab-controls">
          <div class="rlw-lab-control">
            <label for="${lab.uid}-kappa">参数共享强度 κ <b data-i1="kappaText">0.00</b></label>
            <input id="${lab.uid}-kappa" data-i1="kappaInput" type="range" min="0" max="0.7" step="0.05" value="0">
          </div>
          <div class="rlw-lab-btnrow">
            <button type="button" class="rlw-lab-btn" data-i1="step1">训练 1 步</button>
            <button type="button" class="rlw-lab-btn" data-i1="step10">训练 10 步</button>
            <button type="button" class="rlw-lab-btn" data-i1="step50">训练 50 步</button>
            <button type="button" class="rlw-lab-btn" data-i1="auto" aria-pressed="false">自动训练</button>
            <button type="button" class="rlw-lab-btn ghost" data-i1="reset">重置</button>
          </div>
        </div>
        <div class="rlw-lab-hint" data-i1="hint"></div>
        <div class="rlw-lab-prednote" data-i1="predNote"></div>
        <div class="rlw-lab-note">表格式极限：每个答案独立参数。κ &gt; 0 只是对参数共享的示意；步数不等于真实训练步数。</div>
      `
      const channelsEl = q('channels')
      const channels = LAB_I1_ITEMS.map((item) => {
        const row = document.createElement('div')
        row.className = 'rlw-lab-channel'
        row.setAttribute('data-tone', item.tone)
        row.innerHTML = `
          <span class="rlw-lab-channel-idx">${item.mark}</span>
          <span class="rlw-lab-channel-label">${labEsc(item.label)}<small>${labEsc(item.sub)}</small></span>
          <span class="rlw-lab-channel-track"><i></i></span>
          <span class="rlw-lab-channel-pct">${labPct(item.p)}</span>
          <span class="rlw-lab-channel-ratio">×1.00</span>
          <span class="rlw-lab-channel-grad">0.000</span>
        `
        channelsEl.appendChild(row)
        return {
          item,
          row,
          fill: row.querySelector('i'),
          pct: row.querySelector('.rlw-lab-channel-pct'),
          ratio: row.querySelector('.rlw-lab-channel-ratio'),
          grad: row.querySelector('.rlw-lab-channel-grad'),
        }
      })
      const initial = LAB_I1_ITEMS.map((item) => Math.log(item.p))
      const eta = 0.3
      let z = initial.slice()
      let steps = 0
      let kappa = 0
      let autoTimer = null
      const el = {
        steps: q('steps'),
        kappa: q('kappa'),
        kappaText: q('kappaText'),
        kappaInput: q('kappaInput'),
        mData: q('mData'),
        mGood: q('mGood'),
        mBad: q('mBad'),
        hint: q('hint'),
        predNote: q('predNote'),
        couplingLabel: q('couplingLabel'),
        edgeText: q('edgeText'),
        edge1: q('edge1'),
        edge2: q('edge2'),
        auto: q('auto'),
      }
      const stepOnce = () => {
        const p = labSoftmax(z)
        const g = p.map((value, index) => value - (index === 0 ? 1 : 0))
        const h = g.map((value, index) => {
          if (index === 0) return value + kappa * (g[1] + g[3])
          if (index === 1 || index === 3) return value + kappa * g[0]
          return value
        })
        z = z.map((value, index) => value - eta * h[index])
        steps += 1
      }
      const drawPrediction = (p) => {
        const label = lab.predictionLabel()
        if (!label) {
          el.predNote.textContent = '先选一个预测，再打开观测窗。训练后这里会与观测对照。'
          return
        }
        if (steps === 0) {
          el.predNote.textContent = `你的预测：${label} · 50 步后回来对照。`
          return
        }
        const current = p[2]
        const start = LAB_I1_ITEMS[2].p
        const dir = current < start - 0.005 ? '下降' : current > start + 0.005 ? '上升' : '几乎不变'
        el.predNote.textContent = `你的预测：${label} · 当前 ③：${labPct(current)}（初始 5.0%，${dir}）`
      }
      const draw = () => {
        const p = labSoftmax(z)
        const p0 = LAB_I1_ITEMS.map((item) => item.p)
        channels.forEach((channel, index) => {
          channel.fill.style.width = `${Math.max(0, Math.min(100, p[index] * 100))}%`
          channel.pct.textContent = labPct(p[index])
          channel.ratio.textContent = `×${(p[index] / p0[index]).toFixed(2)}`
          channel.grad.textContent = (p[index] - (index === 0 ? 1 : 0)).toFixed(3)
          channel.row.classList.toggle('is-coupled', kappa > 0 && (index === 1 || index === 3))
        })
        const sum = (tone) => p.reduce((acc, value, index) => acc + (LAB_I1_ITEMS[index].tone === tone ? value : 0), 0)
        el.mData.textContent = labPct(sum('data'))
        el.mGood.textContent = labPct(sum('good'))
        el.mBad.textContent = labPct(sum('bad'))
        el.steps.textContent = String(steps)
        el.kappa.textContent = kappa.toFixed(2)
        el.kappaText.textContent = kappa.toFixed(2)
        el.couplingLabel.textContent = `κ = ${kappa.toFixed(2)}`
        el.edgeText.textContent = `κ=${kappa.toFixed(2)}`
        for (const edge of [el.edge1, el.edge2]) {
          edge.setAttribute('stroke-opacity', kappa > 0 ? '1' : '0.25')
          edge.setAttribute('stroke-width', kappa > 0 ? String(1.4 + kappa * 2.2) : '1')
          edge.setAttribute('stroke-dasharray', kappa > 0 ? 'none' : '4 4')
        }
        let hint
        if (steps === 0) hint = '先预测，再训练。κ=0 时比较 ③ 与 ⑤：它们起点概率相同、都不在数据里。'
        else if (kappa === 0) hint = `κ=0：③ 与 ⑤ 都从 5.0% 出发，现在分别是 ${labPct(p[2])} 与 ${labPct(p[4])}。每一步都被完全相同地处理：损失只看见概率，看不见好坏。`
        else hint = `κ=${kappa.toFixed(2)}：②（好）和 ④（错）都因为“像①”而与 ① 共享参数，被一起拉向数据；③（好但不像①）没有。`
        el.hint.textContent = hint
        drawPrediction(p)
      }
      const go = (count) => {
        for (let i = 0; i < count; i += 1) stepOnce()
      }
      const stopAuto = () => {
        if (!autoTimer) return
        window.clearInterval(autoTimer)
        autoTimer = null
        el.auto.setAttribute('aria-pressed', 'false')
        el.auto.textContent = '自动训练'
      }
      const startAuto = () => {
        if (autoTimer) return
        el.auto.setAttribute('aria-pressed', 'true')
        el.auto.textContent = '暂停自动'
        autoTimer = window.setInterval(() => {
          if (steps >= 240) {
            stopAuto()
            return
          }
          stepOnce()
          draw()
        }, 55)
      }
      const reset = () => {
        stopAuto()
        z = initial.slice()
        steps = 0
        draw()
      }
      q('step1').addEventListener('click', () => { stopAuto(); go(1); draw() })
      q('step10').addEventListener('click', () => { stopAuto(); go(10); draw() })
      q('step50').addEventListener('click', () => { stopAuto(); go(50); draw() })
      el.auto.addEventListener('click', () => { if (autoTimer) stopAuto(); else startAuto() })
      q('reset').addEventListener('click', reset)
      el.kappaInput.addEventListener('input', () => {
        kappa = Number(el.kappaInput.value) || 0
        reset()
      })
      lab.onPrediction = () => drawPrediction(labSoftmax(z))
      lab.dialog.addEventListener('close', stopAuto)
      const stopPreview = setupI1Peek(lab.host.querySelector('.rlw-lab-peek'), lab.isOpen)
      draw()
      return () => {
        stopAuto()
        stopPreview()
        lab.dispose()
      }
    }

    function mountI2Experiment(host) {
      const meta = LAB_META.i2
      const lab = createLabChrome(host, 'i2', meta)
      const q = (name) => lab.dialog.querySelector(`[data-i2="${name}"]`)
      lab.stage.innerHTML = `
        <div class="rlw-lab-field">
          <canvas data-i2="field" aria-label="详略与抽象层级平面。点击放置或移除示范点。"></canvas>
          <div class="rlw-lab-field-caption"><b>白线 = G（好区域，两块）</b><span>点击画布：放置 / 移除示范点（最多 9 个）</span></div>
        </div>
      `
      lab.side.innerHTML = `
        <div class="rlw-lab-metrics">
          <div class="rlw-lab-metric" data-tone="data"><span>示范点质量</span><b data-i2="mDemo">--</b><small data-i2="initDemo"></small></div>
          <div class="rlw-lab-metric" data-tone="good"><span>π(G) 好区域内</span><b data-i2="mG">--</b><small data-i2="initG"></small></div>
          <div class="rlw-lab-metric" data-tone="warn"><span>右块 C · 可达质量</span><b data-i2="mR">--</b><small data-i2="initR"></small></div>
        </div>
        <div>
          <div class="rlw-lab-statline">
            <span>有效回答数 exp(H) <b data-i2="mEff">--</b></span>
            <span>训练步数 <b data-i2="steps">0</b></span>
            <span>示范点 <b data-i2="k">3</b></span>
          </div>
          <div class="rlw-lab-massbar" aria-hidden="true">
            <i data-i2="segDemo" style="background:#f0b45e"></i>
            <i data-i2="segLeft" style="background:#5fc9b8"></i>
            <i data-i2="segRight" style="background:#9d8df5"></i>
            <i data-i2="segOut" style="background:#5c6e73"></i>
          </div>
          <div class="rlw-lab-masslegend">
            <span><i style="background:#f0b45e"></i>示范点</span>
            <span><i style="background:#5fc9b8"></i>左块其余</span>
            <span><i style="background:#9d8df5"></i>右块 C</span>
            <span><i style="background:#5c6e73"></i>白线外（非示范点）</span>
          </div>
        </div>
        <div class="rlw-lab-trace">
          <div class="rlw-lab-trace-head"><span>质量去向 / TRACE</span><span>绿 π(G) · 琥珀 π(C)（各自刻度）</span></div>
          <div class="rlw-lab-canvas-wrap"><canvas data-i2="trace"></canvas></div>
        </div>
        <div class="rlw-lab-controls">
          <div class="rlw-lab-control">
            <label for="${lab.uid}-sigma">核宽 σ（格）<b data-i2="sigmaText">2.0</b></label>
            <input id="${lab.uid}-sigma" data-i2="sigma" type="range" min="0.3" max="5" step="0.1" value="2">
          </div>
          <div class="rlw-lab-control">
            <label for="${lab.uid}-alpha">先验回拉 α（玩具正则） <b data-i2="alphaText">0.50</b></label>
            <input id="${lab.uid}-alpha" data-i2="alpha" type="range" min="0" max="2" step="0.05" value="0.5">
          </div>
          <div class="rlw-lab-btnrow">
            <button type="button" class="rlw-lab-btn" data-i2="step10">训练 10 步</button>
            <button type="button" class="rlw-lab-btn" data-i2="step50">训练 50 步</button>
            <button type="button" class="rlw-lab-btn" data-i2="auto" aria-pressed="false">自动运行</button>
            <button type="button" class="rlw-lab-btn tiny" data-i2="prior" aria-pressed="false">看先验 p₀</button>
            <button type="button" class="rlw-lab-btn ghost" data-i2="reset">重置训练</button>
            <button type="button" class="rlw-lab-btn ghost" data-i2="defaults">默认示范点</button>
          </div>
        </div>
        <div class="rlw-lab-hint" data-i2="hint"></div>
        <div class="rlw-lab-prednote" data-i2="predNote"></div>
        <div class="rlw-lab-note">模型：π = softmax(z)，核梯度流；单步 logit 变化上限 0.5。步数不对应真实训练步数。先验 p₀ 取平面上略偏左的宽分布（示意）；α 是回拉先验的玩具正则，不是真实 SFT 超参。</div>
      `
      const model = labFieldModel(40)
      model.sigma = 2
      model.alpha = 0.5
      model.resetData()
      let sigma = 2
      let alpha = 0.5
      let showPrior = false
      let autoTimer = null
      const fieldView = labCanvas(q('field'), 640, 640)
      const traceView = labCanvas(q('trace'), 300, 118)
      const paintField = () => labDrawField(fieldView.ctx, 0, 0, fieldView.w, model, { showPrior, compact: false })
      const paintTrace = () => labDrawTrace(traceView.ctx, traceView.w, traceView.h, model.history)
      const updatePredictionNote = () => {
        const label = lab.predictionLabel()
        const current = model.metrics()
        const start = model.history[0] || current
        if (!label) {
          q('predNote').textContent = '先选一个预测：右块 C 会怎样？'
          return
        }
        if (model.steps === 0) {
          q('predNote').textContent = `你的预测：${label} · 训练后对照右块 C 的质量。`
          return
        }
        const dir = current.pRight < start.pRight * 0.98 ? '下降' : current.pRight > start.pRight * 1.02 ? '上升' : '几乎不变'
        q('predNote').textContent = `你的预测：${label} · 右块 C：${labPct(start.pRight)} → ${labPct(current.pRight)}（${dir}）`
      }
      const updateHint = () => {
        const current = model.metrics()
        const start = model.history[0] || current
        let text
        if (model.steps === 0) text = '初始分布 = 先验 p₀。先预测：示范点都在左块，训练后右块（需求 C）的可达质量会怎样？'
        else if (sigma < 0.6 && current.pG > 0.9) text = `σ 很小：质量被钉在示范点附近，π(G) = ${labPct(current.pG)} 很高，但有效回答数 exp(H) 只有 ${current.eff.toFixed(1)}——全对，只会少数几种。`
        else if (current.pRight < start.pRight * 0.5) text = `右块 C 的可达质量从 ${labPct(start.pRight)} 降到 ${labPct(current.pRight)}。示范全在左块时，损失里没有任何一项为右块说话。`
        else if (alpha >= 1) text = `先验回拉 α = ${alpha.toFixed(2)} 把分布拉回宽而偏左的 p₀：覆盖变广，但质量更难集中。`
        else if (sigma >= 3.5) text = 'σ 很大：核把梯度抹得更宽，覆盖变广；看 π(G) 和 exp(H) 是否一起变化。'
        else text = '继续训练，或调整 σ / α，对照三个读数：示范点、π(G)、右块 C。'
        if (showPrior) text = '当前画面显示先验 p₀（读数仍按策略 π 计算）。' + text
        q('hint').textContent = text
      }
      const updateReadouts = () => {
        const current = model.metrics()
        const start = model.history[0] || current
        q('mDemo').textContent = labPct(current.pDemo)
        q('mG').textContent = labPct(current.pG)
        q('mR').textContent = labPct(current.pRight)
        q('initDemo').textContent = `初始 ${labPct(start.pDemo)}`
        q('initG').textContent = `初始 ${labPct(start.pG)}`
        q('initR').textContent = `初始 ${labPct(start.pRight)}`
        q('mEff').textContent = current.eff >= 100 ? current.eff.toFixed(0) : current.eff.toFixed(1)
        q('steps').textContent = String(model.steps)
        q('k').textContent = String(model.data.size)
        q('sigmaText').textContent = sigma.toFixed(1)
        q('alphaText').textContent = alpha.toFixed(2)
        const segments = [
          ['segDemo', current.pDemo],
          ['segLeft', current.pLeftNonDemo],
          ['segRight', current.pRightNonDemo],
          ['segOut', current.pOutNonDemo],
        ]
        for (const [name, value] of segments) q(name).style.width = `${(value * 100).toFixed(3)}%`
      }
      const paint = () => {
        paintField()
        paintTrace()
        updateReadouts()
        updateHint()
        updatePredictionNote()
      }
      const stopAuto = () => {
        if (!autoTimer) return
        window.clearInterval(autoTimer)
        autoTimer = null
        q('auto').setAttribute('aria-pressed', 'false')
        q('auto').textContent = '自动运行'
      }
      const startAuto = () => {
        if (autoTimer) return
        q('auto').setAttribute('aria-pressed', 'true')
        q('auto').textContent = '暂停自动'
        autoTimer = window.setInterval(() => {
          if (model.steps >= 300) {
            stopAuto()
            return
          }
          for (let i = 0; i < 2; i += 1) model.step()
          paint()
        }, 55)
      }
      const stepMany = (count) => {
        stopAuto()
        for (let i = 0; i < count; i += 1) model.step()
        paint()
      }
      q('sigma').addEventListener('input', () => {
        sigma = Number(q('sigma').value) || 2
        model.sigma = sigma
        stopAuto()
        model.reset()
        paint()
      })
      q('alpha').addEventListener('input', () => {
        alpha = Number(q('alpha').value) || 0
        model.alpha = alpha
        stopAuto()
        model.reset()
        paint()
      })
      q('step10').addEventListener('click', () => stepMany(10))
      q('step50').addEventListener('click', () => stepMany(50))
      q('auto').addEventListener('click', () => { if (autoTimer) stopAuto(); else startAuto() })
      q('prior').addEventListener('click', () => {
        showPrior = !showPrior
        q('prior').setAttribute('aria-pressed', String(showPrior))
        paint()
      })
      q('reset').addEventListener('click', () => {
        stopAuto()
        model.reset()
        paint()
      })
      q('defaults').addEventListener('click', () => {
        stopAuto()
        model.resetData()
        paint()
      })
      q('field').addEventListener('click', (event) => {
        const rect = event.currentTarget.getBoundingClientRect()
        const u = (event.clientX - rect.left) / rect.width
        const v = 1 - (event.clientY - rect.top) / rect.height
        if (u < 0 || u > 1 || v < 0 || v > 1) return
        const cell = model.cellOf(u, v)
        if (model.data.has(cell)) {
          if (model.data.size <= 1) {
            q('hint').textContent = '至少保留一个示范点。'
            return
          }
          model.data.delete(cell)
        } else {
          if (model.data.size >= 9) {
            q('hint').textContent = '示范点最多 9 个。'
            return
          }
          model.data.add(cell)
        }
        stopAuto()
        model.reset()
        paint()
      })
      lab.onPrediction = () => updatePredictionNote()
      lab.dialog.addEventListener('close', stopAuto)
      const stopPreview = setupI2Peek(lab.host.querySelector('.rlw-lab-peek'), lab.isOpen)
      paint()
      return () => {
        stopAuto()
        stopPreview()
        lab.dispose()
      }
    }

    function mountI3Experiment(host) {
      const meta = LAB_META.i3
      const lab = createLabChrome(host, 'i3', meta)
      const q = (name) => lab.dialog.querySelector(`[data-i3="${name}"]`)
      lab.stage.innerHTML = `
        <div class="rlw-lab-stack">
          <div>
            <div class="rlw-lab-trace-head"><span>生成轨迹 / ROLLOUTS</span><span>每行一条，绿=示范者分布内，红=已走偏</span></div>
            <div class="rlw-lab-canvas-wrap"><canvas data-i3="grid"></canvas></div>
          </div>
          <div>
            <div class="rlw-lab-trace-head"><span>累计代价 / CUMULATIVE COST</span><span>白=解析 · 琥珀=模拟 · 灰虚线=错误不传播</span></div>
            <div class="rlw-lab-canvas-wrap"><canvas data-i3="curve"></canvas></div>
          </div>
        </div>
      `
      lab.side.innerHTML = `
        <div class="rlw-lab-big">
          <div class="rlw-lab-metric" data-tone="data"><span>解析累计代价</span><b data-i3="mAnalytic">--</b></div>
          <div class="rlw-lab-metric" data-tone="warn"><span>模拟平均</span><b data-i3="mSim">--</b></div>
          <div class="rlw-lab-metric"><span>错误不传播 εT</span><b data-i3="mNaive">--</b></div>
          <div class="rlw-lab-metric" data-tone="good"><span>放大倍数</span><b data-i3="mRatio">--</b></div>
        </div>
        <div class="rlw-lab-statline">
          <span>T 翻倍 → 代价 × <b data-i3="mDouble">--</b></span>
          <span>r = <b data-i3="rVal">0.00</b></span>
        </div>
        <div class="rlw-lab-controls">
          <div class="rlw-lab-control">
            <label for="${lab.uid}-T">长度 T <b data-i3="tText">100</b></label>
            <input id="${lab.uid}-T" data-i3="T" type="range" min="20" max="200" step="10" value="100">
          </div>
          <div class="rlw-lab-control">
            <label for="${lab.uid}-e">单步错误率 ε <b data-i3="eText">0.002</b></label>
            <input id="${lab.uid}-e" data-i3="e" type="range" min="0.002" max="0.05" step="0.002" value="0.002">
          </div>
          <div class="rlw-lab-control">
            <label for="${lab.uid}-r">自恢复率 r <b data-i3="rText">0.00</b></label>
            <input id="${lab.uid}-r" data-i3="r" type="range" min="0" max="0.2" step="0.01" value="0">
          </div>
          <div class="rlw-lab-btnrow">
            <button type="button" class="rlw-lab-btn" data-i3="resample">重新采样</button>
          </div>
        </div>
        <div class="rlw-lab-hint" data-i3="hint"></div>
        <div class="rlw-lab-prednote" data-i3="predNote"></div>
        <div class="rlw-lab-note">r=0 是 Ross 的最坏情形；r 调高抽象地对应“模型在自己的前缀上被训练过”。解析曲线是期望，模拟会抖动。</div>
      `
      const gridView = labCanvas(q('grid'), 720, 250)
      const curveView = labCanvas(q('curve'), 720, 220)
      let last = null
      const updatePredictionNote = () => {
        const label = lab.predictionLabel()
        if (!label) {
          q('predNote').textContent = '先猜：长度 T 翻倍，累计代价大约翻几倍？'
          return
        }
        if (!last) {
          q('predNote').textContent = `你的预测：${label}`
          return
        }
        q('predNote').textContent = `你的预测：${label} · 当前 T 翻倍 → 代价 ×${last.doubling.toFixed(1)}（r=${last.r.toFixed(2)}）`
      }
      const drawCurve = (stats) => {
        const { ctx, w, h } = curveView
        ctx.clearRect(0, 0, w, h)
        ctx.fillStyle = '#040b12'
        ctx.fillRect(0, 0, w, h)
        const left = 48
        const right = 14
        const top = 22
        const bottom = 30
        const plotW = w - left - right
        const plotH = h - top - bottom
        const ymax = Math.max(stats.lastAnalytic, stats.lastSim, stats.lastNaive) * 1.12
        const X = (t) => left + (plotW * t) / (stats.T - 1)
        const Y = (value) => top + plotH * (1 - value / ymax)
        ctx.strokeStyle = 'rgba(125,227,212,.1)'
        ctx.lineWidth = 1
        for (let i = 0; i <= 4; i += 1) {
          const y = top + (plotH * i) / 4
          ctx.beginPath(); ctx.moveTo(left, y); ctx.lineTo(w - right, y); ctx.stroke()
        }
        ctx.strokeStyle = 'rgba(125,227,212,.28)'
        ctx.beginPath()
        ctx.moveTo(left, top)
        ctx.lineTo(left, top + plotH)
        ctx.lineTo(w - right, top + plotH)
        ctx.stroke()
        const line = (getValue, color, width, dash) => {
          ctx.strokeStyle = color
          ctx.lineWidth = width
          ctx.setLineDash(dash || [])
          ctx.beginPath()
          for (let t = 0; t < stats.T; t += 1) {
            const x = X(t)
            const y = Y(getValue(t))
            if (t) ctx.lineTo(x, y)
            else ctx.moveTo(x, y)
          }
          ctx.stroke()
          ctx.setLineDash([])
        }
        line((t) => stats.naive(t), 'rgba(145,165,168,.8)', 1.2, [4, 4])
        line((t) => stats.mean[t], '#f0b45e', 2.2)
        line((t) => stats.analytic[t], '#eafffb', 1.5)
        ctx.fillStyle = '#8ea9aa'
        ctx.font = '500 11px ui-monospace, monospace'
        ctx.fillText('位置 t →', w - 90, h - 8)
        ctx.fillText(ymax.toFixed(1), 8, top + 8)
        ctx.fillStyle = '#eafffb'
        ctx.fillText('解析', left + 8, 14)
        ctx.fillStyle = '#f0b45e'
        ctx.fillText('模拟', left + 50, 14)
        ctx.fillStyle = '#8ea9aa'
        ctx.fillText('εt', left + 92, 14)
      }
      const drawGrid = (stats) => {
        const { ctx, w, h } = gridView
        ctx.clearRect(0, 0, w, h)
        ctx.fillStyle = '#040b12'
        ctx.fillRect(0, 0, w, h)
        const cellW = w / stats.T
        const cellH = h / stats.show
        for (let k = 0; k < stats.show; k += 1) {
          for (let t = 0; t < stats.T; t += 1) {
            ctx.fillStyle = stats.shown[k * stats.T + t] ? '#ff8383' : '#4fd6a0'
            ctx.fillRect(t * cellW, k * cellH, Math.ceil(cellW), Math.ceil(cellH))
          }
        }
      }
      const compute = () => {
        const T = Number(q('T').value) || 100
        const e = Number(q('e').value) || 0.002
        const r = Number(q('r').value) || 0
        q('tText').textContent = String(T)
        q('eText').textContent = e.toFixed(3)
        q('rText').textContent = r.toFixed(2)
        q('rVal').textContent = r.toFixed(2)
        const R = 320
        const show = 80
        const mean = new Float64Array(T)
        const shown = new Uint8Array(show * T)
        for (let k = 0; k < R; k += 1) {
          let off = 0
          let cum = 0
          for (let t = 0; t < T; t += 1) {
            if (!off) {
              if (Math.random() < e) off = 1
            } else if (Math.random() < r) off = 0
            cum += off
            mean[t] += cum / R
            if (k < show) shown[k * T + t] = off
          }
        }
        const analytic = new Float64Array(T)
        let p = 0
        let c = 0
        for (let t = 0; t < T; t += 1) {
          p = (1 - p) * e + p * (1 - r)
          c += p
          analytic[t] = c
        }
        const naive = (t) => e * (t + 1)
        const lastAnalytic = analytic[T - 1]
        const lastSim = mean[T - 1]
        const lastNaive = e * T
        const halfIndex = Math.max(0, Math.floor(T / 2) - 1)
        const doubling = lastAnalytic / Math.max(1e-12, analytic[halfIndex])
        last = { T, e, r, show, shown, mean, analytic, naive, lastAnalytic, lastSim, lastNaive, doubling }
        q('mAnalytic').textContent = lastAnalytic.toFixed(2)
        q('mSim').textContent = lastSim.toFixed(2)
        q('mNaive').textContent = lastNaive.toFixed(2)
        q('mRatio').textContent = `×${(lastAnalytic / Math.max(1e-9, lastNaive)).toFixed(1)}`
        q('mDouble').textContent = doubling.toFixed(1)
        let hint
        if (r < 0.005) hint = 'r=0：走偏后永远不回来，这是 Ross 的最坏情形。εT≪1 时累计代价≈εT²/2，放大倍数≈(T+1)/2；εT 较大时曲线会饱和（代价不超过 T）。'
        else hint = `r=${r.toFixed(2)}：走偏后每步有 ${(r * 100).toFixed(0)}% 概率被拉回。曲线从二次增长开始变回近似线性。`
        q('hint').textContent = hint
        drawGrid(last)
        drawCurve(last)
        updatePredictionNote()
      }
      q('T').addEventListener('input', compute)
      q('e').addEventListener('input', compute)
      q('r').addEventListener('input', compute)
      q('resample').addEventListener('click', compute)
      lab.onPrediction = () => updatePredictionNote()
      const stopPreview = setupI3Peek(lab.host.querySelector('.rlw-lab-peek'), lab.isOpen)
      compute()
      return () => {
        stopPreview()
        lab.dispose()
      }
    }


    function mountT1Lab(host) {
      ensureT1LabStyles()
      host.classList.add('rlw-experiment-lab')
      const labBase = (host.getAttribute('data-lab-url') || 'http://127.0.0.1:8765').replace(/\/+$/, '')
      const openUrl = `${labBase}/`
      const embedUrl = `${openUrl}?embed=1`
      const uid = `rlw-t1-${Math.random().toString(36).slice(2, 8)}`
      const titleId = `${uid}-title`
      host.innerHTML = `
        <section class="rlw-lab-window" aria-label="动手训练 T1：过滤式 SFT">
          <div class="rlw-lab-frame">
            <div class="rlw-lab-glass">
              <div class="rlw-lab-bar">
                <span class="rlw-lab-bar-left"><i class="rlw-lab-led" aria-hidden="true"></i><span>TRAINING LAB // T1</span></span>
                <span class="rlw-lab-bar-right"><span class="rlw-lab-mode">2–4h · 多轮</span><span class="rlw-lab-state-text">待机</span></span>
              </div>
              <div class="rlw-lab-viewport">
                <div class="rlw-t1-launch-body">
                  <div class="rlw-lab-eyebrow">EXPERIMENT T1 · FILTERED SFT</div>
                  <h3>过滤式 SFT</h3>
                  <p>打开实验视窗：看代码、连接 Google Colab，远端跑训练并取回结果与日志。</p>
                  <div class="rlw-t1-split-mini" aria-hidden="true"><span>CODE</span><i>⇄</i><span>WORKBENCH</span></div>
                </div>
              </div>
              <div class="rlw-lab-console">
                <div class="rlw-lab-predict-q"><span class="rlw-lab-quote">实验视窗</span>多轮循环 · Google Colab 远端 · 自动启动本机控制台</div>
                <div class="rlw-lab-actions">
                  <span class="rlw-lab-stamp">COLAB MCP · T4 · 自动启动 8765</span>
                  <button type="button" class="rlw-lab-enter rlw-t1-enter">打开实验视窗 <span class="rlw-lab-arrow" aria-hidden="true">↗</span></button>
                </div>
              </div>
            </div>
          </div>
        </section>
      `
      const dialog = document.createElement('dialog')
      dialog.className = 'rlw-lab-dialog rlw-t1-dialog'
      dialog.setAttribute('aria-labelledby', titleId)
      dialog.innerHTML = `
        <div class="rlw-lab-shell rlw-t1-shell">
          <header class="rlw-lab-head">
            <div class="rlw-lab-heading">
              <div class="rlw-lab-eyebrow">LAB WINDOW // T1 · FILTERED SFT</div>
              <h2 id="${titleId}">动手训练 T1 · 过滤式 SFT</h2>
            </div>
            <div class="rlw-lab-head-right">
              <a class="rlw-lab-close rlw-t1-open" href="${labEsc(openUrl)}" target="_blank" rel="noreferrer">在新标签打开 ↗</a>
              <button type="button" class="rlw-lab-close rlw-t1-close">× 返回书页</button>
            </div>
          </header>
          <div class="rlw-t1-hint">实验视窗由 <code>labs/ch01-filtered-sft</code> 提供；打开时自动启动本机控制台，远端训练在视窗内连接 Google Colab。</div>
          <div class="rlw-t1-frame-wrap">
            <iframe class="rlw-t1-frame" title="T1 过滤式 SFT 训练视窗"></iframe>
            <div class="rlw-t1-loading" hidden>正在启动 T1 控制台…</div>
          </div>
        </div>
      `
      document.body.appendChild(dialog)
      const stateText = host.querySelector('.rlw-lab-state-text')
      const iframe = dialog.querySelector('.rlw-t1-frame')
      const loading = dialog.querySelector('.rlw-t1-loading')
      const hint = dialog.querySelector('.rlw-t1-hint')
      const closeButton = dialog.querySelector('.rlw-t1-close')
      const onMessage = (event) => {
        if (event.source !== iframe.contentWindow) return
        const data = event.data
        if (data && data.type === 'rlw-t1-close') dialog.close()
      }
      window.addEventListener('message', onMessage)
      const scroller = host.closest('.rlw-main')
      let previousOverflow = null
      let locked = false
      let starting = false
      let labReady = false
      function lockScroll() {
        if (!scroller || locked) return
        previousOverflow = scroller.style.overflow
        scroller.style.overflow = 'hidden'
        locked = true
      }
      function unlockScroll() {
        if (!scroller || !locked) return
        scroller.style.overflow = previousOverflow || ''
        locked = false
      }
      async function open() {
        if (dialog.open) return
        if (starting) return
        if (labReady) {
          dialog.showModal()
          lockScroll()
          if (stateText) stateText.textContent = '已打开'
          return
        }
        starting = true
        if (stateText) stateText.textContent = '启动中…'
        hint.innerHTML = '正在启动本机 T1 控制台；首次启动需要几秒。'
        if (loading) {
          loading.hidden = false
          loading.textContent = '正在启动 T1 控制台…'
        }
        dialog.showModal()
        lockScroll()
        try {
          await api('/lab/t1/start', { method: 'POST' })
          iframe.src = embedUrl
          labReady = true
          hint.innerHTML = '实验视窗由 <code>labs/ch01-filtered-sft</code> 提供；本机控制台已自动启动，远端训练在视窗内连接 Google Colab。'
        } catch (error) {
          if (stateText) stateText.textContent = '启动失败'
          hint.innerHTML = `自动启动训练台失败：${labEsc(error.message || error)}。可在终端运行 <code>cd labs/ch01-filtered-sft &amp;&amp; python lab_server.py --port 8765</code> 后重试。`
          if (loading) loading.textContent = '启动失败，请查看上方提示'
        } finally {
          starting = false
        }
      }
      iframe.addEventListener('load', () => {
        if (loading) loading.hidden = true
        if (dialog.open && stateText) stateText.textContent = '已打开'
      })
      closeButton.addEventListener('click', () => dialog.close())
      dialog.addEventListener('click', (event) => { if (event.target === dialog) dialog.close() })
      dialog.addEventListener('close', () => {
        unlockScroll()
        if (stateText) stateText.textContent = '待机'
      })
      host.querySelector('.rlw-t1-enter').addEventListener('click', open)
      const stop = (event) => event.stopPropagation()
      const stopEvents = ['mousedown', 'mouseup', 'click', 'pointerdown']
      for (const name of stopEvents) host.addEventListener(name, stop)
      return () => {
        if (dialog.open) dialog.close()
        unlockScroll()
        for (const name of stopEvents) host.removeEventListener(name, stop)
        if (dialog.parentNode) dialog.parentNode.removeChild(dialog)
        host.innerHTML = ''
      }
    }

    function mountLearningExperiment(host) {
      const kind = host.getAttribute('data-rlw-experiment') || ''
      if (kind === 'i5') return mountI5Experiment(host)
      if (kind === 'i4') return mountI4Experiment(host)
      if (kind === 'i6') return mountI6Experiment(host)
      if (kind === 'i1') return mountI1Experiment(host)
      if (kind === 'i2') return mountI2Experiment(host)
      if (kind === 'i3') return mountI3Experiment(host)
      if (kind === 't1') return mountT1Lab(host)
      return undefined
    }

    const TREE_TYPE_LABELS = {
      prerequisite: '前置',
      part_of: '组成',
      contrast: '对比',
      proposes: '提出',
      supports: '支撑',
      critiques: '批评',
      implements: '实现',
    }
    const TREE_ROLE_LABELS = {
      definition: '定义',
      mechanism: '机制',
      example: '例子',
      failure: '失效',
      contrast: '对比',
      practice: '练习',
    }

    function treeEdgeKey(from, type, to) {
      if (type === 'contrast' && String(from) > String(to)) return `${to}|${type}|${from}`
      return `${from}|${type}|${to}`
    }

    function treeTargetKey(target) {
      if (target?.kind === 'concept') return target.id
      if (target?.kind === 'edge') return treeEdgeKey(target.from, target.type, target.to)
      return ''
    }

    /**
     * 焦点 + 展开的图布局。节点位置用百分比，SVG 线和 HTML 节点共用同一套坐标；
     * 不做默认铺满的力导向线团（docs/design/20 §5.1）。
     */
    function buildTreeGraph({ nodes, edges, focusId, expanded }) {
      const list = Array.isArray(nodes) ? nodes : []
      const edgeList = Array.isArray(edges) ? edges : []
      const nodeMap = new Map(list.map((node) => [node.id, node]))
      if (!list.length) return { focusId: '', nodes: [], edges: [], positions: new Map() }
      let focus = nodeMap.get(focusId) || null
      if (!focus) {
        // 默认落在有关联论文的概念上，让“概念—论文”的关系一眼可见。
        const paperIds = new Set(list.filter((node) => node.type === 'paper').map((node) => node.id))
        const hasPaperEdge = (node) => edgeList.some((edge) => (
          (edge.from === node.id && paperIds.has(edge.to)) || (edge.to === node.id && paperIds.has(edge.from))
        ))
        focus = list.find((node) => node.type === 'concept' && node.status === 'proposed' && hasPaperEdge(node))
          || list.find((node) => node.type === 'concept' && hasPaperEdge(node))
          || list.find((node) => node.type === 'concept' && node.status === 'proposed')
          || list.find((node) => node.type === 'concept')
          || list.find((node) => node.status === 'proposed')
          || list[0]
      }
      const adjacency = new Map()
      const link = (a, b) => {
        if (!adjacency.has(a)) adjacency.set(a, new Set())
        adjacency.get(a).add(b)
      }
      for (const edge of edgeList) {
        if (!nodeMap.has(edge.from) || !nodeMap.has(edge.to)) continue
        link(edge.from, edge.to)
        link(edge.to, edge.from)
      }
      const ring1Ids = [...(adjacency.get(focus.id) || [])].filter((id) => nodeMap.has(id) && id !== focus.id).slice(0, 10)
      const ring1 = new Set(ring1Ids)
      const expandedIds = new Set([focus.id, ...(Array.isArray(expanded) ? expanded : [])].filter((id) => nodeMap.has(id)))
      const ring2Ids = []
      for (const id of expandedIds) {
        for (const other of adjacency.get(id) || []) {
          if (other === focus.id || ring1.has(other) || ring2Ids.includes(other)) continue
          if (!nodeMap.has(other)) continue
          ring2Ids.push(other)
          if (ring2Ids.length >= 14) break
        }
        if (ring2Ids.length >= 14) break
      }
      const positions = new Map()
      positions.set(focus.id, { x: 50, y: 50 })
      const place = (ids, rx, ry, offset) => {
        if (!ids.length) return
        if (ids.length === 1) {
          positions.set(ids[0], { x: 50, y: offset === 0 ? 18 : 82 })
          return
        }
        ids.forEach((id, index) => {
          const angle = -Math.PI / 2 + offset + (index * Math.PI * 2) / ids.length
          const x = 50 + rx * Math.cos(angle)
          const y = 50 + ry * Math.sin(angle)
          positions.set(id, { x: Math.max(10, Math.min(90, x)), y: Math.max(12, Math.min(88, y)) })
        })
      }
      place(ring1Ids, 31, 34, 0)
      place(ring2Ids, 41, 40, Math.PI / 8)
      const visibleNodes = [focus, ...ring1Ids.map((id) => nodeMap.get(id)), ...ring2Ids.map((id) => nodeMap.get(id))]
      const visibleEdges = edgeList.filter((edge) => positions.has(edge.from) && positions.has(edge.to))
      return { focusId: focus.id, nodes: visibleNodes, edges: visibleEdges, positions }
    }

    const RUNWAY_COLORS = [
      { key: 'blue', primary: '#3562d8', primaryDeep: '#2c50bb', electric: '#5f85ff', sky: '#a9c2ff', tint: '#dbe7ff', marker: '#c9dcff', rgb: '95,133,255' },
      { key: 'red', primary: '#c0392b', primaryDeep: '#9f2b21', electric: '#ff6f5e', sky: '#ffb4a8', tint: '#ffe0db', marker: '#ffc9c0', rgb: '255,111,94' },
      { key: 'green', primary: '#1f7a4c', primaryDeep: '#155f3a', electric: '#63e29b', sky: '#b4f4cd', tint: '#dbf6e6', marker: '#c6f1d7', rgb: '99,226,155' },
      { key: 'magenta', primary: '#b02a6b', primaryDeep: '#8c2056', electric: '#ff73c6', sky: '#ffbce2', tint: '#ffe0ef', marker: '#ffc9e4', rgb: '255,115,198' },
      { key: 'amber', primary: '#a65a00', primaryDeep: '#844700', electric: '#ffb52e', sky: '#ffd79e', tint: '#ffe9cb', marker: '#ffd9a6', rgb: '255,181,46' },
      { key: 'violet', primary: '#5a3fc0', primaryDeep: '#4830a0', electric: '#b79cff', sky: '#d9ccff', tint: '#e8e0ff', marker: '#d8ccff', rgb: '183,156,255' },
    ]
    const RUNWAY_FOCAL = 1000
    const RUNWAY_DOCK = 1200
    const RUNWAY_GATE_BACK = 520
    const RUNWAY_ENTRY = 3600
    const RUNWAY_EXIT = 9000
    const RUNWAY_INTRO = 2800
    const RUNWAY_SPEED = 5200
    const RUNWAY_BOOST = 9400
    const RUNWAY_NEAR = 120
    const RUNWAY_FAR = 12000
    const RUNWAY_CANVAS_SCALE = 0.72
    const RUNWAY_CARD_NEAR = 520
    const RUNWAY_CARD_FAR = 10000
    const RUNWAY_MIN_WIDTH = 400
    const RUNWAY_TIGHT_WIDTH = 1180
    const RUNWAY_NARROW_WIDTH = 760
    const RUNWAY_ULTRA_WIDTH = 560

    function runwayColorOf(chapter, index) {
      const wanted = String((chapter && chapter.palette) || '').toLowerCase()
      for (let i = 0; i < RUNWAY_COLORS.length; i += 1) {
        if (RUNWAY_COLORS[i].key === wanted) return RUNWAY_COLORS[i]
      }
      return RUNWAY_COLORS[index % RUNWAY_COLORS.length]
    }

    function runwaySectionParts(text) {
      const raw = String(text || '').trim()
      const match = /^(\d+(?:\.\d+)*)\s*[.、:：]?\s+(.*)$/.exec(raw)
      if (match && match[2]) return { num: match[1], title: match[2] }
      return { num: '', title: raw }
    }

    function runwayPad2(value) {
      return String(value).padStart(2, '0')
    }

    function useRunwayMedia(query) {
      const [matches, setMatches] = React.useState(() => {
        try { return window.matchMedia(query).matches } catch { return false }
      })
      React.useEffect(() => {
        let media
        try { media = window.matchMedia(query) } catch { return undefined }
        const onChange = () => setMatches(media.matches)
        onChange()
        if (media.addEventListener) media.addEventListener('change', onChange)
        else if (media.addListener) media.addListener(onChange)
        return () => {
          if (media.removeEventListener) media.removeEventListener('change', onChange)
          else if (media.removeListener) media.removeListener(onChange)
        }
      }, [query])
      return matches
    }

    function paintRunwayBackdrop(ctx, width, height, dpr, data, position) {
      if (!ctx || !width || !height) return
      const items = (data && data.items) || []
      const zones = (data && data.zones) || []
      const stops = (data && data.stops) || []
      const f = RUNWAY_FOCAL
      const cx = width / 2
      const cy = height * 0.48
      const WX = 800
      const FY = 420
      const CY = -470
      const near = Math.max(RUNWAY_NEAR, (FY * f) / Math.max(1, height - cy + 40))
      const far = RUNWAY_FAR
      const mono = '"DejaVu Sans Mono", ui-monospace, "SF Mono", Menlo, Consolas, monospace'
      const rgba = (rgb, alpha) => `rgba(${rgb},${alpha})`
      const pt = (x, y, d) => [cx + (x * f) / d, cy + (y * f) / d]
      const polygon = (points, fillStyle) => {
        ctx.beginPath()
        ctx.moveTo(points[0][0], points[0][1])
        for (let i = 1; i < points.length; i += 1) ctx.lineTo(points[i][0], points[i][1])
        ctx.closePath()
        ctx.fillStyle = fillStyle
        ctx.fill()
      }
      const clamp01 = (value) => Math.max(0, Math.min(1, value))

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      ctx.globalAlpha = 1
      ctx.fillStyle = '#0f1115'
      ctx.fillRect(0, 0, width, height)

      polygon([pt(-WX, FY, near), pt(WX, FY, near), pt(WX, FY, far), pt(-WX, FY, far)], '#141a24')

      ctx.strokeStyle = 'rgba(169,194,255,.38)'
      ctx.lineWidth = 1
      for (const x of [-WX, WX]) {
        const pNearTop = pt(x, CY, near)
        const pNearBottom = pt(x, FY, near)
        ctx.beginPath()
        ctx.moveTo(pNearTop[0], pNearTop[1])
        ctx.lineTo(pNearBottom[0], pNearBottom[1])
        ctx.lineTo(pt(x, FY, far)[0], pt(x, FY, far)[1])
        ctx.stroke()
      }

      const draws = zones.map((zone, index) => {
        const a = Math.max(zone.start - position, near)
        const b = Math.min(zone.end - position, far)
        return { zone, item: items[index], a, b }
      }).filter((entry) => entry.item && entry.b > entry.a).sort((left, right) => right.b - left.b)

      for (const entry of draws) {
        const { a, b, item } = entry
        const rgb = item.palette.rgb
        polygon([pt(-WX, FY, a), pt(WX, FY, a), pt(WX, FY, b), pt(-WX, FY, b)], rgba(rgb, 0.2))
        for (const x of [-WX, WX]) {
          const baseFrom = pt(x, FY, a)
          const baseTo = pt(x, FY, b)
          ctx.beginPath()
          ctx.strokeStyle = rgba(rgb, 0.5)
          ctx.lineWidth = 2
          ctx.moveTo(baseFrom[0], baseFrom[1])
          ctx.lineTo(baseTo[0], baseTo[1])
          ctx.stroke()
          const midFrom = pt(x, 0, a)
          const midTo = pt(x, 0, b)
          ctx.beginPath()
          ctx.strokeStyle = rgba(rgb, 0.2)
          ctx.lineWidth = 1
          ctx.moveTo(midFrom[0], midFrom[1])
          ctx.lineTo(midTo[0], midTo[1])
          ctx.stroke()
        }

        const laneNear = pt(0, FY, a)
        const laneFar = pt(0, FY, b)
        const laneNearW = Math.max(1, 11 * f / a)
        const laneFarW = Math.max(0.6, 11 * f / b)
        polygon([
          [laneNear[0] - laneNearW / 2, laneNear[1]],
          [laneNear[0] + laneNearW / 2, laneNear[1]],
          [laneFar[0] + laneFarW / 2, laneFar[1]],
          [laneFar[0] - laneFarW / 2, laneFar[1]],
        ], rgba(rgb, 0.36))
        ctx.beginPath()
        ctx.moveTo(laneNear[0], laneNear[1])
        ctx.lineTo(laneFar[0], laneFar[1])
        ctx.strokeStyle = 'rgba(255,255,255,.8)'
        ctx.lineWidth = Math.max(0.5, 1.5 * f / Math.max(a, 600))
        ctx.stroke()
      }

      ctx.save()
      ctx.lineWidth = 1
      ctx.strokeStyle = 'rgba(169,194,255,.12)'
      ctx.beginPath()
      for (let z = Math.ceil((position + near) / 520) * 520; z < position + far; z += 520) {
        const d = z - position
        const left = pt(-WX, FY, d)
        const right = pt(WX, FY, d)
        ctx.moveTo(left[0], left[1])
        ctx.lineTo(right[0], right[1])
      }
      ctx.stroke()

      ctx.beginPath()
      for (let z = Math.ceil((position + near) / 660) * 660; z < position + far; z += 660) {
        const d = z - position
        const left = pt(-WX, CY, d)
        const right = pt(WX, CY, d)
        ctx.moveTo(left[0], left[1])
        ctx.lineTo(right[0], right[1])
      }
      ctx.stroke()

      ctx.beginPath()
      for (let z = Math.ceil((position + near) / 520) * 520; z < position + far; z += 520) {
        const d = z - position
        for (const x of [-WX, WX]) {
          const top = pt(x, CY, d)
          const bottom = pt(x, FY, d)
          ctx.moveTo(top[0], top[1])
          ctx.lineTo(bottom[0], bottom[1])
        }
      }
      ctx.strokeStyle = 'rgba(169,194,255,.1)'
      ctx.stroke()

      ctx.beginPath()
      for (const y of [CY * 0.55, 0, FY * 0.55]) {
        for (const x of [-WX, WX]) {
          const from = pt(x, y, near)
          const to = pt(x, y, far)
          ctx.moveTo(from[0], from[1])
          ctx.lineTo(to[0], to[1])
        }
      }
      ctx.stroke()

      ctx.beginPath()
      for (const x of [-WX * 0.66, -WX * 0.33, 0, WX * 0.33, WX * 0.66]) {
        const from = pt(x, FY, near)
        const to = pt(x, FY, far)
        ctx.moveTo(from[0], from[1])
        ctx.lineTo(to[0], to[1])
      }
      ctx.stroke()
      ctx.restore()

      ctx.save()
      ctx.lineWidth = 1
      ctx.strokeStyle = 'rgba(169,194,255,.36)'
      for (const x of [-WX, WX]) {
        for (const y of [CY, FY]) {
          const from = pt(x, y, near)
          const to = pt(x, y, far)
          ctx.beginPath()
          ctx.moveTo(from[0], from[1])
          ctx.lineTo(to[0], to[1])
          ctx.stroke()
        }
      }
      ctx.restore()

      const stations = items.map((item, index) => ({
        item,
        index,
        dCard: stops[index] + RUNWAY_DOCK - position,
        dGate: stops[index] + RUNWAY_DOCK + RUNWAY_GATE_BACK - position,
      })).sort((left, right) => right.dGate - left.dGate)
      for (const station of stations) {
        const { item, index, dCard, dGate } = station
        const rgb = item.palette.rgb
        const fade = clamp01((far - dGate) / 2800) * clamp01((dGate - near - 240) / 720)
        if (dGate > near + 260 && dGate < far - 300 && fade > 0.01) {
          const scale = f / dGate
          const gateHalf = 700
          const topY = -430
          const bottomY = 390
          const leftTop = pt(-gateHalf, topY, dGate)
          const rightTop = pt(gateHalf, topY, dGate)
          const leftBottom = pt(-gateHalf, bottomY, dGate)
          const rightBottom = pt(gateHalf, bottomY, dGate)

          ctx.save()
          ctx.globalAlpha = fade
          ctx.strokeStyle = rgba(rgb, 0.3)
          ctx.lineWidth = 4
          ctx.strokeRect(leftTop[0], leftTop[1], rightBottom[0] - leftTop[0], leftBottom[1] - leftTop[1])
          ctx.strokeStyle = rgba(rgb, 0.85)
          ctx.lineWidth = 1.2
          ctx.strokeRect(leftTop[0], leftTop[1], rightBottom[0] - leftTop[0], leftBottom[1] - leftTop[1])

          for (const x of [-WX, WX]) {
            const top = pt(x, CY, dGate)
            const bottom = pt(x, FY, dGate)
            ctx.beginPath()
            ctx.strokeStyle = rgba(rgb, 0.36)
            ctx.lineWidth = 3
            ctx.moveTo(top[0], top[1])
            ctx.lineTo(bottom[0], bottom[1])
            ctx.stroke()
            ctx.beginPath()
            ctx.strokeStyle = rgba(rgb, 0.78)
            ctx.lineWidth = 1
            ctx.moveTo(top[0], top[1])
            ctx.lineTo(bottom[0], bottom[1])
            ctx.stroke()
          }

          const barLeft = pt(-260, topY, dGate)
          const barRight = pt(260, topY, dGate)
          ctx.beginPath()
          ctx.strokeStyle = rgba(rgb, 0.24)
          ctx.lineWidth = 8
          ctx.moveTo(barLeft[0], barLeft[1])
          ctx.lineTo(barRight[0], barRight[1])
          ctx.stroke()
          ctx.beginPath()
          ctx.strokeStyle = 'rgba(255,255,255,.9)'
          ctx.lineWidth = 1.6
          ctx.moveTo(barLeft[0], barLeft[1])
          ctx.lineTo(barRight[0], barRight[1])
          ctx.stroke()

          const floorBarLeft = pt(-gateHalf, FY - 6, dGate)
          const floorBarRight = pt(gateHalf, FY - 6, dGate)
          ctx.beginPath()
          ctx.strokeStyle = rgba(rgb, 0.3)
          ctx.lineWidth = 2
          ctx.moveTo(floorBarLeft[0], floorBarLeft[1])
          ctx.lineTo(floorBarRight[0], floorBarRight[1])
          ctx.stroke()

          const labelSize = Math.max(10, Math.round(28 * scale))
          ctx.font = `600 ${labelSize}px ${mono}`
          ctx.textAlign = 'left'
          ctx.textBaseline = 'alphabetic'
          ctx.fillStyle = rgba(rgb, 0.88)
          ctx.fillText(`CH ${runwayPad2(index + 1)}`, leftBottom[0] + 10, leftBottom[1] - 10)
          ctx.textAlign = 'right'
          ctx.fillStyle = rgba('169,194,255', 0.8)
          ctx.fillText(item.read ? 'READ' : 'OPEN', rightBottom[0] - 10, rightBottom[1] - 10)
          ctx.restore()
        }
        if (dCard > near + 420 && dCard + 180 < far) {
          const padNear = dCard - 180
          const padFar = dCard + 180
          const padPoints = [pt(-380, FY, padNear), pt(380, FY, padNear), pt(380, FY, padFar), pt(-380, FY, padFar)]
          polygon(padPoints, rgba(rgb, 0.26))
          ctx.beginPath()
          ctx.moveTo(padPoints[0][0], padPoints[0][1])
          for (let pointIndex = 1; pointIndex < padPoints.length; pointIndex += 1) ctx.lineTo(padPoints[pointIndex][0], padPoints[pointIndex][1])
          ctx.closePath()
          ctx.strokeStyle = rgba(rgb, 0.9)
          ctx.lineWidth = 1.2
          ctx.stroke()
        }
      }
    }


    function chapterRouteLabel(title) {
      const full = chapterShortTitle(title)
      const head = full.split(/[：:，,；;·]/)[0].trim()
      return head.length >= 2 ? head : full
    }


    function RoutePlan(props) {
      const items = props.items || []
      const activeIndex = Number(props.activeIndex)
      const nextIndex = Number(props.nextIndex)
      const readCount = Number(props.readCount) || 0
      const chapterCount = Number.isFinite(Number(props.chapterCount))
        ? Number(props.chapterCount)
        : items.filter((item) => item.kind !== 'terminal').length
      const countLabel = props.countLabel || 'STATIONS'
      const nextItem = nextIndex >= 0 && nextIndex < items.length ? items[nextIndex] : null
      const nextNo = nextItem && Number.isFinite(Number(nextItem.index)) ? Number(nextItem.index) + 1 : (nextIndex >= 0 ? nextIndex + 1 : 0)
      const fallbackIndex = activeIndex >= 0 && activeIndex < items.length
        ? activeIndex
        : (nextIndex >= 0 && nextIndex < items.length ? nextIndex : 0)
      const [focusIndex, setFocusIndex] = React.useState(fallbackIndex)
      const routeRef = React.useRef(null)
      React.useEffect(() => {
        if (!props.open) return
        setFocusIndex(fallbackIndex)
      }, [props.open, fallbackIndex])
      React.useEffect(() => {
        if (!props.open) return undefined
        let frame = 0
        if (typeof window !== 'undefined' && typeof window.requestAnimationFrame === 'function') {
          frame = window.requestAnimationFrame(() => {
            const route = routeRef.current
            if (!route) return
            const target = route.querySelector('.rlw-rw-plan-stop.is-current') || route.querySelector('.rlw-rw-plan-stop.is-focus')
            if (!target) return
            const box = route.getBoundingClientRect()
            const rect = target.getBoundingClientRect()
            if (rect.top < box.top) route.scrollTop += rect.top - box.top - 6
            else if (rect.bottom > box.bottom) route.scrollTop += rect.bottom - box.bottom + 6
            if (rect.left < box.left) route.scrollLeft += rect.left - box.left - 6
            else if (rect.right > box.right) route.scrollLeft += rect.right - box.right + 6
          })
        }
        return () => {
          if (frame && typeof window.cancelAnimationFrame === 'function') window.cancelAnimationFrame(frame)
        }
      }, [props.open, fallbackIndex, items.length])
      React.useEffect(() => {
        if (!props.open) return undefined
        const onKeyDown = (event) => {
          if (event.key !== 'Escape' || event.defaultPrevented) return
          event.preventDefault()
          if (props.onClose) props.onClose()
        }
        window.addEventListener('keydown', onKeyDown)
        return () => window.removeEventListener('keydown', onKeyDown)
      }, [props.open, props.onClose])
      if (!props.open) return null
      const safeFocus = focusIndex >= 0 && focusIndex < items.length ? focusIndex : fallbackIndex
      const focusItem = items[safeFocus] || items[0] || null
      const focusIsTerminal = Boolean(focusItem && focusItem.kind === 'terminal')
      const focusCurrent = safeFocus === activeIndex
      const focusNext = safeFocus === nextIndex
      const focusNo = focusItem && Number.isFinite(Number(focusItem.index)) ? Number(focusItem.index) + 1 : safeFocus + 1
      const focusMeta = focusItem
        ? focusIsTerminal
          ? (focusItem.meta || '')
          : [focusItem.hours ? `${focusItem.hours}h` : null, `${focusItem.sectionCount} 节`, `${focusItem.notes} 条边注`].filter(Boolean).join(' · ')
        : '—'
      const focusKicker = focusItem
        ? [
            focusIsTerminal ? (focusItem.kicker || 'TERMINAL') : `CH ${runwayPad2(focusNo)}`,
            focusIsTerminal ? null : (focusItem.read ? '已读' : '未读'),
            focusCurrent ? '当前' : (focusNext ? '下一站' : null),
          ].filter(Boolean).join(' · ')
        : '—'
      const showCoins = props.coinsLit != null && props.totalCoins != null
      const hint = props.hint || (props.direct
        ? '点站台 → 直接进入该章并收起'
        : '点站台 → 飞过去并收起；停稳后再点章卡或按 ↵ 进入')
      const onRouteKeyDown = (event) => {
        if (!['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Home', 'End'].includes(event.key)) return
        const stops = Array.from(event.currentTarget.querySelectorAll('.rlw-rw-plan-stop'))
        if (!stops.length) return
        const current = stops.indexOf(document.activeElement)
        if (current < 0) return
        event.preventDefault()
        let target = current
        if (event.key === 'Home') target = 0
        else if (event.key === 'End') target = stops.length - 1
        else {
          const forward = event.key === 'ArrowRight' || event.key === 'ArrowDown'
          target = Math.max(0, Math.min(stops.length - 1, current + (forward ? 1 : -1)))
        }
        const nextStop = stops[target]
        if (nextStop && typeof nextStop.focus === 'function') nextStop.focus()
      }
      const dense = items.length > 7
      const stacked = items.length > 5 && Number(props.panelWidth) > 0 && Number(props.panelWidth) < RUNWAY_NARROW_WIDTH
      return h('section', {
        className: `rlw-rw-plan${dense ? ' is-dense' : ''}${stacked ? ' is-stacked' : ''}`,
        role: 'dialog',
        'aria-modal': 'true',
        'aria-labelledby': 'rlw-rw-plan-title',
      },
        h('header', { className: 'rlw-rw-plan-head' },
          h('div', { className: 'rlw-rw-plan-titleblock' },
            h('span', { className: 'rlw-rw-plan-kicker' }, 'FLIGHT PLAN'),
            h('h2', { id: 'rlw-rw-plan-title' }, '全程航迹'),
          ),
          h('div', { className: 'rlw-rw-plan-summary' },
            h('span', null, h('b', null, countLabel), runwayPad2(chapterCount)),
            h('span', null, h('b', null, 'READ'), `${runwayPad2(readCount)} / ${runwayPad2(chapterCount)}`),
            nextItem
              ? h('span', { className: 'rlw-rw-plan-summary-next' }, h('b', null, 'NEXT'), runwayPad2(nextNo))
              : null,
            showCoins
              ? h('span', { title: '读完一章、留下一道页边注、整理出一节知识树，各落一枚。' },
                  h('b', null, 'COINS'),
                  `${runwayPad2(Number(props.coinsLit) || 0)} / ${runwayPad2(Number(props.totalCoins) || 0)}`,
                )
              : null,
          ),
          h('button', {
            type: 'button',
            className: 'rlw-rw-plan-close',
            onClick: props.onClose,
            'aria-label': '收起全程航迹',
            autoFocus: true,
          }, h(Icon, { name: 'close', size: 16 })),
        ),
        h('div', {
          className: 'rlw-rw-plan-stage',
          onClick: (event) => {
            if (event.target === event.currentTarget && props.onClose) props.onClose()
          },
        },
          items.length
            ? h('div', {
                className: 'rlw-rw-plan-route',
                ref: routeRef,
                role: 'group',
                'aria-label': '章节航迹；左右键切换站台',
                onKeyDown: onRouteKeyDown,
              },
                items.map((item, index) => {
                  const terminal = item.kind === 'terminal'
                  const number = Number.isFinite(Number(item.index)) ? Number(item.index) + 1 : index + 1
                  const active = index === activeIndex
                  const isNext = index === nextIndex
                  const isFocus = index === safeFocus
                  const baseTag = terminal ? (item.tag || '') : ''
                  const tag = active ? '当前' : (isNext ? '下一站' : baseTag)
                  const tagClass = active ? ' is-current' : (isNext ? ' is-next' : '')
                  const action = item.ariaAction || (props.direct ? '进入该章' : '飞过去并收起航迹')
                  const key = item.chapter && item.chapter.id ? item.chapter.id : (item.id || index)
                  return h('button', {
                    key: `plan-${key}`,
                    type: 'button',
                    className: `rlw-rw-plan-stop${terminal ? ' is-terminal' : ''}${active ? ' is-current' : ''}${isNext ? ' is-next' : ''}${item.read ? ' is-read' : ''}${isFocus ? ' is-focus' : ''}`,
                    'data-rw-palette': item.palette ? item.palette.key : 'blue',
                    'aria-current': active ? 'true' : undefined,
                    'aria-label': terminal
                      ? `${item.title || item.label || '终点'}，${item.read ? '已点亮' : '未点亮'}。${action}。`
                      : `第 ${number} 章，${chapterShortTitle(item.chapter.title)}，${item.read ? '已读' : '未读'}${tag ? `，${tag}` : ''}。${action}。`,
                    title: terminal ? (item.title || item.label || '终点') : chapterShortTitle(item.chapter.title),
                    onMouseMove: () => setFocusIndex(index),
                    onFocus: () => setFocusIndex(index),
                    onClick: () => {
                      if (props.onPick) props.onPick(index)
                      if (props.onClose) props.onClose()
                    },
                  },
                    h('span', { className: 'rlw-rw-plan-stop-rail', 'aria-hidden': true },
                      h('span', { className: 'rlw-rw-plan-stop-line' }),
                      h('span', { className: 'rlw-rw-plan-stop-node' }),
                      active && props.showPet
                        ? h('span', { className: 'rlw-rw-plan-stop-pet' },
                            h('span', { className: 'rlw-rw-plan-stop-pet-inner' }, h(PetFace, { size: 34 })))
                        : null,
                    ),
                    h('span', { className: 'rlw-rw-plan-stop-copy' },
                      h('span', { className: 'rlw-rw-plan-stop-top' },
                        terminal
                          ? h('span', { className: 'rlw-rw-plan-stop-terminal' }, h(Icon, { name: item.icon || 'flag', size: 18 }))
                          : h('span', { className: 'rlw-rw-plan-stop-no' }, runwayPad2(number)),
                        tag
                          ? h('span', { className: `rlw-rw-plan-stop-tag${tagClass}` }, tag)
                          : null,
                      ),
                      h('span', { className: 'rlw-rw-plan-stop-name' },
                        terminal ? (item.label || item.title) : chapterRouteLabel(item.chapter.title),
                      ),
                    ),
                  )
                }),
              )
            : h('p', { className: 'rlw-rw-plan-empty' }, '还没有章节站台。'),
        ),
        h('footer', { className: 'rlw-rw-plan-foot' },
          h('div', { className: 'rlw-rw-plan-readout', 'aria-live': 'polite' },
            h('span', { className: 'rlw-rw-plan-readout-kicker' }, focusKicker),
            h('strong', { className: 'rlw-rw-plan-readout-title' },
              focusItem
                ? (focusIsTerminal ? (focusItem.title || focusItem.label) : chapterShortTitle(focusItem.chapter.title))
                : '—',
            ),
            h('span', { className: 'rlw-rw-plan-readout-meta' }, focusMeta),
            !focusIsTerminal && focusItem && focusItem.lights && focusItem.lights.length
              ? h('span', { className: 'rlw-rw-plan-readout-coins' },
                  h('span', null, '金币'),
                  focusItem.lights.map((lit, coinIndex) => h(CoinIcon, { key: coinIndex, lit: Boolean(lit), size: 11 })),
                )
              : null,
          ),
          h('div', { className: 'rlw-rw-plan-side' },
            h('span', { className: 'rlw-rw-plan-legend', 'aria-hidden': true },
              h('span', null, h('i', { className: 'is-read' }), '已读'),
              h('span', null, h('i', { className: 'is-open' }), '未读'),
              h('span', null, h('i', { className: 'is-current' }), '当前'),
            ),
            h('div', { className: 'rlw-rw-plan-actions' },
              h('span', { className: 'rlw-rw-plan-hint' }, hint),
              props.onPlay
                ? h('button', {
                    type: 'button',
                    className: 'rlw-rw-plan-play',
                    onClick: props.onPlay,
                    title: '离开航道，去迷宫走一段',
                  },
                    h(Icon, { name: 'maze', size: 14 }),
                    '玩一会',
                  )
                : null,
            ),
          ),
        ),
      )
    }

    function HomeRunway(props) {
      const {
        chapters = [], ticketIndex = -1, treeStates = [], readCount = 0,
        loading = false, inputEnabled = true, mapOpen = false,
        onOpen, onRefresh, onMapClose, onPlayMaze,
      } = props
      const rootRef = React.useRef(null)
      const canvasRef = React.useRef(null)
      const cardRefs = React.useRef([])
      const stopsRef = React.useRef([])
      const listRef = React.useRef([])
      const zonesRef = React.useRef([])
      const layoutKeyRef = React.useRef('')
      const ticketIndexRef = React.useRef(ticketIndex)
      const posRef = React.useRef(0)
      const velRef = React.useRef(0)
      const snapRef = React.useRef(null)
      const keysRef = React.useRef({ forward: false, backward: false, boost: false })
      const phaseRef = React.useRef('docked')
      const activeRef = React.useRef(-1)
      const initRef = React.useRef({ key: '', ready: false, active: 0 })
      const inputEnabledRef = React.useRef(inputEnabled)
      const openRef = React.useRef(onOpen)
      const drawCacheRef = React.useRef({ position: NaN, width: 0, height: 0, key: '' })
      inputEnabledRef.current = inputEnabled
      ticketIndexRef.current = ticketIndex
      openRef.current = onOpen

      const [panelWidth, setPanelWidth] = React.useState(0)
      const [activeIndex, setActiveIndex] = React.useState(-1)
      const [phase, setPhase] = React.useState('docked')
      const reducedMotion = useRunwayMedia('(prefers-reduced-motion: reduce)')
      const supportsStage = React.useMemo(() => {
        try {
          const canvas = document.createElement('canvas')
          return Boolean(canvas.getContext && canvas.getContext('2d'))
        } catch { return false }
      }, [])

      const treeStateMap = React.useMemo(() => {
        const map = new Map()
        for (const state of treeStates || []) {
          if (state && state.id) map.set(state.id, state)
        }
        return map
      }, [treeStates])

      const layout = React.useMemo(() => {
        const items = (chapters || []).map((chapter, index) => {
          const state = treeStateMap.get(chapter.id)
          const sectionRows = (state && Array.isArray(state.sections) ? state.sections : [])
            .map((section, sectionIndex) => ({
              id: section && section.id ? section.id : `${chapter.id}-s${sectionIndex}`,
              text: String((section && section.text) || ''),
            }))
            .filter((section) => section.text)
          const firstQuestion = Array.isArray(chapter.questions) && chapter.questions.length
            ? String((chapter.questions[0] && chapter.questions[0].text) || chapter.questions[0] || '')
            : ''
          return {
            chapter,
            index,
            palette: runwayColorOf(chapter, index),
            sections: sectionRows,
            sectionCount: sectionRows.length || Number(chapter.sections) || 0,
            question: firstQuestion,
            hasQuestion: Boolean(firstQuestion),
            read: Boolean(chapter.read),
            notes: Number(chapter.notes) || 0,
            hours: chapter.hours || null,
          }
        })
        const stops = []
        for (let i = 0; i < items.length; i += 1) {
          if (i === 0) {
            stops.push(0)
          } else {
            const item = items[i]
            const gap = 4000 + Math.min(9, item.sectionCount) * 180 + (item.hasQuestion ? 260 : 0)
            stops.push(stops[i - 1] + gap)
          }
        }
        const zones = items.map((item, i) => {
          const start = i === 0 ? -RUNWAY_ENTRY : (stops[i - 1] + stops[i]) / 2
          const end = i === stops.length - 1 ? stops[i] + RUNWAY_EXIT : (stops[i] + stops[i + 1]) / 2
          return { start, end, length: end - start, center: (start + end) / 2 }
        })
        const key = items.map((item) => `${item.chapter.id}:${item.sectionCount}:${item.hasQuestion ? 1 : 0}`).join('|')
        return { items, stops, zones, key }
      }, [chapters, treeStateMap])
      const { items, stops, zones, key: layoutKey } = layout
      listRef.current = items
      stopsRef.current = stops
      zonesRef.current = zones
      layoutKeyRef.current = layoutKey

      const forcedList = reducedMotion || !supportsStage || panelWidth < RUNWAY_MIN_WIDTH
      const isList = forcedList
      const isTight = panelWidth > 0 && panelWidth < RUNWAY_TIGHT_WIDTH
      const isNarrow = panelWidth > 0 && panelWidth < RUNWAY_NARROW_WIDTH
      const isUltra = panelWidth > 0 && panelWidth < RUNWAY_ULTRA_WIDTH
      const cardWidth = Math.min(900, Math.max(360, Math.round((panelWidth - 32) / (RUNWAY_FOCAL / RUNWAY_DOCK))))
      const tocLimit = isList ? 6 : (isUltra ? 0 : (isNarrow ? 3 : 6))
      const activeSafe = activeIndex >= 0 && activeIndex < items.length ? activeIndex : 0
      const activeItem = items[activeSafe] || null
      const docked = phase === 'docked'

      const flyTo = (index) => {
        const rows = stopsRef.current
        if (!rows.length) return
        const target = Math.max(0, Math.min(rows.length - 1, Number(index) || 0))
        snapRef.current = rows[target]
        velRef.current = 0
      }

      const selectChapterAt = (index) => {
        const item = listRef.current[index]
        if (!item) return
        if (isList) {
          if (openRef.current) openRef.current(item.chapter.id)
          return
        }
        if (activeRef.current === index && phaseRef.current === 'docked') {
          if (openRef.current) openRef.current(item.chapter.id)
          return
        }
        flyTo(index)
      }

      const pickFromMap = (index) => {
        if (isList) {
          const item = listRef.current[index]
          if (item && openRef.current) openRef.current(item.chapter.id)
          return
        }
        flyTo(index)
      }

      const syncScene = (position) => {
        if (isList) return
        const canvas = canvasRef.current
        if (canvas) {
          const rect = canvas.getBoundingClientRect()
          const cssWidth = Math.max(1, Math.round(rect.width))
          const cssHeight = Math.max(1, Math.round(rect.height))
          const density = Math.min(window.devicePixelRatio || 1, 1.25) * RUNWAY_CANVAS_SCALE
          const pixelWidth = Math.max(1, Math.round(cssWidth * density))
          const pixelHeight = Math.max(1, Math.round(cssHeight * density))
          if (canvas.width !== pixelWidth || canvas.height !== pixelHeight) {
            canvas.width = pixelWidth
            canvas.height = pixelHeight
          }
          const ctx = canvas.getContext('2d', { alpha: false })
          const cache = drawCacheRef.current
          if (ctx && (cache.position !== position || cache.width !== pixelWidth || cache.height !== pixelHeight || cache.key !== layoutKeyRef.current)) {
            paintRunwayBackdrop(ctx, cssWidth, cssHeight, density, { items: listRef.current, stops: stopsRef.current, zones: zonesRef.current }, position)
            cache.position = position
            cache.width = pixelWidth
            cache.height = pixelHeight
            cache.key = layoutKeyRef.current
          }
        }
        const rows = stopsRef.current
        const cards = cardRefs.current
        for (let i = 0; i < rows.length; i += 1) {
          const element = cards[i]
          if (!element) continue
          const distance = rows[i] + RUNWAY_DOCK - position
          const show = distance > RUNWAY_CARD_NEAR && distance < RUNWAY_CARD_FAR
          const scale = Math.max(0.02, Math.min(3, RUNWAY_FOCAL / Math.max(distance, 1)))
          const transform = `translate(-50%,-50%) scale(${scale.toFixed(4)})`
          if (element.dataset.rwTransform !== transform) {
            element.style.transform = transform
            element.dataset.rwTransform = transform
          }
          const visibility = show ? 'visible' : 'hidden'
          if (element.style.visibility !== visibility) element.style.visibility = visibility
          if (show) element.style.zIndex = String(3000 - Math.round(distance))
        }
      }

      const phaseLabel = phase === 'docked' ? '已停靠' : phase === 'docking' ? '停靠中…' : '巡航中'
      const nextIndex = ticketIndex
      const activePalette = activeItem ? activeItem.palette.key : 'blue'

      React.useLayoutEffect(() => {
        const element = rootRef.current
        if (!element) return undefined
        const measure = () => {
          const next = Math.round(element.clientWidth || 0)
          setPanelWidth((previous) => (previous === next ? previous : next))
        }
        measure()
        let observer = null
        if (typeof ResizeObserver !== 'undefined') {
          observer = new ResizeObserver(measure)
          observer.observe(element)
        } else {
          window.addEventListener('resize', measure)
        }
        return () => {
          if (observer) observer.disconnect()
          else window.removeEventListener('resize', measure)
        }
      }, [])

      React.useLayoutEffect(() => {
        if (!chapters.length || !stops.length) return
        const previous = initRef.current
        if (previous.key === layoutKey) return
        let target = 0
        if (previous.ready) {
          target = Math.max(0, Math.min(stops.length - 1, previous.active || 0))
        } else if (ticketIndexRef.current >= 0 && ticketIndexRef.current < stops.length) {
          target = ticketIndexRef.current
        }
        const stop = stops[target]
        const introOffset = target > 0
          ? Math.max(600, Math.min(RUNWAY_INTRO, (stop - stops[target - 1]) * 0.4))
          : RUNWAY_INTRO
        initRef.current = { key: layoutKey, ready: true, active: target }
        posRef.current = stop - (previous.ready ? 0 : introOffset)
        velRef.current = 0
        snapRef.current = stop
        keysRef.current = { forward: false, backward: false, boost: false }
        activeRef.current = target
        phaseRef.current = previous.ready ? 'docked' : 'docking'
        setActiveIndex(target)
        setPhase(phaseRef.current)
      }, [layoutKey, chapters.length, stops])

      React.useLayoutEffect(() => {
        if (isList || !chapters.length) return
        syncScene(posRef.current)
      }, [isList, chapters.length, layoutKey])

      React.useEffect(() => {
        if (!inputEnabled) keysRef.current = { forward: false, backward: false, boost: false }
      }, [inputEnabled])

      React.useEffect(() => {
        if (!mapOpen) return undefined
        const onKeyDown = (event) => {
          if (event.key !== 'Escape' || event.defaultPrevented) return
          event.preventDefault()
          if (onMapClose) onMapClose()
        }
        window.addEventListener('keydown', onKeyDown)
        return () => window.removeEventListener('keydown', onKeyDown)
      }, [mapOpen, onMapClose])

      React.useEffect(() => {
        if (mapOpen || isList || !chapters.length) return
        const root = rootRef.current
        if (!root) return
        const focused = document.activeElement
        const focusedCard = focused && typeof focused.closest === 'function' ? focused.closest('.rlw-rw-card') : null
        const focusedRail = focused && typeof focused.closest === 'function' ? focused.closest('.rlw-rw-rail-stop') : null
        if (focused && focusedCard && !focusedCard.classList.contains('is-ready')) {
          if (typeof focused.blur === 'function') focused.blur()
          return
        }
        if (phase !== 'docked') return
        const readyCta = root.querySelector('.rlw-rw-card.is-ready .rlw-rw-cta')
        if (!readyCta) return
        const free = !focused || focused === document.body || focused === root || focusedRail || focusedCard
        if (free && focused !== readyCta && typeof readyCta.focus === 'function') {
          readyCta.focus({ preventScroll: true })
        }
      }, [activeIndex, phase, isList, chapters.length, mapOpen])

      React.useEffect(() => {
        if (isList || !chapters.length) return undefined
        const root = rootRef.current
        if (!root) return undefined
        let raf = 0
        let previous = 0
        const setPhaseValue = (value) => {
          if (phaseRef.current === value) return
          phaseRef.current = value
          setPhase(value)
        }
        const setActiveValue = (value) => {
          if (activeRef.current === value) return
          activeRef.current = value
          setActiveIndex(value)
        }
        const nearestStop = (value) => {
          const rows = stopsRef.current
          let index = 0
          let best = Infinity
          for (let i = 0; i < rows.length; i += 1) {
            const distance = Math.abs(rows[i] - value)
            if (distance < best) { best = distance; index = i }
          }
          return index
        }
        const step = (time) => {
          raf = requestAnimationFrame(step)
          if (!previous) previous = time
          const delta = Math.min(0.05, Math.max(0, (time - previous) / 1000))
          previous = time
          if (delta <= 0 || document.hidden) return
          const rows = stopsRef.current
          if (!rows.length) return
          const keys = keysRef.current
          const enabled = inputEnabledRef.current
          let position = posRef.current
          let velocity = velRef.current
          let snap = snapRef.current
          const maxSpeed = keys.boost ? RUNWAY_BOOST : RUNWAY_SPEED
          if (!enabled) {
            velocity = 0
          } else if (keys.forward || keys.backward) {
            const direction = (keys.forward ? 1 : 0) - (keys.backward ? 1 : 0)
            snap = null
            snapRef.current = null
            velocity += direction * (keys.boost ? 22000 : 13000) * delta
            velocity *= Math.exp(-delta * 1.45)
          } else {
            velocity *= Math.exp(-delta * 2.75)
            if (Math.abs(velocity) < 120) {
              velocity = 0
              if (snap == null) {
                const nearestIndex = nearestStop(position)
                if (Math.abs(rows[nearestIndex] - position) > 0.8) {
                  snap = rows[nearestIndex]
                  snapRef.current = snap
                }
              }
            }
          }
          if (enabled && Math.abs(velocity) > maxSpeed) velocity = Math.sign(velocity) * maxSpeed
          if (snap == null && velocity !== 0) position += velocity * delta
          if (snap != null && Math.abs(velocity) < 120) {
            position += (snap - position) * (1 - Math.exp(-delta * 9))
            velocity = 0
            if (Math.abs(snap - position) < 0.7) {
              position = snap
              snap = null
              snapRef.current = null
            }
          }
          const lowest = rows[0] - (RUNWAY_INTRO + 600)
          const highest = rows[rows.length - 1] + 1500
          if (position < lowest) { position = lowest; if (velocity < 0) velocity = 0 }
          if (position > highest) { position = highest; if (velocity > 0) velocity = 0 }
          if (enabled && snap == null && !keys.forward && !keys.backward && Math.abs(velocity) < 120) {
            const clampNearest = nearestStop(position)
            if (Math.abs(rows[clampNearest] - position) > 0.8) {
              snap = rows[clampNearest]
              snapRef.current = snap
            }
          }
          posRef.current = position
          velRef.current = velocity
          syncScene(position)
          setActiveValue(nearestStop(position))
          if (enabled && (keys.forward || keys.backward || Math.abs(velocity) > 120)) setPhaseValue('flying')
          else if (snap != null) setPhaseValue('docking')
          else setPhaseValue('docked')
        }
        const isTyping = (target) => {
          if (!target || typeof target.closest !== 'function') return false
          return Boolean(target.closest('input, textarea, select, [contenteditable="true"]'))
        }
        const isControl = (target) => {
          if (!target || typeof target.closest !== 'function') return false
          return Boolean(target.closest('button, a, [role="button"]'))
        }
        const onKeyDown = (event) => {
          if (!inputEnabledRef.current || event.defaultPrevented) return
          if (event.metaKey || event.ctrlKey || event.altKey) return
          if (isTyping(event.target)) return
          const key = event.key
          const code = event.code
          if (key === 'Shift') { keysRef.current.boost = true; return }
          if (key === 'ArrowUp' || code === 'KeyW') {
            keysRef.current.forward = true
            event.preventDefault()
            return
          }
          if (key === 'ArrowDown' || code === 'KeyS') {
            keysRef.current.backward = true
            event.preventDefault()
            return
          }
          if (key === 'Home') {
            event.preventDefault()
            flyTo(0)
            return
          }
          if (key === 'End') {
            event.preventDefault()
            flyTo(stopsRef.current.length - 1)
            return
          }
          if (key === 'Enter') {
            if (isControl(event.target)) return
            if (phaseRef.current !== 'docked') return
            const item = listRef.current[activeRef.current]
            if (!item) return
            event.preventDefault()
            if (openRef.current) openRef.current(item.chapter.id)
          }
        }
        const onKeyUp = (event) => {
          const key = event.key
          const code = event.code
          if (key === 'Shift') keysRef.current.boost = false
          if (key === 'ArrowUp' || code === 'KeyW') keysRef.current.forward = false
          if (key === 'ArrowDown' || code === 'KeyS') keysRef.current.backward = false
        }
        const onBlur = () => { keysRef.current = { forward: false, backward: false, boost: false } }
        const onWheel = (event) => {
          if (!inputEnabledRef.current) return
          if (event.ctrlKey) return
          event.preventDefault()
          let delta = event.deltaY
          if (event.deltaMode === 1) delta *= 16
          else if (event.deltaMode === 2) delta *= 420
          if (!delta) return
          const boost = event.shiftKey ? 1.55 : 1
          const next = velRef.current + delta * 8.4 * boost
          velRef.current = Math.max(-RUNWAY_BOOST, Math.min(RUNWAY_BOOST, next))
          snapRef.current = null
        }
        window.addEventListener('keydown', onKeyDown)
        window.addEventListener('keyup', onKeyUp)
        window.addEventListener('blur', onBlur)
        root.addEventListener('wheel', onWheel, { passive: false })
        raf = requestAnimationFrame(step)
        return () => {
          cancelAnimationFrame(raf)
          window.removeEventListener('keydown', onKeyDown)
          window.removeEventListener('keyup', onKeyUp)
          window.removeEventListener('blur', onBlur)
          root.removeEventListener('wheel', onWheel)
        }
      }, [isList, chapters.length, layoutKey])

      const renderCardContent = (item, index, options) => {
        const staticCard = Boolean(options && options.staticCard)
        const ready = !staticCard && activeIndex === index && docked
        const ctaLabel = staticCard || ready ? (item.read ? '再读一遍' : '进入本章') : '停靠到这一章'
        const ctaReady = staticCard || ready
        const ctaAria = staticCard || ready
          ? `${item.read ? '再读一遍' : '进入'}第 ${index + 1} 章：${chapterShortTitle(item.chapter.title)}`
          : `停靠到第 ${index + 1} 章：${chapterShortTitle(item.chapter.title)}`
        const toc = item.sections.slice(0, tocLimit)
        const metadata = [item.hours ? `${item.hours}h` : null, `${item.sectionCount} 节`, `${item.notes} 条边注`].filter(Boolean).join(' · ')
        return h(React.Fragment, null,
          h('header', { className: 'rlw-rw-card-mast' },
            h('div', { className: 'rlw-rw-card-mast-main' },
              h('span', { className: 'rlw-rw-card-no', 'aria-hidden': true }, runwayPad2(index + 1)),
              h('div', { className: 'rlw-rw-card-mast-copy' },
                h('span', { className: 'rlw-rw-card-kicker' }, `CH ${runwayPad2(index + 1)} · FIELD NOTES`),
                h('h2', { className: 'rlw-rw-card-title' }, chapterShortTitle(item.chapter.title)),
              ),
            ),
            h('div', { className: 'rlw-rw-card-meta-row' },
              h('span', { className: `rlw-rw-card-state${item.read ? ' is-read' : ''}` }, item.read ? '已读' : '未读'),
              nextIndex === index ? h('span', { className: 'rlw-rw-card-next' }, '下一站') : null,
              h('span', { className: 'rlw-rw-card-meta' }, metadata),
            ),
          ),
          h('div', { className: 'rlw-rw-card-body' },
            item.question ? h('p', { className: 'rlw-rw-card-question' },
              h('span', null, '本章要回答'),
              item.question,
            ) : null,
            toc.length ? h('div', { className: 'rlw-rw-card-toc' },
              h('span', { className: 'rlw-rw-card-toc-label' }, `本章目录 · ${item.sectionCount} 节`),
              h('ol', { className: 'rlw-rw-card-toc-list' },
                toc.map((section) => {
                  const parts = runwaySectionParts(section.text)
                  return h('li', { key: section.id },
                    parts.num ? h('span', { className: 'rlw-rw-card-sec-no' }, `§${parts.num}`) : null,
                    h('span', { className: 'rlw-rw-card-sec-title' }, parts.title),
                  )
                }),
              ),
            ) : null,
            h('div', { className: 'rlw-rw-card-foot' },
              h('span', { className: 'rlw-rw-card-note' },
                item.notes > 0 ? `你在这章留了 ${item.notes} 条边注` : (item.read ? '已读完这一章' : ''),
              ),
              h('button', {
                type: 'button',
                className: `rlw-rw-cta${ctaReady ? ' is-ready' : ''}`,
                tabIndex: ctaReady ? 0 : -1,
                'aria-label': ctaAria,
                onClick: (event) => {
                  event.stopPropagation()
                  selectChapterAt(index)
                },
              },
                ctaLabel,
                ready ? h('kbd', { 'aria-hidden': true }, '↵') : h(Icon, { name: 'arrow', size: 14 }),
              ),
            ),
          ),
        )
      }

      const rootClassName = [
        'rlw-rw',
        isList && chapters.length ? 'is-list' : '',
        isTight && !isList ? 'is-tight' : '',
        isNarrow ? 'is-narrow' : '',
        isUltra ? 'is-ultra' : '',
        !chapters.length ? 'is-empty' : '',
      ].filter(Boolean).join(' ')

      return h('div', {
        ref: rootRef,
        className: rootClassName,
        'data-rw-active': activePalette,
        style: { '--rw-card-width': `${cardWidth}px` },
      },
        !chapters.length
          ? h('div', { className: 'rlw-rw-empty' },
              h('span', { className: 'rlw-rw-kicker' }, 'EXPEDITION RUNWAY'),
              h('h1', { className: 'rlw-rw-title' }, '远征航道'),
              h('p', { className: 'rlw-rw-empty-text' }, loading ? '正在校准航道…' : '航道里还没有章节。'),
              !loading && onRefresh
                ? h('button', {
                    type: 'button',
                    className: 'rlw-rw-chip',
                    onClick: () => onRefresh(),
                  }, h(Icon, { name: 'refresh', size: 14 }), '重新扫描')
                : null,
            )
          : h(React.Fragment, null,
              !isList ? h('div', { className: 'rlw-rw-scene' },
                h('canvas', { ref: canvasRef, className: 'rlw-rw-canvas', 'aria-hidden': true }),
                h('div', { className: 'rlw-rw-card-layer' },
                  items.map((item, index) => h('div', {
                    key: `card-${item.chapter.id}`,
                    ref: (node) => { cardRefs.current[index] = node || null },
                    className: `rlw-rw-card${activeIndex === index && docked ? ' is-ready' : ''}`,
                    'data-rw-palette': item.palette.key,
                    onClick: () => selectChapterAt(index),
                  },
                    h('div', { className: 'rlw-rw-card-inner' }, renderCardContent(item, index, { staticCard: false })),
                  )),
                ),
              ) : null,
              h('div', { className: 'rlw-rw-top' },
                h('div', { className: 'rlw-rw-intro' },
                  h('span', { className: 'rlw-rw-kicker' }, 'EXPEDITION RUNWAY'),
                  h('h1', { className: 'rlw-rw-title' }, '远征航道'),
                  h('div', { className: 'rlw-rw-progress' },
                    h('div', { className: 'rlw-rw-progress-head' },
                      h('span', null, '章舱进度'),
                      h('b', null, `${readCount || 0} / ${items.length} 章已读`),
                    ),
                    h('div', { className: 'rlw-rw-progress-track' },
                      items.map((item, index) => h('span', {
                        key: item.chapter.id,
                        className: `rlw-rw-progress-seg${item.read ? ' is-read' : ''}${index === activeSafe ? ' is-active' : ''}`,
                        'data-rw-palette': item.palette.key,
                        title: `第 ${index + 1} 章 · ${chapterShortTitle(item.chapter.title)}`,
                      })),
                    ),
                  ),
                ),
              ),
              !isList ? h('div', { className: 'rlw-rw-bottom' },
                h('div', { className: 'rlw-rw-deck' },
                  h('div', { className: `rlw-rw-phase is-${phase}` },
                    h('span', { className: 'rlw-rw-phase-dot', 'aria-hidden': true }),
                    h('span', { className: 'rlw-rw-phase-label' }, phaseLabel),
                    activeItem ? h('span', { className: 'rlw-rw-phase-chapter' },
                      h('b', null, `CH ${runwayPad2(activeSafe + 1)}`),
                      chapterShortTitle(activeItem.chapter.title),
                    ) : null,
                  ),
                  h('nav', { className: 'rlw-rw-rail', 'aria-label': '章节路线' },
                    items.map((item, index) => h('button', {
                      key: `rail-${item.chapter.id}`,
                      type: 'button',
                      className: `rlw-rw-rail-stop${index === activeSafe ? ' is-active' : ''}${item.read ? ' is-read' : ''}${index === nextIndex ? ' is-next' : ''}`,
                      'data-rw-palette': item.palette.key,
                      title: `第 ${index + 1} 章 · ${chapterShortTitle(item.chapter.title)}`,
                      'aria-label': `第 ${index + 1} 章 ${chapterShortTitle(item.chapter.title)}，${item.read ? '已读' : '未读'}${index === nextIndex ? '，下一站' : ''}`,
                      'aria-current': index === activeSafe ? 'true' : undefined,
                      onClick: (event) => {
                        const alreadyDocked = activeRef.current === index && phaseRef.current === 'docked'
                        flyTo(index)
                        if (alreadyDocked) {
                          const root = rootRef.current
                          const target = root && root.querySelector('.rlw-rw-card.is-ready .rlw-rw-cta')
                          if (target && typeof target.focus === 'function') target.focus({ preventScroll: true })
                        }
                        event.currentTarget.blur()
                      },
                    },
                      h('span', { className: 'rlw-rw-rail-pin', 'aria-hidden': true },
                        h('span', { className: 'rlw-rw-rail-line' }),
                        h('span', { className: 'rlw-rw-rail-node' }),
                      ),
                      h('span', { className: 'rlw-rw-rail-no' }, runwayPad2(index + 1)),
                    )),
                  ),
                ),
                h('div', { className: 'rlw-rw-hints' },
                  h('span', null, '滚轮 / W S 巡航 · Shift 增压 · 停稳后点章卡或 ↵ 进入'),
                ),
              ) : h('div', { className: 'rlw-rw-list' },
                items.map((item, index) => h('div', {
                  key: `list-${item.chapter.id}`,
                  className: 'rlw-rw-card is-static',
                  'data-rw-palette': item.palette.key,
                  onClick: () => selectChapterAt(index),
                },
                  h('div', { className: 'rlw-rw-card-inner' }, renderCardContent(item, index, { staticCard: true })),
                )),
              ),
              h(RoutePlan, {
                open: mapOpen,
                items,
                activeIndex: isList ? -1 : activeSafe,
                nextIndex,
                readCount: readCount || 0,
                direct: isList,
                panelWidth,
                onPick: pickFromMap,
                onClose: onMapClose,
                onPlay: onPlayMaze,
              }),
              h('div', { className: 'rlw-sr', role: 'status', 'aria-live': 'polite' },
                !isList && docked && activeItem
                  ? `已停靠第 ${activeSafe + 1} 章：${chapterShortTitle(activeItem.chapter.title)}。按回车进入。`
                  : '',
              ),
            ),
      )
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
      const [chapters, setChapters] = React.useState([])
      const [tree, setTree] = React.useState(null)
      const [treeState, setTreeState] = React.useState(null)
      const [chapter, setChapter] = React.useState(null)
      const [chapterNotes, setChapterNotes] = React.useState([])
      const [chapterId, setChapterId] = React.useState('')
      const [noteOpen, setNoteOpen] = React.useState(false)
      const [noteQuote, setNoteQuote] = React.useState('')
      const [noteBody, setNoteBody] = React.useState('')
      const [noteSection, setNoteSection] = React.useState('')
      const [ingestResult, setIngestResult] = React.useState('')
      const [error, setError] = React.useState('')
      const [notice, setNotice] = React.useState('')
      const [loading, setLoading] = React.useState(false)
      const [treeFocus, setTreeFocus] = React.useState('')
      const [treeExpanded, setTreeExpanded] = React.useState([])
      const [treeSelection, setTreeSelection] = React.useState('')
      const [treeDefEditing, setTreeDefEditing] = React.useState(false)
      const [treeDefDraft, setTreeDefDraft] = React.useState('')
      const [treeMergeTarget, setTreeMergeTarget] = React.useState('')
      const [treePendingOpen, setTreePendingOpen] = React.useState(true)
      const [treeFilterChapter, setTreeFilterChapter] = React.useState('')
      const [treeFilterType, setTreeFilterType] = React.useState('')
      const [treeShowPapers, setTreeShowPapers] = React.useState(true)
      const [treeShowProposed, setTreeShowProposed] = React.useState(true)
      const [treeWeakOnly, setTreeWeakOnly] = React.useState(false)
      const [treeQuery, setTreeQuery] = React.useState('')
      const [treeReaderError, setTreeReaderError] = React.useState('')
      const [pendingBlockTarget, setPendingBlockTarget] = React.useState(null)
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
      const treeReportRef = React.useRef({ key: '', chapterId: '' })
      const reportTreeRef = React.useRef(null)
      const treeSeenBatchRef = React.useRef('')
      chapterNotesRef.current = chapterNotes
      deleteNoteRef.current = deleteNote
      currentChapterIdRef.current = chapterId
      chapterEditingRef.current = chapterEditing
      const petStep = Math.max(1, Math.min(100, Math.round(Number(status?.pet?.everyPercent) || 10)))
      petBusyRef.current = Boolean(
        petBubble || reviewOpen || chapterEditing || noteOpen || formulaEdit || selection
        || loading || referenceSheet || blockMenu || mapOpen || mode !== 'reader'
      )


      const refresh = React.useCallback(async () => {
        setLoading(true)
        setError('')
        try {
          let [s, c, t] = await Promise.all([
            api('/status'),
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
          setChapters(c.chapters || [])
          setTree(t)
          setTreeState({ stats: t.stats, extraction: t.extraction, chapters: t.chapters, weakTargets: t.weakTargets, jobs: t.jobs })
          if (!chapterId && c.chapters && c.chapters.length) setChapterId(c.chapters[0].id)
        } catch (e) {
          setError(e.message)
        } finally {
          setLoading(false)
        }
      }, [chapterId])

      const refreshTree = React.useCallback(async () => {
        try {
          const data = await api('/tree')
          setTree(data)
          setTreeState({ stats: data.stats, extraction: data.extraction, chapters: data.chapters, weakTargets: data.weakTargets, jobs: data.jobs })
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
          setIngestResult('')
          setTreeReaderError('')
          treeReportRef.current = { key: '', chapterId: '' }
          treeSeenBatchRef.current = ''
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
            lastBlockId: data.lastBlockId || null,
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
          const domLastId = articleRef.current ? [...articleRef.current.querySelectorAll('[data-block-id]')].pop()?.getAttribute('data-block-id') || '' : ''
          const lastBlockId = chapter.lastBlockId || domLastId
          if (lastBlockId) reportTreeRef.current?.(chapter.id, lastBlockId, 'chapter')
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

      async function organizeChapter(id, force = false) {
        if (!id) return
        setError('')
        try {
          const data = await api('/tree/retry', {
            method: 'POST',
            body: JSON.stringify({ chapterId: id, force }),
          })
          setTreeState((prev) => ({
            ...(prev || {}),
            jobs: { ...((prev && prev.jobs) || {}), ...(data.jobs || {}) },
          }))
          setTreeReaderError('')
          const baseline = (treeState?.chapters || []).find((item) => item.id === id)
          treeSeenBatchRef.current = baseline?.lastSummary?.batchId || ''
          treeReportRef.current = { key: '', chapterId: id }
          setNotice(force ? '正在重新整理这一章…' : '正在整理这一章…')
        } catch (e) {
          setTreeReaderError(e.message || '这一节还没整理好')
          setError(e.message)
        }
      }

      async function reportTreeBoundary(id, throughBlockId, reason = 'section') {
        if (!id || !throughBlockId) return
        const key = `${id}:${throughBlockId}:${reason}`
        if (treeReportRef.current.key === key) return
        const baseline = (treeState?.chapters || []).find((item) => item.id === id)
        treeSeenBatchRef.current = baseline?.lastSummary?.batchId || ''
        treeReportRef.current = { key, chapterId: id }
        try {
          const data = await api('/tree/ingest', {
            method: 'POST',
            body: JSON.stringify({ chapterId: id, throughBlockId, reason }),
          })
          setTreeReaderError('')
          setTreeState((prev) => ({
            ...(prev || {}),
            jobs: { ...((prev && prev.jobs) || {}), ...(data.jobs || {}) },
          }))
        } catch (e) {
          // 阅读不受影响：失败只在章节入口 / 树页提示，可重试。
          setTreeReaderError(e.message || '这一节还没整理好')
        }
      }
      reportTreeRef.current = reportTreeBoundary

      async function confirmTreeTarget(payload) {
        setError('')
        try {
          const data = await api('/tree/confirm', {
            method: 'POST',
            body: JSON.stringify(payload),
          })
          setNotice(data.activatedQuestions && data.activatedQuestions.length ? '已确认；相关回顾题进入复习队列' : '已确认')
          await refreshTree()
        } catch (e) {
          setError(e.message)
        }
      }

      async function rejectTreeTarget(payload) {
        setError('')
        try {
          await api('/tree/reject', {
            method: 'POST',
            body: JSON.stringify(payload),
          })
          setNotice('已忽略；以后不再提议同一项')
          setTreeSelection('')
          await refreshTree()
        } catch (e) {
          setError(e.message)
        }
      }

      async function mergeTreeConcepts(fromId, toId) {
        if (!fromId || !toId || fromId === toId) return
        setError('')
        try {
          await api('/tree/merge', {
            method: 'POST',
            body: JSON.stringify({ fromId, toId }),
          })
          setNotice('已合并到目标概念')
          setTreeSelection(`node:${toId}`)
          setTreeFocus(toId)
          setTreeMergeTarget('')
          await refreshTree()
        } catch (e) {
          setError(e.message)
        }
      }

      async function saveTreeDefinition(id, definition) {
        const text = definition.trim()
        if (!text) { setError('定义不能为空'); return }
        setError('')
        try {
          await api('/tree/definition', {
            method: 'POST',
            body: JSON.stringify({ id, definition: text }),
          })
          setTreeDefEditing(false)
          setNotice('定义已更新')
          await refreshTree()
        } catch (e) {
          setError(e.message)
        }
      }

      async function practiceTreeTarget(targetKind, targetId, question, expectedPoints, sourceBlockId, label) {
        setError('')
        try {
          await api('/review/add', {
            method: 'POST',
            body: JSON.stringify({
              items: [{
                targetKind,
                targetId,
                question,
                expectedPoints,
                sourceBlockIds: sourceBlockId ? [sourceBlockId] : ['tree'],
                reason: '知识树练习',
                type: targetKind === 'edge' ? 'why' : 'recall',
                dueAt: Date.now(),
              }],
            }),
          })
          setNotice(`已为「${label}」加一张回顾卡`)
          await startReview()
        } catch (e) {
          setError(e.message)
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

      function openChapterAtBlock(id, blockId) {
        if (!id) return
        if (!canLeaveEdit(id)) return
        setChapterId(id)
        setMode('reader')
        setMapOpen(false)
        if (blockId) setPendingBlockTarget({ chapterId: id, blockId, at: Date.now() })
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
        if (block.matches?.('.rlw-refs, [data-rlw-inline-notes], [data-rlw-experiment]')) return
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
        const list = document.getElementById('rlw-toc-drawer')?.querySelector('.rlw-d-toc-panel-list')
        const active = list?.querySelector('.rlw-d-toc-panel-item.is-active')
        if (!list || !active) return
        const listRect = list.getBoundingClientRect()
        const itemRect = active.getBoundingClientRect()
        if (itemRect.top < listRect.top) list.scrollTop += itemRect.top - listRect.top
        else if (itemRect.bottom > listRect.bottom) list.scrollTop += itemRect.bottom - listRect.bottom
      }, [tocOpen, activeSection])

      React.useEffect(() => {
        if (mode !== 'reader') return
        const active = document.querySelector('.rlw-d-chapter.is-active')
        const box = active?.parentElement
        if (!active || !box || box.scrollHeight <= box.clientHeight) return
        const itemRect = active.getBoundingClientRect()
        const boxRect = box.getBoundingClientRect()
        if (itemRect.top < boxRect.top) box.scrollTop += itemRect.top - boxRect.top
        else if (itemRect.bottom > boxRect.bottom) box.scrollTop += itemRect.bottom - boxRect.bottom
      }, [mode, chapter?.id])

      React.useEffect(() => { refresh() }, [])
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
        const topBlocks = [...root.children].filter((node) => node.nodeType === 1 && node.hasAttribute('data-block-id'))
        const h2Blocks = topBlocks.filter((node) => node.tagName === 'H2')
        let frame = 0
        let lastSavedAt = 0
        const read = () => {
          if (currentChapterIdRef.current !== chapter.id) return
          const max = scroller.scrollHeight - scroller.clientHeight
          const percent = max > 0 ? Math.min(100, Math.max(0, (scroller.scrollTop / max) * 100)) : 100
          const rounded = Math.round(percent)
          setReaderProgress((current) => (current === rounded ? current : rounded))
          const line = scroller.getBoundingClientRect().top + 148
          if (headings.length) {
            let currentId = headings[0].id
            for (const heading of headings) {
              if (heading.getBoundingClientRect().top <= line) currentId = heading.id
              else break
            }
            setActiveSection((previous) => (previous === currentId ? previous : currentId))
          }
          // 读完一节 = 越过下一节标题；到达章末时把最后一块交出去（设计 §3.2）。
          let completedThrough = ''
          for (let index = 0; index < h2Blocks.length - 1; index += 1) {
            if (h2Blocks[index + 1].getBoundingClientRect().top <= line) {
              const nextIndex = topBlocks.indexOf(h2Blocks[index + 1])
              const previousBlock = nextIndex > 0 ? topBlocks[nextIndex - 1] : null
              if (previousBlock) completedThrough = previousBlock.getAttribute('data-block-id') || ''
            }
          }
          if (percent >= 99.5 && topBlocks.length) {
            completedThrough = topBlocks[topBlocks.length - 1].getAttribute('data-block-id') || ''
          }
          if (completedThrough && !chapterEditing) {
            reportTreeRef.current?.(chapter.id, completedThrough, 'section')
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
        const root = articleRef.current
        if (!root) return
        const hosts = [...root.querySelectorAll('[data-rlw-experiment]')]
        for (const host of hosts) host.innerHTML = ''
        if (mode !== 'reader' || chapterEditing) return
        const cleanups = []
        for (const host of hosts) {
          const cleanup = mountLearningExperiment(host)
          if (typeof cleanup === 'function') cleanups.push(cleanup)
        }
        return () => {
          for (const cleanup of cleanups) { try { cleanup() } catch { /* ignore */ } }
          for (const host of hosts) host.innerHTML = ''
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
      const noteCount = status?.reviews?.notes || 0
      const latestNote = status?.recentNotes?.[0] || null
      const latestNoteChapterIndex = latestNote ? chapters.findIndex((item) => item.id === latestNote.chapterId) : -1
      const treeData = tree?.tree || null
      const treeNodesAll = treeData?.nodes || []
      const treeEdgesAll = treeData?.edges || []
      const treeQuestionsAll = treeData?.questions || []
      const treeStats = tree?.stats || { concepts: 0, papers: 0, edges: 0, pending: 0, pendingQuestions: 0 }
      const treeChapterStates = tree?.chapters || treeState?.chapters || []
      const treeWeakTargets = tree?.weakTargets || treeState?.weakTargets || []
      const weakKeySet = new Set(treeWeakTargets.map((entry) => `${entry.targetKind}:${entry.targetId}`))
      const activeTreeNodes = treeNodesAll.filter((node) => node.status !== 'archived')
      const activeTreeEdges = treeEdgesAll.filter((edge) => edge.status !== 'archived')
      const latestConcept = activeTreeNodes
        .filter((node) => node.type === 'concept')
        .sort((a, b) => String(b.updatedAt || '').localeCompare(String(a.updatedAt || '')))[0] || null
      const pendingTreeNodes = activeTreeNodes.filter((node) => node.status === 'proposed')
      const pendingTreeEdges = activeTreeEdges.filter((edge) => edge.status === 'proposed')
      const treeByChapter = {}
      for (const node of activeTreeNodes) {
        const chapterIds = new Set((node.sources || []).map((source) => source.chapterId).filter(Boolean))
        for (const id of chapterIds) treeByChapter[id] = (treeByChapter[id] || 0) + 1
      }
      const personalSummary = [noteCount ? `${noteCount} 条边注` : null, treeStats.concepts ? `${treeStats.concepts} 个概念` : null].filter(Boolean).join(' · ') || '还空着，等你写一句'
      const readCount = chapters.filter((item) => item.read).length
      const chapterCoins = chapters.map((item) => ({
        id: item.id,
        lights: [Boolean(item.read), (item.notes || 0) > 0, (treeByChapter[item.id] || 0) > 0],
      }))
      const totalCoins = chapters.length * 3
      const coinsLit = chapterCoins.reduce((sum, item) => sum + item.lights.filter(Boolean).length, 0)
      const currentChapterMeta = chapters.find((item) => item.id === chapter?.id)
      const chapterRead = Boolean(currentChapterMeta?.read)
      const chapterConceptCount = chapter ? (treeByChapter[chapter.id] || 0) : 0
      const treeChapterState = chapterId ? treeChapterStates.find((item) => item.id === chapterId) : null
      const treeBusy = Object.values((treeState && treeState.jobs) || {}).some((job) => job.running || job.pendingThrough)
      const treeChapterRunning = Boolean(treeChapterState?.running || (treeState && treeState.jobs && treeState.jobs[chapterId] && treeState.jobs[chapterId].running))
      const treeNodeById = new Map(activeTreeNodes.map((node) => [node.id, node]))
      const treeEdgeByKey = new Map(activeTreeEdges.map((edge) => [edge.key, edge]))
      const selectedTreeNodeId = treeSelection.startsWith('node:') ? treeSelection.slice('node:'.length) : ''
      const selectedTreeEdgeKey = treeSelection.startsWith('edge:') ? treeSelection.slice('edge:'.length) : ''
      const selectedTreeNode = treeNodeById.get(selectedTreeNodeId) || null
      const selectedTreeEdge = treeEdgeByKey.get(selectedTreeEdgeKey) || null
      const treeFilteredEdges = activeTreeEdges.filter((edge) => {
        if (treeFilterType && edge.type !== treeFilterType) return false
        if (!treeShowProposed && edge.status === 'proposed') return false
        if (treeFilterChapter && !(edge.evidence || []).some((item) => item.chapterId === treeFilterChapter)) return false
        if (!treeShowPapers) {
          if (treeNodeById.get(edge.from)?.type === 'paper' || treeNodeById.get(edge.to)?.type === 'paper') return false
        }
        return true
      })
      let treeGraphNodes = activeTreeNodes.filter((node) => {
        if (treeFilterChapter && !(node.sources || []).some((source) => source.chapterId === treeFilterChapter)) return false
        if (!treeShowPapers && node.type === 'paper') return false
        if (!treeShowProposed && node.status === 'proposed') return false
        return true
      })
      let treeGraphEdges = treeFilteredEdges
      if (treeWeakOnly) {
        const weakEdgeKeys = new Set(treeGraphEdges.filter((edge) => weakKeySet.has(`edge:${edge.key}`)).map((edge) => edge.key))
        const weakNodeIds = new Set(treeGraphNodes.filter((node) => weakKeySet.has(`${node.type}:${node.id}`)).map((node) => node.id))
        for (const edge of treeGraphEdges) {
          if (!weakEdgeKeys.has(edge.key)) continue
          weakNodeIds.add(edge.from)
          weakNodeIds.add(edge.to)
        }
        treeGraphNodes = treeGraphNodes.filter((node) => weakNodeIds.has(node.id))
        treeGraphEdges = treeGraphEdges.filter((edge) => weakEdgeKeys.has(edge.key) && weakNodeIds.has(edge.from) && weakNodeIds.has(edge.to))
      }
      const treeQueryText = treeQuery.trim().toLowerCase()
      const treeIndexNodes = treeGraphNodes
        .filter((node) => !treeQueryText || `${node.title} ${(node.aliases || []).join(' ')} ${node.definition || ''}`.toLowerCase().includes(treeQueryText))
        .slice()
        .sort((a, b) => {
          if ((a.status === 'proposed') !== (b.status === 'proposed')) return a.status === 'proposed' ? -1 : 1
          return String(a.title || '').localeCompare(String(b.title || ''), 'zh-CN')
        })
      const treeGraphFocusId = (selectedTreeEdge ? selectedTreeEdge.from : '') || (selectedTreeNode ? selectedTreeNode.id : '') || treeFocus
      const treeGraph = buildTreeGraph({
        nodes: treeGraphNodes,
        edges: treeGraphEdges,
        focusId: treeGraphFocusId,
        expanded: treeExpanded,
      })
      const treeGraphFocusNode = treeNodeById.get(treeGraph.focusId) || null
      const treePendingBatches = (() => {
        const batches = new Map()
        const ensure = (batchId) => {
          if (!batches.has(batchId)) batches.set(batchId, { batchId, nodes: [], edges: [] })
          return batches.get(batchId)
        }
        for (const node of pendingTreeNodes) ensure(node.batchId || 'single').nodes.push(node)
        for (const edge of pendingTreeEdges) ensure(edge.batchId || 'single').edges.push(edge)
        return [...batches.values()].map((batch) => {
          const chapterIdForBatch = batch.nodes.map((node) => node.sources?.[0]?.chapterId).find(Boolean)
            || batch.edges.map((edge) => edge.evidence?.[0]?.chapterId).find(Boolean)
            || ''
          const chapterIndex = chapters.findIndex((item) => item.id === chapterIdForBatch)
          const conceptCount = batch.nodes.filter((node) => node.type === 'concept').length
          const paperCount = batch.nodes.filter((node) => node.type === 'paper').length
          const sectionRef = batch.nodes.map((node) => node.sources?.[0]?.sectionId).find(Boolean)
            || batch.edges.map((edge) => edge.evidence?.[0]?.blockId).find(Boolean)
            || ''
          const sectionTitle = (treeChapterStates.find((item) => item.id === chapterIdForBatch)?.sections || [])
            .find((item) => item.id === sectionRef)?.text || sectionRef
          return {
            ...batch,
            chapterId: chapterIdForBatch,
            title: `${chapterIndex >= 0 ? `第 ${chapterIndex + 1} 章` : '未标章节'}${sectionTitle ? ` · ${sectionTitle}` : ''}`,
            summary: [conceptCount ? `新增 ${conceptCount} 个概念` : null, paperCount ? `${paperCount} 篇论文` : null, batch.edges.length ? `${batch.edges.length} 条关系` : null].filter(Boolean).join('、') || '新增内容',
          }
        }).sort((a, b) => String(b.batchId || '').localeCompare(String(a.batchId || '')))
      })()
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
      const routeMapItems = (() => {
        const stateById = new Map((treeChapterStates || []).map((state) => [state.id, state]))
        const chapterItems = (chapters || []).map((item, index) => {
          const state = stateById.get(item.id)
          const sectionCount = state && Array.isArray(state.sections)
            ? state.sections.filter((section) => section && String(section.text || '').trim()).length
            : 0
          return {
            kind: 'chapter',
            chapter: item,
            index,
            palette: runwayColorOf(item, index),
            sectionCount: sectionCount || Number(item.sections) || 0,
            read: Boolean(item.read),
            notes: Number(item.notes) || 0,
            hours: item.hours || null,
            lights: ((chapterCoins || []).find((entry) => entry.id === item.id)?.lights || []),
          }
        })
        const allRead = chapterItems.length > 0 && chapterItems.every((item) => item.read)
        return [
          {
            kind: 'terminal',
            terminal: 'start',
            id: '__start',
            chapter: { id: '__start', title: '课程起点' },
            label: '起点',
            title: '课程起点',
            kicker: 'START',
            tag: '总览',
            meta: '回到总览',
            palette: runwayColorOf({ palette: 'blue' }, 0),
            read: true,
            icon: 'flag',
            ariaAction: '回到总览',
          },
          ...chapterItems,
          {
            kind: 'terminal',
            terminal: 'tree',
            id: '__tree',
            chapter: { id: '__tree', title: '知识宝箱' },
            label: '知识宝箱',
            title: '知识宝箱',
            kicker: 'TREASURE',
            tag: '知识树',
            meta: allRead ? '打开你的知识树' : '读完所有章节后点亮',
            palette: runwayColorOf({ palette: 'amber' }, 4),
            read: allRead,
            icon: 'chest',
            ariaAction: '打开知识树',
          },
        ]
      })()
      const routeMapActiveIndex = mode === 'reader'
        ? routeMapItems.findIndex((item) => item.kind === 'chapter' && item.chapter.id === chapterId)
        : -1
      const routeMapNextIndex = ticketIndex >= 0
        ? routeMapItems.findIndex((item) => item.kind === 'chapter' && item.index === ticketIndex)
        : -1
      const routeMapTight = panelWidth > 0 && panelWidth < 1180
      const pickFromRouteMap = (index) => {
        const item = routeMapItems[index]
        if (!item) return
        if (item.kind === 'terminal') {
          if (item.terminal === 'start') setMode('home')
          else if (item.terminal === 'tree') setMode('tree')
          setMapOpen(false)
          return
        }
        pickChapter(item.chapter.id)
      }
      const mapCompact = panelWidth > 0 && panelWidth < 940
      const hideMargins = panelWidth > 0 && panelWidth < 1080
      const narrow = panelWidth > 0 && panelWidth < 760
      const readerCompact = panelWidth > 0 && panelWidth < 1060
      const readerTight = panelWidth > 0 && panelWidth < 810
      const readerSmall = panelWidth > 0 && panelWidth < 600
      const petAnimMeta = PET_ACTIONS.find((item) => item.id === petAnim)
      const chapterLayout = chapter?.layout || 'base'
      const chapterPalette = ['blue', 'red', 'green', 'magenta', 'amber', 'violet'].includes(chapter?.palette) ? chapter.palette : 'blue'
      const chapterQuestions = chapterLayout === 'spread' && Array.isArray(chapter?.questions) ? chapter.questions : []
      const chapterEvidence = chapterLayout === 'spread' && chapter?.evidence && Array.isArray(chapter.evidence.items) && chapter.evidence.items.length ? chapter.evidence : null
      const spreadMid = chapterLayout === 'spread' && panelWidth >= 1060 && panelWidth < 1180
      const chapterView = React.useMemo(() => {
        if (!chapter?.html) return { html: '', refs: [], toc: [] }
        const view = extractChapterReferences(stripFirstHeading(chapter.html))
        const withToc = extractChapterToc(view.html)
        return { ...view, html: withToc.html, toc: withToc.toc }
      }, [chapter?.id, chapter?.html])
      const readerHtml = React.useMemo(
        () => (chapterEditing ? chapterView.html : decorateReaderHtml(chapterView.html, chapterEvidence)),
        [chapterView.html, chapterEditing, chapterEvidence],
      )
      const chapterNo = /^第\s*(\d+)\s*章/.exec(chapter?.title || '')?.[1]?.padStart(2, '0') || ''
      const chapterTitle = chapterShortTitle(chapter?.title || '')
      const sectionCount = chapterView.toc.filter((item) => item.level === 2).length
      const chapterTitleLines = (() => {
        const title = String(chapterTitle || chapter?.title || '')
        const cut = title.indexOf('：')
        if (cut > 0 && cut < title.length - 1) return [title.slice(0, cut + 1), title.slice(cut + 1).trim()]
        return [title]
      })()
      const activeTopSection = (() => {
        let current = ''
        for (const item of chapterView.toc) {
          if (item.level === 2) current = item.id
          if (item.id === activeSection) return current
        }
        return chapterView.toc.find((item) => item.level === 2)?.id || ''
      })()
      const nextPetMilestone = Math.min(100, (Math.floor(readerProgress / petStep) + 1) * petStep)
      const ribbonSequence = ['LLM RL', '✳', chapterShortTitle(chapter?.title || ''), '✳', 'READ THE PAPER · LEAVE A NOTE · ASK THE LADDER', '✳']

      function selectTreeNode(id) {
        if (!id) return
        const previous = treeFocus
        if (previous && previous !== id) {
          setTreeExpanded((prev) => [...new Set([...prev, previous])].slice(-4))
        }
        setTreeFocus(id)
        setTreeSelection(`node:${id}`)
        setTreeDefEditing(false)
        setTreeMergeTarget('')
      }

      function selectTreeEdge(edge) {
        if (!edge) return
        setTreeSelection(`edge:${edge.key}`)
        setTreeDefEditing(false)
        setTreeMergeTarget('')
        if (treeNodeById.has(edge.from)) setTreeFocus(edge.from)
      }

      function treeNodeTitle(id) {
        return treeNodeById.get(id)?.title || id
      }

      function treeSectionTitle(chapterIdForKey, sectionId) {
        if (!sectionId) return ''
        const state = treeChapterStates.find((item) => item.id === chapterIdForKey)
        return state?.sections?.find((item) => item.id === sectionId)?.text || sectionId
      }

      function reviewItemSourceLabel(item) {
        if (!item) return ''
        const blocks = (item.sourceBlockIds || []).join(' · ')
        if (item.targetKind === 'concept') return `概念 · ${treeNodeTitle(item.targetId)}${blocks ? ` · ${blocks}` : ''}`
        if (item.targetKind === 'edge') {
          const edge = treeEdgeByKey.get(item.targetId)
          return `关系 · ${edge ? edge.claim : item.targetId}${blocks ? ` · ${blocks}` : ''}`
        }
        return `来自 ${item.pageSlug}${blocks ? ` · ${blocks}` : ''}`
      }

      function renderTreeNodeInspector(node) {
        const isConcept = node.type === 'concept'
        const sources = node.sources || []
        const relatedEdges = activeTreeEdges.filter((edge) => edge.from === node.id || edge.to === node.id)
        const grouped = {}
        for (const edge of relatedEdges) {
          if (!grouped[edge.type]) grouped[edge.type] = []
          grouped[edge.type].push(edge)
        }
        const nodeQuestions = treeQuestionsAll.filter((question) => question.status !== 'dropped'
          && question.target?.kind === 'concept' && question.target.id === node.id)
        const weak = weakKeySet.has(`${node.type}:${node.id}`)
        const notes = (tree?.notes || []).filter((note) => sources.some((source) => source.blockId === note.sectionId && source.chapterId === note.chapterId))
        const otherConcepts = activeTreeNodes.filter((item) => item.type === 'concept' && item.id !== node.id)
        const activeQuestion = nodeQuestions.find((question) => question.status === 'active')
        return h('div', { className: 'rlw-tree-card' },
          h('div', { className: 'rlw-tree-card-top' },
            h('span', { className: 'rlw-tree-kind' }, isConcept ? '概念' : '论文', node.status === 'proposed' ? ' · 待确认' : '', weak ? ' · 薄弱' : ''),
            h('button', { type: 'button', className: 'rlw-tree-iconclose', onClick: () => setTreeSelection(''), title: '取消选中', 'aria-label': '取消选中' }, h(Icon, { name: 'close', size: 14 })),
          ),
          h('h2', null, node.title),
          isConcept ? h('div', { className: 'rlw-tree-def' },
            treeDefEditing
              ? h(React.Fragment, null,
                  h('textarea', { className: 'rlw-tree-def-input', rows: 3, value: treeDefDraft, onChange: (event) => setTreeDefDraft(event.target.value), autoFocus: true }),
                  h('div', { className: 'rlw-tree-inline-actions' },
                    h('button', { type: 'button', className: 'rlw-tree-btn primary', onClick: () => saveTreeDefinition(node.id, treeDefDraft) }, '保存定义'),
                    h('button', { type: 'button', className: 'rlw-tree-btn', onClick: () => setTreeDefEditing(false) }, '取消'),
                  ),
                )
              : h(React.Fragment, null,
                  h('p', null, node.definition || '（还没有定义）'),
                  h('button', { type: 'button', className: 'rlw-tree-link', onClick: () => { setTreeDefDraft(node.definition || ''); setTreeDefEditing(true) } }, node.definitionOrigin === 'user' ? '改定义（你写的）' : '改定义'),
                ),
          ) : null,
          isConcept && (node.aliases || []).length ? h('div', { className: 'rlw-tree-aliases' }, node.aliases.map((alias) => h('span', { key: alias }, alias))) : null,
          !isConcept ? h('div', { className: 'rlw-tree-paper-meta' },
            h('p', null, [Array.isArray(node.authors) ? node.authors.join(', ') : node.authors, node.year, node.venue].filter(Boolean).join(' · ')),
            h('div', { className: 'rlw-tree-inline-actions' },
              node.url ? h('a', { className: 'rlw-tree-btn', href: node.url, target: '_blank', rel: 'noopener noreferrer' }, '原站') : null,
              node.localMaterialId ? h('button', {
                type: 'button',
                className: 'rlw-tree-btn',
                onClick: (event) => openReferenceSheet({
                  type: 'external',
                  kind: 'paper',
                  id: node.localMaterialId,
                  localMaterial: node.localMaterialId,
                  title: node.title,
                  href: node.url,
                  page: sources[0]?.page || '',
                  highlight: sources[0]?.highlight || '',
                }, event),
              }, '打开本地 PDF') : null,
            ),
          ) : null,
          node.status === 'proposed' ? h('div', { className: 'rlw-tree-proposal' },
            h('div', { className: 'rlw-tree-inline-actions' },
              h('button', { type: 'button', className: 'rlw-tree-btn primary', onClick: () => confirmTreeTarget({ kind: node.type === 'paper' ? 'paper' : 'concept', id: node.id }) }, '确认'),
              h('button', { type: 'button', className: 'rlw-tree-btn', onClick: () => rejectTreeTarget({ kind: node.type === 'paper' ? 'paper' : 'concept', id: node.id }) }, '拒绝'),
            ),
            isConcept ? h('div', { className: 'rlw-tree-merge' },
              h('select', { value: treeMergeTarget, onChange: (event) => setTreeMergeTarget(event.target.value), 'aria-label': '合并到已有概念' },
                h('option', { value: '' }, '合并到已有概念…'),
                otherConcepts.map((item) => h('option', { key: item.id, value: item.id }, item.title)),
              ),
              h('button', { type: 'button', className: 'rlw-tree-btn', disabled: !treeMergeTarget, onClick: () => mergeTreeConcepts(node.id, treeMergeTarget) }, '合并'),
            ) : null,
          ) : null,
          h('section', { className: 'rlw-tree-card-section' },
            h('h3', null, '出现在 ', h('em', null, String(sources.length))),
            sources.length
              ? h('div', { className: 'rlw-tree-sources' }, sources.map((source, index) => h('button', {
                  key: `${source.blockId}:${source.role || ''}:${index}`,
                  type: 'button',
                  className: `rlw-tree-source${source.stale ? ' is-stale' : ''}`,
                  onClick: () => openChapterAtBlock(source.chapterId, source.blockId),
                  title: '回到原文这一块',
                },
                  h('span', { className: 'rlw-tree-source-meta' }, `${source.chapterId}${source.sectionId ? ` · ${treeSectionTitle(source.chapterId, source.sectionId)}` : ''}${source.role ? ` · ${TREE_ROLE_LABELS[source.role] || source.role}` : ''}${source.stale ? ' · 出处已更新' : ''}${source.page ? ` · p.${source.page}` : ''}`),
                  h('span', { className: 'rlw-tree-source-quote' }, source.highlight || source.quote || source.loc || source.blockId),
                )))
              : h('p', { className: 'rlw-tree-muted' }, '还没有来源块。'),
          ),
          isConcept ? h('section', { className: 'rlw-tree-card-section' },
            h('h3', null, '关系 ', h('em', null, String(relatedEdges.length))),
            Object.keys(grouped).length
              ? Object.entries(grouped).map(([type, edges]) => h('div', { key: type, className: 'rlw-tree-edge-group' },
                  h('span', { className: 'rlw-tree-edge-type' }, TREE_TYPE_LABELS[type] || type),
                  edges.map((edge) => {
                    const otherId = edge.from === node.id ? edge.to : edge.from
                    return h('button', { key: edge.key, type: 'button', className: `rlw-tree-relation${weakKeySet.has(`edge:${edge.key}`) ? ' is-weak' : ''}`, onClick: () => selectTreeEdge(edge) },
                      h('b', null, `${edge.from === node.id ? '→' : '←'} ${treeNodeTitle(otherId)}`),
                      h('span', null, edge.claim),
                    )
                  }),
                ))
              : h('p', { className: 'rlw-tree-muted' }, '还没有关系。'),
          ) : null,
          notes.length ? h('section', { className: 'rlw-tree-card-section' },
            h('h3', null, '相关边注 ', h('em', null, String(notes.length))),
            notes.map((note) => h('p', { key: note.id, className: 'rlw-tree-note' }, note.body)),
          ) : null,
          nodeQuestions.length ? h('section', { className: 'rlw-tree-card-section' },
            h('h3', null, '复习题 ', h('em', null, String(nodeQuestions.length))),
            nodeQuestions.map((question) => h('div', { key: question.id, className: 'rlw-tree-question' },
              h('span', { className: `rlw-tree-qstatus is-${question.status}` }, question.status === 'active' ? '已生效' : question.status === 'pending' ? '待确认' : '已作废'),
              h('p', null, question.question),
            )),
          ) : null,
          isConcept ? h('div', { className: 'rlw-tree-card-foot' },
            h('button', {
              type: 'button',
              className: 'rlw-tree-btn',
              onClick: () => practiceTreeTarget(
                'concept',
                node.id,
                activeQuestion?.question || `不看笔记，用自己的话解释「${node.title}」，并说出它和至少一个相邻概念的关系。`,
                activeQuestion?.expectedPoints || [node.definition || node.title, '和一个相邻概念的关系'],
                sources[0]?.blockId,
                node.title,
              ),
            }, '用这个概念考我'),
          ) : null,
        )
      }

      function renderTreeEdgeInspector(edge) {
        const fromNode = treeNodeById.get(edge.from)
        const toNode = treeNodeById.get(edge.to)
        const weak = weakKeySet.has(`edge:${edge.key}`)
        const evidence = edge.evidence || []
        const edgeQuestions = treeQuestionsAll.filter((question) => question.status !== 'dropped'
          && question.target?.kind === 'edge' && treeTargetKey(question.target) === edge.key)
        const activeQuestion = edgeQuestions.find((question) => question.status === 'active')
        const fromTitle = fromNode?.title || edge.from
        const toTitle = toNode?.title || edge.to
        return h('div', { className: 'rlw-tree-card' },
          h('div', { className: 'rlw-tree-card-top' },
            h('span', { className: 'rlw-tree-kind' }, `关系 · ${TREE_TYPE_LABELS[edge.type] || edge.type}`, edge.status === 'proposed' ? ' · 待确认' : '', weak ? ' · 薄弱' : ''),
            h('button', { type: 'button', className: 'rlw-tree-iconclose', onClick: () => setTreeSelection(''), title: '取消选中', 'aria-label': '取消选中' }, h(Icon, { name: 'close', size: 14 })),
          ),
          h('h2', null, edge.claim),
          h('div', { className: 'rlw-tree-endpoints' },
            h('button', { type: 'button', className: `rlw-tree-endpoint${fromNode?.status === 'proposed' ? ' is-proposed' : ''}`, onClick: () => fromNode && selectTreeNode(fromNode.id) }, fromTitle),
            h('span', { 'aria-hidden': true }, '→'),
            h('button', { type: 'button', className: `rlw-tree-endpoint${toNode?.status === 'proposed' ? ' is-proposed' : ''}`, onClick: () => toNode && selectTreeNode(toNode.id) }, toTitle),
          ),
          edge.status === 'proposed' ? h('div', { className: 'rlw-tree-proposal' },
            h('p', { className: 'rlw-tree-muted' }, '确认这条关系时，会一并确认它还没确认的新端点。'),
            h('div', { className: 'rlw-tree-inline-actions' },
              h('button', { type: 'button', className: 'rlw-tree-btn primary', onClick: () => confirmTreeTarget({ kind: 'edge', id: edge.key }) }, '确认'),
              h('button', { type: 'button', className: 'rlw-tree-btn', onClick: () => rejectTreeTarget({ kind: 'edge', id: edge.key }) }, '拒绝'),
            ),
          ) : h('div', { className: 'rlw-tree-inline-actions' },
            h('button', { type: 'button', className: 'rlw-tree-btn subtle-danger', onClick: () => rejectTreeTarget({ kind: 'edge', id: edge.key }) }, '移除这条关系'),
          ),
          h('section', { className: 'rlw-tree-card-section' },
            h('h3', null, '证据 ', h('em', null, String(evidence.length))),
            evidence.length
              ? h('div', { className: 'rlw-tree-sources' }, evidence.map((item, index) => h('button', {
                  key: `${item.blockId}:${index}`,
                  type: 'button',
                  className: `rlw-tree-source${item.stale ? ' is-stale' : ''}`,
                  onClick: () => openChapterAtBlock(item.chapterId, item.blockId),
                },
                  h('span', { className: 'rlw-tree-source-meta' }, `${item.chapterId} · ${item.blockId}${item.stale ? ' · 出处已更新' : ''}`),
                  h('span', { className: 'rlw-tree-source-quote' }, item.quote || item.blockId),
                )))
              : h('p', { className: 'rlw-tree-muted' }, '这条关系还没有证据。'),
          ),
          edgeQuestions.length ? h('section', { className: 'rlw-tree-card-section' },
            h('h3', null, '复习题 ', h('em', null, String(edgeQuestions.length))),
            edgeQuestions.map((question) => h('div', { key: question.id, className: 'rlw-tree-question' },
              h('span', { className: `rlw-tree-qstatus is-${question.status}` }, question.status === 'active' ? '已生效' : question.status === 'pending' ? '待确认' : '已作废'),
              h('p', null, question.question),
            )),
          ) : null,
          h('div', { className: 'rlw-tree-card-foot' },
            h('button', {
              type: 'button',
              className: 'rlw-tree-btn',
              onClick: () => practiceTreeTarget(
                'edge',
                edge.key,
                activeQuestion?.question || `为什么「${fromTitle}」和「${toTitle}」之间是「${edge.claim}」？`,
                activeQuestion?.expectedPoints || [edge.claim, '能指回原文证据'],
                evidence[0]?.blockId,
                '这条关系',
              ),
            }, '用这条关系考我'),
          ),
        )
      }

      React.useEffect(() => {
        if (!treeBusy) return
        let stopped = false
        const tick = async () => {
          try {
            const data = await api('/tree/state')
            if (stopped) return
            setTreeState(data)
            const stillBusy = Object.values(data.jobs || {}).some((job) => job.running || job.pendingThrough)
            if (!stillBusy) {
              const full = await api('/tree')
              if (!stopped) setTree(full)
            }
          } catch { /* 轮询失败不打扰阅读 */ }
        }
        const timer = setInterval(tick, 2000)
        return () => { stopped = true; clearInterval(timer) }
      }, [treeBusy])

      React.useEffect(() => {
        if (!treeState || mode !== 'reader' || !chapterId) return
        if (treeReportRef.current.chapterId !== chapterId) return
        const state = (treeState.chapters || []).find((item) => item.id === chapterId)
        const summary = state?.lastSummary
        if (!summary?.batchId || treeSeenBatchRef.current === summary.batchId) return
        treeSeenBatchRef.current = summary.batchId
        const concepts = Number(summary.newConcepts) || 0
        const edges = Number(summary.newEdges) || 0
        const sources = Number(summary.newSources) || 0
        if (!concepts && !edges && !sources) {
          setIngestResult('')
          return
        }
        const parts = [
          concepts ? `+${concepts} 个概念` : null,
          edges ? `+${edges} 条关系` : null,
          (!concepts && !edges && sources) ? `+${sources} 处来源` : null,
        ].filter(Boolean)
        setIngestResult(`知识树：本节 ${parts.join('、')}`)
      }, [treeState, mode, chapterId])

      React.useEffect(() => {
        if (!pendingBlockTarget || mode !== 'reader' || !chapter) return
        if (pendingBlockTarget.chapterId !== chapter.id) return
        const root = articleRef.current
        const scroller = root?.closest('.rlw-main')
        if (!root || !scroller) return
        const block = [...root.querySelectorAll('[data-block-id]')].find((node) => node.getAttribute('data-block-id') === pendingBlockTarget.blockId)
        if (!block) {
          setPendingBlockTarget(null)
          return
        }
        const top = scroller.scrollTop + block.getBoundingClientRect().top - scroller.getBoundingClientRect().top - 120
        const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches
        scroller.scrollTo({ top: Math.max(0, top), behavior: reduce ? 'auto' : 'smooth' })
        block.classList.remove('is-tree-target')
        void block.offsetWidth
        block.classList.add('is-tree-target')
        const timer = setTimeout(() => block.classList.remove('is-tree-target'), 2200)
        setPendingBlockTarget(null)
        return () => clearTimeout(timer)
      }, [pendingBlockTarget, mode, chapter?.id, htmlNonce])

      return h('div', {
        ref: rootRef,
        className: `rlw${mode === 'home' ? ' rlw-home-mode' : ''}${mapCompact ? ' rlw-compact' : ''}${hideMargins ? ' rlw-nomargin' : ''}${narrow ? ' rlw-narrow' : ''}${mapOpen ? ' rlw-map-open' : ''}${mode === 'reader' ? ' rlw-d-reader' : ''}${mode === 'tree' ? ' rlw-tree-mode' : ''}${mode === 'reader' && readerCompact ? ' rlw-d-compact' : ''}${mode === 'reader' && readerTight ? ' rlw-d-tight' : ''}${mode === 'reader' && readerSmall ? ' rlw-d-small' : ''}${mode === 'reader' && spreadMid ? ' rlw-d-spread-mid' : ''}${mode === 'reader' ? ' palette-marks' : ''}`,
        'data-chapter-layout': chapterLayout,
        'data-palette': chapterPalette,
      },
        styleTag(),
        h('header', { className: `rlw-head${mode === 'reader' ? '' : ' rlw-d-header'}` },
          h('button', {
            type: 'button',
            className: 'rlw-brand',
            onClick: () => { setMode('home'); setMapOpen(false) },
            title: '回到总览',
          },
            h('span', { className: 'rlw-logo' }, h(Icon, { name: 'book', size: 20 })),
            h('span', { className: 'rlw-brand-text' }, h('b', null, 'RL 学习工作台'), h('small', null, 'STUDY ZINE / NO.01')),
          ),
          h('nav', { className: 'rlw-tabs', 'aria-label': '工作台视图' },
            h('button', { type: 'button', className: `rlw-tab ${mode === 'home' ? 'on' : ''}`, onClick: () => { setMode('home'); setMapOpen(false) }, 'aria-label': '总览', title: '总览', 'aria-current': mode === 'home' ? 'page' : undefined }, h(Icon, { name: 'home', size: 16 }), h('span', null, '总览')),
            h('button', { type: 'button', className: `rlw-tab ${mode === 'reader' ? 'on' : ''}`, onClick: () => { setMode('reader'); setMapOpen(false) }, 'aria-label': '阅读', title: '阅读', 'aria-current': mode === 'reader' ? 'page' : undefined }, h(Icon, { name: 'reader', size: 16 }), h('span', null, '阅读')),
            h('button', { type: 'button', className: `rlw-tab ${mode === 'tree' ? 'on' : ''}`, onClick: () => { setMode('tree'); setMapOpen(false) }, 'aria-label': '知识树', title: '知识树', 'aria-current': mode === 'tree' ? 'page' : undefined }, h(Icon, { name: 'tree', size: 16 }), h('span', null, '知识树')),
          ),
          h('div', { className: 'rlw-spacer' }),
          h('div', { className: 'rlw-head-right' },
            h('button', {
              type: 'button',
              className: `rlw-icon-btn rlw-map-toggle${mapOpen ? ' is-open' : ''}`,
              onClick: () => setMapOpen((open) => !open),
              title: mapOpen ? '收起路线图' : '打开路线图',
              'aria-label': mapOpen ? '收起路线图' : '打开路线图',
              'aria-expanded': mapOpen,
            }, h(Icon, { name: 'map', size: 20 }), h('span', { className: 'rlw-map-toggle-label' }, '路线图')),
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
          mode === 'reader' && mapOpen ? h('div', { className: 'rlw-route-layer' },
            h('div', { className: `rlw-rw${narrow ? ' is-narrow' : ''}${routeMapTight ? ' is-tight' : ''}` },
              h(RoutePlan, {
                open: mapOpen,
                items: routeMapItems,
                activeIndex: routeMapActiveIndex,
                nextIndex: routeMapNextIndex,
                readCount,
                chapterCount: chapters.length,
                countLabel: 'CHAPTERS',
                panelWidth,
                coinsLit,
                totalCoins,
                showPet: true,
                direct: true,
                hint: '点站台 → 打开该章；两端回总览 / 去知识树',
                onPick: pickFromRouteMap,
                onClose: () => setMapOpen(false),
                onPlay: () => { setMazeGameOpen(true); setMapOpen(false) },
              }),
            ),
          ) : null,
          h('div', { className: 'rlw-stage' },
            mode === 'home' ? h('div', { className: 'rlw-view rlw-home-view', style: { display: 'flex' } },
              h(HomeRunway, {
                chapters,
                ticketIndex,
                treeStates: treeChapterStates,
                readCount,
                loading,
                inputEnabled: !reviewOpen && !mapOpen && !mazeGameOpen,
                mapOpen,
                onOpen: pickChapter,
                onRefresh: refresh,
                onMapClose: () => setMapOpen(false),
                onPlayMaze: () => { setMazeGameOpen(true); setMapOpen(false) },
              }),
            ) : null,

            h('div', { className: 'rlw-view rlw-tree-view', style: { display: mode === 'tree' ? 'flex' : 'none' } },
              h('main', { className: 'rlw-main rlw-tree-main' },
                h('section', { className: 'rlw-tree-hero' },
                  h('div', { className: 'rlw-tree-hero-copy' },
                    h('span', { className: 'rlw-tree-kicker' }, 'KNOWLEDGE TREE · 知识树'),
                    h('h1', null, '读出来的概念网络'),
                    h('p', { className: 'rlw-tree-lede' }, '节点是概念和论文，边是它们之间的关系；每一条都能点回正文。树只从读过的地方长出来。'),
                    h('div', { className: 'rlw-tree-stats' },
                      [['概念', treeStats.concepts], ['论文', treeStats.papers], ['关系', treeStats.edges], ['待确认', treeStats.pending]].map(([label, value]) => (
                        h('span', { key: label, className: `rlw-tree-stat${label === '待确认' && value ? ' is-hot' : ''}` }, h('b', null, String(value || 0)), h('small', null, label))
                      )),
                    ),
                  ),
                  h('div', { className: 'rlw-tree-hero-side' },
                    h('div', { className: 'rlw-tree-progress-card' },
                      h('span', { className: 'rlw-tree-kicker' }, '整理进度'),
                      h('b', null, `${treeChapterStates.filter((item) => item.throughBlockId).length} / ${chapters.length} 章`),
                      h('p', null, treeChapterStates.some((item) => item.throughBlockId) ? '已整理的章节会在下方列出水位。' : '还没有整理过；读完一节就会开始。'),
                    ),
                    h('button', { type: 'button', className: 'rlw-tree-btn', onClick: () => { setMode('reader'); setMapOpen(false) } }, '回阅读 ', h(Icon, { name: 'arrow', size: 13 })),
                  ),
                ),
                (pendingTreeNodes.length + pendingTreeEdges.length) > 0 ? h('section', { className: 'rlw-tree-pending' },
                  h('div', { className: 'rlw-tree-section-head' },
                    h('div', null,
                      h('span', { className: 'rlw-tree-kicker' }, 'TO CONFIRM'),
                      h('h2', null, `待确认 ${pendingTreeNodes.length + pendingTreeEdges.length}`),
                      h('p', null, '虚线的是 AI 的提议。确认后变成实线；相关问题才会进入复习队列。'),
                    ),
                    h('button', { type: 'button', className: 'rlw-tree-btn', onClick: () => setTreePendingOpen((open) => !open) }, treePendingOpen ? '收起' : '展开'),
                  ),
                  treePendingOpen ? h('div', { className: 'rlw-tree-pending-list' },
                    treePendingBatches.map((batch) => h('div', { key: batch.batchId, className: 'rlw-tree-batch' },
                      h('div', { className: 'rlw-tree-batch-head' },
                        h('div', null,
                          h('b', null, batch.title),
                          h('span', null, batch.summary),
                        ),
                        h('div', { className: 'rlw-tree-inline-actions' },
                          h('button', { type: 'button', className: 'rlw-tree-btn primary', onClick: () => confirmTreeTarget({ kind: 'batch', batchId: batch.batchId }) }, '整批确认'),
                          h('button', { type: 'button', className: 'rlw-tree-btn', onClick: () => rejectTreeTarget({ kind: 'batch', batchId: batch.batchId }) }, '整批拒绝'),
                        ),
                      ),
                      h('div', { className: 'rlw-tree-batch-items' },
                        [
                          ...batch.nodes.map((node) => h('button', {
                            key: `batch-node:${node.id}`,
                            type: 'button',
                            className: 'rlw-tree-batch-item',
                            onClick: () => selectTreeNode(node.id),
                          },
                            h('span', { className: 'rlw-tree-kind' }, node.type === 'paper' ? '论文' : '概念'),
                            h('b', null, node.title),
                            h('small', null, node.type === 'paper' ? [node.year, node.venue].filter(Boolean).join(' · ') : (node.definition || '')),
                          )),
                          ...batch.edges.map((edge) => h('button', {
                            key: `batch-edge:${edge.key}`,
                            type: 'button',
                            className: 'rlw-tree-batch-item',
                            onClick: () => selectTreeEdge(edge),
                          },
                            h('span', { className: 'rlw-tree-kind' }, TREE_TYPE_LABELS[edge.type] || edge.type),
                            h('b', null, edge.claim),
                            h('small', null, `${treeNodeTitle(edge.from)} → ${treeNodeTitle(edge.to)}`),
                          )),
                        ],
                      ),
                    )),
                  ) : null,
                ) : null,
                h('section', { className: 'rlw-tree-chapters' },
                  h('div', { className: 'rlw-tree-section-head' },
                    h('div', null,
                      h('h2', null, '章节整理'),
                      h('p', null, '读完一节会自动整理；旧章节、原稿更新后的章节和失败的一节都可以在这里补。'),
                    ),
                    h('button', { type: 'button', className: 'rlw-tree-btn', onClick: refreshTree }, '刷新'),
                  ),
                  h('div', { className: 'rlw-tree-chapter-list' },
                    chapters.map((item, index) => {
                      const state = treeChapterStates.find((entry) => entry.id === item.id) || { id: item.id, hasBlocks: false, throughBlockId: null, covered: false, needsReorg: false, lastError: null }
                      const running = Boolean(state.running || (treeState && treeState.jobs && treeState.jobs[item.id] && treeState.jobs[item.id].running))
                      const status = running ? '整理中…' : state.lastError ? '还没整理好' : state.needsReorg ? '原稿已更新 · 可重新整理' : state.covered ? '已整理到章末' : state.throughBlockId ? `已整理到 ${state.throughBlockId}` : item.read ? '已读 · 还没整理' : '还没整理'
                      const actionLabel = running ? '整理中…' : state.needsReorg ? '重新整理' : state.covered ? '重新整理' : state.throughBlockId ? '继续整理' : item.read ? '整理已读' : '整理本章'
                      const force = Boolean(state.covered || state.needsReorg)
                      return h('div', { key: item.id, className: `rlw-tree-chapter-row${state.lastError ? ' is-error' : ''}` },
                        h('span', { className: 'rlw-tree-chapter-no' }, `CH ${String(index + 1).padStart(2, '0')}`),
                        h('div', { className: 'rlw-tree-chapter-copy' },
                          h('b', null, chapterShortTitle(item.title)),
                          h('span', null, status),
                        ),
                        h('button', {
                          type: 'button',
                          className: 'rlw-tree-btn',
                          disabled: running || !state.hasBlocks || !item.lastBlockId,
                          onClick: () => organizeChapter(item.id, force),
                        }, actionLabel),
                      )
                    }),
                  ),
                ),
                h('section', { className: 'rlw-tree-toolbar', 'aria-label': '筛选知识树' },
                  h('label', { className: 'rlw-tree-field' },
                    h('span', null, '章节'),
                    h('select', { value: treeFilterChapter, onChange: (event) => setTreeFilterChapter(event.target.value) },
                      h('option', { value: '' }, '全部章节'),
                      chapters.map((item, index) => h('option', { key: item.id, value: item.id }, `第 ${index + 1} 章`)),
                    ),
                  ),
                  h('label', { className: 'rlw-tree-field' },
                    h('span', null, '关系'),
                    h('select', { value: treeFilterType, onChange: (event) => setTreeFilterType(event.target.value) },
                      h('option', { value: '' }, '全部关系'),
                      Object.entries(TREE_TYPE_LABELS).map(([type, label]) => h('option', { key: type, value: type }, label)),
                    ),
                  ),
                  h('label', { className: 'rlw-tree-check' }, h('input', { type: 'checkbox', checked: treeShowPapers, onChange: (event) => setTreeShowPapers(event.target.checked) }), '显示论文'),
                  h('label', { className: 'rlw-tree-check' }, h('input', { type: 'checkbox', checked: treeShowProposed, onChange: (event) => setTreeShowProposed(event.target.checked) }), '显示待确认'),
                  h('label', { className: 'rlw-tree-check' }, h('input', { type: 'checkbox', checked: treeWeakOnly, onChange: (event) => setTreeWeakOnly(event.target.checked) }), '只看薄弱'),
                  h('span', { className: 'rlw-tree-toolbar-spacer' }),
                  h('button', {
                    type: 'button',
                    className: 'rlw-tree-btn',
                    onClick: () => { setTreeFilterChapter(''); setTreeFilterType(''); setTreeShowPapers(true); setTreeShowProposed(true); setTreeWeakOnly(false); setTreeQuery('') },
                  }, '清空筛选'),
                ),
                h('div', { className: 'rlw-tree-layout' },
                  h('aside', { className: 'rlw-tree-index', 'aria-label': '节点索引' },
                    h('div', { className: 'rlw-tree-index-head' }, h('span', null, '节点索引'), h('b', null, String(treeIndexNodes.length))),
                    h('input', {
                      className: 'rlw-tree-search',
                      value: treeQuery,
                      onChange: (event) => setTreeQuery(event.target.value),
                      placeholder: '搜概念 / 别名 / 定义',
                      'aria-label': '搜索知识树节点',
                    }),
                    h('div', { className: 'rlw-tree-index-list' },
                      treeIndexNodes.length
                        ? treeIndexNodes.map((node) => h('button', {
                            key: node.id,
                            type: 'button',
                            className: `rlw-tree-index-item${node.id === selectedTreeNodeId ? ' is-on' : ''}`,
                            onClick: () => selectTreeNode(node.id),
                          },
                            h('span', { className: `rlw-tree-dot is-${node.type}${node.status === 'proposed' ? ' is-proposed' : ''}${weakKeySet.has(`${node.type}:${node.id}`) ? ' is-weak' : ''}` }),
                            h('span', { className: 'rlw-tree-index-title' }, node.title),
                            h('small', null, node.type === 'paper' ? '论文' : (node.status === 'proposed' ? '待确认' : '概念')),
                          ))
                        : h('p', { className: 'rlw-tree-muted' }, treeGraphNodes.length ? '没有匹配的节点。' : '筛选后没有节点。'),
                    ),
                  ),
                  h('section', { className: 'rlw-tree-graph-panel' },
                    h('div', { className: 'rlw-tree-graph-head' },
                      h('div', null,
                        h('span', { className: 'rlw-tree-kicker' }, 'FOCUS + EXPAND'),
                        h('h2', null, treeGraphFocusNode ? treeGraphFocusNode.title : '还没有概念'),
                        h('p', null, treeGraphFocusNode ? `点邻居继续展开 · 当前 ${treeGraph.nodes.length} 个节点 / ${treeGraph.edges.length} 条关系` : '读完一节，概念会从这里长出来。'),
                      ),
                      h('div', { className: 'rlw-tree-graph-tools' },
                        h('select', {
                          className: 'rlw-tree-focus-select',
                          value: treeGraphFocusId || '',
                          onChange: (event) => { if (event.target.value) selectTreeNode(event.target.value) },
                          'aria-label': '选择焦点节点',
                        }, treeGraphNodes.map((node) => h('option', { key: node.id, value: node.id }, `${node.type === 'paper' ? '论文' : '概念'} · ${node.title}`))),
                        h('button', { type: 'button', className: 'rlw-tree-btn', onClick: () => { setTreeFocus(''); setTreeExpanded([]); setTreeSelection('') } }, '重置焦点'),
                      ),
                    ),
                    treeGraph.nodes.length
                      ? h('div', { className: 'rlw-tree-canvas' },
                          treeGraph.nodes.length === 1 && treeGraphNodes.length > 1 ? h('div', { className: 'rlw-tree-canvas-hint' },
                            `还有 ${treeGraphNodes.length - 1} 个节点没有连到这个焦点；用节点索引${treeGraphNodes.length ? ' / 下拉选择' : ''}切换。`,
                          ) : null,
                          h('svg', { className: 'rlw-tree-lines', viewBox: '0 0 100 100', preserveAspectRatio: 'none', 'aria-hidden': true },
                            treeGraph.edges.map((edge) => {
                              const a = treeGraph.positions.get(edge.from)
                              const b = treeGraph.positions.get(edge.to)
                              if (!a || !b) return null
                              return h('line', {
                                key: edge.key,
                                x1: a.x,
                                y1: a.y,
                                x2: b.x,
                                y2: b.y,
                                vectorEffect: 'non-scaling-stroke',
                                className: `rlw-tree-line${edge.status === 'proposed' ? ' is-proposed' : ''}${treeSelection === `edge:${edge.key}` ? ' is-selected' : ''}${weakKeySet.has(`edge:${edge.key}`) ? ' is-weak' : ''}`,
                              })
                            }),
                          ),
                          treeGraph.edges.map((edge) => {
                            const a = treeGraph.positions.get(edge.from)
                            const b = treeGraph.positions.get(edge.to)
                            if (!a || !b) return null
                            return h('button', {
                              key: `label:${edge.key}`,
                              type: 'button',
                              className: `rlw-tree-edge-label${treeSelection === `edge:${edge.key}` ? ' is-on' : ''}${edge.status === 'proposed' ? ' is-proposed' : ''}`,
                              style: { left: `${(a.x + b.x) / 2}%`, top: `${(a.y + b.y) / 2}%` },
                              onClick: () => selectTreeEdge(edge),
                              title: edge.claim,
                              'aria-label': `关系：${edge.claim}`,
                            }, TREE_TYPE_LABELS[edge.type] || edge.type)
                          }),
                          treeGraph.nodes.map((node) => {
                            const position = treeGraph.positions.get(node.id)
                            if (!position) return null
                            const weak = weakKeySet.has(`${node.type}:${node.id}`)
                            return h('button', {
                              key: `node:${node.id}`,
                              type: 'button',
                              className: `rlw-tree-node is-${node.type}${node.status === 'proposed' ? ' is-proposed' : ''}${node.id === treeGraph.focusId ? ' is-focus' : ''}${node.id === selectedTreeNodeId ? ' is-selected' : ''}${weak ? ' is-weak' : ''}`,
                              style: { left: `${position.x}%`, top: `${position.y}%` },
                              onClick: () => selectTreeNode(node.id),
                              'aria-pressed': node.id === selectedTreeNodeId,
                              title: node.type === 'paper' ? node.title : (node.definition || node.title),
                            },
                              h('span', { className: 'rlw-tree-node-kind' }, node.type === 'paper' ? '论文' : '概念', node.status === 'proposed' ? ' · 待确认' : '', weak ? ' · 薄弱' : ''),
                              h('b', null, node.title),
                            )
                          }),
                        )
                      : h('div', { className: 'rlw-tree-graph-empty' },
                          h('span', { className: 'rlw-tree-empty-mark' }, h(Icon, { name: 'tree', size: 26 })),
                          h('h3', null, '知识树还是空的'),
                          h('p', null, '树只从读过的地方长出来：读完一节，或点「整理已读」，概念和论文会带着出处出现在这里。'),
                          h('button', { type: 'button', className: 'rlw-tree-btn primary', onClick: () => { setMode('reader'); setMapOpen(false) } }, '回阅读'),
                        ),
                    treeGraph.nodes.length ? h('div', { className: 'rlw-tree-legend' },
                      h('span', null, '虚线 = 待确认'),
                      h('span', null, '红点 = 答不好'),
                      h('span', null, '点节点选焦点，点邻居继续展开'),
                    ) : null,
                  ),
                  h('aside', { className: 'rlw-tree-inspector', 'aria-label': '检查卡' },
                    selectedTreeEdge
                      ? renderTreeEdgeInspector(selectedTreeEdge)
                      : selectedTreeNode
                        ? renderTreeNodeInspector(selectedTreeNode)
                        : h('div', { className: 'rlw-tree-card rlw-tree-card-empty' },
                            h('span', { className: 'rlw-tree-kicker' }, 'INSPECTOR'),
                            h('h2', null, '选一个概念或关系'),
                            h('p', null, '左边点节点看定义、出处和关系；点连线上的类型标签看这条关系的证据。'),
                          ),
                  ),
                ),
              ),
            ),

            h('div', { className: 'rlw-view rlw-reader-view', style: { display: mode === 'reader' ? 'flex' : 'none' } },
              h('main', { className: 'rlw-main' },
                chapter ? h(React.Fragment, null,
                  h('header', { className: 'rlw-d-mast', 'aria-label': '章节封面' },
                    h('div', { className: 'rlw-d-mast-inner' },
                      h('div', { className: 'rlw-d-no', 'aria-hidden': true }, chapterNo || '--'),
                      h('div', { className: 'rlw-d-mast-copy' },
                        h('div', { className: 'rlw-d-kicker' }, chapterNo ? `LLM RL / CHAPTER ${chapterNo}` : 'LLM RL'),
                        h('h1', null, chapterTitleLines.map((line, index) => h('span', { key: index }, line))),
                        h('div', { className: 'rlw-d-mast-meta' },
                          h('span', null, chapterNo ? `第 ${Number(chapterNo)} 章` : '章节'),
                          h('span', null, `${sectionCount || currentChapterMeta?.sections || 0} 节`),
                          h('span', null, `${chapter.hours || '—'}h`),
                          chapter.edited ? h('span', null, '已编辑') : null,
                          h('span', null, `${chapterNotes.length} 条批注`),
                        ),
                      ),
                      h('div', { className: 'rlw-d-mast-side' },
                        h('div', { className: 'rlw-d-stamp' },
                          h('small', null, 'READ THIS SHEET'),
                          h('b', null, 'LLM RL', h('br'), `CH.${chapterNo || '--'}`),
                          h('i', { 'aria-hidden': true }),
                        ),
                      ),
                    ),
                    chapterLayout === 'spread' && chapterQuestions.length ? h('div', { className: 'rlw-d-mast-questions', 'aria-label': '本章三问' },
                      h('div', { className: 'rlw-d-mast-q-label' }, h('span', null, '本章三问'), h('b', null, '先看题，再读文')),
                      chapterQuestions.map((question, index) => h('div', { className: 'rlw-d-mast-q', key: index },
                        h('b', null, `Q.${String(index + 1).padStart(2, '0')}`),
                        h('p', null, question?.text || ''),
                        question?.refs ? h('span', null, `→ ${question.refs}`) : null,
                      )),
                    ) : null,
                  ),
                  h('div', { className: 'rlw-d-ribbon', 'aria-hidden': true },
                    h('div', { className: 'rlw-d-ribbon-track' },
                      [0, 1, 2, 3, 4, 5].map((copy) => ribbonSequence.map((text, index) => h('span', { key: `${copy}-${index}` }, text))),
                    ),
                  ),
                  h('div', { className: 'rlw-d-grid' },
                    h('div', { className: `rlw-d-toolbar${chapterEditing ? ' is-editing' : ''}` },
                      h('div', { className: 'rlw-d-actions' },
                        chapterEditing
                          ? h(React.Fragment, null,
                              h('button', { type: 'button', className: 'rlw-d-btn primary', onClick: saveChapterEdit, disabled: loading }, '保存'),
                              h('button', { type: 'button', className: 'rlw-d-btn', onClick: cancelChapterEdit }, '取消'),
                              chapter.edited ? h('button', { type: 'button', className: 'rlw-d-btn quiet', onClick: resetChapterEdit }, '恢复原文') : null,
                            )
                          : h(React.Fragment, null,
                              chapterView.toc.length ? h('button', {
                                type: 'button',
                                className: `rlw-d-btn rlw-toc-toggle${tocOpen ? ' is-open' : ''}`,
                                onClick: () => setTocOpen((open) => !open),
                                'aria-expanded': tocOpen,
                                'aria-controls': 'rlw-toc-drawer',
                              }, h(Icon, { name: 'reader', size: 13 }), '目录') : null,
                              h('button', { type: 'button', className: 'rlw-d-btn', onClick: () => setNoteOpen(!noteOpen) }, h(Icon, { name: 'note', size: 13 }), noteOpen ? '收起' : '记一条'),
                              h('button', { type: 'button', className: 'rlw-d-btn', onClick: startChapterEdit }, h(Icon, { name: 'pencil', size: 13 }), '编辑页面'),
                              h('button', { type: 'button', className: 'rlw-d-btn primary', onClick: () => organizeChapter(chapter.id, false), disabled: treeChapterRunning }, h(Icon, { name: 'spark', size: 13 }), treeChapterRunning ? '整理中…' : '整理本章'),
                              chapter.edited ? h('button', { type: 'button', className: 'rlw-d-btn quiet', onClick: resetChapterEdit }, '恢复原文') : null,
                            ),
                      ),
                      h('div', { className: 'rlw-d-progress-box' },
                        h('div', { className: 'rlw-d-progress-head' },
                          h('span', null, '已读 ', h('b', null, `${readerProgress}%`)),
                          h('span', null, `每 ${petStep}% 小梯问一句`),
                        ),
                        h('div', {
                          className: 'rlw-d-progress-track',
                          role: 'progressbar',
                          'aria-label': `本章已读 ${readerProgress}%`,
                          'aria-valuemin': 0,
                          'aria-valuemax': 100,
                          'aria-valuenow': readerProgress,
                          title: `本章已读 ${readerProgress}%，每 ${petStep}% 小梯会来问一句`,
                        }, h('i', { style: { width: `${Math.min(100, Math.max(0, readerProgress))}%` } })),
                      ),
                    ),
                    h('aside', { className: 'rlw-d-left', 'aria-label': '章节导航' },
                      h('div', { className: 'rlw-d-left-title' }, h('span', null, 'INDEX'), h('span', null, `CH.${chapterNo || '--'}`)),
                      h('div', { className: 'rlw-d-chapters' },
                        chapters.map((item, index) => h('button', {
                          key: item.id,
                          type: 'button',
                          className: `rlw-d-chapter${item.id === chapter.id ? ' is-active' : ''}`,
                          onClick: () => pickChapter(item.id),
                          'aria-current': item.id === chapter.id ? 'page' : undefined,
                          title: chapterShortTitle(item.title),
                        },
                          h('span', null, String(index + 1).padStart(2, '0')),
                          h('span', { className: 'rlw-d-chapter-title' }, chapterShortTitle(item.title)),
                        )),
                      ),
                      h('div', { className: 'rlw-d-toc-label' }, '目录 / SECTIONS'),
                      h('nav', { className: 'rlw-d-toc', 'aria-label': '本章目录' },
                        chapterView.toc.filter((item) => item.level === 2).map((item) => {
                          const label = splitTocLabel(item.text)
                          const on = activeTopSection === item.id
                          return h('button', {
                            key: item.id,
                            type: 'button',
                            className: `rlw-d-toc-item${on ? ' is-active' : ''}`,
                            onClick: () => jumpToChapterSection(item.id),
                            'aria-current': on ? 'location' : undefined,
                          }, h('span', { className: 'rlw-d-toc-n' }, label.n), h('span', null, label.label))
                        }),
                      ),
                      h('button', { type: 'button', className: 'rlw-d-map-btn', onClick: () => setMapOpen(true) },
                        h('span', null, '打开全程航迹'), h(Icon, { name: 'arrow', size: 14 })),
                    ),
                    h('div', { className: 'rlw-d-main' },
                      h('article', { className: 'rlw-article rlw-reading', lang: 'zh-CN' },
                    ingestResult ? h('div', { className: 'rlw-reader-banner' },
                      h(Icon, { name: 'spark', size: 16 }),
                      h('span', null, ingestResult),
                      h('button', { type: 'button', className: 'rlw-reader-banner-link', onClick: () => { setMode('tree'); setMapOpen(false) } }, '看看知识树', h(Icon, { name: 'arrow', size: 12 })),
                    ) : null,
                    (treeReaderError || treeChapterState?.lastError) && !chapterEditing ? h('div', { className: 'rlw-reader-banner is-error' },
                      h(Icon, { name: 'refresh', size: 15 }),
                      h('span', null, '这一节还没整理好'),
                      h('button', { type: 'button', className: 'rlw-reader-banner-link', onClick: () => organizeChapter(chapter.id, false) }, '重试'),
                    ) : null,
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
                          dangerouslySetInnerHTML: { __html: readerHtml },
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
                          ? `你留下了 ${chapterNotes.length} 条边注${chapterConceptCount ? `、${chapterConceptCount} 个知识树节点` : ''}。`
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
                              chapterConceptCount
                                ? h('button', { type: 'button', className: 'rlw-btn', onClick: () => { setMode('tree'); setMapOpen(false) } }, '打开知识树')
                                : h('button', { type: 'button', className: 'rlw-btn', onClick: () => organizeChapter(chapter.id, false), disabled: treeChapterRunning }, treeChapterRunning ? '整理中…' : '整理本章'),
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
                    ),
                    h('aside', { className: 'rlw-d-right', 'aria-label': '页边批注' },
                      chapterEvidence ? h('section', { className: 'rlw-d-evidence', 'aria-label': '本章证据' },
                        h('div', { className: 'rlw-d-evidence-head' }, h('span', null, 'EVIDENCE'), h('span', null, chapterEvidence.tag || '')),
                        h('div', { className: 'rlw-d-evidence-title' }, chapterEvidence.title || ''),
                        h('div', { className: 'rlw-d-evidence-items' }, chapterEvidence.items.map((item, index) => h('div', { className: 'rlw-d-evidence-item', key: index },
                          h('span', { className: 'rlw-d-evidence-key' }, item.key),
                          h('div', null, h('b', null, item.label), h('small', null, item.value)),
                        ))),
                        chapterEvidence.note ? h('p', { className: 'rlw-d-evidence-note' }, chapterEvidence.note) : null,
                      ) : null,
                      h('section', { className: 'rlw-d-sticker', 'aria-label': '小梯' },
                        h('div', { className: 'rlw-d-sticker-head' }, h('span', null, '小梯 / LADDER'), h('span', null, 'ONLINE')),
                        h('div', { className: 'rlw-d-xiaoti' },
                          h('span', { className: 'rlw-d-xiaoti-face', 'aria-hidden': true },
                            h(PetMark),
                          ),
                          h('p', null,
                            h('b', null, `读到 ${nextPetMilestone}% 我会停一下`),
                            '试着自己回答：刚才这段里，哪一句最反直觉？',
                          ),
                        ),
                        h('button', { type: 'button', className: 'rlw-d-side-action', onClick: openPetAsk },
                          '现在问我', h(Icon, { name: 'arrow', size: 12 })),
                      ),
                      h('section', { className: 'rlw-d-side-block' },
                        h('h3', null, '页边批注 ', h('em', null, String(chapterNotes.length))),
                        h('p', { className: 'rlw-d-note-empty' },
                          chapterNotes.length
                            ? (chapterNotes[chapterNotes.length - 1]?.body || '')
                            : '选中一句话，写下第一条想法。它会留在这一章里。'),
                        !chapterEditing ? h('button', { type: 'button', className: 'rlw-d-side-action', onClick: () => setNoteOpen(true) },
                          '记一条', h(Icon, { name: 'plus', size: 12 })) : null,
                      ),
                      h('section', { className: 'rlw-d-side-block' },
                        h('h3', null, '今天到期 ', h('em', null, String(due))),
                        due > 0
                          ? h('div', { className: 'rlw-d-due' },
                              h('span', { className: 'rlw-d-due-dots', 'aria-hidden': true }, h('i'), h('i'), h('i'), h('i')),
                              h('span', null, h('b', null, `${due} 张卡到期`), '，先回顾再继续读。'),
                            )
                          : h('p', { className: 'rlw-d-note-empty' }, '今天没有到期的回顾卡。'),
                        due > 0 ? h('button', { type: 'button', className: 'rlw-d-side-action', onClick: startReview },
                          '开始回顾', h(Icon, { name: 'arrow', size: 12 })) : null,
                      ),
                      h('p', { className: 'rlw-d-footnote' }, 'ZINE A / 2026', h('br'), 'BLACK · ELECTRIC BLUE · WHITE'),
                    ),
                  ),
                ) : h('div', { className: 'rlw-empty' },
                  h('span', { className: 'rlw-empty-icon' }, h(Icon, { name: chapterId ? 'refresh' : 'reader', size: 26, className: chapterId ? 'rlw-spin' : undefined })),
                  h('h2', null, chapterId ? '正在翻开这一章…' : '选一章开始'),
                  h('p', null, chapterId ? '正文和页边批注马上加载好。' : '打开全程航迹，挑一站开始。'),
                  !chapterId ? h('button', { type: 'button', className: 'rlw-btn primary', onClick: () => setMapOpen(true) }, '打开全程航迹') : null,
                ),
              ),
              tocOpen && chapterView.toc.length ? h('div', { className: 'rlw-d-toc-layer' },
                h('button', { type: 'button', className: 'rlw-d-toc-mask', onClick: () => setTocOpen(false), 'aria-label': '收起目录' }),
                h('nav', { className: 'rlw-d-toc-panel', id: 'rlw-toc-drawer', 'aria-label': '本章目录' },
                  h('div', { className: 'rlw-d-toc-panel-head' },
                    h('span', null, `目录 / CH.${chapterNo || '--'}`),
                    h('button', { type: 'button', className: 'rlw-d-toc-panel-close', onClick: () => setTocOpen(false), 'aria-label': '关闭目录' }, h(Icon, { name: 'close', size: 14 })),
                  ),
                  h('div', { className: 'rlw-d-toc-panel-list' },
                    chapterView.toc.map((item) => {
                      const label = splitTocLabel(item.text)
                      const on = activeSection === item.id
                      return h('button', {
                        key: item.id,
                        type: 'button',
                        className: `rlw-d-toc-panel-item${item.level === 3 ? ' is-sub' : ''}${on ? ' is-active' : ''}`,
                        onClick: () => { jumpToChapterSection(item.id); setTocOpen(false) },
                        'aria-current': on ? 'location' : undefined,
                      }, h('span', { className: 'rlw-d-toc-n' }, label.n), h('span', null, label.label))
                    }),
                  ),
                ),
              ) : null,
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
          showQuipWhenOpen: mode === 'reader',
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
                  h('p', null, reviewItems.length ? '每个问题都在心里过了一遍就可以。下次到期时间已经更新。' : '先去读一会儿；知识树会继续长出问题。'),
                  h('button', { type: 'button', className: 'rlw-btn primary', onClick: () => setReviewOpen(false) }, '好'),
                )
              : current ? h('div', { className: 'rlw-modal-body' },
                  h('div', { className: 'rlw-source' }, reviewItemSourceLabel(current)),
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

    // Legacy reader/tree route map. Kept for history only; the reader renders RoutePlan (docs/design/28).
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
          hint: Object.values(props.treeByChapter || {}).reduce((sum, value) => sum + value, 0) > 0
            ? '打开你的知识树'
            : '读完一节后长出概念',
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
      const conceptTotal = Object.values(props.treeByChapter || {}).reduce((sum, value) => sum + value, 0)
      const noteTotal = chapters.reduce((sum, item) => sum + (item.notes || 0), 0)
      const personalParts = [noteTotal ? `${noteTotal} 条边注` : null, conceptTotal ? `${conceptTotal} 个概念` : null].filter(Boolean)
      const personalSummary = personalParts.length ? `你的 ${personalParts.join(' · ')}` : '读完 · 边注 · 长树'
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
                    : h('span', { className: 'rlw-stop-hint' }, point.kind === 'treasure' ? (point.done ? '全部点亮，打开看看' : `${conceptTotal} 个概念`) : '先走第一站'),
                ),
              )
            }),
          ),
          h('div', { className: 'rlw-map-guide' },
            h('b', null, '金币从哪来？'),
            h('span', null, '读完一章、留下一道页边注、整理出一节知识树，各落一枚。金币不是分数，是走过的印记。'),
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
        const onHead = rect.width ? (event.clientX - rect.left) < rect.width * 0.36 : true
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

      return h('div', { className: `rlw-pet rlw-pet-d ${open ? 'is-open' : ''}${mood ? ` is-${mood}` : ''}`, 'data-anim': props.anim || '' },
        h('span', { className: 'rlw-sr', role: 'status', 'aria-live': 'polite' }, props.animLabel ? `小梯${props.animLabel}` : ''),
        (!open || props.showQuipWhenOpen) && props.quip ? h('div', { className: 'rlw-pet-quip', key: props.quipNonce, 'aria-hidden': true }, props.quip) : null,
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
            h(PetFace, { size: 124, wide: true, mood }),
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
        /* .rlw-question 也用于章节的【问题】段落；这几个 modal 字号规则必须限定在 review modal 内。 */
        .rlw-modal-body .rlw-question { margin:0 0 10px !important; font-family:var(--serif); font-size:22px !important; line-height:1.55 !important; }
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
        .rlw-pet-figure { position:relative; display:block; width:78px; height:78px; transform-origin:50% 92%; filter:drop-shadow(0 5px 0 rgba(30,44,35,.16)); animation:rlw-pet-idle 3.4s ease-in-out infinite; transition:filter .2s ease; pointer-events:none; }
        .rlw-pet-figure > .rlw-pet-face { width:100%; height:100%; }
        .rlw-pet-face { display:block; overflow:visible; transition:transform .2s cubic-bezier(.2,.8,.2,1); }
        .rlw-pet-button:hover .rlw-pet-face { transform:translateY(-2px) rotate(-2.5deg) scale(1.03); }
        .rlw-pet-button.is-oops .rlw-pet-face { transform:rotate(2deg); }
        .rlw-pet-button.is-sleepy .rlw-pet-face, .rlw-pet-figure.is-sleepy .rlw-pet-face { transform:translateY(2px) rotate(-2deg); }
        .rlw-pet-tail { transform-box:view-box; transform-origin:190px 130px; animation:rlw-pet-tail 3.6s ease-in-out infinite; }
        .rlw-pet-ear { transform-box:view-box; }
        .rlw-pet-ear-l { transform-origin:56px 44px; animation:rlw-pet-ear-l 5.2s ease-in-out infinite; }
        .rlw-pet-ear-r { transform-origin:100px 44px; animation:rlw-pet-ear-r 5.6s ease-in-out infinite; }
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
        .rlw-modal-body .rlw-question { font-size:21px !important; font-weight:600; }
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
        .rlw-modal-body .rlw-question { font-family:var(--display); font-size:21px !important; font-weight:700; color:#f2faff; }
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
        .rlw-reading .rlw-refs .rlw-ref-item > .rlw-paper-extra { display:none; }

        /* 论文卡片：延伸阅读里的论文行，默认是一行小卡，展开看题名、原文与配图 */
        .rlw-reading .rlw-html .rlw-refs .rlw-paper-card {
          margin:2px 0;
          padding:0;
          overflow:hidden;
          border:1px solid var(--rp-line-strong);
          border-left:3px solid var(--rp-accent);
          border-radius:7px;
          background:var(--rp-paper);
          color:var(--rp-body);
          font-family:var(--rp-sans);
          font-size:12px;
          line-height:1.65;
          box-shadow:none;
        }
        .rlw-reading .rlw-html .rlw-refs .rlw-paper-card > summary {
          display:flex;
          flex-wrap:wrap;
          align-items:center;
          justify-content:flex-start;
          gap:4px 6px;
          margin:0;
          padding:8px 10px;
          border:0;
          border-radius:0;
          background:transparent;
          color:var(--rp-body);
          font-weight:500;
          line-height:1.55;
          cursor:pointer;
        }
        .rlw-reading .rlw-html .rlw-refs .rlw-paper-card > summary:hover { background:rgba(72,114,101,.06); }
        .rlw-reading .rlw-html .rlw-refs .rlw-paper-card > summary::after {
          content:"展开";
          display:inline-flex;
          align-items:center;
          flex:0 0 auto;
          width:auto;
          height:auto;
          margin:0 0 0 auto;
          padding:2px 6px;
          border:1px solid var(--rp-line-strong);
          border-radius:4px;
          background:var(--rp-paper);
          color:var(--rp-accent-deep);
          font-family:var(--rp-mono);
          font-size:9px;
          font-weight:700;
          line-height:1.3;
          transform:none;
        }
        .rlw-reading .rlw-html .rlw-refs .rlw-paper-card[open] > summary::after {
          content:"收起";
          background:var(--rp-accent-soft);
        }
        .rlw-reading .rlw-html .rlw-refs .rlw-paper-card > summary::before {
          content:"+";
          display:inline-grid;
          place-items:center;
          flex:0 0 auto;
          width:17px;
          height:17px;
          margin-top:-1px;
          border:1px solid var(--rp-line-strong);
          border-radius:4px;
          background:var(--rp-paper);
          color:var(--rp-accent-deep);
          font-family:var(--rp-mono);
          font-size:11px;
          font-weight:700;
          line-height:1;
        }
        .rlw-reading .rlw-html .rlw-refs .rlw-paper-card[open] > summary::before { content:"−"; }
        .rlw-reading .rlw-html .rlw-refs .rlw-paper-card[open] > summary {
          margin-bottom:0;
          border-bottom:1px solid var(--rp-line);
          border-radius:0;
          background:var(--rp-accent-soft);
        }
        .rlw-reading .rlw-html .rlw-refs .rlw-paper-card .rlw-paper-card-label { color:var(--rp-ink); font-weight:600; }
        .rlw-reading .rlw-html .rlw-refs .rlw-paper-card .rlw-paper-card-claim { color:var(--rp-muted); font-size:11.5px; }
        .rlw-reading .rlw-html .rlw-refs .rlw-paper-card .rlw-paper-card-body { padding:11px 12px 13px; }
        .rlw-reading .rlw-html .rlw-refs .rlw-paper-card .rlw-paper-card-title {
          color:var(--rp-ink);
          font-size:13.5px;
          font-weight:700;
          line-height:1.5;
        }
        .rlw-reading .rlw-html .rlw-refs .rlw-paper-card .rlw-paper-card-meta,
        .rlw-reading .rlw-html .rlw-refs .rlw-paper-card .rlw-paper-card-loc {
          margin-top:4px;
          color:var(--rp-muted);
          font-size:10.5px;
          line-height:1.55;
        }
        .rlw-reading .rlw-html .rlw-refs .rlw-paper-card .rlw-paper-card-point,
        .rlw-reading .rlw-html .rlw-refs .rlw-paper-card .rlw-paper-card-quote {
          margin-top:8px;
          font-size:11.5px;
          line-height:1.65;
        }
        .rlw-reading .rlw-html .rlw-refs .rlw-paper-card .rlw-paper-card-quote {
          padding:7px 9px;
          border-left:2px solid var(--rp-accent);
          background:var(--rp-accent-soft);
        }
        .rlw-reading .rlw-html .rlw-refs .rlw-paper-card .rlw-paper-card-key {
          display:inline-block;
          margin-right:6px;
          padding:1px 5px;
          border-radius:4px;
          background:var(--rp-paper);
          color:var(--rp-accent-deep);
          font-family:var(--rp-mono);
          font-size:9px;
          font-weight:700;
          letter-spacing:.03em;
          vertical-align:1px;
          white-space:nowrap;
        }
        .rlw-reading .rlw-html .rlw-refs .rlw-paper-card .rlw-paper-card-actions { margin-top:10px; }
        .rlw-reading .rlw-html .rlw-refs .rlw-paper-card .rlw-paper-card-open,
        .rlw-reading .rlw-html .rlw-refs .rlw-paper-card .rlw-paper-card-open:hover {
          display:inline-flex;
          align-items:center;
          min-height:28px;
          padding:0 9px;
          border:1px solid var(--rp-line-strong);
          border-radius:6px;
          background:var(--rp-paper);
          color:var(--rp-accent-deep);
          font-family:var(--rp-sans);
          font-size:11.5px;
          font-weight:700;
          text-decoration:none;
        }
        .rlw-reading .rlw-html .rlw-refs .rlw-paper-card .rlw-paper-card-open:hover {
          border-color:var(--rp-accent);
          background:var(--rp-accent-soft);
        }
        .rlw-reading .rlw-html .rlw-refs .rlw-paper-card .rlw-paper-extra {
          display:block;
          margin-top:12px;
          padding-top:10px;
          border-top:1px dashed var(--rp-line);
        }
        .rlw-reading .rlw-html .rlw-refs .rlw-paper-card .rlw-paper-extra-copy {
          color:var(--rp-muted);
          font-size:11.5px;
          line-height:1.65;
        }
        .rlw-reading .rlw-html .rlw-refs .rlw-paper-card .rlw-paper-extra .rlw-figure { margin:12px 0; }
        .rlw-reading .rlw-html .rlw-refs .rlw-paper-card .rlw-figure-note {
          margin-top:6px;
          color:var(--rp-muted);
          font-size:11px;
          line-height:1.6;
        }
        .rlw-reading .rlw-html .rlw-refs .rlw-paper-card .rlw-paper-table-wrap {
          margin:12px 0;
          overflow-x:auto;
        }
        .rlw-reading .rlw-html .rlw-refs .rlw-paper-card .rlw-paper-table-caption {
          margin-bottom:6px;
          color:var(--rp-muted);
          font-size:11px;
          line-height:1.6;
        }
        .rlw-reading .rlw-html .rlw-refs .rlw-paper-card .rlw-paper-table {
          min-width:420px;
          overflow:hidden;
          border:1px solid var(--rp-line-strong);
          border-radius:6px;
          background:#fff;
          font-size:11.5px;
          line-height:1.5;
        }
        .rlw-reading .rlw-html .rlw-refs .rlw-paper-card .rlw-paper-tr {
          display:grid;
          grid-template-columns:1.4fr repeat(4, minmax(0, 1fr));
        }
        .rlw-reading .rlw-html .rlw-refs .rlw-paper-card .rlw-paper-tr > span {
          padding:6px 8px;
          border-bottom:1px solid var(--rp-line);
          text-align:left;
        }
        .rlw-reading .rlw-html .rlw-refs .rlw-paper-card .rlw-paper-tr > span + span { border-left:1px solid var(--rp-line); }
        .rlw-reading .rlw-html .rlw-refs .rlw-paper-card .rlw-paper-tr:last-child > span { border-bottom:0; }
        .rlw-reading .rlw-html .rlw-refs .rlw-paper-card .rlw-paper-tr > span:first-child { color:var(--rp-ink); font-weight:600; }
        .rlw-reading .rlw-html .rlw-refs .rlw-paper-card .rlw-paper-thead { background:var(--rp-accent-soft); font-weight:600; }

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

        /* ── D · 黑场电光蓝 · 章节阅读页（DESIGN.md v1.1）──────────────────── */
        .rlw.rlw-d-reader {
          --d-ink:#0f1115; --d-body:#2c3037; --d-muted:#5f6673; --d-faint:#6c737f;
          --d-line:#0f1115; --d-hair:#e4e7ee; --d-paper:#ffffff; --d-tint:#dbe7ff;
          --d-marker:#c9dcff; --d-primary:#3562d8; --d-primary-deep:#2c50bb;
          --d-blue:#4176e6; --d-electric:#5f85ff; --d-sky:#a9c2ff;
          --d-sans:-apple-system,BlinkMacSystemFont,"Segoe UI","PingFang SC","Hiragino Sans GB","Microsoft YaHei","Helvetica Neue",Helvetica,Arial,sans-serif;
          --d-mono:"DejaVu Sans Mono",ui-monospace,"SF Mono",Menlo,Consolas,monospace;
          background:#fff; color:var(--d-ink); color-scheme:light;
        }
        /* 章节专色（DESIGN.md §11.3）：只换章节记号；行动蓝 / 焦点蓝 / 墨 / 纸不动。 */
        .rlw-d-reader[data-palette="blue"] { --ch-primary:#3562d8; --ch-primary-deep:#2c50bb; --ch-blue:#4176e6; --ch-electric:#5f85ff; --ch-sky:#a9c2ff; --ch-tint:#dbe7ff; --ch-marker:#c9dcff; --d-tint:#dbe7ff; --d-marker:#c9dcff; }
        .rlw-d-reader[data-palette="red"] { --ch-primary:#c0392b; --ch-primary-deep:#9f2b21; --ch-blue:#e25647; --ch-electric:#ff6f5e; --ch-sky:#ffb4a8; --ch-tint:#ffe0db; --ch-marker:#ffc9c0; --d-tint:#ffe0db; --d-marker:#ffc9c0; }
        .rlw-d-reader[data-palette="green"] { --ch-primary:#1f7a4c; --ch-primary-deep:#155f3a; --ch-blue:#2da468; --ch-electric:#63e29b; --ch-sky:#b4f4cd; --ch-tint:#dbf6e6; --ch-marker:#c6f1d7; --d-tint:#dbf6e6; --d-marker:#c6f1d7; }
        .rlw-d-reader[data-palette="magenta"] { --ch-primary:#b02a6b; --ch-primary-deep:#8c2056; --ch-blue:#d24a8d; --ch-electric:#ff73c6; --ch-sky:#ffbce2; --ch-tint:#ffe0ef; --ch-marker:#ffc9e4; --d-tint:#ffe0ef; --d-marker:#ffc9e4; }
        .rlw-d-reader[data-palette="amber"] { --ch-primary:#a65a00; --ch-primary-deep:#844700; --ch-blue:#d17a1a; --ch-electric:#ffb52e; --ch-sky:#ffd79e; --ch-tint:#ffe9cb; --ch-marker:#ffd9a6; --d-tint:#ffe9cb; --d-marker:#ffd9a6; }
        .rlw-d-reader[data-palette="violet"] { --ch-primary:#5a3fc0; --ch-primary-deep:#4830a0; --ch-blue:#7c5ee0; --ch-electric:#b79cff; --ch-sky:#d9ccff; --ch-tint:#e8e0ff; --ch-marker:#d8ccff; --d-tint:#e8e0ff; --d-marker:#d8ccff; }
        .rlw-d-reader.palette-marks .rlw-d-no { color:var(--ch-electric); }
        .rlw-d-reader.palette-marks .rlw-d-stamp { box-shadow:4px 4px 0 var(--ch-electric); }
        .rlw-d-reader.palette-marks .rlw-d-kicker { color:var(--ch-sky); }
        .rlw-d-reader.palette-marks .rlw-d-kicker::before { background:var(--ch-sky); }
        .rlw-d-reader.palette-marks .rlw-d-ribbon { background:var(--ch-primary); }
        .rlw-d-reader *, .rlw-d-reader *::before, .rlw-d-reader *::after { box-sizing:border-box; }
        .rlw-d-reader .rlw-head,
        .rlw-d-reader .rlw-d-mast,
        .rlw-d-reader .rlw-d-grid,
        .rlw-d-reader .rlw-d-toc-layer,
        .rlw-d-reader .rlw-note-pop,
        .rlw-d-reader .rlw-modal,
        .rlw-d-reader .rlw-pet,
        .rlw-d-reader .rlw-ref-sheet,
        .rlw-d-reader .rlw-toasts,
        .rlw-d-reader .rlw-block-menu {
          --sans:var(--d-sans); --serif:var(--d-sans); --mono:var(--d-mono);
          --rp-sans:var(--d-sans); --rp-serif:var(--d-sans); --rp-mono:var(--d-mono);
          font-family:var(--d-sans);
        }
        .rlw-d-reader button:focus-visible, .rlw-d-reader a:focus-visible, .rlw-d-reader input:focus-visible,
        .rlw-d-reader textarea:focus-visible, .rlw-d-reader summary:focus-visible { outline:2px solid var(--d-blue); outline-offset:2px; }
        .rlw-d-reader .rlw-main { background:var(--d-paper); color:var(--d-body); scrollbar-color:rgba(15,17,21,.3) transparent; }
        .rlw-d-reader .rlw-main::-webkit-scrollbar { width:10px; height:10px; }
        .rlw-d-reader .rlw-main::-webkit-scrollbar-thumb { background:rgba(15,17,21,.3); border:3px solid transparent; background-clip:content-box; border-radius:8px; }

        /* top bar */
        .rlw-d-reader .rlw-head { height:58px; flex:0 0 58px; gap:20px; padding:0 22px; border-bottom:2px solid var(--d-ink); background:#fff; box-shadow:none; backdrop-filter:none; }
        .rlw-d-reader .rlw-brand { gap:9px; color:var(--d-ink); }
        .rlw-d-reader .rlw-logo { width:29px; height:29px; flex:0 0 29px; border:0; border-radius:0; background:var(--d-ink); color:var(--d-tint); box-shadow:none; }
        .rlw-d-reader .rlw-logo::after { display:none; }
        .rlw-d-reader .rlw-logo svg { width:17px; height:17px; }
        .rlw-d-reader .rlw-brand-text { gap:1px; }
        .rlw-d-reader .rlw-brand-text b { font-size:12.5px; font-weight:800; letter-spacing:.01em; color:var(--d-ink); }
        .rlw-d-reader .rlw-brand-text small { display:block; font-family:var(--d-mono); font-size:9.5px; letter-spacing:.06em; color:var(--d-muted); }
        .rlw-d-reader .rlw-tabs { display:flex; align-items:center; gap:7px; height:auto; padding:0; border:0; border-radius:0; background:none; }
        .rlw-d-reader .rlw-head .rlw-tab { position:relative; height:30px; padding:0 10px; display:inline-flex; align-items:center; gap:5px; border:1.5px solid var(--d-ink); border-radius:0; background:#fff; color:var(--d-ink); font-size:12px; font-weight:700; box-shadow:2px 2px 0 var(--d-ink); transition:background .1s ease, transform .1s ease, box-shadow .1s ease; }
        .rlw-d-reader .rlw-head .rlw-tab span { display:inline; }
        .rlw-d-reader .rlw-head .rlw-tab svg { display:none; }
        .rlw-d-reader .rlw-head .rlw-tab:hover { background:#eef4ff; color:var(--d-ink); }
        .rlw-d-reader .rlw-head .rlw-tab:active { transform:translate(2px,2px); box-shadow:0 0 0 var(--d-ink); }
        .rlw-d-reader .rlw-head .rlw-tab.on { background:var(--d-ink); color:var(--d-tint); box-shadow:2px 2px 0 var(--d-tint); font-weight:700; }
        .rlw-d-reader .rlw-tab.on::after { display:none; }
        .rlw-d-reader .rlw-head-right { gap:7px; }
        .rlw-d-reader .rlw-icon-btn { width:30px; height:30px; flex:0 0 30px; border:1.5px solid var(--d-ink); border-radius:0; background:#fff; color:var(--d-ink); transition:background .1s ease, transform .1s ease; }
        .rlw-d-reader .rlw-icon-btn:hover { background:var(--d-tint); color:var(--d-ink); border-color:var(--d-ink); }
        .rlw-d-reader .rlw-icon-btn:active { transform:translate(2px,2px); }
        .rlw-d-reader .rlw-icon-btn svg { width:15px; height:15px; }
        .rlw-d-reader .rlw-map-toggle { display:inline-flex; width:auto; flex:0 0 auto; padding:0 9px; gap:5px; }
        .rlw-d-reader .rlw-map-toggle.is-open { background:var(--d-ink); color:#fff; border-color:var(--d-ink); box-shadow:2px 2px 0 var(--d-tint); }
        .rlw-d-reader .rlw-map-toggle.is-open:hover { background:var(--d-primary-deep); color:#fff; border-color:var(--d-ink); }
        .rlw-map-toggle-label { display:none; font-size:11.5px; font-weight:700; white-space:nowrap; }
        .rlw-d-reader .rlw-map-toggle-label { display:inline; }
        .rlw-d-reader .rlw-map-toggle svg { width:14px; height:14px; }
        .rlw-d-reader .rlw-coin-chip { display:none; }
        .rlw-d-reader .rlw-btn.review { height:30px; padding:0 7px 0 8px; border:1.5px solid var(--d-ink); border-radius:0; background:var(--d-primary); color:#fff; font-size:11.5px; font-weight:800; box-shadow:2px 2px 0 var(--d-ink); }
        .rlw-d-reader .rlw-btn.review:hover { background:var(--d-primary-deep); color:#fff; border-color:var(--d-ink); }
        .rlw-d-reader .rlw-btn.review:active { transform:translate(2px,2px); box-shadow:0 0 0 var(--d-ink); }
        .rlw-d-reader .rlw-btn.review svg { width:14px; height:14px; }
        .rlw-d-reader .rlw-due-badge { min-width:17px; height:17px; padding:0 3px; border-radius:0; background:#fff; color:var(--d-primary); font-family:var(--d-mono); font-size:9.5px; line-height:1; }
        .rlw-d-reader .rlw-review-quiet { height:30px; border:1.5px solid var(--d-ink); border-radius:0; background:#fff; color:var(--d-ink); font-size:11.5px; font-weight:800; }
        .rlw-d-reader .rlw-review-quiet:hover { background:var(--d-tint); border-color:var(--d-ink); color:var(--d-ink); }
        .rlw-d-reader .rlw-review-quiet:active { transform:translate(2px,2px); }

        /* the persistent maze collapses in reader mode; route map stays reachable from the topbar / index */
        .rlw-d-reader .rlw-map { position:absolute; top:0; bottom:0; left:0; z-index:46; width:min(282px,86%); flex:none; visibility:hidden; transform:translateX(-103%); transition:transform .28s cubic-bezier(.2,.8,.2,1), visibility .28s; box-shadow:18px 0 50px -26px rgba(15,17,21,.5); }
        .rlw-d-reader .rlw-map.is-open { visibility:visible; transform:translateX(0); }
        .rlw-d-reader .rlw-map-scrim { display:block; position:absolute; inset:0; z-index:45; padding:0; border:0; background:rgba(15,17,21,.42); cursor:pointer; opacity:0; pointer-events:none; transition:opacity .22s ease; }
        .rlw-d-reader .rlw-map-scrim.is-open { opacity:1; pointer-events:auto; }

        /* masthead & ticker */
        .rlw-d-mast { background:var(--d-ink); border-bottom:2px solid var(--d-ink); }
        .rlw-d-mast-inner { display:grid; grid-template-columns:128px minmax(0,1fr) auto; gap:20px; align-items:end; max-width:1120px; margin:0 auto; padding:20px 24px 18px; }
        .rlw-d-no { color:var(--d-electric); font-family:var(--d-sans); font-size:124px; font-weight:900; line-height:.74; letter-spacing:-.09em; text-shadow:4px 4px 0 rgba(255,255,255,.1); }
        .rlw-d-mast-copy { min-width:0; }
        .rlw-d-kicker { display:inline-flex; align-items:center; gap:7px; margin-bottom:8px; color:var(--d-sky); font-family:var(--d-mono); font-size:9.5px; font-weight:700; letter-spacing:.07em; text-transform:uppercase; }
        .rlw-d-kicker::before { content:""; width:18px; height:2px; background:var(--d-sky); }
        .rlw-d-mast h1 { margin:0; color:#fff; font-family:var(--d-sans); font-size:clamp(28px,2.9vw,38px); font-size:clamp(28px,3.3cqw,38px); font-weight:850; line-height:1.18; letter-spacing:-.045em; text-wrap:balance; }
        .rlw-d-mast h1 span { display:block; }
        .rlw-d-mast-meta { display:flex; flex-wrap:wrap; align-items:center; gap:6px; margin-top:12px; color:var(--d-ink); font-family:var(--d-mono); font-size:9.5px; font-weight:700; }
        .rlw-d-mast-meta span { padding:3px 7px; border:1.5px solid #fff; background:#fff; color:var(--d-ink); }
        .rlw-d-mast-meta span:first-child { background:var(--d-primary); color:#fff; }
        .rlw-d-mast-side { align-self:center; }
        .rlw-d-stamp { width:124px; padding:9px 10px; background:#fff; border:2px solid var(--d-ink); box-shadow:4px 4px 0 var(--d-electric); transform:rotate(2.4deg); }
        .rlw-d-stamp small { display:block; color:var(--d-muted); font-family:var(--d-mono); font-size:9.5px; letter-spacing:.04em; }
        .rlw-d-stamp b { display:block; margin:3px 0 1px; color:var(--d-ink); font-family:var(--d-sans); font-size:20px; font-weight:850; line-height:1.05; letter-spacing:-.03em; }
        .rlw-d-stamp i { display:block; margin-top:5px; height:5px; background:repeating-linear-gradient(90deg,var(--d-ink) 0 2px,transparent 2px 4px); }
        .rlw-d-ribbon { height:27px; overflow:hidden; background:var(--d-primary); border-bottom:2px solid var(--d-ink); }
        .rlw-d-ribbon-track { display:inline-flex; align-items:center; height:27px; white-space:nowrap; color:#fff; font-family:var(--d-mono); font-size:9.5px; font-weight:700; letter-spacing:.08em; animation:rlw-d-marquee 34s linear infinite; }
        .rlw-d-ribbon-track span { padding:0 10px; }
        .rlw-d-ribbon:hover .rlw-d-ribbon-track { animation-play-state:paused; }
        @keyframes rlw-d-marquee { from { transform:translateX(0); } to { transform:translateX(-50%); } }

        /* three-column body */
        .rlw-d-reader .rlw-d-grid { display:grid; grid-template-columns:156px minmax(0,1fr) 176px; gap:22px; max-width:1120px; margin:0 auto; padding:16px 24px 100px; align-items:start; }
        .rlw-d-reader .rlw-d-toolbar { grid-column:1 / -1; display:flex; align-items:center; justify-content:space-between; gap:14px; padding-bottom:13px; border-bottom:2px solid var(--d-ink); }
        .rlw-d-reader .rlw-d-toolbar.is-editing { padding:10px 12px; background:var(--d-ink); color:var(--d-tint); border-bottom:2px solid var(--d-ink); }
        .rlw-d-reader .rlw-d-toolbar.is-editing .rlw-d-btn { border-color:var(--d-sky); background:transparent; color:var(--d-tint); box-shadow:none; }
        .rlw-d-reader .rlw-d-toolbar.is-editing .rlw-d-btn:hover { background:rgba(219,231,255,.14); color:#fff; }
        .rlw-d-reader .rlw-d-toolbar.is-editing .rlw-d-btn.primary { border-color:var(--d-ink); background:var(--d-primary); color:#fff; }
        .rlw-d-reader .rlw-d-toolbar.is-editing .rlw-d-progress-head { color:var(--d-sky); }
        .rlw-d-reader .rlw-d-toolbar.is-editing .rlw-d-progress-head b { color:#fff; }
        .rlw-d-reader .rlw-d-toolbar.is-editing .rlw-d-progress-track { border-color:var(--d-sky); background:var(--d-ink); }
        .rlw-d-reader .rlw-d-actions { display:flex; flex-wrap:wrap; align-items:center; gap:6px; }
        .rlw-d-reader .rlw-d-btn { display:inline-flex; align-items:center; gap:5px; height:31px; padding:0 9px; border:1.5px solid var(--d-ink); border-radius:0; background:#fff; color:var(--d-ink); font-family:var(--d-sans); font-size:11.5px; font-weight:700; white-space:nowrap; cursor:pointer; transition:background .1s ease, transform .1s ease, box-shadow .1s ease; }
        .rlw-d-reader .rlw-d-btn svg { width:13px; height:13px; }
        .rlw-d-reader .rlw-d-btn:hover { background:var(--d-tint); color:var(--d-ink); }
        .rlw-d-reader .rlw-d-btn:active { transform:translate(2px,2px); }
        .rlw-d-reader .rlw-d-btn.primary { background:var(--d-primary); color:#fff; box-shadow:3px 3px 0 var(--d-ink); }
        .rlw-d-reader .rlw-d-btn.primary:hover { background:var(--d-primary-deep); color:#fff; }
        .rlw-d-reader .rlw-d-btn.primary:active { box-shadow:0 0 0 var(--d-ink); }
        .rlw-d-reader .rlw-d-btn.quiet { border-color:transparent; background:none; color:var(--d-muted); }
        .rlw-d-reader .rlw-d-btn.quiet:hover { border-color:var(--d-ink); background:#fff; color:var(--d-ink); }
        .rlw-d-reader .rlw-d-btn:disabled { opacity:.5; cursor:default; }
        .rlw-d-reader .rlw-d-btn.is-open { background:var(--d-tint); }
        .rlw-d-reader .rlw-d-progress-box { flex:none; width:208px; }
        .rlw-d-reader .rlw-d-progress-head { display:flex; align-items:center; justify-content:space-between; gap:10px; margin-bottom:5px; color:var(--d-muted); font-family:var(--d-mono); font-size:9.5px; letter-spacing:.01em; }
        .rlw-d-reader .rlw-d-progress-head b { color:var(--d-ink); font-weight:700; }
        .rlw-d-reader .rlw-d-progress-track { height:9px; border:1.5px solid var(--d-ink); background:#fff; padding:1.5px; }
        .rlw-d-reader .rlw-d-progress-track i { display:block; height:100%; background:var(--d-primary); transition:width .22s steps(10); }

        /* left index */
        .rlw-d-reader .rlw-d-left { position:sticky; top:16px; max-height:calc(100vh - 92px); overflow-y:auto; scrollbar-width:thin; scrollbar-color:rgba(15,17,21,.25) transparent; }
        .rlw-d-reader .rlw-d-left-title { display:flex; align-items:center; justify-content:space-between; margin-bottom:8px; padding-bottom:7px; border-bottom:2px solid var(--d-ink); color:var(--d-ink); font-family:var(--d-mono); font-size:9.5px; font-weight:700; letter-spacing:.04em; text-transform:uppercase; }
        .rlw-d-reader .rlw-d-chapters { display:flex; flex-direction:column; gap:5px; margin-bottom:15px; max-height:212px; overflow-y:auto; scrollbar-width:thin; }
        .rlw-d-reader .rlw-d-chapter { display:flex; align-items:center; gap:8px; flex:none; height:34px; padding:0 8px; border:1.5px solid var(--d-ink); border-radius:0; background:#fff; color:var(--d-ink); font-family:var(--d-sans); font-size:11.5px; font-weight:700; text-align:left; cursor:pointer; transition:background .1s ease; }
        .rlw-d-reader .rlw-d-chapter > span:first-child { flex:none; font-family:var(--d-mono); font-size:9.5px; }
        .rlw-d-reader .rlw-d-chapter-title { min-width:0; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }
        .rlw-d-reader .rlw-d-chapter:hover { background:var(--d-tint); }
        .rlw-d-reader .rlw-d-chapter.is-active { background:var(--d-ink); color:var(--d-tint); }
        .rlw-d-reader .rlw-d-toc-label { margin-bottom:6px; color:var(--d-muted); font-family:var(--d-mono); font-size:9.5px; letter-spacing:.07em; text-transform:uppercase; }
        .rlw-d-reader .rlw-d-toc { display:flex; flex-direction:column; }
        .rlw-d-reader .rlw-d-toc-item { display:grid; grid-template-columns:18px minmax(0,1fr); gap:4px; width:100%; padding:7px 6px; border:0; border-bottom:1px solid var(--d-hair); background:none; color:var(--d-muted); font-family:var(--d-sans); font-size:11px; line-height:1.5; text-align:left; cursor:pointer; transition:background .1s ease, color .1s ease; }
        .rlw-d-reader .rlw-d-toc-n { color:var(--d-faint); font-family:var(--d-mono); font-size:9.5px; }
        .rlw-d-reader .rlw-d-toc-item:hover { color:var(--d-ink); background:#f0f5ff; }
        .rlw-d-reader .rlw-d-toc-item.is-active { color:var(--d-ink); background:var(--d-tint); font-weight:700; }
        .rlw-d-reader .rlw-d-toc-item.is-active .rlw-d-toc-n { color:var(--d-ink); }
        .rlw-d-reader .rlw-d-map-btn { display:flex; align-items:center; justify-content:space-between; width:100%; height:34px; margin-top:14px; padding:0 8px; border:1.5px solid var(--d-ink); border-radius:0; background:var(--d-ink); color:var(--d-tint); font-family:var(--d-sans); font-size:11px; font-weight:700; cursor:pointer; box-shadow:3px 3px 0 var(--d-blue); transition:transform .1s ease, box-shadow .1s ease; }
        .rlw-d-reader .rlw-d-map-btn:hover { background:#1a1d23; }
        .rlw-d-reader .rlw-d-map-btn:active { transform:translate(2px,2px); box-shadow:0 0 0 var(--d-blue); }
        .rlw-d-reader .rlw-d-map-btn svg { width:14px; height:14px; }

        /* reading surface */
        .rlw-d-reader .rlw-d-main { min-width:0; }
        .rlw-d-reader .rlw-reading { width:100%; max-width:none; margin:0; padding:0; border:0; border-radius:0; background:none; box-shadow:none; }
        .rlw-d-reader .rlw-reading .rlw-md { font-family:var(--d-sans); font-size:14.8px; line-height:1.82; color:var(--d-body); overflow-wrap:anywhere; }
        .rlw-d-reader .rlw-reading .rlw-md p { margin:0 0 .98em; text-wrap:pretty; }
        .rlw-d-reader .rlw-reading .rlw-md p:empty,
        .rlw-d-reader .rlw-reading .rlw-md blockquote:empty,
        .rlw-d-reader .rlw-reading .rlw-md li:empty { display:none; }
        .rlw-d-reader .rlw-reading .rlw-md h1,
        .rlw-d-reader .rlw-reading .rlw-md h2,
        .rlw-d-reader .rlw-reading .rlw-md h3,
        .rlw-d-reader .rlw-reading .rlw-md h4 { color:var(--d-ink); }
        .rlw-d-reader .rlw-reading .rlw-md h2 { display:flex; align-items:flex-start; gap:8px; margin:26px 0 12px; padding-top:22px; border-top:1.5px solid var(--d-ink); font-family:var(--d-sans); font-size:clamp(21px,2vw,25px); font-size:clamp(21px,2.2cqw,25px); font-weight:850; line-height:1.34; letter-spacing:-.025em; text-wrap:balance; scroll-margin-top:24px; }
        .rlw-d-reader .rlw-reading .rlw-md h2:first-of-type { margin-top:8px; padding-top:0; border-top:0; }
        .rlw-d-reader .rlw-reading .rlw-md h2 + h3 { margin-top:16px; }
        .rlw-d-reader .rlw-reading .rlw-md h2 .rlw-sec-n { display:inline-grid; place-items:center; flex:none; width:25px; height:25px; margin-top:2px; background:var(--d-ink); color:var(--d-tint); font-family:var(--d-mono); font-size:10px; font-weight:700; line-height:1; }
        .rlw-d-reader .rlw-reading .rlw-md h2 .rlw-sec-hl { background:linear-gradient(transparent 58%,var(--d-marker) 58%,var(--d-marker) 92%,transparent 92%) no-repeat left / 100% 100%; padding:0 2px; }
        .rlw-d-reader .rlw-reading .rlw-md h3 { margin:21px 0 8px; font-family:var(--d-sans); font-size:16px; font-weight:800; line-height:1.5; letter-spacing:-.01em; scroll-margin-top:24px; }
        .rlw-d-reader .rlw-reading .rlw-md h4 { margin:1.4em 0 .35em; font-size:15px; font-weight:800; }
        .rlw-d-reader .rlw-reading .rlw-md strong { color:var(--d-ink); font-weight:750; }
        .rlw-d-reader .rlw-reading .rlw-md a { color:var(--d-primary); text-decoration-color:var(--d-primary); text-decoration-thickness:1px; text-underline-offset:3px; }
        .rlw-d-reader .rlw-reading .rlw-md a:hover { color:var(--d-primary-deep); text-decoration-color:currentColor; }
        .rlw-d-reader .rlw-reading .rlw-md .rlw-mi,
        .rlw-d-reader .rlw-reading .rlw-md math { color:var(--d-ink); font-family:"DejaVu Serif","Noto Serif CJK SC",Georgia,serif; }
        .rlw-d-reader .rlw-reading .rlw-md > hr:has(+ h2) { display:none; }
        .rlw-d-reader .rlw-reading .rlw-md > hr { margin:2em 0; border:0; border-top:1px solid var(--d-hair); }
        .rlw-d-reader .rlw-reading .rlw-md blockquote { position:relative; margin:17px 0 19px; padding:15px 17px 15px 19px; border:2px solid var(--d-ink); border-radius:0; background:var(--d-tint); color:var(--d-ink); font-family:var(--d-sans); font-size:15px; font-weight:600; line-height:1.72; box-shadow:5px 5px 0 var(--d-ink); }
        .rlw-d-reader .rlw-reading .rlw-md blockquote::before { content:"“"; position:absolute; left:7px; top:-11px; color:var(--d-ink); font-family:Georgia,serif; font-size:44px; font-weight:700; line-height:1; }
        .rlw-d-reader .rlw-reading .rlw-md blockquote p { margin:0 0 .6em; color:inherit; font-size:inherit; font-weight:inherit; line-height:inherit; }
        .rlw-d-reader .rlw-reading .rlw-md blockquote p:last-child { margin-bottom:0; }
        .rlw-d-reader .rlw-reading .rlw-html > blockquote:first-child { margin:0 0 26px; padding:10px 0; border:0; border-top:1.5px solid var(--d-ink); border-bottom:1.5px solid var(--d-ink); border-radius:0; background:none; color:var(--d-muted); font-family:var(--d-sans); font-size:11.5px; font-weight:400; line-height:1.7; box-shadow:none; }
        .rlw-d-reader .rlw-reading .rlw-html > blockquote:first-child::before { display:none; }
        .rlw-d-reader .rlw-reading .rlw-html > blockquote:first-child p { margin:0; }
        .rlw-d-reader .rlw-reading .rlw-html > blockquote:first-child strong { color:var(--d-ink); font-weight:750; }
        .rlw-d-reader .rlw-reading .rlw-md ul,
        .rlw-d-reader .rlw-reading .rlw-md ol { margin:0 0 1.1em; padding-left:1.3em; }
        .rlw-d-reader .rlw-reading .rlw-md li { margin-bottom:.4em; padding-left:.08em; }
        .rlw-d-reader .rlw-reading .rlw-md ul li::marker { color:var(--d-primary); }
        .rlw-d-reader .rlw-reading .rlw-md ol { padding-left:0; list-style:none; counter-reset:rlw-d-li; }
        .rlw-d-reader .rlw-reading .rlw-md ol > li { position:relative; padding-left:27px; counter-increment:rlw-d-li; }
        .rlw-d-reader .rlw-reading .rlw-md ol > li::before { content:counter(rlw-d-li,decimal-leading-zero); position:absolute; left:0; top:3px; color:var(--d-primary); font-family:var(--d-mono); font-size:9.5px; font-weight:700; }
        .rlw-d-reader .rlw-reading .rlw-md code { padding:1px 5px; border:1px solid var(--d-ink); border-radius:0; background:var(--d-tint); color:var(--d-ink); font-family:var(--d-mono); font-size:.82em; }
        .rlw-d-reader .rlw-reading .rlw-md code.math { background:#fff; font-family:"DejaVu Serif",Georgia,serif; font-size:.92em; }
        .rlw-d-reader .rlw-reading .rlw-md pre { margin:1.4em 0; padding:15px 17px; overflow-x:auto; border:2px solid var(--d-ink); border-radius:0; background:#fff; color:var(--d-ink); font-family:var(--d-mono); font-size:12px; line-height:1.75; box-shadow:4px 4px 0 var(--d-ink); }
        .rlw-d-reader .rlw-reading .rlw-md pre code { padding:0; border:0; background:none; color:inherit; font-size:1em; }
        .rlw-d-reader .rlw-reading .rlw-md img { max-width:100%; height:auto; border:2px solid var(--d-ink); border-radius:0; box-shadow:4px 4px 0 var(--d-ink); }
        .rlw-d-reader .rlw-reading .rlw-md ::selection,
        .rlw-d-reader .rlw-reading .rlw-md::selection,
        .rlw-d-reader .rlw-main ::selection { background:var(--d-tint); color:var(--d-ink); }

        /* question / experiment / expected-phenomenon paragraphs */
        .rlw-d-reader .rlw-reading .rlw-md .rlw-question { margin:1.6em 0 .75em; color:var(--d-ink); font-weight:500; line-height:1.72; }
        .rlw-d-reader .rlw-reading .rlw-md .rlw-question > strong:first-child { display:inline-block; padding:2px 6px; background:var(--d-ink); color:var(--d-tint); font-family:var(--d-mono); font-size:9.5px; font-weight:700; line-height:1.5; }
        .rlw-d-reader .rlw-reading .rlw-md .rlw-lab { margin:1.6em 0 .75em; padding:0; border:0; border-radius:0; background:none; box-shadow:none; color:var(--d-body); font-size:inherit; line-height:inherit; }
        .rlw-d-reader .rlw-reading .rlw-md .rlw-lab > strong:first-child { color:var(--d-ink); font-weight:750; }
        .rlw-d-reader .rlw-reading .rlw-md .rlw-lab-note { margin:-.25em 0 1.35em; padding-left:14px; border-left:2px solid var(--d-ink); color:var(--d-muted); font-size:13px; line-height:1.72; }

        /* inline refs, reading list, quotes */
        .rlw-d-reader .rlw-reading .rlw-md .rlw-ref-inline { padding:0 4px; border:1px solid var(--d-ink); border-radius:0; background:#fff; color:var(--d-primary); font-family:var(--d-mono); font-size:.86em; cursor:pointer; }
        .rlw-d-reader .rlw-reading .rlw-md .rlw-ref-inline:hover { background:var(--d-tint); border-color:var(--d-ink); }
        .rlw-d-reader .rlw-reading .rlw-md .rlw-material { padding:0 4px; border:1px solid var(--d-ink); border-radius:0; background:var(--d-tint); color:var(--d-ink) !important; font-family:var(--d-mono); font-size:.78em; text-decoration:none !important; }
        .rlw-d-reader .rlw-reading .rlw-refs { margin:12px 0 17px; padding:0; display:block; border:1.5px solid var(--d-ink); border-radius:0; background:#fff; color:var(--d-ink); font-family:var(--d-sans); font-size:11.5px; line-height:1.55; }
        .rlw-d-reader .rlw-reading .rlw-refs::before { content:attr(data-label); display:block; padding:6px 9px; border-bottom:1.5px solid var(--d-ink); background:var(--d-primary); color:#fff; font-family:var(--d-mono); font-size:9.5px; font-weight:700; letter-spacing:.06em; text-transform:uppercase; }
        .rlw-d-reader .rlw-reading .rlw-refs .rlw-ref-item { display:block; padding:8px 9px; border-bottom:1px solid var(--d-hair); color:var(--d-muted); transition:background .1s ease, color .1s ease; }
        .rlw-d-reader .rlw-reading .rlw-refs .rlw-ref-item:hover { background:#f3f7ff; color:var(--d-ink); }
        .rlw-d-reader .rlw-reading .rlw-refs .rlw-ref-item:last-child { border-bottom:0; }
        .rlw-d-reader .rlw-reading .rlw-refs .rlw-ref-kind { display:inline-block; margin-right:6px; padding:1px 4px; background:var(--d-ink); color:var(--d-tint); font-family:var(--d-mono); font-size:9.5px; font-weight:700; line-height:1.5; }
        .rlw-d-reader .rlw-reading .rlw-refs .rlw-ref-inline { padding:0; border:0; border-radius:0; background:none; color:var(--d-ink); font-family:var(--d-sans); font-size:inherit; font-weight:700; cursor:pointer; }
        .rlw-d-reader .rlw-reading .rlw-refs .rlw-ref-inline:hover { color:var(--d-primary); background:none; text-decoration:underline; text-underline-offset:3px; }
        .rlw-d-reader .rlw-reading .rlw-html .rlw-refs .rlw-paper-card {
          margin:6px 8px;
          padding:0;
          border:1.5px solid var(--d-ink);
          border-left:3px solid var(--d-primary);
          border-radius:0;
          background:#fff;
          color:var(--d-ink);
          font-family:var(--d-sans);
          font-size:11.5px;
          line-height:1.6;
          box-shadow:none;
        }
        .rlw-d-reader .rlw-reading .rlw-html .rlw-refs .rlw-paper-card > summary {
          display:flex;
          flex-wrap:wrap;
          align-items:center;
          justify-content:flex-start;
          gap:4px 6px;
          margin:0;
          padding:8px 9px;
          border:0;
          border-radius:0;
          background:transparent;
          color:var(--d-ink);
          font-weight:500;
          line-height:1.55;
          cursor:pointer;
        }
        .rlw-d-reader .rlw-reading .rlw-html .rlw-refs .rlw-paper-card > summary:hover { background:#f3f7ff; }
        .rlw-d-reader .rlw-reading .rlw-html .rlw-refs .rlw-paper-card > summary::before {
          content:"+";
          display:inline-grid;
          place-items:center;
          flex:0 0 auto;
          width:18px;
          height:18px;
          margin-top:-1px;
          border:0;
          border-radius:0;
          background:var(--d-ink);
          color:var(--d-tint);
          font-family:var(--d-mono);
          font-size:12px;
          font-weight:700;
          line-height:1;
        }
        .rlw-d-reader .rlw-reading .rlw-html .rlw-refs .rlw-paper-card[open] > summary::before { content:"−"; }
        .rlw-d-reader .rlw-reading .rlw-html .rlw-refs .rlw-paper-card[open] > summary {
          margin-bottom:0;
          border-bottom:1.5px solid var(--d-ink);
          border-radius:0;
          background:var(--d-tint);
        }
        .rlw-d-reader .rlw-reading .rlw-html .rlw-refs .rlw-paper-card > summary::after {
          content:"展开";
          display:inline-flex;
          align-items:center;
          flex:0 0 auto;
          width:auto;
          height:auto;
          margin:0 0 0 auto;
          padding:2px 6px;
          border:1px solid var(--d-ink);
          border-radius:0;
          background:#fff;
          color:var(--d-ink);
          font-family:var(--d-mono);
          font-size:9px;
          font-weight:700;
          line-height:1.3;
          transform:none;
        }
        .rlw-d-reader .rlw-reading .rlw-html .rlw-refs .rlw-paper-card[open] > summary::after {
          content:"收起";
          background:var(--d-ink);
          color:var(--d-tint);
        }
        .rlw-d-reader .rlw-reading .rlw-html .rlw-refs .rlw-paper-card .rlw-paper-card-label { color:var(--d-ink); font-weight:700; }
        .rlw-d-reader .rlw-reading .rlw-html .rlw-refs .rlw-paper-card .rlw-paper-card-claim { color:var(--d-muted); font-size:11px; }
        .rlw-d-reader .rlw-reading .rlw-html .rlw-refs .rlw-paper-card .rlw-paper-card-body { padding:11px 12px 13px; }
        .rlw-d-reader .rlw-reading .rlw-html .rlw-refs .rlw-paper-card .rlw-paper-card-title { color:var(--d-ink); font-size:13.5px; font-weight:800; line-height:1.5; }
        .rlw-d-reader .rlw-reading .rlw-html .rlw-refs .rlw-paper-card .rlw-paper-card-meta,
        .rlw-d-reader .rlw-reading .rlw-html .rlw-refs .rlw-paper-card .rlw-paper-card-loc { margin-top:4px; color:var(--d-muted); font-size:10px; line-height:1.55; }
        .rlw-d-reader .rlw-reading .rlw-html .rlw-refs .rlw-paper-card .rlw-paper-card-point,
        .rlw-d-reader .rlw-reading .rlw-html .rlw-refs .rlw-paper-card .rlw-paper-card-quote { margin-top:9px; font-size:11.5px; line-height:1.7; }
        .rlw-d-reader .rlw-reading .rlw-html .rlw-refs .rlw-paper-card .rlw-paper-card-quote {
          padding:7px 9px;
          border-left:3px solid var(--d-primary);
          background:var(--d-tint);
        }
        .rlw-d-reader .rlw-reading .rlw-html .rlw-refs .rlw-paper-card .rlw-paper-card-key {
          display:inline-block;
          margin-right:6px;
          padding:1px 4px;
          background:var(--d-ink);
          color:var(--d-tint);
          font-family:var(--d-mono);
          font-size:9px;
          font-weight:700;
          letter-spacing:.03em;
          line-height:1.5;
          vertical-align:1px;
          white-space:nowrap;
        }
        .rlw-d-reader .rlw-reading .rlw-html .rlw-refs .rlw-paper-card .rlw-paper-card-actions { margin-top:11px; }
        .rlw-d-reader .rlw-reading .rlw-html .rlw-refs .rlw-paper-card .rlw-paper-card-open {
          display:inline-flex;
          align-items:center;
          min-height:28px;
          padding:0 9px;
          border:1.5px solid var(--d-ink) !important;
          border-radius:0;
          background:var(--d-tint) !important;
          color:var(--d-primary) !important;
          font-family:var(--d-sans);
          font-size:11px;
          font-weight:800;
          text-decoration:none !important;
        }
        .rlw-d-reader .rlw-reading .rlw-html .rlw-refs .rlw-paper-card .rlw-paper-card-open:hover {
          background:var(--d-primary) !important;
          color:#fff !important;
        }
        .rlw-d-reader .rlw-reading .rlw-html .rlw-refs .rlw-paper-card .rlw-paper-extra {
          margin-top:12px;
          padding-top:10px;
          border-top:1.5px dashed var(--d-ink);
        }
        .rlw-d-reader .rlw-reading .rlw-html .rlw-refs .rlw-paper-card .rlw-paper-extra-copy { color:var(--d-muted); font-size:11px; line-height:1.65; }
        .rlw-d-reader .rlw-reading .rlw-html .rlw-refs .rlw-paper-card .rlw-paper-extra .rlw-figure { margin:12px 0; }
        .rlw-d-reader .rlw-reading .rlw-html .rlw-refs .rlw-paper-card .rlw-figure-note { margin-top:6px; color:var(--d-muted); font-size:10.5px; line-height:1.6; }
        .rlw-d-reader .rlw-reading .rlw-html .rlw-refs .rlw-paper-card .rlw-paper-table-wrap { margin:12px 0; overflow-x:auto; }
        .rlw-d-reader .rlw-reading .rlw-html .rlw-refs .rlw-paper-card .rlw-paper-table-caption { margin-bottom:6px; color:var(--d-muted); font-size:10.5px; line-height:1.6; }
        .rlw-d-reader .rlw-reading .rlw-html .rlw-refs .rlw-paper-card .rlw-paper-table { min-width:420px; border:1.5px solid var(--d-ink); background:#fff; color:var(--d-ink); font-family:var(--d-sans); font-size:11px; line-height:1.5; }
        .rlw-d-reader .rlw-reading .rlw-html .rlw-refs .rlw-paper-card .rlw-paper-tr > span { border-bottom:1px solid var(--d-ink); }
        .rlw-d-reader .rlw-reading .rlw-html .rlw-refs .rlw-paper-card .rlw-paper-tr > span + span { border-left:1px solid var(--d-ink); }
        .rlw-d-reader .rlw-reading .rlw-html .rlw-refs .rlw-paper-card .rlw-paper-tr:last-child > span { border-bottom:0; }
        .rlw-d-reader .rlw-reading .rlw-html .rlw-refs .rlw-paper-card .rlw-paper-thead { background:var(--d-tint); font-weight:800; }

        /* formulas, tables, details */
        .rlw-d-reader .rlw-reading .rlw-html math[display="block"] { display:block; margin:17px 0; padding:17px 13px; overflow-x:auto; border:2px solid var(--d-ink); border-radius:0; background:#fff; box-shadow:4px 4px 0 var(--d-ink); text-align:center; }
        .rlw-d-reader .rlw-reading .rlw-md p.rlw-eq { margin:17px 0; padding:17px 13px; overflow-x:auto; border:2px solid var(--d-ink); border-radius:0; background:#fff; box-shadow:4px 4px 0 var(--d-ink); }
        .rlw-d-reader .rlw-reading .rlw-md p.rlw-eq::before { content:"EQ. " attr(data-rlw-eq); display:inline-block; margin-bottom:10px; padding:2px 6px; background:var(--d-ink); color:var(--d-tint); font-family:var(--d-mono); font-size:9.5px; font-weight:700; letter-spacing:.04em; line-height:1.5; }
        .rlw-d-reader .rlw-reading .rlw-md p.rlw-eq > math[display="block"] { margin:0 auto; padding:0; border:0; background:transparent; box-shadow:none; overflow:visible; min-width:max-content; font-size:.97em; }
        .rlw-d-reader .rlw-reading .rlw-d-table-wrap { margin:12px 0 18px; overflow-x:auto; }
        .rlw-d-reader .rlw-reading .rlw-d-table-wrap table { display:table; width:100%; min-width:450px; border-collapse:collapse; border:2px solid var(--d-ink); border-radius:0; background:#fff; color:var(--d-body); font-family:var(--d-sans); font-size:11.8px; line-height:1.55; }
        .rlw-d-reader .rlw-reading .rlw-html > table { display:block; width:100%; max-width:100%; overflow-x:auto; border:2px solid var(--d-ink); border-top:2px solid var(--d-ink); border-bottom:2px solid var(--d-ink); border-radius:0; background:#fff; color:var(--d-body); font-family:var(--d-sans); font-size:11.8px; line-height:1.55; }
        .rlw-d-reader .rlw-reading .rlw-d-table-wrap th,
        .rlw-d-reader .rlw-reading .rlw-d-table-wrap td,
        .rlw-d-reader .rlw-reading .rlw-html > table th,
        .rlw-d-reader .rlw-reading .rlw-html > table td { min-width:96px; padding:8px 9px; border:1px solid var(--d-ink); background:none; vertical-align:top; text-align:left; }
        .rlw-d-reader .rlw-reading .rlw-d-table-wrap th,
        .rlw-d-reader .rlw-reading .rlw-html > table th { background:var(--d-tint); color:var(--d-ink); font-size:10.5px; font-weight:800; white-space:nowrap; }
        .rlw-d-reader .rlw-reading .rlw-d-table-wrap td,
        .rlw-d-reader .rlw-reading .rlw-html > table td { padding:9px; }
        .rlw-d-reader .rlw-reading .rlw-d-table-wrap td:first-child,
        .rlw-d-reader .rlw-reading .rlw-html > table td:first-child { color:var(--d-ink); font-weight:650; }
        .rlw-d-reader .rlw-reading .rlw-html tbody tr:hover { background:#f7f9ff; }
        .rlw-d-reader .rlw-reading .rlw-html details { margin:1.5em 0; padding:0 13px; border:1.5px solid var(--d-ink); border-radius:0; background:#fff; color:var(--d-body); font-family:var(--d-sans); font-size:13px; line-height:1.78; box-shadow:none; }
        .rlw-d-reader .rlw-reading .rlw-html details[open] { padding-bottom:12px; }
        .rlw-d-reader .rlw-reading .rlw-html details > summary { display:flex; align-items:center; justify-content:flex-start; gap:8px; margin:0 -13px; padding:10px 13px; color:var(--d-ink); font-weight:800; line-height:1.6; list-style:none; cursor:pointer; }
        .rlw-d-reader .rlw-reading .rlw-html details > summary::-webkit-details-marker { display:none; }
        .rlw-d-reader .rlw-reading .rlw-html details > summary::before { content:"+"; display:inline-grid; place-items:center; flex:none; width:18px; height:18px; background:var(--d-ink); color:var(--d-tint); font-family:var(--d-mono); font-size:12px; font-weight:700; line-height:1; }
        .rlw-d-reader .rlw-reading .rlw-html details[open] > summary::before { content:"−"; }
        .rlw-d-reader .rlw-reading .rlw-html details > summary::after { display:none; }
        .rlw-d-reader .rlw-reading .rlw-html details[open] > summary { margin-bottom:10px; border-bottom:1.5px solid var(--d-ink); border-radius:0; background:var(--d-tint); }

        /* images & figures */
        .rlw-d-reader .rlw-reading .rlw-figure { margin:20px 0; }
        .rlw-d-reader .rlw-reading .rlw-figure svg,
        .rlw-d-reader .rlw-reading .rlw-figure img { display:block; width:100%; height:auto; border:2px solid var(--d-ink); border-radius:0; background:#fff; box-shadow:4px 4px 0 var(--d-ink); }
        .rlw-d-reader .rlw-reading .rlw-figure figcaption { margin-top:8px; color:var(--d-muted); font-family:var(--d-sans); font-size:11px; line-height:1.6; text-align:left; font-style:normal; }

        /* buttons inside the article */
        .rlw-d-reader .rlw-reading .rlw-btn { height:31px; padding:0 10px; border:1.5px solid var(--d-ink); border-radius:0; background:#fff; color:var(--d-ink); font-family:var(--d-sans); font-size:11.5px; font-weight:700; box-shadow:none; transition:background .1s ease, transform .1s ease, box-shadow .1s ease; }
        .rlw-d-reader .rlw-reading .rlw-btn:hover { background:var(--d-tint); border-color:var(--d-ink); color:var(--d-ink); box-shadow:none; transform:none; }
        .rlw-d-reader .rlw-reading .rlw-btn:active { transform:translate(2px,2px); }
        .rlw-d-reader .rlw-reading .rlw-btn.primary { border-color:var(--d-primary); background:var(--d-primary); color:#fff; box-shadow:3px 3px 0 var(--d-ink); }
        .rlw-d-reader .rlw-reading .rlw-btn.primary:hover { border-color:var(--d-primary-deep); background:var(--d-primary-deep); color:#fff; }
        .rlw-d-reader .rlw-reading .rlw-btn.primary:active { box-shadow:0 0 0 var(--d-ink); }
        .rlw-d-reader .rlw-reading .rlw-btn.quiet { border-color:transparent; background:none; color:var(--d-muted); }
        .rlw-d-reader .rlw-reading .rlw-btn.subtle-danger { color:#b3261e; }

        /* banners / note composer / edit mode */
        .rlw-d-reader .rlw-reading .rlw-reader-banner,
        .rlw-d-reader .rlw-reading .rlw-edit-banner { margin:0 0 20px; padding:10px 12px; border:1.5px solid var(--d-ink); border-radius:0; background:var(--d-tint); color:var(--d-ink); font-family:var(--d-sans); font-size:11.5px; line-height:1.65; }
        .rlw-d-reader .rlw-reading .rlw-edit-banner { margin-bottom:16px; background:var(--d-ink); color:var(--d-tint); }
        .rlw-d-reader .rlw-reading .rlw-note-composer { gap:8px; margin:0 0 22px; padding:14px 16px; border:1.5px solid var(--d-ink); border-radius:0; background:#fff; box-shadow:none; }
        .rlw-d-reader .rlw-reading .rlw-note-composer-head b { font-family:var(--d-sans); font-size:13px; font-weight:800; color:var(--d-ink); }
        .rlw-d-reader .rlw-reading .rlw-note-composer-head span { font-size:10.5px; color:var(--d-muted); }
        .rlw-d-reader .rlw-reading .rlw-note-composer input { height:34px; padding:0 10px; border:1.5px solid var(--d-ink); border-radius:0; background:#fff; color:var(--d-ink); font-family:var(--d-sans); font-size:11.5px; }
        .rlw-d-reader .rlw-reading .rlw-note-composer textarea { min-height:82px; padding:10px; border:1.5px solid var(--d-ink); border-radius:0; background:#fff; color:var(--d-ink); font-family:var(--d-sans); font-size:12px; line-height:1.7; }
        .rlw-d-reader .rlw-reading .rlw-note-composer input:focus,
        .rlw-d-reader .rlw-reading .rlw-note-composer textarea:focus { border-color:var(--d-primary); outline:2px solid var(--d-blue); outline-offset:2px; }
        .rlw-d-reader .rlw-reading .rlw-add-block { padding:12px 0 0; border:0; border-top:1px dashed var(--d-hair); background:none; }
        .rlw-d-reader .rlw-reading .rlw-add-block > span { color:var(--d-muted); font-size:10px; }
        .rlw-d-reader .rlw-reading .rlw-md .rlw-block { border-radius:0; }
        .rlw-d-reader .rlw-reading .rlw-md .rlw-block:hover { outline:1.5px dashed var(--d-primary); outline-offset:4px; }
        .rlw-d-reader .rlw-reading .rlw-md .rlw-block[contenteditable="true"]:focus { outline:2px solid var(--d-primary); outline-offset:4px; background:rgba(219,231,255,.25); }
        .rlw-d-reader .rlw-block-tools { top:-22px; right:0; gap:4px; }
        .rlw-d-reader .rlw-block-tools button { height:22px; padding:0 6px; border:1px solid var(--d-ink); border-radius:0; background:#fff; color:var(--d-ink); font-family:var(--d-sans); font-size:10.5px; }
        .rlw-d-reader .rlw-block-tools button:hover { border-color:var(--d-primary); color:var(--d-primary); }
        .rlw-d-reader .rlw-block-menu { width:158px; padding:0; border:1.5px solid var(--d-ink); border-radius:0; background:#fff; box-shadow:4px 4px 0 var(--d-ink); }
        .rlw-d-reader .rlw-block-menu-item { border-radius:0; color:var(--d-ink); }
        .rlw-d-reader .rlw-block-menu-item:hover, .rlw-d-reader .rlw-block-menu-item:focus-visible { background:var(--d-tint); }
        .rlw-d-reader .rlw-block-menu-item span { color:var(--d-muted); }

        /* recommended reading + finish card */
        .rlw-d-reader .rlw-reading .rlw-recommended { margin:56px 0 0; padding:0; border:1.5px solid var(--d-ink); border-radius:0; background:#fff; box-shadow:none; }
        .rlw-d-reader .rlw-reading .rlw-recommended-head { display:flex; align-items:center; justify-content:space-between; gap:12px; margin:0; padding:6px 9px; border-bottom:1.5px solid var(--d-ink); background:var(--d-primary); }
        .rlw-d-reader .rlw-reading .rlw-recommended-title { gap:6px; font-family:var(--d-mono); font-size:9.5px; font-weight:700; letter-spacing:.06em; text-transform:uppercase; color:#fff; }
        .rlw-d-reader .rlw-reading .rlw-recommended-icon { display:none; }
        .rlw-d-reader .rlw-reading .rlw-recommended-sub { font-family:var(--d-mono); font-size:9.5px; color:#fff; }
        .rlw-d-reader .rlw-reading .rlw-recommended-list { gap:0; }
        .rlw-d-reader .rlw-reading .rlw-recommended-item { gap:7px; padding:8px 9px; border:0; border-bottom:1px solid var(--d-hair); border-radius:0; background:#fff; color:var(--d-ink); }
        .rlw-d-reader .rlw-reading .rlw-recommended-item:last-child { border-bottom:0; }
        .rlw-d-reader .rlw-reading .rlw-recommended-item:hover { background:#f3f7ff; border-color:var(--d-hair); transform:none; }
        .rlw-d-reader .rlw-reading .rlw-recommended-kind { padding:1px 4px; border:0; border-radius:0; background:var(--d-ink); color:var(--d-tint); font-family:var(--d-mono); font-size:9.5px; line-height:1.5; }
        .rlw-d-reader .rlw-reading .rlw-recommended-name { font-family:var(--d-sans); font-size:11.5px; line-height:1.55; color:var(--d-ink); }
        .rlw-d-reader .rlw-reading .rlw-recommended-code { font-family:var(--d-mono); font-size:9.5px; color:var(--d-muted); }
        .rlw-d-reader .rlw-reading .rlw-recommended-count,
        .rlw-d-reader .rlw-reading .rlw-recommended-arrow { color:var(--d-muted); }
        .rlw-d-reader .rlw-reading .rlw-finish { position:relative; gap:18px; margin:56px 0 8px; padding:22px; overflow:hidden; border:2px solid var(--d-ink); border-radius:0; background:#fff; color:var(--d-ink); box-shadow:5px 5px 0 var(--d-blue); }
        .rlw-d-reader .rlw-reading .rlw-finish.is-done { border-color:var(--d-ink); background:#fff; box-shadow:5px 5px 0 var(--d-blue); }
        .rlw-d-reader .rlw-reading .rlw-finish::before { content:"CHAPTER COMPLETE"; position:absolute; top:12px; right:16px; color:var(--d-faint); font-family:var(--d-mono); font-size:8.5px; letter-spacing:.14em; }
        .rlw-d-reader .rlw-reading .rlw-finish-stamp { width:62px; height:62px; flex:0 0 62px; border:2px solid var(--d-ink); border-radius:0; background:#fff; color:var(--d-ink); font-family:var(--d-mono); font-size:8px; letter-spacing:.03em; box-shadow:2px 2px 0 var(--d-ink); transform:rotate(-1.2deg); }
        .rlw-d-reader .rlw-reading .rlw-finish-stamp.is-stamped { border-color:var(--d-ink); background:var(--d-ink); color:var(--d-tint); }
        .rlw-d-reader .rlw-reading .rlw-finish .rlw-kicker { color:var(--d-muted); font-family:var(--d-mono); font-size:9.5px; letter-spacing:.06em; }
        .rlw-d-reader .rlw-reading .rlw-finish h2 { margin:0 0 5px; font-family:var(--d-sans); font-size:21px; font-weight:850; line-height:1.35; color:var(--d-ink); }
        .rlw-d-reader .rlw-reading .rlw-finish p { font-size:11.5px; line-height:1.7; color:var(--d-muted); }
        .rlw-d-reader .rlw-reading .rlw-finish .rlw-btn { border-color:var(--d-ink); background:#fff; color:var(--d-ink); box-shadow:none; }
        .rlw-d-reader .rlw-reading .rlw-finish .rlw-btn:hover { background:var(--d-tint); }
        .rlw-d-reader .rlw-reading .rlw-finish .rlw-btn.primary { border-color:var(--d-primary); background:var(--d-primary); color:#fff; box-shadow:3px 3px 0 var(--d-ink); }
        .rlw-d-reader .rlw-reading .rlw-finish .rlw-btn.primary:hover { border-color:var(--d-primary-deep); background:var(--d-primary-deep); }
        .rlw-d-reader .rlw-reading .rlw-finish-note { color:var(--d-muted); }

        /* note tags, highlighted sentences, note bubbles */
        .rlw-d-reader .rlw-hl { padding:1px 0; border-radius:0; background:var(--d-tint); color:inherit; }
        .rlw-d-reader .rlw-hl:hover { background:var(--d-marker); }
        .rlw-d-reader .rlw-note-tag { position:relative; display:inline-grid; place-items:center; min-width:18px; height:18px; margin:0 2px 0 5px; padding:0 3px; border:0; border-radius:0; background:var(--d-ink); color:var(--d-tint); font-family:var(--d-mono); font-size:10px; font-weight:700; line-height:1; vertical-align:super; cursor:pointer; user-select:none; -webkit-user-select:none; box-shadow:none; transition:background .1s ease, color .1s ease; }
        .rlw-d-reader .rlw-note-tag::after { content:""; position:absolute; inset:-3px; }
        .rlw-d-reader .rlw-note-tag:hover,
        .rlw-d-reader .rlw-note-tag:focus-visible,
        .rlw-d-reader .rlw-note-tag.is-active { border-color:transparent; background:var(--d-tint); color:var(--d-ink); transform:none; }
        .rlw-d-reader .rlw-note-pop { gap:10px; padding:12px 14px 13px; border:1.5px solid var(--d-ink); border-radius:0; background:#fff; color:var(--d-ink); box-shadow:4px 4px 0 var(--d-ink); }
        .rlw-d-reader .rlw-note-pop::after { border-color:var(--d-ink); background:#fff; }
        .rlw-d-reader .rlw-pop-grip { width:22px; height:22px; padding:0; border-radius:0; background:var(--d-tint); color:var(--d-ink); }
        .rlw-d-reader .rlw-pop-tabs { gap:4px; padding:0; border-radius:0; background:none; }
        .rlw-d-reader .rlw-pop-tab { height:25px; border:1px solid var(--d-ink); border-radius:0; background:#fff; color:var(--d-muted); font-size:10.5px; }
        .rlw-d-reader .rlw-pop-tab.on { background:var(--d-tint); color:var(--d-ink); font-weight:700; box-shadow:none; }
        .rlw-d-reader .rlw-pop-close { color:var(--d-muted); }
        .rlw-d-reader .rlw-pop-close:hover { background:var(--d-tint); color:var(--d-ink); }
        .rlw-d-reader .rlw-pop-quote { border-left:2px solid var(--d-ink); color:var(--d-muted); }
        .rlw-d-reader .rlw-pop-body { scrollbar-color:rgba(15,17,21,.3) transparent; }
        .rlw-d-reader .rlw-pop-input { border:1.5px solid var(--d-ink); border-radius:0; background:#fff; color:var(--d-ink); }
        .rlw-d-reader .rlw-pop-input::placeholder { color:#9096a1; }
        .rlw-d-reader .rlw-pop-input:focus { border-color:var(--d-primary); background:#fff; }
        .rlw-d-reader .rlw-pop-hint { color:var(--d-muted); }
        .rlw-d-reader .rlw-pop-primary { height:32px; border-radius:0; background:var(--d-primary); color:#fff; font-weight:700; }
        .rlw-d-reader .rlw-pop-primary:hover { background:var(--d-primary-deep); }
        .rlw-d-reader .rlw-pop-secondary { height:32px; border:1.5px solid var(--d-ink); border-radius:0; background:#fff; color:var(--d-ink); }
        .rlw-d-reader .rlw-pop-secondary:hover { background:var(--d-tint); }
        .rlw-d-reader .rlw-pop-answer { border:1px solid var(--d-hair); border-radius:0; background:#f7f9ff; color:var(--d-body); font-size:11.5px; }
        .rlw-d-reader .rlw-note-tag-pop-title { font-family:var(--d-sans); font-size:12px; font-weight:800; color:var(--d-ink); }
        .rlw-d-reader .rlw-note-tag-pop-body { font-family:var(--d-sans); font-size:12px; line-height:1.65; color:var(--d-ink); }
        .rlw-d-reader .rlw-note-tag-pop-foot { color:var(--d-muted); font-family:var(--d-mono); font-size:8.5px; }
        .rlw-d-reader .rlw-note-tag-pop-foot .rlw-note-delete { width:24px; height:24px; border-radius:0; color:var(--d-muted); }
        .rlw-d-reader .rlw-note-tag-pop-foot .rlw-note-delete:hover { background:#fdf0ee; color:#b3261e; }

        /* right rail */
        .rlw-d-reader .rlw-d-right { position:sticky; top:16px; display:flex; flex-direction:column; gap:12px; }
        .rlw-d-reader .rlw-d-sticker { padding:11px; border:2px solid var(--d-ink); border-radius:0; background:#fff; box-shadow:4px 4px 0 var(--d-ink); transform:rotate(-1.2deg); }
        .rlw-d-reader .rlw-d-sticker-head { display:flex; align-items:center; justify-content:space-between; margin-bottom:7px; color:var(--d-ink); font-family:var(--d-mono); font-size:9.5px; font-weight:700; letter-spacing:.04em; text-transform:uppercase; }
        .rlw-d-reader .rlw-d-sticker-head span:last-child { color:var(--d-muted); font-weight:400; }
        .rlw-d-reader .rlw-d-xiaoti { display:flex; align-items:flex-start; gap:8px; }
        .rlw-d-reader .rlw-d-xiaoti-face { display:grid; place-items:center; flex:none; width:34px; height:34px; border:0; border-radius:0; background:none; }
        .rlw-d-reader .rlw-d-xiaoti-face svg { width:34px; height:34px; }
        .rlw-d-reader .rlw-d-xiaoti p { margin:0; color:#4f4f4f; font-size:11px; line-height:1.65; }
        .rlw-d-reader .rlw-d-xiaoti p b { display:block; margin-bottom:2px; color:var(--d-ink); font-size:11.5px; font-weight:800; }
        .rlw-d-reader .rlw-d-side-action { display:inline-flex; align-items:center; gap:5px; min-height:24px; margin-top:9px; padding:0; border:0; background:none; color:var(--d-ink); font-family:var(--d-sans); font-size:11px; font-weight:800; text-decoration:underline; text-decoration-thickness:2px; text-underline-offset:3px; cursor:pointer; }
        .rlw-d-reader .rlw-d-side-action:hover { color:var(--d-primary); }
        .rlw-d-reader .rlw-d-side-action svg { width:12px; height:12px; }
        .rlw-d-reader .rlw-d-side-block { padding:11px; border:1.5px solid var(--d-ink); border-radius:0; background:#fff; }
        .rlw-d-reader .rlw-d-side-block h3 { display:flex; align-items:center; justify-content:space-between; margin:0 0 7px; color:var(--d-ink); font-family:var(--d-sans); font-size:11.5px; font-weight:800; }
        .rlw-d-reader .rlw-d-side-block h3 em { padding:1px 4px; background:var(--d-ink); color:var(--d-tint); font-family:var(--d-mono); font-size:9.5px; font-style:normal; }
        .rlw-d-reader .rlw-d-note-empty { margin:0; display:-webkit-box; -webkit-line-clamp:3; -webkit-box-orient:vertical; overflow:hidden; white-space:pre-wrap; color:var(--d-muted); font-size:10.5px; line-height:1.65; }
        .rlw-d-reader .rlw-d-due { display:flex; align-items:center; gap:6px; color:var(--d-muted); font-size:10.5px; line-height:1.6; }
        .rlw-d-reader .rlw-d-due-dots { display:flex; gap:3px; flex:none; }
        .rlw-d-reader .rlw-d-due-dots i { width:6px; height:6px; background:var(--d-ink); }
        .rlw-d-reader .rlw-d-due-dots i:nth-child(4) { background:var(--d-hair); }
        .rlw-d-reader .rlw-d-due b { color:var(--d-ink); }
        .rlw-d-reader .rlw-d-footnote { margin:2px 0 0; color:var(--d-muted); font-family:var(--d-mono); font-size:9.5px; line-height:1.7; }

        /* TOC drawer (when the left rail is hidden) */
        .rlw-d-reader .rlw-d-toc-layer { position:absolute; inset:0; z-index:88; display:flex; }
        .rlw-d-reader .rlw-d-toc-mask { position:absolute; inset:0; padding:0; border:0; background:rgba(15,17,21,.55); cursor:pointer; }
        .rlw-d-reader .rlw-d-toc-panel { position:relative; display:flex; flex-direction:column; width:min(320px,86%); height:100%; padding:16px 14px; border-right:2px solid var(--d-ink); background:#fff; box-shadow:6px 0 0 var(--d-ink); animation:rlw-d-toc-in .24s cubic-bezier(.2,.8,.2,1) both; }
        .rlw-d-reader .rlw-d-toc-panel-head { display:flex; align-items:center; justify-content:space-between; gap:10px; padding-bottom:10px; border-bottom:2px solid var(--d-ink); color:var(--d-ink); font-family:var(--d-mono); font-size:9.5px; font-weight:700; letter-spacing:.06em; }
        .rlw-d-reader .rlw-d-toc-panel-close { width:30px; height:30px; flex:none; display:grid; place-items:center; padding:0; border:1.5px solid var(--d-ink); border-radius:0; background:#fff; color:var(--d-ink); cursor:pointer; }
        .rlw-d-reader .rlw-d-toc-panel-close:hover { background:var(--d-tint); }
        .rlw-d-reader .rlw-d-toc-panel-list { flex:1; min-height:0; overflow-y:auto; margin-top:10px; display:flex; flex-direction:column; }
        .rlw-d-reader .rlw-d-toc-panel-item { display:grid; grid-template-columns:26px minmax(0,1fr); gap:6px; width:100%; padding:8px 7px; border:0; border-bottom:1px solid var(--d-hair); background:none; color:var(--d-muted); font-family:var(--d-sans); font-size:11.5px; line-height:1.5; text-align:left; cursor:pointer; }
        .rlw-d-reader .rlw-d-toc-panel-item.is-sub { padding-left:22px; font-size:11px; }
        .rlw-d-reader .rlw-d-toc-panel-item .rlw-d-toc-n { color:var(--d-faint); font-family:var(--d-mono); font-size:9.5px; }
        .rlw-d-reader .rlw-d-toc-panel-item:hover { background:#f0f5ff; color:var(--d-ink); }
        .rlw-d-reader .rlw-d-toc-panel-item.is-active { background:var(--d-tint); color:var(--d-ink); font-weight:700; }
        .rlw-d-reader .rlw-d-toc-panel-item.is-active .rlw-d-toc-n { color:var(--d-ink); }
        @keyframes rlw-d-toc-in { from { transform:translateX(-100%); } to { transform:translateX(0); } }

        /* toasts, modals, drawing room, companion */
        .rlw-d-reader .rlw-toasts { top:70px; right:20px; }
        .rlw-d-reader .rlw-toast { padding:10px 12px; border:2px solid var(--d-ink); border-radius:0; background:#fff; color:var(--d-ink); font-size:12px; line-height:1.55; box-shadow:4px 4px 0 var(--d-ink); animation:none; }
        .rlw-d-reader .rlw-toast.is-error { border-color:var(--d-ink); border-left:4px solid #b3261e; background:#fff; color:var(--d-ink); }
        .rlw-d-reader .rlw-toast-close { width:22px; height:22px; flex:0 0 22px; border:0; border-radius:0; background:none; color:var(--d-muted); }
        .rlw-d-reader .rlw-toast-close:hover { background:var(--d-tint); color:var(--d-ink); }
        .rlw-d-reader .rlw-modal-mask { background:rgba(15,17,21,.55); backdrop-filter:none; }
        .rlw-d-reader .rlw-modal { border:2px solid var(--d-ink); border-radius:0; background:#fff; color:var(--d-ink); box-shadow:8px 8px 0 var(--d-ink); }
        .rlw-d-reader .rlw-modal-head { padding:14px 18px; border-bottom:0; background:var(--d-ink); color:#fff; }
        .rlw-d-reader .rlw-modal-head b { color:#fff; font-family:var(--d-sans); font-size:14px; font-weight:800; }
        .rlw-d-reader .rlw-modal-head .rlw-kicker { color:var(--d-sky); font-family:var(--d-mono); font-size:9.5px; letter-spacing:.06em; }
        .rlw-d-reader .rlw-modal-icon { width:32px; height:32px; flex:0 0 32px; border:1.5px solid var(--d-sky); border-radius:0; background:transparent; color:var(--d-sky); }
        .rlw-d-reader .rlw-modal-close { width:30px; height:30px; flex:0 0 30px; border:1.5px solid var(--d-ink); border-radius:0; background:#fff; color:var(--d-ink); }
        .rlw-d-reader .rlw-modal-head .rlw-modal-close { border-color:var(--d-sky); background:transparent; color:#fff; }
        .rlw-d-reader .rlw-modal-close:hover { background:var(--d-tint); color:var(--d-ink); }
        .rlw-d-reader .rlw-modal-head .rlw-modal-close:hover { background:rgba(219,231,255,.18); color:#fff; }
        .rlw-d-reader .rlw-modal-body { padding:18px 20px; }
        .rlw-d-reader .rlw-modal-body h2 { font-family:var(--d-sans); font-size:21px; font-weight:850; line-height:1.45; color:var(--d-ink); }
        .rlw-d-reader .rlw-modal-body > p { color:var(--d-muted); }
        .rlw-d-reader .rlw-source { color:var(--d-muted); font-family:var(--d-mono); font-size:9.5px; }
        .rlw-d-reader .rlw-reason { border:1.5px solid var(--d-ink); border-radius:0; background:var(--d-tint); color:var(--d-ink); font-size:11px; }
        .rlw-d-reader .rlw-review-think { border:1.5px solid var(--d-ink); border-radius:0; background:#fff; color:var(--d-ink); }
        .rlw-d-reader .rlw-review-think svg { color:var(--d-primary); }
        .rlw-d-reader .rlw-grade-row .rlw-btn { flex:1; height:34px; border:1.5px solid var(--d-ink); border-radius:0; background:#fff; color:var(--d-ink); font-weight:700; box-shadow:none; }
        .rlw-d-reader .rlw-grade-row .rlw-btn:hover { background:var(--d-tint); }
        .rlw-d-reader .rlw-grade-row .rlw-btn.primary { border-color:var(--d-primary); background:var(--d-primary); color:#fff; }
        .rlw-d-reader .rlw-grade-row .rlw-btn.primary:hover { background:var(--d-primary-deep); }
        .rlw-d-reader .rlw-answer { border:1.5px solid var(--d-ink); border-radius:0; background:#fff; color:var(--d-ink); }
        .rlw-d-reader .rlw-formula-editor { border:1.5px solid var(--d-ink); border-radius:0; background:#fff; color:var(--d-ink); }
        .rlw-d-reader .rlw-foot-note { color:var(--d-muted); }
        .rlw-d-reader .rlw-ref-mask { background:rgba(15,17,21,.55); backdrop-filter:none; }
        .rlw-d-reader .rlw-ref-sheet { border-left:2px solid var(--d-ink); background:#fff; box-shadow:-4px 0 0 var(--d-ink); }
        .rlw-d-reader .rlw-ref-head { border-bottom:1.5px solid var(--d-ink); background:#fff; }
        .rlw-d-reader .rlw-ref-kind { color:var(--d-primary); font-family:var(--d-mono); font-size:9.5px; letter-spacing:.06em; }
        .rlw-d-reader .rlw-ref-head b { color:var(--d-ink); font-family:var(--d-sans); font-weight:800; }
        .rlw-d-reader .rlw-ref-sub { color:var(--d-muted); }
        .rlw-d-reader .rlw-ref-open { color:var(--d-primary); }
        .rlw-d-reader .rlw-ref-body { background:#fff; }
        .rlw-d-reader .rlw-ref-point { border-bottom:1px solid var(--d-hair); background:#fff; }
        .rlw-d-reader .rlw-ref-point-label { color:var(--d-muted); font-family:var(--d-mono); font-size:9px; }
        .rlw-d-reader .rlw-ref-point mark { border-radius:0; padding:1px 2px; background:var(--d-tint); color:var(--d-ink); }
        .rlw-d-reader .rlw-ref-foot { border-top:1.5px solid var(--d-ink); background:#fff; color:var(--d-muted); }
        .rlw-d-reader .rlw-ref-sheet .rlw-modal-close { border:1.5px solid var(--d-ink); border-radius:0; background:#fff; color:var(--d-ink); }
        .rlw-pet-d {
          --d-ink:#0f1115; --d-body:#2c3037; --d-muted:#5f6673; --d-faint:#6c737f;
          --d-line:#0f1115; --d-hair:#e4e7ee; --d-paper:#ffffff; --d-tint:#dbe7ff;
          --d-marker:#c9dcff; --d-primary:#3562d8; --d-primary-deep:#2c50bb;
          --d-blue:#4176e6; --d-electric:#5f85ff; --d-sky:#a9c2ff;
          --d-sans:-apple-system,BlinkMacSystemFont,"Segoe UI","PingFang SC","Hiragino Sans GB","Microsoft YaHei","Helvetica Neue",Helvetica,Arial,sans-serif;
          --d-mono:"DejaVu Sans Mono",ui-monospace,"SF Mono",Menlo,Consolas,monospace;
          font-family:var(--d-sans); color:var(--d-ink);
        }
        .rlw-pet.rlw-pet-d { right:14px; bottom:8px; }
        .rlw-pet-d .rlw-pet-button { width:124px; height:88px; }
        .rlw-pet-d .rlw-pet-figure { width:124px; height:88px; filter:drop-shadow(3px 3px 0 var(--d-ink)); }
        .rlw-pet-d .rlw-pet-name { display:none; }
        .rlw-pet-d .rlw-pet-quip { max-width:210px; margin-bottom:8px; padding:8px 10px; border:1.5px solid var(--d-ink); border-radius:0; background:#fff; color:var(--d-ink); font-family:var(--d-sans); font-size:11px; font-weight:700; line-height:1.55; box-shadow:3px 3px 0 var(--d-ink); animation:rlw-pet-quip-in .22s ease-out both; }
        .rlw-pet-d .rlw-pet-tools { position:absolute; right:132px; bottom:4px; z-index:2; margin:0; padding:4px; border:1.5px solid var(--d-ink); border-radius:0; background:#fff; box-shadow:3px 3px 0 var(--d-ink); opacity:0; pointer-events:none; transform:translateY(4px); transition:opacity .16s ease, transform .16s ease; backdrop-filter:none; }
        .rlw-pet-d:not(.is-open):hover .rlw-pet-tools,
        .rlw-pet-d:not(.is-open):focus-within .rlw-pet-tools { opacity:1; pointer-events:auto; transform:none; }
        .rlw-d-compact .rlw-pet .rlw-pet-tools { opacity:1; pointer-events:auto; transform:none; }
        .rlw-pet-d.is-open .rlw-pet-tools { opacity:0; pointer-events:none; transform:translateY(4px); }
        .rlw-pet-d .rlw-pet-burst i { width:5px; height:5px; border-radius:0; }
        .rlw-pet-d .rlw-pet-figure .rlw-pet-burst i:nth-child(1) { background:var(--d-primary); }
        .rlw-pet-d .rlw-pet-figure .rlw-pet-burst i:nth-child(2) { background:var(--d-electric); }
        .rlw-pet-d .rlw-pet-figure .rlw-pet-burst i:nth-child(3) { background:var(--d-sky); }
        .rlw-pet-d .rlw-pet-figure .rlw-pet-burst i:nth-child(4) { background:var(--d-ink); }
        .rlw-pet-d .rlw-pet-dots { padding:0; border:1px solid var(--d-ink); border-radius:0; background:#fff; box-shadow:2px 2px 0 var(--d-ink); }
        .rlw-pet-d .rlw-pet-dots i { border-radius:0; background:var(--d-primary); }
        .rlw-pet-d .rlw-pet-zzz { color:var(--d-primary); font-family:var(--d-mono); }
        .rlw-pet-d .rlw-pet-tool { border-radius:0; color:var(--d-ink); font-family:var(--d-sans); font-weight:700; }
        .rlw-pet-d .rlw-pet-tool:hover { background:var(--d-tint); color:var(--d-ink); }
        .rlw-pet-d .rlw-pet-tool-badge { border:1.5px solid var(--d-ink); border-radius:0; background:var(--d-primary); color:#fff; }
        .rlw-pet-d .rlw-pet-bubble { border:1.5px solid var(--d-ink); border-radius:0; background:#fff; color:var(--d-ink); box-shadow:4px 4px 0 var(--d-ink); }
        .rlw-pet-d .rlw-pet-bubble-name { color:var(--d-ink); font-family:var(--d-mono); font-size:9.5px; letter-spacing:.06em; }
        .rlw-pet-d .rlw-pet-tabs { padding:0; border:1px solid var(--d-ink); border-radius:0; background:#fff; }
        .rlw-pet-d .rlw-pet-tab { border-radius:0; color:var(--d-muted); }
        .rlw-pet-d .rlw-pet-tab.on { background:var(--d-tint); color:var(--d-ink); box-shadow:none; }
        .rlw-pet-d .rlw-pet-close { border-radius:0; color:var(--d-muted); }
        .rlw-pet-d .rlw-pet-kind { border:0; border-radius:0; background:var(--d-ink); color:var(--d-tint); font-family:var(--d-mono); font-size:9px; }
        .rlw-pet-d .rlw-pet-question { font-family:var(--d-sans); font-size:14px; line-height:1.65; color:var(--d-ink); }
        .rlw-pet-d .rlw-pet-option { border:1.5px solid var(--d-ink); border-radius:0; background:#fff; color:var(--d-ink); }
        .rlw-pet-d .rlw-pet-option-key { border-radius:0; }
        .rlw-pet-d .rlw-pet-option.is-picked { border-color:var(--d-primary); background:var(--d-tint); box-shadow:none; }
        .rlw-pet-d .rlw-pet-option.is-answer { border-color:var(--d-ink); background:var(--d-tint); color:var(--d-ink); }
        .rlw-pet-d .rlw-pet-option.is-wrong { border-color:#b3261e; background:#fdf0ee; color:#8b1a12; }
        .rlw-pet-d .rlw-pet-verdict { border:1.5px solid var(--d-ink); border-radius:0; background:var(--d-tint); color:var(--d-ink); }
        .rlw-pet-d .rlw-pet-verdict.is-wrong { border-color:#b3261e; background:#fdf0ee; color:#8b1a12; }
        .rlw-pet-d .rlw-pet-input,
        .rlw-pet-d .rlw-pet-textarea { border:1.5px solid var(--d-ink); border-radius:0; background:#fff; color:var(--d-ink); }
        .rlw-pet-d .rlw-pet-primary { border:1.5px solid var(--d-primary); border-radius:0; background:var(--d-primary); color:#fff; box-shadow:none; font-weight:700; }
        .rlw-pet-d .rlw-pet-primary:hover { background:var(--d-primary-deep); }
        .rlw-pet-d .rlw-pet-link { color:var(--d-primary); }
        .rlw-pet-d .rlw-pet-msg-name { color:var(--d-primary); }
        .rlw-pet-d .rlw-pet-msg-bubble { border:1.5px solid var(--d-ink); border-radius:0; background:#fff; color:var(--d-ink); font-size:11.5px; }
        .rlw-pet-d .rlw-pet-msg.is-user .rlw-pet-msg-bubble { border-color:var(--d-primary); border-radius:0; background:var(--d-primary); color:#fff; }
        .rlw-pet-d .rlw-pet-msg.is-pet .rlw-pet-msg-bubble { border-radius:0; background:#fff; }
        .rlw-pet-d .rlw-pet-wait-dots i { border-radius:0; background:var(--d-primary); }
        .rlw:not(.rlw-d-reader) .rlw-pet-d .rlw-pet-tools { opacity:1; pointer-events:auto; transform:none; }
        .rlw-d-reader .rlw-empty { color:var(--d-muted); }
        .rlw-d-reader .rlw-empty h2 { color:var(--d-ink); font-family:var(--d-sans); font-weight:850; }
        .rlw-d-reader .rlw-empty p { color:var(--d-muted); }
        .rlw-d-reader .rlw-empty-icon { border:1.5px solid var(--d-ink); border-radius:0; background:var(--d-tint); color:var(--d-ink); box-shadow:none; }
        .rlw-d-reader .rlw-empty .rlw-btn { height:34px; padding:0 14px; border:1.5px solid var(--d-primary); border-radius:0; background:var(--d-primary); color:#fff; font-family:var(--d-sans); box-shadow:3px 3px 0 var(--d-ink); }

        /* motion */
        @supports (animation-timeline: view()) {
          .rlw-d-reader .rlw-reading .rlw-md h2 .rlw-sec-hl { animation:rlw-d-hl-in linear both; animation-timeline:view(); animation-range:entry 0% entry 45%; }
        }
        @keyframes rlw-d-hl-in { from { background-size:0% 100%; } to { background-size:100% 100%; } }
        @media (prefers-reduced-motion: reduce) {
          .rlw-d-reader .rlw-d-ribbon-track { animation:none; }
          .rlw-d-reader .rlw-reading .rlw-md h2 .rlw-sec-hl { animation:none; background-size:100% 100%; }
          .rlw-d-reader .rlw-d-toc-panel { animation:none; }
        }

        /* responsive: keyed to the reading panel width (classes set from ResizeObserver) */
        .rlw-d-compact .rlw-d-grid { grid-template-columns:156px minmax(0,1fr); max-width:940px; }
        .rlw-d-compact .rlw-d-right { display:none; }
        .rlw-d-tight .rlw-d-grid { grid-template-columns:minmax(0,1fr); max-width:780px; padding-top:13px; }
        .rlw-d-tight .rlw-d-left { display:none; }
        .rlw-d-tight .rlw-d-mast-inner { grid-template-columns:96px minmax(0,1fr); }
        .rlw-d-tight .rlw-d-mast-side { display:none; }
        .rlw-d-tight .rlw-d-no { font-size:94px; }
        .rlw-d-small .rlw-head { gap:7px; padding:0 10px; }
        .rlw-d-small .rlw-brand-text small { display:none; }
        .rlw-d-small .rlw-tabs { gap:4px; }
        .rlw-d-small .rlw-head .rlw-tab:not(.on) { display:none; }
        .rlw-d-small .rlw-head .rlw-tab { padding:0 7px; }
        .rlw-d-small .rlw-map-toggle-label { display:none; }
        .rlw-d-small .rlw-head-right .rlw-btn > span:not(.rlw-due-badge),
        .rlw-d-small .rlw-head-right .rlw-review-quiet > span { display:none; }
        .rlw-d-small .rlw-head-right .rlw-map-toggle { padding:0 7px; }
        .rlw-d-small .rlw-d-mast-inner { grid-template-columns:1fr; gap:12px; padding:16px 16px 15px; }
        .rlw-d-small .rlw-d-mast-side { display:none; }
        .rlw-d-small .rlw-d-no { font-size:84px; }
        .rlw-d-small .rlw-d-mast h1 { font-size:28px; }
        .rlw-d-small .rlw-d-grid { padding:13px 14px 70px; }
        .rlw-d-small .rlw-d-toolbar { flex-wrap:wrap; }
        .rlw-d-small .rlw-d-progress-box { width:100%; }
        .rlw-d-small .rlw-d-toc-panel { width:100%; }
        .rlw-d-small .rlw-reading .rlw-experiment .rlw-exp-grid { grid-template-columns:1fr; }

        /* ── 章格 A · 对开本（DESIGN.md §11.2） ─────────────────────── */
        .rlw-d-reader[data-chapter-layout="spread"] .rlw-d-mast-inner { align-items:start; max-width:1160px; padding-bottom:0; }
        .rlw-d-reader[data-chapter-layout="spread"] .rlw-d-mast-questions { display:grid; grid-template-columns:112px repeat(3, minmax(0, 1fr)); gap:18px; max-width:1160px; margin:18px auto 0; padding:14px 24px 16px; border-top:1px solid rgba(255,255,255,.28); color:#fff; }
        .rlw-d-reader[data-chapter-layout="spread"] .rlw-d-mast-q-label { color:var(--ch-sky); font-family:var(--d-mono); font-size:9.5px; font-weight:700; letter-spacing:.07em; line-height:1.5; }
        .rlw-d-reader[data-chapter-layout="spread"] .rlw-d-mast-q-label b { display:block; margin-top:4px; color:#fff; font-family:var(--d-sans); font-size:15px; font-weight:850; letter-spacing:-.02em; line-height:1.3; }
        .rlw-d-reader[data-chapter-layout="spread"] .rlw-d-mast-q { min-width:0; padding-left:14px; border-left:1px solid rgba(255,255,255,.28); }
        .rlw-d-reader[data-chapter-layout="spread"] .rlw-d-mast-q > b { display:block; color:var(--ch-electric); font-family:var(--d-mono); font-size:9.5px; letter-spacing:.05em; }
        .rlw-d-reader[data-chapter-layout="spread"] .rlw-d-mast-q p { margin:4px 0 0; color:#e9edf7; font-size:12px; line-height:1.55; }
        .rlw-d-reader[data-chapter-layout="spread"] .rlw-d-mast-q > span { display:inline-block; margin-top:6px; color:var(--ch-sky); font-family:var(--d-mono); font-size:9.5px; }
        .rlw-d-reader[data-chapter-layout="spread"] .rlw-d-grid { grid-template-columns:138px minmax(0, 1fr) 224px; max-width:1160px; }
        .rlw-d-reader[data-chapter-layout="spread"].rlw-d-spread-mid .rlw-d-grid { grid-template-columns:132px minmax(0, 1fr) 216px; }
        .rlw-d-reader[data-chapter-layout="spread"].rlw-d-compact .rlw-d-grid { grid-template-columns:156px minmax(0, 1fr); max-width:940px; }
        .rlw-d-reader[data-chapter-layout="spread"].rlw-d-tight .rlw-d-grid { grid-template-columns:minmax(0, 1fr); max-width:780px; }
        .rlw-d-reader[data-chapter-layout="spread"] .rlw-d-evidence-inline { display:none; }
        .rlw-d-reader[data-chapter-layout="spread"].rlw-d-compact .rlw-reading .rlw-md .rlw-d-evidence-inline { display:block; margin:0 0 22px; padding:14px; }
        .rlw-d-reader[data-chapter-layout="spread"] .rlw-reading .rlw-md .rlw-question { position:relative; margin:0 0 16px; padding:12px 14px 12px 106px; border:0; border-radius:0; background:var(--d-ink); color:#eef2fb; font-size:13px; font-weight:400; line-height:1.7; box-shadow:none; }
        .rlw-d-reader[data-chapter-layout="spread"] .rlw-reading .rlw-md .rlw-question > strong:first-child { display:none; }
        .rlw-d-reader[data-chapter-layout="spread"] .rlw-reading .rlw-md .rlw-question::before { content:"Q"; position:absolute; left:16px; top:9px; color:var(--ch-electric); font-family:var(--d-sans); font-size:26px; font-weight:900; line-height:1; }
        .rlw-d-reader[data-chapter-layout="spread"] .rlw-reading .rlw-md .rlw-question::after { content:"本节问题"; position:absolute; left:18px; top:40px; color:var(--ch-sky); font-family:var(--d-mono); font-size:9.5px; font-weight:700; letter-spacing:.02em; }
        .rlw-d-reader[data-chapter-layout="spread"] .rlw-reading .rlw-md .rlw-question strong { color:#fff; }
        .rlw-d-reader[data-chapter-layout="spread"] .rlw-reading .rlw-md .rlw-question math,
        .rlw-d-reader[data-chapter-layout="spread"] .rlw-reading .rlw-md .rlw-question .rlw-mi { color:#eef2fb; }
        .rlw-d-reader[data-chapter-layout="spread"].rlw-d-tight .rlw-d-mast-questions { grid-template-columns:1fr; gap:10px; }
        .rlw-d-reader[data-chapter-layout="spread"].rlw-d-tight .rlw-d-mast-q { padding-left:0; padding-top:9px; border-left:0; border-top:1px solid rgba(255,255,255,.18); }
        .rlw-d-reader[data-chapter-layout="spread"].rlw-d-small .rlw-d-mast-questions { padding:14px 16px 16px; }
        .rlw-d-reader[data-chapter-layout="spread"].rlw-d-small .rlw-reading .rlw-md .rlw-question { padding-left:56px; }
        .rlw-d-reader[data-chapter-layout="spread"].rlw-d-small .rlw-reading .rlw-md .rlw-question::before { left:13px; }
        .rlw-d-reader[data-chapter-layout="spread"].rlw-d-small .rlw-reading .rlw-md .rlw-question::after { display:none; }

        /* 证据栏（章格 A） */
        .rlw-d-reader .rlw-d-evidence { padding:12px; border:2px solid var(--d-ink); border-radius:0; background:#fff; box-shadow:4px 4px 0 var(--d-blue); }
        .rlw-d-reader .rlw-d-evidence-head { display:flex; align-items:center; justify-content:space-between; margin-bottom:7px; padding-bottom:6px; border-bottom:2px solid var(--d-ink); color:var(--d-ink); font-family:var(--d-mono); font-size:9.5px; font-weight:700; letter-spacing:.05em; }
        .rlw-d-reader .rlw-d-evidence-head span:last-child { color:var(--d-muted); font-weight:400; }
        .rlw-d-reader .rlw-d-evidence-title { color:var(--d-ink); font-size:14px; font-weight:850; letter-spacing:-.02em; line-height:1.35; }
        .rlw-d-reader .rlw-d-evidence-items { margin-top:9px; }
        .rlw-d-reader .rlw-d-evidence-item { display:grid; grid-template-columns:26px minmax(0, 1fr); gap:8px; align-items:start; margin-top:9px; }
        .rlw-d-reader .rlw-d-evidence-key { display:grid; place-items:center; width:26px; height:26px; background:var(--d-ink); color:var(--ch-tint); font-family:"DejaVu Serif",Georgia,serif; font-size:15px; line-height:1; }
        .rlw-d-reader .rlw-d-evidence-item b { display:block; color:var(--d-ink); font-family:var(--d-sans); font-size:11.5px; font-weight:800; line-height:1.4; }
        .rlw-d-reader .rlw-d-evidence-item small { display:block; color:var(--d-muted); font-family:var(--d-mono); font-size:9.5px; line-height:1.6; }
        .rlw-d-reader .rlw-d-evidence-note { margin:10px 0 0; padding-top:8px; border-top:1px solid var(--d-hair); color:var(--d-muted); font-size:10.5px; line-height:1.65; }
        .rlw-d-reader .rlw-reading .rlw-md .rlw-d-evidence-inline .rlw-d-evidence-items { display:grid; grid-template-columns:repeat(2, minmax(0, 1fr)); gap:10px 14px; }
        .rlw-d-reader .rlw-reading .rlw-md .rlw-d-evidence-inline .rlw-d-evidence-item { margin-top:0; }
        .rlw-d-reader .rlw-reading .rlw-md .rlw-d-evidence-inline .rlw-d-evidence-note { margin:10px 0 0; padding-top:8px; border-top:1px solid var(--d-hair); color:var(--d-muted); font-size:10.5px; line-height:1.65; }
        .rlw-d-reader .rlw-reading .rlw-md .rlw-d-evidence-inline { box-shadow:4px 4px 0 var(--d-blue); }

        /* ============================================================
           知识树：焦点图 + 检查卡 + 待确认（docs/design/20）
           视觉沿用阅读页的「黑场 + 电光蓝」，树页里黑场只给图，检查卡仍是白纸。
           ============================================================ */
        .rlw-tree-view {
          --tr-ink:#0f1115; --tr-paper:#ffffff; --tr-paper-2:#f4f6fb; --tr-line:#e4e7ee;
          --tr-blue:#3562d8; --tr-blue-deep:#2c50bb; --tr-electric:#5f85ff; --tr-sky:#a9c2ff; --tr-tint:#dbe7ff;
          --tr-red:#c2412f; --tr-sans:-apple-system,BlinkMacSystemFont,"Segoe UI","PingFang SC","Hiragino Sans GB","Microsoft YaHei","Helvetica Neue",Helvetica,Arial,sans-serif;
          --tr-mono:"DejaVu Sans Mono",ui-monospace,"SF Mono",Menlo,Consolas,monospace;
          flex:1; min-width:0; min-height:0;
        }
        .rlw-tree-view .rlw-tree-main {
          width:100%; max-width:none; margin:0; padding:24px 26px 80px;
          background:#ffffff; color:var(--tr-ink);
          font-family:var(--tr-sans);
          display:flex; flex-direction:column; gap:18px;
        }
        .rlw-tree-view .rlw-tree-kicker { display:inline-block; color:var(--tr-blue); font-family:var(--tr-mono); font-size:9.5px; letter-spacing:.1em; text-transform:uppercase; }
        .rlw-tree-view .rlw-tree-hero {
          display:grid; grid-template-columns:minmax(0,1fr) auto; gap:24px; align-items:end;
          padding:24px 26px 22px; border:2px solid var(--tr-ink); background:var(--tr-ink); color:#fff;
          box-shadow:8px 8px 0 var(--tr-tint);
        }
        .rlw-tree-view .rlw-tree-hero .rlw-tree-kicker { color:var(--tr-sky); }
        .rlw-tree-view .rlw-tree-hero h1 { margin:8px 0 8px; font-family:var(--tr-sans); font-size:34px; line-height:1.15; font-weight:900; letter-spacing:-.02em; color:#fff; }
        .rlw-tree-view .rlw-tree-lede { margin:0; max-width:62ch; color:#c9d3e4; font-size:13px; line-height:1.75; }
        .rlw-tree-view .rlw-tree-stats { display:flex; flex-wrap:wrap; gap:8px; margin-top:16px; }
        .rlw-tree-view .rlw-tree-stat { display:inline-flex; align-items:baseline; gap:6px; padding:6px 10px; border:1.5px solid #3a465c; background:#151a23; color:#fff; }
        .rlw-tree-view .rlw-tree-stat b { font-family:var(--tr-mono); font-size:16px; color:var(--tr-electric); }
        .rlw-tree-view .rlw-tree-stat small { font-size:10.5px; color:#aab4c7; }
        .rlw-tree-view .rlw-tree-stat.is-hot { border-color:var(--tr-electric); background:#1a2742; }
        .rlw-tree-view .rlw-tree-hero-side { display:flex; flex-direction:column; align-items:flex-end; gap:10px; }
        .rlw-tree-view .rlw-tree-progress-card { min-width:170px; padding:12px 14px; border:1.5px solid #3a465c; background:#151a23; }
        .rlw-tree-view .rlw-tree-progress-card b { display:block; margin:4px 0 2px; font-family:var(--tr-mono); font-size:20px; color:#fff; }
        .rlw-tree-view .rlw-tree-progress-card p { margin:0; color:#9aa6ba; font-size:10.5px; line-height:1.55; }
        .rlw-tree-view .rlw-tree-hero-side .rlw-tree-btn { border-color:#fff; background:#fff; color:var(--tr-ink); box-shadow:3px 3px 0 var(--tr-electric); }
        .rlw-tree-view .rlw-tree-hero-side .rlw-tree-btn:hover { background:var(--tr-tint); }

        .rlw-tree-view .rlw-tree-btn {
          display:inline-flex; align-items:center; justify-content:center; gap:5px;
          min-height:30px; padding:0 11px; border:1.5px solid var(--tr-ink); border-radius:0;
          background:#fff; color:var(--tr-ink); font:700 11.5px/1.2 var(--tr-sans);
          box-shadow:2px 2px 0 var(--tr-ink); cursor:pointer; white-space:nowrap;
          transition:transform .1s ease, box-shadow .1s ease, background .12s ease;
        }
        .rlw-tree-view .rlw-tree-btn:hover { background:var(--tr-tint); }
        .rlw-tree-view .rlw-tree-btn:active { transform:translate(2px, 2px); box-shadow:none; }
        .rlw-tree-view .rlw-tree-btn:disabled { opacity:.45; cursor:default; transform:none; box-shadow:none; }
        .rlw-tree-view .rlw-tree-btn.primary { border-color:var(--tr-blue); background:var(--tr-blue); color:#fff; box-shadow:2px 2px 0 var(--tr-ink); }
        .rlw-tree-view .rlw-tree-btn.primary:hover { background:var(--tr-blue-deep); }
        .rlw-tree-view .rlw-tree-btn.subtle-danger { color:var(--tr-red); border-color:var(--tr-red); box-shadow:2px 2px 0 rgba(194,65,47,.25); }
        .rlw-tree-view .rlw-tree-link {
          border:0; background:none; padding:0; color:var(--tr-blue); font:700 11px/1.4 var(--tr-sans);
          text-decoration:underline; text-underline-offset:3px; cursor:pointer;
        }
        .rlw-tree-view .rlw-tree-muted { margin:4px 0; color:#6a6f78; font-size:11px; line-height:1.65; }

        .rlw-tree-view .rlw-tree-section-head { display:flex; align-items:flex-start; justify-content:space-between; gap:16px; }
        .rlw-tree-view .rlw-tree-section-head h2 { margin:2px 0 4px; font-family:var(--tr-sans); font-size:20px; font-weight:850; line-height:1.3; color:var(--tr-ink); }
        .rlw-tree-view .rlw-tree-section-head p { margin:0; color:#6a6f78; font-size:11.5px; line-height:1.6; }

        .rlw-tree-view .rlw-tree-pending { padding:18px 20px; border:1.5px dashed var(--tr-blue); background:#fff; }
        .rlw-tree-view .rlw-tree-pending-list { display:flex; flex-direction:column; gap:12px; margin-top:14px; }
        .rlw-tree-view .rlw-tree-batch { border:1.5px solid var(--tr-ink); background:var(--tr-paper); }
        .rlw-tree-view .rlw-tree-batch-head { display:flex; align-items:center; justify-content:space-between; gap:12px; padding:10px 12px; border-bottom:1.5px solid var(--tr-ink); background:var(--tr-tint); }
        .rlw-tree-view .rlw-tree-batch-head b { display:block; font-size:12.5px; color:var(--tr-ink); }
        .rlw-tree-view .rlw-tree-batch-head span { display:block; margin-top:2px; color:#4a5568; font-size:10.5px; }
        .rlw-tree-view .rlw-tree-batch-items { display:grid; grid-template-columns:repeat(auto-fit, minmax(220px, 1fr)); gap:0; }
        .rlw-tree-view .rlw-tree-batch-item { display:flex; flex-direction:column; align-items:flex-start; gap:2px; padding:10px 12px; border:0; border-right:1px dashed var(--tr-line); border-bottom:1px dashed var(--tr-line); background:transparent; color:var(--tr-ink); text-align:left; cursor:pointer; }
        .rlw-tree-view .rlw-tree-batch-item:hover { background:var(--tr-tint); }
        .rlw-tree-view .rlw-tree-batch-item b { font-size:12px; line-height:1.45; }
        .rlw-tree-view .rlw-tree-batch-item small { color:#6a6f78; font-size:10.5px; line-height:1.55; }

        .rlw-tree-view .rlw-tree-chapters { padding:16px 18px; border:1.5px solid var(--tr-line); background:#fff; }
        .rlw-tree-view .rlw-tree-chapter-list { display:flex; flex-direction:column; margin-top:10px; }
        .rlw-tree-view .rlw-tree-chapter-row { display:flex; align-items:center; gap:12px; padding:10px 2px; border-top:1px solid var(--tr-line); }
        .rlw-tree-view .rlw-tree-chapter-row:first-child { border-top:0; }
        .rlw-tree-view .rlw-tree-chapter-row.is-error .rlw-tree-chapter-copy span { color:var(--tr-red); }
        .rlw-tree-view .rlw-tree-chapter-no { flex:0 0 52px; color:var(--tr-blue); font-family:var(--tr-mono); font-size:10px; font-weight:700; letter-spacing:.04em; }
        .rlw-tree-view .rlw-tree-chapter-copy { flex:1; min-width:0; display:flex; flex-direction:column; gap:2px; }
        .rlw-tree-view .rlw-tree-chapter-copy b { font-size:12.5px; font-weight:700; line-height:1.45; }
        .rlw-tree-view .rlw-tree-chapter-copy span { color:#6a6f78; font-size:10.5px; }

        .rlw-tree-view .rlw-tree-toolbar { display:flex; flex-wrap:wrap; align-items:flex-end; gap:10px 14px; padding:12px 14px; border:1.5px solid var(--tr-ink); background:#fff; }
        .rlw-tree-view .rlw-tree-field { display:flex; flex-direction:column; gap:4px; font-size:10px; color:#6a6f78; }
        .rlw-tree-view .rlw-tree-field select { height:30px; padding:0 26px 0 8px; border:1.5px solid var(--tr-ink); border-radius:0; background:#fff; color:var(--tr-ink); font:600 11.5px var(--tr-sans); }
        .rlw-tree-view .rlw-tree-check { display:inline-flex; align-items:center; gap:6px; height:30px; color:var(--tr-ink); font-size:11.5px; cursor:pointer; }
        .rlw-tree-view .rlw-tree-check input { accent-color:var(--tr-blue); }
        .rlw-tree-view .rlw-tree-toolbar-spacer { flex:1; }

        .rlw-tree-view .rlw-tree-layout { display:grid; grid-template-columns:190px minmax(0,1fr) 320px; gap:16px; align-items:start; }
        .rlw-tree-view .rlw-tree-index { border:1.5px solid var(--tr-ink); background:#fff; max-height:680px; display:flex; flex-direction:column; }
        .rlw-tree-view .rlw-tree-index-head { display:flex; align-items:center; justify-content:space-between; padding:10px 10px 8px; border-bottom:1.5px solid var(--tr-ink); font-family:var(--tr-mono); font-size:10px; color:var(--tr-ink); }
        .rlw-tree-view .rlw-tree-index-head b { color:var(--tr-blue); }
        .rlw-tree-view .rlw-tree-search { width:calc(100% - 16px); height:30px; margin:8px; padding:0 8px; border:1.5px solid var(--tr-line); border-radius:0; background:var(--tr-paper); color:var(--tr-ink); font-size:11px; }
        .rlw-tree-view .rlw-tree-index-list { overflow:auto; padding:0 4px 6px; display:flex; flex-direction:column; gap:1px; }
        .rlw-tree-view .rlw-tree-index-item { display:flex; align-items:center; gap:6px; padding:7px 6px; border:0; border-left:3px solid transparent; background:none; color:var(--tr-ink); text-align:left; cursor:pointer; }
        .rlw-tree-view .rlw-tree-index-item:hover { background:var(--tr-tint); }
        .rlw-tree-view .rlw-tree-index-item.is-on { border-left-color:var(--tr-blue); background:var(--tr-tint); }
        .rlw-tree-view .rlw-tree-index-title { flex:1; min-width:0; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; font-size:11.5px; font-weight:600; }
        .rlw-tree-view .rlw-tree-index-item small { flex:0 0 auto; color:#8a8f98; font-size:9px; }
        .rlw-tree-view .rlw-tree-dot { width:7px; height:7px; flex:0 0 7px; border-radius:50%; background:var(--tr-blue); }
        .rlw-tree-view .rlw-tree-dot.is-paper { background:#414b5e; }
        .rlw-tree-view .rlw-tree-dot.is-proposed { background:#fff; border:1.5px dashed var(--tr-blue); }
        .rlw-tree-view .rlw-tree-dot.is-weak { background:var(--tr-red); }

        .rlw-tree-view .rlw-tree-graph-panel { min-width:0; border:1.5px solid var(--tr-ink); background:#fff; }
        .rlw-tree-view .rlw-tree-graph-head { display:flex; align-items:flex-start; justify-content:space-between; gap:12px; padding:12px 14px; border-bottom:1.5px solid var(--tr-ink); background:#fff; }
        .rlw-tree-view .rlw-tree-graph-head h2 { margin:2px 0 3px; font-size:18px; font-weight:850; line-height:1.3; color:var(--tr-ink); }
        .rlw-tree-view .rlw-tree-graph-head p { margin:0; color:#6a6f78; font-size:10.5px; line-height:1.55; }
        .rlw-tree-view .rlw-tree-canvas {
          position:relative; height:560px; overflow:hidden;
          background-color:#0b0e14;
          background-image:linear-gradient(rgba(95,133,255,.08) 1px, transparent 1px), linear-gradient(90deg, rgba(95,133,255,.08) 1px, transparent 1px);
          background-size:32px 32px;
        }
        .rlw-tree-view .rlw-tree-canvas::after { display:none; }
        .rlw-tree-view .rlw-tree-lines { position:absolute; inset:0; width:100%; height:100%; }
        .rlw-tree-view .rlw-tree-line { stroke:#5f85ff; stroke-width:1.4; opacity:.75; }
        .rlw-tree-view .rlw-tree-line.is-proposed { stroke:#a9c2ff; stroke-dasharray:5 5; opacity:.85; }
        .rlw-tree-view .rlw-tree-line.is-weak { stroke:#ff7a66; }
        .rlw-tree-view .rlw-tree-line.is-selected { stroke:#fff; stroke-width:2.4; opacity:1; }
        .rlw-tree-view .rlw-tree-node {
          position:absolute; z-index:2; transform:translate(-50%, -50%);
          width:142px; min-height:44px; padding:7px 9px; display:flex; flex-direction:column; gap:2px;
          border:1.5px solid var(--tr-ink); border-radius:0; background:#fff; color:var(--tr-ink);
          text-align:left; cursor:pointer; box-shadow:3px 3px 0 rgba(95,133,255,.75);
          transition:transform .12s ease, box-shadow .12s ease, background .12s ease;
        }
        .rlw-tree-view .rlw-tree-node:hover { transform:translate(-50%, -50%) translateY(-2px); background:#f2f6ff; }
        .rlw-tree-view .rlw-tree-node.is-paper { background:#f4f6fb; box-shadow:3px 3px 0 rgba(95,133,255,.45); }
        .rlw-tree-view .rlw-tree-node.is-proposed { border-style:dashed; background:#eef3ff; }
        .rlw-tree-view .rlw-tree-node.is-focus { border-color:#fff; background:var(--tr-electric); color:#fff; box-shadow:0 0 0 3px var(--tr-ink), 0 0 0 5px var(--tr-electric), 5px 5px 0 rgba(169,194,255,.6); z-index:4; }
        .rlw-tree-view .rlw-tree-node.is-focus .rlw-tree-node-kind { color:#dbe7ff; }
        .rlw-tree-view .rlw-tree-node.is-selected { outline:2px solid #fff; outline-offset:3px; }
        .rlw-tree-view .rlw-tree-node.is-weak { border-color:#ff8a75; }
        .rlw-tree-view .rlw-tree-node-kind { color:#4a5b80; font-family:var(--tr-mono); font-size:8.5px; letter-spacing:.02em; }
        .rlw-tree-view .rlw-tree-node b { overflow:hidden; display:-webkit-box; -webkit-line-clamp:2; -webkit-box-orient:vertical; font-size:11.5px; line-height:1.35; font-weight:750; }
        .rlw-tree-view .rlw-tree-edge-label {
          position:absolute; z-index:3; transform:translate(-50%, -50%);
          padding:2px 6px; border:1px solid #5f85ff; border-radius:0; background:#0b0e14; color:#dbe7ff;
          font-family:var(--tr-mono); font-size:9px; line-height:1.3; cursor:pointer; opacity:.9;
        }
        .rlw-tree-view .rlw-tree-edge-label:hover, .rlw-tree-view .rlw-tree-edge-label.is-on { background:var(--tr-electric); color:#fff; border-color:#fff; opacity:1; }
        .rlw-tree-view .rlw-tree-edge-label.is-proposed { border-style:dashed; }
        .rlw-tree-view .rlw-tree-legend { display:flex; flex-wrap:wrap; gap:6px 14px; padding:9px 12px; border-top:1.5px solid var(--tr-ink); background:var(--tr-paper-2); color:#5a6068; font-size:10px; }
        .rlw-tree-view .rlw-tree-graph-empty { padding:54px 24px; text-align:center; background:#0b0e14; color:#fff; }
        .rlw-tree-view .rlw-tree-empty-mark { display:inline-grid; place-items:center; width:54px; height:54px; border:1.5px solid var(--tr-electric); color:var(--tr-electric); transform:rotate(-4deg); }
        .rlw-tree-view .rlw-tree-graph-empty h3 { margin:14px 0 6px; font-size:18px; color:#fff; }
        .rlw-tree-view .rlw-tree-graph-empty p { margin:0 auto 16px; max-width:46ch; color:#aab4c7; font-size:11.5px; line-height:1.7; }
        .rlw-tree-view .rlw-tree-graph-empty .rlw-tree-btn { border-color:#fff; background:#fff; color:var(--tr-ink); }

        .rlw-tree-view .rlw-tree-inspector { min-width:0; position:sticky; top:12px; }
        .rlw-tree-view .rlw-tree-card { border:1.5px solid var(--tr-ink); background:#fff; color:var(--tr-ink); box-shadow:4px 4px 0 var(--tr-tint); padding:14px; }
        .rlw-tree-view .rlw-tree-card-empty { padding:20px 16px; }
        .rlw-tree-view .rlw-tree-card-empty h2 { margin:6px 0 6px; font-size:18px; }
        .rlw-tree-view .rlw-tree-card-empty p { margin:0; color:#6a6f78; font-size:11.5px; line-height:1.7; }
        .rlw-tree-view .rlw-tree-card-top { display:flex; align-items:center; justify-content:space-between; gap:8px; }
        .rlw-tree-view .rlw-tree-kind { color:var(--tr-blue); font-family:var(--tr-mono); font-size:9px; letter-spacing:.05em; }
        .rlw-tree-view .rlw-tree-iconclose { width:24px; height:24px; display:inline-grid; place-items:center; border:1.5px solid var(--tr-ink); background:#fff; color:var(--tr-ink); cursor:pointer; }
        .rlw-tree-view .rlw-tree-card h2 { margin:6px 0 8px; font-family:var(--tr-sans); font-size:22px; line-height:1.25; font-weight:900; letter-spacing:-.01em; }
        .rlw-tree-view .rlw-tree-def p { margin:0 0 4px; font-size:12.5px; line-height:1.7; color:#2c3037; }
        .rlw-tree-view .rlw-tree-def-input { width:100%; min-height:64px; padding:8px; border:1.5px solid var(--tr-ink); border-radius:0; background:var(--tr-paper); color:var(--tr-ink); font:12px/1.6 var(--tr-sans); resize:vertical; }
        .rlw-tree-view .rlw-tree-inline-actions { display:flex; flex-wrap:wrap; align-items:center; gap:7px; margin-top:8px; }
        .rlw-tree-view .rlw-tree-aliases { display:flex; flex-wrap:wrap; gap:5px; margin:2px 0 4px; }
        .rlw-tree-view .rlw-tree-aliases span { padding:2px 6px; border:1px solid var(--tr-line); background:var(--tr-paper-2); color:#5a6068; font-size:10px; }
        .rlw-tree-view .rlw-tree-paper-meta p { margin:0; color:#5a6068; font-size:11px; line-height:1.65; }
        .rlw-tree-view .rlw-tree-paper-meta a.rlw-tree-btn { text-decoration:none; }
        .rlw-tree-view .rlw-tree-proposal { margin-top:10px; padding:10px; border:1.5px dashed var(--tr-blue); background:#f3f7ff; }
        .rlw-tree-view .rlw-tree-proposal .rlw-tree-inline-actions { margin-top:0; }
        .rlw-tree-view .rlw-tree-merge { display:flex; gap:6px; margin-top:8px; }
        .rlw-tree-view .rlw-tree-merge select { flex:1; min-width:0; height:30px; border:1.5px solid var(--tr-ink); border-radius:0; background:#fff; color:var(--tr-ink); font:11px var(--tr-sans); }
        .rlw-tree-view .rlw-tree-card-section { margin-top:14px; padding-top:12px; border-top:1px dashed var(--tr-line); }
        .rlw-tree-view .rlw-tree-card-section h3 { display:flex; align-items:baseline; justify-content:space-between; margin:0 0 7px; font-size:11.5px; font-weight:800; color:var(--tr-ink); }
        .rlw-tree-view .rlw-tree-card-section h3 em { font-style:normal; font-family:var(--tr-mono); font-size:10px; color:var(--tr-blue); }
        .rlw-tree-view .rlw-tree-source { width:100%; display:flex; flex-direction:column; gap:2px; margin-bottom:6px; padding:8px 9px; border:1px solid var(--tr-line); border-left:3px solid var(--tr-blue); background:var(--tr-paper); color:var(--tr-ink); text-align:left; cursor:pointer; }
        .rlw-tree-view .rlw-tree-source:hover { background:var(--tr-tint); }
        .rlw-tree-view .rlw-tree-source.is-stale { border-left-color:#c2412f; background:#fff4f0; }
        .rlw-tree-view .rlw-tree-source-meta { color:#6a6f78; font-family:var(--tr-mono); font-size:8.5px; }
        .rlw-tree-view .rlw-tree-source-quote { font-size:11px; line-height:1.6; color:#2c3037; }
        .rlw-tree-view .rlw-tree-edge-group { margin-bottom:8px; }
        .rlw-tree-view .rlw-tree-edge-type { display:inline-block; margin-bottom:4px; padding:2px 6px; background:var(--tr-ink); color:#fff; font-family:var(--tr-mono); font-size:8.5px; }
        .rlw-tree-view .rlw-tree-relation { width:100%; display:flex; flex-direction:column; gap:2px; margin-bottom:5px; padding:7px 8px; border:1px solid var(--tr-line); background:#fff; color:var(--tr-ink); text-align:left; cursor:pointer; }
        .rlw-tree-view .rlw-tree-relation:hover { background:var(--tr-tint); border-color:var(--tr-blue); }
        .rlw-tree-view .rlw-tree-relation b { font-size:11px; }
        .rlw-tree-view .rlw-tree-relation span { color:#5a6068; font-size:10.5px; line-height:1.55; }
        .rlw-tree-view .rlw-tree-relation.is-weak { border-left:3px solid var(--tr-red); }
        .rlw-tree-view .rlw-tree-endpoints { display:flex; flex-wrap:wrap; align-items:center; gap:6px; margin:0 0 8px; }
        .rlw-tree-view .rlw-tree-endpoint { padding:4px 8px; border:1.5px solid var(--tr-ink); background:#fff; color:var(--tr-ink); font:700 11px var(--tr-sans); cursor:pointer; }
        .rlw-tree-view .rlw-tree-endpoint:hover { background:var(--tr-tint); }
        .rlw-tree-view .rlw-tree-endpoint.is-proposed { border-style:dashed; background:#eef3ff; }
        .rlw-tree-view .rlw-tree-endpoints > span { color:var(--tr-blue); font-family:var(--tr-mono); }
        .rlw-tree-view .rlw-tree-note { margin:0 0 6px; padding:7px 9px; border-left:3px solid #d4b06a; background:#fffaf0; color:#3b3a36; font-size:11px; line-height:1.65; }
        .rlw-tree-view .rlw-tree-question { display:flex; flex-direction:column; gap:3px; margin-bottom:7px; }
        .rlw-tree-view .rlw-tree-question p { margin:0; font-size:11px; line-height:1.6; color:#2c3037; }
        .rlw-tree-view .rlw-tree-qstatus { align-self:flex-start; padding:1px 5px; border:1px solid var(--tr-line); color:#5a6068; font-family:var(--tr-mono); font-size:8px; }
        .rlw-tree-view .rlw-tree-qstatus.is-active { border-color:var(--tr-blue); color:var(--tr-blue); }
        .rlw-tree-view .rlw-tree-qstatus.is-pending { border-style:dashed; }
        .rlw-tree-view .rlw-tree-card-foot { margin-top:12px; padding-top:10px; border-top:1.5px solid var(--tr-ink); }

        .rlw-tree-view .rlw-tree-batch-item .rlw-tree-kind { color:var(--tr-blue); }

        /* 阅读页：树增长 / 失败提示 + 从树跳回原文时闪一下 */
        .rlw-reader-view .rlw-reader-banner { display:flex; align-items:center; gap:8px; }
        .rlw-reader-view .rlw-reader-banner.is-error { border-color:#c2412f; background:#fff4f0; color:#7a2418; }
        .rlw-reader-view .rlw-reader-banner-link { border:0; background:none; padding:0 2px; color:var(--d-primary); font:700 11px var(--d-sans); display:inline-flex; align-items:center; gap:3px; cursor:pointer; white-space:nowrap; margin-left:auto; }
        .rlw-reader-view .rlw-reader-banner-link:hover { text-decoration:underline; }
        .rlw-reading [data-block-id].is-tree-target { animation:rlw-tree-target 2s ease; }
        @keyframes rlw-tree-target {
          0% { background:rgba(53,98,216,.26); box-shadow:0 0 0 4px rgba(53,98,216,.28); }
          100% { background:transparent; box-shadow:0 0 0 4px rgba(53,98,216,0); }
        }

        /* 后台队列运行中时，阅读页按钮保持可读的忙状态 */
        .rlw-d-btn:disabled { opacity:.55; cursor:default; }
        .rlw-wiki-card.is-proposed { border-style:dashed; border-color:var(--tr-blue); }

        .rlw-tree-mode .rlw-map { display:none; }
        .rlw-tree-mode .rlw-map-scrim { display:none; }
        .rlw-tree-mode .rlw-head .rlw-map-toggle { display:none; }
        .rlw-compact .rlw-tree-view .rlw-tree-layout { grid-template-columns:minmax(0,1fr) 300px; }
        .rlw-compact .rlw-tree-view .rlw-tree-index { display:none; }
        .rlw-tree-view .rlw-tree-graph-tools { display:flex; flex-wrap:wrap; align-items:center; justify-content:flex-end; gap:6px; }
        .rlw-tree-view .rlw-tree-focus-select { display:none; max-width:220px; height:30px; padding:0 8px; border:1.5px solid var(--tr-ink); border-radius:0; background:#fff; color:var(--tr-ink); font:600 11px var(--tr-sans); }
        .rlw-compact .rlw-tree-view .rlw-tree-focus-select, .rlw-narrow .rlw-tree-view .rlw-tree-focus-select { display:block; }
        .rlw-tree-view .rlw-tree-canvas-hint { position:absolute; left:50%; bottom:12px; z-index:5; transform:translateX(-50%); max-width:80%; padding:5px 9px; border:1px solid var(--tr-electric); background:#0b0e14; color:#dbe7ff; font:10.5px/1.5 var(--tr-sans); text-align:center; }
        .rlw-compact .rlw-tree-view .rlw-tree-canvas { height:500px; }
        .rlw-narrow .rlw-tree-view .rlw-tree-main { padding:16px 14px 70px; gap:14px; }
        .rlw-narrow .rlw-tree-view .rlw-tree-hero { grid-template-columns:1fr; padding:18px 16px; box-shadow:5px 5px 0 var(--tr-tint); }
        .rlw-narrow .rlw-tree-view .rlw-tree-hero h1 { font-size:27px; }
        .rlw-narrow .rlw-tree-view .rlw-tree-hero-side { align-items:flex-start; }
        .rlw-narrow .rlw-tree-view .rlw-tree-layout { grid-template-columns:1fr; }
        .rlw-narrow .rlw-tree-view .rlw-tree-inspector { position:static; }
        .rlw-narrow .rlw-tree-view .rlw-tree-canvas { height:470px; }
        .rlw-narrow .rlw-tree-view .rlw-tree-node { width:118px; padding:6px 7px; }
        .rlw-narrow .rlw-tree-view .rlw-tree-node b { font-size:10.5px; }
        .rlw-narrow .rlw-tree-view .rlw-tree-batch-head { flex-direction:column; align-items:flex-start; }
        .rlw-narrow .rlw-tree-view .rlw-tree-chapter-row { flex-wrap:wrap; }
        .rlw-narrow .rlw-tree-view .rlw-tree-chapter-copy { flex-basis:calc(100% - 70px); }
        @media (max-width: 1180px) {
          .rlw-tree-view .rlw-tree-layout { grid-template-columns:minmax(0,1fr) 300px; }
          .rlw-tree-view .rlw-tree-index { display:none; }
          .rlw-tree-view .rlw-tree-focus-select { display:block; }
        }
        @media (max-width: 820px) {
          .rlw-tree-view .rlw-tree-main { padding:16px 14px 70px; gap:14px; }
          .rlw-tree-view .rlw-tree-hero { grid-template-columns:1fr; padding:18px 16px; box-shadow:5px 5px 0 var(--tr-tint); }
          .rlw-tree-view .rlw-tree-hero h1 { font-size:27px; }
          .rlw-tree-view .rlw-tree-hero-side { align-items:flex-start; }
          .rlw-tree-view .rlw-tree-layout { grid-template-columns:1fr; }
          .rlw-tree-view .rlw-tree-inspector { position:static; }
          .rlw-tree-view .rlw-tree-canvas { height:480px; }
          .rlw-tree-view .rlw-tree-node { width:118px; padding:6px 7px; }
          .rlw-tree-view .rlw-tree-node b { font-size:10.5px; }
          .rlw-tree-view .rlw-tree-batch-head { flex-direction:column; align-items:flex-start; }
          .rlw-tree-view .rlw-tree-chapter-row { flex-wrap:wrap; }
          .rlw-tree-view .rlw-tree-chapter-copy { flex-basis:calc(100% - 70px); }
        }
        @media (max-width: 520px) {
          .rlw-tree-view .rlw-tree-canvas { height:430px; }
          .rlw-tree-view .rlw-tree-node { width:100px; }
          .rlw-tree-view .rlw-tree-node-kind { font-size:7.5px; }
          .rlw-tree-view .rlw-tree-stats { gap:5px; }
        }

        /* ── 顶栏：首页 / 知识树的 D 主题（阅读页已有自己的 D 顶栏）──────── */
        .rlw-head.rlw-d-header {
          --d-ink:#0f1115; --d-body:#2c3037; --d-muted:#5f6673; --d-faint:#6c737f;
          --d-line:#0f1115; --d-hair:#e4e7ee; --d-paper:#fff; --d-tint:#dbe7ff; --d-marker:#c9dcff;
          --d-primary:#3562d8; --d-primary-deep:#2c50bb; --d-blue:#4176e6; --d-electric:#5f85ff; --d-sky:#a9c2ff;
          --d-sans:-apple-system,BlinkMacSystemFont,"Segoe UI","PingFang SC","Hiragino Sans GB","Microsoft YaHei","Helvetica Neue",Helvetica,Arial,sans-serif;
          --d-mono:"DejaVu Sans Mono",ui-monospace,"SF Mono",Menlo,Consolas,monospace;
          height:58px; flex:0 0 58px; gap:20px; padding:0 22px;
          border-bottom:2px solid var(--d-ink); background:#fff; color:var(--d-ink);
          box-shadow:none; backdrop-filter:none; -webkit-backdrop-filter:none; font-family:var(--d-sans);
        }
        .rlw-d-header .rlw-brand { gap:9px; color:var(--d-ink); }
        .rlw-d-header .rlw-logo { width:29px; height:29px; flex:0 0 29px; border:0; border-radius:0; clip-path:none; background:var(--d-ink); color:var(--d-tint); box-shadow:none; filter:none; }
        .rlw-d-header .rlw-logo::after { display:none; }
        .rlw-d-header .rlw-logo svg { width:17px; height:17px; }
        .rlw-d-header .rlw-brand-text { gap:1px; }
        .rlw-d-header .rlw-brand-text b { font-size:12.5px; font-weight:800; letter-spacing:.01em; color:var(--d-ink); }
        .rlw-d-header .rlw-brand-text small { display:block; font-family:var(--d-mono); font-size:9.5px; letter-spacing:.06em; color:var(--d-muted); }
        .rlw-d-header .rlw-tabs { display:flex; align-items:center; gap:7px; height:auto; padding:0; border:0; border-radius:0; background:none; }
        .rlw-d-header .rlw-tab { position:relative; height:30px; padding:0 10px; display:inline-flex; align-items:center; gap:5px; border:1.5px solid var(--d-ink); border-radius:0; background:#fff; color:var(--d-ink); font-size:12px; font-weight:700; box-shadow:2px 2px 0 var(--d-ink); transition:background .1s ease, transform .1s ease, box-shadow .1s ease; }
        .rlw-d-header .rlw-tab span { display:inline; }
        .rlw-d-header .rlw-tab svg { display:none; }
        .rlw-d-header .rlw-tab:hover { background:#eef4ff; color:var(--d-ink); }
        .rlw-d-header .rlw-tab:active { transform:translate(2px,2px); box-shadow:0 0 0 var(--d-ink); }
        .rlw-d-header .rlw-tab.on { background:var(--d-ink); color:var(--d-tint); box-shadow:2px 2px 0 var(--d-tint); font-weight:700; }
        .rlw-d-header .rlw-tab.on::after { display:none; }
        .rlw-d-header .rlw-head-right { gap:7px; }
        .rlw-d-header .rlw-icon-btn { width:30px; height:30px; flex:0 0 30px; border:1.5px solid var(--d-ink); border-radius:0; background:#fff; color:var(--d-ink); transition:background .1s ease, transform .1s ease; }
        .rlw-d-header .rlw-icon-btn:hover { background:var(--d-tint); color:var(--d-ink); border-color:var(--d-ink); }
        .rlw-d-header .rlw-icon-btn:active { transform:translate(2px,2px); }
        .rlw-d-header .rlw-icon-btn svg { width:15px; height:15px; }
        .rlw-d-header .rlw-map-toggle { display:inline-flex; width:auto; flex:0 0 auto; padding:0 9px; gap:5px; }
        .rlw-d-header .rlw-map-toggle.is-open { background:var(--d-ink); color:#fff; border-color:var(--d-ink); box-shadow:2px 2px 0 var(--d-tint); }
        .rlw-d-header .rlw-map-toggle.is-open:hover { background:var(--d-primary-deep); color:#fff; border-color:var(--d-ink); }
        .rlw-d-header .rlw-map-toggle-label { display:inline; font-size:11px; font-weight:700; }
        .rlw-d-header .rlw-coin-chip { display:none; }
        .rlw-d-header .rlw-btn.review { height:30px; padding:0 7px 0 8px; border:1.5px solid var(--d-ink); border-radius:0; background:var(--d-primary); color:#fff; font-size:11.5px; font-weight:800; box-shadow:2px 2px 0 var(--d-ink); }
        .rlw-d-header .rlw-btn.review:hover { background:var(--d-primary-deep); color:#fff; border-color:var(--d-ink); }
        .rlw-d-header .rlw-btn.review:active { transform:translate(2px,2px); box-shadow:0 0 0 var(--d-ink); }
        .rlw-d-header .rlw-btn.review svg { width:14px; height:14px; }
        .rlw-d-header .rlw-due-badge { min-width:17px; height:17px; padding:0 3px; border-radius:0; background:#fff; color:var(--d-primary); font-family:var(--d-mono); font-size:9.5px; line-height:1; }
        .rlw-d-header .rlw-review-quiet { height:30px; border:1.5px solid var(--d-ink); border-radius:0; background:#fff; color:var(--d-ink); font-size:11.5px; font-weight:800; }
        .rlw-d-header .rlw-review-quiet:hover { background:var(--d-tint); border-color:var(--d-ink); color:var(--d-ink); }
        .rlw-d-header .rlw-review-quiet:active { transform:translate(2px,2px); }
        .rlw-d-header button:focus-visible { outline:2px solid var(--d-blue); outline-offset:2px; }
        .rlw-d-reader .rlw-logo { clip-path:none; }
        .rlw-narrow .rlw-d-header { gap:8px; padding:0 12px; }
        .rlw-narrow .rlw-d-header .rlw-brand-text small { display:none; }
        .rlw-narrow .rlw-d-header .rlw-tabs { gap:5px; }
        .rlw-narrow .rlw-d-header .rlw-tab { padding:0 8px; }
        .rlw-narrow .rlw-d-header .rlw-tab span { display:inline; }
        .rlw-narrow .rlw-d-header .rlw-tab:not(.on) { display:none; }
        .rlw-narrow .rlw-d-header .rlw-map-toggle-label { display:none; }
        .rlw-narrow .rlw-d-header .rlw-map-toggle { width:30px; padding:0; }
        .rlw-home-mode .rlw-pet { display:none; }

        /* ── 首页 · 远征航道：D 主题（docs/design/26、27）────────────────── */
        .rlw-rw {
          --rw-ink:#0f1115; --rw-body:#2c3037; --rw-muted:#5f6673; --rw-faint:#6c737f;
          --rw-line:#0f1115; --rw-hair:#e4e7ee; --rw-paper:#fff; --rw-tint:#dbe7ff; --rw-marker:#c9dcff;
          --rw-primary:#3562d8; --rw-primary-deep:#2c50bb; --rw-blue:#4176e6; --rw-electric:#5f85ff; --rw-sky:#a9c2ff;
          --rw-sans:-apple-system,BlinkMacSystemFont,"Segoe UI","PingFang SC","Hiragino Sans GB","Microsoft YaHei","Helvetica Neue",Helvetica,Arial,sans-serif;
          --rw-mono:"DejaVu Sans Mono",ui-monospace,"SF Mono",Menlo,Consolas,monospace;
          --sans:var(--rw-sans); --serif:var(--rw-sans); --mono:var(--rw-mono); --display:var(--rw-sans);
          --rw-ch-primary:#3562d8; --rw-ch-primary-deep:#2c50bb; --rw-ch-blue:#4176e6; --rw-ch-electric:#5f85ff; --rw-ch-sky:#a9c2ff; --rw-ch-tint:#dbe7ff; --rw-ch-marker:#c9dcff;
          position:relative; flex:1; min-height:0; height:100%; overflow:hidden; isolation:isolate;
          background:var(--rw-ink); color:#fff; font-family:var(--rw-sans); font-size:14px; line-height:1.5;
        }
        .rlw-rw *, .rlw-rw *::before, .rlw-rw *::after { box-sizing:border-box; }
        .rlw-rw button { font-family:inherit; -webkit-tap-highlight-color:transparent; }
        .rlw-rw kbd { margin:0 2px; padding:1px 4px; border:1px solid currentColor; border-radius:0; background:transparent; color:inherit; font-family:var(--rw-mono); font-size:9px; line-height:1.25; }
        .rlw-rw.is-list { display:flex; flex-direction:column; overflow:hidden; background:var(--rw-paper); color:var(--rw-ink); }

        .rlw-rw [data-rw-palette="blue"], .rlw-rw[data-rw-active="blue"] { --rw-rgb:95,133,255; --rw-ch-primary:#3562d8; --rw-ch-primary-deep:#2c50bb; --rw-ch-blue:#4176e6; --rw-ch-electric:#5f85ff; --rw-ch-sky:#a9c2ff; --rw-ch-tint:#dbe7ff; --rw-ch-marker:#c9dcff; }
        .rlw-rw [data-rw-palette="red"], .rlw-rw[data-rw-active="red"] { --rw-rgb:255,111,94; --rw-ch-primary:#c0392b; --rw-ch-primary-deep:#9f2b21; --rw-ch-blue:#e25647; --rw-ch-electric:#ff6f5e; --rw-ch-sky:#ffb4a8; --rw-ch-tint:#ffe0db; --rw-ch-marker:#ffc9c0; }
        .rlw-rw [data-rw-palette="green"], .rlw-rw[data-rw-active="green"] { --rw-rgb:99,226,155; --rw-ch-primary:#1f7a4c; --rw-ch-primary-deep:#155f3a; --rw-ch-blue:#2da468; --rw-ch-electric:#63e29b; --rw-ch-sky:#b4f4cd; --rw-ch-tint:#dbf6e6; --rw-ch-marker:#c6f1d7; }
        .rlw-rw [data-rw-palette="magenta"], .rlw-rw[data-rw-active="magenta"] { --rw-rgb:255,115,198; --rw-ch-primary:#b02a6b; --rw-ch-primary-deep:#8c2056; --rw-ch-blue:#d24a8d; --rw-ch-electric:#ff73c6; --rw-ch-sky:#ffbce2; --rw-ch-tint:#ffe0ef; --rw-ch-marker:#ffc9e4; }
        .rlw-rw [data-rw-palette="amber"], .rlw-rw[data-rw-active="amber"] { --rw-rgb:255,181,46; --rw-ch-primary:#a65a00; --rw-ch-primary-deep:#844700; --rw-ch-blue:#d17a1a; --rw-ch-electric:#ffb52e; --rw-ch-sky:#ffd79e; --rw-ch-tint:#ffe9cb; --rw-ch-marker:#ffd9a6; }
        .rlw-rw [data-rw-palette="violet"], .rlw-rw[data-rw-active="violet"] { --rw-rgb:183,156,255; --rw-ch-primary:#5a3fc0; --rw-ch-primary-deep:#4830a0; --rw-ch-blue:#7c5ee0; --rw-ch-electric:#b79cff; --rw-ch-sky:#d9ccff; --rw-ch-tint:#e8e0ff; --rw-ch-marker:#d8ccff; }

        .rlw-rw-scene { position:absolute; inset:0; z-index:1; overflow:hidden; background:var(--rw-ink); pointer-events:none; }
        .rlw-rw-canvas { position:absolute; inset:0; display:block; width:100%; height:100%; pointer-events:none; }
        .rlw-rw-card-layer { position:absolute; inset:0; overflow:hidden; pointer-events:none; }

        /* top-left HUD: type on the black cover */
        .rlw-rw-top { position:absolute; left:0; right:0; top:0; z-index:30; padding:18px 22px 0; pointer-events:none; }
        .rlw-rw-intro { display:flex; flex-direction:column; align-items:flex-start; gap:8px; min-width:0; max-width:480px; }
        .rlw-rw-kicker { display:inline-flex; align-items:center; gap:7px; color:var(--rw-sky); font-family:var(--rw-mono); font-size:9.5px; font-weight:700; letter-spacing:.08em; text-transform:uppercase; }
        .rlw-rw-kicker::before { content:""; width:18px; height:2px; flex:none; background:var(--rw-sky); }
        .rlw-rw-title { margin:0; color:#fff; font-family:var(--rw-sans); font-size:34px; font-weight:900; line-height:1.04; letter-spacing:-.04em; text-wrap:balance; }
        .rlw-rw-progress { width:min(340px,100%); display:flex; flex-direction:column; gap:6px; margin-top:2px; }
        .rlw-rw-progress-head { display:flex; justify-content:space-between; gap:12px; color:var(--rw-sky); font-family:var(--rw-mono); font-size:9px; letter-spacing:.05em; }
        .rlw-rw-progress-head b { color:#fff; font-weight:700; }
        .rlw-rw-progress-track { display:flex; gap:3px; height:8px; }
        .rlw-rw-progress-seg { flex:1; height:100%; background:rgba(255,255,255,.08); border:1px solid rgba(255,255,255,.42); }
        .rlw-rw-progress-seg.is-read { background:var(--rw-ch-electric); border-color:var(--rw-ch-electric); }
        .rlw-rw-progress-seg.is-active { outline:2px solid #fff; outline-offset:2px; }

        /* paper chapter card with black field mast */
        .rlw-rw-card { position:absolute; left:50%; top:47%; width:var(--rw-card-width, 900px); pointer-events:auto; cursor:pointer; transform:translate(-50%,-50%) scale(.001); transform-origin:center center; visibility:hidden; padding:0; border:2px solid var(--rw-ink); border-radius:0; background:#fff; box-shadow:7px 7px 0 var(--rw-ch-electric); filter:none; }
        .rlw-rw-card-inner { position:relative; display:flex; flex-direction:column; padding:0; background:#fff; color:var(--rw-ink); }
        .rlw-rw-card.is-static { position:relative; left:auto; top:auto; width:100%; max-width:940px; margin:0 auto; transform:none; visibility:visible; cursor:pointer; box-shadow:6px 6px 0 var(--rw-ch-electric); }
        .rlw-rw-card-mast { display:flex; flex-direction:column; gap:10px; padding:16px 20px 13px; background:var(--rw-ink); color:#fff; }
        .rlw-rw-card-mast-main { display:flex; align-items:flex-end; gap:14px; min-width:0; }
        .rlw-rw-card-no { flex:none; color:var(--rw-ch-electric); font-family:var(--rw-sans); font-size:70px; font-weight:900; line-height:.82; letter-spacing:-.08em; }
        .rlw-rw-card-mast-copy { display:flex; flex-direction:column; gap:6px; min-width:0; }
        .rlw-rw-card-kicker { color:var(--rw-ch-sky); font-family:var(--rw-mono); font-size:8.5px; font-weight:700; letter-spacing:.08em; text-transform:uppercase; }
        .rlw-rw-card-title { margin:0; color:#fff; font-family:var(--rw-sans); font-size:30px; font-weight:900; line-height:1.16; letter-spacing:-.035em; text-wrap:balance; word-break:keep-all; overflow-wrap:anywhere; display:-webkit-box; -webkit-line-clamp:3; -webkit-box-orient:vertical; overflow:hidden; }
        .rlw-rw-card-meta-row { display:flex; flex-wrap:wrap; align-items:center; gap:6px; }
        .rlw-rw-card-state, .rlw-rw-card-next { display:inline-flex; align-items:center; min-height:19px; padding:1px 6px; border:1.5px solid #fff; border-radius:0; background:#fff; color:var(--rw-ink); font-family:var(--rw-mono); font-size:8.5px; font-weight:700; letter-spacing:.03em; text-transform:uppercase; line-height:1.2; }
        .rlw-rw-card-state.is-read { border-color:var(--rw-ch-electric); background:var(--rw-ch-electric); color:var(--rw-ink); }
        .rlw-rw-card-next { border-color:var(--rw-sky); background:transparent; color:var(--rw-sky); }
        .rlw-rw-card-meta { margin-left:auto; color:var(--rw-sky); font-family:var(--rw-mono); font-size:8.5px; letter-spacing:.03em; white-space:nowrap; }
        .rlw-rw-card-body { display:flex; flex-direction:column; gap:12px; padding:16px 20px 16px; background:#fff; color:var(--rw-ink); border-top:4px solid var(--rw-ch-primary); }
        .rlw-rw-card-question { margin:0; padding:10px 12px; border:0; border-radius:0; background:var(--rw-ink); color:#fff; font-family:var(--rw-sans); font-size:14px; line-height:1.55; display:-webkit-box; -webkit-line-clamp:2; -webkit-box-orient:vertical; overflow:hidden; }
        .rlw-rw-card-question span { display:block; margin-bottom:3px; color:var(--rw-sky); font-family:var(--rw-mono); font-size:8.5px; font-weight:700; letter-spacing:.08em; text-transform:uppercase; }
        .rlw-rw-card-toc { display:flex; flex-direction:column; gap:5px; }
        .rlw-rw-card-toc-label { color:var(--rw-muted); font-family:var(--rw-mono); font-size:8.5px; letter-spacing:.05em; text-transform:uppercase; }
        .rlw-rw-card-toc-list { margin:0; padding:0; list-style:none; columns:2; column-gap:24px; }
        .rlw-rw-card-toc-list li { display:flex; align-items:baseline; gap:6px; min-width:0; padding:3px 0; break-inside:avoid; border-bottom:1px solid var(--rw-hair); }
        .rlw-rw-card-sec-no { flex:none; color:var(--rw-muted); font-family:var(--rw-mono); font-size:8.5px; letter-spacing:.02em; }
        .rlw-rw-card-sec-title { min-width:0; color:var(--rw-body); font-size:12px; line-height:1.45; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }
        .rlw-rw-card-foot { display:flex; align-items:center; justify-content:space-between; gap:12px; padding-top:10px; border-top:1.5px solid var(--rw-ink); }
        .rlw-rw-card-note { min-width:0; color:var(--rw-muted); font-size:10.5px; line-height:1.4; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }
        .rlw-rw-cta { flex:none; height:34px; display:inline-flex; align-items:center; gap:6px; padding:0 12px; border:1.5px solid var(--rw-ink); border-radius:0; background:#fff; color:var(--rw-ink); font-family:var(--rw-sans); font-size:11.5px; font-weight:800; letter-spacing:.01em; cursor:pointer; box-shadow:3px 3px 0 var(--rw-ink); transition:transform .1s ease, box-shadow .1s ease, background .12s ease; }
        .rlw-rw-cta:hover { background:var(--rw-tint); }
        .rlw-rw-cta:active { transform:translate(2px,2px); box-shadow:0 0 0 var(--rw-ink); }
        .rlw-rw-cta.is-ready { border-color:var(--rw-ink); background:var(--rw-primary); color:#fff; }
        .rlw-rw-cta.is-ready:hover { background:var(--rw-primary-deep); }
        .rlw-rw-cta kbd { border-color:rgba(255,255,255,.65); color:#fff; font-size:9px; padding:1px 4px; }
        .rlw-rw .rlw-rw-cta:focus-visible { outline:2px solid var(--rw-blue); outline-offset:2px; }

        /* bottom control bar: a white paper strip */
        .rlw-rw-bottom { position:absolute; left:0; right:0; bottom:0; z-index:30; display:flex; flex-direction:column; gap:6px; padding:9px 20px 10px; background:var(--rw-paper); color:var(--rw-ink); border-top:2px solid var(--rw-ink); pointer-events:none; }
        .rlw-rw-bottom > * { pointer-events:auto; }
        .rlw-rw-deck { display:flex; align-items:center; gap:14px; min-width:0; }
        .rlw-rw-phase { flex:none; display:flex; align-items:center; gap:7px; min-width:0; color:var(--rw-muted); font-family:var(--rw-mono); font-size:9.5px; letter-spacing:.03em; }
        .rlw-rw-phase-dot { flex:none; width:7px; height:7px; background:var(--rw-ch-primary); }
        .rlw-rw-phase-label { color:var(--rw-ink); font-weight:700; }
        .rlw-rw-phase-chapter { display:inline-flex; align-items:center; gap:7px; min-width:0; max-width:280px; color:var(--rw-body); font-family:var(--rw-sans); font-size:11px; font-weight:600; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }
        .rlw-rw-phase-chapter b { flex:none; color:var(--rw-ch-primary); font-family:var(--rw-mono); font-size:10px; }
        /* bottom route strip: the runway at thumbnail scale */
        .rlw-rw-rail { flex:1; min-width:0; display:flex; align-items:flex-end; gap:0; overflow-x:auto; padding:2px 0 0; scrollbar-width:none; }
        .rlw-rw-rail::-webkit-scrollbar { display:none; }
        .rlw-rw-rail-stop { position:relative; flex:1 1 0; min-width:28px; height:34px; display:flex; flex-direction:column; align-items:center; justify-content:flex-end; gap:2px; padding:0 2px; border:0; border-radius:0; background:transparent; color:var(--rw-muted); cursor:pointer; }
        .rlw-rw-rail-pin { position:relative; width:100%; height:18px; display:flex; align-items:center; justify-content:center; }
        .rlw-rw-rail-line { position:absolute; top:50%; left:0; right:0; height:2px; background:rgba(15,17,21,.22); transform:translateY(-50%); }
        .rlw-rw-rail-stop:first-child .rlw-rw-rail-line { left:50%; }
        .rlw-rw-rail-stop:last-child .rlw-rw-rail-line { right:50%; }
        .rlw-rw-rail-node { position:relative; z-index:1; width:8px; height:8px; border:1.5px solid var(--rw-ch-primary); background:#fff; transition:transform .12s ease; }
        .rlw-rw-rail-stop.is-read .rlw-rw-rail-node { background:var(--rw-ch-primary); }
        .rlw-rw-rail-stop.is-active .rlw-rw-rail-node { width:12px; height:12px; border:2px solid var(--rw-ink); background:var(--rw-ch-primary); box-shadow:0 0 0 2px #fff, 0 0 0 3px var(--rw-ink); }
        .rlw-rw-rail-stop.is-next:not(.is-active) .rlw-rw-rail-node { border-color:var(--rw-blue); box-shadow:0 0 0 2px #fff, 0 0 0 3px var(--rw-blue); }
        .rlw-rw-rail-no { color:var(--rw-muted); font-family:var(--rw-mono); font-size:8.5px; font-weight:700; line-height:1; letter-spacing:.02em; }
        .rlw-rw-rail-stop.is-read .rlw-rw-rail-no { color:var(--rw-ink); }
        .rlw-rw-rail-stop.is-active .rlw-rw-rail-no { color:var(--rw-ink); }
        .rlw-rw-rail-stop:hover .rlw-rw-rail-node { transform:scale(1.2); }
        .rlw-rw-rail-stop:active .rlw-rw-rail-node { transform:scale(.9); }
        .rlw-rw-hints { color:var(--rw-faint); font-family:var(--rw-mono); font-size:8.5px; line-height:1.5; letter-spacing:.02em; }
        .rlw-rw :is(.rlw-rw-rail-stop, .rlw-rw-chip):focus-visible { outline:2px solid var(--rw-blue); outline-offset:2px; }

        /* route map: the same runway, seen as a full-stage flight plan */
        .rlw-rw-plan { position:absolute; inset:0; z-index:41; display:flex; flex-direction:column; padding:22px 28px 18px; background:var(--rw-ink); color:#fff; overflow:hidden; animation:rlw-rw-plan-in .18s ease-out both; }
        .rlw-rw-plan::before { content:""; position:absolute; inset:0; pointer-events:none; background-image:linear-gradient(rgba(95,133,255,.10) 1px, transparent 1px), linear-gradient(90deg, rgba(95,133,255,.10) 1px, transparent 1px); background-size:48px 48px; opacity:.75; }
        .rlw-rw-plan > * { position:relative; z-index:1; }
        .rlw-rw-plan-head { flex:none; display:flex; align-items:flex-start; justify-content:space-between; gap:18px; padding-bottom:14px; border-bottom:2px solid rgba(255,255,255,.24); }
        .rlw-rw-plan-titleblock { min-width:0; }
        .rlw-rw-plan-kicker { display:block; color:var(--rw-sky); font-family:var(--rw-mono); font-size:9px; font-weight:700; letter-spacing:.09em; }
        .rlw-rw-plan-head h2 { margin:4px 0 0; color:#fff; font-size:32px; font-weight:900; line-height:1.05; letter-spacing:-.04em; }
        .rlw-rw-plan-summary { display:flex; flex-wrap:wrap; justify-content:flex-end; gap:8px 18px; margin-left:auto; padding-top:8px; color:#fff; font-family:var(--rw-mono); font-size:9.5px; letter-spacing:.04em; }
        .rlw-rw-plan-summary b { margin-right:4px; color:var(--rw-sky); font-weight:700; }
        .rlw-rw-plan-close { width:30px; height:30px; flex:none; display:grid; place-items:center; border:1.5px solid rgba(255,255,255,.65); border-radius:0; background:transparent; color:#fff; cursor:pointer; }
        .rlw-rw-plan-close:hover { background:#fff; color:var(--rw-ink); }
        .rlw-rw-plan-stage { min-height:0; flex:1; display:flex; flex-direction:column; padding:22px 0 18px; }
        .rlw-rw-plan-empty { margin:auto; color:#9aa8c6; font-family:var(--rw-mono); font-size:10px; }
        .rlw-rw-plan-route { display:flex; align-items:stretch; width:100%; flex:1; min-height:0; padding:0 6px; overflow:visible; }
        .rlw-rw-plan-stop { position:relative; flex:1 1 0; min-width:0; display:flex; flex-direction:column; align-items:center; justify-content:center; gap:7px; padding:0 6px 10px; border:0; border-radius:0; background:rgba(var(--rw-rgb),.06); color:var(--rw-sky); text-align:center; cursor:pointer; transition:background .12s ease; }
        .rlw-rw-plan-stop + .rlw-rw-plan-stop { border-left:1px solid rgba(169,194,255,.12); }
        .rlw-rw-plan-stop:hover { background:rgba(var(--rw-rgb),.13); }
        .rlw-rw-plan-stop-rail { position:relative; width:100%; height:16px; display:flex; align-items:center; justify-content:center; }
        .rlw-rw-plan-stop-line { position:absolute; top:50%; left:-6px; right:-6px; height:2px; background:rgba(169,194,255,.38); transform:translateY(-50%); }
        .rlw-rw-plan-stop:first-child .rlw-rw-plan-stop-line { left:50%; }
        .rlw-rw-plan-stop:last-child .rlw-rw-plan-stop-line { right:50%; }
        .rlw-rw-plan-stop-node { position:relative; z-index:1; width:13px; height:13px; border:2px solid var(--rw-ch-electric); background:var(--rw-ink); box-shadow:0 0 0 2px var(--rw-ink); }
        .rlw-rw-plan-stop.is-read .rlw-rw-plan-stop-node { background:var(--rw-ch-electric); }
        .rlw-rw-plan-stop.is-current .rlw-rw-plan-stop-node { width:18px; height:18px; border:2px solid var(--rw-ch-electric); background:#fff; box-shadow:0 0 0 3px var(--rw-ink), 0 0 0 4px var(--rw-sky); }
        .rlw-rw-plan-stop.is-focus .rlw-rw-plan-stop-node { box-shadow:0 0 0 2px var(--rw-ink), 0 0 0 4px rgba(169,194,255,.65); }
        .rlw-rw-plan-stop.is-current.is-focus .rlw-rw-plan-stop-node { box-shadow:0 0 0 3px var(--rw-ink), 0 0 0 5px #fff; }
        .rlw-rw-plan-stop-copy { display:flex; flex-direction:column; align-items:center; gap:3px; min-width:0; width:100%; }
        .rlw-rw-plan-stop-top { display:flex; align-items:baseline; justify-content:center; gap:5px; max-width:100%; }
        .rlw-rw-plan-stop-no { color:var(--rw-ch-electric); font-family:var(--rw-mono); font-size:46px; font-weight:800; line-height:1; letter-spacing:-.05em; }
        .rlw-rw-plan-stop.is-focus .rlw-rw-plan-stop-no { color:#fff; }
        .rlw-rw-plan-stop-tag { flex:none; color:var(--rw-sky); font-family:var(--rw-mono); font-size:8.5px; font-weight:700; letter-spacing:.03em; }
        .rlw-rw-plan-stop-tag.is-current { color:#fff; }
        .rlw-rw-plan-stop-name { display:-webkit-box; width:100%; max-width:14em; color:#9fb1d6; font-size:13px; line-height:1.35; text-align:center; -webkit-line-clamp:2; -webkit-box-orient:vertical; overflow:hidden; text-wrap:balance; }
        .rlw-rw-plan.is-dense .rlw-rw-plan-stop-no { font-size:22px; }
        .rlw-rw-plan.is-dense .rlw-rw-plan-stop-name { font-size:10.5px; }
        .rlw-rw-plan.is-dense .rlw-rw-plan-stop-tag { font-size:8.5px; }
        .rlw-rw-plan.is-dense .rlw-rw-plan-stop-node { width:11px; height:11px; }
        .rlw-rw-plan.is-dense .rlw-rw-plan-stop.is-current .rlw-rw-plan-stop-node { width:15px; height:15px; }
        .rlw-rw-plan-stop.is-focus .rlw-rw-plan-stop-name { color:#fff; }
        .rlw-rw-plan-stop.is-current .rlw-rw-plan-stop-name { color:#fff; font-weight:700; }
        .rlw-rw-plan-foot { flex:none; display:flex; align-items:flex-end; justify-content:space-between; gap:24px; padding-top:14px; border-top:2px solid rgba(255,255,255,.24); }
        .rlw-rw-plan-readout { min-width:0; display:flex; flex-direction:column; gap:4px; }
        .rlw-rw-plan-readout-kicker { color:var(--rw-sky); font-family:var(--rw-mono); font-size:9px; font-weight:700; letter-spacing:.05em; }
        .rlw-rw-plan-readout-title { display:-webkit-box; color:#fff; font-size:19px; font-weight:800; line-height:1.3; letter-spacing:-.01em; text-wrap:balance; -webkit-line-clamp:2; -webkit-box-orient:vertical; overflow:hidden; }
        .rlw-rw-plan.is-dense .rlw-rw-plan-readout-title { font-size:17px; }
        .rlw-rw-plan-readout-meta { color:#9aa8c6; font-family:var(--rw-mono); font-size:9px; }
        .rlw-rw-plan-side { flex:none; display:flex; flex-direction:column; align-items:flex-end; gap:8px; max-width:52%; }
        .rlw-rw-plan-legend { display:flex; align-items:center; gap:12px; color:#9aa8c6; font-family:var(--rw-mono); font-size:8.5px; }
        .rlw-rw-plan-legend span { display:inline-flex; align-items:center; gap:4px; }
        .rlw-rw-plan-legend i { display:inline-block; width:7px; height:7px; border:1.5px solid var(--rw-sky); }
        .rlw-rw-plan-legend i.is-read { background:var(--rw-sky); }
        .rlw-rw-plan-legend i.is-current { border-color:#fff; background:#fff; }
        .rlw-rw-plan-actions { display:flex; align-items:center; justify-content:flex-end; flex-wrap:wrap; gap:12px; }
        .rlw-rw-plan-hint { color:#8192b4; font-family:var(--rw-mono); font-size:8.5px; line-height:1.5; text-align:right; }
        .rlw-rw-plan-play { height:30px; flex:none; display:inline-flex; align-items:center; gap:6px; padding:0 10px; border:1px dashed rgba(169,194,255,.55); border-radius:0; background:transparent; color:var(--rw-sky); font-size:10.5px; font-weight:700; cursor:pointer; }
        .rlw-rw-plan-play:hover { border-style:solid; background:rgba(95,133,255,.16); color:#fff; }
        .rlw-rw-plan :is(.rlw-rw-plan-stop, .rlw-rw-plan-close, .rlw-rw-plan-play):focus-visible { outline:2px solid var(--rw-sky); outline-offset:2px; }

        .rlw-route-layer { position:absolute; inset:0; z-index:46; display:flex; }
        .rlw-route-layer > .rlw-rw { width:100%; height:100%; }
        .rlw.rlw-map-open .rlw-pet { display:none; }
        .rlw-rw-plan-stop.is-terminal { flex:0 0 88px; }
        .rlw-rw-plan-stop-terminal { display:grid; place-items:center; width:32px; height:32px; color:var(--rw-ch-electric); border:1.5px solid currentColor; }
        .rlw-rw-plan-stop.is-terminal.is-focus .rlw-rw-plan-stop-terminal,
        .rlw-rw-plan-stop.is-terminal.is-current .rlw-rw-plan-stop-terminal { color:#fff; border-color:#fff; }
        .rlw-rw-plan-stop-pet { position:absolute; left:50%; bottom:calc(50% + 13px); z-index:3; transform:translateX(-50%); pointer-events:none; }
        .rlw-rw-plan-stop-pet-inner { display:block; transform-origin:50% 90%; animation:rlw-plan-pet .62s .06s cubic-bezier(.34,1.56,.64,1) both; }
        .rlw-rw-plan-readout-coins { display:inline-flex; align-items:center; gap:3px; color:#9aa8c6; font-family:var(--rw-mono); font-size:8.5px; line-height:1; }
        .rlw-rw-plan.is-dense .rlw-rw-plan-stop.is-terminal { flex-basis:72px; }
        .rlw-rw-plan.is-dense .rlw-rw-plan-stop-terminal { width:24px; height:24px; }
        .rlw-rw-plan.is-stacked .rlw-rw-plan-stop-pet { display:none; }
        .rlw-rw-plan.is-stacked .rlw-rw-plan-stop.is-terminal { flex:none; }
        @keyframes rlw-plan-pet { 0% { transform:translateY(0) scale(1); } 35% { transform:translateY(-8px) scale(1.02,.98); } 60% { transform:translateY(-3px) scale(.99,1.01); } 100% { transform:translateY(0) scale(1); } }

        .rlw-rw.is-tight .rlw-rw-plan { padding:18px 20px 14px; }
        .rlw-rw.is-tight .rlw-rw-plan-head h2 { font-size:28px; }
        .rlw-rw.is-tight .rlw-rw-plan-stop-name { font-size:10.5px; }
        .rlw-rw.is-tight .rlw-rw-plan-side { max-width:58%; }

        /* list mode: black cover header + white paper cards */
        .rlw-rw.is-list .rlw-rw-top { position:relative; padding:20px 24px 16px; background:var(--rw-ink); color:#fff; }
        .rlw-rw.is-list .rlw-rw-intro { max-width:none; }
        .rlw-rw.is-list .rlw-rw-progress { width:min(400px,100%); }
        .rlw-rw.is-list .rlw-rw-list { flex:1; min-height:0; overflow-y:auto; scrollbar-color:rgba(15,17,21,.3) transparent; }
        .rlw-rw.is-list .rlw-rw-list::-webkit-scrollbar { width:10px; }
        .rlw-rw.is-list .rlw-rw-list::-webkit-scrollbar-thumb { background:rgba(15,17,21,.3); border:3px solid transparent; background-clip:content-box; }
        .rlw-rw-list { width:100%; max-width:980px; margin:0 auto; padding:22px 24px 96px; display:flex; flex-direction:column; gap:18px; background:var(--rw-paper); }

        /* shared small button (empty state) */
        .rlw-rw-chip { height:32px; display:inline-flex; align-items:center; gap:6px; padding:0 12px; border:1.5px solid var(--rw-ink); border-radius:0; background:#fff; color:var(--rw-ink); font-family:var(--rw-sans); font-size:11px; font-weight:700; box-shadow:2px 2px 0 var(--rw-ink); cursor:pointer; }
        .rlw-rw-chip:hover { background:var(--rw-tint); }
        .rlw-rw-chip:active { transform:translate(2px,2px); box-shadow:0 0 0 var(--rw-ink); }

        .rlw-rw.is-empty { display:flex; align-items:center; justify-content:center; background:var(--rw-ink); }
        .rlw-rw-empty { display:flex; flex-direction:column; align-items:center; gap:10px; padding:30px; text-align:center; }
        .rlw-rw-empty .rlw-rw-title { font-size:40px; }
        .rlw-rw-empty-text { margin:0; color:var(--rw-sky); font-family:var(--rw-mono); font-size:10px; letter-spacing:.03em; }

        .rlw-rw.is-tight .rlw-rw-top { padding:14px 16px 0; }
        .rlw-rw.is-tight .rlw-rw-title { font-size:30px; }
        .rlw-rw.is-tight .rlw-rw-progress { width:min(300px,100%); }

        .rlw-rw.is-narrow .rlw-rw-top { padding:12px 12px 0; }
        .rlw-rw.is-narrow .rlw-rw-intro { gap:6px; max-width:none; }
        .rlw-rw.is-narrow .rlw-rw-kicker { font-size:8.5px; letter-spacing:.06em; }
        .rlw-rw.is-narrow .rlw-rw-title { font-size:24px; }
        .rlw-rw.is-narrow .rlw-rw-progress { width:100%; }
        .rlw-rw.is-narrow .rlw-rw-card-mast { gap:8px; padding:12px 14px 10px; }
        .rlw-rw.is-narrow .rlw-rw-card-mast-main { gap:10px; }
        .rlw-rw.is-narrow .rlw-rw-card-no { font-size:54px; }
        .rlw-rw.is-narrow .rlw-rw-card-title { font-size:25px; }
        .rlw-rw.is-narrow .rlw-rw-card-kicker { font-size:7.5px; }
        .rlw-rw.is-narrow .rlw-rw-card-body { gap:9px; padding:12px 14px 12px; }
        .rlw-rw.is-narrow .rlw-rw-card-question { padding:8px 10px; font-size:12.5px; }
        .rlw-rw.is-narrow .rlw-rw-card-toc-list { columns:1; column-gap:0; }
        .rlw-rw.is-narrow .rlw-rw-card-toc-list li { padding:2px 0; }
        .rlw-rw.is-narrow .rlw-rw-card-sec-title { font-size:11px; }
        .rlw-rw.is-narrow .rlw-rw-card-foot { padding-top:8px; }
        .rlw-rw.is-narrow .rlw-rw-card-note { display:none; }
        .rlw-rw.is-narrow .rlw-rw-cta { height:30px; padding:0 9px; font-size:10.5px; box-shadow:2px 2px 0 var(--rw-ink); }
        .rlw-rw.is-narrow .rlw-rw-bottom { gap:5px; padding:8px 12px 9px; }
        .rlw-rw.is-narrow .rlw-rw-deck { flex-direction:column; align-items:stretch; gap:5px; }
        .rlw-rw.is-narrow .rlw-rw-phase-chapter { max-width:none; }
        .rlw-rw.is-narrow .rlw-rw-rail { width:100%; }
        .rlw-rw.is-narrow .rlw-rw-rail-stop { min-width:24px; height:30px; }
        .rlw-rw.is-narrow .rlw-rw-rail-pin { height:16px; }
        .rlw-rw.is-narrow .rlw-rw-rail-no { font-size:8px; }
        .rlw-rw.is-narrow .rlw-rw-hints { font-size:8px; }
        .rlw-rw.is-ultra .rlw-rw-title { font-size:22px; }
        .rlw-rw.is-ultra .rlw-rw-kicker { display:none; }
        .rlw-rw.is-ultra .rlw-rw-card-title { font-size:23px; }
        .rlw-rw.is-ultra .rlw-rw-card-no { font-size:48px; }
        .rlw-rw.is-ultra .rlw-rw-card-meta { margin-left:0; width:100%; white-space:normal; }
        .rlw-rw.is-ultra .rlw-rw-card-foot { flex-wrap:wrap; gap:8px; }
        .rlw-rw.is-ultra .rlw-rw-hints { display:none; }

        .rlw-rw.is-narrow .rlw-rw-plan { padding:14px 14px 12px; }
        .rlw-rw.is-narrow .rlw-rw-plan-head { gap:10px; padding-bottom:10px; }
        .rlw-rw.is-narrow .rlw-rw-plan-head h2 { font-size:25px; }
        .rlw-rw.is-narrow .rlw-rw-plan-summary { gap:6px 10px; padding-top:4px; font-size:8px; }
        .rlw-rw.is-narrow .rlw-rw-plan-summary .rlw-rw-plan-summary-next { display:none; }
        .rlw-rw.is-narrow .rlw-rw-plan-close { width:28px; height:28px; }
        .rlw-rw.is-narrow .rlw-rw-plan-stage { padding:12px 0 10px; }
        .rlw-rw-plan.is-stacked .rlw-rw-plan-route { flex:none; flex-direction:column; align-items:stretch; max-height:100%; margin:auto 0; padding:0; overflow-y:auto; }
        .rlw-rw-plan.is-stacked .rlw-rw-plan-stop { flex:none; min-height:44px; flex-direction:row; align-items:center; justify-content:flex-start; gap:10px; padding:0 4px; text-align:left; background:transparent; }
        .rlw-rw-plan.is-stacked .rlw-rw-plan-stop + .rlw-rw-plan-stop { border-left:0; }
        .rlw-rw-plan.is-stacked .rlw-rw-plan-stop:hover { background:transparent; }
        .rlw-rw-plan.is-stacked .rlw-rw-plan-stop-rail { flex:none; width:24px; height:auto; align-self:stretch; }
        .rlw-rw-plan.is-stacked .rlw-rw-plan-stop-line { top:-2px; bottom:-2px; left:50%; right:auto; width:2px; height:auto; transform:translateX(-50%); }
        .rlw-rw-plan.is-stacked .rlw-rw-plan-stop:first-child .rlw-rw-plan-stop-line { top:50%; left:50%; }
        .rlw-rw-plan.is-stacked .rlw-rw-plan-stop:last-child .rlw-rw-plan-stop-line { bottom:50%; right:auto; }
        .rlw-rw-plan.is-stacked .rlw-rw-plan-stop-copy { flex:1; width:auto; align-items:flex-start; gap:2px; }
        .rlw-rw-plan.is-stacked .rlw-rw-plan-stop-top { justify-content:flex-start; }
        .rlw-rw-plan.is-stacked .rlw-rw-plan-stop-no { font-size:19px; }
        .rlw-rw-plan.is-stacked .rlw-rw-plan-stop-name { display:block; max-width:100%; white-space:nowrap; text-overflow:ellipsis; overflow:hidden; text-align:left; font-size:11.5px; }
        .rlw-rw.is-narrow .rlw-rw-plan-foot { flex-direction:column; align-items:stretch; gap:10px; padding-top:10px; }
        .rlw-rw.is-narrow .rlw-rw-plan-readout-title { font-size:15px; }
        .rlw-rw.is-narrow .rlw-rw-plan-side { max-width:none; align-items:stretch; gap:6px; }
        .rlw-rw.is-narrow .rlw-rw-plan-legend { display:none; }
        .rlw-rw.is-narrow .rlw-rw-plan-actions { justify-content:space-between; gap:8px; }
        .rlw-rw.is-narrow .rlw-rw-plan-hint { text-align:left; }
        .rlw-rw.is-narrow .rlw-rw-plan-play { height:28px; }

        @keyframes rlw-rw-plan-in { from { opacity:0; transform:scale(1.012); } to { opacity:1; transform:none; } }

        @media (max-width: 760px) {
          .rlw-rw.is-list .rlw-rw-top { padding:16px 14px 12px; }
          .rlw-rw.is-list .rlw-rw-title { font-size:25px; }
          .rlw-rw-list { padding:14px 12px 84px; gap:12px; }
          .rlw-rw-card-toc-list { columns:1; }
        }

        @media (prefers-reduced-motion: reduce) {
          .rlw-rw * { animation:none !important; transition:none !important; }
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
          if (span.getAttribute('data-ref-authors')) anchor.setAttribute('data-ref-authors', span.getAttribute('data-ref-authors'))
          if (span.getAttribute('data-ref-year')) anchor.setAttribute('data-ref-year', span.getAttribute('data-ref-year'))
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
      for (const node of [...clone.querySelectorAll('.rlw-experiment-lab')]) node.classList.remove('rlw-experiment-lab')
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
