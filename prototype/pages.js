/* ============================================================
   第 1 章 · 页面数据
   每页：{id, group, nav, qs:[{tag,text}], html}
   group 用于大纲分组，按出现顺序自动成组
   ============================================================ */
const PAGES = [];

/* ---------- 00 · 结构总览（流程图） ---------- */
PAGES.push({
  id:'cover', group:'开篇', nav:'结构总览',
  qs:[
    {tag:'本章', text:'这一章的六个节点之间是什么关系？哪个是主线？'},
    {tag:'本章', text:'为什么把"好是面"放在第一块，而不是直接讲 RL？'}
  ],
  html:`
  <div class="cover">
    <div class="kicker">第 1 章 · 全课地基</div>
    <h1>好是一个区域，<br>而 SFT 只学到了一组点</h1>
    <div class="meta">课时 6h ｜ 前置：无 ｜ 无代码 ｜ 本章只建一张图</div>

    <p class="lead" style="max-width:640px;margin-bottom:20px">
      这一章只做一件事：把"为什么 SFT 不够"从一句口号，变成你能在纸上亲手画出来的图。
      后面十一章都建在这张图上。点图中任一节点可直接跳到对应小节。
    </p>

    <div class="legend">
      <span><i style="background:#c2410c"></i>论证主线 · 必须按序走完</span>
      <span><i style="background:#1d4ed8"></i>支撑事实 · 缺了论证不成立</span>
      <span><i style="background:#2f7d5d"></i>结论 · 通向第 2 章</span>
    </div>

    <svg class="diagram" viewBox="0 0 800 470" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="本章结构图">
      <defs>
        <marker id="ar-o" markerWidth="9" markerHeight="9" refX="7.5" refY="4.5" orient="auto">
          <path d="M0,0 L9,4.5 L0,9 z" fill="#c2410c"/>
        </marker>
        <marker id="ar-g" markerWidth="9" markerHeight="9" refX="7.5" refY="4.5" orient="auto">
          <path d="M0,0 L9,4.5 L0,9 z" fill="#b9b5ac"/>
        </marker>
      </defs>

      <!-- ============ 第一行：问题是什么 ============ -->
      <text x="24" y="20" font-size="10.5" letter-spacing="1.4" fill="#b0aca3">问题是什么</text>

      <g class="dnode" data-goto="p1">
        <rect x="24" y="32" width="240" height="74" rx="10" fill="#fdf0e8" stroke="#c2410c" stroke-width="1.5"/>
        <text x="42" y="58" font-size="13" font-weight="700" fill="#c2410c">① 求和号里只有 yᵢ</text>
        <text x="42" y="78" font-size="11.5" fill="#6b5b4f">SFT 的全部监督 = 数据里那 N 条</text>
        <text x="42" y="95" font-size="10.5" fill="#a89a8c">§3.1</text>
      </g>

      <g class="dnode" data-goto="p2">
        <rect x="24" y="130" width="240" height="82" rx="10" fill="#fdf0e8" stroke="#c2410c" stroke-width="1.5"/>
        <text x="42" y="156" font-size="13" font-weight="700" fill="#c2410c">② 好是面，数据是线</text>
        <text x="42" y="176" font-size="11.5" fill="#6b5b4f">10⁴⁰ 种合格 vs 数据里 3 条</text>
        <text x="42" y="196" font-size="10.5" fill="#a89a8c">§3.2　→ 点开看「什么叫线」</text>
      </g>

      <line x1="144" y1="106" x2="144" y2="128" stroke="#c2410c" stroke-width="2" marker-end="url(#ar-o)"/>

      <!-- ============ 第二行：为什么到不了 ============ -->
      <text x="24" y="242" font-size="10.5" letter-spacing="1.4" fill="#b0aca3">为什么现有办法到不了</text>

      <g class="dnode" data-goto="p3">
        <rect x="24" y="254" width="240" height="82" rx="10" fill="#fdf0e8" stroke="#c2410c" stroke-width="1.5"/>
        <text x="42" y="280" font-size="13" font-weight="700" fill="#c2410c">③ 交叉熵主动压低</text>
        <text x="42" y="300" font-size="11.5" fill="#6b5b4f">数据外的答案被推向概率 0</text>
        <text x="42" y="320" font-size="10.5" fill="#a89a8c">§3.3　★ 本章转折点</text>
      </g>

      <line x1="144" y1="212" x2="144" y2="252" stroke="#c2410c" stroke-width="2" marker-end="url(#ar-o)"/>

      <!-- 旁支：两个支撑事实 -->
      <g class="dnode" data-goto="p4">
        <rect x="316" y="130" width="212" height="82" rx="10" fill="#eaf0fe" stroke="#1d4ed8" stroke-width="1.5"/>
        <text x="334" y="156" font-size="12.5" font-weight="700" fill="#1d4ed8">三种扩充的边界</text>
        <text x="334" y="176" font-size="11.5" fill="#3b4a6b">加量 / 加多样性 / 拒绝采样</text>
        <text x="334" y="196" font-size="10.5" fill="#7d8bad">§3.4　都填不满面</text>
      </g>

      <g class="dnode" data-goto="p5">
        <rect x="316" y="254" width="212" height="82" rx="10" fill="#eaf0fe" stroke="#1d4ed8" stroke-width="1.5"/>
        <text x="334" y="280" font-size="12.5" font-weight="700" fill="#1d4ed8">人为什么写不出</text>
        <text x="334" y="300" font-size="11.5" fill="#3b4a6b">G-V gap：生成比判断贵 30–75×</text>
        <text x="334" y="320" font-size="10.5" fill="#7d8bad">支撑 §3.4 的根本原因</text>
      </g>

      <line x1="264" y1="171" x2="314" y2="171" stroke="#b9b5ac" stroke-width="1.5" stroke-dasharray="4 3" marker-end="url(#ar-g)"/>
      <path d="M422,212 V252" fill="none" stroke="#b9b5ac" stroke-width="1.5" stroke-dasharray="4 3" marker-end="url(#ar-g)"/>

      <!-- ============ 第三行：出路 ============ -->
      <text x="24" y="372" font-size="10.5" letter-spacing="1.4" fill="#b0aca3">出路</text>

      <g class="dnode" data-goto="p5">
        <rect x="24" y="384" width="504" height="66" rx="10" fill="#f2f8f4" stroke="#2f7d5d" stroke-width="1.8"/>
        <text x="42" y="410" font-size="13" font-weight="700" fill="#2f7d5d">④ 换成定义在整个空间上的打分函数</text>
        <text x="42" y="432" font-size="11.5" fill="#3f5a4c">从「一堆点」到「一张地形」——这就是 RL 的入口　·　§3.5 → 第 2 章</text>
      </g>

      <line x1="144" y1="336" x2="144" y2="382" stroke="#c2410c" stroke-width="2" marker-end="url(#ar-o)"/>

      <!-- 便利设施 -->
      <g class="dnode" data-goto="p6">
        <rect x="560" y="384" width="216" height="66" rx="10" fill="#f7f5f0" stroke="#c9c5bc" stroke-width="1.5" stroke-dasharray="4 3"/>
        <text x="578" y="408" font-size="12" font-weight="650" fill="#6b5b4f">四个模型都是谁</text>
        <text x="578" y="428" font-size="10.5" fill="#a89a8c">§3.6　便利设施，可后看</text>
      </g>
    </svg>

    <div class="note" style="margin-top:20px">
      <strong>为什么不直接从 RL 开始讲。</strong>
      如果先讲 RL，你会记住一堆符号（策略、优势、KL、裁剪），却不知道它们在对付什么。
      把"要对付的东西"先钉死，后面每个符号才有落点——这是本章存在的全部理由。
    </div>
  </div>`
});

/* ---------- 01 · 带着问题读 ---------- */
PAGES.push({
  id:'questions', group:'开篇', nav:'带什么问题读',
  qs:[{tag:'读法', text:'这四题答不出来，说明本章没通。读完请回来逐题自查。'}],
  html:`
  <div class="qpage">
    <div class="kicker">读之前 · 四个问题</div>
    <h2 style="margin-bottom:8px">带着这四个问题读</h2>
    <p class="lead" style="margin-bottom:22px">这一章的每一节，都在回答其中某一个。读完回来，四题都要能开口答。</p>

    <div class="bigq">
      <div class="bigq-n">1</div>
      <div class="bigq-t">"好"在数学上是什么形状？
        <span class="bigq-sub">读完你应该能在纸上把它画出来，并且说清楚它为什么不是一条线。</span></div>
    </div>
    <div class="bigq">
      <div class="bigq-n">2</div>
      <div class="bigq-t">SFT 的损失函数为什么<strong>结构上</strong>到不了那个形状？
        <span class="bigq-sub">注意"结构上"三个字——不是数据不够多，是形状不对。换更多数据也改不了。</span></div>
    </div>
    <div class="bigq">
      <div class="bigq-n">3</div>
      <div class="bigq-t">增加 SFT 数据的多样性，能走多远？天花板在哪？
        <span class="bigq-sub">这题直接决定你要不要继续往标注上投钱。</span></div>
    </div>
    <div class="bigq">
      <div class="bigq-n">4</div>
      <div class="bigq-t">那 RL 到底换了什么？
        <span class="bigq-sub">本章只给地图（换成了一个打分函数），第 2 章才给三条具体路子。</span></div>
    </div>

    <div class="note" style="margin-top:30px">
      <strong>一个提醒。</strong>本章不通，第 3 章的策略梯度就是背公式。
      策略梯度成立的前提是"π 是一个能在空间里游走的分布"，而"为什么要游走"，答案全在这里。
    </div>
  </div>`
});

/* ---------- 02 · §3.1 求和号里只有 yᵢ ---------- */
PAGES.push({
  id:'p1', group:'正文 · ① 问题的形状', nav:'① SFT 在拟合什么',
  qs:[
    {tag:'§3.1', text:'SFT 的损失函数里，到底有哪几项？'},
    {tag:'§3.1', text:'为什么说"数据外的好答案"在公式里找不到位置？'},
    {tag:'§3.1', text:'"拟合 p*" 这个说法到底哪里不够？'}
  ],
  html:`
  <div class="kicker">① ／ 论证起点</div>
  <h2>先把"SFT 在拟合什么"说到具体</h2>

  <p class="lead">不讨论 SFT 好不好，先把它的损失函数念一遍。</p>

  <div class="formula">
    L<sub>SFT</sub>(θ) = − E<sub>(x,y)∼𝒟</sub>[ log π<sub>θ</sub>(y | x) ]
  </div>

  <p>其中 𝒟 = {(xᵢ, yᵢ)}<sup>N</sup><sub>i=1</sub> 是人类写的 N 条（指令，回答）对。把内层期望按经验分布展开，就是一句很朴素的话：</p>

  <div class="formula">
    L<sub>SFT</sub>(θ) = (1/N) Σ<sub>i=1</sub><sup>N</sup> ( − log π<sub>θ</sub>(yᵢ | xᵢ) )
  </div>

  <p style="font-size:17.5px;margin-top:24px;color:var(--ink)">
    <strong>读这个式子，只读一件事：求和号里只有 yᵢ。</strong>
  </p>

  <p>yᵢ 是第 i 条数据里的那个回答。它不是"一个好回答"，它是"标注员那天下午写下的那一个回答"。</p>

  <p>求和号里没有任何一项在说"除了 yᵢ 之外，还有哪些回答也好"。一个回答 y′ 如果不在 𝒟 里，它在这条式子里<strong>根本没有出现</strong>——不是权重小，是<strong>不存在</strong>。</p>

  <div class="note">
    这个区别值得停一下。日常语境里"没被表扬"和"被批评"是两回事，但在 SFT 的损失里，
    "没出现在数据里" 就等于 "从来不存在"。梯度对它没有任何意见，既不说好，也不说坏。
  </div>

  <h3>这个视角的正式名字</h3>
  <p>CS336 把它叫做"拟合某个参考分布 p*"，并称之为 <strong>pure generative modeling perspective</strong>（纯生成建模视角）。</p>
  <p>用分布的语言说：SFT 在最小化 <code>KL(p* ‖ π_θ)</code>。它假设"人类写的数据就是从 p* 里采的样本"，于是只要 π_θ 逼近 p*，就大功告成。</p>

  <p><strong>这个假设在什么意义上成立，又在什么意义上不成立，就是本章要拆的东西。</strong>成立的层面：数据确实来自人类。不成立的层面：p* 能不能等于"好"。</p>

  <p class="src">依据：Stanford CS336, Lecture 15, "post-training"（S15 p.32, p.50）。此处只借用术语，论证由本章自己给出。</p>

  <div class="slot">
    <div class="slot-head">
      <span class="slot-tag">VIZ-1.1</span><span class="slot-type">可视化</span>
      <span class="slot-title">求和号里只有 yᵢ</span>
    </div>
    <dl>
      <dt>展示什么</dt><dd>左边是完整公式，右边把求和号"炸开"成 N 个并排小项，每一项贴着一张具体回答卡片（缩略的指令+回答对）</dd>
      <dt>动效</dt><dd>逐项高亮第 i 项 → 对应回答卡片亮起 → 同时从画面下方浮起几张灰色卡片，标注"不在数据集里的好回答"，它们在公式侧<strong>找不到任何对应项</strong>，闪两下后淡出</dd>
      <dt>结论</dt><dd>灰色卡片无论多好，公式里都没有属于它的位置</dd>
      <dt>文案</dt><dd>"SFT 的全部监督信号，就是这 N 张卡片。其余的回答，公式不知道它们存在。"</dd>
      <dt>设计注意</dt><dd>灰色卡片要用"淡出"而不是"划掉"，避免暗示"被惩罚了"。它要传达的是<strong>缺席</strong>，不是<strong>否定</strong>——否定的动效留到 VIZ-1.4 再用，那才是本章的转折点</dd>
    </dl>
  </div>`
});

/* ---------- 03 · §3.2 好是一个区域 ---------- */
PAGES.push({
  id:'p2', group:'正文 · ② 好是面', nav:'② 好是面，数据是线',
  qs:[
    {tag:'§3.2', text:'"合格"的回答有多少种？数据里同一个问题又有几条？'},
    {tag:'§3.2', text:'合格区域是点、线，还是面？凭什么说是面？'},
    {tag:'§3.2', text:'为什么数据点是"挤在一起"的，而不是均匀撒开的？'}
  ],
  html:`
  <div class="kicker">② ／ 本章核心</div>
  <h2>好是一个区域，数据是区域里的几根线</h2>

  <p class="lead">先给一个能用手算、能自己估的例子。不要急着接受比喻，先把数字摆出来。</p>

  <h3>一个可以自己估的例子</h3>
  <p>取一个具体 prompt：「用一句话解释什么是梯度下降。」把所有可能的回答（任意长度、任意措辞的 token 序列）看成巨大集合 𝒴。在里面划一个子集：</p>

  <div class="formula">
    𝒢(x) = { y ∈ 𝒴 : 人类认为 y 是合格的回答 }
  </div>

  <p>𝒢(x) 就是"好"。关键在于：<strong>它不是一条回答，它是一堆回答。</strong></p>

  <p>现在粗估它有多大。中文常用字约 3500 个，一句 20 字左右的解释，光字面组合就有天文数字级的空间；
  再把"换个比喻""先否定再纠正""举反例""用公式"这些<em>不同的讲法</em>算成不同区域——合格解释的数量级至少在 <strong>10⁴⁰</strong>。</p>

  <p>而任何一份真实的 SFT 数据集里，这一个 prompt 通常对应 <strong>3 到 5 条</strong>。</p>

  <table style="margin-top:18px">
    <tr><th style="width:52%">量</th><th>数值</th><th>来源</th></tr>
    <tr><td>人类会判为合格的回答数</td><td><strong>~10⁴⁰</strong></td><td>量级估计（见下）</td></tr>
    <tr><td>SFT 数据集中该 prompt 的条数</td><td><strong>~3</strong></td><td>业界标注实践常见值</td></tr>
    <tr><td>两者之比</td><td><strong>10⁻⁴⁰</strong></td><td>—</td></tr>
  </table>

  <p style="font-size:13px;color:var(--ink3);margin-top:-6px">
    数字不精确，但它要传达的不是精度，是量级关系：<strong>数据不是对"好"的采样，是对"好"的极稀疏抽样。</strong>
    只要结论是 10⁻ⁿ 而 n 远大于 1，本章后续论证都不受影响。
  </p>

  <h3>把它画出来</h3>
  <p>用二维平面画（真实维度极高，但二维已经足够说明全部问题）。横轴是详略程度，纵轴是抽象层级——这两个轴上的任何一点，都是一个完整回答：</p>

  <div class="card" style="padding:10px;background:#fbf9f5">
  <svg viewBox="0 0 660 350" width="100%" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="合格区域示意图">
    <line x1="46" y1="26" x2="46" y2="300" stroke="#c9c5bc" stroke-width="1"/>
    <line x1="46" y1="300" x2="640" y2="300" stroke="#c9c5bc" stroke-width="1"/>
    <text x="8" y="30" font-size="11" fill="#8a8a80">抽象</text>
    <text x="14" y="298" font-size="11" fill="#b0aca3">具体</text>
    <text x="560" y="322" font-size="11" fill="#8a8a80">详略 →</text>
    <text x="52" y="322" font-size="10.5" fill="#b0aca3">极简</text>
    <text x="566" y="322" font-size="10.5" fill="#b0aca3">完整推导</text>

    <ellipse cx="344" cy="164" rx="204" ry="116" fill="#f5f2ea" stroke="#c9c5bc" stroke-width="1.5" stroke-dasharray="5 4"/>
    <text x="344" y="36" font-size="11.5" fill="#8a8a80" text-anchor="middle">合格区域 𝒢(x) 的边界</text>

    <!-- 面里散布的"合格但不是数据"的点 -->
    <g fill="#c3bdb1">
      <circle cx="200" cy="92" r="2.8"/><circle cx="266" cy="126" r="2.8"/><circle cx="352" cy="82" r="2.8"/>
      <circle cx="424" cy="112" r="2.8"/><circle cx="470" cy="156" r="2.8"/><circle cx="186" cy="166" r="2.8"/>
      <circle cx="238" cy="208" r="2.8"/><circle cx="306" cy="238" r="2.8"/><circle cx="392" cy="246" r="2.8"/>
      <circle cx="458" cy="220" r="2.8"/><circle cx="508" cy="184" r="2.8"/><circle cx="164" cy="120" r="2.8"/>
      <circle cx="296" cy="144" r="2.8"/><circle cx="432" cy="192" r="2.8"/><circle cx="246" cy="262" r="2.8"/>
      <circle cx="496" cy="120" r="2.8"/><circle cx="154" cy="218" r="2.8"/><circle cx="360" cy="270" r="2.8"/>
      <circle cx="530" cy="212" r="2.8"/><circle cx="212" cy="252" r="2.8"/>
    </g>

    <!-- SFT 数据点：挤在一起 -->
    <g>
      <rect x="326" y="152" width="52" height="44" rx="10" fill="none" stroke="#c2410c" stroke-width="1.2" stroke-dasharray="3 3" opacity=".6"/>
      <path d="M330,168 l5.5,-12 l5.5,12 l-5.5,-3.6 z" fill="#c2410c"/>
      <path d="M346,176 l5.5,-12 l5.5,12 l-5.5,-3.6 z" fill="#c2410c"/>
      <path d="M338,190 l5.5,-12 l5.5,12 l-5.5,-3.6 z" fill="#c2410c"/>
    </g>
    <line x1="378" y1="174" x2="424" y2="150" stroke="#c2410c" stroke-width="1" stroke-dasharray="2 2"/>
    <text x="428" y="145" font-size="11" fill="#c2410c" font-weight="600">SFT 数据里的那 3 条</text>
    <text x="428" y="161" font-size="10.5" fill="#9c8574">彼此挨得很近</text>

    <!-- 标注：空隙 -->
    <line x1="112" y1="184" x2="160" y2="172" stroke="#b0aca3" stroke-width="1" stroke-dasharray="2 2"/>
    <text x="60" y="196" font-size="10.5" fill="#8a8a80">这里也是"好"，</text>
    <text x="60" y="210" font-size="10.5" fill="#8a8a80">数据里一条都没有</text>
  </svg>
  </div>

  <p><strong>三个读数，一个都不能漏：</strong></p>
  <ol>
    <li><strong>合格区域是一个面</strong>，不是一条线，也不是一个点。面里每一个位置，人类都会说"这可以"。</li>
    <li><strong>数据点是面里被抽到的几个位置</strong>，而且彼此挨得很近——因为标注员有共同的写作习惯、共同的模板、共同的审美。</li>
    <li><strong>点与点之间的空隙极大</strong>。空隙里那些位置同样是"好"，但数据集里一条都没有。</li>
  </ol>

  <div class="note">
    <strong>为什么点会挤在一起，这一点很关键。</strong>
    如果数据点在面里是均匀撒开的，那"多加数据"迟早能覆盖整个面。但事实不是：
    标注员被同一个内部规范约束、参照同一批示例、写同一类句式。所以点会<strong>聚成几条细带</strong>，而不是均匀分布。
    这就是下一节"线 vs 面"里"线"字的真正含义。
  </div>

  <div class="slot">
    <div class="slot-head">
      <span class="slot-tag">LAB-1.1</span><span class="slot-type">交互实验 · P0 必做</span>
      <span class="slot-title">亲手标注，看见面有多宽</span>
    </div>
    <dl>
      <dt>做什么</dt><dd>给 3 个 prompt，每个写出 3 条自己认可的回答。提交后点"看其他人写的"，展开 20 条同班答案</dd>
      <dt>要震惊的</dt><dd>20 条里没有一条和他重复，有几条他从未想到（用反例定义、先否定再纠正、换一个领域类比），而<strong>每一条他都认可</strong></dd>
      <dt>引导问题</dt><dd>① 你的 3 条和另外 17 条平均差多远？② 只有你的 3 条，模型写得出第 8 条吗？③ 把 23 条全放进去，第 200 条呢？</dd>
      <dt>目的</dt><dd>让"面"从比喻变亲历。交完答案会有个明显的不适："我认可它们，但我自己写不出来"——那就是 G-V gap 的体感</dd>
      <dt>设计注意</dt><dd>必须真的收集同学答案，不能用预置数据替代。这一步的说服力全部来自"这是真人写的"</dd>
    </dl>
  </div>`
});

/* ---------- 04 · §3.2.2 线 vs 面 ---------- */
PAGES.push({
  id:'p2b', group:'正文 · ② 好是面', nav:'② 什么叫"线"',
  qs:[
    {tag:'§3.2', text:'贴着"线"走，走到两根线之间的空隙会怎样？'},
    {tag:'§3.2', text:'"加数据能不能把线连成面"——答案为什么是不能？'},
    {tag:'§3.2', text:'尖峰分布和厚分布，在图上差在哪？'}
  ],
  html:`
  <div class="kicker">② ／ 定义</div>
  <h2>什么叫"线"，什么叫"面"</h2>

  <p>现在可以把这件事说准了：</p>

  <blockquote style="font-size:15.5px">
    好的内容是<strong>面</strong>。SFT 数据是面里的<strong>几条细带</strong>。<br>
    SFT 的训练，是让模型<strong>贴着这几条带走</strong>，走得非常稳。
  </blockquote>

  <p>"贴着走"在数学上有精确含义：模型学到的是一个<strong>尖峰分布</strong>——概率质量集中在数据点上，点之外是零。
  你要的则是<strong>厚分布</strong>——概率质量铺在整片面上，面内处处不为零。</p>

  <p>两者在行为上的差别，不是"质量高低"，而是<strong>出界会不会掉下去</strong>。</p>

  <div class="slot">
    <div class="slot-head">
      <span class="slot-tag">VIZ-1.3</span><span class="slot-type">动效</span>
      <span class="slot-title">贴着线走会怎样</span>
    </div>
    <dl>
      <dt>展示什么</dt><dd>同一个合格面上，叠两条模型输出分布：一条是贴着数据点的窄带（深色），一条是铺开在面里的厚分布（浅色）</dd>
      <dt>动效</dt><dd>一个小人从起点沿窄带前进，走得很稳；到两根带之间的位置时，脚下地面<strong>突然变成灰色（无概率质量），它掉了下去</strong>。切换到厚分布重放一遍，同样路线，它踩在浅色承托上走过去了</dd>
      <dt>结论</dt><dd>不是"窄带上的回答不好"，是窄带<strong>之外没有地面</strong></dd>
      <dt>文案</dt><dd>"SFT 教它在这些路上走得很稳。路与路之间，没有地面。"</dd>
      <dt>设计注意</dt><dd>两次播放必须用<strong>完全相同的路线和速度</strong>，只换分布。差别要全部来自分布本身，不能靠改路径制造效果</dd>
    </dl>
  </div>

  <h3>把区别做成可检验的表</h3>
  <p>这张表是本章的<strong>验收标准</strong>。能不看默写出来，本章就算通了。</p>

  <table>
    <tr><th style="width:20%"></th><th>线（SFT 能做到）</th><th>面（我们要的）</th></tr>
    <tr><td>学到的内容</td><td>数据里那几个具体回答的措辞</td><td>一个判断标准，能覆盖数据外的回答</td></tr>
    <tr><td>换个说法</td><td>概率掉到接近 0，输出质量随之崩</td><td>概率略降，但仍在合格区内</td></tr>
    <tr><td>加数据能改善</td><td>能，加得越多线越多、越密</td><td><strong>不需要</strong>——面本来就该被整体覆盖</td></tr>
    <tr><td>行为表现</td><td>句式套路化，怕出格，问两次答案几乎一样</td><td>同一意思有多种表达，问两次可能换个讲法</td></tr>
    <tr><td>数学形状</td><td>一组尖峰（Dirac 之和）</td><td>一片有厚度的连续分布</td></tr>
    <tr><td>见过新题</td><td>靠"题型相似"去匹配旧带子</td><td>靠"标准"去判断新答案行不行</td></tr>
  </table>

  <div class="note blue">
    <strong>第三行是最容易被忽略的一行。</strong>
    它说明"加数据"和"要面"不是同一件事在程度上的差别，而是<strong>方向上的差别</strong>：
    加数据把线变多、变密，但无论多密，线之间仍然有线。这是下一节 §3.4 的主题。
  </div>

  <div class="slot">
    <div class="slot-head">
      <span class="slot-tag">VIZ-1.6</span><span class="slot-type">对照卡 · 可翻面</span>
      <span class="slot-title">先猜再翻</span>
    </div>
    <dl>
      <dt>交互</dt><dd>表格逐行出现：先只显示"线的表现"，让学员先写下自己猜的"面是什么样"，再翻面看答案对照</dd>
      <dt>设计注意</dt><dd>"先猜再翻"本身就是生成效应，不是装饰。写下的猜测要保存，翻面后可对照，形成"我猜对了几行"的反馈</dd>
      <dt>最后一行</dt><dd>点开后从数字表切到图形：一边画 Dirac 梳（一排竖线），一边画连续曲面，<strong>同一坐标缩放</strong>——让学员亲眼看到竖线之间的空隙真的等于 0，而不是"很小"</dd>
    </dl>
  </div>`
});

/* ---------- 05 · §3.3 交叉熵为什么到不了面 ---------- */
PAGES.push({
  id:'p3', group:'正文 · ③ 为什么到不了', nav:'③ 交叉熵主动压低',
  qs:[
    {tag:'§3.3', text:'"数据外没有监督"和"数据外被主动压低"，差别在哪？'},
    {tag:'§3.3', text:'概率总和必须为 1，这一条约束带来了什么后果？'},
    {tag:'§3.3', text:'逐 token 分解，为什么会让"另一种好"被逐字惩罚？'}
  ],
  html:`
  <div class="kicker">③ ／ 本章转折点</div>
  <h2>交叉熵不只是"没监督"，它是<strong>主动压低</strong></h2>

  <p class="lead">上一节说"数据外的回答在公式里不存在"。听起来像是"没被训练到"，最多是"没学好"。
  事实上更严重：<strong>它会被主动推向零。</strong>这一节是本章的技术核心。</p>

  <h3>杀招一：概率归一化</h3>
  <p>语言模型的输出是一个概率分布，所有候选回答的概率加起来必须是 1：</p>

  <div class="formula">
    Σ<sub>y ∈ 𝒴</sub> π<sub>θ</sub>(y | x) = 1
  </div>

  <p>交叉熵损失只把 π(yᵢ|x) 往上推。但因为总和恒等于 1，<strong>把 yᵢ 推高，就必然把其他所有 y 压低</strong>。这是数学上的强制，不是实现上的选择。</p>

  <p>更精确地说，最小化 −log π(yᵢ|x) 的梯度是：</p>

  <div class="formula">
    ∇<sub>θ</sub> ( −log π<sub>θ</sub>(yᵢ|x) ) = − ∇<sub>θ</sub> log π<sub>θ</sub>(yᵢ|x)
    &nbsp;=&nbsp; π<sub>θ</sub>(·|x) − δ<sub>yᵢ</sub>
  </div>

  <p>这个梯度的意思是：<strong>把概率质量从"所有其他地方"整体搬到 yᵢ 身上</strong>。搬多少？搬掉 π(y|x) 那么多，
  对每一个 y 都搬一点——包括那些人类会判为合格、只是没被写进数据的 y。</p>

  <div class="note">
    <strong>这里是全章最容易误读的地方，值得反复看。</strong>
    直觉上大家会想："模型没在 y′ 上训练过，所以 y′ 的概率大概是随机初始化的水平吧。"
    不对。训练会<strong>持续从 y′ 上抽走概率质量</strong>，一直抽到它接近 0。
    y′ 不是"没被照顾到"，它是<strong>被每一个 batch 主动削掉一点</strong>。
  </div>

  <div class="slot">
    <div class="slot-head">
      <span class="slot-tag">VIZ-1.4</span><span class="slot-type">可视化 · 本章最重要</span>
      <span class="slot-title">概率质量被抽走，而不是"没流入"</span>
    </div>
    <dl>
      <dt>展示什么</dt><dd>一个固定容积的水箱系统：总水量恒为 1（对应 Σπ = 1）。水箱分成很多格，每格是一个候选回答；<strong>数据点所在的格是亮色，面内其他好答案是浅色，面外是灰色</strong></dd>
      <dt>动效</dt><dd>开始训练：亮格的水位持续上涨；同时<strong>所有其他格（包括浅色好答案）的水位同步下降</strong>。用泵和抽水管画出"水从别处被抽走"，管口明确连向亮格</dd>
      <dt>必须做的</dt><dd><strong>必须用"抽走"的动效，不能用"水没有流进来"的动效。</strong>这是本节唯一的教学要点——它要传达的是主动抽取，不是被动缺失</dd>
      <dt>结论</dt><dd>训练结束时，浅色好答案格的水位接近 0。它没有做错任何事，只是不在数据里</dd>
      <dt>文案</dt><dd>"总水量永远是 1。你把一格灌满，就是在把其他所有格抽干。"</dd>
      <dt>设计注意</dt><dd>① 总水量显示必须全程可见且恒为 100%，让"守恒"成为可核对的事实；② 抽水速度要可调，慢放时能看到浅色格的水位一格一格往下掉；③ 结尾给一个对照开关："如果不受总和为 1 约束" —— 显示一个假想的、所有好答案都水位饱满的画面，但标注"这不是概率分布，不可能存在"</dd>
    </dl>
  </div>

  <h3>杀招二：逐 token 分解</h3>
  <p>还没完。交叉熵是对整条序列算的，而序列概率是按 token 连乘分解的：</p>

  <div class="formula">
    log π<sub>θ</sub>(y | x) = Σ<sub>t=1</sub><sup>|y|</sup> log π<sub>θ</sub>(y<sub>t</sub> | x, y<sub>&lt;t</sub>)
  </div>

  <p>所以"提高 yᵢ 的概率"实际是"在<strong>每一个位置</strong>上提高 yᵢ 那个 token 的概率"。</p>

  <p>后果是：一个回答只要在某几个位置和 yᵢ 不同，它在这些位置的 token 就会被逐个压低。
  <strong>哪怕它整体上完全合格，哪怕它只是在开头换了个说法。</strong></p>

  <p>举例。数据里写的是：</p>

  <div class="card" style="font-family:ui-monospace,Menlo,monospace;font-size:13.5px;line-height:2;background:#fbf9f5">
    <div><span style="color:var(--good)">✓ 数据</span>&nbsp; 梯度下降是<strong>沿着负梯度方向</strong>逐步更新参数的方法。</div>
    <div><span style="color:var(--accent)">✗ 别处</span>&nbsp; 梯度下降是<strong>朝最陡下坡方向</strong>逐步更新参数的方法。</div>
  </div>

  <p>两句话意思一样，都合格。但第二句在"朝、最、陡、下、坡"这几个位置会被压低——
  而被压低的原因<strong>不是它错</strong>，是它没有出现在数据里。</p>

  <div class="note">
    <strong>这条推论是我自己从公式推的，讲义里没有直接这样表述。</strong>它成立的前提是逐 token 分解取对数后相加（上式），这一条是标准做法。
    可以参考 R03（InstructGPT）p.13 附近对 SFT 目标的描述来交叉验证。如果你接受这个推论，
    那"数据多样性"的天花板就有了一个比"数量不够"更硬的解释。
  </div>

  <h3>把两条杀招合起来看</h3>
  <table>
    <tr><th style="width:26%">机制</th><th>作用对象</th><th>后果</th></tr>
    <tr><td><strong>概率归一化</strong></td><td>整个回答空间 𝒴</td><td>任何不在数据里的回答，概率被主动抽向 0</td></tr>
    <tr><td><strong>逐 token 分解</strong></td><td>回答中的每个位置</td><td>只要局部措辞不同，好回答也会被逐点压低</td></tr>
    <tr><td style="background:#fdf0e8"><strong>合起来</strong></td><td style="background:#fdf0e8">所有"数据之外的好"</td><td style="background:#fdf0e8"><strong>不是没学到，是被训练过程主动推向零</strong></td></tr>
  </table>

  <p style="font-size:16.5px;margin-top:20px">
    所以"用更多数据"这条路，本质是在跟一个<strong>持续对抗性的机制</strong>赛跑：
    你每加一条数据，就同时给所有没加进去的好答案多压了一次。
  </p>

  <div class="slot">
    <div class="slot-head">
      <span class="slot-tag">LAB-1.4</span><span class="slot-type">交互实验 · P0 必做</span>
      <span class="slot-title">一格训练，看水位怎么被抽</span>
    </div>
    <dl>
      <dt>做什么</dt><dd>给一个极小的 toy 模型（5 个候选回答，手算级别的 softmax）。学员手动跑 1 步、5 步、20 步交叉熵更新，每一步都能看到 5 个概率的数值和柱形</dd>
      <dt>读数</dt><dd>目标回答概率从 0.2 涨到 0.85；<strong>另一个"同样合格但没在数据里"的回答从 0.2 掉到 0.01</strong>；总和始终 = 1.00</dd>
      <dt>必须看到</dt><dd>学员自己按"下一步"按钮看到那个数字在掉。不能自动播放——手动点 20 次的过程本身建立"持续对抗"的直觉</dd>
      <dt>引导问题</dt><dd>① 那个掉下去的回答，它做错了什么？② 如果我再加一条数据说它也好，会怎样？③ 两条数据互相拉扯，最后谁赢？</dd>
      <dt>设计注意</dt><dd>③ 的答案是"概率高的那条赢，因为梯度与概率成正比"。这个反直觉结论要让他自己算出来</dd>
    </dl>
  </div>`
});

/* ---------- 06 · §3.4 多样性的天花板 ---------- */
PAGES.push({
  id:'p4', group:'正文 · ③ 为什么到不了', nav:'③ 三种扩充都填不满',
  qs:[
    {tag:'§3.4', text:'加量、加多样性、拒绝采样，各自能走多远？'},
    {tag:'§3.4', text:'最强的第三种做法，天花板卡在哪？'},
    {tag:'§3.4', text:'"数据里也有多样性"这个说法错在哪？'}
  ],
  html:`
  <div class="kicker">③ ／ 反驳最常见的主张</div>
  <h2>三种"扩充数据"各能走到哪</h2>

  <p class="lead">最常见的反驳是："数据里其实也有多样性啊，多标一些、标得更花一些不就行了。"
  这句话值得认真对待——它在图上有确切含义，也有确切的上限。</p>

  <h3>先把反驳说完整</h3>
  <p>它包含三种具体操作，强度递增：</p>

  <table>
    <tr><th style="width:18%">操作</th><th style="width:18%">图上对应</th><th style="width:22%">能解决什么</th><th>天花板在哪</th></tr>
    <tr>
      <td><strong>加量</strong><br><span style="font-size:12px;color:var(--ink3)">同分布多标 10 倍</span></td>
      <td>在原数据点附近增加更多点</td>
      <td>让输出更稳定、更少跑偏</td>
      <td>面没有变宽，只是线更密了。空隙还在</td>
    </tr>
    <tr>
      <td><strong>加多样性</strong><br><span style="font-size:12px;color:var(--ink3)">不同标注员、不同风格、不同写法规范</span></td>
      <td>在面里其他位置再长出几条带</td>
      <td>模型不再那么死板，能说几种不同的话</td>
      <td>只能长到<strong>标注员想得到的位置</strong>。面边缘那些反直觉但同样好的点，没有人会主动写出来</td>
    </tr>
    <tr>
      <td><strong>蒸馏筛选</strong><br><span style="font-size:12px;color:var(--ink3)">拒绝采样 / best-of-N / RFT</span></td>
      <td>用模型自己的分布去面里找点，只保留好的</td>
      <td>覆盖面显著大于人工写，成本也低</td>
      <td>只能找到<strong>模型自己已经采得到的点</strong>。采不到的好答案，永远进不了候选集</td>
    </tr>
  </table>

  <p><strong>第三种最强，也最值得看仔细。</strong>它的流程是：让当前模型采样 N 条 → 用某个判据筛掉差的 → 把好的拿去做 SFT。
  这已经用上了"判断比生成便宜"这个杠杆，所以覆盖面远好于人工标注。</p>

  <p>但它的闭环是：<strong>采样用的是当前模型，筛选后训练的还是当前模型。</strong>
  它能做的，只是把模型已经偶发采到的好答案挑出来、放大。模型<strong>从没采到过</strong>的答案，
  无论多好，都不会出现在候选集里——因为候选集的定义就是"模型采出来的那些"。</p>

  <p>用一个更直接的说法：</p>
  <div class="formula" style="font-size:15.5px">
    拒绝采样的覆盖面 ≤ 当前模型支撑集 supp(π<sub>θ</sub>)
  </div>

  <p>而 SFT 的下一步，把分布又收窄回尖峰。所以这条路会<strong>收敛到平台</strong>——第五节会给出这个平台的实测形态。</p>

  <div class="note">
    <strong>"数据里有多样性"这句话哪里错了？</strong>它没错，是<strong>不完整</strong>。
    数据里确实有多个点，但它们都挤在"标注员想得到"的那一小片里。多样性是在<strong>有限范围内枚举</strong>，
    而不是<strong>覆盖</strong>。用本章的图说：你在加粗那几条带，没有在铺满整个面。
  </div>

  <div class="slot">
    <div class="slot-head">
      <span class="slot-tag">LAB-1.2</span><span class="slot-type">交互实验 · P1</span>
      <span class="slot-title">三种扩充的模拟器</span>
    </div>
    <dl>
      <dt>做什么</dt><dd>固定一片椭圆合格面 + 三个独立按钮：加量 / 加多样性 / 拒绝采样。每个按钮都能一直按到收敛</dd>
      <dt>读数</dt><dd>加量：数据量 +1000，覆盖率 0.4%，曲线平得像直线；加多样性：覆盖率 12%，标注"上限 32%"；拒绝采样连跑 5 轮：覆盖率曲线前两轮陡升，之后<strong>收敛到平台</strong></dd>
      <dt>必须看到</dt><dd>三个都按到底后，"面边缘剩余区域"始终填不满。留一块灰色未覆盖区，鼠标悬停时显示"这片区域的好答案，你想得到吗？想不到。"</dd>
      <dt>目的</dt><dd>把"天花板"从一句结论，变成他亲手按出来的收敛曲线</dd>
      <dt>设计注意</dt><dd>拒绝采样那一栏要画出"每轮新增覆盖率"的曲线，让边际收益递减可见。这比只显示总覆盖率有说服力得多</dd>
    </dl>
  </div>

  <div class="slot">
    <div class="slot-head">
      <span class="slot-tag">VIZ-1.5</span><span class="slot-type">可视化</span>
      <span class="slot-title">点越密，越像面（但还不是面）</span>
    </div>
    <dl>
      <dt>展示什么</dt><dd>三格并排：左格 3 个点，中格 300 个点，右格 30000 个点，全部落在同一片面上</dd>
      <dt>动效</dt><dd>点数量逐步增加，视觉上中格已经"像一片面"了；此时叠加一条消息："把点数继续加到 10⁹，格子之间的空隙仍然存在，因为它们是零测度集"</dd>
      <dt>结论</dt><dd>视觉上的"像"不等于数学上的"是"。加密是把空隙变小，不是把空隙消灭</dd>
      <dt>设计注意</dt><dd>这一格必须配一个"放大镜"开关：放大到点与点之间，看到空隙里其实是空的（概率 = 0）。<strong>不放大就看不出问题</strong>——这正是很多人的直觉陷阱所在</dd>
    </dl>
  </div>`
});

/* ---------- 07 · §3.5 怎么才能得到面 ---------- */
PAGES.push({
  id:'p5', group:'正文 · ④ 出路', nav:'④ 怎么才能得到面',
  qs:[
    {tag:'§3.5', text:'要覆盖整个面，需要什么样的信号？'},
    {tag:'§3.5', text:'什么叫"打分函数"，它和 SFT 的信号差在哪？'},
    {tag:'§3.5', text:'为什么"好是一个判断标准"这句话能救我们？'}
  ],
  html:`
  <div class="kicker">④ ／ 出路</div>
  <h2>要得到面，得换一种信号</h2>

  <p class="lead">到现在为止的结论是负面的：靠"逐条示范"拿不到面，因为示范天生是点，而交叉熵又主动把点之外的东西抽干。
  那出路只能在<strong>信号的形式</strong>上换。</p>

  <h3>把两种信号并排放</h3>

  <table>
    <tr><th style="width:16%"></th><th>SFT 的信号</th><th>想要的信号</th></tr>
    <tr><td>信号形式</td><td>一条具体回答 y</td><td>对任意回答 y 的一个分数 r(x, y)</td></tr>
    <tr><td>定义域</td><td>数据集里那 N 条</td><td><strong>整个 𝒴</strong></td></tr>
    <tr><td>能表达"这样也好"</td><td>不能（只能说"有这条"）</td><td>能（分数高就行）</td></tr>
    <tr><td>能表达"这样不好"</td><td>不能</td><td>能（分数低）</td></tr>
    <tr><td>对数据外的 y 有意见吗</td><td>没有，且被归一化压制</td><td><strong>有，而且直接给分</strong></td></tr>
    <tr><td>几何形状</td><td>几个尖峰</td><td>覆盖全域的<strong>地形</strong></td></tr>
  </table>

  <p style="font-size:16.5px;margin-top:20px">
    <strong>关键差别不在"信号强弱"，在"信号的定义域"。</strong>
    一个是 N 个点上的值，一个是整个空间上的函数。
  </p>

  <h3>这个地形长什么样</h3>
  <p>把这个打分函数想成一张地形图：每个回答是一块地面，分数是海拔。合格区域就是<strong>一块高原</strong>——
  高原上处处不低，高原外陡降。</p>
  <p>模型要做的，不是"复刻某几个脚印"，而是<strong>学会待在这块高原上</strong>。它可以在高原上自由走动，
  每一步都还是好答案。这正是"面"的工程含义。</p>

  <div class="slot">
    <div class="slot-head">
      <span class="slot-tag">VIZ-1.7</span><span class="slot-type">可视化</span>
      <span class="slot-title">从「几个脚印」到「一张地形图」</span>
    </div>
    <dl>
      <dt>展示什么</dt><dd>同一个二维空间，两种表示：左图是平地上几个孤立脚印（SFT 数据），右图是同一空间上叠出的海拔地形，高原区域即合格区</dd>
      <dt>动效</dt><dd>先显示脚印，说明"这就是 SFT 看到的全部"；然后地形从下往上"长"出来，把脚印包在高原里，同时高原上浮现出无数新的可行位置</dd>
      <dt>结论</dt><dd>同样的信息量下，地形表达的东西比脚印多得多</dd>
      <dt>文案</dt><dd>"不是给了更多数据，是换了一种描述方式。"</dd>
      <dt>设计注意</dt><dd>要强调"地形不是从脚印推出来的"。否则学员会以为"只要数据够多就能自动长出地形"，那就绕回了 §3.4 的坑</dd>
    </dl>
  </div>

  <h3>这个打分函数从哪来</h3>
  <p>这是第 2 章的全部内容，这里只给三个方向的名字，让你知道路是通的：</p>
  <ol>
    <li><strong>让人来打分</strong>（RLHF）：训一个奖励模型 r<sub>φ</sub>。优点是通用，缺点是贵、可被利用。</li>
    <li><strong>让程序来判定</strong>（RLVR）：答案对不对可以跑测试验证。优点便宜且准，缺点是只适用于可验证任务。</li>
    <li><strong>让 AI 来打分</strong>（RLAIF）：用另一个模型当评委。介于两者之间。</li>
  </ol>
  <p>三者在算法层面几乎一样，<strong>区别只在分数从哪来</strong>。所以本章的结论对三条路都成立：
  只要你有能力对整个 𝒴 给分，你就能拿到面。</p>

  <div class="note good">
    <strong>本章的收束。</strong>
    SFT 的问题是"信号只定义在数据点上"。RL 的做法是"信号定义在整个空间上"。
    换掉这一件事，整个几何形状就变了——从几个点，到一张地形。这就是为什么需要 RL。
  </div>`
});

/* ---------- 08 · §3.6 这些模型都是谁 ---------- */
PAGES.push({
  id:'p6', group:'正文 · ⑤ 便利设施', nav:'⑤ 四个模型都是谁',
  qs:[
    {tag:'§3.6', text:'actor / reference / reward / critic，各自是谁、冻结还是更新？'},
    {tag:'§3.6', text:'reward model 是在什么时候训好的？'},
    {tag:'§3.6', text:'post-train 四阶段和这四个模型是什么关系？'}
  ],
  html:`
  <div class="kicker">⑤ ／ 便利设施</div>
  <h2>这些模型都是谁</h2>

  <p class="lead">前面的论证只用了"信号定义域"这一个概念，不需要认识任何模型。
  但往下读（第 2 章起）会反复出现四个名字，这里一次性对齐。看不懂就跳过，回头看第 2 章时会自然明白。</p>

  <h3>post-train 的四个阶段</h3>
  <table>
    <tr><th style="width:16%">阶段</th><th style="width:26%">做什么</th><th>在本章框架里的位置</th></tr>
    <tr><td><strong>1. SFT</strong></td><td>在示范数据上做监督微调</td><td>就是本章批评的对象：只能得到点</td></tr>
    <tr><td><strong>2. 奖励建模</strong></td><td>用人类偏好对训一个 r<sub>φ</sub></td><td>造出"定义在 𝒴 上的打分函数"</td></tr>
    <tr><td><strong>3. RL</strong></td><td>用 r<sub>φ</sub> 做 PPO / GRPO 优化</td><td>让模型在高原上走动，而不是复刻脚印</td></tr>
    <tr><td><strong>4. 迭代</strong></td><td>重新采样、重新标注、再训</td><td>扩大高原的边界（对应 §3.4 第三种做法）</td></tr>
  </table>

  <h3>四个模型，三条规矩</h3>
  <table>
    <tr><th style="width:20%">名字</th><th style="width:22%">是什么</th><th style="width:16%">训练中</th><th>一句话职责</th></tr>
    <tr><td><strong>actor</strong> π<sub>θ</sub></td><td>被训练的语言模型本身</td><td style="color:var(--good);font-weight:650">更新</td><td>生成回答，也是最终交付物</td></tr>
    <tr><td><strong>reference</strong> π<sub>ref</sub></td><td>SFT 完成后的一份冻结副本</td><td style="color:var(--ink3)">冻结</td><td>当"别跑太远"的锚，KL 惩罚对着它算</td></tr>
    <tr><td><strong>reward</strong> r<sub>φ</sub></td><td>奖励模型</td><td style="color:var(--ink3)">冻结</td><td>给任意 (x, y) 打分——就是本章要的那个地形</td></tr>
    <tr><td><strong>critic</strong> V<sub>ψ</sub></td><td>价值模型</td><td style="color:var(--good);font-weight:650">更新</td><td>估计"当前状态值多少"，用来算优势。GRPO 把它删了</td></tr>
  </table>

  <div class="note">
    <strong>三条规矩看这张表就够了：</strong>
    ① <strong>reward model 在 RL 开始前就训完了</strong>，RL 期间一动不动——它是个裁判，不是运动员；
    ② <strong>reference 是 SFT 那一刻的快照</strong>，用来防止 actor 为了刷分把语言能力搞崩；
    ③ <strong>critic 是唯一"可删"的</strong>，GRPO 用组内相对比较替代它，省一半显存——这是第 8 章的主题。
  </div>

  <p>记住这张表，第 2 章讲三条路子时就能对上号：三条路的差别<strong>只在于 r 从哪里来</strong>，四个模型的骨架完全相同。</p>

  <div class="slot">
    <div class="slot-head">
      <span class="slot-tag">VIZ-1.8</span><span class="slot-type">可视化</span>
      <span class="slot-title">四个模型的数据流</span>
    </div>
    <dl>
      <dt>展示什么</dt><dd>一张四节点图：prompt x → actor π<sub>θ</sub> → 回答 y → 同时送进 r<sub>φ</sub>（出分数）和 π<sub>ref</sub>（出 KL）。虚线标出"冻结"的三处</dd>
      <dt>动效</dt><dd>训练一步：actor 更新（节点边框闪一下），其余三个不动。连续跑 5 步，让"只有 actor 在变"这件事被看见</dd>
      <dt>结论</dt><dd>RL 训练期间，系统里只有一个东西在变</dd>
      <dt>文案</dt><dd>"四个模型，一个在动。其余三个是尺子。"</dd>
      <dt>设计注意</dt><dd>critic 用虚线框表示"可拆"，并注明"GRPO 已拆"。不要在这一章解释怎么拆</dd>
    </dl>
  </div>`
});

/* ---------- 09 · 材料清单 ---------- */
PAGES.push({
  id:'reading', group:'收束 · 检验', nav:'读什么、别读什么',
  qs:[
    {tag:'材料', text:'本章必读的是哪几页？大概多久？'},
    {tag:'材料', text:'哪些论文现在读会误导我？'}
  ],
  html:`
  <div class="kicker">材料清单</div>
  <h2>读什么，以及暂时别读什么</h2>

  <p class="lead">本章需要的证据只有两处，都在 CS336 的讲义里。论文留到后面的章节。</p>

  <h3>必读（约 40 分钟）</h3>
  <table>
    <tr><th style="width:34%">材料</th><th style="width:16%">页码</th><th>读它为了什么</th></tr>
    <tr>
      <td>CS336 · Lecture 15<br><span style="font-size:12px;color:var(--ink3)">post-training 总览</span></td>
      <td>p.28–36</td>
      <td>确认三件事：SFT 被表述为"拟合参考分布 p*"、post-train 的四阶段划分、RL 阶段的目标形式</td>
    </tr>
    <tr>
      <td>CS336 · Lecture 15<br><span style="font-size:12px;color:var(--ink3)">G-V gap</span></td>
      <td>p.33</td>
      <td>拿到 30–75× 这个成本比的出处。这是 §3.2 之外唯一的外部事实</td>
    </tr>
    <tr>
      <td>CS336 · Lecture 15<br><span style="font-size:12px;color:var(--ink3)">p* 视角的局限</span></td>
      <td>p.50</td>
      <td>讲义自己指出"纯生成建模视角"不够用。本章的论证就是把这个"不够用"说具体</td>
    </tr>
  </table>

  <h3>可选（30–60 分钟）</h3>
  <ul>
    <li><strong>R03 · InstructGPT</strong> §3.1（p.12–13）：看 SFT 目标的原始表述，交叉验证 §3.3 的逐 token 推论。</li>
    <li><strong>R01 · Tülu 3</strong> §2：看工业界真实的四阶段流水线长什么样，验证 §3.6 那张表。</li>
  </ul>

  <h3>明确别现在读</h3>
  <table>
    <tr><th style="width:32%">材料</th><th>为什么现在读会误导</th></tr>
    <tr><td>PPO 原论文</td><td>你还没有"为什么需要换信号"的问题意识，读到的全是超参数和裁剪细节</td></tr>
    <tr><td>GRPO / DAPO 等改进算法</td><td>它们是"在已有骨架上做减法"，骨架没立住时看，只会记住一堆技巧</td></tr>
    <tr><td>各类 RLHF 综述</td><td>综述会把所有争论摊平。现在读，你会失去"这条路为什么必须走"的紧张感</td></tr>
  </table>

  <div class="note blue">
    <strong>一个方法建议。</strong>本章只有两处外部事实（G-V gap 的倍数、四阶段的划分），其余全部是可自己推导的。
    读的时候不妨先遮住结论，自己往下推一遍，再对照。推错了比读对了更有价值。
  </div>`
});

/* ---------- 10 · 常见误解 ---------- */
PAGES.push({
  id:'myths', group:'收束 · 检验', nav:'五个常见误解',
  qs:[
    {tag:'辨析', text:'"数据量不够"和"信号形式不对"，怎么区分？'},
    {tag:'辨析', text:'"SFT 数据里也有多样性"这句话，错在哪？'},
    {tag:'辨析', text:'为什么说"用 RL 就是为了省钱"是误解？'}
  ],
  html:`
  <div class="kicker">常见误解</div>
  <h2>五个常见误解</h2>

  <p class="lead">这一页的用处是：当你在别处听到这些说法时，能立刻分辨它错在哪一层。</p>

  <div class="card">
    <h4>误解 1 ｜ "数据量不够。再把数据加到百万级就好了。"</h4>
    <p style="margin-bottom:0">错在把<strong>程度问题</strong>当成了<strong>形式问题</strong>。加数据能让线更密，不能把线连成面。
    而且加了数据还多了一个副作用：每加一条，所有没加进去的好答案都被多压了一次（§3.3 杀招一）。
    <strong>判定方法</strong>：如果瓶颈是形式，那"加 10 倍数据后测试集分布外的表现"应该基本不变——可以实测。</p>
  </div>

  <div class="card">
    <h4>误解 2 ｜ "SFT 数据里本来就有多样性，不同标注员写法不同。"</h4>
    <p style="margin-bottom:0">这句话<em>没错但不完整</em>。多样性确实存在，但它是在<strong>标注员想得到的范围</strong>内枚举。
    用图说：你在多加粗几条带，没有铺满整个面。真正的检验是：把数据里所有回答都摊开，找出一个"好但不像它们中任何一个"的回答——
    这样的回答在数据里通常一条都没有。</p>
  </div>

  <div class="card">
    <h4>误解 3 ｜ "用 RL 是为了省钱，因为标注比打分贵。"</h4>
    <p style="margin-bottom:0">省钱是<strong>结果</strong>，不是<strong>理由</strong>。真正的理由在信号的定义域：
    打分函数能对任意 y 给意见，示范只能给出具体的 y。
    就算标注完全免费、无限量，SFT 仍然到不了面——因为交叉熵会把数据外的东西抽干。<strong>这一点和成本无关。</strong></p>
  </div>

  <div class="card">
    <h4>误解 4 ｜ "RL 会激发模型本来不会的能力。"</h4>
    <p style="margin-bottom:0">大概率不会。RL 主要在<strong>已有能力里做选择</strong>——把偶发采到的好答案放大。
    这就是 §3.4 第三种做法的天花板，也是 R1-Zero 之外所有工作都要保留冷启动 SFT 的原因。
    更准确的说法是：RL <strong>重新分配了概率质量</strong>，而不是凭空造出新能力。（R1 §3, p.6 有论文自陈）</p>
  </div>

  <div class="card">
    <h4>误解 5 ｜ "SFT 之后模型变差，是灾难性遗忘。"</h4>
    <p style="margin-bottom:0">不完全是。本章给的机制是：交叉熵把所有非数据答案的概率抽走，
    其中就包括模型预训练时本来就会的答法。所以"变差"里有一部分不是<strong>忘</strong>，是<strong>被主动压低</strong>。
    这个区别有实操意义：遗忘靠混数据缓解，主动压低要靠限制更新幅度（KL 约束）缓解——后者是第 5 章的内容。</p>
  </div>`
});

/* ---------- 11 · 自测三层 ---------- */
PAGES.push({
  id:'quiz', group:'收束 · 检验', nav:'自测：三层九题',
  qs:[
    {tag:'自测', text:'复述层、应用层、判断层，我各能答到哪一层？'},
    {tag:'自测', text:'不看书，我能把"线 vs 面"那张表默写出来吗？'}
  ],
  html:`
  <div class="kicker">自测</div>
  <h2>三层九题，全部要不看书答对</h2>

  <p class="lead">复述层只是及格线。真正决定"通没通"的是判断层——那几题没有标准答案，但有"够不够格"的标准。</p>

  <h3>第一层 · 复述（能背下来就算过）</h3>

  <p><strong>Q1.</strong> 写出 SFT 的损失函数，并指出求和号里只有什么。</p>
  <details><summary>参考答案</summary><div class="ans">
    L(θ) = −(1/N) Σ<sub>i</sub> log π<sub>θ</sub>(yᵢ|xᵢ)。求和号里只有数据里的 yᵢ，没有任何项涉及数据外的回答。
    数据外的 y 在这条式子里<strong>不存在</strong>——不是权重小，是没有这一项。
  </div></details>

  <p style="margin-top:20px"><strong>Q2.</strong> 为什么说"合格是一个面而不是一条线"？给出至少两条理由。</p>
  <details><summary>参考答案</summary><div class="ans">
    ① 数量级：同一个 prompt 的合格回答数在 10⁴⁰ 量级，而数据里只有 3–5 条；
    ② 可替换性：换措辞、换比喻、换讲法，人类仍然判为合格，说明合格性由<strong>标准</strong>决定而不是由<strong>措辞</strong>决定；
    ③ 数据点聚集：标注员受共同规范约束，写的点挤在几条细带里，带之外大片区域同样合格但无人写。
  </div></details>

  <p style="margin-top:20px"><strong>Q3.</strong> 交叉熵除了"对数据外没有监督"，还做了什么？</p>
  <details><summary>参考答案</summary><div class="ans">
    <strong>主动压低。</strong>因为 Σπ = 1，提高 π(yᵢ) 必然压低其他所有 y 的概率。
    梯度形如 π(·|x) − δ<sub>yᵢ</sub>，等于把质量从所有别处搬到 yᵢ。
    再叠加逐 token 分解，局部措辞不同也会被逐点压低。<strong>这是本章最关键的一步。</strong>
  </div></details>

  <h3>第二层 · 应用（能算、能推）</h3>

  <p><strong>Q4.</strong> 一个 toy 模型有 4 个候选回答，初始概率均为 0.25。对回答 A 做一步交叉熵更新后，A 变成 0.4。另外三个各变成多少？</p>
  <details><summary>参考答案</summary><div class="ans">
    各变成 0.2。因为总和恒为 1：其他三个共分 0.6，均匀削减后各 0.2。
    <strong>要点</strong>：另外三个中如果有"同样合格但不在数据里"的，它也被削了——这就是主动压低的手算版本。
  </div></details>

  <p style="margin-top:20px"><strong>Q5.</strong> 用拒绝采样跑 5 轮，覆盖率曲线的一般形态是什么？为什么？</p>
  <details><summary>参考答案</summary><div class="ans">
    前一两轮陡升，之后<strong>收敛到平台</strong>。
    因为候选集恒为"当前模型采得到的样本"，模型支撑集在每轮 SFT 后反而收窄（又变成尖峰），
    所以能新增覆盖只会递减，不会无限增长。
  </div></details>

  <p style="margin-top:20px"><strong>Q6.</strong> 有人说"SFT 后模型答得更差了，是灾难性遗忘"。用本章机制给出一个更准确的解释。</p>
  <details><summary>参考答案</summary><div class="ans">
    其中一部分是<strong>被主动压低</strong>而非遗忘：预训练时本来会的好答法，因为不在 SFT 数据里，
    概率被归一化约束持续抽向 0。区别在于缓解手段不同——遗忘靠混数据，主动压低靠限制更新幅度（KL）。
  </div></details>

  <h3>第三层 · 判断（没有标准答案，看论证质量）</h3>

  <p><strong>Q7.</strong> 如果你有无限预算、可以雇佣 1000 名专家标注 10 年，SFT 能到面吗？说明理由。</p>
  <details><summary>看评分要点</summary><div class="ans">
    关键不在结论，在<strong>是否区分了两个问题</strong>：
    "数据能否覆盖更多点"（能，但仍是点集）与"损失函数能否表达面"（不能，与数据量无关）。
    能同时说出"数据量解决了什么"和"数据量解决不了什么"的，算通。
    只答"不能，因为是线"而没有机制论证的，算没过——那只是在背结论。
  </div></details>

  <p style="margin-top:20px"><strong>Q8.</strong> 什么情况下你会说"SFT 也许就够了，不必上 RL"？给出一个具体场景。</p>
  <details><summary>看评分要点</summary><div class="ans">
    好答案接近<strong>唯一</strong>的任务：格式转换、抽取、按照给定模板填表、翻译的固定语体。
    这些任务里"面"很窄，几条线就足以覆盖。能举出具体例子并说明"为什么这里的面窄"的，算通。
    加分项：指出这类任务用 SFT 更便宜、更可控、也更不容易被奖励利用。
  </div></details>

  <p style="margin-top:20px"><strong>Q9.</strong> 用一句话向完全没学过 ML 的人解释"为什么 SFT 之后还要 RL"。不许用"分布""梯度""概率"。</p>
  <details><summary>看评分要点</summary><div class="ans">
    合格的答案大致是："教人做菜时，你只能给他看几道你做的菜，他就照着那几道菜背；但你想要的是他会做菜——
    那就得让他自己做，然后你尝一口告诉他好不好。尝比做便宜得多。"
    <b>要点</b>：必须同时抓住"示范是点"和"判断是广播式的"两件事。只要有一个漏了，说明还没真懂。
  </div></details>`
});

/* ---------- 12 · 可证伪判断 ---------- */
PAGES.push({
  id:'falsify', group:'收束 · 检验', nav:'本章的可证伪判断',
  qs:[
    {tag:'可证伪', text:'本章的核心主张，怎么用实验打它？'},
    {tag:'可证伪', text:'如果哪个结果出现，说明本章是错的？'}
  ],
  html:`
  <div class="kicker">可证伪判断</div>
  <h2>本章的主张，怎么被证伪</h2>

  <p class="lead">一个只讲道理、无法被实验打翻的说法，不值得你记住。
  这一页把本章的主张翻译成三个可执行的实验，并写明"什么结果说明我错了"。</p>

  <table>
    <tr>
      <th style="width:16%">主张</th><th style="width:38%">实验</th><th>证伪条件</th>
    </tr>
    <tr>
      <td><strong>F1</strong><br>加数据不能替代要面</td>
      <td>固定模型规模与训练步数，SFT 数据量 ×1 / ×10 / ×100。在<strong>同分布</strong>测试集和<strong>构造的分布外</strong>测试集上分别评测</td>
      <td>如果数据 ×100 后分布外指标出现<strong>显著且持续的提升</strong>（而不是提前饱和），F1 被证伪</td>
    </tr>
    <tr>
      <td><strong>F2</strong><br>交叉熵会主动压低数据外的好答案</td>
      <td>构造两组同样合格的回答 A、B，只把 A 放进 SFT 数据。训前训后分别测 π(B|x)</td>
      <td>如果 π(B|x) <strong>没有下降或反而上升</strong>，F2 被证伪。<br><span style="font-size:12px;color:var(--ink3)">预期结果：显著下降</span></td>
    </tr>
    <tr>
      <td><strong>F3</strong><br>拒绝采样会收敛到平台</td>
      <td>拒绝采样连跑 ≥6 轮，每轮记录相对上一轮的<strong>新增覆盖率</strong>与分布外指标</td>
      <td>如果新增覆盖率<strong>长期不衰减</strong>（每轮都保持相近增量），F3 被证伪</td>
    </tr>
  </table>

  <div class="note">
    <strong>F2 是最便宜的实验，也最值得先做。</strong>它不需要训练大模型，一个小模型 + 5 个候选回答就能验证。
    如果 F2 的结果符合预期，本章的核心机制就站住了；如果不符合，那后面的所有章节都要重新检查前提。
  </div>

  <h3>本章没有主张的东西</h3>
  <p>为了不被误读，明确列出本章<strong>不</strong>声称的内容：</p>
  <ul>
    <li>没有声称"RL 一定比 SFT 好"——只说两者的信号定义域不同。</li>
    <li>没有声称"面的边界清晰"——实际中合格区是模糊的、有争议的，本章为了可画做了简化。</li>
    <li>没有声称"数据多样性没用"——它有用，只是上限由"标注员想得到的范围"决定。</li>
    <li>没有声称"RL 能造出新能力"——见误解 4。</li>
  </ul>`
});

/* ---------- 13 · 槽位总表 ---------- */
PAGES.push({
  id:'slots', group:'收束 · 检验', nav:'槽位总表 · 给实现方',
  qs:[
    {tag:'实现', text:'本章一共几个可视化槽位、几个交互槽位？'},
    {tag:'实现', text:'哪些是 P0 必做，哪些可以后补？'}
  ],
  html:`
  <div class="kicker">槽位总表</div>
  <h2>本章的可视化与交互槽位</h2>

  <p class="lead">共 10 个槽位：6 个可视化 + 4 个交互实验。P0 是<strong>不做就讲不通</strong>的，
  P1 是显著提升说服力的，P2 是锦上添花。</p>

  <table>
    <tr><th style="width:14%">编号</th><th style="width:12%">类型</th><th style="width:34%">标题</th><th style="width:8%">优先级</th><th>它承载的那个结论</th></tr>
    <tr><td><code>VIZ-1.1</code></td><td>可视化</td><td>求和号里只有 yᵢ</td><td>P0</td><td>数据外的回答在公式里不存在</td></tr>
    <tr><td><code>LAB-1.1</code></td><td>交互</td><td>亲手标注，看见面有多宽</td><td>P0</td><td>面是亲历的，不是被告知的</td></tr>
    <tr><td><code>VIZ-1.3</code></td><td>动效</td><td>贴着线走会怎样</td><td>P1</td><td>线之外没有地面</td></tr>
    <tr><td><code>VIZ-1.4</code></td><td>可视化</td><td>概率质量被抽走</td><td><strong>P0</strong></td><td><strong>主动压低 ≠ 没监督</strong>（本章最重要）</td></tr>
    <tr><td><code>LAB-1.4</code></td><td>交互</td><td>一格训练，看水位怎么被抽</td><td>P0</td><td>手算级的主动压低</td></tr>
    <tr><td><code>VIZ-1.5</code></td><td>可视化</td><td>点越密，越像面（但还不是面）</td><td>P1</td><td>加密不等于消灭空隙</td></tr>
    <tr><td><code>LAB-1.2</code></td><td>交互</td><td>三种扩充的模拟器</td><td>P1</td><td>拒绝采样收敛到平台</td></tr>
    <tr><td><code>VIZ-1.6</code></td><td>对照卡</td><td>先猜再翻</td><td>P1</td><td>线 vs 面那张表的记忆锚点</td></tr>
    <tr><td><code>VIZ-1.7</code></td><td>可视化</td><td>从「几个脚印」到「一张地形图」</td><td>P1</td><td>换的是描述方式，不是数据量</td></tr>
    <tr><td><code>VIZ-1.8</code></td><td>可视化</td><td>四个模型的数据流</td><td>P2</td><td>四个模型，一个在动</td></tr>
    <tr><td><code>LAB-1.3</code></td><td>交互</td><td>生成 vs 判断的真实计数</td><td>P2</td><td>G-V gap 的体感</td></tr>
  </table>

  <div class="note blue">
    <strong>如果只做三个。</strong>做 <code>VIZ-1.4</code>、<code>LAB-1.4</code>、<code>LAB-1.1</code>。
    前两个负责"主动压低"这个最反直觉的机制，第三个负责让"面"从比喻变成经验。
    其余槽位都在补强这三点，缺了会让理解变浅，但不会让人理解错。
  </div>

  <h3>一条硬规则</h3>
  <p>判断某个结论是否<strong>必须</strong>配槽位，用这一个标准：</p>
  <div class="formula" style="font-size:16px">
    学员能不能在纸上把这个结论画出来？
  </div>
  <p>能画，说明它有几何形态，就该有一个槽位把它显式画出来；画不出，说明要么它还不够清楚（回去改文案），
  要么它本来就是个纯文本结论（那就不需要槽位）。</p>
  <p>本章的十个槽位，对应的都是"能画但画不出来就会理解错"的结论。</p>

  <hr>
  <p style="font-size:13.5px;color:var(--ink3);text-align:center;padding:20px 0">
    第 1 章 · 完<br>
    下一章：RL 绕开这个问题的三条路子
  </p>`
});
