(() => {
  const TRIGGER_SELECTOR = "[data-source-dialog]";
  const UI = {
    "zh-CN": {
      title: "源素材与 scene.json",
      subtitle: "直接下载本次演示的源素材与场景脚本，无需跳转 GitHub；不含成片视频。",
      badge: "源素材",
      fileCount: (count) => `${count} 个文件`,
      approx: (size) => `约 ${size}`,
      zipNote: "浏览器内打包 zip",
      excludes: "不含 out/ 成片",
      colFile: "文件",
      colSize: "大小",
      colAction: "下载",
      download: "下载",
      downloadAria: (path) => `下载 ${path}`,
      downloadAll: (size) => `下载全部源素材 (.zip · 约 ${size})`,
      packing: (done, total) => `浏览器打包中 ${done}/${total}…`,
      zipError: "打包失败，请重试或使用 GitHub / Gitee 下载",
      github: "在 GitHub 查看",
      gitee: "在 Gitee 查看",
      close: "关闭",
      closeAria: "关闭弹窗",
      hint1: "保留原始本地",
      hint2: "（复现说明见仓库 README） · zip 在你的浏览器内生成，不上传服务器；成片视频 / 字幕 / 封面请用页面上的独立下载按钮。",
    },
    "en-US": {
      title: "Source assets & scene.json",
      subtitle: "Download the source assets and scene script directly — no GitHub redirect; final video not included.",
      badge: "Sources",
      fileCount: (count) => `${count} files`,
      approx: (size) => `~${size}`,
      zipNote: "client-side zip",
      excludes: "excl. out/",
      colFile: "File",
      colSize: "Size",
      colAction: "Download",
      download: "Download",
      downloadAria: (path) => `Download ${path}`,
      downloadAll: (size) => `Download all sources (.zip · ~${size})`,
      packing: (done, total) => `Zipping ${done}/${total}…`,
      zipError: "Failed to build zip — retry or use GitHub / Gitee",
      github: "View on GitHub",
      gitee: "View on Gitee",
      close: "Close",
      closeAria: "Close dialog",
      hint1: "keeps the original local",
      hint2: "(see repo README to reproduce) · Zip is built in your browser, not uploaded; use the page buttons for final video / subtitles / poster.",
    },
  };

  const ICONS = {
    file: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6"/><path d="M9 14h6"/><path d="M9 18h6"/></svg>',
    close: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M18 6 6 18M6 6l12 12"/></svg>',
    download: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v12"/><path d="m7 10 5 5 5-5"/><path d="M5 21h14"/></svg>',
    github: '<svg width="17" height="17" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><path d="M8 0C3.58 0 0 3.58 0 8a8 8 0 0 0 5.47 7.59c.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2 .37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82a7.42 7.42 0 0 1 2-.27c.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.01 8.01 0 0 0 16 8c0-4.42-3.58-8-8-8Z"/></svg>',
    link: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M10 13a5 5 0 0 0 7.07 0l2.83-2.83a5 5 0 0 0-7.07-7.07L11 4.93"/><path d="M14 11a5 5 0 0 0-7.07 0L4.12 13.83a5 5 0 0 0 7.07 7.07L13 19.07"/></svg>',
  };

  function formatBytes(bytes) {
    if (bytes >= 1000000) return `${(bytes / 1000000).toFixed(1)} MB`;
    if (bytes >= 1000) return `${(bytes / 1000).toFixed(1)} KB`;
    return `${bytes} B`;
  }

  function readJson(id) {
    const el = document.getElementById(id);
    if (!el) return null;
    try {
      return JSON.parse(el.textContent || "");
    } catch {
      return null;
    }
  }

  function findEmbedded(slug, locale) {
    const single = readJson("video-source-archive");
    if (single && single.slug === slug && single.locale === locale && single.archive) {
      return single.archive;
    }
    const catalog = readJson("videos-catalog-data");
    if (catalog && Array.isArray(catalog.videos)) {
      const video = catalog.videos.find((item) => item.slug === slug);
      if (video && video.sourceArchive && video.sourceArchive[locale]) {
        return video.sourceArchive[locale];
      }
    }
    return null;
  }

  async function fetchArchive(slug, locale) {
    const response = await fetch("/videos.json", { cache: "no-store" });
    if (!response.ok) return null;
    const catalog = await response.json();
    if (!catalog || !Array.isArray(catalog.videos)) return null;
    const video = catalog.videos.find((item) => item.slug === slug);
    return video && video.sourceArchive ? video.sourceArchive[locale] || null : null;
  }

  function node(tag, className, text) {
    const el = document.createElement(tag);
    if (className) el.className = className;
    if (text !== undefined) el.textContent = text;
    return el;
  }

  function icon(svg, className) {
    const el = document.createElement("span");
    el.className = className;
    el.setAttribute("aria-hidden", "true");
    el.innerHTML = svg;
    return el;
  }

  let dialog = null;
  let lastTrigger = null;

  function closeDialog() {
    if (!dialog) return;
    if (typeof dialog.close === "function" && dialog.open) dialog.close();
    else {
      dialog.removeAttribute("open");
      document.documentElement.style.overflow = "";
      if (lastTrigger && typeof lastTrigger.focus === "function") lastTrigger.focus();
      lastTrigger = null;
    }
  }

  function ensureDialog() {
    if (dialog) return dialog;
    dialog = document.createElement("dialog");
    dialog.className = "source-dialog";
    dialog.setAttribute("aria-labelledby", "source-dialog-title");
    dialog.addEventListener("click", (event) => {
      if (event.target === dialog) closeDialog();
    });
    dialog.addEventListener("close", () => {
      document.documentElement.style.overflow = "";
      if (lastTrigger && typeof lastTrigger.focus === "function") lastTrigger.focus();
      lastTrigger = null;
    });
    document.body.append(dialog);
    return dialog;
  }

  function renderDialog(target, archive, ui, slug, locale) {
    target.textContent = "";
    target.dataset.locale = locale;
    const files = Array.isArray(archive.files) ? archive.files : [];
    const totalBytes = Number(archive.totalBytes) || files.reduce((sum, file) => sum + (file.bytes || 0), 0);
    const zipName = archive.zipName || `${slug}-${locale}-source.zip`;
    const zipSize = formatBytes(totalBytes);

    const head = node("div", "sd-head");
    head.append(icon(ICONS.file, "sd-icon"));
    const titleWrap = node("div", "sd-title-wrap");
    const title = node("h2", "sd-title", ui.title);
    title.id = "source-dialog-title";
    titleWrap.append(title, node("p", "sd-subtitle", ui.subtitle));
    const closeTop = node("button", "sd-icon-btn");
    closeTop.type = "button";
    closeTop.setAttribute("aria-label", ui.closeAria);
    closeTop.dataset.sdClose = "";
    closeTop.append(icon(ICONS.close, "sd-icon-inline"));
    head.append(titleWrap, closeTop);

    const summary = node("div", "sd-summary");
    summary.append(node("span", "sd-pill", ui.badge));
    summary.append(node("span", "", ui.fileCount(files.length)));
    summary.append(node("span", "sd-dot", ui.approx(formatBytes(totalBytes))));
    summary.append(node("span", "sd-dot", ui.zipNote));
    summary.append(node("span", "sd-dot", ui.excludes));

    const body = node("div", "sd-body");
    const table = node("table", "sd-table");
    const thead = document.createElement("thead");
    const headRow = document.createElement("tr");
    headRow.append(node("th", "", ui.colFile), node("th", "", ui.colSize), node("th", "sd-col-action", ui.colAction));
    thead.append(headRow);
    const tbody = document.createElement("tbody");
    for (const file of files) {
      const row = document.createElement("tr");
      const pathCell = node("td", "sd-path");
      const path = String(file.path || "");
      const slash = path.lastIndexOf("/");
      if (slash >= 0) pathCell.append(node("span", "sd-dir", path.slice(0, slash + 1)));
      pathCell.append(node("span", "sd-name", slash >= 0 ? path.slice(slash + 1) : path));
      const sizeCell = node("td", "sd-size", formatBytes(file.bytes || 0));
      const actionCell = node("td", "sd-action");
      const link = node("a", "sd-download");
      link.href = file.url;
      link.download = path.split("/").pop() || path;
      link.setAttribute("aria-label", ui.downloadAria(path));
      link.append(icon(ICONS.download, "sd-icon-inline"), node("span", "", ui.download));
      actionCell.append(link);
      row.append(pathCell, sizeCell, actionCell);
      tbody.append(row);
    }
    table.append(thead, tbody);
    body.append(table);

    const foot = node("div", "sd-foot");
    const actions = node("div", "sd-actions");
    const zipButton = node("button", "sd-btn sd-btn-primary");
    zipButton.type = "button";
    zipButton.dataset.sdZip = "";
    const zipLabel = node("span", "", ui.downloadAll(zipSize));
    zipButton.append(icon(ICONS.download, "sd-icon-inline"), zipLabel);
    let packing = false;
    zipButton.addEventListener("click", async () => {
      if (packing) return;
      const zipper = globalThis.AitiSourceZip;
      if (!zipper) {
        zipLabel.textContent = ui.zipError;
        return;
      }
      packing = true;
      zipButton.disabled = true;
      zipButton.setAttribute("aria-busy", "true");
      zipLabel.textContent = ui.packing(0, files.length);
      try {
        const blob = await zipper.createZipFromFiles(files, {
          onProgress: (done, total) => {
            zipLabel.textContent = ui.packing(done, total);
          },
        });
        zipper.saveBlob(blob, zipName);
        zipLabel.textContent = ui.downloadAll(zipSize);
      } catch (error) {
        console.error("[source-dialog] zip failed:", error);
        zipLabel.textContent = ui.zipError;
      } finally {
        packing = false;
        zipButton.disabled = false;
        zipButton.removeAttribute("aria-busy");
      }
    });
    const githubLink = node("a", "sd-btn sd-btn-secondary");
    githubLink.href = archive.github;
    githubLink.target = "_blank";
    githubLink.rel = "noopener";
    githubLink.append(icon(ICONS.github, "sd-icon-inline"), node("span", "", ui.github));
    const giteeLink = node("a", "sd-btn sd-btn-secondary");
    giteeLink.href = archive.gitee;
    giteeLink.target = "_blank";
    giteeLink.rel = "noopener";
    giteeLink.append(icon(ICONS.link, "sd-icon-inline"), node("span", "", ui.gitee));
    const spacer = node("span", "sd-spacer");
    const closeBottom = node("button", "sd-btn sd-btn-ghost", ui.close);
    closeBottom.type = "button";
    closeBottom.dataset.sdClose = "";
    actions.append(zipButton, githubLink, giteeLink, spacer, closeBottom);

    const hint = node("p", "sd-hint");
    hint.append(node("code", "sd-code", "scene.json"), ` ${ui.hint1} `, node("code", "sd-code", "target.url"), ` ${ui.hint2}`);
    foot.append(actions, hint);

    target.append(head, summary, body, foot);
    for (const button of target.querySelectorAll("[data-sd-close]")) {
      button.addEventListener("click", closeDialog);
    }
  }

  async function openDialog(trigger) {
    const slug = trigger.dataset.slug || "";
    const locale = trigger.dataset.locale || document.documentElement.lang || "zh-CN";
    const ui = UI[locale] || UI["en-US"];
    let archive = findEmbedded(slug, locale);
    if (!archive) {
      try {
        archive = await fetchArchive(slug, locale);
      } catch {
        archive = null;
      }
    }
    if (!archive) return false;
    if (dialog && dialog.open) dialog.close();
    lastTrigger = trigger;
    const target = ensureDialog();
    renderDialog(target, archive, ui, slug, locale);
    document.documentElement.style.overflow = "hidden";
    if (typeof target.showModal === "function") target.showModal();
    else target.setAttribute("open", "");
    const closeButton = target.querySelector("[data-sd-close]");
    if (closeButton) closeButton.focus();
    return true;
  }

  document.addEventListener("click", (event) => {
    const trigger = event.target && event.target.closest ? event.target.closest(TRIGGER_SELECTOR) : null;
    if (!trigger) return;
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) {
      return;
    }
    event.preventDefault();
    openDialog(trigger).then((opened) => {
      if (!opened) window.location.href = trigger.href;
    });
  });

  async function autoOpenFromLocation() {
    const params = new URLSearchParams(window.location.search);
    if (params.get("source") !== "1" && window.location.hash !== "#source") return;
    const trigger = document.querySelector(TRIGGER_SELECTOR);
    if (trigger) await openDialog(trigger);
  }
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", () => { autoOpenFromLocation(); }, { once: true });
  } else {
    autoOpenFromLocation();
  }
})();
