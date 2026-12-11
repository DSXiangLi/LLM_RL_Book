/* ============================================================
   engine.js —— 渲染引擎
   职责：建页 / 建大纲 / 翻页 / 进度 / 挂载沙盒 / 键盘滚轮
   内容全部来自 pages.js 的 PAGES
   ============================================================ */
(function(){
'use strict';

const track   = document.getElementById('track');
const tocList = document.getElementById('toc-list');
const tocEl   = document.getElementById('toc');
const crumb   = document.getElementById('crumb');
const pageno  = document.getElementById('pageno');
const prog    = document.getElementById('progress');
const qpanel  = document.getElementById('qpanel');
const qbody   = document.getElementById('qpanel-body');
const qfab    = document.getElementById('qfab');
const progN   = document.getElementById('toc-prog-n');
const progFill= document.getElementById('toc-prog-fill');

const TOTAL_TASKS = 5;      // 本章共 5 个实验
const STRIP = {
  cover:'开篇', questions:'开篇', p1:'①', p2:'②', p2b:'②', p3:'③',
  p4:'③', p5:'④', p6:'⑤', reading:'收', myths:'收', quiz:'收', falsify:'收', slots:'收'
};

let cur = 0;
let qOpen = window.innerWidth > 1140;

/* ---------- 进度存储 ---------- */
const STORE_KEY = 'ch01.progress.v2';
let doneSet = new Set();
try{
  const raw = localStorage.getItem(STORE_KEY);
  if(raw) doneSet = new Set(JSON.parse(raw));
}catch(e){}
function saveProgress(){
  try{ localStorage.setItem(STORE_KEY, JSON.stringify([...doneSet])); }catch(e){}
}
window.ENGINE = {
  markDone(key){
    if(doneSet.has(key)) return;
    doneSet.add(key);
    saveProgress();
    syncProgress();
    if(progFill){
      progFill.classList.remove('flash'); void progFill.offsetWidth;
      progFill.classList.add('flash');
    }
    toast('实验完成 · ' + (SB_LABEL[key] || key));
  },
  isDone(key){ return doneSet.has(key); }
};
const SB_LABEL = {
  tank:'概率水箱', scatter:'撒点扫描仪', trainer:'交叉熵训练器',
  reject:'拒绝采样', annotate:'标注实验', gvgap:'生成 vs 判断', peak:'线 vs 面'
};
function syncProgress(){
  const n = doneSet.size;
  progN.textContent = n;
  progFill.style.width = Math.min(100, n / TOTAL_TASKS * 100) + '%';
  syncVerdict();
  // 大纲勾
  document.querySelectorAll('.toc-item').forEach(el=>{
    const id = el.dataset.pid;
    const page = PAGES.find(p=>p.id===id);
    const hasSb = page && page.html && page.html.indexOf('data-sb=') >= 0;
    el.classList.toggle('done-mark', !!(hasSb && doneSet.size > 0));
  });
}

function syncVerdict(){
  const v = document.getElementById('verdict');
  if(!v) return;
  let cnt = 0;
  v.querySelectorAll('.vrow').forEach(row => {
    const k = row.dataset.task;
    const ok = doneSet.has(k);
    row.classList.toggle('ok', ok);
    row.classList.toggle('pending', !ok);
    if(ok) cnt++;
  });
  const nEl = document.getElementById('vscore-n');
  if(nEl) nEl.textContent = cnt;
}

/* ---------- toast ---------- */
const toastWrap = document.getElementById('toast-wrap');
function toast(msg){
  const t = document.createElement('div');
  t.className = 'toast';
  t.innerHTML = '<span class="toast-dot"></span>' + msg;
  toastWrap.appendChild(t);
  requestAnimationFrame(()=>t.classList.add('in'));
  setTimeout(()=>{
    t.classList.remove('in');
    setTimeout(()=>t.remove(), 400);
  }, 2400);
}

/* ---------- 建页 ---------- */
PAGES.forEach((p, i) => {
  const el = document.createElement('div');
  el.className = 'page';
  el.dataset.id = p.id;
  const nav = `
    <div class="page-nav">
      <button data-jump="${i-1}" ${i===0?'disabled':''}>
        ← <span class="lbl">${i>0 ? PAGES[i-1].nav : '已是第一页'}</span>
      </button>
      <button data-jump="${i+1}" ${i===PAGES.length-1?'disabled':''}>
        <span class="lbl">${i<PAGES.length-1 ? PAGES[i+1].nav : '已是最后一页'}</span> →
      </button>
    </div>`;
  el.innerHTML = `<div class="page-inner">${p.html}${nav}</div>`;
  track.appendChild(el);
});

/* ---------- 建大纲 ---------- */
(function buildTOC(){
  const groups = [];
  PAGES.forEach((p, i) => {
    let g = groups.find(x => x.name === p.group);
    if(!g){ g = {name:p.group, items:[]}; groups.push(g); }
    g.items.push({i, nav:p.nav, id:p.id, hasSb: p.html.indexOf('data-sb=') >= 0});
  });
  groups.forEach(g => {
    const h = document.createElement('div');
    h.className = 'toc-group';
    h.textContent = g.name;
    tocList.appendChild(h);
    g.items.forEach(it => {
      const d = document.createElement('div');
      d.className = 'toc-item';
      d.dataset.jump = it.i;
      d.dataset.pid = it.id;
      d.innerHTML = `<span class="toc-num">${String(it.i).padStart(2,'0')}</span>
                     <span style="flex:1">${it.nav}</span>
                     ${it.hasSb ? '<span class="done">✓</span>' : ''}`;
      tocList.appendChild(d);
    });
  });
})();

/* ---------- 挂载沙盒 ---------- */
function mountSandboxes(pageEl){
  pageEl.querySelectorAll('[data-sb]').forEach(holder => {
    if(holder.dataset.mounted) return;
    holder.dataset.mounted = '1';
    const kind = holder.dataset.sb;
    const fn = window.SB && window.SB[kind];
    if(typeof fn !== 'function'){ console.warn('未知沙盒', kind); return; }
    try{ fn(holder); }
    catch(err){ console.error('沙盒挂载失败', kind, err); }
  });
}

/* ---------- 问题面板 ---------- */
const QSTATE = {};   // pageId -> Set(已勾)
function renderQs(p){
  if(!p.qs || !p.qs.length){
    qbody.innerHTML = '<div class="qempty">本页没有待回答的问题。</div>';
    return;
  }
  const checked = QSTATE[p.id] || new Set();
  qbody.innerHTML = p.qs.map((q, i) =>
    `<div class="qitem ${checked.has(i)?'checked':''}" data-qi="${i}">
       <div class="qtag">${q.tag || '本节'}</div>
       <div class="qtext">${q.text}</div>
     </div>`).join('')
    + `<div class="qpanel-foot">点一下问题 = 我觉得这题我能答了。读完还答不上来的，回到对应小节。</div>`;

  qbody.querySelectorAll('.qitem').forEach(el => {
    el.onclick = () => {
      const i = Number(el.dataset.qi);
      if(!QSTATE[p.id]) QSTATE[p.id] = new Set();
      const s = QSTATE[p.id];
      if(s.has(i)) s.delete(i); else s.add(i);
      el.classList.toggle('checked', s.has(i));
      if(s.size === p.qs.length) toast('这一页的问题都答上了');
    };
  });
}
function syncPanel(){
  const hasQ = PAGES[cur].qs && PAGES[cur].qs.length;
  qfab.classList.toggle('show', !!hasQ && !qOpen);
  qpanel.classList.toggle('open', !!hasQ && qOpen);
}

/* ---------- 翻页 ---------- */
function goTo(i, opts){
  opts = opts || {};
  i = Math.max(0, Math.min(PAGES.length - 1, i));
  cur = i;
  track.style.transform = `translateX(-${i * 100}%)`;
  const p = PAGES[i];

  crumb.innerHTML = `<span style="color:var(--accent);font-weight:600">${STRIP[p.id]||''}</span> ${p.nav}`;
  pageno.innerHTML = `<b>${i+1}</b> / ${PAGES.length}`;
  prog.style.width = `${((i + 1) / PAGES.length) * 100}%`;

  tocList.querySelectorAll('.toc-item').forEach(el => {
    const on = Number(el.dataset.jump) === i;
    el.classList.toggle('active', on);
    if(on){
      const r = el.getBoundingClientRect(), c = tocList.getBoundingClientRect();
      if(r.top < c.top + 40 || r.bottom > c.bottom - 40) el.scrollIntoView({block:'center', behavior:'smooth'});
    }
  });

  renderQs(p); syncPanel();

  const pageEl = track.children[i];
  if(pageEl){
    if(!opts.keepScroll) pageEl.scrollTop = 0;
    mountSandboxes(pageEl);
    // 触发问题页的渐入
    pageEl.querySelectorAll('.bigq').forEach(b => b.classList.add('shown'));
    // 页面浮入
    track.querySelectorAll('.page').forEach(el => el.classList.remove('active-page'));
    void pageEl.offsetWidth;
    pageEl.classList.add('active-page');
  }
  // 页码弹一下
  const pn = document.querySelector('#pageno');
  if(pn){ pn.classList.remove('pop'); void pn.offsetWidth; pn.classList.add('pop');
          setTimeout(()=>pn.classList.remove('pop'), 260); }
  if(!opts.silent) history.replaceState(null, '', '#' + p.id);
  syncProgress();
}

/* ---------- 事件 ---------- */
document.getElementById('toggle-toc').onclick = () => tocEl.classList.toggle('hidden');
document.getElementById('qpanel-close').onclick = () => { qOpen = false; syncPanel(); };
qfab.onclick = () => { qOpen = true; syncPanel(); };

document.addEventListener('click', e => {
  const j = e.target.closest('[data-jump]');
  if(j && !j.disabled){ goTo(Number(j.dataset.jump)); return; }
  const d = e.target.closest('.dnode[data-goto]');
  if(d){
    const idx = PAGES.findIndex(p => p.id === d.dataset.goto);
    if(idx >= 0) goTo(idx);
  }
});

document.addEventListener('keydown', e => {
  if(e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;
  if(e.key === 'ArrowRight' || e.key === 'PageDown'){ e.preventDefault(); goTo(cur+1); }
  else if(e.key === 'ArrowLeft' || e.key === 'PageUp'){ e.preventDefault(); goTo(cur-1); }
  else if(e.key === 'Home'){ e.preventDefault(); goTo(0); }
  else if(e.key === 'End'){ e.preventDefault(); goTo(PAGES.length-1); }
  else if(e.key === 'Escape'){ qOpen = false; syncPanel(); }
});

let wheelLock = 0;
document.getElementById('viewport').addEventListener('wheel', e => {
  const pageEl = track.children[cur];
  if(!pageEl) return;
  if(Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
  const atBottom = pageEl.scrollTop + pageEl.clientHeight >= pageEl.scrollHeight - 3;
  const atTop = pageEl.scrollTop <= 3;
  if(e.deltaY > 18 && atBottom && Date.now() > wheelLock){ goTo(cur+1); wheelLock = Date.now() + 560; }
  else if(e.deltaY < -18 && atTop && Date.now() > wheelLock){ goTo(cur-1); wheelLock = Date.now() + 560; }
}, {passive:true});

let tx=0, ty=0;
const vp = document.getElementById('viewport');
vp.addEventListener('touchstart', e => { tx = e.touches[0].clientX; ty = e.touches[0].clientY; }, {passive:true});
vp.addEventListener('touchend', e => {
  const dx = e.changedTouches[0].clientX - tx;
  const dy = e.changedTouches[0].clientY - ty;
  if(Math.abs(dx) > 64 && Math.abs(dx) > Math.abs(dy)*1.7) goTo(dx < 0 ? cur+1 : cur-1);
}, {passive:true});

/* ---------- 启动 ---------- */
const totEl = document.getElementById('toc-prog-total');
if(totEl) totEl.textContent = TOTAL_TASKS;
const fromHash = PAGES.findIndex(p => p.id === location.hash.slice(1));
goTo(fromHash >= 0 ? fromHash : 0, {silent:true});
window.addEventListener('resize', syncPanel);

})();
