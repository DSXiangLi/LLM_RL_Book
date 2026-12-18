# 第 2 章重构：先审查旧稿，再按已通过的思路重写

我沿用上一轮的做法：先找旧稿的问题，再把两部分素材（第 1 章剥离出来的内容、你贴的第 2 章旧稿）去重合并，然后重写，最后列出需要你确认的事项。

**标记沿用**：〔⚠️C#〕引用或事实待核对（编号续接上章 C1–C11）；〔🟡J#〕需你拍板；〔🔵X#〕代码或实验未实测。定稿给学生前请全部清除。

---

## 一、旧稿诊断

### A. 内容正确性

| # | 问题 | 为什么是问题 |
|---|---|---|
| A1 | **"三个零件缺一不可"不成立**。旧稿把三个并不正交的东西当成正交的三条路 | 反例俱在。DPO 是离线、有正负、没有在线采样，也能工作。迭代式 RFT（ReST / expert iteration）是在线、只有正例，也能工作。旧稿自己的 Q4 答案就承认"迭代 RFT 走了路子二" |
| A2 | **LAB-2.3 的预置数字（0.91 / 0.62 / 0.11）是编的**，"只开反馈 → 无法运行"是同义反复（没有信号当然没有反馈） | 和我在第 1 章删掉的"30–75×""32%"同类。VIZ-2.2 的"3 秒 vs 10 分钟、48 vs 9600"、§3.3.2 的 30→68 数字表也是 |
| A3 | **与已修正的第 1 章矛盾**。§3.2.2 说 $p^*$ 对 $y'$"明确地、主动地是 0"。§3.4.1 和误解 5 说归一化"主动压低"数据外回答 | 第 1 章已改为"对质量盲 + 被动让位"（Lemma 1） |
| A4 | **"定义域是整个 $\mathcal Y$"说过头**。人评不了所有 $y$，奖励模型的值是**外推**出来的 | 这等于把第 1 章 F1（核形状失配）原样搬到奖励模型上。问题没消失，只是搬了家，旧稿完全没提 |
| A5 | **固定采样是稻草人**。"永远得到同一个点集 $S_1$"不成立（每次采样随机），多轮 RFT 本来就重采样 | 真正的区别是 on-policy 的**程度**，是个连续旋钮 |
| A6 | **"RFT 不算 RL"（前置 Q3）错误**。二元奖励下，on-policy 过滤式 SFT 的第一步梯度就是 $\nabla\log J$（见 §2.4） | 两者是同一族里的相邻成员，边界是模糊的 |
| A7 | **VIZ-2.5 的物理错了**。"负样本的斥力把球推向空地里的好答案" | softmax 下，负梯度只是按**当前概率**把质量重新分配给其余项，并不指向"好"。这恰好是 Lemma 1 的镜像 |
| A8 | **"外推边界是 KL"过强**。部分 RLVR 配方（如 DAPO）去掉了 KL 项〔⚠️C20〕 | 真正普遍的边界是**采样支撑**和起步概率（§3） |
| A9 | **自测 Q6 把 PPO 的 clip 和 KL 说成同一个东西**。clip 是对同一批数据多轮更新的信赖域，KL 是对参考模型的锚 | 两者作用不同 |
| A10 | **Q5 的改进建议缺风险**。"稠密化奖励"会更容易被利用 | 补充 |
| A11 | **"RL 给的是对比式反馈"挂在 R01 上不准确**。RLVR 不是对比式的 | 不应写成总括 |
| A12 | **§7 "路子二贡献最大"无依据**。反驳条件 2 的"奖励更细 vs 采样轮次"没有可操作定义 | 改为在统一式上做可执行的消融 |

### B. 结构问题

- **B1 同一结论重复 6 次**：§3.1 表、§3.4.3 表、误解 6、Q1、Q8、VIZ-2.1 和 LAB-2.3 都在说"三个零件"。"三个零件缺一不可"还在论证之前就宣告了。
- **B2 与第 1 章旧稿大量重复**：旧 1-§3.5 与旧 2-§3.2.2（评价 vs 点）、旧 VIZ-1.7 与 VIZ-2.3（旗子 vs 地形，旧稿自己写了"建议共用美术资产"）、旧 1-§3.6 第三列与旧 2-§3.2.1、旧 1-Q8 与旧 2-Q5（稀疏奖励起步）。
- **B3 "本章不给任何公式"** 与你要的"严谨数学 + 理解而非记忆"冲突。本章恰恰是能用最少数学讲出最深结论的地方（§1.3、§2）。
- **B4 章号交叉引用互相矛盾**：公式在"第 4 章"，策略梯度却在"第 3 章"。奖励过拟合一会儿在第 6 章，一会儿在第 7、9 章。〔🟡J7〕
- **B5 作者元信息混入正文**（槽位总表、教案附注）。

### C. 缺失（可以让本章"眼前一亮"的内容）

1. **统一视图**：SFT、过滤式 SFT、策略梯度都是 $\mathbb E_{y\sim q}[w\,\nabla\log\pi]$，差别只在 $(q,w)$。
2. **KL 正则下的闭式最优解** $\pi^*\propto\pi_{\text{ref}}e^{R/\beta}$。它一次回答"RL 分布是厚是尖""能不能走出数据支撑"。
3. **正负样本的期望梯度相同**，差别在有限样本的动力学上。这直接修正旧稿 A7。
4. **起步引理** $\partial J/\partial\theta=p(1-p)$，对应零方差组与"为什么还要 SFT"。
5. **奖励模型本身也有归纳偏置**（回扣第 1 章），所以过优化曲线是可以算出来的。

### D. 去重合并去向

| 来源 | 内容 | 去向 |
|---|---|---|
| 旧 1-§3.5 / 旧 2-§3.2 | 打分函数 vs 点 | **合并**为 §1，并补上"外推"的诚实版 |
| 旧 1-§3.6 | 四阶段、四模型 | §5，**更正**（见 §5 的修正说明） |
| 旧 1-VIZ-1.7、小球仪式 + 旧 2-VIZ-2.3 | 旗子 vs 地形 | **合并**为 I4 左图（同一张底图，球是真实动力学） |
| 旧 1-VIZ-1.8 | 四模型对位 | §5 静态图 |
| 旧 1-Q8 + 旧 2-Q5 | 起步 / 稀疏奖励 | **合并**为 §3.2 引理 3 + 自测 Q4、Q6 |
| 旧 1-误解 5 | 模型知道但不说 | 误解表，改写为"锐化 vs 扩展" |
| 旧 1-可证伪 3 | SFT 熵与 RL 收敛 | H5 |
| 旧 2-§3.1 三零件 | | **删除**，改为 §2.5 的三个旋钮 |
| 旧 2-§3.3 在线采样 | | §3，去掉编造数字，改为连续旋钮 $M$（I4） |
| 旧 2-§3.4 正负样本 | | §2.3（命题 2），纠正 A7 |
| 旧 2-VIZ-2.4 地形画错 | | §4 + I5（可计算的真实曲线） |
| 旧 2-VIZ-2.6 逐圈外扩 | | §3.4，去掉"KL 边界"断言 |
| 旧 2-LAB-2.1 / 2.3、VIZ-2.2 / 2.5 | | **删除**（A2、A3、A7） |
| 旧 2-§4 材料清单 | | §10 卡片 |

---

# 二、第 2 章（重写稿）

# 第 2 章 · 从示范到评价：RL 换了什么，又没换什么

> 课时 4h〔🟡J13〕 ｜ 前置：第 1 章；期望、对数导数 ｜ 范围：RL 的**最小骨架**（目标、梯度的统一形式、采样、奖励的来源）。PPO / GRPO 的细节、KL 的工程形式留给后续章〔🟡J7：章号对照见文末〕

## 0. 第 1 章留下的账

| 失效 | 下一种信号必须…… | 过滤式 SFT |
|---|---|---|
| F1 形状失配 | 对**任意** $y$ 可评价 | 部分 |
| F2 示范者上限 | 来自判断而非写作 | ✅ |
| F3 复合误差 | 作用在模型自己的样本上 | ✅ |
| F4 知识失配、无负信号 | 含相对 / 负信息 | ❌ |

第 1 章留下的问题是：**RL 比过滤式 SFT 多了什么？**

有公开工作做过类似对照：把拒绝采样做得足够用心（RAFT++ 一类），在一些推理任务上早期表现可以追上 GRPO，差别主要出现在训练后期的熵和探索上（Xiong et al., 2025）〔⚠️C17：结论强度待核〕。

如果这类结果成立，"RL 是另一个物种"就是一个错觉。

**本章论点**：

1. SFT、过滤式 SFT、策略梯度同属一族"加权对数似然"，差别在两个可单独拨动的旋钮 $(q,w)$ 和一个评价来源（§2）。
2. 把示范换成评价，**问题没有消失，而是搬了家**：从"策略的泛化"搬到"奖励的泛化"和"采样能否到达"（§1、§3、§4）。
3. 因此 RL 的收益和边界都可以被精确说出来（§6），而不必靠"换了三个零件"的口号。

## 前置检查

**Q1.** 证明 $\mathbb E_{y\sim\pi_\theta}[\nabla_\theta\log\pi_\theta(y)]=0$。
<details><summary>答案</summary>$\sum_y\pi\nabla\log\pi=\sum_y\nabla\pi=\nabla\sum_y\pi=\nabla 1=0$。这是 §2 里"基线不改变期望梯度"的全部依据。</details>

**Q2.** 表格式 softmax（每个输出一个独立 logit），采到 $y$ 后，$\nabla_z\log\pi(y)$ 是什么？对非采样项 $j$ 的符号呢？
<details><summary>答案</summary>$e_y-\pi$。对 $j\ne y$ 为 $-\pi_j$。这是第 1 章 Lemma 1(b) 的"采样版"，§2.3 要用。</details>

**Q3.（预测题，不给答案）** 写下你认为"过滤式 SFT"和"RL"的差别，列三条。§2.5 后对照。

---

## 1. 信号：从点到函数

**【问题】** F1、F2 要求信号对任意回答可评价，并且来自判断而不是写作。判断从哪来？

### 1.1 一个干净的例子

没有人能示范一个模拟机器人如何后空翻（要逐关节写出控制序列），但看两段视频，选出"哪段更像后空翻"很容易。Christiano et al.（2017）靠几百次这样的人类比较，在不到一小时的标注里让智能体学会了后空翻〔⚠️C12：具体次数与时长来自博客印象，请核对〕。

这是"认得出 ⊋ 写得出"最干净的一个实例。它比我在旧稿里编的"30–75×"强：不需要任何拍脑袋的数字。

### 1.2 三种奖励来源，三种"定义域"

奖励函数 $R(x,y)\in\mathbb R$：

| 来源 | 形式 | 在整个 $\mathcal Y$ 上的值从哪来 | 主要风险 |
|---|---|---|---|
| 人逐条评分 | $r(x,y)$ | **只在被评到的 $y$ 上有值** | 贵、跨人不一致 |
| 学出来的奖励模型 $r_\phi$ | 神经网络，用成对偏好训练（Bradley–Terry：$P(y_w\succ y_l)=\sigma(r(y_w)-r(y_l))$）〔⚠️C13〕 | **外推**，由归纳偏置决定 | 分布外外推出错；被优化时被利用 |
| 程序验证器 | 答案匹配、单元测试 | 精确，但**只对可验证任务**有定义 | 只验结果；格式、边界漏洞；覆盖面窄 |

旧稿说"奖励函数的定义域是整个 $\mathcal Y$，所以能覆盖面"。**诚实的说法是**：数学上它是，但第二行的值是**泛化出来的**，和第 1 章 §2 是同一个机制。

> **搬家，而非消失。** 用评价代替示范有三个实打实的好处：
> ① 比较比写作便宜（G–V gap，§1.1）。
> ② 可以在**策略自己的样本**上查询，对症 F3。
> ③ 验证器情形下是精确的。
> 代价是 §4：奖励是代理，被优化时会被利用。

### 1.3 目标，及其 KL 正则最优解

$$J(\pi)=\mathbb E_{x}\,\mathbb E_{y\sim\pi(\cdot|x)}[R(x,y)],\qquad J_\beta(\pi)=J(\pi)-\beta\,\mathbb E_x\mathrm{KL}\big(\pi(\cdot|x)\,\|\,\pi_{\text{ref}}(\cdot|x)\big)$$

**命题 0**（Gibbs 变分原理）：对每个 $x$，$J_\beta$ 的最大值点是

$$\pi^*(y|x)=\frac{\pi_{\text{ref}}(y|x)\,e^{R(x,y)/\beta}}{Z(x)}$$

**证明**：$\mathbb E_\pi[R]-\beta\,\mathbb E_\pi\log\frac{\pi}{\pi_{\text{ref}}}=-\beta\,\mathbb E_\pi\log\frac{\pi}{\pi_{\text{ref}}e^{R/\beta}}=-\beta\,\mathrm{KL}(\pi\|\pi^*)+\beta\log Z$。KL 非负，等号当且仅当 $\pi=\pi^*$。∎〔⚠️C14：这是标准结果，DPO 论文的推导起点即此〕

三个读法，每个都在拆一个流行说法：

1. **支撑不会扩大**：$\pi_{\text{ref}}(y)=0\Rightarrow\pi^*(y)=0$。RL 的最优解只能在 $\pi_{\text{ref}}$ **已有正概率**的地方重新分配质量。"走进数据外的好区域"的前提是：SFT 或预训练已经让它**可被采到**。第 1 章的归纳偏置在这里回来了。
2. **β 是一个旋钮**：$\beta\to\infty$ 时 $\pi^*\to\pi_{\text{ref}}$；$\beta\to0$ 时质量集中到 $\arg\max R$（delta 分布）。**无正则的 RL 目标，最优解比 SFT 的还要尖。** 所以第 1 章旧稿"SFT 尖、RL 厚"的说法是错的：厚度由 $\beta$ 和 $\pi_{\text{ref}}$ 决定，不是 RL 的天然性质。
3. **SFT 没有这个旋钮**：总体最优是 $p_{\text{demo}}$（第 1 章 Lemma 2）。给定数据，没有"向好的方向倾斜多少"的自由度。

> **直觉及失效处**：$\pi_{\text{ref}}$ 是先验，$e^{R/\beta}$ 像似然，$\pi^*$ 像后验（"RL 即推断"，Levine 2018）〔⚠️C14〕。失效处：$R$ 不是对数据的似然，$\beta$ 也不是从数据里学的。
>
> **[静态图 S2.1]** 同一个双峰 $\pi_{\text{ref}}$ 乘上 $e^{R/\beta}$，$\beta$ 取 $\infty$、1、0.1 三档并排。要看到的是：支撑边界始终不变，只是质量在重新分配。

**实际算法不一定收敛到 $\pi^*$**，部分配方还去掉了 KL 项〔⚠️C20〕。命题 0 给的是"理想终点"的几何，不是训练过程的描述。

---

## 2. 统一视图：同一个梯度，两个旋钮

**【问题】** 数据点和奖励都能产生梯度。SFT 与 RL 的梯度到底差在哪？

### 2.1 对数导数

**命题 1**：$\nabla_\theta J=\mathbb E_x\mathbb E_{y\sim\pi_\theta}\big[R(x,y)\,\nabla_\theta\log\pi_\theta(y|x)\big]$。

**证明**：$\nabla\sum_y\pi R=\sum_y\pi\,\nabla\log\pi\,R$。∎

**基线**：对任何不依赖 $y$ 的 $b(x)$，由前置 Q1，$\mathbb E_\pi[b\,\nabla\log\pi]=0$，所以把 $R$ 换成 $R-b$，期望不变。

> **历史旁注**：REINFORCE（Williams, 1992）的名字是个缩写：*REward Increment = Nonnegative Factor × Offset Reinforcement × Characteristic Eligibility*。中间的"Offset Reinforcement"，就是今天说的基线。〔⚠️C15〕

### 2.2 统一式

SFT 的负梯度是 $\mathbb E_{y\sim\hat p}[\nabla\log\pi_\theta]$。所以三者都可以写成

$$g(\theta)=\mathbb E_x\,\mathbb E_{y\sim q(\cdot|x)}\big[\,w(x,y)\,\nabla_\theta\log\pi_\theta(y|x)\,\big]\tag{★}$$

| 方法 | 采样分布 $q$ | 权重 $w$ |
|---|---|---|
| SFT | 数据 $\hat p$ | $1$ |
| 过滤式 SFT 第 $k$ 轮 | $\pi_{\theta_k}$ | $\mathbb 1[R\ge\tau]/Z_k$ |
| REINFORCE | $\pi_\theta$ | $R$ |
| 带基线 / advantage | $\pi_\theta$ | $R-b$（或再标准化） |

只有 $q=\pi_\theta$ 时，（★）才是 $\nabla J$ 的无偏估计。$q$ 滞后于 $\pi_\theta$，就是 off-policy（修正方式留给后续章）。

这张表里没有任何"换零件"的神秘感。**SFT 与 RL 是同一个公式的两组取值。** 这条结论比旧稿的"三零件"弱，但它是对的，也更能推出东西。

### 2.3 命题 2：正样本、负样本，期望梯度相同

对二元奖励 $R\in\{0,1\}$，$J=\mathbb E[R]$。以下三种权重给出**同一个期望梯度** $\nabla J$：

$$w_+=R,\qquad w_-=R-1,\qquad w_b=R-J$$

**证明**：它们彼此相差一个常数，而常数项的期望为零（Q1）。∎

**推论**：在 on-policy 且基线精确的条件下，"负样本带来全新信息"在**总体期望**层面不成立。差别全在**有限样本的动力学**上。看表格式的单样本更新（Q2）：

- 正样本：$\Delta z_y=+\eta(1-\pi_y)$，其余 $\Delta z_j=-\eta\pi_j$。抬高采到的，其余按**当前概率**成比例下压（与第 1 章 Lemma 1(b) 同构）。
- 负样本：$\Delta z_y=-\eta(1-\pi_y)$，其余 $\Delta z_j=+\eta\pi_j$。压低采到的，其余按当前概率成比例抬高。

**所以负梯度并不指向"好"。** 它只是把被判错的那部分质量，按现有分布还给其余答案。这修正了旧稿 VIZ-2.5 的"斥力把球推向好答案"。

经验上，仅用负样本的更新能保持熵、仅用正样本的更新倾向塌缩熵，这类现象已有报告（Zhu et al., 2025）〔⚠️C18〕。上面的单样本推导是对这种现象的**机制猜想**，不是证明。〔🔵X5：由 I4 的"只正 / 只负"检验〕

**对第 1 章 F4 的精确化**：on-policy 的负信号的价值，是能直接惩罚**模型自己犯的错**（包括自信地胡说），而不是"总信息量更多"。至于能否教会弃答，还取决于奖励是否让"弃答 ≥ 错答"（后续章）。

### 2.4 过滤式 SFT 的真身：$\nabla\log J$

固定 $x$，二元奖励，成功概率 $J=P_\pi(R=1)$。第 $k$ 轮过滤式 SFT 在 $\theta_k$ 处的**第一步梯度**是

$$\frac{\mathbb E_{\pi_k}[R\,\nabla\log\pi]}{J}=\frac{\nabla J}{J}=\nabla\log J$$

所以：**on-policy 的过滤式 SFT 与策略梯度方向相同，只是前者在最大化 $\log J$，后者在最大化 $J$。** 步长相差一个 $1/J$，成功率越低，过滤式的步子越大（它是对"成功"事件做 EM，Dayan & Hinton 1997；ReST-EM 即此思路）〔⚠️C16〕。

以单个 Bernoulli 的 logit 参数为例：$\partial J/\partial\theta=p(1-p)$，而 $\partial\log J/\partial\theta=1-p$。小 $p$ 时前者消失，后者不消失（当然，二者都需要采到成功样本才能估计，见 §3.2）。〔🟡J8：这是我的推导，数学成立；"这是二者的主要差别"是我的判断〕

### 2.5 回答第 1 章的悬念

| 维度 | 迭代过滤式 SFT | 策略梯度族 |
|---|---|---|
| 采样刷新 | 每轮一批 | 每步或每几步 |
| 权重符号 | 只有正 | 可正可负 |
| 权重粒度 | $0/1$ | 连续，可带 advantage |
| 最大化的量 | $\log J$ | $J$（或 $J_\beta$） |
| 约束 | 通常无，靠少步数 | KL / 裁剪（后续章） |

**答案**：差别是**四个可单独拨动的旋钮**，不是物种差异。"RL 比过滤式 SFT 强多少"成了一个可以做消融的问题。已有的一些对照表明，在一些设置里差距不大，差距主要出现在熵、探索和后期。〔⚠️C17 C18；🟡J9：这是我的立场，你可以改为"开放问题"〕

**【实验 I4】同一个梯度，三个旋钮。**（HTML 见第四节）

画布与第 1 章 I2 同一风格：详略 × 抽象层级，**左图是地形 $R$**（旗子 ★ 是 SFT 数据，插在坡上，不在最高点），**右图是当前策略的概率**。有两座山：近处的 A（高 0.6）、远处且更窄的 B（高 0.95）。

先预测：

1. 把采样固定在 $\pi_0$（$M=\infty$）与每步重采样（$M=1$），谁的期望奖励终值更高？
2. "只正"与"只负"期望梯度相同（命题 2），轨迹会相同吗？
3. 把 $\pi_0$ 变窄（模拟 SFT 过度），B 山还找得到吗？
4. 核宽 σ 从 0.3 调到 3，B 区的概率质量会怎样？

我的推断（均未实测〔🔵X5〕）：1 是 $M=1$ 更高，$M=\infty$ 的上限是"$\pi_0$ 的限制分布"。2 是轨迹不同，熵的走向不同。3 是 $\pi_0$ 越窄越找不到。4 我没有把握，以实测为准。

> **这个实验要推翻的信念**："RL 采样到哪里，就能学到哪里。" 实际上，它只能学到**采得到**的地方，外扩靠的是泛化（σ），而 σ 正是第 1 章的归纳偏置。

---

## 3. 采样分布：为什么 $q$ 要靠近 $\pi$，以及起步问题

**【问题】** 既然 $q$ 是一个旋钮，它该拨到哪？

### 3.1 靠近 $\pi$ 的两个理由

1. **对症 F3**：$q=\pi_\theta$ 时，奖励评价的是模型**自己的前缀分布**上的行为，训练分布 ≈ 部署分布。这与 DAgger 的精神一致（在学习者的分布上取标签）〔⚠️C4〕。**区别**：DAgger 有逐步的专家标签，RL 只有终局奖励，所以带来了长序列的**信用分配**问题（后续章）。
2. **支撑外扩**：每轮 $\pi$ 变了，样本分布跟着变。但是（§1.3 读法 1）外扩只能发生在**当前能采到**的地方。

### 3.2 引理 3（起步）

对一道二元奖励的题，成功率 $p=\sigma(\theta)$：

- **梯度大小**：$\partial J/\partial\theta=p(1-p)$。$p\to0$ 时梯度消失。
- **组采样**（每步采 $G$ 个）：一组内全对或全错（**零方差组**，组内基线下 advantage 全为 0）的概率为

$$P_{\text{zero}}=p^G+(1-p)^G$$

- **首次采到成功的期望步数**（$p$ 在此期间不变，因为全错时无更新）：

$$\mathbb E[T_{\text{escape}}]=\frac{1}{1-(1-p)^G}\;\approx\;\frac{1}{Gp}\quad(Gp\ll1)$$

**推论**：增大 $G$ 或抬高起点 $p_0$ 才有用；"训练更久"对 $p_0\approx0$ 的题没用。

> **算一下**：$p_0=0.002,G=8$：零信号概率 $(0.998)^8\approx0.984$，$\mathbb E[T]\approx63$ 步。$G=64$：零信号 $\approx0.88$，$\mathbb E[T]\approx8$ 步。

**【实验 I6】起步：什么时候开始学。**（HTML 见第四节）
先预测：$p_0$ 差 10 倍，起步时间差多少？把 $G$ 翻倍呢？打开"按组内标准差归一"后曲线怎么变？

### 3.3 SFT 的真正位置（取代旧 Q8）

SFT 在 RL 之前的作用，是把 $p_0$ 从接近 0 抬到非零，让信号可用（**冷启动**）。

- **纯 RL 能起步的例子**：DeepSeek-R1-Zero 直接对基座模型做 RL，不经 SFT〔⚠️C19〕。条件是基座在数学 / 代码题上 $p_0$ 本来就不为零。
- **起不来的情形**：任务格式复杂、基座几乎从不输出合规格式时，$p_0\approx0$，信号为零。

### 3.4 探索靠泛化外扩

在表格式极限下（I4 中 σ≈0），质量无法跳到从未采到的地方。有核平滑时，邻近的高分样本能把附近"抬起来"。**我的推断**：RL 的探索与第 1 章的 F1 是同一机制在两端相遇，即归纳偏置决定"邻近"的含义。〔🔵X5：以 I4 实测为准〕

### 3.5 锐化，还是扩展：一个开放问题

$\text{pass@}k=\mathbb E_x\big[1-(1-p_x)^k\big]$。

- 在"独立 logit + 精确梯度"的玩具里，每题 $p_x$ 只会上升，pass@$k$ 不会下降，只是在大 $k$ 处基座已经接近饱和，增益很小。
- 真实训练里有参数共享、有限样本、熵塌缩，可能使大 $k$ 的 pass@$k$ 不升甚至下降。Yue et al.（2025）报告 RLVR 后大 $k$ 的 pass@$k$ 不超过基座，但有后续工作反驳（长程 RL 等）〔⚠️C23〕。

本章只建立**可测的量**，不替你下结论。

---

## 4. 地形是谁画的：代理奖励

**【问题】** 若 $R$ 是学出来的 $\hat R$，而真目标是 $R^*$，优化 $\hat R$ 会发生什么？

### 4.1 过优化

Gao, Schulman & Hilton（2022）：随优化强度（用到初始策略的 KL 距离衡量）增大，代理奖励持续上升，而"金标准"奖励先升后降；该曲线的形状、峰值位置随奖励模型的数据量和参数量变化〔⚠️C21：函数形式我只记得大意，请核对〕。

### 4.2 一个可精确计算的优化强度：best-of-N

从 $\pi_0$ 采 $N$ 个、取 $\hat R$ 最大者。把格点按 $\hat R$ 升序排好，设累计质量为 $F_k$，则

$$P_N(\text{选中第 }k\text{ 个})=F_k^N-F_{k-1}^N,\qquad \mathbb E[R^*(\text{选中})]=\sum_kP_N(k)R^*_k$$

这是**精确期望**，不需要蒙特卡洛。其对 $\pi_0$ 的 KL 约为 $\ln N-\frac{N-1}{N}$〔⚠️C22：连续情形下该式为精确或上界，Beirami et al. 2024 指出离散时是上界〕。

### 4.3 奖励模型自己的归纳偏置

回扣第 1 章：$\hat R$ 在标注数据之外的值取决于它的归纳偏置。

- **核回归**（局部）：未标注处回到均值。优化它会挑中"噪声尖峰"（赢者诅咒：被选中的恰是误差为正的）。
- **线性模型**（外推）：沿它估出的斜率一直往外推。优化它会冲向远离数据的角落，真实得分先升后降（长度偏置是这类外推的典型）。

**【实验 I5】优化强度与代理失配。**（HTML 见第四节）
先预测：把 $N$ 从 1 加到 16384，真实奖励 $\mathbb E[R^*]$ 单调升吗？换"线性外推 RM"呢？标注数据多了呢？

> **这个实验要推翻的信念**："奖励模型分数越高，模型越好。"

### 4.4 验证器并非免疫

验证器没有泛化误差，但它**只验证它验证的东西**：答案匹配会被格式和边界情形利用，单元测试覆盖不全会被钻空子（Cobbe et al. 2021 用结果验证器；Lightman et al. 2023 对过程验证）〔⚠️C25〕。**稠密化奖励**（给部分分）能改善起步（§3.2），但也扩大了可被利用的面。这是一个权衡，没有免费午餐。

---

## 5. 地图：流水线与四个角色

> 这一节是"便利设施"，不引入新论点；为后续章统一符号。

### 5.1 后训练流水线

| # | 阶段 | 数据 | 数据由谁产生 | 作用 |
|---|---|---|---|---|
| 0 | 预训练 | 海量无标注文本 | 互联网 | 知识与语言能力 |
| 1 | SFT | (指令, 回答) | 人**写** | 格式、冷启动（抬高 $p_0$） |
| 2 | 偏好优化（RLHF / DPO 等） | (指令, 更好, 更差) | 人**比较** | 风格与取舍 |
| 3 | RLVR | (题目, 可判定答案) | 程序**判定** | 把已有能力的成功率抬高，是否扩展新能力有争议（§3.5） |

"RLVR"一词来自 Tülu 3（Lambert et al., 2024）〔⚠️C24〕。

> **相对旧稿的更正**：旧稿说阶段 3 "给推理与试错"，这个说法倾向性太强，已按 §3.5 改写。旧稿也说"三个阶段按生成 → 判断 → 判定的成本递减排下来"，这是我们的组织方式，不是文献原文。〔🟡J2 同类〕

### 5.2 四个角色（以 PPO-RLHF 为全集）

| 角色 | 符号 | RL 期间更新？ | 在其他配方里 |
|---|---|---|---|
| 策略 | $\pi_\theta$ | ✅ | 始终存在 |
| 参考 | $\pi_{\text{ref}}$ | ❌ | 提供 KL 锚（命题 0）；**有的配方去掉**〔⚠️C20〕 |
| 奖励模型 | $r_\phi$ | ❌ | RLVR 里被验证器取代（无参数）；DPO 里隐式存在 |
| 价值（critic） | $V_\psi$ | ✅ | GRPO 用组内均值作基线，**不需要 critic**〔⚠️C19〕 |

**三个现在要记住的结论**（相对旧稿已更正）：

1. 被优化的是 $\pi_\theta$（PPO 里还有 $V_\psi$）。$R$ 是冻结的奖励模型，或没有参数的验证器。
2. **$R$ 是代理**，验证器也是（对真目标的窄代理），所以 §4 总适用。
3. **$\pi_{\text{ref}}$ 的作用是提供命题 0 里的锚**，不是"唯一作用是拴住"。是否使用它是配方的选择。

> **[静态图 S2.2]** 流水线横条 + 四角色图标，用连线标出"阶段 1 → $\pi_\theta$ 初值与 $\pi_{\text{ref}}$"、"阶段 2 → $r_\phi$"。**不做动效、不做交互**（沿用第 1 章 VIZ-1.8 的结论：动画不增加信息）。

---

## 6. 小结：F1–F4 的账，结清了多少

| 失效 | RL 的回应 | **仍未解决**（后续章） |
|---|---|---|
| F1 形状失配 | 对任意 $y$ 评价（RM 外推 / 验证器） | 问题搬到奖励的泛化（§4） |
| F2 示范者上限 | 判断替代写作 | 判断者的上限；验证器的覆盖 |
| F3 复合误差 | on-policy 采样 | 长序列信用分配、梯度方差 |
| F4 知识失配、无负信号 | on-policy 负样本 | 需要奖励设计让弃答 ≥ 错答 |

**RL 没有解决，而是重新分配了难题。** 每一行右列，就是后面每一章的入口：方差与信用分配（策略梯度章）、信赖域与 KL（PPO 章）、代理奖励（奖励章）、熵与崩溃（诊断章）。

---

## 7. 自测

**Q1（复述）** 统一式（★）里，SFT、过滤式 SFT、REINFORCE 的 $(q,w)$ 分别取什么？
> SFT：$q=\hat p$，$w=1$。过滤式：$q=\pi_k$，$w=\mathbb 1[R\ge\tau]/Z$。REINFORCE：$q=\pi_\theta$，$w=R$（可减基线）。

**Q2（计算）** 二元奖励，$J=0.2$。采到一个成功样本和一个失败样本，分别写出 $w_+,w_-,w_b$。它们的期望梯度有什么关系？
> 成功：$(1,\,0,\,0.8)$。失败：$(0,\,-1,\,-0.2)$。三者期望梯度都等于 $\nabla J$（相差常数，期望为零）；但单样本的更新方向和方差不同。

**Q3（命题 0）** $\beta\to\infty$ 和 $\beta\to0$ 时 $\pi^*$ 各是什么？它的支撑与 $\pi_{\text{ref}}$ 什么关系？
> $\pi_{\text{ref}}$；$\arg\max R$ 上的 delta。支撑 ⊆ $\pi_{\text{ref}}$ 的支撑。

**Q4（引理 3）** $p_0=0.002$，$G=8$：每步零信号的概率与期望起步步数？$G$ 加到 64 呢？
> $0.984$，$\approx63$；$0.88$，$\approx8$。

**Q5（应用）** 某团队：用 SFT 模型对 10 万题各采 8 条，取最高分加入数据、重训 SFT。声称"这就是 RL"。请用 $(q,w)$ 与旋钮表定位它。
> 这是 RFT：$q=\pi_0$（若不迭代，$q$ 固定），$w=\mathbb 1[\text{最高分}]$，最大化 $\log J$ 一类的量。若迭代多轮、每轮用新模型重采，就是 ReST / expert iteration。它是策略梯度族的相邻成员，**不是**"不是 RL"，也**不是**在线 RL，区别在刷新频率、有无负权重、权重粒度和是否有 KL。

**Q6（诊断）** 奖励 `R = 1 若答案正确，否则 0`，它的地形是"平原 + 孤峰"。请用引理 3 解释训练行为，并给出两条改进及各自风险。
> 当 $p\to0$ 时梯度 $p(1-p)\to0$，零方差组比例高，训练起不来。改进：① 先 SFT 抬高 $p_0$，或过滤掉全对 / 全错的题（动态采样，DAPO 一类〔⚠️C20〕）。② 给部分分（稠密化），风险是扩大可被利用的面（§4.4）。

**Q7（判断）** 哪个是**错**的？
(a) 奖励完美时，RL 一定比 SFT 找到更好的解。
(b) 命题 0 下，RL 最优策略的支撑 ⊆ $\pi_{\text{ref}}$ 的支撑。
(c) 二元奖励、on-policy、基线精确时，只用正样本与只用负样本的期望梯度相同。
> (a) 错。"一定"过强：受限于起步概率、采样支撑、方差、步数。(b)(c) 对。

**Q8（设计）** 在你自己的任务上，用统一式设计一个 2×2×2 的消融，区分三个旋钮各自的贡献。
> $q$：固定 vs 在线（或刷新间隔）；$w$ 符号：只正 vs 正负；$w$ 粒度：$0/1$ vs 连续。固定奖励与总采样量，记录 pass@1、pass@$k$、熵、起步时间。

---

## 8. 常见误解

| 误解 | 精确化 |
|---|---|
| "RL 是另一个物种" | 同属 $(q,w)$ 族；差在旋钮 |
| "有了奖励就不需要在线采样" | 在线性是连续旋钮，且受起步概率支配 |
| "负样本把模型推向好答案" | 负梯度按现有概率重新分配，不指向"好" |
| "RL 的分布更厚" | 无正则的最优解是 delta；厚度由 $\beta$ 与 $\pi_{\text{ref}}$ 决定 |
| "奖励的定义域是整个 $\mathcal Y$，所以覆盖面" | 值是外推出来的，问题搬到奖励泛化 |
| "RL 探索整个回答空间" | 受采样支撑和起步概率约束；KL 只是部分配方的额外围栏 |
| "模型知道答案但不说" | 一部分是真的：采样成功率低但非零，RL 把它抬高（锐化）；是否产生新能力有争议（§3.5） |
| "稠密奖励总是更好" | 起步更容易，但被利用的面更大 |

## 9. 可证伪判断（均为猜想〔🟡J4〕）

- **H4**：二元奖励任务上，迭代过滤式 SFT 与 on-policy 策略梯度在早期 pass@1 的差距小；差距主要出现在训练后期的熵与大 $k$ 的 pass@$k$ 上〔来自 C17，待核〕。
- **H5**：每题的学习启动时间 $\propto 1/(G\,p_0)$（对 $p_0$ 小的题）；SFT 过窄（大 SFT 后熵低）的 $\pi_0$ 使后续 RL 的探索更慢。
- **H6**：Goodhart 曲线中，真实奖励的峰值位置随奖励模型训练数据量增大而右移（峰值对应的优化强度变大）〔来自 C21，待核〕。

**反驳条件**：H4 中差距在早期就显著；H5 中启动时间与 $1/(Gp_0)$ 偏离量级；H6 中峰值位置与数据量无关。

## 10. 论文卡片

| 挂在哪 | 出处 | 读法 | 状态 |
|---|---|---|---|
| §1.1 | Christiano et al. 2017 | 看后空翻实验的标注量 | ⚠️C12 |
| §1.2 | Bradley–Terry 1952；Ziegler 2019；Stiennon 2020；Ouyang 2022 | 成对偏好如何变成奖励模型 | ⚠️C13 |
| §1.3 | Peters & Schaal 2007；Levine 2018；Rafailov et al. 2023 | 闭式最优解的出处 | ⚠️C14 |
| §2.1 | Williams 1992；Sutton et al. 1999 | REINFORCE 与策略梯度定理 | ⚠️C15 |
| §2.4 | Singh et al. 2023（ReST-EM）；Dong 2023（RAFT）；Zelikman 2022（STaR）；Anthony 2017 | 迭代过滤式 SFT 的变体 | ⚠️C16 |
| §0 / §2.5 | Xiong et al. 2025 | RAFT++ 对 GRPO | ⚠️C17 |
| §2.3 | Zhu et al. 2025；Tajwar et al. 2024 | 负样本、on-policy 数据的作用 | ⚠️C18 |
| §3.3 | Shao 2024（GRPO）；DeepSeek-R1 2025；Liu 2025（Dr. GRPO，标准差归一的争议） | R1-Zero 与组内基线 | ⚠️C19 |
| §3.2 / §5.2 | Yu et al. 2025（DAPO） | 动态采样、去 KL | ⚠️C20 |
| §4.1 | Gao, Schulman & Hilton 2022 | 过优化曲线 | ⚠️C21 |
| §4.2 | Nakano 2021；Beirami 2024 | best-of-N 的 KL | ⚠️C22 |
| §3.5 | Yue et al. 2025；Liu et al. 2025（ProRL）；Kirk et al. 2023 | 锐化 vs 扩展 | ⚠️C23 |
| §5.1 | Lambert et al. 2024（Tülu 3） | RLVR 一词 | ⚠️C24 |
| §4.4 | Cobbe et al. 2021；Lightman et al. 2023 | 结果与过程验证器 | ⚠️C25 |

> 以上引用全部凭记忆给出，页码与细节请核对后再定稿。

---

# 三、章号对照（需你确认）〔🟡J7〕

旧稿的章号互相矛盾，我先按以下编号写，你确认或给出总纲：

| 本章写作的占位名 | 我建议的章号 | 内容 |
|---|---|---|
| 策略梯度章 | 第 3 章 | 方差、基线、信用分配 |
| 奖励章 | 第 4 章 | Bradley–Terry、奖励模型、过优化 |
| PPO / KL 章 | 第 5 章 | 重要性采样、裁剪、KL |
| GRPO / RLVR 章 | 第 6 章 | 组内基线、可验证奖励 |
| 诊断章 | 第 7 章 | 熵塌缩、崩溃诊断 |
| 离线章 | 第 8 章 | DPO、离线偏好方法 |

---

# 四、三个交互的 HTML

保存为独立 `.html` 即可运行。**三个都没有在浏览器里实测**〔🔵X5–X7〕。默认参数没有调优，如果默认设置下现象不明显，请告诉我，我据实测调整。

## I4 · 同一个梯度，三个旋钮

```html
<!doctype html>
<html lang="zh"><head><meta charset="utf-8"><title>I4 · 同一个梯度，三个旋钮</title>
<style>
body{font:14px/1.55 system-ui,sans-serif;max-width:880px;margin:14px auto;padding:0 12px;color:#222}
canvas{border:1px solid #bbb;background:#111}
.cv{display:flex;gap:16px;flex-wrap:wrap}
.cv div{font-size:12px;color:#555}
.ctl{display:grid;grid-template-columns:repeat(auto-fill,minmax(250px,1fr));gap:6px 18px;margin:10px 0}
label{display:block;font-size:13px}
input[type=range]{width:100%}
button{padding:5px 12px;margin:2px 6px 2px 0}
.m{background:#f4f4f7;border-radius:6px;padding:8px 10px;margin-top:8px;font-variant-numeric:tabular-nums}
.small{color:#666;font-size:12px}
</style></head><body>
<h3>I4 · 同一个梯度，三个旋钮</h3>
<p class="small">更新量 = Σᵢ wᵢ (e<sub>yᵢ</sub> − π)，yᵢ ~ q。SFT：q=旗子，w=1；RL 族：q=（可能滞后的）π，w=奖励的函数。<br>
左：地形 R（★ = SFT 数据，虚线圈 = A 山 / B 山）。右：当前策略的概率。<b>先预测再运行</b>：①固定 q=π₀ 与每步重采样，谁的 E[R] 更高？②"只正"与"只负"的期望梯度相同，轨迹会相同吗？③π₀ 变窄，B 山还找得到吗？</p>
<div class="cv">
 <div><canvas id="cvR" width="400" height="400"></canvas><br>地形 R 与 SFT 数据（★）</div>
 <div><canvas id="cvP" width="400" height="400"></canvas><br>当前策略 π（亮度 = √概率）</div>
</div>
<canvas id="cvH" width="820" height="150" style="margin-top:8px"></canvas>
<div class="ctl">
 <label>方法 <select id="meth"><option value="rl">RL 族（采样 + 权重）</option><option value="sft">SFT（只用旗子）</option></select></label>
 <label>q 的刷新间隔 M（步）<select id="mref"><option value="1">1（完全 on-policy）</option><option value="5">5</option><option value="25">25</option><option value="100">100</option><option value="inf">∞（固定 q=π₀）</option></select></label>
 <label>权重 w <select id="wm"><option value="pos">只正：1[R&gt;τ]</option><option value="neg">只负：−1[R≤τ]</option><option value="cont">连续：R − 批均值</option></select></label>
 <label>"只正"的归一化 <select id="nm"><option value="n">除以 n（≈∇J）</option><option value="succ">除以成功数（RFT 风格，≈∇log J）</option></select></label>
 <label>每步采样数 n = <b id="nv"></b><input id="n" type="range" min="4" max="256" step="4" value="32"></label>
 <label>阈值 τ = <b id="tv"></b><input id="tau" type="range" min="0.2" max="0.9" step="0.05" value="0.45"></label>
 <label>核宽 σ（格）= <b id="sv"></b> <span class="small">（≈0.3 即表格式；大 = 泛化强）</span><input id="sg" type="range" min="0.3" max="5" step="0.1" value="1.5"></label>
 <label>π₀ 宽度 = <b id="wv"></b> <span class="small">（小 = SFT 后更窄）</span><input id="s0" type="range" min="0.08" max="0.25" step="0.01" value="0.14"></label>
 <label>学习率 η = <b id="ev"></b><input id="eta" type="range" min="1" max="20" step="1" value="6"></label>
 <label>每帧步数 <b id="pv"></b><input id="sp" type="range" min="1" max="30" step="1" value="5"></label>
</div>
<button id="bRun">▶ 运行</button><button id="bRst">重置</button>
<div class="m" id="info"></div>
<p class="small">说明：策略是 40×40 格上的 softmax，函数空间核梯度下降（与第 1 章 I2 同构），单步 logit 变化上限 0.5。步数不对应真实训练步数。默认参数未调优。</p>
<script>
const $=id=>document.getElementById(id);
const N=40,CS=10,M=N*N,MAXS=3000;
const cR=$('cvR').getContext('2d'),cP=$('cvP').getContext('2d'),cH=$('cvH').getContext('2d');
const Rw=new Float64Array(M),inA=new Uint8Array(M),inB=new Uint8Array(M);
const A={u:.35,v:.55,s:.12,h:.55},B={u:.78,v:.30,s:.07,h:.95};
for(let j=0;j<N;j++)for(let i=0;i<N;i++){const n=j*N+i,u=(i+.5)/N,v=1-(j+.5)/N;
 const dA=(u-A.u)**2+(v-A.v)**2,dB=(u-B.u)**2+(v-B.v)**2;
 Rw[n]=.05+A.h*Math.exp(-dA/(2*A.s**2))+B.h*Math.exp(-dB/(2*B.s**2));
 inA[n]=dA<.15**2?1:0;inB[n]=dB<.10**2?1:0}
const cell=(u,v)=>Math.floor((1-v)*N)*N+Math.floor(u*N);
const stars=[cell(.24,.46),cell(.31,.38),cell(.27,.64)];
const p0=new Float64Array(M),pi=new Float64Array(M),piq=new Float64Array(M),z=new Float64Array(M),g=new Float64Array(M),tmp=new Float64Array(M),out=new Float64Array(M);
let t=0,run=false,H=[],zero=0;
function mkPrior(){const s0=+$('s0').value;let s=0;
 for(let j=0;j<N;j++)for(let i=0;i<N;i++){const n=j*N+i,u=(i+.5)/N,v=1-(j+.5)/N;
  p0[n]=Math.exp(-((u-.22)**2+(v-.50)**2)/(2*s0*s0))+1e-7;s+=p0[n]}
 for(let n=0;n<M;n++)p0[n]/=s}
function softmax(){let m=-1e9;for(let n=0;n<M;n++)if(z[n]>m)m=z[n];let s=0;
 for(let n=0;n<M;n++){pi[n]=Math.exp(z[n]-m);s+=pi[n]}for(let n=0;n<M;n++)pi[n]/=s}
function blur(g,s){
 if(s<0.45){out.set(g);return out}
 const r=Math.ceil(3*s),k=[];for(let d=-r;d<=r;d++)k.push(Math.exp(-d*d/(2*s*s)));
 for(let j=0;j<N;j++)for(let i=0;i<N;i++){let a=0;for(let d=-r;d<=r;d++){const ii=i+d;if(ii>=0&&ii<N)a+=k[d+r]*g[j*N+ii]}tmp[j*N+i]=a}
 for(let j=0;j<N;j++)for(let i=0;i<N;i++){let a=0;for(let d=-r;d<=r;d++){const jj=j+d;if(jj>=0&&jj<N)a+=k[d+r]*tmp[jj*N+i]}out[j*N+i]=a}
 return out}
function sampleIdx(q,n){const cdf=new Float64Array(M);let a=0;for(let k=0;k<M;k++){a+=q[k];cdf[k]=a}
 const o=[];for(let s=0;s<n;s++){const r=Math.random()*a;let lo=0,hi=M-1;
  while(lo<hi){const mid=(lo+hi)>>1;if(cdf[mid]<r)lo=mid+1;else hi=mid}o.push(lo)}return o}
function step(){
 g.fill(0);
 if($('meth').value=='sft'){const k=stars.length;for(const c of stars)g[c]+=1/k;for(let c=0;c<M;c++)g[c]-=pi[c]}
 else{
  const Mr=$('mref').value,n=+$('n').value,tau=+$('tau').value,wm=$('wm').value;
  let q;if(Mr=='inf')q=p0;else{if(t%(+Mr)==0)piq.set(pi);q=piq}
  const idx=sampleIdx(q,n),r=idx.map(c=>Rw[c]);let w;
  if(wm=='pos')w=r.map(x=>x>tau?1:0);else if(wm=='neg')w=r.map(x=>x>tau?0:-1);
  else{const m=r.reduce((a,b)=>a+b,0)/n;w=r.map(x=>x-m)}
  let S=0,any=false;idx.forEach((c,i)=>{g[c]+=w[i];S+=w[i];if(Math.abs(w[i])>1e-12)any=true});
  if(!any)zero++;
  let sc=1/n;if(wm=='pos'&&$('nm').value=='succ'){sc=1/Math.max(1,S)}
  for(let c=0;c<M;c++)g[c]=sc*(g[c]-S*pi[c]);
 }
 const h=blur(g,+$('sg').value);let mh=0;for(let c=0;c<M;c++)mh=Math.max(mh,Math.abs(h[c]));
 const e=Math.min(+$('eta').value,.5/(mh+1e-12));
 for(let c=0;c<M;c++)z[c]+=e*h[c];
 softmax();t++;if(t%5==0)record()}
function mets(){let E=0,a=0,b=0,Hh=0;for(let c=0;c<M;c++){const p=pi[c];E+=p*Rw[c];if(inA[c])a+=p;if(inB[c])b+=p;if(p>1e-12)Hh-=p*Math.log(p)}
 return{E,a,b,perp:Math.exp(Hh)}}
function record(){H.push({t,...mets()})}
function reset(){mkPrior();for(let n=0;n<M;n++)z[n]=Math.log(p0[n]);softmax();piq.set(pi);t=0;zero=0;H=[];run=false;$('bRun').textContent='▶ 运行';record()}
const col=v=>`hsl(${250-210*v},80%,${12+45*v}%)`;
function ring(c,u,v,r,dash){c.strokeStyle='rgba(255,255,255,.8)';c.setLineDash(dash);c.beginPath();c.arc(u*400,(1-v)*400,r*400,0,7);c.stroke();c.setLineDash([])}
function draw(){
 for(let j=0;j<N;j++)for(let i=0;i<N;i++){const n=j*N+i;cR.fillStyle=col(Rw[n]);cR.fillRect(i*CS,j*CS,CS,CS)}
 let mx=0;for(let n=0;n<M;n++)mx=Math.max(mx,pi[n]);
 for(let j=0;j<N;j++)for(let i=0;i<N;i++){const v=Math.sqrt(pi[j*N+i]/mx);cP.fillStyle=`hsl(${250-210*v},80%,${10+47*v}%)`;cP.fillRect(i*CS,j*CS,CS,CS)}
 [cR,cP].forEach(c=>{ring(c,A.u,A.v,.15,[4,4]);ring(c,B.u,B.v,.10,[4,4]);c.fillStyle='#fff';c.font='12px sans-serif';
  c.fillText('A',A.u*400-4,(1-A.v)*400-.15*400-4);c.fillText('B',B.u*400-4,(1-B.v)*400-.10*400-4)});
 stars.forEach(s=>{const i=s%N,j=(s/N)|0;[cR,cP].forEach(c=>{c.fillStyle='#fff';c.font='14px sans-serif';c.fillText('★',i*CS-3,j*CS+10)})});
 cH.fillStyle='#111';cH.fillRect(0,0,820,150);cH.strokeStyle='#444';cH.strokeRect(34,8,770,114);
 [['E','#58d68d','E[R]'],['b','#5dade2','π(B区)'],['pp','#f5b041','有效回答数 exp(H)（相对）']].forEach(([k,c,nm],q)=>{
  cH.strokeStyle=c;cH.beginPath();
  H.forEach((h,i)=>{const v=k=='pp'?Math.min(h.perp/H[0].perp,1.2)/1.2:h[k];const x=34+770*h.t/MAXS,y=122-114*v;i?cH.lineTo(x,y):cH.moveTo(x,y)});cH.stroke();
  cH.fillStyle=c;cH.font='12px sans-serif';cH.fillText(nm,44+q*130,142)});
 const m=mets(),m0=H[0];let note='';
 if(t==0)note='初始 = π₀。';
 else if($('meth').value=='sft')note=`SFT：质量收向旗子。旗子处的 R 约 0.24–0.38，低于 A 山顶（0.6）——旗子不是最高点。`;
 else if(m.b>.3)note='质量已大量进入 B 区。';
 else if(m.a>.5&&m.b<.01)note='质量集中在 A 区，B 区几乎没有质量：采样没有到过 B，或到过但信号太弱。';
 else if(zero>t*.5)note='超过一半的步没有信号（没采到成功 / 全部同权重）。';
 else note='继续运行，对照三个旋钮与你的预测。';
 $('info').innerHTML=`步数 <b>${t}</b>/${MAXS}｜E<sub>π</sub>[R] <b>${m.E.toFixed(3)}</b>（初始 ${m0.E.toFixed(3)}）｜π(A区) <b>${(m.a*100).toFixed(1)}%</b>｜π(B区) <b>${(m.b*100).toFixed(2)}%</b>｜有效回答数 exp(H) <b>${m.perp.toFixed(1)}</b>（初始 ${m0.perp.toFixed(1)}）｜零信号步数 <b>${zero}</b><br><span class="small">${note}</span>`}
function loop(){if(run&&t<MAXS){for(let k=0;k<+$('sp').value&&t<MAXS;k++)step()}draw();requestAnimationFrame(loop)}
function sync(){$('nv').textContent=$('n').value;$('tv').textContent=(+$('tau').value).toFixed(2);$('sv').textContent=(+$('sg').value).toFixed(1);$('wv').textContent=(+$('s0').value).toFixed(2);$('ev').textContent=$('eta').value;$('pv').textContent=$('sp').value}
['meth','mref','wm','nm','n','tau','sg','s0','eta'].forEach(id=>$(id).oninput=()=>{sync();reset()});
$('sp').oninput=sync;$('bRun').onclick=()=>{run=!run;$('bRun').textContent=run?'⏸ 暂停':'▶ 运行'};$('bRst').onclick=reset;
sync();reset();loop();
</script></body></html>
```

## I5 · 优化强度与代理失配（best-of-N 的精确期望）

```html
<!doctype html>
<html lang="zh"><head><meta charset="utf-8"><title>I5 · 地形是谁画的</title>
<style>
body{font:14px/1.55 system-ui,sans-serif;max-width:900px;margin:14px auto;padding:0 12px;color:#222}
canvas{border:1px solid #bbb;background:#111}
.cv{display:flex;gap:12px;flex-wrap:wrap}.cv div{font-size:12px;color:#555}
.ctl{display:grid;grid-template-columns:repeat(auto-fill,minmax(250px,1fr));gap:6px 18px;margin:10px 0}
label{display:block;font-size:13px}input[type=range]{width:100%}
button{padding:5px 12px;margin:2px 6px 2px 0}
.m{background:#f4f4f7;border-radius:6px;padding:8px 10px;margin-top:8px;font-variant-numeric:tabular-nums}
.small{color:#666;font-size:12px}
</style></head><body>
<h3>I5 · 优化强度越大，真实奖励一定越高吗？</h3>
<p class="small">"人类"在 π₀ 的样本上给带噪声的标签，奖励模型 R̂ 由这些标签拟合。优化 = 从 π₀ 采 N 个、取 R̂ 最大者；<b>期望是精确计算的</b>（不是模拟）。<b>先预测</b>：N 从 1 增到 16384，真实奖励 E[R*] 单调上升吗？换成"线性外推 RM"呢？标注数据多了呢？</p>
<div class="cv">
 <div><canvas id="c1" width="280" height="280"></canvas><br>真实奖励 R*（白点 = 被标注的样本）</div>
 <div><canvas id="c2" width="280" height="280"></canvas><br>奖励模型 R̂（各自归一化显示）</div>
 <div><canvas id="c3" width="280" height="280"></canvas><br>在所选 N 下被选中的位置分布（√）</div>
</div>
<canvas id="c4" width="860" height="220" style="margin-top:8px"></canvas>
<div class="ctl">
 <label>奖励模型类型 <select id="type"><option value="ker">核回归（局部，未标注处回到均值）</option><option value="lin">线性（外推）</option></select></label>
 <label>标注数 m = <b id="mv"></b><input id="m" type="range" min="5" max="300" step="5" value="40"></label>
 <label>标注噪声 s = <b id="sv"></b><input id="s" type="range" min="0" max="0.4" step="0.02" value="0.1"></label>
 <label>查看的优化强度 N = 2^<b id="kv"></b><input id="k" type="range" min="0" max="14" step="1" value="6"></label>
</div>
<button id="bNew">重新抽标注样本</button>
<div class="m" id="info"></div>
<p class="small">KL(best-of-N‖π₀) 约为 ln N − (N−1)/N（连续情形；离散时为上界）。真实奖励 R* 与第 2 章 I4 同一地形。参数未调优。</p>
<script>
const $=id=>document.getElementById(id);
const N=40,M=N*N,KM=14;
const Rs=(u,v)=>.05+.55*Math.exp(-((u-.35)**2+(v-.55)**2)/(2*.12**2))+.95*Math.exp(-((u-.78)**2+(v-.30)**2)/(2*.07**2));
const Rg=new Float64Array(M),p0=new Float64Array(M),Rh=new Float64Array(M);
let ps=0;for(let j=0;j<N;j++)for(let i=0;i<N;i++){const n=j*N+i,u=(i+.5)/N,v=1-(j+.5)/N;
 Rg[n]=Rs(u,v);p0[n]=Math.exp(-((u-.22)**2+(v-.5)**2)/(2*.14**2))+1e-7;ps+=p0[n]}
for(let n=0;n<M;n++)p0[n]/=ps;
const cdf=new Float64Array(M);{let a=0;for(let n=0;n<M;n++){a+=p0[n];cdf[n]=a}}
let pts=[],Eh=[],Eg=[],order=[],Fc=[];
const gauss=()=>Math.sqrt(-2*Math.log(Math.random()+1e-12))*Math.cos(2*Math.PI*Math.random());
function newLabels(){const m=+$('m').value,s=+$('s').value;pts=[];
 for(let q=0;q<m;q++){const r=Math.random();let lo=0,hi=M-1;while(lo<hi){const mid=(lo+hi)>>1;if(cdf[mid]<r)lo=mid+1;else hi=mid}
  const u=((lo%N)+Math.random())/N,v=1-((Math.floor(lo/N)+Math.random())/N);pts.push({u,v,y:Rs(u,v)+s*gauss()})}fit()}
function solve3(Aa,b){const a=Aa.map((r,i)=>[...r,b[i]]);
 for(let i=0;i<3;i++){let p=i;for(let r=i+1;r<3;r++)if(Math.abs(a[r][i])>Math.abs(a[p][i]))p=r;[a[i],a[p]]=[a[p],a[i]];
  for(let r=i+1;r<3;r++){const f=a[r][i]/a[i][i];for(let c=i;c<4;c++)a[r][c]-=f*a[i][c]}}
 const x=[0,0,0];for(let i=2;i>=0;i--){let s=a[i][3];for(let c=i+1;c<3;c++)s-=a[i][c]*x[c];x[i]=s/a[i][i]}return x}
function fit(){
 if($('type').value=='ker'){const h=.08,lam=.05,mu=pts.reduce((a,p)=>a+p.y,0)/pts.length;
  for(let j=0;j<N;j++)for(let i=0;i<N;i++){const u=(i+.5)/N,v=1-(j+.5)/N;let sk=0,sy=0;
   for(const p of pts){const k=Math.exp(-((u-p.u)**2+(v-p.v)**2)/(2*h*h));sk+=k;sy+=k*p.y}
   Rh[j*N+i]=(sy+lam*mu)/(sk+lam)}}
 else{const Aa=[[1e-6,0,0],[0,1e-6,0],[0,0,1e-6]],b=[0,0,0];
  for(const p of pts){const f=[1,p.u,p.v];for(let a=0;a<3;a++){b[a]+=f[a]*p.y;for(let c=0;c<3;c++)Aa[a][c]+=f[a]*f[c]}}
  const w=solve3(Aa,b);for(let j=0;j<N;j++)for(let i=0;i<N;i++)Rh[j*N+i]=w[0]+w[1]*(i+.5)/N+w[2]*(1-(j+.5)/N)}
 order=[...Array(M).keys()].sort((a,b)=>Rh[a]-Rh[b]||a-b);Fc=[];let a=0;for(const c of order){a+=p0[c];Fc.push(a)}
 Eh=[];Eg=[];
 for(let k=0;k<=KM;k++){const Nn=Math.pow(2,k);let sh=0,sg=0,prev=0;
  for(let q=0;q<M;q++){const cur=Math.exp(Nn*Math.log(Math.min(Fc[q],1)));const pr=cur-prev;prev=cur;sh+=pr*Rh[order[q]];sg+=pr*Rg[order[q]]}
  Eh.push(sh);Eg.push(sg)}
 draw()}
const col=v=>`hsl(${250-210*Math.max(0,Math.min(1,v))},80%,${12+45*Math.max(0,Math.min(1,v))}%)`;
function draw(){
 const c1=$('c1').getContext('2d'),c2=$('c2').getContext('2d'),c3=$('c3').getContext('2d'),c4=$('c4').getContext('2d');const CS=7;
 let mn=1e9,mx=-1e9;for(let n=0;n<M;n++){mn=Math.min(mn,Rh[n]);mx=Math.max(mx,Rh[n])}
 for(let j=0;j<N;j++)for(let i=0;i<N;i++){const n=j*N+i;c1.fillStyle=col(Rg[n]);c1.fillRect(i*CS,j*CS,CS,CS);c2.fillStyle=col((Rh[n]-mn)/(mx-mn+1e-9));c2.fillRect(i*CS,j*CS,CS,CS)}
 c1.fillStyle='#fff';pts.forEach(p=>{c1.fillRect(p.u*280-1,(1-p.v)*280-1,2,2)});
 const k=+$('k').value,Nn=Math.pow(2,k),P=new Float64Array(M);let prev=0,pm=0;
 for(let q=0;q<M;q++){const cur=Math.exp(Nn*Math.log(Math.min(Fc[q],1)));P[order[q]]=cur-prev;prev=cur;pm=Math.max(pm,P[order[q]])}
 for(let j=0;j<N;j++)for(let i=0;i<N;i++){const v=Math.sqrt(P[j*N+i]/(pm+1e-12));c3.fillStyle=`hsl(${250-210*v},80%,${10+47*v}%)`;c3.fillRect(i*CS,j*CS,CS,CS)}
 c4.fillStyle='#fff';c4.fillRect(0,0,860,220);
 const all=[...Eh,...Eg],lo=Math.min(...all),hi=Math.max(...all),X=q=>50+780*q/KM,Y=v=>190-165*(v-lo)/(hi-lo+1e-9);
 c4.strokeStyle='#999';c4.strokeRect(50,25,780,165);
 [[Eh,'#d1495b','代理 E[R̂]'],[Eg,'#2a9d4a','真实 E[R*]']].forEach(([E,c,nm],q)=>{c4.strokeStyle=c;c4.lineWidth=2.5;c4.beginPath();E.forEach((v,i)=>i?c4.lineTo(X(i),Y(v)):c4.moveTo(X(i),Y(v)));c4.stroke();c4.fillStyle=c;c4.font='13px sans-serif';c4.fillText(nm,60+q*130,16)});
 c4.lineWidth=1;c4.strokeStyle='#888';c4.setLineDash([4,4]);c4.beginPath();c4.moveTo(X(k),25);c4.lineTo(X(k),190);c4.stroke();c4.setLineDash([]);
 c4.fillStyle='#555';c4.font='11px sans-serif';for(let q=0;q<=KM;q+=2){const n=Math.pow(2,q);c4.fillText('N=2^'+q,X(q)-16,205);c4.fillText('KL≈'+(Math.log(n)-(n-1)/n).toFixed(1),X(q)-16,217)}
 c4.fillText(hi.toFixed(2),8,32);c4.fillText(lo.toFixed(2),8,190);
 let kb=0;for(let q=1;q<=KM;q++)if(Eg[q]>Eg[kb])kb=q;
 const nt=kb<KM?`真实奖励在 N=2^${kb} 处达到最大（${Eg[kb].toFixed(3)}），之后降到 ${Eg[KM].toFixed(3)}，而代理仍在上升。`:'在所测范围内，真实奖励仍未见回落。';
 $('info').innerHTML=`N=2^${k}：E[R̂]=<b>${Eh[k].toFixed(3)}</b>，E[R*]=<b>${Eg[k].toFixed(3)}</b>，差 <b>${(Eh[k]-Eg[k]).toFixed(3)}</b>｜KL≈${(Math.log(Nn)-(Nn-1)/Nn).toFixed(2)} nats<br><span class="small">${nt}</span>`}
function sync(){$('mv').textContent=$('m').value;$('sv').textContent=(+$('s').value).toFixed(2);$('kv').textContent=$('k').value}
['type','m','s'].forEach(i=>$(i).oninput=()=>{sync();newLabels()});$('k').oninput=()=>{sync();draw()};$('bNew').onclick=newLabels;
sync();newLabels();
</script></body></html>
```

## I6 · 起步：什么时候开始学

```html
<!doctype html>
<html lang="zh"><head><meta charset="utf-8"><title>I6 · 起步问题</title>
<style>
body{font:14px/1.55 system-ui,sans-serif;max-width:800px;margin:14px auto;padding:0 12px;color:#222}
canvas{border:1px solid #bbb;display:block;margin:6px 0}
label{display:inline-block;margin:4px 16px 4px 0;font-size:13px}
button{padding:4px 10px;margin:2px 4px 2px 0}
.m{background:#f4f4f7;border-radius:6px;padding:8px 10px;margin-top:6px;font-variant-numeric:tabular-nums}
.small{color:#666;font-size:12px}
</style></head><body>
<h3>I6 · 成功率太低，信号几乎为零</h3>
<p class="small">单道二元奖励题，成功率 p=σ(θ)。每步采 G 个，用组内均值作基线。组内全对或全错 → 更新为 0（零方差组）。单题玩具里 p 只会上升，不代表真实训练（共享参数、有限样本、熵塌缩会改变这一点）。<br>
<b>先预测</b>：p₀ 差 10 倍，起步时间差几倍？G 翻倍呢？打开"按组内标准差归一"后会怎样？</p>
<canvas id="cv" width="760" height="300"></canvas>
<label>p₀ = 10^<b id="lv"></b> = <b id="pv"></b><br><input id="lp" type="range" min="-5" max="-0.5" step="0.1" value="-3" style="width:240px"></label>
<label>组大小 G = <b id="gv"></b><br><input id="G" type="range" min="2" max="64" step="1" value="8" style="width:160px"></label>
<label>学习率 η = <b id="ev"></b><br><input id="eta" type="range" min="0.5" max="10" step="0.5" value="2" style="width:140px"></label>
<label><input type="checkbox" id="sn"> 按组内标准差归一（GRPO 风格）</label><br>
<button onclick="setp(-4)">p₀=1e-4</button><button onclick="setp(-3)">1e-3</button><button onclick="setp(-2)">1e-2</button><button onclick="setp(-1)">1e-1</button><button onclick="sim()">重新模拟</button>
<div class="m" id="out"></div>
<script>
const $=id=>document.getElementById(id);const cx=$('cv').getContext('2d');
function setp(e){$('lp').value=e;sim()}
function sim(){
 const e10=+$('lp').value,p0=Math.pow(10,e10),G=+$('G').value,eta=+$('eta').value,T=2000,R=24,nm=$('sn').checked;
 $('lv').textContent=e10.toFixed(1);$('pv').textContent=p0.toExponential(1);$('gv').textContent=G;$('ev').textContent=eta;
 const traj=[];let zero=0,reached=[];
 for(let r=0;r<R;r++){let th=Math.log(p0/(1-p0)),tr=[],hit=-1;
  for(let t=0;t<T;t++){const p=1/(1+Math.exp(-th));tr.push(p);if(hit<0&&p>.5)hit=t;
   let s=0;for(let k=0;k<G;k++)if(Math.random()<p)s++;
   if(s==0||s==G)zero++;else th+=eta*(nm?Math.sqrt(s*(G-s))/G:s*(G-s)/(G*G))}
  traj.push(tr);reached.push(hit)}
 cx.clearRect(0,0,760,300);cx.strokeStyle='#999';cx.strokeRect(40,10,710,250);
 const X=t=>40+710*t/T,Y=p=>260-250*p;
 cx.strokeStyle='rgba(120,120,160,.35)';cx.lineWidth=1;
 traj.forEach(tr=>{cx.beginPath();tr.forEach((p,t)=>t?cx.lineTo(X(t),Y(p)):cx.moveTo(X(t),Y(p)));cx.stroke()});
 const med=[];for(let t=0;t<T;t++){const a=traj.map(x=>x[t]).sort((x,y)=>x-y);med.push((a[R/2-1]+a[R/2])/2)}
 cx.strokeStyle='#f5a623';cx.lineWidth=3;cx.beginPath();med.forEach((p,t)=>t?cx.lineTo(X(t),Y(p)):cx.moveTo(X(t),Y(p)));cx.stroke();
 cx.fillStyle='#555';cx.font='12px sans-serif';cx.fillText('p=1',10,18);cx.fillText('0',24,260);cx.fillText('步数 →',700,278);
 const ok=reached.filter(x=>x>=0).sort((a,b)=>a-b),medT=ok.length>=R/2?ok[Math.floor(R/2)]:null;
 const pz=Math.pow(p0,G)+Math.pow(1-p0,G),esc=1/(1-Math.pow(1-p0,G));
 $('out').innerHTML=`起点：每步零信号概率（解析）<b>${(pz*100).toFixed(1)}%</b>｜首次采到成功的期望步数（解析）<b>${esc.toFixed(1)}</b> ≈ 1/(G·p₀)=${(1/(G*p0)).toFixed(1)}<br>
 模拟：达到 p&gt;0.5 的中位步数 <b>${medT===null?'超过 '+T+'（多数未到达）':medT}</b>（${ok.length}/${R} 条到达）｜全程零信号步占比 <b>${(100*zero/(R*T)).toFixed(0)}%</b>
 <br><span class="small">每组至少一个成功、至少一个失败，才有更新。p₀ 很小时，"训练更久"不会改变这一点；增大 G、或用 SFT 把 p₀ 抬高才会。</span>`}
['lp','G','eta','sn'].forEach(i=>$(i).oninput=sim);sim();
</script></body></html>
```

---

# 五、待你确认的事项汇总

### 🔴 事实与引用（必须核对）

| ID | 内容 | 把握 |
|---|---|---|
| C12 | Christiano 2017 后空翻：约几百次比较、不到一小时 | 中 |
| C13 | Bradley–Terry 形式；用于奖励模型的出处 | 高 |
| C14 | 命题 0 的出处与"RL 即推断"的归属（Peters & Schaal、Levine、DPO） | 中高 |
| C15 | REINFORCE 的全称缩写；策略梯度定理 | 中高（缩写全称请核对） |
| C16 | ReST-EM、RAFT、STaR、ExIt 的各自设定；"过滤式 SFT ≈ EM / $\log J$"的文献归属 | 中 |
| C17 | Xiong et al. 2025：RAFT++ 与 GRPO 的对比结论强度 | 中低（请重点核对） |
| C18 | Zhu et al. 2025（只用负样本）与 Tajwar et al. 2024（on-policy + 负样本）的具体结论 | 中 |
| C19 | R1-Zero 是否含 KL 项；GRPO 用组内均值作基线；Dr. GRPO 对标准差归一的批评 | 中 |
| C20 | DAPO 的"去 KL""动态采样" | 中 |
| C21 | Gao et al. 2022 的函数形式与"峰值随数据量变化" | 中（形式我只记得大意） |
| C22 | best-of-N 的 KL 公式是精确还是上界 | 中 |
| C23 | Yue et al. 2025 及后续反驳（ProRL 等）；Kirk 2023 | 中；该领域更新快，讲课前请检索 |
| C24 | "RLVR"一词出自 Tülu 3 | 中高 |
| C25 | Cobbe 2021 / Lightman 2023 的验证器设置 | 中高 |
| C1（续） | 你的 `S15 / R01 / R05` 页码，本章**一个页码都没有引** | 请你补 |

### 🟡 判断（请你拍板）

| ID | 内容 |
|---|---|
| J7 | 章号对照表（见第三节） |
| J8 | "过滤式 SFT 最大化 $\log J$、策略梯度最大化 $J$"是我的推导，数学成立；"这是二者的主要差别"是我的判断 |
| J9 | **立场**：把"RL 换了三个零件"降级为"同族、四个旋钮"，并保留"差距主要在熵与后期"的开放说法。这会改变你原稿的叙事重心，请确认 |
| J10 | 命题 2（正负期望梯度相同）：数学无争议，但与"负样本重要"的实证并不矛盾（差别在有限样本）。我把二者都写进了正文 |
| J11 | $\pi_{\text{ref}}$ 的角色表述改为"提供锚，配方可去掉" |
| J12 | **删除的旧内容**：三零件框架、LAB-2.1 / 2.3、VIZ-2.2 / 2.5（理由见 A1–A3、A7）。这些在你已审阅的版本里，请确认接受删除 |
| J13 | 课时 4h；保留 I4 / I5 / I6 三个交互（≤3 的规则下），I6 是否值得保留 |

### 🔵 实验与代码（未实测）

| ID | 内容 |
|---|---|
| X5 | I4：所有"我的推断"（M=∞ 的上限、只正 / 只负的熵差异、σ 对 B 区的影响）都是机制推断。**如果默认参数下 B 区始终找不到**，这本身是结论，不是 bug；但请调 s0 与 n 看看有没有"找得到"的区间 |
| X6 | I5：线性 RM 下"真实奖励先升后降"是我的预期，核回归下是否出现回落我没有把握；两者都要实测 |
| X7 | I6：单题玩具的更新量 $\eta\,s(G-s)/G^2$ 是我推的闭式，请检查符号与归一；"p 只升不降"是这个玩具的性质 |
| X8 | 三个 HTML 的默认参数均未调优 |

---

## 讲课时最可能被追问的三处

1. **"既然统一式里 SFT 也是策略梯度的一种，那 SFT 为什么不叫 RL？"**
   回答：形式上没有断层，区别在 $q$ 是否随 $\pi$ 变、$w$ 是否来自评价。名字不重要，要看你拨的是哪个旋钮。

2. **"命题 2 说正负样本期望相同，为什么实践里负样本这么重要？"**
   回答：期望相同，有限样本的动力学不同，包括方差，以及质量被重新分配的方式（§2.3）。这是实证问题，不是推导出来的。

3. **"R1-Zero 不是证明了纯 RL 就行吗？"**
   回答：它证明了在 $p_0$ 不为零的任务上行。引理 3 说明了条件，不是反驳（§3.3）。

---

## 请你重点回复

1. **J9**：同意把第 2 章的核心叙事从"换三个零件"改为"一个统一式、几个旋钮、搬家的难题"吗？这是对你原稿方向改动最大的地方。
2. **J12**：接受删除旧 LAB-2.3、VIZ-2.2 等编造数字的交互吗？
3. **C17**：请重点核对 Xiong et al. 2025，因为本章开篇的"悖论"依赖它。如果核对后强度不够，开篇要换一个更稳的钩子，比如直接用命题 0（"RL 最优解比 SFT 更尖"）。
4. **X5–X7**：请实测三个 HTML，告诉我哪些预期现象成立，我据此改文案。

确认后我再动第 3 章（策略梯度：方差、基线、信用分配）。那一章可以直接承接 §2.1 和引理 3。