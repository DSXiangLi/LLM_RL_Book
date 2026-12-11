/* ============================================================
   第 1 章 · 页面数据
   原则：一个结论只说一次。不解释为什么重要，只陈述事实。
   ============================================================ */
const PAGES = [];

/* ---------- 00 · 结构总览 ---------- */
PAGES.push({
  id:'cover', group:'开篇', nav:'结构总览',
  qs:[
    {tag:'本章', text:'这四个环节在论证什么？'},
    {tag:'本章', text:'为什么先讲 SFT 拟合什么，而不是先讲 RL？'}
  ],
  html:`
  <div class="cover">
    <div class="kicker">第 1 章 · 全课地基</div>
    <h1>监督信号的定义域</h1>
    <div class="meta">课时 6h ｜ 无前置 ｜ 6 个实验</div>

    <p class="lead" style="max-width:600px">
      SFT 的信号只定义在数据点上，RL 的信号定义在整个输出空间上。
      本章说明前者的局限为什么不是数据量问题，以及后者怎么绕开它。
    </p>

    <svg class="diagram" viewBox="0 0 800 424" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="本章结构">
      <defs>
        <marker id="ar-o" markerWidth="9" markerHeight="9" refX="7.5" refY="4.5" orient="auto">
          <path d="M0,0 L9,4.5 L0,9 z" fill="#c2410c"/>
        </marker>
        <marker id="ar-g" markerWidth="9" markerHeight="9" refX="7.5" refY="4.5" orient="auto">
          <path d="M0,0 L9,4.5 L0,9 z" fill="#b9b5ac"/>
        </marker>
      </defs>

      <g class="dnode" data-goto="p1">
        <rect class="box" x="24" y="30" width="252" height="76" rx="11" fill="#fdf0e8" stroke="#c2410c" stroke-width="1.5"/>
        <text x="42" y="58" font-size="13" font-weight="700" fill="#c2410c">① 求和号里只有 yᵢ</text>
        <text x="42" y="79" font-size="11.5" fill="#6b5b4f">监督信号 = 数据里的 N 条</text>
        <text x="42" y="96" font-size="10" fill="#a89a8c">§3.1</text>
      </g>

      <g class="dnode" data-goto="p2">
        <rect class="box" x="24" y="146" width="252" height="76" rx="11" fill="#fdf0e8" stroke="#c2410c" stroke-width="1.5"/>
        <text x="42" y="174" font-size="13" font-weight="700" fill="#c2410c">② 合格回答的规模</text>
        <text x="42" y="195" font-size="11.5" fill="#6b5b4f">10⁴⁰ 种 vs 数据里 3 条</text>
        <text x="42" y="212" font-size="10" fill="#a89a8c">§3.2　2 个实验</text>
      </g>

      <g class="dnode" data-goto="p3">
        <rect class="box" x="24" y="262" width="252" height="76" rx="11" fill="#fdf0e8" stroke="#c2410c" stroke-width="1.8"/>
        <text x="42" y="290" font-size="13" font-weight="700" fill="#c2410c">③ 归一化导致主动压低</text>
        <text x="42" y="311" font-size="11.5" fill="#6b5b4f">数据外的回答被推向零</text>
        <text x="42" y="328" font-size="10" fill="#a89a8c">§3.3　2 个实验</text>
      </g>

      <line x1="150" y1="106" x2="150" y2="144" stroke="#c2410c" stroke-width="2" marker-end="url(#ar-o)"/>
      <line x1="150" y1="222" x2="150" y2="260" stroke="#c2410c" stroke-width="2" marker-end="url(#ar-o)"/>

      <g class="dnode" data-goto="p4">
        <rect class="box" x="326" y="146" width="220" height="76" rx="11" fill="#eaf0fe" stroke="#1d4ed8" stroke-width="1.5"/>
        <text x="344" y="174" font-size="12.5" font-weight="700" fill="#1d4ed8">扩充数据的天花板</text>
        <text x="344" y="195" font-size="11.5" fill="#3b4a6b">拒绝采样也到不了边</text>
        <text x="344" y="212" font-size="10" fill="#7d8bad">§3.4　2 个实验</text>
      </g>

      <line x1="276" y1="184" x2="324" y2="184" stroke="#b9b5ac" stroke-width="1.5" stroke-dasharray="4 3" marker-end="url(#ar-g)"/>

      <g class="dnode" data-goto="p5">
        <rect class="box" x="326" y="262" width="450" height="76" rx="11" fill="#eef7f1" stroke="#2f7d5d" stroke-width="1.8"/>
        <text x="344" y="290" font-size="13" font-weight="700" fill="#2f7d5d">④ 换成定义在整个输出空间上的打分函数</text>
        <text x="344" y="311" font-size="11.5" fill="#3f5a4c">RL 的唯一必要前提，也是第 2 章三条路的共同点</text>
        <text x="344" y="328" font-size="10" fill="#6b8a7c">§3.5</text>
      </g>

      <line x1="150" y1="338" x2="150" y2="368" stroke="#c2410c" stroke-width="2"/>
      <line x1="150" y1="368" x2="551" y2="368" stroke="#c2410c" stroke-width="2"/>
      <line x1="551" y1="368" x2="551" y2="340" stroke="#c2410c" stroke-width="2" marker-end="url(#ar-o)"/>

      <g class="dnode" data-goto="p6">
        <rect class="box" x="326" y="30" width="220" height="76" rx="11" fill="#f5f2ea" stroke="#d3cec2" stroke-width="1.5" stroke-dasharray="4 3"/>
        <text x="344" y="58" font-size="12" font-weight="650" fill="#6b5b4f">四个模型都是谁</text>
        <text x="344" y="79" font-size="10.5" fill="#a89a8c">§3.6　名词对照，可跳过</text>
      </g>
    </svg>
  </div>`
});

/* ---------- 01 · 四个问题 ---------- */
PAGES.push({
  id:'questions', group:'开篇', nav:'四个问题',
  qs:[{tag:'读法', text:'这四题答不出来，说明本章没通。'}],
  html:`
  <div class="qpage">
    <div class="kicker">读之前</div>
    <h2 style="margin-bottom:18px">四个问题</h2>

    <div class="bigq">
      <div class="bigq-n">1</div>
      <div class="bigq-t">同一个 prompt，人类会判为合格的回答有多少种？SFT 数据里有几条？</div>
    </div>
    <div class="bigq">
      <div class="bigq-n">2</div>
      <div class="bigq-t">交叉熵会不会<strong>主动</strong>压低那些不在数据里的合格回答？还是只是没管它们？</div>
    </div>
    <div class="bigq">
      <div class="bigq-n">3</div>
      <div class="bigq-t">把数据量加到无限，能不能解决前两个问题？</div>
    </div>
    <div class="bigq">
      <div class="bigq-n">4</div>
      <div class="bigq-t">如果不能，RL 换的是什么？</div>
    </div>
  </div>`
});

/* ---------- 02 · §3.1 ---------- */
PAGES.push({
  id:'p1', group:'正文 · ① 定义域', nav:'① 求和号里只有 yᵢ',
  qs:[
    {tag:'§3.1', text:'SFT 的损失函数里，到底有哪几项？'},
    {tag:'§3.1', text:'一个不在数据里的回答，对梯度有贡献吗？'}
  ],
  html:`
  <div class="kicker">①</div>
  <h2>求和号里只有 yᵢ</h2>

  <div class="formula">
    L(θ) = − E<sub>(x,y)∼𝒟</sub>[ log π<sub>θ</sub>(y | x) ]
    &nbsp;=&nbsp;
    (1/N) Σ<sub>i=1</sub><sup>N</sup> ( − log π<sub>θ</sub>(yᵢ | xᵢ) )
  </div>

  <p>𝒟 = {(xᵢ, yᵢ)} 是 N 条人工写的（指令，回答）对。</p>

  <p>求和号里只有 yᵢ。回答 y′ 如果不在 𝒟 里，它在这条式子里没有位置——不是权重小，是不存在。</p>

  <p>CS336 把这个视角称为拟合参考分布 p\*，对应最小化 <code>KL(p* ‖ π_θ)</code>。
  它成立的一面是数据确实来自人类；不成立的一面是 p\* 未必等于"合格"。</p>

  <p class="src">CS336 Lecture 15, p.32, p.50</p>

  <div class="slot">
    <div class="slot-head">
      <span class="slot-tag">VIZ-1.1</span><span class="slot-type">可视化</span>
      <span class="slot-title">求和号里只有 yᵢ</span>
    </div>
    <dl>
      <dt>展示什么</dt><dd>左公式，右把求和号炸成 N 个并排小项，每项贴一条具体回答</dd>
      <dt>动效</dt><dd>逐项高亮，灰卡片"不在数据里的回答"浮起，在公式侧找不到对应项，淡出</dd>
      <dt>结论</dt><dd>灰卡片无论多好，公式里没有它的位置</dd>
      <dt>文案</dt><dd>"监督信号就是这 N 张卡片。"</dd>
      <dt>注意</dt><dd>灰卡片用淡出不用划掉，传达缺席而非否定</dd>
    </dl>
  </div>`
});

/* ---------- 03 · §3.2 ---------- */
PAGES.push({
  id:'p2', group:'正文 · ② 合格回答的规模', nav:'② 合格回答有多少种',
  qs:[
    {tag:'§3.2', text:'合格回答是多少量级？数据里是几条？'},
    {tag:'§3.2', text:'撒 1000 个点之后，还剩下多少没覆盖？'}
  ],
  html:`
  <div class="kicker">②</div>
  <h2>合格回答有多少种</h2>

  <p>取 prompt「用一句话解释梯度下降」。设把所有可能回答的集合记为 𝒴，合格的记为：</p>

  <div class="formula">
    𝒢(x) = { y ∈ 𝒴 : 人类判为合格 }
  </div>

  <p>只算措辞层面的变化——换个比喻、先否定再纠正、举反例、用公式——合格回答的数量级在 10⁴⁰。
  同一份数据集里，这个 prompt 通常只有 3 到 5 条。</p>

  <table>
    <tr><th style="width:60%">量</th><th>数值</th></tr>
    <tr><td>人类会判为合格的回答数</td><td>~10⁴⁰</td></tr>
    <tr><td>SFT 数据集中该 prompt 的条数</td><td>~3</td></tr>
    <tr><td>比例</td><td>10⁻⁴⁰</td></tr>
  </table>

  <p>而数据点彼此挨得很近，因为标注员受同一套规范和示例约束。下面撒一遍就能看到：</p>

  <div data-sb="scatter"></div>

  <div data-sb="annotate"></div>

  <div class="slot">
    <div class="slot-head">
      <span class="slot-tag">LAB-1.1</span><span class="slot-type">交互实验 · P0</span>
      <span class="slot-title">亲手标注</span>
    </div>
    <dl>
      <dt>做什么</dt><dd>对 3 个 prompt 各写 3 条自己认可的回答，提交后展开 20 条同班答案</dd>
      <dt>要看到的</dt><dd>20 条无一条重复，有几条他从未想到，而<strong>每一条他都认可</strong></dd>
      <dt>引导问题</dt><dd>你的 3 条和另外 17 条平均差多远？只有你的 3 条，模型写得出第 8 条吗？</dd>
      <dt>注意</dt><dd>必须收集真人答案，不能用预置数据</dd>
    </dl>
  </div>`
});

/* ---------- 04 · §3.3 ---------- */
PAGES.push({
  id:'p3', group:'正文 · ③ 主动压低', nav:'③ 归一化导致主动压低',
  qs:[
    {tag:'§3.3', text:'"数据外没有监督"和"数据外被主动压低"，差在哪？'},
    {tag:'§3.3', text:'手点 20 步训练，B 的概率为什么会掉？它做错什么了？'}
  ],
  html:`
  <div class="kicker">③</div>
  <h2>归一化导致主动压低</h2>

  <p>模型输出是概率分布，总和为 1。交叉熵只把 π(yᵢ) 往上推，但因为总和固定，
  推高 yᵢ 必然压低其他所有 y。这不是实现选择，是归一化的直接后果。</p>

  <div class="formula">
    Σ<sub>y ∈ 𝒴</sub> π<sub>θ</sub>(y | x) = 1
  </div>

  <div data-sb="tank"></div>

  <p>梯度形式更直接地说明了方向：</p>

  <div class="formula">
    ∇<sub>θ</sub>( −log π<sub>θ</sub>(yᵢ|x) ) = π<sub>θ</sub>(·|x) − δ<sub>yᵢ</sub>
  </div>

  <p>它把概率质量从所有其他地方搬到 yᵢ，对每个 y 都搬掉 π(y|x) 那么多。</p>

  <p>下面是 5 个候选回答，数据里只有 A，B、C、D 同样合格，E 错误。点"下一步"做一次梯度下降：</p>

  <div data-sb="trainer"></div>

  <h3>逐 token 分解加剧这件事</h3>

  <p>序列概率按 token 分解取对数相加，所以"提高 yᵢ 的概率"实际是"在每个位置提高 yᵢ 那个 token 的概率"。
  一个合格回答只要局部措辞不同，那些位置就会被逐点压低。</p>

  <div class="formula">
    log π<sub>θ</sub>(y | x) = Σ<sub>t=1</sub><sup>|y|</sup> log π<sub>θ</sub>(y<sub>t</sub> | x, y<sub>&lt;t</sub>)
  </div>

  <p>两条机制叠加的结果：不在数据里的合格回答不是"没被监督"，而是被持续推向零。</p>

  <p class="src">逐 token 这一条是我从分解式推的，讲义无直接表述。可对照 InstructGPT（R03）p.13 的 SFT 目标描述。</p>

  <div class="slot">
    <div class="slot-head">
      <span class="slot-tag">VIZ-1.4</span><span class="slot-type">可视化 · 本章最重要</span>
      <span class="slot-title">概率质量被抽走</span>
    </div>
    <dl>
      <dt>展示什么</dt><dd>总水量恒为 1 的水箱，每格一个候选回答</dd>
      <dt>动效</dt><dd>数据格水位上升，其余格同步下降，用泵和抽水管画出抽取路径</dd>
      <dt>必须做的</dt><dd><strong>用"抽走"而非"没流入"的动效</strong>，这是本节唯一教学要点</dd>
      <dt>文案</dt><dd>"总水量永远是 1。灌满一格，就是抽干其他所有格。"</dd>
      <dt>注意</dt><dd>总水量全程可见；抽水速度可调</dd>
    </dl>
  </div>`
});

/* ---------- 05 · §3.4 ---------- */
PAGES.push({
  id:'p4', group:'正文 · ③ 主动压低', nav:'③ 扩充数据的天花板',
  qs:[
    {tag:'§3.4', text:'加量、加多样性、拒绝采样，各自能走多远？'},
    {tag:'§3.4', text:'连跑五轮，新增覆盖率为什么掉？'}
  ],
  html:`
  <div class="kicker">③</div>
  <h2>扩充数据的天花板</h2>

  <p>常见反驳是"数据里也有多样性"。它在图上有确切含义，也有确切上限。</p>

  <table>
    <tr><th style="width:20%">操作</th><th style="width:26%">能解决什么</th><th>天花板</th></tr>
    <tr><td><strong>加量</strong></td><td>输出更稳定</td><td>点更密，覆盖不变</td></tr>
    <tr><td><strong>加多样性</strong></td><td>说法不再单一</td><td>只到<strong>标注员想得到的位置</strong></td></tr>
    <tr><td><strong>拒绝采样</strong></td><td>覆盖面显著更广</td><td>只到<strong>模型自己采得到的点</strong></td></tr>
  </table>

  <p>第三种最强：让模型采样 → 用判据筛掉差的 → 好的拿去做 SFT。它用上了"判断比生成便宜"这个杠杆。
  连跑几轮看边际收益：</p>

  <div data-sb="reject"></div>

  <p>候选集的定义就是"模型采出来的那些"。它从没采到过的回答，无论多好都不会出现。即：</p>

  <div class="formula">
    覆盖 ≤ supp(π<sub>θ</sub>)
  </div>

  <h3>人为什么也写不出来</h3>

  <p>生成和判断的成本差得很远，CS336 称之为 G-V gap（generation-verification gap）。</p>

  <div data-sb="gvgap"></div>

  <p>代码那行判断快，是因为能跑测试。这是第 7 章可验证奖励的起点。</p>

  <div class="formula">
    { 人类写得出来的 } ⊊ { 人类认得出来的 } = 𝒢(x)
  </div>

  <p class="src">G-V gap 成本比：CS336 Lecture 15, p.33</p>`
});

/* ---------- 06 · §3.5 ---------- */
PAGES.push({
  id:'p5', group:'正文 · ④ 出路', nav:'④ 换成打分函数',
  qs:[
    {tag:'§3.5', text:'要覆盖整个输出空间，需要什么样的信号？'},
    {tag:'§3.5', text:'三个方向各自的取舍是什么？'}
  ],
  html:`
  <div class="kicker">④</div>
  <h2>换成定义在整个输出空间上的打分函数</h2>

  <p>前面两条路都受限于信号的定义域。剩下能换的只有信号形式。</p>

  <table>
    <tr><th style="width:22%"></th><th>SFT</th><th>RL</th></tr>
    <tr><td>信号形式</td><td>一条具体回答 y</td><td>对任意 y 的分数 r(x, y)</td></tr>
    <tr><td>定义域</td><td>数据里那 N 条</td><td>整个 𝒴</td></tr>
    <tr><td>能说"这样不好"</td><td>不能</td><td>能</td></tr>
    <tr><td>对数据外的 y</td><td>无意见，且被归一化压制</td><td>直接给分</td></tr>
  </table>

  <p>关键差别不在信号强弱，在定义域：一个是 N 个点上的值，一个是整个空间上的函数。</p>

  <h3>这个函数从哪来</h3>

  <table>
    <tr><th style="width:22%">方向</th><th style="width:34%">怎么得到分数</th><th>取舍</th></tr>
    <tr><td><strong>RLHF</strong></td><td>用偏好对训奖励模型 r<sub>φ</sub></td><td>通用，但贵且可被利用</td></tr>
    <tr><td><strong>RLVR</strong></td><td>跑测试判定对错</td><td>便宜且准，只适用可验证任务</td></tr>
    <tr><td><strong>RLAIF</strong></td><td>用另一个模型当评委</td><td>介于两者之间</td></tr>
  </table>

  <p>三者算法层面几乎相同，差别只在分数来源。因此本章结论对三条路都成立：只要能对整个 𝒴 给分，就能覆盖数据外的回答。</p>

  <p>这是第 2 章的内容。</p>`
});

/* ---------- 07 · §3.6 ---------- */
PAGES.push({
  id:'p6', group:'正文 · ⑤ 名词对照', nav:'⑤ 四个模型都是谁',
  qs:[
    {tag:'§3.6', text:'四个模型分别是什么、谁更新、谁冻结？'},
    {tag:'§3.6', text:'奖励模型是在什么时候训好的？'}
  ],
  html:`
  <div class="kicker">⑤ ／ 名词对照，可跳过</div>
  <h2>四个模型都是谁</h2>

  <p>前面的论证只用"信号定义域"一个概念。往下读会反复出现四个名字，这里一次对齐。</p>

  <h3>post-train 四阶段</h3>
  <table>
    <tr><th style="width:18%">阶段</th><th style="width:30%">做什么</th><th>在本章框架里</th></tr>
    <tr><td>SFT</td><td>在示范数据上做监督微调</td><td>信号只定义在数据点上</td></tr>
    <tr><td>奖励建模</td><td>用偏好对训 r<sub>φ</sub></td><td>造出定义在 𝒴 上的打分函数</td></tr>
    <tr><td>RL</td><td>用 r<sub>φ</sub> 做 PPO / GRPO</td><td>直接优化那个打分函数</td></tr>
    <tr><td>迭代</td><td>重采样、重标注、再训</td><td>扩大信号能覆盖的区域</td></tr>
  </table>

  <h3>四个模型</h3>
  <table>
    <tr><th style="width:24%">名字</th><th style="width:24%">是什么</th><th style="width:14%">训练中</th><th>职责</th></tr>
    <tr><td><strong>actor</strong> π<sub>θ</sub></td><td>被训练的语言模型</td><td style="color:var(--good);font-weight:660">更新</td><td>生成回答，也是最终交付物</td></tr>
    <tr><td><strong>reference</strong> π<sub>ref</sub></td><td>SFT 后的冻结副本</td><td style="color:var(--ink3)">冻结</td><td>KL 惩罚的锚点</td></tr>
    <tr><td><strong>reward</strong> r<sub>φ</sub></td><td>奖励模型</td><td style="color:var(--ink3)">冻结</td><td>给任意 (x, y) 打分</td></tr>
    <tr><td><strong>critic</strong> V<sub>ψ</sub></td><td>价值模型</td><td style="color:var(--good);font-weight:660">更新</td><td>估优势。GRPO 删掉了它</td></tr>
  </table>

  <p>三条规矩：奖励模型在 RL 开始前已训完，期间不动；reference 是 SFT 那一刻的快照；
  critic 是唯一可删的——GRPO 用组内相对比较替代它。</p>`
});

/* ---------- 08 · 材料 ---------- */
PAGES.push({
  id:'reading', group:'收束', nav:'读什么',
  qs:[
    {tag:'材料', text:'必读哪几页？大概多久？'},
    {tag:'材料', text:'哪些现在读会误导我？'}
  ],
  html:`
  <div class="kicker">材料</div>
  <h2>读什么</h2>

  <p>本章只有两处外部事实，都在 CS336 讲义里。</p>

  <table>
    <tr><th style="width:40%">材料</th><th style="width:14%">页码</th><th>为了什么</th></tr>
    <tr><td>CS336 · Lecture 15 总览</td><td>p.28–36</td><td>确认 p* 表述、四阶段划分、RL 目标形式</td></tr>
    <tr><td>CS336 · Lecture 15 G-V gap</td><td>p.33</td><td>30–75× 成本比的出处</td></tr>
    <tr><td>CS336 · Lecture 15 p* 视角局限</td><td>p.50</td><td>讲义自己指出纯生成视角不够用</td></tr>
  </table>

  <p>可选：InstructGPT（R03）§3.1 p.12–13；Tülu 3（R01）§2。</p>

  <h3>现在别读</h3>
  <table>
    <tr><th style="width:34%">材料</th><th>原因</th></tr>
    <tr><td>PPO 原论文</td><td>还没有"为什么换信号"的问题意识，只会记住超参数</td></tr>
    <tr><td>GRPO / DAPO</td><td>在已有骨架上做减法，骨架没立住只会记住技巧</td></tr>
    <tr><td>RLHF 综述</td><td>把所有争论摊平，失去"这条路为什么必须走"</td></tr>
  </table>`
});

/* ---------- 09 · 误解 ---------- */
PAGES.push({
  id:'myths', group:'收束', nav:'五个误解',
  qs:[
    {tag:'辨析', text:'"数据量不够"和"信号形式不对"，怎么区分？'},
    {tag:'辨析', text:'为什么说"用 RL 是为了省钱"是误解？'}
  ],
  html:`
  <div class="kicker">辨析</div>
  <h2>四个误解</h2>

  <div class="card">
    <h4>1 ｜ "数据量不够，加到百万级就好了。"</h4>
    <p style="margin-bottom:0">把程度问题当成了形式问题。加数据让点更密，不改变覆盖。
    判定方法：若瓶颈是形式，加 10 倍数据后分布外表现应基本不变——可实测。</p>
  </div>

  <div class="card">
    <h4>2 ｜ "数据里本来就有多样性。"</h4>
    <p style="margin-bottom:0">没错但不完整。多样性是在标注员想得到的范围内枚举。
    检验方式：找一个好但不像数据里任何一条的回答——这样的回答在数据里通常一条都没有。</p>
  </div>

  <div class="card">
    <h4>3 ｜ "用 RL 是为了省钱。"</h4>
    <p style="margin-bottom:0">省钱是结果不是理由。就算标注免费无限量，SFT 仍到不了数据外——因为归一化会把它们抽干。这一点与成本无关。</p>
  </div>

  <div class="card">
    <h4>4 ｜ "RL 能激发模型本来不会的能力。"</h4>
    <p style="margin-bottom:0">主要在已有能力里做选择，放大偶发采到的好答案。这是 §3.4 第三种做法的天花板，
    也是 R1-Zero 之外都要保留冷启动 SFT 的原因。RL 重新分配概率质量，不凭空造能力。</p>
  </div>
`
});

/* ---------- 10 · 自测 ---------- */
PAGES.push({
  id:'quiz', group:'收束', nav:'自测',
  qs:[
    {tag:'自测', text:'复述、应用、判断，我各能答到哪一层？'},
    {tag:'自测', text:'Q4 那道概率分配，我算对了吗？'}
  ],
  html:`
  <div class="kicker">自测</div>
  <h2>三层九题</h2>

  <h3>复述</h3>

  <p><strong>Q1.</strong> 写出 SFT 的损失函数，指出求和号里只有什么。</p>
  <details><summary>答案</summary><div class="ans">
    L(θ) = −(1/N) Σᵢ log π<sub>θ</sub>(yᵢ|xᵢ)。只有数据里的 yᵢ。数据外的 y 在这条式子里不存在。
  </div></details>

  <p><strong>Q2.</strong> 交叉熵除了"对数据外没有监督"，还做了什么？</p>
  <details><summary>答案</summary><div class="ans">
    主动压低。Σπ = 1，推高 π(yᵢ) 必然压低其他所有 y。梯度形如 π(·|x) − δ<sub>yᵢ</sub>。
    叠加逐 token 分解，局部措辞不同也会被逐点压低。
  </div></details>

  <p><strong>Q3.</strong> 用拒绝采样跑 5 轮，覆盖率曲线的形态是什么？为什么？</p>
  <details><summary>答案</summary><div class="ans">
    前两轮陡升，之后收敛到平台。候选集恒为"当前模型采得到的样本"，且每轮 SFT 后支撑集反而收窄。
  </div></details>

  <h3>应用</h3>

  <p><strong>Q4.</strong> 4 个候选回答初始概率均 0.25。对 A 做一步交叉熵更新后 A 变成 0.4，另外三个各是多少？</p>
  <details><summary>答案</summary><div class="ans">
    各 0.2。总和恒为 1，其他三个共分 0.6。<br>
    要点：其中若有"同样合格但不在数据里"的，它也被削了。
  </div></details>

  <p><strong>Q5.</strong> 如果有无限预算和 1000 名专家标 10 年，SFT 能覆盖数据外的回答吗？</p>
  <details><summary>答案</summary><div class="ans">
    不能，但要说清两点：数据量能增加覆盖的点数（仍是点集），不能改变归一化对数据外回答的压制（与数据量无关）。
    只答"不能"而没有机制论证的，算没过。
  </div></details>

  <p><strong>Q6.</strong> 什么情况下 SFT 就够了？给一个具体场景。</p>
  <details><summary>答案</summary><div class="ans">
    好答案接近唯一的任务：格式转换、抽取、按模板填表、固定语体翻译。
    这类任务合格区很窄，数据和它足够重合。加分项：指出这类任务用 SFT 更便宜、更可控、更不易被奖励利用。
  </div></details>

  <h3>判断</h3>

  <p><strong>Q7.</strong> 用一句话向没学过 ML 的人解释"为什么 SFT 之后还要 RL"。不许用"分布""梯度""概率"。</p>
  <details><summary>看评分要点</summary><div class="ans">
    要点：必须同时抓住"示范只有几条"和"判断能覆盖所有做法"两件事。
  </div></details>

  <p><strong>Q8.</strong> 本章哪个主张最可能被实验推翻？设计一个能推翻它的实验。</p>
  <details><summary>看评分要点</summary><div class="ans">
    取两组合格回答 A、B，只把 A 放进 SFT 数据，测训前后 π(B|x)。若 π(B) 未下降，则"主动压低"被推翻。
  </div></details>`
});

/* ---------- 11 · 结算 ---------- */
PAGES.push({
  id:'slots', group:'收束', nav:'实验记录',
  qs:[{tag:'实现', text:'本章槽位的优先级是怎么排的？'}],
  html:`
  <div class="kicker">收束</div>
  <h2>槽位与实验记录</h2>

  <p>10 个槽位：6 个可视化 + 4 个交互。P0 不做就讲不通。</p>

  <table>
    <tr><th style="width:16%">编号</th><th style="width:12%">类型</th><th style="width:36%">标题</th><th style="width:8%">优先级</th><th>承载的结论</th></tr>
    <tr><td><code>VIZ-1.1</code></td><td>可视化</td><td>求和号里只有 yᵢ</td><td>P0</td><td>数据外的回答在公式里不存在</td></tr>
    <tr><td><code>LAB-1.1</code></td><td>交互</td><td>亲手标注</td><td>P0</td><td>认可的回答数量远超能写出的</td></tr>
    <tr><td><code>VIZ-1.3</code></td><td>可视化</td><td>点密度与覆盖</td><td>P1</td><td>加密不等于消灭空隙</td></tr>
    <tr><td><code>VIZ-1.4</code></td><td>可视化</td><td>概率质量被抽走</td><td><strong>P0</strong></td><td><strong>主动压低 ≠ 没监督</strong></td></tr>
    <tr><td><code>LAB-1.4</code></td><td>交互</td><td>手点训练</td><td>P0</td><td>手算级的主动压低</td></tr>
    <tr><td><code>LAB-1.2</code></td><td>交互</td><td>拒绝采样模拟器</td><td>P1</td><td>收敛到平台</td></tr>
    <tr><td><code>VIZ-1.6</code></td><td>对照卡</td><td>先猜再翻</td><td>P1</td><td>SFT 与 RL 的差别</td></tr>
    <tr><td><code>VIZ-1.7</code></td><td>可视化</td><td>打分函数的地形</td><td>P1</td><td>换的是描述方式</td></tr>
    <tr><td><code>VIZ-1.8</code></td><td>可视化</td><td>四个模型的数据流</td><td>P2</td><td>四个模型，一个在动</td></tr>
    <tr><td><code>LAB-1.3</code></td><td>交互</td><td>G-V gap 计时</td><td>P2</td><td>生成成本远高于判断</td></tr>
  </table>

  <div class="verdict" id="verdict">
    <h3>实验记录</h3>
    <div class="vrow" data-task="scatter"><span class="vdot">✓</span>撒点，看到覆盖卡住（§3.2）</div>
    <div class="vrow" data-task="annotate"><span class="vdot">✓</span>写答案并认可别人的（§3.2）</div>
    <div class="vrow" data-task="tank"><span class="vdot">✓</span>拖水箱，看到水被抽走（§3.3）</div>
    <div class="vrow" data-task="trainer"><span class="vdot">✓</span>手点训练，看到 B 掉下去（§3.3）</div>
    <div class="vrow" data-task="reject"><span class="vdot">✓</span>跑拒绝采样，看到收敛（§3.4）</div>
    <div class="vscore"><b id="vscore-n">0</b><span>/ 5</span></div>
  </div>
  `
});
