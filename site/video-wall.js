(() => {
  const root = document.getElementById("video-wall");
  if (!root) return;

  const locale = root.dataset.locale || "zh-CN";
  const UI = {
    "zh-CN": {
      placeholder: "搜索标题 / 简介 / 标签…",
      searchAria: "搜索视频",
      all: "全部",
      moreTags: "更多",
      lessTags: "收起",
      resultCount: (shown, total) => `${shown} / ${total} 个视频`,
      source: "源素材与 scene.json",
      demo: "在线互动演示",
      duration: (value) => `时长 ${value}`,
      empty: "没有找到匹配的视频",
      clear: "清除筛选",
      loadError: "视频列表加载失败",
      dataSource: "数据源",
    },
    "en-US": {
      placeholder: "Search titles / summaries / tags…",
      searchAria: "Search videos",
      all: "All",
      moreTags: "Show more",
      lessTags: "Show less",
      resultCount: (shown, total) => `${shown} / ${total} videos`,
      source: "Source assets & scene.json",
      demo: "Interactive demo",
      duration: (value) => `Duration ${value}`,
      empty: "No matching videos",
      clear: "Clear filters",
      loadError: "Failed to load the video catalog",
      dataSource: "Data source",
    },
  };
  const ui = UI[locale] || UI["en-US"];

  const controls = document.getElementById("wall-controls");
  const grid = document.getElementById("wall-grid");
  if (!controls || !grid) return;

  const params = new URLSearchParams(location.search);
  const state = {
    query: params.get("q") || "",
    tag: params.get("tag") || "all",
  };

  let videos = [];
  let allTags = [];
  let searchInput = null;
  let countNode = null;
  let clearButton = null;
  let chipButtons = new Map();
  let chipsWrap = null;
  let chipsToggle = null;
  let chipsToggleLabel = null;
  let chipsExpanded = false;

  function formatDuration(ms) {
    return `${(ms / 1000).toFixed(1)}s`;
  }

  function syncUrl() {
    const next = new URLSearchParams(location.search);
    const query = state.query.trim();
    if (query) next.set("q", query);
    else next.delete("q");
    if (state.tag !== "all") next.set("tag", state.tag);
    else next.delete("tag");
    const qs = next.toString();
    history.replaceState(null, "", `${location.pathname}${qs ? `?${qs}` : ""}${location.hash}`);
  }

  function readEmbeddedCatalog() {
    const el = document.getElementById("videos-catalog-data");
    if (!el) return null;
    try {
      const parsed = JSON.parse(el.textContent || "");
      return parsed && Array.isArray(parsed.videos) ? parsed : null;
    } catch {
      return null;
    }
  }

  async function loadCatalog() {
    const embedded = readEmbeddedCatalog();
    if (embedded) return embedded;
    const response = await fetch("/videos.json", { cache: "no-store" });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const parsed = await response.json();
    if (!parsed || !Array.isArray(parsed.videos)) throw new Error("invalid catalog");
    return parsed;
  }

  function makeChip(label, value, count) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "wall-chip";
    button.dataset.value = value;
    button.setAttribute("aria-pressed", value === state.tag ? "true" : "false");
    const text = document.createElement("span");
    text.textContent = label;
    button.append(text);
    const badge = document.createElement("span");
    badge.className = "wall-chip-n";
    badge.textContent = String(count);
    button.append(badge);
    return button;
  }

  // Fallback only: used when the page was rendered without the pre-rendered controls.
  function buildControlsFallback() {
    controls.textContent = "";
    const toolbar = document.createElement("div");
    toolbar.className = "wall-toolbar";
    const input = document.createElement("input");
    input.className = "wall-search";
    input.id = "wall-search";
    input.type = "search";
    input.value = state.query;
    input.placeholder = ui.placeholder;
    input.setAttribute("aria-label", ui.searchAria);
    input.autocomplete = "off";
    toolbar.append(input);

    const chipsBlock = document.createElement("div");
    chipsBlock.className = "wall-chips-block";
    const wrap = document.createElement("div");
    wrap.className = "wall-chips-wrap";
    wrap.id = "wall-chips-wrap";
    wrap.dataset.collapsed = "true";
    const chips = document.createElement("div");
    chips.className = "wall-chips";
    chips.id = "wall-chips";
    chips.append(makeChip(ui.all, "all", videos.length));
    for (const [tag, count] of allTags) chips.append(makeChip(`#${tag}`, tag, count));
    wrap.append(chips);
    const toggle = document.createElement("button");
    toggle.type = "button";
    toggle.className = "wall-chips-toggle";
    toggle.id = "wall-chips-toggle";
    toggle.setAttribute("aria-expanded", "false");
    toggle.setAttribute("aria-controls", "wall-chips");
    const toggleLabel = document.createElement("span");
    toggleLabel.className = "wall-chips-toggle-label";
    toggleLabel.textContent = ui.moreTags;
    const toggleIcon = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    toggleIcon.setAttribute("viewBox", "0 0 16 16");
    toggleIcon.setAttribute("aria-hidden", "true");
    const togglePath = document.createElementNS("http://www.w3.org/2000/svg", "path");
    togglePath.setAttribute("d", "M4 6l4 4 4-4");
    togglePath.setAttribute("fill", "none");
    togglePath.setAttribute("stroke", "currentColor");
    togglePath.setAttribute("stroke-width", "1.6");
    togglePath.setAttribute("stroke-linecap", "round");
    togglePath.setAttribute("stroke-linejoin", "round");
    toggleIcon.append(togglePath);
    toggle.append(toggleLabel, toggleIcon);
    chipsBlock.append(wrap, toggle);

    const meta = document.createElement("div");
    meta.className = "wall-meta";
    const count = document.createElement("span");
    count.className = "wall-count";
    count.id = "wall-count";
    const clear = document.createElement("button");
    clear.type = "button";
    clear.className = "wall-clear";
    clear.id = "wall-clear";
    clear.textContent = ui.clear;
    clear.hidden = true;
    const source = document.createElement("span");
    source.className = "wall-source";
    source.append(`${ui.dataSource}: `);
    const link = document.createElement("a");
    link.href = "/videos.json";
    link.target = "_blank";
    link.rel = "noopener";
    link.textContent = "/videos.json";
    source.append(link);
    meta.append(count, clear, source);

    controls.append(toolbar, chipsBlock, meta);
  }

  function chipContainer() {
    return document.getElementById("wall-chips") || controls.querySelector(".wall-chips");
  }

  function readControls() {
    searchInput = document.getElementById("wall-search") || controls.querySelector(".wall-search");
    countNode = document.getElementById("wall-count") || controls.querySelector(".wall-count");
    clearButton = document.getElementById("wall-clear") || controls.querySelector(".wall-clear");
    chipsWrap = document.getElementById("wall-chips-wrap") || controls.querySelector(".wall-chips-wrap");
    chipsToggle = document.getElementById("wall-chips-toggle") || controls.querySelector(".wall-chips-toggle");
    chipsToggleLabel = chipsToggle ? chipsToggle.querySelector(".wall-chips-toggle-label") : null;
    chipButtons = new Map();
    const chips = chipContainer();
    if (chips) {
      for (const button of chips.querySelectorAll(".wall-chip")) {
        const value = button.dataset.value;
        if (value !== undefined) chipButtons.set(value, button);
      }
    }
    return Boolean(searchInput && countNode && clearButton && chipButtons.size > 0);
  }

  function clearFilters() {
    state.query = "";
    state.tag = "all";
    if (searchInput) searchInput.value = "";
    syncUrl();
    render();
  }

  function bindChip(button) {
    button.addEventListener("click", () => {
      const value = button.dataset.value;
      if (value === undefined) return;
      state.tag = value;
      syncUrl();
      render();
    });
  }

  function measureChipRows(chips) {
    const buttons = [...chips.querySelectorAll(".wall-chip")];
    if (buttons.length === 0) return { rowCount: 0, collapsedHeight: null };
    const baseTop = chips.getBoundingClientRect().top;
    const rows = new Map();
    for (const button of buttons) {
      const rect = button.getBoundingClientRect();
      const top = Math.round(rect.top - baseTop);
      const bottom = rows.get(top);
      if (bottom === undefined || rect.bottom > bottom) rows.set(top, rect.bottom);
    }
    const tops = [...rows.keys()].sort((a, b) => a - b);
    const collapsedHeight = tops.length > 3 ? Math.ceil(rows.get(tops[2]) - baseTop) : null;
    return { rowCount: tops.length, collapsedHeight };
  }

  function updateChipsToggle() {
    const chips = chipContainer();
    if (!chips || !chipsWrap || !chipsToggle) return;
    const { rowCount, collapsedHeight } = measureChipRows(chips);
    const overflowing = rowCount > 3 && collapsedHeight !== null;
    if (!overflowing) {
      chipsExpanded = false;
      chipsWrap.dataset.collapsed = "false";
      chips.style.removeProperty("--wall-chips-collapsed-height");
      chipsToggle.hidden = true;
      chipsToggle.setAttribute("aria-expanded", "true");
      if (chipsToggleLabel) chipsToggleLabel.textContent = ui.lessTags;
      return;
    }
    chips.style.setProperty("--wall-chips-collapsed-height", `${collapsedHeight}px`);
    chipsToggle.hidden = false;
    const collapsed = !chipsExpanded;
    chipsWrap.dataset.collapsed = collapsed ? "true" : "false";
    chipsToggle.setAttribute("aria-expanded", String(!collapsed));
    if (chipsToggleLabel) chipsToggleLabel.textContent = collapsed ? ui.moreTags : ui.lessTags;
  }

  function bindChipsToggle() {
    if (!chipsToggle) return;
    chipsToggle.addEventListener("click", () => {
      chipsExpanded = !chipsExpanded;
      updateChipsToggle();
    });
  }

  function bindControls() {
    searchInput.addEventListener("input", () => {
      state.query = searchInput.value;
      syncUrl();
      render();
    });
    clearButton.addEventListener("click", clearFilters);
    for (const button of chipButtons.values()) bindChip(button);
    bindChipsToggle();
    window.addEventListener("resize", updateChipsToggle);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(updateChipsToggle);
  }

  function syncChips() {
    const counts = new Map();
    for (const video of videos) {
      for (const tag of video.tags || []) counts.set(tag, (counts.get(tag) || 0) + 1);
    }
    allTags = [...counts.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
    const chips = chipContainer();
    if (!chips) return;

    const allButton = chipButtons.get("all") || chips.querySelector('.wall-chip[data-value="all"]');
    if (allButton) {
      const badge = allButton.querySelector(".wall-chip-n");
      if (badge) badge.textContent = String(videos.length);
      const label = allButton.querySelector("span");
      if (label && label !== badge) label.textContent = ui.all;
    }

    for (const [tag] of allTags) {
      if (!chipButtons.has(tag)) {
        const button = makeChip(`#${tag}`, tag, counts.get(tag) || 0);
        chips.append(button);
        chipButtons.set(tag, button);
      }
      const button = chipButtons.get(tag);
      const badge = button.querySelector(".wall-chip-n");
      if (badge) badge.textContent = String(counts.get(tag) || 0);
    }
    updateChipsToggle();
  }

  function renderCard(video) {
    const pageUrl = video.pages[locale];
    const posterUrl = video.posters[locale];
    const title = video.titles[locale];

    const card = document.createElement("article");
    card.className = "video-card";

    const thumb = document.createElement("a");
    thumb.className = "thumb";
    thumb.href = pageUrl;
    thumb.setAttribute("aria-label", title);
    const img = document.createElement("img");
    img.src = posterUrl;
    img.alt = title;
    img.loading = "lazy";
    img.width = 1280;
    img.height = 720;
    thumb.append(img);

    const body = document.createElement("div");
    body.className = "video-card-body";

    const heading = document.createElement("h2");
    const titleLink = document.createElement("a");
    titleLink.href = pageUrl;
    titleLink.textContent = title;
    heading.append(titleLink);

    const summary = document.createElement("p");
    summary.textContent = video.summaries[locale];

    body.append(heading, summary);

    if (Array.isArray(video.tags) && video.tags.length > 0) {
      const tags = document.createElement("div");
      tags.className = "video-tags";
      for (const tag of video.tags) {
        const item = document.createElement("span");
        item.className = "video-tag";
        item.textContent = `#${tag}`;
        tags.append(item);
      }
      body.append(tags);
    }

    const meta = document.createElement("div");
    meta.className = "video-meta";
    const duration = document.createElement("span");
    duration.textContent = ui.duration(formatDuration(video.durationMs[locale]));
    const demoUrl = video.demo && video.demo[locale];
    let demoDot = null;
    if (demoUrl) {
      demoDot = document.createElement("span");
      demoDot.className = "meta-dot";
      const demoLink = document.createElement("a");
      demoLink.href = demoUrl;
      demoLink.target = "_blank";
      demoLink.rel = "noopener";
      demoLink.textContent = (video.demoLabels && video.demoLabels[locale]) || ui.demo;
      demoDot.append(demoLink);
    }
    const sourceDot = document.createElement("span");
    sourceDot.className = "meta-dot";
    const sourceLink = document.createElement("a");
    const archive = video.sourceArchive && video.sourceArchive[locale];
    if (archive) {
      sourceLink.href = archive.github || video.sources[locale];
      sourceLink.target = "_blank";
      sourceLink.rel = "noopener";
      sourceLink.dataset.sourceDialog = "";
      sourceLink.dataset.slug = video.slug;
      sourceLink.dataset.locale = locale;
    } else {
      sourceLink.href = video.sources[locale];
      sourceLink.target = "_blank";
      sourceLink.rel = "noopener";
    }
    sourceLink.textContent = ui.source;
    sourceDot.append(sourceLink);
    if (demoDot) meta.append(duration, demoDot, sourceDot);
    else meta.append(duration, sourceDot);
    body.append(meta);

    card.append(thumb, body);
    return card;
  }

  function matchesQuery(video, rawQuery) {
    const terms = rawQuery.toLowerCase().split(/\s+/).filter(Boolean);
    if (terms.length === 0) return true;
    const haystack = [
      video.titles[locale],
      video.summaries[locale],
      video.slug,
      ...(Array.isArray(video.tags) ? video.tags : []),
    ]
      .join(" ")
      .toLowerCase();
    return terms.every((term) => haystack.includes(term));
  }

  function filteredVideos() {
    return videos.filter((video) => {
      if (state.tag !== "all" && !(video.tags || []).includes(state.tag)) return false;
      return matchesQuery(video, state.query.trim());
    });
  }

  function updateStatus(shown) {
    const filtered = Boolean(state.query.trim()) || state.tag !== "all";
    if (countNode) countNode.textContent = ui.resultCount(shown, videos.length);
    if (clearButton) clearButton.hidden = !filtered;
    for (const [value, button] of chipButtons) {
      button.setAttribute("aria-pressed", value === state.tag ? "true" : "false");
    }
  }

  function render() {
    const visible = filteredVideos();
    grid.textContent = "";
    for (const video of visible) grid.append(renderCard(video));

    if (visible.length === 0) {
      const empty = document.createElement("div");
      empty.className = "wall-empty";
      const message = document.createElement("p");
      message.textContent = ui.empty;
      const reset = document.createElement("button");
      reset.type = "button";
      reset.className = "wall-clear";
      reset.textContent = ui.clear;
      reset.addEventListener("click", clearFilters);
      empty.append(message, reset);
      grid.append(empty);
    }

    updateStatus(visible.length);
  }

  function showError(message) {
    controls.textContent = "";
    const error = document.createElement("p");
    error.className = "wall-error";
    error.textContent = `${ui.loadError}: ${message}`;
    controls.append(error);
  }

  async function start() {
    try {
      const catalog = await loadCatalog();
      videos = catalog.videos
        .filter((video) => Array.isArray(video.languages) && video.languages.includes(locale))
        .sort((a, b) => (a.order ?? 999) - (b.order ?? 999) || a.slug.localeCompare(b.slug));
      const counts = new Map();
      for (const video of videos) {
        for (const tag of video.tags || []) counts.set(tag, (counts.get(tag) || 0) + 1);
      }
      allTags = [...counts.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
      if (state.tag !== "all" && !counts.has(state.tag)) state.tag = "all";

      if (!readControls()) {
        buildControlsFallback();
        readControls();
      }
      if (searchInput) searchInput.value = state.query;
      syncChips();
      bindControls();

      const filtered = Boolean(state.query.trim()) || state.tag !== "all";
      if (filtered) render();
      else updateStatus(videos.length);
    } catch (error) {
      showError(error instanceof Error ? error.message : String(error));
    }
  }

  start();
})();
