/* T1 filtered-SFT workbench frontend. No build step, no external libraries. */
(function () {
  "use strict";

  const SERVER_STEPS = ["probe", "generate", "verify", "train", "evaluate"];
  const ALL_STEPS = [
    { id: "predict", label: "先猜", hint: "先猜：写下 4 条预测，再开始。" },
    { id: "probe", label: "探针", hint: "探针：看基座在抽样上有没有‘部分会、部分不会’的题。" },
    { id: "generate", label: "采样（推理）", hint: "采样（推理）：用当前模型对训练集每题采 K 条；下一轮换用上一轮模型。" },
    { id: "verify", label: "验证与过滤", hint: "验证过滤：抽答案、判对错、只留正确。" },
    { id: "train", label: "SFT 训练", hint: "SFT：训练过滤模型，并训练随机对照。" },
    { id: "evaluate", label: "评估", hint: "评估：测试集 + hard-frontier。" },
  ];
  const STEP_LABEL = Object.fromEntries(ALL_STEPS.map((step) => [step.id, step.label]));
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

  const state = {
    app: null,
    selected: "predict",
    configInputs: {},
    configDirty: false,
    predictEditable: true,
    predictFilled: false,
    samples: { key: null, page: 1, filter: "all", data: null, loading: false, loadedSig: null, pending: false, userSelected: false },
    promptList: [],
    promptSource: "demo",
    loadedPromptsFor: null,
    promptLoading: false,
    currentPromptId: null,
    currentReference: null,
    inferData: null,
    inferBusy: false,
    inferSelection: new Set(["base"]),
    inferKnown: new Set(),
    inferModelsSig: null,
    nextRoundBusy: false,
    trainedSeen: false,
    runAllBusy: false,
    refreshing: false,
    refreshTimer: null,
    toastTimer: null,
  };

  const $ = (id) => document.getElementById(id);
  const $$ = (selector) => Array.from(document.querySelectorAll(selector));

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

  function compare(base, target) {
    if (base === null || base === undefined || target === null || target === undefined) return "na";
    const a = Number(base);
    const b = Number(target);
    if (!Number.isFinite(a) || !Number.isFinite(b)) return "na";
    if (b > a + 1e-9) return "up";
    if (b < a - 1e-9) return "down";
    return "flat";
  }

  function directionLabel(direction) {
    return { up: "↑", down: "↓", flat: "→", na: "—" }[direction] || "—";
  }

  function toast(message, kind = "") {
    const el = $("toast");
    if (!el) return;
    el.textContent = message;
    el.className = `toast show ${kind}`;
    if (state.toastTimer) window.clearTimeout(state.toastTimer);
    state.toastTimer = window.setTimeout(() => {
      el.className = "toast";
    }, 3200);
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

  // -----------------------------------------------------------------------
  // config
  // -----------------------------------------------------------------------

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
      if (field.type === "checkbox") {
        input.type = "checkbox";
      } else {
        input.type = field.type || "text";
      }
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
    const primary = $("configFields");
    const advanced = $("advancedFields");
    CONFIG_FIELDS.forEach((field) => buildField(primary, field));
    ADVANCED_FIELDS.forEach((field) => buildField(advanced, field));
  }

  function markConfigDirty() {
    state.configDirty = true;
    updateConfigDirtyUI();
  }

  function updateConfigDirtyUI() {
    const button = $("applyConfigButton");
    const hint = $("configDirtyHint");
    const running = state.app?.job?.status === "running";
    button.disabled = !state.configDirty || running;
    hint.textContent = state.configDirty
      ? running
        ? "任务运行中，结束后才能应用参数"
        : "有未应用的改动"
      : "参数未改动";
  }

  function updateConfigInputs() {
    if (!state.app) return;
    const config = state.app.config || {};
    for (const [key, input] of Object.entries(state.configInputs)) {
      if (state.configDirty) continue;
      if (input.type === "checkbox") {
        input.checked = Boolean(config[key]);
      } else {
        input.value = config[key] ?? "";
      }
    }
  }

  function collectConfig() {
    const all = [...CONFIG_FIELDS, ...ADVANCED_FIELDS];
    const patch = {};
    for (const field of all) {
      const input = state.configInputs[field.key];
      if (!input) continue;
      if (field.type === "checkbox") {
        patch[field.key] = Boolean(input.checked);
      } else if (field.type === "number") {
        if (input.value === "" || !Number.isFinite(Number(input.value))) {
          throw new Error(`${field.label} 不是一个有效数字`);
        }
        patch[field.key] = Number(input.value);
      } else {
        patch[field.key] = input.value;
      }
    }
    return patch;
  }

  async function applyConfig() {
    try {
      const patch = collectConfig();
      const response = await api("/api/config", {
        method: "POST",
        body: JSON.stringify(patch),
      });
      state.configDirty = false;
      applyState(response.state);
      toast(response.changed ? "参数已应用；实验进度已重置" : "参数没有变化", response.changed ? "ok" : "");
    } catch (error) {
      toast(error.message || "应用参数失败", "error");
    }
  }

  // -----------------------------------------------------------------------
  // run state and rendering
  // -----------------------------------------------------------------------

  function clearPredictionInputs() {
    for (const name of ["pass1", "passk", "entropy"]) {
      $$(`input[name="${name}"]`).forEach((input) => {
        input.checked = false;
      });
    }
    const retention = $("predRetention");
    if (retention) {
      retention.value = "55";
      $("predRetentionOut").textContent = "55%";
    }
    state.predictFilled = false;
  }

  function fillPredictionInputs(predictions) {
    if (!predictions) return;
    for (const name of ["pass1", "passk", "entropy"]) {
      const value = predictions[name];
      $$(`input[name="${name}"]`).forEach((input) => {
        input.checked = input.value === value;
      });
    }
    const retention = $("predRetention");
    if (retention) {
      retention.value = String(Math.round(Number(predictions.retention) || 0));
      $("predRetentionOut").textContent = `${Math.round(Number(predictions.retention) || 0)}%`;
    }
    state.predictFilled = true;
  }

  function setPredictionDisabled(disabled) {
    for (const name of ["pass1", "passk", "entropy"]) {
      $$(`input[name="${name}"]`).forEach((input) => {
        input.disabled = disabled;
      });
    }
    const retention = $("predRetention");
    if (retention) retention.disabled = disabled;
  }

  function resetLocalForRun() {
    state.samples = {
      key: null,
      page: 1,
      filter: "all",
      data: null,
      loading: false,
      loadedSig: null,
      pending: false,
      userSelected: false,
    };
    state.promptList = [];
    state.loadedPromptsFor = null;
    state.currentPromptId = null;
    state.currentReference = null;
    state.inferData = null;
    state.inferSelection = new Set(["base"]);
    state.inferKnown = new Set();
    state.inferModelsSig = null;
    state.trainedSeen = false;
    state.runAllBusy = false;
    state.selected = "predict";
    state.configDirty = false;
    clearPredictionInputs();
    state.predictEditable = !state.app?.predictions;
    state.predictFilled = false;
    $("inferResults").innerHTML = "";
    $("inferModels").innerHTML = "";
    $("inferPrompt").value = "";
    $("inferReference").textContent = "—";
    $("promptSelect").innerHTML = "";
    $("sampleTable").style.display = "none";
    $("sampleEmpty").style.display = "";
    $("sampleEmpty").textContent = "运行探针或生成后，样本会出现在这里。";
    $("sampleFilter").value = "all";
    renderConfig();
    renderMode();
  }

  function resetLocalForRound() {
    state.samples = {
      key: null,
      page: 1,
      filter: "all",
      data: null,
      loading: false,
      loadedSig: null,
      pending: false,
      userSelected: false,
    };
    state.inferData = null;
    state.inferModelsSig = null;
    state.trainedSeen = false;
    state.runAllBusy = false;
    state.selected = "generate";
    state.configDirty = false;
    $("inferResults").innerHTML = "";
    $("inferModels").innerHTML = "";
    $("sampleTable").style.display = "none";
    $("sampleEmpty").style.display = "";
    $("sampleEmpty").textContent = "运行本轮生成后，样本会出现在这里。";
    $("sampleFilter").value = "all";
    renderConfig();
    renderMode();
  }

  function applyState(next) {
    const previous = state.app;
    const previousJob = previous?.job;
    state.app = next;
    const newRun =
      !previous ||
      previous.run_id !== next.run_id ||
      previous.mode !== next.mode;
    const newRound = Boolean(previous) && previous.round !== next.round;
    if (newRun) {
      resetLocalForRun();
    } else if (newRound) {
      resetLocalForRound();
    } else if (previousJob?.status === "running" && next.job?.status !== "running") {
      if (next.job?.status === "done" && state.selected === next.job.step) {
        const after = nextPendingServerStep();
        if (after) state.selected = after;
      }
      if (next.mode === "live") {
        state.loadedPromptsFor = null;
      }
    }
    renderAll();
    ensurePrompts();
    ensureSamples();
  }

  function refresh() {
    if (state.refreshing) return;
    state.refreshing = true;
    api("/api/state")
      .then((next) => applyState(next))
      .catch((error) => {
        console.warn("state refresh failed", error);
      })
      .finally(() => {
        state.refreshing = false;
        const running = state.app?.job?.status === "running";
        if (state.refreshTimer) window.clearTimeout(state.refreshTimer);
        state.refreshTimer = window.setTimeout(refresh, running ? 650 : 1600);
      });
  }

  async function fetchStateNow() {
    const next = await api("/api/state");
    applyState(next);
    return next;
  }

  function nextPendingServerStep() {
    for (const step of SERVER_STEPS) {
      if (state.app?.steps?.[step]?.status !== "done") return step;
    }
    return null;
  }

  function previousStepStatus(step) {
    if (step === "probe") return state.app?.predictions ? "done" : "pending";
    const index = SERVER_STEPS.indexOf(step);
    if (index <= 0) return "done";
    return state.app?.steps?.[SERVER_STEPS[index - 1]]?.status || "pending";
  }

  function stepStatus(step) {
    if (step === "predict") return state.app?.predictions ? "done" : "pending";
    const status = state.app?.steps?.[step]?.status || "pending";
    if (status === "pending" && previousStepStatus(step) !== "done") return "blocked";
    return status;
  }

  function statusLabel(status, step) {
    if (step === "predict") {
      return status === "done" ? "已记录" : "待写";
    }
    if (step === "probe" && status === "done" && Number(state.app?.round || 1) > 1) {
      return "仅第1轮";
    }
    return {
      pending: "待运行",
      blocked: "等待上一步",
      running: "运行中",
      done: "完成",
      error: "失败",
    }[status] || status;
  }

  function nextStepLabel(step) {
    const index = ALL_STEPS.findIndex((item) => item.id === step);
    return index + 1 < ALL_STEPS.length ? ALL_STEPS[index + 1].label : "完成";
  }

  function renderAll() {
    if (!state.app) return;
    renderMode();
    renderConfig();
    renderStepper();
    renderPredictions();
    renderObservation();
    renderRoundCompare();
    renderInferModels();
    renderSamplesTabs();
    renderLogs();
  }

  function renderMode() {
    const app = state.app;
    if (!app) return;
    const mode = app.mode;
    const caps = app.capabilities || {};
    const cloud = app.cloudstudio || {};
    $("cloudstudioButton").href = cloud.url || "https://cloudstudio.net";
    $("cloudstudioButton").title =
      cloud.repo
        ? `在 Cloud Studio 打开 ${cloud.repo}（仓库需包含 labs/ch01-filtered-sft）`
        : "打开 Cloud Studio";
    $("modeButton").textContent = mode === "demo" ? "演示模式" : "真实训练";
    $("modeButton").title = mode === "demo" ? "切到真实训练（需要 GPU 与 ML 依赖）" : "切回演示模式";
    $("obsMode").textContent =
      mode === "demo"
        ? "演示模式 · 预置样本"
        : caps.cuda
          ? `真实训练 · GPU ×${caps.gpu_count || 1}`
          : "真实训练 · CPU";

    const missing = ["torch", "transformers", "datasets", "peft"].filter((name) => !caps[name]);
    if (caps.live_ready) {
      $("capabilityLine").textContent = caps.cuda
        ? `真实训练：依赖齐全 · GPU ×${caps.gpu_count || 1}`
        : "真实训练：依赖齐全 · 无 CUDA（会很慢）";
    } else {
      $("capabilityLine").textContent = `真实训练：缺少 ${missing.join(", ")}（安装 requirements-train.txt）`;
    }

    $("inferHint").textContent =
      mode === "demo"
        ? "演示模式使用预置样本；切到真实模式后可输入任意题并看到真实推理。"
        : "真实模式每次推理会加载模型，第一次生成较慢；请等待。";
  }

  function renderConfig() {
    if (!state.app) return;
    updateConfigInputs();
    updateConfigDirtyUI();
  }

  function renderStepper() {
    const app = state.app;
    if (!app) return;
    const stepper = $("stepper");
    const running = app.job?.status === "running";
    const round = Number(app.round || 1);
    const maxRounds = Number(app.max_rounds || app.config?.rounds || 2);
    const doneCount = SERVER_STEPS.filter((step) => app.steps?.[step]?.status === "done").length;
    $("progressHint").textContent = `${doneCount} / ${SERVER_STEPS.length}`;
    $("roundBadge").textContent = `第 ${round} / ${maxRounds} 轮`;
    $("roundStart").textContent = round === 1 ? "起点：基座" : `起点：R${round - 1}（上一轮模型）`;

    if (!ALL_STEPS.some((step) => step.id === state.selected)) {
      state.selected = "predict";
    }

    stepper.innerHTML = ALL_STEPS.map((step) => {
      const status = stepStatus(step.id);
      const selected = state.selected === step.id ? " selected" : "";
      return `
        <li class="step-item${selected}" data-step="${step.id}" role="button" tabindex="0" aria-label="${escapeHtml(step.label)}">
          <span class="step-num">${step.id === "predict" ? "0" : SERVER_STEPS.indexOf(step.id) + 1}</span>
          <span class="step-name">${escapeHtml(step.label)}</span>
          <span class="step-status ${status}">${escapeHtml(statusLabel(status, step.id))}</span>
        </li>`;
    }).join("");

    stepper.querySelectorAll(".step-item").forEach((item) => {
      item.addEventListener("click", () => {
        state.selected = item.dataset.step;
        renderStepper();
      });
      item.addEventListener("keydown", (event) => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          state.selected = item.dataset.step;
          renderStepper();
        }
      });
    });

    const current = ALL_STEPS.find((step) => step.id === state.selected) || ALL_STEPS[0];
    let hint = current.hint;
    if (round > 1 && current.id === "probe") {
      hint = "探针只跑第 1 轮；本轮直接从「生成」开始，用上一轮的模型重新采样。";
    } else if (round > 1) {
      hint = `第 ${round} 轮（起点 R${round - 1}）：采样（推理） → 过滤 → 从上一轮继续 SFT → 评估。`;
    }
    $("stepHint").textContent = running
      ? `正在运行：${STEP_LABEL[app.job.step] || app.job.step}`
      : hint;

    const runButton = $("runCurrentButton");
    if (state.selected === "predict") {
      runButton.textContent = "去写预测";
      runButton.disabled = false;
    } else {
      const status = stepStatus(state.selected);
      if (status === "done") {
        runButton.textContent = "已完成";
        runButton.disabled = true;
      } else if (status === "running") {
        runButton.textContent = "运行中…";
        runButton.disabled = true;
      } else if (status === "blocked") {
        runButton.textContent = "等待上一步";
        runButton.disabled = true;
      } else if (running) {
        runButton.textContent = "有任务运行中";
        runButton.disabled = true;
      } else if (state.selected === "probe" && !app.predictions) {
        runButton.textContent = "先写预测";
        runButton.disabled = false;
      } else {
        runButton.textContent = `运行${STEP_LABEL[state.selected]}`;
        runButton.disabled = false;
      }
    }

    const runAll = $("runAllButton");
    const allDone = SERVER_STEPS.every((step) => app.steps?.[step]?.status === "done");
    runAll.disabled = Boolean(running || state.runAllBusy || !app.predictions || allDone);
    runAll.textContent = allDone ? "本轮完成" : state.runAllBusy ? "自动运行中…" : "自动跑完本轮";

    const nextRound = $("nextRoundButton");
    const evaluateDone = app.steps?.evaluate?.status === "done";
    const atMax = round >= maxRounds;
    nextRound.disabled = Boolean(
      running || state.runAllBusy || state.nextRoundBusy || !evaluateDone || atMax,
    );
    nextRound.textContent = atMax
      ? "已达轮数上限"
      : evaluateDone
        ? "开始下一轮"
        : "先完成本轮评估";
  }

  function renderPredictions() {
    const app = state.app;
    if (!app) return;
    const predictions = app.predictions;
    if (predictions) {
      if (!state.predictEditable) fillPredictionInputs(predictions);
      setPredictionDisabled(!state.predictEditable);
      $("savePredictions").disabled = !state.predictEditable;
      $("savePredictions").textContent = state.predictEditable ? "保存预测" : "预测已记录";
      $("predictionEdit").hidden = state.predictEditable;
    } else {
      if (state.predictFilled) clearPredictionInputs();
      state.predictEditable = true;
      setPredictionDisabled(false);
      $("savePredictions").disabled = false;
      $("savePredictions").textContent = "记录预测";
      $("predictionEdit").hidden = true;
    }
    renderPredictionResult();
  }

  function renderPredictionSummary() {
    const predictions = state.app?.predictions;
    const el = $("predictionSummary");
    if (!predictions) {
      el.textContent = "先猜：未记录";
      return;
    }
    el.innerHTML =
      `<strong>先猜：</strong>pass@1 ${directionLabel(predictions.pass1)} · ` +
      `pass@K ${directionLabel(predictions.passk)} · 熵 ${directionLabel(predictions.entropy)} · ` +
      `保留 ${Math.round(Number(predictions.retention) || 0)}%`;
  }

  function renderPredictionResult() {
    const el = $("predictionResult");
    const predictions = state.app?.predictions;
    if (!predictions) {
      el.innerHTML = "";
      return;
    }
    const test = state.app?.metrics?.test;
    if (!test || !test.base || !test.filtered) {
      el.innerHTML = '<div class="micro">预测已记录。完成训练与评估后，回来对照实际结果。</div>';
      return;
    }
    const k = Number(state.app.config.k || 8);
    const base = test.base;
    const filtered = test.filtered;
    const actual = {
      pass1: compare(base["pass@1"], filtered["pass@1"]),
      passk: compare(base[`pass@${k}`], filtered[`pass@${k}`]),
      entropy: compare(base.entropy, filtered.entropy),
    };
    const baseRetention = state.app.data?.retention ?? test.base?.retention;
    const predictionLines = [
      {
        label: "pass@1",
        guess: predictions.pass1,
        actual: actual.pass1,
        detail: `${fmtPct(base["pass@1"])} → ${fmtPct(filtered["pass@1"])}`,
      },
      {
        label: `pass@${k}`,
        guess: predictions.passk,
        actual: actual.passk,
        detail: `${fmtPct(base[`pass@${k}`])} → ${fmtPct(filtered[`pass@${k}`])}`,
      },
      {
        label: "熵 / 多样性",
        guess: predictions.entropy,
        actual: actual.entropy,
        detail: `${fmtNum(base.entropy, 2)} → ${fmtNum(filtered.entropy, 2)}`,
      },
    ];
    const html = predictionLines
      .map((line) => {
        const hit = line.actual !== "na" && line.guess === line.actual;
        const badge =
          line.actual === "na"
            ? '<span class="badge neutral">待评估</span>'
            : `<span class="badge ${hit ? "correct" : "wrong"}">${hit ? "命中" : "未命中"}</span>`;
        return `<div class="verdict"><span class="pred">${line.label}：你猜 ${directionLabel(line.guess)}，实际 ${directionLabel(line.actual)}</span>（${line.detail}） ${badge}</div>`;
      })
      .join("");
    const predictedRetention = Number(predictions.retention) || 0;
    const actualRetention = baseRetention === null || baseRetention === undefined ? null : Number(baseRetention);
    const diff = actualRetention === null ? null : Math.abs(actualRetention - predictedRetention / 100);
    const retentionBadge =
      diff === null
        ? '<span class="badge neutral">待评估</span>'
        : `<span class="badge ${diff <= 0.1 ? "correct" : "neutral"}">${diff <= 0.1 ? "接近" : "已对照"}</span>`;
    el.innerHTML =
      `<div class="micro">对照范围：第 ${Number(state.app?.round || 1)} 轮 vs 基座</div>` +
      html +
      `<div class="verdict"><span class="pred">训练集保留率：你猜 ${predictedRetention}%，实际 ${fmtPct(actualRetention)}</span> ${retentionBadge}</div>`;
  }

  // -----------------------------------------------------------------------
  // observation
  // -----------------------------------------------------------------------

  function metricKey(base, prefix) {
    if (!base) return null;
    const key = Object.keys(base).find((name) => name.startsWith(prefix));
    return key || null;
  }

  function observationBase() {
    const metrics = state.app?.metrics || {};
    const roundNo = Number(state.app?.round || 1);
    if (metrics.test) {
      return {
        title: `第 ${roundNo} 轮 · 测试（训练后）`,
        base: metrics.test.base,
        random: metrics.test.random || null,
        filtered: metrics.test.filtered || null,
        hard: metrics.test.hard_frontier || null,
        source: "test",
      };
    }
    if (metrics.train_data?.base) {
      return {
        title: `第 ${roundNo} 轮 · 训练采样`,
        base: metrics.train_data.base,
        random: null,
        filtered: null,
        hard: null,
        source: "train",
      };
    }
    const trainSummary = metrics.train_base_demo || metrics.train_base_live;
    if (trainSummary) {
      return {
        title: `第 ${roundNo} 轮 · 训练采样`,
        base: trainSummary,
        random: null,
        filtered: null,
        hard: null,
        source: "train",
      };
    }
    if (metrics.probe) {
      return {
        title: "探针 · 基座",
        base: metrics.probe,
        random: null,
        filtered: null,
        hard: null,
        source: "probe",
      };
    }
    return null;
  }

  function renderObservation() {
    const observation = observationBase();
    $("metricTitle").textContent = observation ? observation.title : "还没有结果";
    $("metricFilteredHeader").textContent = `第 ${Number(state.app?.round || 1)} 轮`;
    $("metricRandomHeader").textContent = Number(state.app?.round || 1) > 1
      ? "随机对照（R1）"
      : "随机对照";
    const k = Number(state.app?.config?.k || 8);
    const cards = $("metricCards");
    const tbody = $("metricTable").querySelector("tbody");

    if (!observation) {
      cards.innerHTML = "";
      tbody.innerHTML = '<tr><td colspan="5">运行探针或评估后显示。</td></tr>';
      renderLossChart();
      renderFunnel();
      return;
    }

    const base = observation.base || {};
    const random = observation.random || {};
    const filtered = observation.filtered || {};
    const hard = observation.hard || {};
    const coverKey = metricKey(base, "cover@");
    const passKKey = `pass@${k}`;

    const cardSpecs = [
      {
        label: "pass@1",
        base: base["pass@1"],
        filtered: filtered["pass@1"],
        format: fmtPct,
      },
      {
        label: `pass@${k}`,
        base: base[passKKey],
        filtered: filtered[passKKey],
        format: fmtPct,
      },
      {
        label: `hard-frontier pass@${k}`,
        base: hard.prompts ? 0 : null,
        filtered: hard.prompts ? hard[`target_pass@${k}`] : null,
        format: fmtPct,
        sub: hard.prompts ? `基座 pass@${k}=0 的题 · n=${hard.prompts}` : "没有 hard-frontier 题",
      },
    ];
    cards.innerHTML = cardSpecs.map((spec) => {
      const hasFiltered = spec.filtered !== null && spec.filtered !== undefined;
      const delta = hasFiltered ? compare(spec.base, spec.filtered) : "na";
      const value = hasFiltered ? spec.filtered : spec.base;
      const deltaText = hasFiltered && spec.base !== null && spec.base !== undefined
        ? `${directionLabel(delta)} ${((Number(spec.filtered) - Number(spec.base)) * 100).toFixed(1)}pp`
        : "—";
      const roundNo = Number(state.app?.round || 1);
      const sub = spec.sub || `基座 ${spec.format(spec.base)}${hasFiltered ? ` → 第${roundNo}轮 ${spec.format(spec.filtered)}` : ""}`;
      return `
        <div class="metric-card">
          <div class="metric-label">${escapeHtml(spec.label)}</div>
          <div class="metric-values">
            <span class="metric-value">${spec.format(value)}</span>
            <span class="metric-delta ${delta}">${deltaText}</span>
          </div>
          <div class="metric-sub">${escapeHtml(sub)}</div>
        </div>`;
    }).join("");

    const rows = [
      { label: "pass@1", base: base["pass@1"], random: random["pass@1"], filtered: filtered["pass@1"], kind: "rate" },
      { label: `pass@${k}`, base: base[passKKey], random: random[passKKey], filtered: filtered[passKKey], kind: "rate" },
      {
        label: coverKey || "cover",
        base: coverKey ? base[coverKey] : null,
        random: coverKey ? random[coverKey] : null,
        filtered: coverKey ? filtered[coverKey] : null,
        kind: "rate",
      },
      {
        label: `hard-frontier pass@${k}`,
        base: hard.prompts ? 0 : null,
        random: null,
        filtered: hard.prompts ? hard[`target_pass@${k}`] : null,
        kind: "rate",
      },
      { label: "retention", base: base.retention, random: random.retention, filtered: filtered.retention, kind: "rate" },
      { label: "yield", base: base.yield, random: random.yield, filtered: filtered.yield, kind: "rate" },
      { label: "熵", base: base.entropy, random: random.entropy, filtered: filtered.entropy, kind: "num" },
      { label: "parser failure", base: base.parser_failure, random: random.parser_failure, filtered: filtered.parser_failure, kind: "rate" },
      { label: "长度", base: base.length, random: random.length, filtered: filtered.length, kind: "num" },
    ];
    const formatCell = (value, kind) => {
      if (value === null || value === undefined) return "—";
      return kind === "rate" ? fmtPct(value) : fmtNum(value, 2);
    };
    tbody.innerHTML = rows.map((row) => {
      const direction = compare(row.base, row.filtered);
      let delta = "—";
      if (direction !== "na") {
        if (direction === "flat") {
          delta = "持平";
        } else {
          const diff = Number(row.filtered) - Number(row.base);
          delta = `${directionLabel(direction)} ${row.kind === "rate" ? `${(diff * 100).toFixed(1)}pp` : fmtNum(diff, 2)}`;
        }
      }
      return `
        <tr>
          <td>${escapeHtml(row.label)}</td>
          <td>${formatCell(row.base, row.kind)}</td>
          <td>${formatCell(row.random, row.kind)}</td>
          <td>${formatCell(row.filtered, row.kind)}</td>
          <td class="delta ${direction}">${escapeHtml(delta)}</td>
        </tr>`;
    }).join("");

    renderLossChart();
    renderFunnel();
  }

  function svgLineChart(series) {
    const valid = series.filter((item) => item.points.length);
    if (!valid.length) return '<div class="chart-empty">训练后显示</div>';
    const width = 620;
    const height = 190;
    const pad = { left: 44, right: 12, top: 18, bottom: 28 };
    const all = valid.flatMap((item) => item.points);
    const maxX = Math.max(...all.map((point) => Number(point.step) || 0), 1);
    const minX = Math.min(...all.map((point) => Number(point.step) || 0), 0);
    const ys = all.map((point) => Number(point.loss)).filter(Number.isFinite);
    if (!ys.length) return '<div class="chart-empty">训练后显示</div>';
    let minY = Math.min(...ys);
    let maxY = Math.max(...ys);
    if (maxY - minY < 0.01) maxY = minY + 0.01;
    const x = (value) => pad.left + ((value - minX) / Math.max(maxX - minX, 1)) * (width - pad.left - pad.right);
    const y = (value) => pad.top + (1 - (value - minY) / (maxY - minY)) * (height - pad.top - pad.bottom);
    const grid = [0, 0.5, 1].map((ratio) => {
      const value = minY + (maxY - minY) * (1 - ratio);
      const yPos = y(value);
      return `<line x1="${pad.left}" y1="${yPos.toFixed(1)}" x2="${width - pad.right}" y2="${yPos.toFixed(1)}" stroke="#2a3345" stroke-width="1" />
        <text x="${pad.left - 6}" y="${(yPos + 3).toFixed(1)}" text-anchor="end" font-family="monospace" font-size="9" fill="#8f9bb3">${value.toFixed(2)}</text>`;
    }).join("");
    const lines = valid.map((item) => {
      const points = item.points
        .map((point) => `${x(Number(point.step) || 0).toFixed(1)},${y(Number(point.loss)).toFixed(1)}`)
        .join(" ");
      return `<polyline points="${points}" fill="none" stroke="${item.color}" stroke-width="2" ${item.dashed ? 'stroke-dasharray="5 4"' : ""} />`;
    }).join("");
    const legend = valid.map((item, index) => {
      const xPos = width - pad.right - 100 + index * 86;
      return `<line x1="${xPos}" y1="12" x2="${xPos + 18}" y2="12" stroke="${item.color}" stroke-width="2" ${item.dashed ? 'stroke-dasharray="5 4"' : ""} />
        <text x="${xPos + 24}" y="15" font-family="monospace" font-size="9" fill="#8f9bb3">${escapeHtml(item.name)}</text>`;
    }).join("");
    const xLabels = [minX, maxX].map((value) => {
      const xPos = x(value);
      return `<text x="${xPos.toFixed(1)}" y="${height - 8}" text-anchor="middle" font-family="monospace" font-size="9" fill="#8f9bb3">${Math.round(value)}</text>`;
    }).join("");
    return `<svg viewBox="0 0 ${width} ${height}" role="img" aria-label="训练损失曲线">
      ${grid}
      ${lines}
      ${legend}
      ${xLabels}
    </svg>`;
  }

  function renderRoundCompare() {
    const app = state.app;
    if (!app) return;
    const rounds = app.rounds || [];
    const k = Number(app.config?.k || 8);
    const tbody = $("roundCompareTable").querySelector("tbody");
    $("roundPassKHeader").textContent = `pass@${k}`;
    $("roundCompareHint").textContent = rounds.length
      ? `已完成 ${rounds.length} / ${Number(app.max_rounds || app.config?.rounds || 2)} 轮`
      : "";
    const base = app.base?.test || rounds[0]?.metrics?.base || app.metrics?.test?.base;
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
        const controlLoss = (item.loss_control || []).length
          ? item.loss_control[item.loss_control.length - 1].loss
          : null;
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
    if (!rows.length) {
      tbody.innerHTML = '<tr><td colspan="9">完成第 1 轮评估后，这里会列出每一轮的采样、过滤和训练后指标。</td></tr>';
      return;
    }
    tbody.innerHTML = rows
      .map((cells) => `<tr>${cells.map((cell) => `<td>${escapeHtml(cell)}</td>`).join("")}</tr>`)
      .join("");
  }

  function renderLossChart() {
    const loss = state.app?.loss || [];
    const control = state.app?.loss_control || [];
    const series = [];
    if (loss.length) {
      series.push({
        name: "过滤式",
        color: "#5f85ff",
        points: loss,
      });
    }
    if (control.length) {
      series.push({
        name: "随机对照",
        color: "#a9c2ff",
        dashed: true,
        points: control,
      });
    }
    $("lossChart").innerHTML = svgLineChart(series);
    if (!loss.length) {
      $("lossSummary").textContent = "";
      return;
    }
    const lastLoss = loss[loss.length - 1]?.loss;
    const lastControl = control.length ? control[control.length - 1]?.loss : null;
    $("lossSummary").textContent =
      `final ${fmtNum(lastLoss, 3)}` +
      (lastControl !== null ? ` · 随机 ${fmtNum(lastControl, 3)}` : "") +
      ` · ${loss.length} 步`;
  }

  function renderFunnel() {
    const data = state.app?.data || {};
    const trainPrompts = Number(data.train_prompts || 0);
    if (!trainPrompts) {
      $("funnel").innerHTML = '<div class="chart-empty">运行验证后显示</div>';
      $("funnelSummary").textContent = "";
      return;
    }
    const k = Number(state.app.config.k || 0);
    const totalSamples = trainPrompts * k;
    const retention = Number(data.retention ?? 0);
    const accepted = Number(data.accepted ?? 0);
    const yieldRate = totalSamples ? accepted / totalSamples : 0;
    const rows = [
      { label: "训练题（题）", value: trainPrompts, ratio: 1 },
      { label: "有正确样本（题）", value: Math.round(trainPrompts * retention), ratio: retention },
      { label: "保留样本（条）", value: accepted, ratio: yieldRate },
    ];
    $("funnel").innerHTML = rows.map((row) => `
      <div class="funnel-row">
        <span>${escapeHtml(row.label)}</span>
        <span class="funnel-bar"><i style="width:${Math.max(0, Math.min(100, row.ratio * 100)).toFixed(1)}%"></i></span>
        <span class="funnel-value">${row.value}</span>
      </div>`).join("");
    $("funnelSummary").textContent = `retention ${fmtPct(retention)} · yield ${fmtPct(yieldRate)}`;
  }

  // -----------------------------------------------------------------------
  // samples
  // -----------------------------------------------------------------------

  function renderSamplesTabs() {
    const preferred = ["test_filtered", "test_base", "test_random", "train_base", "train_accepted", "train_random", "probe_base"];
    const available = [...(state.app?.available_files || [])].sort(
      (a, b) => preferred.indexOf(a.key) - preferred.indexOf(b.key),
    );
    const tabs = $("sampleTabs");
    if (!available.length) {
      tabs.innerHTML = "";
      state.samples.key = null;
      state.samples.data = null;
      renderSampleTable();
      return;
    }
    if (!available.length) {
      state.samples.key = null;
      state.samples.data = null;
      renderSampleTable();
      return;
    }
    if (!state.samples.userSelected) {
      state.samples.key = available[0].key;
      state.samples.page = 1;
      state.samples.loadedSig = null;
    } else if (!available.some((file) => file.key === state.samples.key)) {
      state.samples.key = available[0].key;
      state.samples.page = 1;
      state.samples.loadedSig = null;
    }
    tabs.innerHTML = available.map((file) => `
      <button type="button" class="tab ${file.key === state.samples.key ? "active" : ""}" data-key="${escapeHtml(file.key)}">
        ${escapeHtml(file.label)}
      </button>`).join("");
    tabs.querySelectorAll(".tab").forEach((button) => {
      button.addEventListener("click", () => {
        state.samples.key = button.dataset.key;
        state.samples.userSelected = true;
        state.samples.page = 1;
        state.samples.loadedSig = null;
        renderSamplesTabs();
        ensureSamples();
      });
    });
  }

  function ensureSamples() {
    if (!state.app) return;
    const available = state.app.available_files || [];
    if (!available.length) {
      renderSampleTable();
      return;
    }
    if (!available.length) {
      state.samples.key = null;
      state.samples.data = null;
      renderSampleTable();
      return;
    }
    if (!state.samples.userSelected) {
      state.samples.key = available[0].key;
      state.samples.page = 1;
      state.samples.loadedSig = null;
    } else if (!available.some((file) => file.key === state.samples.key)) {
      state.samples.key = available[0].key;
      state.samples.page = 1;
      state.samples.loadedSig = null;
    }
    const signature = `${state.app.run_id}|${state.samples.key}|${state.samples.page}|${state.samples.filter}`;
    if (state.samples.loadedSig === signature) return;
    if (state.samples.loading) {
      state.samples.pending = true;
      return;
    }
    loadSamples(signature);
  }

  async function loadSamples(signature) {
    state.samples.loading = true;
    state.samples.pending = false;
    try {
      const query = new URLSearchParams({
        key: state.samples.key,
        page: String(state.samples.page),
        filter: state.samples.filter,
        limit: "20",
      });
      const data = await api(`/api/samples?${query.toString()}`);
      state.samples.data = data;
      state.samples.loadedSig = signature;
      renderSampleTable();
    } catch (error) {
      state.samples.data = { rows: [], total: 0, page: 1, pages: 0, error: error.message };
      renderSampleTable();
    } finally {
      state.samples.loading = false;
      if (state.samples.pending) {
        state.samples.pending = false;
        ensureSamples();
      }
    }
  }

  function renderSampleTable() {
    const table = $("sampleTable");
    const empty = $("sampleEmpty");
    const data = state.samples.data;
    const rows = data?.rows || [];
    if (!rows.length) {
      table.style.display = "none";
      empty.style.display = "";
      empty.textContent = data?.error
        ? `读取样本失败：${data.error}`
        : data
          ? "当前筛选下没有样本。"
          : "运行探针或生成后，样本会出现在这里。";
      $("sampleCount").textContent = "";
      $("pageInfo").textContent = "";
      $("prevPage").disabled = true;
      $("nextPage").disabled = true;
      return;
    }
    table.style.display = "";
    empty.style.display = "none";
    const tbody = table.querySelector("tbody");
    tbody.innerHTML = rows.map((row) => {
      const correct = Boolean(row.correct);
      const badge = correct
        ? '<span class="badge correct">✓ 对</span>'
        : '<span class="badge wrong">✗ 错</span>';
      const answer = row.predicted === null || row.predicted === undefined ? "—" : row.predicted;
      const question = escapeHtml(row.question || "");
      const response = escapeHtml(row.response || "");
      return `
        <tr>
          <td>
            <div class="question-cell">${question}</div>
            <div class="micro">${escapeHtml(row.prompt_id || "")}</div>
          </td>
          <td>
            <details>
              <summary>展开回答（${Number(row.response_len) || 0} tokens）</summary>
              <pre>${response}</pre>
            </details>
          </td>
          <td>${escapeHtml(answer)}<div class="micro">参考 ${escapeHtml(row.reference ?? "—")}</div></td>
          <td>${badge}</td>
        </tr>`;
    }).join("");
    $("sampleCount").textContent = `${data.total || 0} 条`;
    $("pageInfo").textContent = `第 ${data.page || 1} / ${data.pages || 1} 页`;
    $("prevPage").disabled = (data.page || 1) <= 1;
    $("nextPage").disabled = (data.page || 1) >= (data.pages || 1);
  }

  // -----------------------------------------------------------------------
  // logs / predictions / steps
  // -----------------------------------------------------------------------

  function renderLogs() {
    const app = state.app;
    if (!app) return;
    $("runId").textContent = app.run_id ? `run ${app.run_id}` : "";
    const logs = app.job?.logs || [];
    $("logView").textContent = logs.length ? logs.join("\n") : "尚未运行。";
    if (app.job?.status === "running") {
      $("logView").scrollTop = $("logView").scrollHeight;
    }
    renderPredictionSummary();
  }

  function renderStepperState() {
    renderStepper();
  }

  async function savePredictions() {
    const pass1 = document.querySelector('input[name="pass1"]:checked')?.value;
    const passk = document.querySelector('input[name="passk"]:checked')?.value;
    const entropy = document.querySelector('input[name="entropy"]:checked')?.value;
    if (!pass1 || !passk || !entropy) {
      toast("先把三个方向的预测都选上。", "error");
      return;
    }
    const retention = Number($("predRetention").value);
    try {
      const response = await api("/api/predictions", {
        method: "POST",
        body: JSON.stringify({ pass1, passk, entropy, retention }),
      });
      state.predictEditable = false;
      applyState(response.state);
      toast("预测已记录。现在可以跑探针了。", "ok");
    } catch (error) {
      toast(error.message || "记录预测失败", "error");
    }
  }

  async function requestStep(step) {
    const response = await api(`/api/step/${step}`, { method: "POST" });
    return response;
  }

  async function waitForStep(step) {
    for (;;) {
      await new Promise((resolve) => window.setTimeout(resolve, 650));
      let next;
      try {
        next = await api("/api/state");
      } catch (_) {
        continue;
      }
      applyState(next);
      const status = state.app?.steps?.[step]?.status;
      if (status === "done") return true;
      if (status === "error") {
        toast(state.app.steps[step].error || `${STEP_LABEL[step]} 失败`, "error");
        return false;
      }
    }
  }

  async function handleRunCurrent() {
    if (!state.app) return;
    if (state.selected === "predict") {
      $("predictPanel").scrollIntoView({ behavior: "smooth", block: "start" });
      return;
    }
    if (state.app.job?.status === "running") {
      toast("已有任务在运行。", "error");
      return;
    }
    if (!state.app.predictions) {
      toast("先写下预测，再开始。（先猜 → 再看结果）", "error");
      $("predictPanel").scrollIntoView({ behavior: "smooth", block: "start" });
      return;
    }
    if (stepStatus(state.selected) === "done" || stepStatus(state.selected) === "blocked") {
      toast("这一步现在不可运行；重置实验后可重跑。", "error");
      return;
    }
    try {
      await requestStep(state.selected);
      state.selected = state.selected;
      renderStepper();
    } catch (error) {
      toast(error.message || "启动步骤失败", "error");
    }
  }

  async function startNextRound() {
    if (!state.app || state.nextRoundBusy || state.runAllBusy) return;
    if (state.app.job?.status === "running") {
      toast("本轮还在运行，先等它结束。", "error");
      return;
    }
    if (state.app.steps?.evaluate?.status !== "done") {
      toast("先完成本轮评估，再开始下一轮。", "error");
      return;
    }
    const round = Number(state.app.round || 1);
    const maxRounds = Number(state.app.max_rounds || state.app.config?.rounds || 2);
    if (round >= maxRounds) {
      toast("已达到训练轮数上限。", "error");
      return;
    }
    state.nextRoundBusy = true;
    renderStepper();
    try {
      const next = await api("/api/next-round", { method: "POST" });
      applyState(next);
      toast(`进入第 ${next.round} 轮：从 R${next.round - 1} 重新采样。`, "ok");
    } catch (error) {
      toast(error.message || "开始下一轮失败", "error");
    } finally {
      state.nextRoundBusy = false;
      renderStepper();
    }
  }

  async function runAll() {
    if (!state.app || state.app.job?.status === "running" || state.runAllBusy) return;
    if (!state.app.predictions) {
      toast("先写下预测，再自动跑。", "error");
      return;
    }
    state.runAllBusy = true;
    renderStepper();
    try {
      for (const step of SERVER_STEPS) {
        if (state.app?.steps?.[step]?.status === "done") continue;
        state.selected = step;
        renderStepper();
        await requestStep(step);
        const ok = await waitForStep(step);
        if (!ok) break;
      }
    } catch (error) {
      toast(error.message || "自动运行失败", "error");
    } finally {
      state.runAllBusy = false;
      renderStepper();
    }
  }

  // -----------------------------------------------------------------------
  // prompts / inference
  // -----------------------------------------------------------------------

  function renderPromptSelect() {
    const select = $("promptSelect");
    const prompts = state.promptList || [];
    const current = prompts.find((prompt) => prompt.id === state.currentPromptId);
    const custom = state.currentPromptId === null && $("inferPrompt").value.trim();

    const groups = { test: [], train: [], other: [] };
    for (const prompt of prompts) {
      if (prompt.split === "test") groups.test.push(prompt);
      else if (prompt.split === "train") groups.train.push(prompt);
      else groups.other.push(prompt);
    }
    let html = "";
    for (const [split, label] of [["test", "测试集"], ["train", "训练集"], ["other", "题目"]]) {
      if (!groups[split].length) continue;
      html += `<optgroup label="${label}">`;
      for (const prompt of groups[split]) {
        html += `<option value="${escapeHtml(prompt.id)}">${escapeHtml(shorten(prompt.question, 60))}</option>`;
      }
      html += "</optgroup>";
    }
    html += '<option value="__custom__">自定义题目</option>';
    select.innerHTML = html;

    if (current) {
      select.value = current.id;
      // Keep the input if it already matches; otherwise fill it.
      if ($("inferPrompt").value.trim() !== current.question) {
        selectPrompt(current);
      } else {
        state.currentReference = current.reference;
        $("inferReference").textContent = current.reference || "—";
      }
      return;
    }
    if (custom) {
      select.value = "__custom__";
      return;
    }
    const preferred = prompts.find((prompt) => prompt.split === "test") || prompts[0];
    if (preferred) {
      selectPrompt(preferred);
    } else {
      select.value = "__custom__";
      state.currentPromptId = null;
      state.currentReference = null;
      $("inferPrompt").value = "";
      $("inferReference").textContent = "—";
    }
  }

  function shorten(text, limit) {
    const value = String(text ?? "");
    return value.length > limit ? `${value.slice(0, limit - 1)}…` : value;
  }

  function selectPrompt(prompt) {
    state.currentPromptId = prompt.id;
    state.currentReference = prompt.reference ?? null;
    $("inferPrompt").value = prompt.question;
    $("inferReference").textContent = prompt.reference || "—";
    $("promptSelect").value = prompt.id;
    state.inferData = null;
    $("inferResults").innerHTML = "";
  }

  function ensurePrompts() {
    if (!state.app) return;
    const signature = `${state.app.run_id}|${state.app.mode}`;
    if (state.loadedPromptsFor === signature || state.promptLoading) return;
    state.promptLoading = true;
    api("/api/prompts")
      .then((data) => {
        state.promptList = data.prompts || [];
        state.promptSource = data.source || "demo";
        state.loadedPromptsFor = signature;
        renderPromptSelect();
      })
      .catch((error) => {
        console.warn("prompt list failed", error);
      })
      .finally(() => {
        state.promptLoading = false;
      });
  }

  function inferModelLabel(key) {
    if (key === "base") return "基座";
    if (key === "random") return "随机对照";
    const match = /^r(\d+)$/.exec(key);
    if (match) return `第 ${match[1]} 轮`;
    return key;
  }

  function renderInferModels() {
    const app = state.app;
    if (!app) return;
    const keys = ["base"];
    for (const key of Object.keys(app.checkpoints || {})) {
      if (/^r\d+$/.test(key)) keys.push(key);
    }
    keys.sort((a, b) => {
      if (a === "base") return -1;
      if (b === "base") return 1;
      return Number(a.slice(1)) - Number(b.slice(1));
    });
    const latest = [...keys].reverse().find((key) => key.startsWith("r"));
    const signature = keys.join(",");
    const container = $("inferModels");
    if (state.inferModelsSig !== signature) {
      state.inferModelsSig = signature;
      for (const key of keys) {
        if (!state.inferKnown.has(key)) {
          state.inferKnown.add(key);
          if (key === "base" || key === latest) state.inferSelection.add(key);
        }
      }
      for (const key of [...state.inferSelection]) {
        if (!keys.includes(key)) state.inferSelection.delete(key);
      }
      if (!state.inferSelection.size) state.inferSelection.add("base");
      container.innerHTML = keys.map((key) => `
        <label class="check">
          <input type="checkbox" name="inferModel" value="${escapeHtml(key)}" ${state.inferSelection.has(key) ? "checked" : ""}>
          ${escapeHtml(inferModelLabel(key))}
        </label>`).join("");
      container.querySelectorAll('input[name="inferModel"]').forEach((input) => {
        input.addEventListener("change", () => {
          if (input.checked) state.inferSelection.add(input.value);
          else state.inferSelection.delete(input.value);
        });
      });
    } else {
      container.querySelectorAll('input[name="inferModel"]').forEach((input) => {
        input.checked = state.inferSelection.has(input.value);
      });
    }
  }

  async function runInfer() {
    if (!state.app || state.inferBusy) return;
    const prompt = $("inferPrompt").value.trim();
    if (!prompt) {
      toast("先选一道题或输入题目。", "error");
      return;
    }
    const models = Array.from(
      document.querySelectorAll('#inferModels input[name="inferModel"]:checked'),
    ).map((input) => input.value);
    if (!models.length) {
      toast("至少勾选一个模型。", "error");
      return;
    }
    const k = Math.max(1, Math.min(8, Number($("inferK").value) || 1));
    const temperature = Number($("inferTemp").value);
    state.inferBusy = true;
    $("inferButton").disabled = true;
    $("inferButton").textContent = "生成中…";
    $("inferResults").innerHTML =
      '<div class="infer-empty">正在生成。真实模式需要加载模型，第一次会比较慢…</div>';
    try {
      const data = await api("/api/infer", {
        method: "POST",
        body: JSON.stringify({
          prompt,
          reference: state.currentReference,
          models,
          k,
          temperature: Number.isFinite(temperature) ? temperature : 0.8,
        }),
      });
      state.inferData = data;
      renderInferResults(data);
    } catch (error) {
      $("inferResults").innerHTML = `<div class="infer-note">推理失败：${escapeHtml(error.message || error)}</div>`;
    } finally {
      state.inferBusy = false;
      $("inferButton").disabled = false;
      $("inferButton").textContent = "生成";
    }
  }

  function renderInferResults(data) {
    const container = $("inferResults");
    if (!data) {
      container.innerHTML = '<div class="infer-empty">生成后在这里看基座与各轮模型的回答。</div>';
      return;
    }
    const results = data.results || [];
    const notes = [];
    if (data.demo) {
      notes.push("演示模式：以下是预置样本，不是本次真实推理结果。");
    }
    if (data.note) notes.push(data.note);
    if (!results.length) {
      container.innerHTML = notes.map((note) => `<div class="infer-note">${escapeHtml(note)}</div>`).join("");
      return;
    }
    const columns = results.map((result) => {
      const samples = result.samples || [];
      const judged = samples.some((sample) => sample.correct === true || sample.correct === false);
      const good = samples.filter((sample) => sample.correct === true).length;
      const meta = judged ? `${good} / ${samples.length} 正确` : `${samples.length} 条 · 未判分`;
      const sampleHtml = samples.map((sample, index) => {
        let badge = '<span class="badge neutral">未判分</span>';
        if (sample.correct === true) badge = '<span class="badge correct">✓ 对</span>';
        if (sample.correct === false) badge = '<span class="badge wrong">✗ 错</span>';
        const extra = [
          sample.predicted !== null && sample.predicted !== undefined ? `抽取 ${escapeHtml(sample.predicted)}` : null,
          sample.response_len !== undefined ? `${Number(sample.response_len)} tokens` : null,
          sample.entropy !== null && sample.entropy !== undefined ? `熵 ${fmtNum(sample.entropy, 2)}` : null,
        ].filter(Boolean).join(" · ");
        return `
          <div class="infer-sample">
            <div class="infer-sample-head">
              <strong>回答 ${index + 1}</strong>
              ${badge}
            </div>
            <div class="micro">${extra || "—"}</div>
            <pre>${escapeHtml(sample.response || "")}</pre>
          </div>`;
      }).join("");
      return `
        <div class="infer-column">
          <h3>${escapeHtml(inferModelLabel(result.model))}</h3>
          <div class="meta">${escapeHtml(meta)}${result.seconds ? ` · ${Number(result.seconds).toFixed(1)}s` : ""}</div>
          ${sampleHtml}
        </div>`;
    }).join("");
    const noteHtml = notes.map((note) => `<div class="infer-note">${escapeHtml(note)}</div>`).join("");
    container.innerHTML = noteHtml + columns;
  }

  // -----------------------------------------------------------------------
  // top-level actions
  // -----------------------------------------------------------------------

  async function toggleMode() {
    if (!state.app) return;
    const next = state.app.mode === "demo" ? "live" : "demo";
    const caps = state.app.capabilities || {};
    let message =
      next === "live"
        ? "切到真实训练会重置当前实验进度。需要 torch/transformers/datasets/peft 和 GPU；第一次训练会比较慢。继续？"
        : "切回演示模式会重置当前实验进度。继续？";
    if (next === "live" && !caps.live_ready) {
      const missing = ["torch", "transformers", "datasets", "peft"].filter((name) => !caps[name]);
      message = `真实训练还缺少：${missing.join(", ")}。安装 requirements-train.txt 后再试；现在仍要切换吗？`;
    }
    if (!window.confirm(message)) return;
    try {
      const nextState = await api("/api/mode", {
        method: "POST",
        body: JSON.stringify({ mode: next }),
      });
      applyState(nextState);
      toast(next === "live" ? "已切到真实训练" : "已切回演示模式", "ok");
    } catch (error) {
      toast(error.message || "切换模式失败", "error");
    }
  }

  async function resetExperiment() {
    if (!window.confirm("重置实验会清空当前样本、训练与评估结果。继续？")) return;
    try {
      const nextState = await api("/api/reset", { method: "POST" });
      applyState(nextState);
      toast("实验已重置", "ok");
    } catch (error) {
      toast(error.message || "重置失败", "error");
    }
  }

  async function downloadReport() {
    try {
      const text = await api("/api/report");
      const blob = new Blob([text], { type: "text/markdown;charset=utf-8" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = "t1-filtered-sft-report.md";
      document.body.append(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
      toast("报告已下载；请补上三条判断、一个失败和一条边界。", "ok");
    } catch (error) {
      toast(error.message || "下载报告失败", "error");
    }
  }

  function bindEvents() {
    $("modeButton").addEventListener("click", toggleMode);
    $("resetButton").addEventListener("click", resetExperiment);
    $("reportButton").addEventListener("click", downloadReport);
    $("savePredictions").addEventListener("click", savePredictions);
    $("predictionEdit").addEventListener("click", () => {
      state.predictEditable = true;
      renderPredictions();
    });
    $("predRetention").addEventListener("input", (event) => {
      $("predRetentionOut").textContent = `${event.target.value}%`;
    });
    $("applyConfigButton").addEventListener("click", applyConfig);
    $("runCurrentButton").addEventListener("click", handleRunCurrent);
    $("runAllButton").addEventListener("click", runAll);
    $("nextRoundButton").addEventListener("click", startNextRound);
    $("sampleFilter").addEventListener("change", (event) => {
      state.samples.filter = event.target.value;
      state.samples.page = 1;
      state.samples.loadedSig = null;
      ensureSamples();
    });
    $("prevPage").addEventListener("click", () => {
      state.samples.page = Math.max(1, state.samples.page - 1);
      state.samples.loadedSig = null;
      ensureSamples();
    });
    $("nextPage").addEventListener("click", () => {
      state.samples.page += 1;
      state.samples.loadedSig = null;
      ensureSamples();
    });
    $("promptSelect").addEventListener("change", (event) => {
      const value = event.target.value;
      if (value === "__custom__") {
        state.currentPromptId = null;
        state.currentReference = null;
        $("inferReference").textContent = "（自定义题目没有参考答案）";
        state.inferData = null;
        $("inferResults").innerHTML = "";
        $("inferPrompt").focus();
        return;
      }
      const prompt = state.promptList.find((item) => item.id === value);
      if (prompt) selectPrompt(prompt);
    });
    $("inferPrompt").addEventListener("input", () => {
      const current = state.promptList.find((item) => item.id === state.currentPromptId);
      if (!current || $("inferPrompt").value !== current.question) {
        state.currentPromptId = null;
        state.currentReference = null;
        $("promptSelect").value = "__custom__";
        $("inferReference").textContent = "（自定义题目没有参考答案）";
      }
    });
    $("inferButton").addEventListener("click", runInfer);
  }

  document.addEventListener("DOMContentLoaded", () => {
    buildConfigForms();
    bindEvents();
    $("sampleTable").style.display = "none";
    refresh();
  });
})();
