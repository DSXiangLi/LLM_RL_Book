# 审查结果：第 1 章 v1 → v2

我把上一版从头到尾当成"明天要给学生讲"的教案重新核了一遍，发现三类问题：

1. **我自己的错误或表述不严**：已直接改正，见第一节。
2. **事实或引用依赖我的记忆**：我无法联网核对，已在正文用 〔⚠️C#〕 标出，汇总在第二节。
3. **属于我的判断，需要你拍板**：用 〔🟡J#〕 标出。
4. **代码没有在浏览器里实测**：我无法运行代码，用 〔🔵X#〕 标出。所有"预期现象"在你实测之前都不应当作结论讲给学生。

---

## 一、上一版中我发现并已修正的问题

| # | 位置 | 问题 | 修正 |
|---|---|---|---|
| E1 | Lemma 1(b) | 写成"让位量按 $\partial\mathcal L/\partial z_j=\pi_j$ 分配"。这是 **logit 的降幅**，不是概率的让位量，两者不等价 | 改为：logit 降幅 $\propto\pi_j$；概率层面 $\Delta\log\pi_j=-\eta\pi_j-\mathbb E_\pi[\Delta z]$，后一项对所有非目标项相同。结论"与好坏无关"不变，但推导严格了 |
| E2 | Lemma 1 整体 | 只在"单个 next-token 分布（或整条回答看作 bandit）"下成立，没说明。自回归、表格式下，**从未访问过的前缀根本没有梯度**，这才是 F3 的根源 | 加限定，并把"两种沉默"区分开 |
| E3 | §3 Lemma 2 | "示范者封顶"说过头。低温解码、多数投票、best-of-N 能在不改变目标的情况下超过示范者的平均水平；多示范者的噪声也会被平均掉 | 改为"**目标没有激励超越**"，不是"不可能超越"，并补充边界 |
| E4 | §3.2 | 链条 $\operatorname{supp}p_{\text{demo}}\subset\mathcal W\subset\mathcal G$ 隐含"人写的都合格"，不成立 | 把 $\mathcal W$ 定义为 $\mathcal G$ 中人类写得出的部分。包含关系成为定义，真正的命题是**严格包含是否成立**，这是经验问题，不是定理 |
| E5 | §3.3 第三行 | 写成 $p_{\text{demo}}\to p_{\text{demo}}\cdot\mathbb 1[r>\tau]/Z$，**错了**：过滤后的"示范者"是当前模型 $\pi_k$。这一行其实已经跨过 SFT/RL 的边界，满足了 F2 和 F3 | 重写，并加"桥接"说明。这反过来修正了 §6 的表，也给第 2 章留了更尖锐的问题 |
| E6 | §4.2 | ① $J$ 在 §3 是回报（越大越好），在 §4 却当成本用，符号冲突。② 推导里"前 $t$ 步无误概率 $\ge1-t\epsilon$"只在每步误差相同时成立 | ① 改用累计代价 $C(\pi)$。② 改为 $\sum_{u\le t}\epsilon_u\le T\epsilon$ 的放缩，推出 $T^2\epsilon$，均匀情形另给 $T(T+1)\epsilon/2$ |
| E7 | §4.2 末 | 说"DAgger 论文给出了使界取到同阶的构造"，我不确定出处 | 改为 〔⚠️C4〕，并建议核对 Ross & Bagnell 2010 |
| E8 | §2.3 | "没有任何 $\sigma$ 能同时做到覆盖与不泄漏"当成了定理 | 降为直觉，并说明依赖 $\mathcal G$ 的形状 |
| E9 | §9 H1 | "增大容量 ≈ 减小核宽"没有依据 | 只保留"训练更久 ≈ 有效核变窄（谱偏置的类比）"，并标为猜想 |
| E10 | §5.3 | "示范者不会对自己知道的问题写'我不知道'"表述含混。真正的问题是：示范者说"不知道"的时机，与**模型**不知道的时机不相关 | 重写 |
| E11 | I1 文案 | 写了"③被挤掉得最快"，**错**。同一步里 ⑥ 概率更大，logit 降得更多。②（好）也会被 κ 抬高 | 重写：κ=0 时 ③ 与 ⑤ 起点相同，被完全相同地处理（最干净的演示）；κ>0 时 ② 和 ④ 都因"像①"被抬高，③ 没有 |
| E12 | I3 | ① 文案里 `$T^2\epsilon$` 没有 MathJax，会原样显示。② "放大约 (T+1)/2"只在 $\epsilon T\ll1$ 时成立，滑块范围内会饱和 | 改为纯文本，并写明条件和饱和 |
| E13 | I2 | 核没有归一化，大 σ 时有效步长可能过大 | 加步长保护（补丁）。未实测，见 〔🔵X1〕 |
| E14 | §1.1 | $H(\hat p)$ 没写成条件熵 | 改写 |
| E15 | Q5（自测） | (b) 缺少前提 | 补"总体最优、可实现、温度 1" |
| E16 | Kirk 年份 | 我写 2024，实际 arXiv 为 2023，ICLR 2024 发表 | 标注 〔⚠️C8〕 |

---

## 二、需要你二次确认的清单

### 🔴 事实与引用（必须核对原文）

| ID | 内容 | 我的把握 | 怎么核对 |
|---|---|---|---|
| C1 | `S15` / `R03` 的页码，以及 `S15` 是否确实使用"G-V gap / generation–verification gap"这个名字 | 低（用的是你 v0.4 的说法，我无法核对讲义） | 翻讲义；若讲义里没有这个术语，改成"生成–判别不对称" |
| C2 | LIMA：1000 条 prompt-response，65B LLaMA，"Superficial Alignment Hypothesis"的原文措辞 | 高 | 读 §1 和 §2 |
| C3 | Stiennon et al. 2020：RL 策略的摘要被评审偏好于**人类参考摘要**。注意：TL;DR 的参考摘要是 Reddit 用户写的，质量参差，论文自己有讨论 | 中高 | 此例只能说"示范者不一定是上限"，不能说"人类专家被超越" |
| C4 | Ross et al. 2011 Theorem 2.1 的形式（代价有界于 [0,1]，$T^2\epsilon$）；"该界可达"的构造出处 | 中（定理形式高，构造出处低） | 读 §2；查 Ross & Bagnell 2010 |
| C5 | Ranzato 2016（提出 exposure bias）、Bengio 2015（scheduled sampling）、Arora 2022（Why Exposure Bias Matters） | 中高 | 核对题名与结论。"影响没那么大"的反方文献我**没有给出具体引用**，要么你补，要么删这半句 |
| C6 | Gekhman et al. 2024：未知样本"拟合更慢"，拟合后幻觉"近似线性上升" | 中 | 读摘要和 Fig. 1/2。H3 的"近似线性"直接来自这里 |
| C7 | Schulman 2023 演讲与 Goldberg 2023 文章：把 SFT 幻觉归因于知识失配 | 中 | 核对观点归属，以及能否公开引用 |
| C8 | Yue et al. 2025（RLVR 的 pass@k 在大 $k$ 不超过基座）；该结论**有后续反例**（长程 RL 论文）；Kirk et al.（RLHF 降低多样性）；entropy collapse 相关工作 | 中，且此领域更新快 | 讲课前检索最新进展。我把它写成"有争议"而非结论 |
| C9 | InstructGPT：SFT 验证损失过拟合后，RM 分数与人类偏好仍随 epoch 上升 | 高 | 在 §3.5 附近找 |
| C10 | Mitchell 1980；Rahaman 2019（谱偏置）；Jacot 2018（NTK）；Malladi et al. 2023（LM 微调的核视角，用来支持 lazy 近似） | Mitchell/Jacot 高；Rahaman、Malladi 中 | 核对题名与年份 |
| C11 | Zhang et al. 2024 "Transcendence"（象棋模型低温采样可超过数据中最强棋手）。**这是本次新引入的** | 中 | 核对。若核对不上，E3 的边界只能保留"低温/多数投票的直觉论证" |

### 🟡 判断与表述（我有理由，但请你同意）

| ID | 内容 |
|---|---|
| J1 | **立场变化**：v0.4 写"SFT 主动压低数据外答案"，我改成"对质量盲 + 归一化被动让位"。这与你原始讲义的措辞冲突，请你确认。我的理由：前向 KL 对 $\hat p=0$ 处没有项（Lemma 1） |
| J2 | F1–F4 的划分与命名是**我的组织方式**，不是文献里的标准分类，教案里不宜说"文献公认的四大缺陷" |
| J3 | "过滤式 SFT（RFT / expert iteration）是 SFT 与 RL 之间的桥"：它满足 F2、F3，不满足 F4。我认为论断成立，且是第 2 章很好的开场问题（RL 比它多了什么）。但"它近似二元奖励的策略梯度"这一说法我只在第 2 章预告，没有在本章证明 |
| J4 | §9 的 H1–H3 是我的**猜想**（H3 有 Gekhman 支持），不是已知结论 |
| J5 | §1.2 运行例里"标注员的数据往往集中在一两类"是**示意性假设**，不是统计事实 |
| J6 | 课时"4h"、§6 末尾"RL 可能只是锐化基座"这个悬念是否保留 |

### 🔵 实验与代码（未实测）

| ID | 内容 |
|---|---|
| X1 | 三个 HTML 我都没法在浏览器里运行。**I2 里列出的四条"预期现象"全部待实测**，尤其是"任何 σ 下 C 的质量都下降"和"α 越大 C 衰减越慢"，这两条我没有把握 |
| X2 | I1 里的 κ 耦合是**手工指定的两条边**（①–②、①–④），是风格化演示，不是从模型测得的 |
| X3 | I3 里的"自恢复率 $r$"是抽象参数，不是对真实 LLM 的测量 |
| X4 | I2 的 $\Theta$ 是高斯核的简化，不是 LLM 的真实 NTK |

---

## 三、修订后的第 1 章（v2）

> **标记说明**：〔⚠️C#〕= 引用或事实待核对；〔🟡J#〕= 需你拍板；〔🔵X#〕= 实验待实测。定稿给学生前请全部清除。

# 第 1 章 · SFT 到底学到了什么：点、归纳偏置与四个失效

> 课时 4h〔🟡J6〕 ｜ 前置：softmax 与交叉熵、KL 散度 ｜ 范围：**只讲 SFT**，RL 自第 2 章起

## 0. 一个悖论

LIMA（Zhou et al., 2023）用 **1000 条**精挑的数据做 SFT，把 65B 的基座模型变成了可用的助手。〔⚠️C2〕

同样是 SFT，也会出现这些现象：对不知道的事言之凿凿地编造；长链条任务里越走越偏；风格套路化；水平似乎被标注员封顶。（这四条是**待检验的断言**，本章逐条给出机制，同时指出各自的边界。）

> 同一个损失，既"神奇地泛化"，又"系统性地失败"。
> 损失只约束了 1000 个点。这些点**之外**的行为，是谁决定的？

**本章论点**：

1. SFT 的损失只在数据点上取值，对质量去向是"盲"的（§1）。点之外由**归纳偏置**决定（§2）。
2. 这套机制在四处系统性地出问题：F1 形状失配（§2）、F2 示范者上限（§3）、F3 复合误差（§4）、F4 知识失配与无负信号（§5）。〔🟡J2〕
3. 这四处失效定义了"下一种学习信号需要具备什么"（§6）。

## 前置检查

**Q1.** softmax + 交叉熵对 logits $z$ 的梯度是什么？对非目标 token $j$，符号和大小呢？
<details><summary>答案</summary>$\partial\mathcal L/\partial z_j=\pi_j-\mathbb 1[j=y]$。非目标 token 的 logit 下降量与 $\pi_j$ 成正比，不看它好不好。§1 要用。</details>

**Q2.** $\mathrm{KL}(p\|q)$ 与 $\mathrm{KL}(q\|p)$，哪个迫使 $q$ 覆盖 $p$ 的全部支撑？
<details><summary>答案</summary>$\mathrm{KL}(p\|q)$（前向，mass-covering）：$p>0$ 而 $q=0$ 处为无穷。反向 KL 是 mode-seeking。SFT 最小化的是前向 KL。</details>

**Q3.（预测题，不给答案）** 1000 条数据 SFT 后，模型在没见过的指令上也答得得体。依你现在的理解，这个"泛化"来自哪里？写下来，§2 后对照。

---

## 1. 设定：SFT 优化什么，我们想要什么

### 1.1 目标函数

$$\mathcal L_{\text{SFT}}(\theta)=-\frac1N\sum_{i=1}^N\log\pi_\theta(y_i\mid x_i)=\mathbb E_x\big[H(\hat p(\cdot|x))\big]+\mathbb E_x\big[\mathrm{KL}(\hat p(\cdot|x)\,\|\,\pi_\theta(\cdot|x))\big]$$

$\hat p$ 是数据集的经验分布，第一项与 $\theta$ 无关。自回归下 $\log\pi_\theta(y|x)=\sum_t\log\pi_\theta(y_t|x,y_{<t})$。

### 1.2 "好"是什么

设人类对回答的认可度为 $r^*(x,y)\in[0,1]$，好区域为

$$\mathcal G_\tau(x)=\{y:\ r^*(x,y)\ge\tau\}$$

它是人类**认得出**的集合。用户的具体需求总是在 $\mathcal G$ 里再切一刀（"≤20 字""用类比""给代码"），得到子区域 $\mathcal C\subset\mathcal G$。**可达性** = $\pi_\theta(\mathcal C\mid x)$ 是否非平凡。"好是一个区域"的操作性含义是：模型要能到达 $\mathcal G$ 的**每一块**，而不只是其中一块。

> 运行例：prompt =「用一句话解释什么是梯度下降」。$\mathcal G$ 里至少包含数学式、下山类比、代码式等不同解法。设标注员的示范集中在其中一类。〔🟡J5：这是示意性假设〕

### 1.3 Lemma 1：损失只依赖数据点上的数值

**限定**：固定 $x$，把一个 next-token 分布（或把整条回答视为一个"大动作"）写成 $\pi=\mathrm{softmax}(z)$。数据回答为 $y_1..y_k$，经验频率为 $\hat p_i$。则

$$\mathcal L_x=-\sum_i\hat p_i\log\pi(y_i\mid x)$$

**只依赖 $k$ 个数**。推论：

- **(a) 对质量去向盲**：保持这 $k$ 个数不变，把剩余质量 $\rho=1-\sum_i\pi(y_i)$ 放在 $\mathcal G\setminus\mathcal D$ 还是放在垃圾上，损失**完全相同**。
- **(b) 被动让位，与好坏无关**：梯度为 $\partial\mathcal L/\partial z_j=\pi_j-\hat p_j$。对任何非数据项 $j$，$\Delta z_j=-\eta\pi_j$。概率层面 $\Delta\log\pi_j=-\eta\pi_j-\mathbb E_\pi[\Delta z]$，第二项对所有非数据项相同。所以两个**当前概率相同**的候选，无论一个完美、一个是垃圾，都被**完全一样地**处理。
- **(c) 表格极限**：每个输出一个独立参数时，最优解是 $\hat p$ 本身，只能**渐近**逼近（数据外 logit 要趋于 $-\infty$，即"到 0"需要无限时间）。

**对常见说法的精确化**：流行说法是"SFT 把数据外的好答案压到 0"。准确的说法是：**SFT 对数据外的质量没有信息，只有不带信息的归一化压力**。是否到 0 取决于容量和训练时长。

**自回归的补充（为 F3 埋伏笔）**：表格式、teacher forcing 下，只有示范者走过的前缀才产生梯度。偏离示范的前缀之后，**一个梯度都没有**。这是第二种沉默，§4 展开。

**【实验 I1】损失对质量是盲的。**（HTML 见第四节）
先猜：训练 50 步后，"好但反直觉"的答案概率升、降还是不变？再看：与它起点概率相同的"胡话"，是否被一样地处理？最后打开 κ。

---

## 2. 点之外由谁说了算：归纳偏置

**【问题】** 损失在数据外沉默，但模型在数据外并不沉默。谁在说话？

### 2.1 定义

**归纳偏置**：学习算法在数据无法决定的地方所做选择的全部先验。Mitchell（1980）的论点是：没有偏置就无法泛化，只有记忆。〔⚠️C10〕偏置是泛化的来源，也是它的边界。

SFT 的偏置来自四处：

| 来源 | 作用 |
|---|---|
| **预训练权重**（最大头） | $\mathcal G$ 的大部分结构已在其中，SFT 主要是选择格式。LIMA 把这称为 Superficial Alignment **假说**〔⚠️C2〕，它是假说而非定论 |
| **架构与参数共享** | 相似前缀 → 相似表示 → 相似输出 |
| **优化器与早停** | 梯度下降倾向先学平滑、低频成分（谱偏置，Rahaman 2019，原文针对一般网络，对 LLM 是类比）〔⚠️C10〕 |
| **数据与损失** | 只提供点（Lemma 1） |

### 2.2 函数空间视角

在线性化（lazy）近似下，对单个 $x$、logits 的梯度流为（推导：$\dot\theta=-\sum_y(\pi_y-\hat p_y)\nabla_\theta z_y$，两边与 $\nabla_\theta z_{y'}$ 内积）：

$$\frac{dz(y')}{dt}=\underbrace{\sum_{i}\Theta(y',y_i)\,(\hat p_i-\pi_i)}_{\text{抬高"和数据相似"的}}\;-\;\underbrace{\sum_{y\notin\mathcal D}\Theta(y',y)\,\pi(y)}_{\text{压低当前有概率的}}$$

$\Theta(y,y')=\nabla_\theta z(y)^\top\nabla_\theta z(y')$ 是 NTK（Jacot 2018）〔⚠️C10〕。**这是启发式**：LM 微调是否近似 lazy 有文献支持但有争议（Malladi 2023）〔⚠️C10〕，且此处是单个 next-token 分布的视角。

**数据外的答案能否被抬起，取决于 $\Theta$ 认为它与数据有多"像"，而不是它好不好。**

### 2.3 F1：形状失配

核的"相似"与 $\mathcal G$ 的"同样好"是两回事：

- **像但错**（"最小化"→"最大化"）：在表示空间里可能很近，被一起抬高。〔🟡 这是合理的直觉，I1 用手工耦合演示它，〔🔵X2〕〕
- **好但不像**（下山类比）：离数据远，得不到抬升。

核宽 $\sigma$ 有权衡：小则精确但够不到，大则够得到但泄漏出 $\mathcal G$。**直觉**：当 $\mathcal G$ 形状不规则（多块、非凸）时，单一的各向同性核很难两全；这不是定理，取决于 $\mathcal G$ 的几何。

**【实验 I2】点 + 核 + 先验 = 你得到的分布。**（HTML 见第四节）
画布是"详略 × 抽象层级"平面，白线是 $\mathcal G$（两块）。你点击放置示范点（默认 3 个，挤在左块，因为标注员习惯相近）。**先预测**质量的去向，再调 $\sigma$ 和先验强度 $\alpha$。读三个数：红点质量、好区域内质量、右块（需求 C）的可达质量。

**预期现象**〔🔵X1：以下全部是机制推断，请实测后再讲〕：

1. $\sigma$ 很小：质量集中于示范点，$\pi(\mathcal G)\approx100\%$，有效回答数 $\exp(H)\approx3$。"全对，只会 3 种"。
2. $\sigma$ 很大：覆盖变广，质量漏出白线，$\pi(\mathcal G)<100\%$。
3. 示范都在左块时，右块的可达质量**预期**随训练下降。我没有把握"任何 $\sigma$ 下都如此"，以实测为准。
4. $\alpha=0$ 与 $\alpha=1$ 的对比，我没有把握，实测后再下结论。

对照前置 Q3：1000 条数据能泛化，主要靠预训练先验、核的平滑性与早停，而不是损失函数知道"好"在哪里。

> **直觉及其失效处**：可以把 $\Theta$ 想成一块橡皮膜，数据点把它按下去，周围跟着凹。失效处：膜各向同性，而 $\mathcal G$ 不是。

---

## 3. 就算偏置完美、数据无限：目标没有激励超越示范者

**【问题】** 假设归纳偏置没问题，数据也无限。SFT 收敛到哪里？

### 3.1 Lemma 2：总体最优是示范者分布

若数据来自 $y\sim p_{\text{demo}}(\cdot|x)$，则 $\mathbb E_{p_{\text{demo}}}[-\log\pi]=H(p_{\text{demo}})+\mathrm{KL}(p_{\text{demo}}\|\pi)$，在 $\pi=p_{\text{demo}}$ 取最小。设 $J(\pi)=\mathbb E_{y\sim\pi}[r^*]$，则在可实现的总体最优、**温度 1 采样**下，$J(\pi)=J(p_{\text{demo}})$，即**示范者混合分布的平均水平**。

- **推论 1：目标没有激励超越。** 若 $J(\pi)>J(p_{\text{demo}})$，则 $\pi\ne p_{\text{demo}}$，KL>0，损失严格更高。目标只奖励"更像人"。
- **推论 2：忠实复制偏差。** 数据里 90% 写 "The answer is 42."，10% 写 "42"，模型学成 0.9/0.1，这是**正确的**最大似然。同样地，它会忠实复制标注员的口癖、疏漏和三段式。"套路化"首先是被复制出来的，而不是被压出来的。
- **边界（避免说过头）**：① 这是 $\pi$ 本身的性质。低温解码、多数投票、best-of-N 能在**不改变 $\pi$** 的情况下超过示范者平均；已有工作在国际象棋上展示了低温采样的模型可超过训练数据中的最强棋手（Zhang et al., 2024）〔⚠️C11〕。② 多示范者的噪声会被平均掉，可超过"单个典型示范者"。所以严格的说法是：**SFT 的目标不奖励超越，不是不可能超越。**

### 3.2 G-V gap：为什么示范者是瓶颈

令 $\mathcal W=\mathcal G\cap\{\text{人类能写出}\}$。则 $\operatorname{supp}p_{\text{demo}}\subseteq\mathcal W\subseteq\mathcal G$，其中第二个包含是定义。**真正的命题是 $\mathcal W\subsetneq\mathcal G$**：人类认得出的好，多于写得出的好。〔🟡J：这是经验命题，不是定理〕

`S15` 称之为 generation–verification gap〔⚠️C1〕，类比 P vs NP 的非对称（仅是类比）。一个实证锚点：Stiennon et al.（2020）在摘要任务上，用人类偏好训练的策略，其摘要被评审偏好于人类写的参考摘要。〔⚠️C3：参考摘要质量参差，此例只说明"示范者不一定是上限"，不说明"专家被超越"〕

> 旧稿的"30–75×"已删除。若要这个数字，让团队自己计时测一次。

### 3.3 "把示范者换强一点"能走多远

| 操作 | 改变了什么 | 没改变什么 |
|---|---|---|
| 加量（同分布 ×10） | 降低估计方差 | 总体最优不变 |
| 加多样性（多标注员） | 改变 $p_{\text{demo}}$ 的混合，抬高覆盖 | 上限仍是"人想得到的" |
| 过滤式 SFT（RFT / best-of-N / STaR / expert iteration） | **示范者变成模型自己**：$\pi_{k+1}\leftarrow\pi_k\cdot\mathbb 1[r>\tau]/Z$ | 只能过滤**采得到**的；只有正例；批量更新 |

**桥接说明（本章最容易被忽略的一点）**：第三行已经不是纯模仿。它引入了对**任意样本**的评价信号 $r$，样本来自**模型自己**，并且迭代多轮可以超过最初的示范者。损失函数没变，但**数据生成过程闭环**了。它满足 F2、F3，缺的是 F4 和采不到的区域。这引出第 2 章的一个尖锐问题：**RL 比"过滤式 SFT"多了什么？**〔🟡J3〕

---

## 4. 就算目标对了：训练的世界 ≠ 部署的世界

**【问题】** 部署时，模型面对的前缀是它**自己生成**的，不是示范者写的。

### 4.1 形式化

Teacher forcing 下，每个位置的条件是示范者的前缀；推理时是模型自己的前缀。训练分布 $d_{\pi^*}$，部署分布 $d_{\hat\pi}$，这是协变量偏移。在表格式极限下，偏离示范之后的前缀**没有任何梯度**（§1.3 的第二种沉默）。

### 4.2 定理（Ross, Gordon & Bagnell, 2011）〔⚠️C4〕

简化版：每步代价为"是否偏离示范者"（0/1），示范者代价为 0。令 $\epsilon_u$ 为第 $u$ 步在**示范者状态分布**下偏离的概率，$\epsilon=\frac1T\sum_u\epsilon_u$。则累计代价

$$C(\hat\pi)\le T^2\epsilon$$

**推导**：第一次偏离发生在第 $u$ 步之前，状态分布与示范者相同，所以前 $t$ 步内出现偏离的概率 $\le\sum_{u\le t}\epsilon_u\le T\epsilon$。最坏情形下一旦偏离，后续每步代价为 1，故 $C\le\sum_{t=1}^T T\epsilon=T^2\epsilon$。若各步误差相同，则更紧：$\sum_t t\epsilon=\epsilon T(T+1)/2$。原定理对一般有界代价成立。

误差随长度**二次**而非线性增长。DAgger 通过在**学习者自己的状态分布**上取得示范标签，把界降为 $O(T\epsilon)$ 量级（需要一定的可恢复性假设）。〔⚠️C4〕

**【实验 I3】走出数据支撑之后。**（HTML 见第四节）
每一行是一条生成，绿 = 仍在示范者分布内，红 = 已走偏。先猜：$T$ 翻倍，累计代价翻几倍？再拖"自恢复率 $r$"：它**抽象地**模拟"模型在自己的前缀上被训练过之后，走偏能被拉回"，看曲线从二次变回线性。〔🔵X3〕

### 4.3 诚实的边界

- 这是**最坏情形**界（$r=0$、偏离后永远为 1）。LLM 有一定自恢复能力，实际幅度有争议：exposure bias 由 Ranzato 2016 提出，Arora 2022 从模仿学习角度分析误差累积〔⚠️C5〕。认为影响有限的文献我没有给出具体引用〔⚠️C5：请补或删〕。
- 它在**长程任务**（多步推理、agent）里最容易显现。
- 结构性事实不变：**监督信号只来自示范者访问过的前缀**。

> 旧稿 §3.3.3 想说的正是这件事，但用错了论证（"逐 token 分解"）。正确的论证是分布偏移，不是分解。

---

## 5. 就算不走偏：示范者知道的，模型不一定知道

**【问题】** 示范是"一个知道答案的人写下的动作"。模型学到的是动作，还是产生动作的知识？

### 5.1 形式化

示范 $y\sim p(y\mid x,k_h)$，$k_h$ 是示范者的**知识状态**（模型看不到的隐变量）。模型只能拟合边缘 $p(y|x)=\mathbb E_{k_h}[p(y|x,k_h)]$。

对模型**没有**的事实：内容不可预测（高熵），"自信陈述"的格式却高度可预测。**NLL 最优的预测器是：按"像样的内容"的边缘分布生成，并保持自信语气**。幻觉在损失意义下是最优解，不是 bug。（这不是说模型"选择撒谎"，而是损失没有任何项区分"知道"与"不知道"。）

### 5.2 证据

- Schulman（2023 演讲）与 Goldberg（2023）的相关论述把 SFT 幻觉归因于此〔⚠️C7〕。
- Gekhman et al.（2024）：新知识样本被拟合得更慢，一旦被拟合，幻觉率随之上升〔⚠️C6〕。

### 5.3 无负信号

SFT 数据里没有"这个更差"。数据外的负压力只来自归一化，且与质量无关（I1）。"我不知道"之所以难学，是因为示范者写"我不知道"的时机取决于**示范者**不知道什么，与**模型**不知道什么无关。成对的偏好数据提供不同类型的信息（相对好坏），但**仅有偏好数据并不自动教会弃答**，还需要奖励设计让"错答"比"弃答"代价更高（后续章节）。

---

## 6. 小结：四个失效，四条需求

| 失效 | 根因 | 下一种信号必须…… | 过滤式 SFT 满足？ |
|---|---|---|---|
| F1 形状失配 | 损失只有点，核形状 ≠ $\mathcal G$ | 对**任意** $y$ 可评价 | 部分（只对采到的样本） |
| F2 示范者上限 | 总体最优 = $p_{\text{demo}}$ | 来自**判断**而非写作 | ✅ |
| F3 复合误差 | 训练前缀 ≠ 部署前缀 | 作用在**模型自己的样本**上 | ✅（每轮批量） |
| F4 知识失配、无负信号 | 复制动作而非知识 | 含**相对 / 负**信息 | ❌（只有正例） |

SFT 并非无用：它把模型放进 $\mathcal G$ 附近，确定格式，让后续信号有非零概率可用（冷启动）。它的失效在于**不能单独走到底**。〔🟡J2：F1–F4 是我的组织方式〕

**留给第 2 章的悬念**：满足四条的信号是奖励，用它训练的方法族是第 2 章的内容。但它有自己的问题：奖励是代理，优化代理会被利用；在线采样常使熵塌缩；一些结果（Yue et al., 2025）显示 RL 可能更多是在**锐化**基座已有的能力，大 $k$ 的 pass@k 并不超过基座，但该结论有后续争议〔⚠️C8〕。所以真正的问题是：**RL 比"过滤式 SFT"多了什么？"好区域"是被扩大了，还是被更高效地利用了？**〔🟡J6〕

---

## 7. 自测

**Q1（复述）** 用 Lemma 1 说明：为什么"SFT 把数据外的好答案概率压成 0"不准确？
> 损失只依赖数据点上的数值，对质量的去向偏导为零；数据外的非目标项 logit 降幅 $\propto\pi_j$，与好坏无关；"到 0"只在表格式极限、无限时间下渐近成立。准确说法：**对质量盲 + 被动让位**。

**Q2（计算）** 在某个位置的 next-token 分布上（free logits），数据 token 概率 0.3；候选 B（完美）0.25，候选 D（垃圾）0.25。一步梯度后 B 与 D 的 logit 变化相同吗？
> 相同，均为 $-\eta\cdot0.25$。损失无法区分它们。（若引入参数共享，则取决于核。）

**Q3（应用）** 数据里同一 prompt 有 8 档详略的回答。模型能连续调节详略吗？
> **取决于归纳偏置，损失不保证。** 若预训练表示里"详略"是平滑方向，可能插值；否则只有 8 档。验证法：**留出中间档**做 held-out 评测。

**Q4（诊断）** 模型总用三段式，再加 1 万条非三段式数据为什么效果有限？
> 三段式是 $p_{\text{demo}}$ 的高频模式，SFT 忠实复制它（推论 2）。新数据只改变混合比，不达到目标比例模式就仍在。"按任务选择结构"是条件可达性问题，需要对"结构—任务匹配"打分的信号，而不是更多点。

**Q5（判断）** 哪些成立？(a) SFT 必然把数据外的好答案压到 0；(b) 在可实现、总体最优、温度 1 采样下，SFT 的质量等于示范者混合分布的平均；(c) 复合误差界说明 LLM-SFT 在长序列上必然崩。
> 只有 (b) 对。(a) 只在表格极限、无限时间下渐近成立；(c) 是最坏情形界。

**Q6（设计）** 给一个 SFT 后的模型，分别设计度量 F1–F4 的实验。
> F1：留出风格 / 约束上的 $\pi(\mathcal C)$。F2：模型与示范者的胜率，以及低温 / best-of-N 能否超过示范者。F3：错误率随长度的增长曲线（线性还是二次）。F4：幻觉率 / 拒答率对"未知样本占比"作图。

---

## 8. 常见误解

| 误解 | 精确化 |
|---|---|
| "SFT 把数据外的答案概率压成 0" | 对质量盲，被动让位，让位量与好坏无关；到 0 取决于容量与时长 |
| "SFT 效果差是因为数据不够" | 加量降方差，总体最优仍是 $p_{\text{demo}}$ |
| "SFT 分布尖、RL 分布厚" | 方向不确定。前向 KL 是 mass-covering，RL 常降低熵〔⚠️C8〕 |
| "多样性数据能解决" | 只改变 $p_{\text{demo}}$ 的混合，不解决 F3、F4 |
| "SFT 封顶于示范者" | 目标不奖励超越，不等于不可能超越（低温、多数投票、过滤迭代） |
| "G-V gap 是标注员不认真" | 是生成与判断的能力、成本非对称 |
| "训得越久越好 / 损失越低越好" | InstructGPT 报告：SFT 验证损失过拟合后，RM 分数与人类偏好仍随 epoch 上升〔⚠️C9〕。**损失不是质量**，但这也不意味着训得越久越好，要用质量指标评估 |

## 9. 可证伪判断（均为猜想〔🟡J4〕）

- **H1**：格式学会之后，继续训练（有效核变窄，谱偏置类比），留出子区域的可达性 $\pi(\mathcal C)$ 不再上升并趋于下降。
- **H2**：多轮过滤式 SFT 后，self-BLEU 上升 / 熵下降，大 $k$ 的 pass@k 先升后平。
- **H3**：增加"模型不知道"的样本占比，幻觉率近似线性上升（来自 Gekhman，〔⚠️C6〕）。

**反驳条件**：H1 中可达性随训练不降反升；H2 中熵与 pass@k 无此趋势；H3 中幻觉率不随未知样本占比变化。每条都可用现有训练曲线在一天内检验。

## 10. 论文卡片（挂在对应论断旁）

| 挂在哪 | 出处 | 读法 | 状态 |
|---|---|---|---|
| §0 / §2.1 | Zhou et al. 2023, *LIMA* | Superficial Alignment Hypothesis 一节 | ⚠️C2 |
| §2.1 | Mitchell 1980, *The Need for Biases in Learning Generalizations* | 只读引言 | ⚠️C10 |
| §2.1 | Rahaman et al. 2019, *Spectral Bias* | 只看结论 | ⚠️C10 |
| §2.2 | Jacot 2018, *NTK*；Malladi 2023 | 核的定义与 lazy 近似 | ⚠️C10 |
| §3.1 | Zhang et al. 2024, *Transcendence* | 低温采样那一组结果 | ⚠️C11 |
| §3.2 | `S15` G-V gap；Stiennon et al. 2020 | RL 策略 vs 参考摘要 | ⚠️C1, C3 |
| §4.2 | Ross et al. 2011, *DAgger*；Ross & Bagnell 2010 | Theorem 2.1 与紧性构造 | ⚠️C4 |
| §4.3 | Ranzato 2016；Bengio 2015；Arora 2022 | exposure bias 是否重要 | ⚠️C5 |
| §5.2 | Gekhman et al. 2024；Schulman 2023 | 幻觉随未知样本变化的曲线 | ⚠️C6, C7 |
| §8 末行 | Ouyang et al. 2022, *InstructGPT* | SFT 过拟合但偏好上升 | ⚠️C9 |
| §6 悬念 | Yue et al. 2025；Kirk et al. 2023/ICLR 2024 | 第 2 章先修，本章只看摘要 | ⚠️C8 |

---

## 四、修订后的交互 HTML

### I1 · 损失对质量是盲的（已改文案与 κ 上限）

κ 上限 0.7：耦合矩阵最小特征值为 $1-\sqrt2\kappa$，需 $\kappa<1/\sqrt2$ 才保持半正定。

```html
<!doctype html>
<html lang="zh"><head><meta charset="utf-8"><title>I1 · 损失对质量是盲的</title>
<style>
body{font:14px/1.6 system-ui,sans-serif;max-width:820px;margin:18px auto;padding:0 12px;color:#222}
.row{display:grid;grid-template-columns:1fr 190px 210px;gap:10px;align-items:center;margin:5px 0}
.bar{height:16px;background:#eee;border-radius:3px;overflow:hidden}
.bar i{display:block;height:100%}
.n{font:12px monospace;color:#555}
button{padding:5px 12px;margin:0 6px 6px 0}
.sum{margin-top:10px;padding:8px 10px;background:#f4f4f7;border-radius:6px}
.small{color:#666;font-size:12px}
</style></head><body>
<h3>I1 · SFT 训练几步，每个答案的概率发生了什么</h3>
<p class="small">6 个候选答案，每个一个独立 logit（表格式），损失里只有第 ① 条（数据里的那条）。<br>
<b>先猜两件事</b>：(1) 训练 50 步后，③（好、反直觉、不在数据里）的概率升、降还是不变？(2) ③ 与 ⑤（胡话）起点概率相同，它们会被区别对待吗？</p>
<div>
  <button onclick="go(1)">训练 1 步</button><button onclick="go(10)">训练 10 步</button>
  <button onclick="go(50)">训练 50 步</button><button onclick="init()">重置</button><br>
  相似度耦合 κ = <input id="k" type="range" min="0" max="0.7" step="0.05" value="0" oninput="kap()">
  <span id="kv">0</span>
  <span class="small">（κ&gt;0：参数共享，①与②、①与④被设为"长得像"。这两条边是手工指定的演示设定，不是从真实模型测得）</span>
</div>
<div class="row small"><b>候选答案</b><b>概率 π</b><b>π / π₀　｜　∂L/∂z = π − 1[数据]</b></div>
<div id="rows"></div><div class="sum" id="sum"></div><p class="small" id="st"></p>
<script>
const A=[
 {t:"① 数据里的回答：「沿负梯度方向迭代最小化损失」",q:"data",p:.30},
 {t:"② 同义改写（好，不在数据里，长得像①）",q:"good",p:.25},
 {t:"③ 下山类比（好、反直觉，不在数据里）",q:"good",p:.05},
 {t:"④ 「沿梯度方向最大化损失」（长得像①，但错）",q:"bad",p:.15},
 {t:"⑤ 胡言乱语",q:"bad",p:.05},
 {t:"⑥ 离题回答",q:"bad",p:.20}];
const COL={data:"#555",good:"#2a9d4a",bad:"#d1495b"};
const EDGES=[[0,1],[0,3]];
const eta=.3;let z,steps,kappa=0;
const sm=z=>{const m=Math.max(...z),e=z.map(v=>Math.exp(v-m)),s=e.reduce((a,b)=>a+b);return e.map(v=>v/s)};
function Kmat(){const n=A.length,M=A.map((_,i)=>A.map((_,j)=>i==j?1:0));
  EDGES.forEach(([a,b])=>{M[a][b]=M[b][a]=kappa});return M}
function init(){z=A.map(a=>Math.log(a.p));steps=0;draw()}
function kap(){kappa=+document.getElementById('k').value;document.getElementById('kv').textContent=kappa;init()}
function go(n){for(let s=0;s<n;s++){const p=sm(z),g=p.map((v,i)=>v-(i==0?1:0)),M=Kmat();
  z=z.map((v,i)=>v-eta*g.reduce((s,gk,k)=>s+M[i][k]*gk,0));steps++}draw()}
function draw(){const p=sm(z),p0=A.map(a=>a.p);
  document.getElementById('rows').innerHTML=A.map((a,i)=>{
    const g=p[i]-(i==0?1:0);
    return `<div class="row"><div>${a.t}</div>
    <div class="bar"><i style="width:${p[i]*100}%;background:${COL[a.q]}"></i></div>
    <div class="n">${(p[i]*100).toFixed(1)}%　×${(p[i]/p0[i]).toFixed(2)}　｜　${g>=0?'+':''}${g.toFixed(3)}</div></div>`}).join('');
  const s=(f)=>p.reduce((a,v,i)=>a+(f(A[i])?v:0),0),s0=(f)=>p0.reduce((a,v,i)=>a+(f(A[i])?v:0),0);
  document.getElementById('sum').innerHTML=
   `数据回答：<b>${(s(a=>a.q=="data")*100).toFixed(1)}%</b>（初始 ${(s0(a=>a.q=="data")*100).toFixed(0)}%）｜
    数据外的好答案：<b>${(s(a=>a.q=="good")*100).toFixed(1)}%</b>（初始 ${(s0(a=>a.q=="good")*100).toFixed(0)}%）｜
    坏答案：<b>${(s(a=>a.q=="bad")*100).toFixed(1)}%</b>（初始 ${(s0(a=>a.q=="bad")*100).toFixed(0)}%）`;
  document.getElementById('st').textContent=`已训练 ${steps} 步。`+
   (kappa==0?"κ=0：比较 ③（好）与 ⑤（胡话）——起点概率相同，所以每一步被完全相同地处理（看 ×π/π₀ 与梯度两列）。损失只看见概率，看不见好坏。"
            :"κ>0：②（好）和 ④（错）都因为'像①'被一起抬高，③（好但不像①）没有。核的'相似'不等于'同样好'。");}
init();
</script></body></html>
```

### I3 · 走出数据支撑之后（已改文案与条件）

```html
<!doctype html>
<html lang="zh"><head><meta charset="utf-8"><title>I3 · 复合误差</title>
<style>
body{font:14px/1.55 system-ui,sans-serif;max-width:700px;margin:16px auto;padding:0 12px;color:#222}
canvas{display:block;border:1px solid #ccc;margin:6px 0;background:#fff}
label{display:inline-block;margin:4px 14px 4px 0}
.small{color:#666;font-size:12px}
.m{background:#f4f4f7;border-radius:6px;padding:8px 10px;margin-top:6px}
</style></head><body>
<h3>I3 · 走出数据支撑之后，错误如何滚雪球（抽象模型）</h3>
<p class="small">每行一条生成，每列一个位置。<b style="color:#2e8b57">绿</b> = 前缀仍在示范者分布内；<b style="color:#d1495b">红</b> = 已走偏。
模型假设：每步以概率 ε 走偏；走偏后每步以概率 r 被拉回；走偏的每一步代价为 1。这是对最坏情形的<b>抽象</b>，不是对真实 LLM 的测量。先猜：T 翻倍，累计代价翻几倍？</p>
<canvas id="ras" width="640" height="240"></canvas>
<canvas id="cur" width="640" height="210"></canvas>
<label>长度 T=<b id="Tv"></b><br><input id="T" type="range" min="20" max="200" step="10" value="100"></label>
<label>单步错误率 ε=<b id="ev"></b><br><input id="e" type="range" min="0.002" max="0.05" step="0.002" value="0.01"></label>
<label>自恢复率 r=<b id="rv"></b><br><input id="r" type="range" min="0" max="0.2" step="0.01" value="0"></label>
<button onclick="run()">重新采样</button>
<div class="small">r=0 对应 Ross 的最坏情形。r 调高，抽象地对应"模型在自己的前缀上被训练过"。</div>
<div class="m" id="out"></div>
<script>
const $=id=>document.getElementById(id);
const rc=$('ras').getContext('2d'),cc=$('cur').getContext('2d');
function run(){
  const T=+$('T').value,e=+$('e').value,r=+$('r').value,R=400,show=80;
  $('Tv').textContent=T;$('ev').textContent=e.toFixed(3);$('rv').textContent=r.toFixed(2);
  const mean=new Float64Array(T),w=640/T,h=240/show;rc.clearRect(0,0,640,240);
  for(let k=0;k<R;k++){let off=0,cum=0;
    for(let t=0;t<T;t++){
      if(!off){if(Math.random()<e)off=1}else if(Math.random()<r)off=0;
      cum+=off;mean[t]+=cum/R;
      if(k<show){rc.fillStyle=off?'#d1495b':'#2e8b57';rc.fillRect(t*w,k*h,Math.ceil(w),Math.ceil(h)-1)}}}
  const an=new Float64Array(T);let p=0,c=0;
  for(let t=0;t<T;t++){p=(1-p)*e+p*(1-r);c+=p;an[t]=c}
  const naive=t=>e*(t+1),ymax=Math.max(an[T-1],mean[T-1],naive(T-1))*1.1;
  const X=t=>40+590*t/(T-1),Y=v=>185-165*v/ymax;
  cc.clearRect(0,0,640,210);cc.strokeStyle='#999';cc.strokeRect(40,20,590,165);
  const line=(f,col,dash,wd)=>{cc.strokeStyle=col;cc.lineWidth=wd;cc.setLineDash(dash);cc.beginPath();
    for(let t=0;t<T;t++)t?cc.lineTo(X(t),Y(f(t))):cc.moveTo(X(t),Y(f(t)));cc.stroke();cc.setLineDash([])};
  line(t=>naive(t),'#888',[5,4],1.5);line(t=>mean[t],'#f5a623',[],3);line(t=>an[t],'#222',[],1.2);
  cc.fillStyle='#222';cc.font='12px sans-serif';
  cc.fillText('累计代价：解析（黑）/ 模拟（橙）',48,14);cc.fillStyle='#888';cc.fillText('若错误不传播：εt（灰虚线）',400,14);
  cc.fillStyle='#555';cc.fillText('0',28,185);cc.fillText(ymax.toFixed(1),8,28);cc.fillText('位置 t →',560,203);
  $('out').innerHTML=`T=${T}，ε=${e.toFixed(3)}，r=${r.toFixed(2)}：复合累计代价 ≈ <b>${an[T-1].toFixed(1)}</b>（模拟 ${mean[T-1].toFixed(1)}）｜
   若错误不传播 εT = ${naive(T-1).toFixed(2)} ｜ 放大 <b>${(an[T-1]/naive(T-1)).toFixed(0)}×</b>
   <br><span class="small">当 r=0 且 εT≪1 时，累计代价≈εT²/2，即二次增长，放大倍数≈(T+1)/2。当 εT 较大时曲线会饱和（代价不超过 T）；把 r 调高，曲线变回线性。</span>`}
['T','e','r'].forEach(i=>$(i).oninput=run);run();
</script></body></html>
```

### I2 · 补丁（只替换 `step()`）

I2 的其余代码不变。把原 `step()` 替换为下面这段。核没有归一化，大 σ 时有效步长可能偏大，这里加了步长保护。〔🔵X1：保护是否足够、是否影响演示效果，需你实测〕

```js
function step(){
  const s=+$('sg').value,eta=.8,k=data.size;
  for(let n=0;n<M;n++)g[n]=pi[n]-(data.has(n)?1/k:0);
  const h=blur(g,s);
  let mh=0;for(let n=0;n<M;n++)mh=Math.max(mh,Math.abs(h[n]));
  const e=Math.min(eta,0.5/(mh+1e-12));      // 步长保护：单步 logit 变化不超过 0.5
  for(let n=0;n<M;n++)z[n]-=e*h[n];
  softmax();t++;if(t%5==0)record()}
```

另外，I2 页面文案里"先预测"下面建议加一行小字："步数是核梯度流的离散化，不对应真实训练步数。"

---

## 五、讲课时最可能被追问的三处

1. **"你说 SFT 对数据外是'盲'的，但我见过 SFT 后模型拒绝某些回答。"**
   回答：那是归纳偏置，或数据里含有拒答示范，不是损失在判断好坏（Lemma 1 + §2）。

2. **"既然过滤式 SFT 已经满足 F2、F3，RL 到底多了什么？"**
   这是我们故意留给第 2 章的问题。**本章不要抢答。** 如果学生问到，说明桥接段落起作用了。

3. **"预训练模型本身也是前向 KL，为什么不说它也'只有点'？"**
   回答：预训练数据规模和多样性使经验分布近似覆盖了语言分布，所以"点集 vs 区域"的差距小得多。SFT 的问题不在"点"本身，而在"点很少、示范者受限、前缀偏移"。如果你希望这一问在正文里正面回答，我可以加一小节。

---

## 请你重点回复的三件事

1. **J1**：同意把"主动压低"改成"对质量盲 + 被动让位"吗？这改动了你原始讲义的立场。
2. **C1**：`S15` 里到底有没有"G-V gap"这个名字？页码请你补。
3. **X1**：请你在浏览器里把三个 HTML 实测一遍，把 I2 的四条预期现象哪些成立、哪些不成立告诉我。我据此改文案。

确认后我再动第 2 章（那一章引用的是 PPO / GRPO 一类更新很快的文献，核对负担会更大）。