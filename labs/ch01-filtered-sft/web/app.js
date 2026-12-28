/* T1 Colab remote workbench. The browser only talks to the local control plane. */
(function () {
  "use strict";

  const CONFIG_FIELDS = [
    { key: "model", label: "模型", type: "text", wide: true },
    { key: "dataset", label: "数据集", type: "text", wide: true },
    { key: "train_size", label: "训练题数", type: "number", min: 1, step: 1 },
    { key: "test_size", label: "测试题数", type: "number", min: 1, step: 1 },
    { key: "k", label: "K（每题采样）", type: "number", min: 1, max: 64, step: 1 },
    { key: "rounds", label: "训练轮数", type: "number", min: 1, max: 4, step: 1 },
    { key: "temperature", label: "温度", type: "number", min: 0, max: 2, step: 0.05 },
    { key: "lora_r", label: "LoRA r", type: "number", min: 1, step: 1 },
    { key: "lr", label: "学习率", type: "number", min: 0, step: 0.000001 },
    { key: "epochs", label: "epochs", type: "number", min: 0.1, step: 0.1 },
    { key: "seed", label: "随机种子", type: "number", step: 1 },
  ];
  const ADVANCED_FIELDS = [
    { key: "probe_size", label: "探针题数", type: "number", min: 1, step: 1 },
    { key: "top_p", label: "top-p", type: "number", min: 0, max: 1, step: 0.05 },
    { key: "max_new_tokens", label: "max new tokens", type: "number", min: 1, step: 1 },
    { key: "max_length", label: "max length", type: "number", min: 64, step: 1 },
    { key: "lora_alpha", label: "LoRA alpha", type: "number", min: 1, step: 1 },
    { key: "lora_dropout", label: "LoRA dropout", type: "number", min: 0, max: 1, step: 0.01 },
    { key: "batch_size", label: "batch size", type: "number", min: 1, step: 1 },
    { key: "grad_accum", label: "grad accum", type: "number", min: 1, step: 1 },
    { key: "entropy_subset", label: "熵子集", type: "number", min: 0, step: 1 },
    { key: "include_random_control", label: "随机对照", type: "checkbox" },
    { key: "device", label: "设备", type: "select", options: ["auto", "cuda", "cpu"] },
    { key: "dataset_config", label: "数据配置", type: "text" },
  ];

  const STATUS_LABELS = {
    idle: "待机",
    preparing: "准备中",
    running: "运行中",
    done: "完成",
    error: "失败",
    stopped: "已停止",
  };
  const CONNECTION_LABELS = {
    idle: "未连接",
    connecting: "连接中",
    connected: "已连接",
    error: "失败",
  };
  const PHASE_LABELS = {
    ensure_connection: "准备连接",
    upload: "上传代码",
    launch: "启动远端作业",
    starting: "等待远端状态",
    bootstrap: "远端引导",
    install: "安装训练依赖",
    server: "启动远端 lab_server",
    train: "训练 / 评估",
    finalize: "汇总结果",
    retrieve: "取回产物",
    done: "完成",
    error: "失败",
    stopped: "已停止",
  };

  const state = {
    app: null,
    configInputs: {},
    configDirty: false,
    refreshing: false,
    refreshTimer: null,
    toastTimer: null,
  };

  const $ = (id) => document.getElementById(id);

  function escapeHtml(value) {
    return String(value ?? "")
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;")
      .replaceAll("'", "&#39;");
  }

  function fmtNum(value, digits = 3) {
    if (value === null || value === undefined || value === "") return "—";
    const number = Number(value);
    if (!Number.isFinite(number)) return "—";
    return number.toFixed(digits);
  }

  function fmtPct(value, digits = 1) {
    if (value === null || value === undefined || value === "") return "—";
    const number = Number(value);
    if (!Number.isFinite(number)) return "—";
    return `${(number * 100).toFixed(digits)}%`;
  }

  function toast(message, kind = "") {
    const el = $("toast");
    if (!el) return;
    el.textContent = message;
    el.className = `toast show ${kind}`;
    if (state.toastTimer) window.clearTimeout(state.toastTimer);
    state.toastTimer = window.setTimeout(() => {
      el.className = "toast";
    }, 3800);
  }

  async function api(url, options = {}) {
    const response = await fetch(url, {
      cache: "no-store",
      headers: options.body ? { "Content-Type": "application/json" } : undefined,
      ...options,
    });
    if (!response.ok) {
      let detail = response.statusText || `HTTP ${response.status}`;
      try {
        const payload = await response.json();
        detail = payload.detail || JSON.stringify(payload);
      } catch (_) {
        try {
          detail = await response.text();
        } catch (_) {
          /* keep status text */
        }
      }
      throw new Error(detail);
    }
    const type = response.headers.get("content-type") || "";
    return type.includes("json") ? response.json() : response.text();
  }

  function jobActive(app = state.app) {
    const status = app?.job?.status;
    return status === "preparing" || status === "running";
  }

  // ----- config -----------------------------------------------------------

  function buildField(container, field) {
    const label = document.createElement("label");
    label.className = field.wide ? "field wide" : "field";
    const caption = document.createElement("span");
    caption.textContent = field.label;
    label.append(caption);

    let input;
    if (field.type === "select") {
      input = document.createElement("select");
      for (const option of field.options || []) {
        const node = document.createElement("option");
        node.value = option;
        node.textContent = option;
        input.append(node);
      }
    } else {
      input = document.createElement("input");
      input.type = field.type === "checkbox" ? "checkbox" : field.type || "text";
      if (field.type === "number") {
        if (field.min !== undefined) input.min = field.min;
        if (field.max !== undefined) input.max = field.max;
        if (field.step !== undefined) input.step = field.step;
      }
    }
    input.dataset.key = field.key;
    input.addEventListener("input", markConfigDirty);
    input.addEventListener("change", markConfigDirty);
    label.append(input);
    container.append(label);
    state.configInputs[field.key] = input;
  }

  function buildConfigForms() {
    CONFIG_FIELDS.forEach((field) => buildField($("configFields"), field));
    ADVANCED_FIELDS.forEach((field) => buildField($("advancedFields"), field));
  }

  function markConfigDirty() {
    state.configDirty = true;
    updateConfigDirtyUI();
    renderJob();
  }

  function updateConfigDirtyUI() {
    const button = $("applyConfigButton");
    const hint = $("configDirtyHint");
    const blocked = jobActive() || Boolean(state.app?.worker);
    button.disabled = !state.configDirty || blocked;
    hint.textContent = state.configDirty
      ? blocked
        ? "远端作业运行中，结束后才能应用参数"
        : "有未应用的改动"
      : "参数未改动";
  }

  function updateConfigInputs() {
    if (!state.app) return;
    const config = state.app.config || {};
    for (const [key, input] of Object.entries(state.configInputs)) {
      if (state.configDirty) continue;
      if (input.type === "checkbox") input.checked = Boolean(config[key]);
      else input.value = config[key] ?? "";
    }
  }

  function collectConfig() {
    const all = [...CONFIG_FIELDS, ...ADVANCED_FIELDS];
    const patch = {};
    for (const field of all) {
      const input = state.configInputs[field.key];
      if (!input) continue;
      if (field.type === "checkbox") patch[field.key] = Boolean(input.checked);
      else if (field.type === "number") {
        if (input.value === "" || !Number.isFinite(Number(input.value))) {
          throw new Error(`${field.label} 不是一个有效数字`);
        }
        patch[field.key] = Number(input.value);
      } else patch[field.key] = input.value;
    }
    return patch;
  }

  async function applyConfig() {
    try {
      const response = await api("/api/colab/config", {
        method: "POST",
        body: JSON.stringify(collectConfig()),
      });
      state.configDirty = false;
      delete response.changed;
      applyState(response);
      toast("参数已保存；下一次远端运行生效", "ok");
    } catch (error) {
      toast(error.message || "保存参数失败", "error");
    }
  }

  // ----- state / polling --------------------------------------------------

  function applyState(next) {
    const previous = state.app;
    state.app = next;
    if (!previous || previous.job?.id !== next.job?.id) {
      state.configDirty = false;
    }
    renderAll();
  }

  function scheduleRefresh() {
    if (state.refreshTimer) window.clearTimeout(state.refreshTimer);
    const busy =
      Boolean(state.app?.worker) ||
      jobActive() ||
      state.app?.connection?.status === "connecting";
    state.refreshTimer = window.setTimeout(refresh, busy ? 1500 : 4000);
  }

  async function refresh() {
    if (state.refreshing) return;
    state.refreshing = true;
    try {
      const next = await api("/api/colab/state");
      applyState(next);
    } catch (error) {
      console.warn("colab state refresh failed", error);
    } finally {
      state.refreshing = false;
      scheduleRefresh();
    }
  }

  // ----- render -----------------------------------------------------------

  function renderAll() {
    if (!state.app) return;
    renderConnection();
    renderNotebook();
    renderJob();
    renderConfig();
    renderResults();
    renderLogs();
  }

  function renderConnection() {
    const app = state.app;
    const conn = app.connection || {};
    const auth = app.auth || {};
    const status = conn.status || "idle";
    const badge = $("connectionBadge");
    badge.textContent = CONNECTION_LABELS[status] || status;
    badge.className = `status-pill ${status}`;

    const target = app.accelerator || "T4";
    if (status === "connected") {
      $("connectionDetail").textContent = `已连接 · 目标 ${target}`;
    } else if (status === "connecting") {
      $("connectionDetail").textContent = "正在检查凭据、选择规格、创建 session…";
    } else if (status === "error") {
      $("connectionDetail").textContent = conn.error || "连接失败";
    } else {
      $("connectionDetail").textContent = "尚未连接";
    }

    if (auth.ok) {
      const source = auth.source === "env" ? "环境变量 token" : "ADC";
      const project = auth.quota_project ? ` · ${auth.quota_project}` : "";
      $("authDetail").textContent = `就绪 · ${source}${project}`;
    } else {
      $("authDetail").textContent = "未找到可用 Google 凭据";
    }

    const runtime = conn.runtime;
    if (runtime) {
      const spec = runtime.spec || {};
      const accelerator = spec.accelerator || target;
      const rawShape = String(spec.shape || "");
      const shape = rawShape
        ? ` · ${rawShape.replace(/^SHAPE_/, "").toLowerCase().replaceAll("_", "-")}`
        : "";
      $("runtimeDetail").textContent = `${runtime.name} · ${accelerator}${shape}`;
    } else {
      $("runtimeDetail").textContent = "尚未创建 / 复用";
    }

    const help = $("authHelp");
    const showHelp = !auth.ok || Boolean(auth.warning);
    help.hidden = !showHelp;
    if (showHelp) {
      help.open = !auth.ok;
      const setup = app.auth_setup || {};
      $("authLogin").textContent = setup.login || "";
      $("authQuota").textContent = setup.quota || "";
      $("authEnable").textContent = setup.enable || "";
    }

    const worker = Boolean(app.worker);
    const active = jobActive();
    const connectButton = $("connectButton");
    connectButton.disabled = worker || active || status === "connecting";
    connectButton.textContent =
      status === "connecting" ? "连接中…" : status === "connected" ? "重新连接" : "连接 Colab";

    $("disconnectButton").disabled = status !== "connected" || worker || active;
    $("releaseButton").disabled = !(status === "connected" && conn.owned) || worker || active;

    const hint = $("connectionHint");
    if (auth.warning) {
      hint.textContent = auth.warning;
    } else if (status === "connected") {
      hint.textContent = conn.owned
        ? "这个 runtime 由本次工作台创建，可在训练结束后释放。"
        : "复用了已有 runtime；工作台不会删除不属于本次创建的 runtime。";
    } else {
      hint.textContent =
        "连接会复用可用的 T4 runtime；没有时新建。断开只关闭 session，不删除 runtime。";
    }
  }

  function renderNotebook() {
    const job = state.app.job || {};
    const available = Boolean(job.artifacts && job.artifacts.notebook);
    const uploaded = jobActive() || job.status === "done";
    const badge = $("notebookState");
    if (available) {
      badge.textContent = "可下载";
      badge.className = "status-pill done";
    } else if (uploaded) {
      badge.textContent = "已上传";
      badge.className = "status-pill running";
    } else {
      badge.textContent = "未生成";
      badge.className = "status-pill idle";
    }
    $("notebookButton").disabled = !available;
    if (job.remote_root) {
      $("notebookRemote").textContent = `${job.remote_root}/notebook.ipynb`;
    } else {
      $("notebookRemote").textContent = "运行开始时生成并上传到 Colab runtime。";
    }
  }

  function renderJob() {
    const app = state.app;
    const job = app.job || {};
    const status = job.status || "idle";
    const badge = $("runBadge");
    badge.textContent = STATUS_LABELS[status] || status;
    badge.className = `status-pill ${status}`;

    $("runId").textContent = job.id || "—";
    $("runPhase").textContent = PHASE_LABELS[job.phase] || job.phase || "—";
    $("runRoot").textContent = job.remote_root || "—";
    $("runMessage").textContent =
      job.error || job.message || "连接 Colab 后开始训练；也可以在未连接时直接开始，工作台会先自动连接。";

    const active = jobActive();
    const worker = Boolean(app.worker);
    const runButton = $("runButton");
    const allowedByAuth =
      (app.connection?.status === "connected") || Boolean(app.auth?.ok);
    runButton.disabled = active || worker || state.configDirty || !allowedByAuth;
    if (status === "preparing") runButton.textContent = "准备中…";
    else if (status === "running") runButton.textContent = "远端训练中…";
    else if (status === "error") runButton.textContent = "重新开始训练";
    else if (status === "done") runButton.textContent = "再次运行";
    else if (status === "stopped") runButton.textContent = "重新开始训练";
    else runButton.textContent = "开始远端训练";

    $("stopButton").disabled = !active;

    let hint = "训练在 Colab 后台运行。本机控制台保持运行时自动轮询；关闭训练视窗不会停止远端作业。";
    if (active) {
      hint = "作业正在远端运行；本机控制台保持运行时会持续刷新阶段和日志。";
    } else if (state.configDirty) {
      hint = "参数有未应用的改动；先点「应用参数」再开始训练。";
    } else if (!allowedByAuth) {
      hint = "先完成 Google 认证并连接 Colab。";
    } else if (status === "done") {
      hint = "结果、报告、notebook 和日志已取回。再次运行会生成一次全新的实验。";
    } else if (status === "error") {
      hint = "失败信息保留在上方；日志和已取回的产物仍可下载。";
    }
    $("runHint").textContent = hint;
  }

  function renderConfig() {
    if (!state.app) return;
    updateConfigInputs();
    updateConfigDirtyUI();
  }

  function roundRows(result) {
    const config = result.config || state.app.config || {};
    const k = Number(config.k || 8);
    const rounds = result.rounds || [];
    const base = result.base?.test || rounds[0]?.metrics?.base || null;
    const rows = [];
    if (base) {
      rows.push([
        "基座", "—", "—", "—", "—",
        fmtPct(base["pass@1"]),
        fmtPct(base[`pass@${k}`]),
        fmtNum(base.entropy, 2),
        "—",
      ]);
    }
    for (const item of rounds) {
      const metrics = item.metrics || {};
      const test = metrics.filtered || {};
      const data = item.data || {};
      const loss = item.loss || [];
      const lastLoss = loss.length ? loss[loss.length - 1].loss : null;
      rows.push([
        `R${item.round}`,
        fmtNum(data.samples, 0),
        fmtNum(data.accepted, 0),
        fmtPct(data.retention),
        fmtPct(data.yield),
        fmtPct(test["pass@1"]),
        fmtPct(test[`pass@${k}`]),
        fmtNum(test.entropy, 2),
        fmtNum(lastLoss, 3),
      ]);
      if (item.round === 1 && metrics.random) {
        const control = metrics.random;
        const losses = item.loss_control || [];
        const controlLoss = losses.length ? losses[losses.length - 1].loss : null;
        rows.push([
          "R1 随机",
          fmtNum(data.samples, 0),
          fmtNum(data.random_accepted, 0),
          "—",
          "—",
          fmtPct(control["pass@1"]),
          fmtPct(control[`pass@${k}`]),
          fmtNum(control.entropy, 2),
          fmtNum(controlLoss, 3),
        ]);
      }
    }
    return { rows, k };
  }

  function renderResults() {
    const job = state.app.job || {};
    const result = job.result;
    const tbody = $("roundCompareTable").querySelector("tbody");
    const hint = $("roundCompareHint");
    const reportButton = $("reportButton");
    const available = Boolean(job.artifacts && job.artifacts.report);
    reportButton.disabled = !available;

    if (!result) {
      $("roundPassKHeader").textContent = "pass@K";
      hint.textContent = jobActive() ? "远端训练进行中…" : "";
      tbody.innerHTML =
        '<tr><td colspan="9">远端训练完成后，这里会列出基座、每轮和随机对照的结果。</td></tr>';
      return;
    }
    const { rows, k } = roundRows(result);
    $("roundPassKHeader").textContent = `pass@${k}`;
    hint.textContent = `已完成 ${(result.rounds || []).length} / ${Number(result.max_rounds || result.config?.rounds || 0)} 轮`;
    if (!rows.length) {
      tbody.innerHTML = '<tr><td colspan="9">报告里还没有轮次结果。</td></tr>';
      return;
    }
    tbody.innerHTML = rows
      .map((cells) => `<tr>${cells.map((cell) => `<td>${escapeHtml(cell)}</td>`).join("")}</tr>`)
      .join("");
  }

  function renderLogs() {
    const job = state.app.job || {};
    const logs = job.logs || [];
    const view = $("logView");
    view.textContent = logs.length
      ? logs.join("\n")
      : job.status === "idle"
        ? "尚未启动远端训练。"
        : jobActive()
          ? "正在准备远端作业，日志随后出现…"
          : "还没有取回远端日志。";
    if (jobActive()) view.scrollTop = view.scrollHeight;

    const status = STATUS_LABELS[job.status] || job.status || "待机";
    $("logHint").textContent = `${status}${logs.length ? ` · ${logs.length} 行` : ""}`;

    const artifacts = job.artifacts || {};
    const links = [
      ["log", "job.log"],
      ["flow_log", "flow.log"],
      ["server_log", "server.log"],
      ["state", "state.json"],
    ].filter(([key]) => Boolean(artifacts[key]));
    $("logDownloads").innerHTML = links
      .map(
        ([key, label]) =>
          `<a class="log-link" href="/api/colab/artifact/${key}" download="${label}">${label}</a>`,
      )
      .join("");
  }

  // ----- actions ----------------------------------------------------------

  async function postAction(url, message) {
    try {
      const next = await api(url, { method: "POST" });
      applyState(next);
      if (message) toast(message, "ok");
      return next;
    } catch (error) {
      toast(error.message || "操作失败", "error");
      throw error;
    }
  }

  async function connect() {
    if (jobActive()) {
      toast("训练中，先停止再重新连接。", "error");
      return;
    }
    try {
      await postAction("/api/colab/connect");
      toast("正在连接 Google Colab…");
    } catch (_) {
      /* toast handled */
    }
  }

  async function disconnect() {
    if (!window.confirm("断开会关闭远端 session，但保留 runtime 和远端文件。继续？")) return;
    try {
      await postAction("/api/colab/disconnect", "已断开 session");
    } catch (_) {
      /* toast handled */
    }
  }

  async function releaseRuntime() {
    const message =
      "释放会删除本次工作台创建的 Colab runtime 及其全部远端文件（包括日志和结果）。\n" +
      "请先下载需要的产物。继续？";
    if (!window.confirm(message)) return;
    try {
      await postAction("/api/colab/release", "已释放 runtime");
    } catch (_) {
      /* toast handled */
    }
  }

  async function startRun() {
    if (state.configDirty) {
      toast("先应用参数，再开始训练。", "error");
      return;
    }
    const config = state.app?.config || {};
    const message =
      `将在 Google Colab 连接/复用 ${state.app?.accelerator || "T4"} runtime，` +
      `用 ${config.model || "当前模型"} 运行 ${config.rounds || 2} 轮过滤式 SFT。\n` +
      "远端作业可能持续 2–4 小时，继续？";
    if (!window.confirm(message)) return;
    try {
      await postAction("/api/colab/run");
      toast("远端训练已提交");
    } catch (_) {
      /* toast handled */
    }
  }

  async function stopRun() {
    if (!window.confirm("停止远端训练？runtime 会保留，已经写出的日志和结果仍可查看。")) return;
    try {
      await postAction("/api/colab/stop", "远端训练已停止");
    } catch (_) {
      /* toast handled */
    }
  }

  async function downloadArtifact(name, filename) {
    try {
      const response = await fetch(`/api/colab/artifact/${name}`, { cache: "no-store" });
      if (!response.ok) {
        let detail = `HTTP ${response.status}`;
        try {
          const payload = await response.json();
          detail = payload.detail || detail;
        } catch (_) {
          /* keep status */
        }
        throw new Error(detail);
      }
      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = filename;
      document.body.append(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
      toast(`${filename} 已下载`, "ok");
    } catch (error) {
      toast(error.message || "下载失败", "error");
    }
  }

  async function manualRefresh() {
    try {
      const next = await api("/api/colab/state");
      applyState(next);
      toast("状态已刷新", "ok");
    } catch (error) {
      toast(error.message || "刷新失败", "error");
    }
  }

  function bindEvents() {
    $("connectButton").addEventListener("click", connect);
    $("disconnectButton").addEventListener("click", disconnect);
    $("releaseButton").addEventListener("click", releaseRuntime);
    $("runButton").addEventListener("click", startRun);
    $("stopButton").addEventListener("click", stopRun);
    $("applyConfigButton").addEventListener("click", applyConfig);
    $("refreshButton").addEventListener("click", manualRefresh);
    $("notebookButton").addEventListener("click", () =>
      downloadArtifact("notebook", "t1-filtered-sft.ipynb"),
    );
    $("reportButton").addEventListener("click", () =>
      downloadArtifact("report", "t1-filtered-sft-report.md"),
    );
  }

  document.addEventListener("DOMContentLoaded", () => {
    buildConfigForms();
    bindEvents();
    refresh();
  });
})();
