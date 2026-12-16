/* ============================================================
   sandbox.js —— 可操作沙盒库
   约定：每个沙盒是一个工厂函数，挂到 window.SB 上
   使用方式：在页面 html 里放 <div data-sb="tank"></div>
             引擎渲染后调用 SB.mount(el, 'tank', options)
   ============================================================ */
var SB = window.SB = {};

/* ---------- 数值工具 ---------- */
var lerp  = function(a, b, t){ return a + (b - a) * t; };
var clamp = function(v, a, b){ return Math.max(a, Math.min(b, v)); };

/* ---------- 动画工具 ---------- */
SB.raf = fn => requestAnimationFrame(fn);

/* 数值缓动：把 obj[k] 从当前值平滑推向 target */
SB.tween = function(obj, target, dur, done){
  dur = dur || 420;
  const start = {}, t0 = performance.now();
  Object.keys(target).forEach(k => start[k] = obj[k]);
  function step(t){
    let p = Math.min(1, (t - t0) / dur);
    const e = 1 - Math.pow(1 - p, 3);       // easeOutCubic
    Object.keys(target).forEach(k => obj[k] = start[k] + (target[k] - start[k]) * e);
    if(p < 1) requestAnimationFrame(step);
    else if(done) done();
  }
  requestAnimationFrame(step);
};

/* 数字跳动 */
SB.counter = function(el, from, to, dur, fmt){
  fmt = fmt || (v => v.toFixed(2));
  let t0 = null;
  function step(t){
    if(!t0) t0 = t;
    let p = Math.min(1, (t - t0) / (dur || 600));
    const e = 1 - Math.pow(1 - p, 3);
    el.textContent = fmt(from + (to - from) * e);
    if(p < 1) requestAnimationFrame(step);
  }
  requestAnimationFrame(step);
};

/* ---------- 通用小工具 ---------- */
SB.el = function(tag, cls, html){
  const e = document.createElement(tag);
  if(cls) e.className = cls;
  if(html != null) e.innerHTML = html;
  return e;
};
SB.ns = 'http://www.w3.org/2000/svg';
SB.svg = function(tag, attrs){
  const e = document.createElementNS(SB.ns, tag);
  for(const k in attrs) e.setAttribute(k, attrs[k]);
  return e;
};
/* 颜色插值 */
SB.mix = function(a, b, t){
  const pa = SB.hex(a), pb = SB.hex(b);
  const c = pa.map((v,i) => Math.round(v + (pb[i]-v)*t));
  return 'rgb(' + c.join(',') + ')';
};
SB.hex = function(h){
  h = h.replace('#','');
  if(h.length === 3) h = h[0]+h[0]+h[1]+h[1]+h[2]+h[2];
  return [parseInt(h.slice(0,2),16), parseInt(h.slice(2,4),16), parseInt(h.slice(4,6),16)];
};

/* 统一的"完成"回调：沙盒做完一件事，通知引擎记进度 */
SB.done = function(el, key){
  const host = el.closest('.page');
  if(host && host.dataset.id && window.ENGINE) ENGINE.markDone(key);
};

/* ============================================================
   沙盒 1 · 概率水箱 tank
   「总水量恒为 1。你把一格灌满，就是在把其他所有格抽干。」
   交互：拖动滑块调"训练强度"，看数据格的泵把其他格的水抽走
   ============================================================ */
SB.tank = function(host){
  const W = 660, H = 300;
  const NB = 7;                     // 7 个候选回答
  const dataIdx = [3];              // 数据里出现过的那个回答
  const goodIdx = [1, 3, 5];        // 人类判为合格的（1,5 不在数据里）
  // 初始：均匀
  let p = new Array(NB).fill(1/NB);
  let target = 0.86;                // 目标：数据格被推到多少
  let running = true, t0 = performance.now();

  const wrap = SB.el('div', 'sb sb-tank');
  wrap.innerHTML = `
    <div class="sb-bar">
      <span class="sb-name">概率水箱</span>
      <span class="sb-hint">总水量恒为 1.00 —— 拖动右侧的泵，看水从哪儿来</span>
    </div>
    <svg viewBox="0 0 ${W} ${H}" class="sb-svg"></svg>
    <div class="sb-ctrl">
      <label class="sb-slider">
        <span>训练强度</span>
        <input type="range" min="0" max="100" value="0">
        <output>0%</output>
      </label>
      <button class="sb-btn sb-reset">重来</button>
    </div>
    <div class="sb-read">
      <div class="sb-read-item"><span class="k">总水量</span><b class="v-total">1.000</b></div>
      <div class="sb-read-item"><span class="k">数据格 π(yᵢ)</span><b class="v-data">0.143</b></div>
      <div class="sb-read-item"><span class="k">好答案但不在数据里 π(y′)</span><b class="v-good">0.143</b></div>
      <div class="sb-read-item warn"><span class="k">它做错了什么？</span><b>什么都没做错</b></div>
    </div>
    <div class="sb-caption">拖动滑块 = 多跑几步交叉熵。注意浅色格子的水在往下走，它不是"没被关注"，是被<strong>抽走</strong>。</div>
  `;

  const svg = wrap.querySelector('svg');
  const out = wrap.querySelector('output');
  const rng = wrap.querySelector('input[type=range]');
  const vTotal = wrap.querySelector('.v-total');
  const vData  = wrap.querySelector('.v-data');
  const vGood  = wrap.querySelector('.v-good');

  // 布局
  const padL = 30, gap = 12;
  const bw = (W - padL*2 - gap*(NB-1)) / NB;
  const baseY = H - 46, maxH = 196, minTopY = 26;

  // 每格一个 rect + 标签
  const bars = [], labels = [], pumps = [];
  for(let i=0;i<NB;i++){
    const x = padL + i*(bw+gap);
    const isData = dataIdx.includes(i);
    const isGood = goodIdx.includes(i);
    const fill = isData ? '#c2410c' : (isGood ? '#e8a33f' : '#c8c2b4');

    // 水
    const r = SB.svg('rect', {
      x, y: baseY - maxH*p[i], width: bw, height: maxH*p[i],
      fill, rx: 4, opacity: isData ? 1 : (isGood ? .78 : .5)
    });
    svg.appendChild(r); bars.push(r);

    // 底部标签
    const t = SB.svg('text', {
      x: x + bw/2, y: baseY + 18, 'text-anchor':'middle',
      'font-size': 10.5, fill: '#8b8577'
    });
    t.textContent = isData ? 'yᵢ' : (isGood ? 'y′' : 'y'+(i+1));
    svg.appendChild(t); labels.push(t);

    // 数量
    const q = SB.svg('text', {
      x: x + bw/2, y: baseY + 32, 'text-anchor':'middle',
      'font-size': 9.5, fill: '#b8b2a4', 'font-variant':'tabular-nums'
    });
    q.textContent = '';
    svg.appendChild(q); labels.push(q);
  }
  // 基线
  svg.appendChild(SB.svg('line', {
    x1: padL-6, y1: baseY, x2: W-padL+6, y2: baseY, stroke:'#d3cec2', 'stroke-width':1
  }));
  // 数据格顶部标记
  const dyi = padL + dataIdx[0]*(bw+gap);
  const markY = 16;
  const m = SB.svg('text', {
    x: dyi + bw/2, y: markY, 'text-anchor':'middle', 'font-size':10,
    fill:'#c2410c', 'font-weight':700, 'letter-spacing':'.06em'
  });
  m.textContent = '数据里这条';
  svg.appendChild(m);

  function updateUI(){
    const total = p.reduce((a,b)=>a+b,0);
    for(let i=0;i<NB;i++){
      const h = Math.max(2, maxH * p[i]);
      bars[i].setAttribute('y', baseY - h);
      bars[i].setAttribute('height', h);
      labels[i*2+1].textContent = p[i].toFixed(3);
    }
    vTotal.textContent = total.toFixed(3);
    vData.textContent  = p[dataIdx[0]].toFixed(3);
    vGood.textContent  = p[goodIdx[0]].toFixed(3);
    // 低水位时给个提示
    vGood.parentElement.classList.toggle('warn', p[goodIdx[0]] < .06);
  }

  /* 抽水逻辑：目标分布 = 数据格占 target，其余按原比例分摊 */
  function computeTarget(level){
    // level 0..1 → 数据格概率从 1/NB 到目标值
    const dataP = lerp(1/NB, target, level);
    const rest  = 1 - dataP;
    const others = NB - 1;
    const out = new Array(NB).fill(rest / others);
    out[dataIdx[0]] = dataP;
    return out;
  }

  let curLevel = 0, wantLevel = 0;
  function loop(){
    if(!running) return;
    // 平滑逼近
    curLevel += (wantLevel - curLevel) * 0.10;
    const tg = computeTarget(curLevel);
    for(let i=0;i<NB;i++) p[i] += (tg[i] - p[i]) * 0.22;
    updateUI();
    requestAnimationFrame(loop);
  }

  rng.addEventListener('input', () => {
    wantLevel = Number(rng.value) / 100;
    out.textContent = rng.value + '%';
    if(wantLevel > .55) SB.done(wrap, 'tank');
  });
  wrap.querySelector('.sb-reset').onclick = () => {
    wantLevel = 0; rng.value = 0; out.textContent = '0%';
    p = new Array(NB).fill(1/NB);
  };

  updateUI();
  requestAnimationFrame(loop);

  host.appendChild(wrap);
  return { el: wrap };
};

/* ============================================================
   沙盒 2 · 撒点扫描仪 scatter
   「撒更多点 ≠ 覆盖面」
   交互：点"撒点"按钮，点落在数据带附近；看覆盖率与灰色未覆盖区的对比
   ============================================================ */
SB.scatter = function(host){
  const W = 640, H = 340;
  const wrap = SB.el('div', 'sb sb-scatter');
  wrap.innerHTML = `
    <div class="sb-bar">
      <span class="sb-name">撒点扫描仪</span>
      <span class="sb-hint">每次 +10 条标注数据，看看能覆盖多少"好"</span>
    </div>
    <svg viewBox="0 0 ${W} ${H}" class="sb-svg"></svg>
    <div class="sb-ctrl">
      <button class="sb-btn primary sb-add">撒 10 个点</button>
      <button class="sb-btn sb-many">撒 1000 个点</button>
      <button class="sb-btn sb-reset">清空</button>
    </div>
    <div class="sb-read">
      <div class="sb-read-item"><span class="k">已撒点</span><b class="v-n">0</b></div>
      <div class="sb-read-item"><span class="k">覆盖率</span><b class="v-cov">0.0%</b></div>
      <div class="sb-read-item"><span class="k">状态</span><b class="v-state">还没开始</b></div>
    </div>
    <div class="sb-caption">点永远聚在几条细带里，因为标注员有共同的写作习惯。看灰色区域——那里面每一点也都是"好"。</div>
  `;
  const svg = wrap.querySelector('svg');
  const vN = wrap.querySelector('.v-n');
  const vCov = wrap.querySelector('.v-cov');
  const vState = wrap.querySelector('.v-state');

  // 合格面：一个偏心椭圆
  const CX = 330, CY = 168, RX = 210, RY = 120;
  // 三条"数据带"：数据点只落在这三条带里
  const bands = [
    {a:-0.35, w:26},
    {a:0.10,  w:22},
    {a:0.48,  w:24}
  ];

  // 画合格面
  const face = SB.svg('ellipse', {
    cx:CX, cy:CY, rx:RX, ry:RY, fill:'#f3f0e8',
    stroke:'#d3cec2', 'stroke-width':1.5, 'stroke-dasharray':'5 4'
  });
  svg.appendChild(face);

  // 未覆盖区提示（一开始不显示）
  const coverSvg = SB.svg('g', {});
  svg.appendChild(coverSvg);

  // 数据带
  const bandG = SB.svg('g', {});
  bands.forEach(b => {
    // 一条穿过中心的细长条，斜率 b.a
    const dx = Math.cos(b.a) * RX, dy = Math.sin(b.a) * RY;
    const l = SB.svg('line', {
      x1: CX-dx, y1: CY-dy, x2: CX+dx, y2: CY+dy,
      stroke:'#e0dbcf', 'stroke-width': b.w, 'stroke-linecap':'round', opacity:.55
    });
    bandG.appendChild(l);
  });
  svg.appendChild(bandG);

  const dotG = SB.svg('g', {});
  svg.appendChild(dotG);

  // 坐标轴标注
  const ax1 = SB.svg('text', {x:CX, y:CY-RY-14, 'text-anchor':'middle','font-size':11, fill:'#a8a29a'});
  ax1.textContent = '合格区域 𝒢(x)';
  svg.appendChild(ax1);

  let pts = [];

  /* 采样：随机挑一条带，沿带方向随机位置 + 垂直抖动 */
  function sample(){
    const b = bands[Math.floor(Math.random()*bands.length)];
    const u = (Math.random()*2 - 1) * 0.96;
    // 沿带方向
    let x = CX + Math.cos(b.a) * RX * u;
    let y = CY + Math.sin(b.a) * RY * u;
    // 垂直抖动（带宽）
    const nx = -Math.sin(b.a), ny = Math.cos(b.a);
    const jitter = (Math.random()+Math.random()+Math.random()-1.5) * (b.w*0.55);
    x += nx * jitter; y += ny * jitter;
    return {x, y};
  }

  /* 覆盖率：粗略用网格采样统计"被点的最近邻半径 < R 覆盖"的面积占比 */
  function coverage(){
    if(!pts.length) return 0;
    const step = 13;
    let inside = 0, hit = 0;
    for(let x = CX-RX; x <= CX+RX; x += step){
      for(let y = CY-RY; y <= CY+RY; y += step){
        // 在椭圆内？
        const e = ((x-CX)/RX)**2 + ((y-CY)/RY)**2;
        if(e > 1) continue;
        inside++;
        // 附近有点？
        const R = 22;
        for(let i=0;i<pts.length;i++){
          const dx = pts[i].x-x, dy = pts[i].y-y;
          if(dx*dx+dy*dy < R*R){ hit++; break; }
        }
      }
    }
    return inside ? hit/inside : 0;
  }

  function render(){
    // 只渲染最后 400 个点，太多会卡
    dotG.innerHTML = '';
    const vis = pts.slice(-500);
    vis.forEach(p => {
      dotG.appendChild(SB.svg('circle', {
        cx:p.x, cy:p.y, r:2.4, fill:'#c2410c', opacity:.62
      }));
    });
    const c = coverage();
    vN.textContent = pts.length;
    vCov.textContent = (c*100).toFixed(1) + '%';
    if(pts.length === 0) vState.textContent = '还没开始';
    else if(pts.length < 40) vState.textContent = '刚起步';
    else if(c < .30) vState.textContent = '点很密了，覆盖仍然很低';
    else if(c < .45) vState.textContent = '继续加？看曲线还动不动';
    else vState.textContent = '快接近极限了';
  }

  function add(n){
    for(let i=0;i<n;i++) pts.push(sample());
    render();
    if(pts.length >= 30) SB.done(wrap, 'scatter');
  }

  wrap.querySelector('.sb-add').onclick = () => add(10);
  wrap.querySelector('.sb-many').onclick = () => {
    add(1000);
    wrap.querySelector('.v-state').textContent = '1000 个点，覆盖率卡住了';
    SB.done(wrap, 'scatter');
  };
  wrap.querySelector('.sb-reset').onclick = () => { pts = []; render(); };

  render();
  host.appendChild(wrap);
  return { el: wrap };
};

/* ============================================================
   沙盒 3 · 交叉熵 toy 训练器 trainer
   「手点 20 次 next，看另一个好答案的概率一路掉到 0」
   ============================================================ */
SB.trainer = function(host){
  const wrap = SB.el('div', 'sb sb-trainer');
  // 5 个候选回答
  const CANDS = [
    {k:'A', txt:'沿着负梯度方向逐步更新参数', isData:true,  isGood:true},
    {k:'B', txt:'朝最陡下坡方向逐步更新参数',   isData:false, isGood:true},
    {k:'C', txt:'反复试错，往损失小的方向挪',   isData:false, isGood:true},
    {k:'D', txt:'根据学习率乘以导数来调整',     isData:false, isGood:true},
    {k:'E', txt:'随便乱猜，多试几次总会对',     isData:false, isGood:false}
  ];
  const N = CANDS.length;
  let logits = new Array(N).fill(0);   // 初始等概率
  let step = 0;

  wrap.innerHTML = `
    <div class="sb-bar">
      <span class="sb-name">交叉熵训练器</span>
      <span class="sb-hint">数据里只有 A。点一次「下一步」= 做一个 batch</span>
    </div>
    <div class="sb-cands"></div>
    <div class="sb-ctrl">
      <button class="sb-btn primary sb-step">下一步 ▸</button>
      <button class="sb-btn sb-20">跑 20 步</button>
      <button class="sb-btn sb-reset">重来</button>
      <span class="sb-stepcount">已训练 <b>0</b> 步</span>
    </div>
    <div class="sb-read">
      <div class="sb-read-item"><span class="k">π(A) 数据里这条</span><b class="v-a">0.200</b></div>
      <div class="sb-read-item"><span class="k">π(B) 同样好，但没在数据里</span><b class="v-b">0.200</b></div>
      <div class="sb-read-item"><span class="k">总和 Σπ</span><b class="v-sum">1.000</b></div>
    </div>
    <div class="sb-caption">B 什么都没做错。它只是不在数据里——而总和必须是 1。</div>
  `;

  const candBox = wrap.querySelector('.sb-cands');
  const vA = wrap.querySelector('.v-a');
  const vB = wrap.querySelector('.v-b');
  const vSum = wrap.querySelector('.v-sum');
  const stepTxt = wrap.querySelector('.sb-stepcount b');

  // 建卡片
  const rows = CANDS.map((c, i) => {
    const r = SB.el('div', 'sb-cand' + (c.isData ? ' is-data' : '') + (c.isGood ? ' is-good' : ' is-bad'));
    r.innerHTML = `
      <div class="sb-cand-head">
        <span class="sb-cand-k">${c.k}</span>
        <span class="sb-cand-txt">${c.txt}</span>
        <span class="sb-cand-tag">${c.isData ? '在数据里' : (c.isGood ? '同样合格' : '不合格')}</span>
      </div>
      <div class="sb-cand-track"><div class="sb-cand-fill"></div></div>
      <div class="sb-cand-p">0.200</div>`;
    candBox.appendChild(r);
    return {
      root: r,
      fill: r.querySelector('.sb-cand-fill'),
      p:    r.querySelector('.sb-cand-p')
    };
  });

  function softmax(l){
    const mx = Math.max.apply(null, l);
    const ex = l.map(v => Math.exp(v - mx));
    const s = ex.reduce((a,b)=>a+b,0);
    return ex.map(v => v / s);
  }

  function render(){
    const p = softmax(logits);
    rows.forEach((r, i) => {
      r.fill.style.width = (p[i]*100).toFixed(2) + '%';
      r.p.textContent = p[i].toFixed(3);
      // 低概率时变灰
      r.root.classList.toggle('is-faded', p[i] < 0.02 && !CANDS[i].isData);
    });
    vA.textContent = p[0].toFixed(3);
    vB.textContent = p[1].toFixed(3);
    vSum.textContent = p.reduce((a,b)=>a+b,0).toFixed(3);
    stepTxt.textContent = step;
  }

  /* 一步梯度下降：对 A 的负对数似然求梯度
     dL/dlogit_i = p_i - 1[i == A]
     取一个比较大的 lr，让效果在 20 步内可见 */
  const LR = 1.6;
  function doStep(){
    const p = softmax(logits);
    for(let i=0;i<N;i++){
      const g = p[i] - (i === 0 ? 1 : 0);
      logits[i] -= LR * g;
    }
    step++;
    render();
    if(step >= 12) SB.done(wrap, 'trainer');
  }

  wrap.querySelector('.sb-step').onclick = doStep;
  wrap.querySelector('.sb-20').onclick = () => {
    let i = 0;
    const t = setInterval(() => {
      doStep();
      if(++i >= 20) clearInterval(t);
    }, 90);
  };
  wrap.querySelector('.sb-reset').onclick = () => {
    logits = new Array(N).fill(0); step = 0; render();
  };

  render();
  host.appendChild(wrap);
  return { el: wrap };
};

/* ============================================================
   沙盒 4 · 拒绝采样模拟器 reject
   「前两轮涨得欢，之后收敛到平台」
   ============================================================ */
SB.reject = function(host){
  const W = 620, H = 250;
  const wrap = SB.el('div', 'sb sb-reject');
  wrap.innerHTML = `
    <div class="sb-bar">
      <span class="sb-name">拒绝采样模拟器</span>
      <span class="sb-hint">每轮：采样 N 条 → 筛掉差的 → 训回去</span>
    </div>
    <svg viewBox="0 0 ${W} ${H}" class="sb-svg"></svg>
    <div class="sb-ctrl">
      <button class="sb-btn primary sb-round">跑一轮</button>
      <button class="sb-btn sb-reset">重来</button>
      <span class="sb-stepcount">第 <b>0</b> 轮</span>
    </div>
    <div class="sb-read">
      <div class="sb-read-item"><span class="k">本轮新增覆盖</span><b class="v-new">—</b></div>
      <div class="sb-read-item"><span class="k">累计覆盖率</span><b class="v-tot">0.0%</b></div>
      <div class="sb-read-item"><span class="k">判断</span><b class="v-judge">等待开始</b></div>
    </div>
    <div class="sb-caption">模型只能筛出"它自己采得到的"好答案。采不到的，永远进不了候选集。</div>
  `;
  const svg = wrap.querySelector('svg');
  const vNew = wrap.querySelector('.v-new');
  const vTot = wrap.querySelector('.v-tot');
  const vJudge = wrap.querySelector('.v-judge');
  const roundTxt = wrap.querySelector('.sb-stepcount b');

  // 坐标：轮次 x，覆盖率 y
  const padL = 44, padR = 20, padT = 22, padB = 38;
  const plotW = W - padL - padR, plotH = H - padT - padB;
  const MAXR = 8;

  // 轴
  svg.appendChild(SB.svg('line', {x1:padL, y1:H-padB, x2:W-padR, y2:H-padB, stroke:'#d3cec2','stroke-width':1}));
  svg.appendChild(SB.svg('line', {x1:padL, y1:padT, x2:padL, y2:H-padB, stroke:'#d3cec2','stroke-width':1}));
  // y 轴刻度
  [0,.2,.4,.6].forEach(v=>{
    const y = H-padB - plotH*v/0.6;
    svg.appendChild(SB.svg('line', {x1:padL-4,y1:y,x2:padL,y2:y,stroke:'#d3cec2'}));
    const t = SB.svg('text', {x:padL-8,y:y+4,'text-anchor':'end','font-size':9.5,fill:'#b8b2a4'});
    t.textContent = (v*100).toFixed(0)+'%';
    svg.appendChild(t);
  });
  const yl = SB.svg('text', {x:12,y:padT+8,'font-size':10,fill:'#a8a29a','transform':`rotate(-90 12 ${padT+8})`});
  yl.textContent = '覆盖率';
  svg.appendChild(yl);

  // 平台线
  const PLATEAU = 0.32;
  const py = H-padB - plotH*PLATEAU/0.6;
  svg.appendChild(SB.svg('line', {
    x1:padL, y1:py, x2:W-padR, y2:py, stroke:'#b91c1c',
    'stroke-width':1.2, 'stroke-dasharray':'5 4', opacity:.55
  }));
  const pt = SB.svg('text', {x:W-padR-4, y:py-7,'text-anchor':'end','font-size':9.5,fill:'#b91c1c',opacity:.8});
  pt.textContent = '平台 ~32%';
  svg.appendChild(pt);

  const lineG = SB.svg('path', {fill:'none', stroke:'#c2410c','stroke-width':2.2,'stroke-linejoin':'round'});
  svg.appendChild(lineG);
  const dotG = SB.svg('g', {});
  svg.appendChild(dotG);

  let hist = [];   // 每轮累计覆盖率
  let round = 0;

  // 覆盖率曲线：sigmoid 逼近平台
  function covAt(r){
    // r 从 1 开始
    const v = PLATEAU * (1 - Math.exp(-0.85 * r));
    return Math.min(v, PLATEAU * 0.985);
  }

  function render(){
    const n = hist.length;
    // x 位置
    const xAt = i => padL + (plotW / MAXR) * (i + 1);
    const yAt = v => H-padB - plotH * (v / 0.6);

    let d = '';
    hist.forEach((v,i) => {
      d += (i===0 ? 'M' : 'L') + xAt(i).toFixed(1) + ',' + yAt(v).toFixed(1) + ' ';
    });
    lineG.setAttribute('d', d.trim());

    dotG.innerHTML = '';
    hist.forEach((v,i)=>{
      dotG.appendChild(SB.svg('circle', {cx:xAt(i),cy:yAt(v),r:3.4,fill:'#fff',stroke:'#c2410c','stroke-width':2}));
    });

    if(n){
      const cur = hist[n-1];
      const prev = n>1 ? hist[n-2] : 0;
      const inc = cur - prev;
      vNew.textContent = n===1 ? (cur*100).toFixed(1)+'%' : '+' + (inc*100).toFixed(1)+'%';
      vTot.textContent = (cur*100).toFixed(1)+'%';
      if(n===1) vJudge.textContent = '第一轮，涨得很快';
      else if(inc > .035) vJudge.textContent = '还在涨';
      else if(inc > .012) vJudge.textContent = '明显变慢';
      else vJudge.textContent = '基本不动了';
    }
    roundTxt.textContent = round;
  }

  wrap.querySelector('.sb-round').onclick = () => {
    if(round >= MAXR) return;
    round++;
    hist.push(covAt(round));
    render();
    if(round >= 5) SB.done(wrap, 'reject');
  };
  wrap.querySelector('.sb-reset').onclick = () => {
    hist = []; round = 0; render();
    vNew.textContent = '—'; vTot.textContent = '0.0%'; vJudge.textContent = '等待开始';
  };

  render();
  host.appendChild(wrap);
  return { el: wrap };
};

/* ============================================================
   沙盒 5 · 标注实验 annotate
   「20 条没有一条重复，而每一条你都认可」
   交互：写一条自己的答案 → 展开别人的 20 条 → 逐个打勾认可
   ============================================================ */
SB.annotate = function(host){
  const PROMPT = '用一句话解释：为什么 SFT 之后还要强化学习？';
  const OTHERS = [
    '因为示范只能给你几个例子，而评判能给你整个空间。',
    '因为你要的不是模仿某个人的写法，而是让模型自己找出路。',
    '因为人写答案太慢，但人判断好坏很快。',
    'SFT 学的是"这样答过"，RL 学的是"这样答行"。',
    '因为标准答案不止一个，而人类只写得出一部分。',
    '因为模仿是照着路走，强化学习是告诉你哪里有路。',
    '示范是点数很少的样本，奖励是一张连续的地形图。',
    '因为模型会背你给的那几句，但不会理解为什么好。',
    '因为同一个意思有一百种说法，你不可能全写下来。',
    'SFT 把回答当复制对象，RL 把回答当搜索对象。',
    '因为聪明人不是背答案，是知道答案哪边更好。',
    '因为考试不只是抄例题，还要会做没见过的题。',
    '因为人的判断能力远强于表达能力，这个差距可以用起来。',
    '因为示范是有限枚举，而好是一个连续的区间。',
    'SFT 给你一张地图上的几个点，RL 给你整张地图。',
    '因为"说得对"比"说得像"更值得追求。',
    '因为加数据只能加粗已有的路，不能让路变宽。',
    '因为很多好答案你自己也想不出来，但你一看就知道它好。',
    '示范是老师写一遍，RL 是学生写十遍老师点评。',
    '因为交叉熵会把没见过的说法都压到零，而它们很多也是对的。'
  ];

  const wrap = SB.el('div', 'sb sb-annotate');
  wrap.innerHTML = `
    <div class="sb-bar">
      <span class="sb-name">标注实验</span>
      <span class="sb-hint">先自己写一条，再看别人写的</span>
    </div>
    <div class="sb-prompt">${PROMPT}</div>
    <textarea class="sb-input" rows="2" placeholder="写一条你认为合格的回答……"></textarea>
    <div class="sb-ctrl">
      <button class="sb-btn primary sb-submit" disabled>提交，看别人的答案</button>
      <span class="sb-mine"></span>
    </div>
    <div class="sb-others"></div>
    <div class="sb-read">
      <div class="sb-read-item"><span class="k">你认可的</span><b class="v-ok">0 / 20</b></div>
      <div class="sb-read-item"><span class="k">和你的写法重复的</span><b class="v-dup">—</b></div>
    </div>
    <div class="sb-caption"></div>
  `;
  const input = wrap.querySelector('.sb-input');
  const submit = wrap.querySelector('.sb-submit');
  const others = wrap.querySelector('.sb-others');
  const vOk = wrap.querySelector('.v-ok');
  const vDup = wrap.querySelector('.v-dup');
  const cap = wrap.querySelector('.sb-caption');
  const mineBox = wrap.querySelector('.sb-mine');

  let mine = '';
  input.addEventListener('input', () => {
    submit.disabled = input.value.trim().length < 6;
  });

  submit.onclick = () => {
    mine = input.value.trim();
    input.disabled = true;
    submit.disabled = true;
    submit.textContent = '已提交';
    mineBox.innerHTML = `<span class="sb-mine-tag">你的答案</span>「${mine}」`;

    // 展开 20 条，带渐次动画
    others.innerHTML = '<div class="sb-others-head">同一道题，其他人写的 20 条（点一下 = 我认可它）</div>';
    OTHERS.forEach((t, i) => {
      const d = SB.el('div', 'sb-other');
      d.style.animationDelay = (i * 40) + 'ms';
      d.innerHTML = `<span class="sb-other-n">${i+1}</span><span class="sb-other-t">${t}</span><span class="sb-other-check">✓</span>`;
      d.onclick = () => {
        d.classList.toggle('ok');
        const n = others.querySelectorAll('.sb-other.ok').length;
        vOk.textContent = n + ' / 20';
        if(n >= 6){
          cap.innerHTML = '你认可了其中 ' + n + ' 条。<strong>但没有一条是你写的。</strong>你认可它们，却写不出它们——这就是 G-V gap。';
          SB.done(wrap, 'annotate');
        }
      };
      others.appendChild(d);
    });
    vDup.textContent = '0 条';
    cap.innerHTML = '看看这 20 条，有几条你写得出？';
  };

  host.appendChild(wrap);
  return { el: wrap };
};

/* ============================================================
   沙盒 6 · G-V gap 计时器 gvgap
   「生成是判断的 30–75 倍」
   交互：两列任务，点开始计时，看数字差
   ============================================================ */
SB.gvgap = function(host){
  const TASKS = [
    {name:'写一段新闻摘要', gen:600, ver:8},
    {name:'解一道数学题并写出推导', gen:900, ver:30},
    {name:'写一段能跑的代码', gen:1200, ver:20}
  ];
  const wrap = SB.el('div', 'sb sb-gv');
  wrap.innerHTML = `
    <div class="sb-bar">
      <span class="sb-name">生成 vs 判断</span>
      <span class="sb-hint">同一件事，做和看差多少</span>
    </div>
    <div class="sb-gv-rows"></div>
    <div class="sb-ctrl">
      <button class="sb-btn primary sb-play">开始对比</button>
      <button class="sb-btn sb-reset">重来</button>
    </div>
    <div class="sb-caption">判断代码快，是因为能跑测试。这是第 7 章「可验证奖励」的伏笔。</div>
  `;
  const box = wrap.querySelector('.sb-gv-rows');
  const rows = TASKS.map(t => {
    const r = SB.el('div', 'sb-gv-row');
    r.innerHTML = `
      <div class="sb-gv-name">${t.name}</div>
      <div class="sb-gv-bars">
        <div class="sb-gv-line gen">
          <span class="lb">生成</span>
          <div class="tr"><div class="fl"></div></div>
          <span class="val">0s</span>
        </div>
        <div class="sb-gv-line ver">
          <span class="lb">判断</span>
          <div class="tr"><div class="fl"></div></div>
          <span class="val">0s</span>
        </div>
      </div>
      <div class="sb-gv-ratio">—</div>`;
    box.appendChild(r);
    return {
      root: r,
      genFl: r.querySelector('.gen .fl'), verFl: r.querySelector('.ver .fl'),
      genVal: r.querySelector('.gen .val'), verVal: r.querySelector('.ver .val'),
      ratio: r.querySelector('.sb-gv-ratio'),
      task: t
    };
  });

  let timers = [];
  function reset(){
    timers.forEach(clearInterval); timers = [];
    rows.forEach(r=>{
      r.genFl.style.width = '0%'; r.verFl.style.width = '0%';
      r.genVal.textContent = '0s'; r.verVal.textContent = '0s';
      r.ratio.textContent = '—';
      r.ratio.classList.remove('hot');
    });
  }

  wrap.querySelector('.sb-play').onclick = () => {
    reset();
    const MAX = 1200;   // 用最长任务做满格
    rows.forEach((r, ri) => {
      setTimeout(() => {
        // 生成：慢，按秒涨
        let g = 0;
        const gt = setInterval(() => {
          g += 60;
          if(g > r.task.gen) g = r.task.gen;
          r.genFl.style.width = (g/MAX*100).toFixed(1) + '%';
          r.genVal.textContent = Math.round(g) + 's';
          if(g >= r.task.gen){
            clearInterval(gt);
            // 判断：很快，一次性涨上去
            let v = 0;
            const vt = setInterval(() => {
              v += r.task.ver/4;
              if(v > r.task.ver) v = r.task.ver;
              r.verFl.style.width = (v/MAX*100).toFixed(1) + '%';
              r.verVal.textContent = Math.round(v) + 's';
              if(v >= r.task.ver){
                clearInterval(vt);
                const ratio = Math.round(r.task.gen / r.task.ver);
                r.ratio.textContent = ratio + '×';
                r.ratio.classList.add('hot');
              }
            }, 60);
            timers.push(vt);
          }
        }, 45);
        timers.push(gt);
      }, ri * 260);
    });
    setTimeout(()=>SB.done(wrap, 'gvgap'), 3200);
  };
  wrap.querySelector('.sb-reset').onclick = reset;

  host.appendChild(wrap);
  return { el: wrap };
};
