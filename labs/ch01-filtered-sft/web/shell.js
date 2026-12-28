(() => {
  const tabsEl = document.getElementById("codeTabs");
  const pathEl = document.getElementById("codePath");
  const noteEl = document.getElementById("codeNote");
  const viewEl = document.getElementById("codeView");
  if (!tabsEl || !pathEl || !noteEl || !viewEl) return;

  let files = [];

  document.addEventListener("keydown", (event) => {
    if (event.key !== "Escape" || window.parent === window) return;
    window.parent.postMessage({ type: "rlw-t1-close" }, "*");
  });
  window.addEventListener("message", (event) => {
    if (event.data && event.data.type === "rlw-t1-close" && window.parent !== window) {
      window.parent.postMessage({ type: "rlw-t1-close" }, "*");
    }
  });

  function renderCode(content) {
    viewEl.textContent = "";
    const lines = String(content || "").replace(/\r\n/g, "\n").split("\n");
    const fragment = document.createDocumentFragment();
    for (let index = 0; index < lines.length; index += 1) {
      const row = document.createElement("div");
      row.className = "code-line";
      const number = document.createElement("span");
      number.className = "ln";
      number.textContent = String(index + 1);
      const code = document.createElement("code");
      code.textContent = lines[index] || " ";
      row.append(number, code);
      fragment.append(row);
    }
    viewEl.append(fragment);
  }

  function show(id) {
    const file = files.find((item) => item.id === id);
    if (!file) return;
    for (const tab of tabsEl.querySelectorAll(".code-tab")) {
      const selected = tab.dataset.codeId === id;
      tab.setAttribute("aria-selected", String(selected));
      tab.tabIndex = selected ? 0 : -1;
    }
    pathEl.textContent = file.path;
    noteEl.textContent = file.note || "";
    viewEl.setAttribute("aria-label", `${file.step} ${file.path}`);
    renderCode(file.content);
    viewEl.scrollTop = 0;
    viewEl.scrollLeft = 0;
  }

  function bindKeys(tab) {
    tab.addEventListener("keydown", (event) => {
      if (!["ArrowRight", "ArrowLeft", "Home", "End"].includes(event.key)) return;
      event.preventDefault();
      const tabs = [...tabsEl.querySelectorAll(".code-tab")];
      const index = tabs.indexOf(tab);
      let next = index;
      if (event.key === "ArrowRight") next = (index + 1) % tabs.length;
      if (event.key === "ArrowLeft") next = (index - 1 + tabs.length) % tabs.length;
      if (event.key === "Home") next = 0;
      if (event.key === "End") next = tabs.length - 1;
      const target = tabs[next];
      if (!target) return;
      target.focus();
      show(target.dataset.codeId);
    });
  }

  function renderTabs() {
    tabsEl.textContent = "";
    for (const file of files) {
      const tab = document.createElement("button");
      tab.type = "button";
      tab.className = "code-tab";
      tab.dataset.codeId = file.id;
      tab.setAttribute("role", "tab");
      tab.setAttribute("aria-controls", "codeView");
      tab.setAttribute("aria-selected", "false");
      tab.tabIndex = -1;
      const step = document.createElement("span");
      step.textContent = file.step;
      const name = document.createElement("span");
      name.className = "tab-file";
      name.textContent = file.file;
      tab.append(step, name);
      tab.addEventListener("click", () => show(file.id));
      bindKeys(tab);
      tabsEl.append(tab);
    }
  }

  async function init() {
    try {
      const response = await fetch("/api/code", { headers: { accept: "application/json" } });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const data = await response.json();
      files = Array.isArray(data.files) ? data.files : [];
      if (!files.length) throw new Error("没有可显示的代码文件");
      renderTabs();
      show(files[0].id);
    } catch (error) {
      tabsEl.textContent = "";
      pathEl.textContent = "代码未能加载";
      noteEl.textContent = String(error && error.message ? error.message : error);
      viewEl.textContent = "";
      const message = document.createElement("div");
      message.className = "code-message";
      message.textContent = "无法读取 /api/code。请确认训练台从 labs/ch01-filtered-sft 启动，然后刷新此视窗。";
      viewEl.append(message);
    }
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init, { once: true });
  else init();
})();
