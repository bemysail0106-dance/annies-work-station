(() => {
  "use strict";
  const STORAGE_KEY = "annies-work-station-v1";
  const STAGES = ["Planning", "In Progress", "Review", "Completed"];
  const MODULES = [
    { id: "planning", name: "Creative Planning", subtitle: "Tasks, topics, calendar & collaborations", color: "var(--planning)", symbol: "P" },
    { id: "tools", name: "Creative Tools", subtitle: "A considered collection of useful resources", color: "var(--tools)", symbol: "T" },
    { id: "skills", name: "Creative Skills", subtitle: "Reusable prompts for your creative process", color: "var(--skills)", symbol: "S" },
    { id: "assets", name: "Project Assets", subtitle: "References, prompts, and project notes", color: "var(--assets)", symbol: "A" },
    { id: "works", name: "Project Works", subtitle: "Finished pieces, ready to experience", color: "var(--works)", symbol: "W" },
    { id: "reviews", name: "Retrospectives", subtitle: "Notice what worked and carry it forward", color: "var(--reviews)", symbol: "R" }
  ];
  const DATA_ARRAYS = ["projects", "tasks", "topics", "calendar", "deals", "tools", "skills", "assets", "works", "reviews", "inspirations"];
  const $ = selector => document.querySelector(selector);
  const $$ = selector => [...document.querySelectorAll(selector)];
  const e = value => String(value ?? "").replace(/[&<>'"]/g, char => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", "'": "&#39;", '"': "&quot;" }[char]));
  const pad = value => String(value).padStart(2, "0");
  const dateKey = date => `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
  const parseDate = key => { const [year, month, day] = String(key).split("-").map(Number); return new Date(year, month - 1, day); };
  const addDays = (key, amount) => { const date = parseDate(key); date.setDate(date.getDate() + amount); return dateKey(date); };
  const startOfWeek = key => { const date = parseDate(key); date.setDate(date.getDate() - (date.getDay() + 6) % 7); return dateKey(date); };
  const formatDate = (key, options = { month: "short", day: "numeric", year: "numeric" }) => parseDate(key).toLocaleDateString("en-US", options);
  const uid = prefix => `${prefix}-${globalThis.crypto?.randomUUID?.() || `${Date.now()}-${Math.random().toString(16).slice(2)}`}`;
  const safeUrl = value => { if (!value) return ""; try { const url = new URL(value); return ["http:", "https:"].includes(url.protocol) ? url.href : ""; } catch { return ""; } };
  const truncate = (value, length = 80) => String(value || "").length > length ? `${String(value).slice(0, length - 1)}…` : String(value || "");
  let todayKey = dateKey(new Date());
  let recoveredStorage = false;
  let pendingConfirm = null;
  let pendingImport = null;
  let searchTimer = null;
  let cleanupHome = null;
  let homeIntroPlayed = false;
  const ASSETS = "assets/dog-workbench";

  function validData(value) { return value && value.schemaVersion === 1 && DATA_ARRAYS.every(key => Array.isArray(value[key])) && value.projects.length > 0; }
  function loadData() {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return window.CreativeDemo.create();
    try {
      const parsed = JSON.parse(raw);
      if (!validData(parsed)) throw new Error("Unsupported workspace data");
      if (!parsed.projects.some(project => project.id === parsed.currentProjectId)) parsed.currentProjectId = parsed.projects[0].id;
      return parsed;
    } catch {
      try { localStorage.setItem(`${STORAGE_KEY}-recovery-${Date.now()}`, raw); recoveredStorage = true; } catch { }
      return window.CreativeDemo.create();
    }
  }
  let data = loadData();
  const ui = { module: "home", planningTab: "tasks", toolGroup: "Inspiration Sites", taskTab: "open", taskPage: 1, pages: {}, search: "", category: "All", favoritesOnly: false, selectedDate: todayKey, timelineRange: "week", timelineAnchor: todayKey, calendarMonth: todayKey.slice(0, 7), previewWorkId: null, previewExpanded: false, highlightId: null };
  function save() {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(data)); const badge = $(".local-badge"); if (badge) badge.innerHTML = "<span></span> Saved locally"; return true; }
    catch { toast("This browser could not save the change. Export a backup from Data.", true); const badge = $(".local-badge"); if (badge) badge.innerHTML = "<span></span> Save failed"; return false; }
  }
  function currentProject() { return data.projects.find(project => project.id === data.currentProjectId) || data.projects[0]; }
  function projectName(id) { return data.projects.find(project => project.id === id)?.name || "No project"; }
  function toast(message, error = false) { const item = document.createElement("div"); item.className = `toast${error ? " error" : ""}`; item.textContent = message; $("#toast-region").append(item); setTimeout(() => item.remove(), 3400); }
  function renderAll() { renderNavigation(); renderToolbar(); renderMain(); renderToday(); renderTimeline(); }

  function renderNavigation() {
    const counts = { planning: data.tasks.filter(task => task.projectId === data.currentProjectId && task.date === todayKey).length, tools: data.tools.length, skills: data.skills.length, assets: data.assets.filter(asset => asset.projectId === data.currentProjectId).length, works: data.works.length, reviews: data.reviews.length };
    $("#folder-nav").innerHTML = MODULES.map(module => `<button type="button" class="folder-item ${ui.module === module.id ? "active" : ""}" style="--folder:${module.color}" data-action="navigate" data-module="${module.id}" aria-current="${ui.module === module.id ? "page" : "false"}"><span class="folder-shape" aria-hidden="true"><span class="folder-symbol">${module.symbol}</span><img class="folder-sticker" src="${ASSETS}/stickers/${module.id}.webp" width="512" height="512" alt="" draggable="false" onerror="this.onerror=null;this.src='${ASSETS}/stickers/${module.id}.png'"></span><span class="folder-copy"><strong>${module.name}</strong><small>${module.id === "planning" ? "Plan & make" : module.id === "tools" ? "Useful resources" : module.id === "skills" ? "Prompt library" : module.id === "assets" ? "Current project" : module.id === "works" ? "Finished pieces" : "Lessons learned"}</small></span><span class="folder-count">${counts[module.id]}</span><span class="folder-arrow">›</span></button>`).join("");
  }
  function renderToolbar() {
    const project = currentProject();
    $("#project-select").innerHTML = data.projects.map(item => `<option value="${e(item.id)}" ${item.id === project.id ? "selected" : ""}>${e(item.name)}</option>`).join("");
    $("#stage-select").innerHTML = STAGES.map(stage => `<option value="${stage}" ${stage === project.stage ? "selected" : ""}>${stage}</option>`).join("");
    const monday = startOfWeek(todayKey);
    $("#week-strip").innerHTML = `<span class="week-label">THIS WEEK</span>${Array.from({ length: 7 }, (_, index) => { const key = addDays(monday, index); const date = parseDate(key); return `<button type="button" class="day-button ${key === todayKey ? "today" : ""} ${key === ui.selectedDate && ui.module === "planning" ? "selected" : ""}" data-action="week-day" data-date="${key}" title="Open tasks for ${formatDate(key)}"><span>${date.toLocaleDateString("en-US", { weekday: "short" })}</span><strong>${date.getDate()}</strong></button>`; }).join("")}`;
  }
  function homeTitle() {
    const lines = [["L", "E", "T", "’", "S"], ["C", "R", "E", "A", "T", "E"]];
    return `<h1 class="home-title" aria-label="LET'S CREATE">${lines.map(line => `<span class="title-line">${line.map(letter => `<button type="button" class="title-letter${letter === "’" ? " apostrophe" : ""}" aria-label="${letter === "’" ? "Bounce apostrophe" : `Bounce letter ${letter}`}" draggable="false"><span aria-hidden="true">${letter}</span></button>`).join("")}</span>`).join("")}</h1>`;
  }
  function setupHomeTitle() {
    const controller = new AbortController(), signal = controller.signal;
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const letters = $$(".title-letter");
    let active = null;
    let played = homeIntroPlayed;
    try { played ||= sessionStorage.getItem("annies-home-intro") === "played"; } catch { }
    if (!played && !reducedMotion.matches) {
      const offsets = [[-9, 7, -5], [6, -10, 4], [-5, 9, -3], [8, -6, 6], [-8, -5, -4], [10, 5, 5], [-7, -8, -5], [5, 10, 3], [-10, 4, -6], [7, -7, 4], [-4, 8, -3]];
      $(".home-title").classList.add("is-entering");
      letters.forEach((letter, index) => {
        const [x, y, rotation] = offsets[index];
        letter.style.setProperty("--enter-x", `${x}px`);
        letter.style.setProperty("--enter-y", `${y}px`);
        letter.style.setProperty("--enter-r", `${rotation}deg`);
        letter.style.animationDelay = `${index * 45}ms`;
      });
      homeIntroPlayed = true;
      try { sessionStorage.setItem("annies-home-intro", "played"); } catch { }
    }
    function bounce(letter) {
      if (reducedMotion.matches || active) return;
      letter.getAnimations().forEach(animation => animation.cancel());
      letter.style.transform = "";
      letter.animate([{ transform: "translate(0, 0) scale(1)" }, { transform: "translate(0, -5px) scale(1.12)", offset: .38 }, { transform: "translate(0, 1px) scale(.99)", offset: .7 }, { transform: "translate(0, 0) scale(1)" }], { duration: 430, easing: "ease-out" });
    }
    function finishDrag(animate = true) {
      if (!active) return;
      const { letter, pointerId, x, y } = active;
      active = null;
      if (letter.hasPointerCapture(pointerId)) letter.releasePointerCapture(pointerId);
      letter.classList.remove("is-dragging");
      letter.getAnimations().forEach(animation => animation.cancel());
      const from = `translate(${x}px, ${y}px) scale(1.12)`;
      if (!animate || reducedMotion.matches) { letter.style.transform = ""; return; }
      letter.style.transform = from;
      const animation = letter.animate([{ transform: from }, { transform: `translate(${-x * .08}px, ${-y * .08}px) scale(.99)`, offset: .68 }, { transform: "translate(0, 0) scale(1)" }], { duration: 480, easing: "cubic-bezier(.22,.7,.25,1)" });
      animation.onfinish = () => { letter.style.transform = ""; };
    }
    letters.forEach(letter => {
      if (reducedMotion.matches) {
        letter.tabIndex = -1;
        letter.setAttribute("aria-hidden", "true");
        return;
      }
      letter.addEventListener("pointerdown", event => {
        if (active || !event.isPrimary || (event.pointerType === "mouse" && event.button !== 0)) return;
        event.preventDefault();
        letter.focus({ preventScroll: true });
        letter.getAnimations().forEach(animation => animation.cancel());
        active = { letter, pointerId: event.pointerId, startX: event.clientX, startY: event.clientY, x: 0, y: 0 };
        letter.setPointerCapture(event.pointerId);
        letter.classList.add("is-dragging");
        letter.style.transform = "translate(0, 0) scale(1.12)";
      }, { signal });
      letter.addEventListener("pointermove", event => {
        if (!active || active.letter !== letter || active.pointerId !== event.pointerId) return;
        const dx = event.clientX - active.startX, dy = event.clientY - active.startY;
        const distance = Math.hypot(dx, dy), scale = distance > 22 ? 22 / distance : 1;
        active.x = dx * scale; active.y = dy * scale;
        letter.style.transform = `translate(${active.x}px, ${active.y}px) scale(1.12)`;
      }, { signal });
      letter.addEventListener("pointerup", () => finishDrag(), { signal });
      letter.addEventListener("pointercancel", () => finishDrag(), { signal });
      letter.addEventListener("lostpointercapture", () => finishDrag(), { signal });
      letter.addEventListener("dragstart", event => event.preventDefault(), { signal });
      letter.addEventListener("keydown", event => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          if (!event.repeat) bounce(letter);
        } else if (event.key === "Escape") {
          event.preventDefault();
          event.stopPropagation();
          finishDrag(false);
          letter.getAnimations().forEach(animation => animation.cancel());
          letter.style.transform = "";
        }
      }, { signal });
    });
    window.addEventListener("blur", () => finishDrag(), { signal });
    return () => { controller.abort(); finishDrag(false); letters.forEach(letter => letter.getAnimations().forEach(animation => animation.cancel())); };
  }
  function setupGaze() {
    const container = $("#home-art"), canvas = $("#gaze-canvas"), poster = $(".home-poster");
    const context = canvas.getContext("2d");
    const motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)"), hoverQuery = window.matchMedia("(hover: hover) and (pointer: fine)");
    const controller = new AbortController(), signal = controller.signal;
    const FRAME_COUNT = 31, FRAME_WIDTH = 190, FRAME_HEIGHT = 90, NEUTRAL_FRAME = 15;
    let disposed = false, attached = false, frameRequest = null, current = NEUTRAL_FRAME, target = NEUTRAL_FRAME, lastFrame = -1;
    let baseImage, atlasImage;
    const allowed = () => !motionQuery.matches && hoverQuery.matches;
    function drawFrame(frame) {
      if (frame === lastFrame) return;
      context.clearRect(0, 0, 702, 558);
      context.drawImage(baseImage, 0, 0, 702, 558);
      context.drawImage(atlasImage, frame * FRAME_WIDTH, 0, FRAME_WIDTH, FRAME_HEIGHT, 270, 160, FRAME_WIDTH, FRAME_HEIGHT);
      lastFrame = frame;
      canvas.dataset.frame = String(frame);
    }
    function tick() {
      frameRequest = null;
      if (disposed || document.hidden) return;
      current += (target - current) * .13;
      if (Math.abs(target - current) < .02) current = target;
      drawFrame(Math.round(current));
      if (current !== target) frameRequest = requestAnimationFrame(tick);
      canvas.dataset.animating = String(frameRequest !== null);
    }
    function requestTick() {
      if (frameRequest !== null || disposed || document.hidden) return;
      canvas.dataset.animating = "true";
      frameRequest = requestAnimationFrame(tick);
    }
    function stopTick() {
      if (frameRequest !== null) cancelAnimationFrame(frameRequest);
      frameRequest = null;
      canvas.dataset.animating = "false";
    }
    function onPointerMove(event) {
      if (event.pointerType === "touch") return;
      const bounds = container.getBoundingClientRect();
      target = Math.round(Math.max(0, Math.min(1, (event.clientX - bounds.left) / bounds.width)) * (FRAME_COUNT - 1));
      requestTick();
    }
    function onPointerLeave() { target = NEUTRAL_FRAME; requestTick(); }
    function attach() {
      if (attached || disposed || document.hidden || !allowed()) return;
      container.addEventListener("pointermove", onPointerMove);
      container.addEventListener("pointerleave", onPointerLeave);
      attached = true;
    }
    function detach() {
      if (!attached) return;
      container.removeEventListener("pointermove", onPointerMove);
      container.removeEventListener("pointerleave", onPointerLeave);
      attached = false;
    }
    function loadImage(src) {
      return new Promise((resolve, reject) => {
        const image = new Image();
        image.onload = () => resolve(image);
        image.onerror = reject;
        image.src = src;
      });
    }
    container.dataset.state = allowed() ? "loading" : "fallback";
    if (allowed()) {
      Promise.all([loadImage(`${ASSETS}/gaze-base.png`), loadImage(`${ASSETS}/eyes.webp`)]).then(images => {
        if (disposed || !allowed()) return;
        [baseImage, atlasImage] = images;
        if (baseImage.naturalWidth !== 702 || baseImage.naturalHeight !== 558 || atlasImage.naturalWidth !== 5890 || atlasImage.naturalHeight !== 90) throw new Error("Unexpected gaze asset dimensions");
        drawFrame(NEUTRAL_FRAME);
        canvas.dataset.animating = "false";
        poster.hidden = true;
        canvas.hidden = false;
        container.dataset.state = "gaze";
        attach();
      }).catch(() => {
        if (disposed) return;
        stopTick(); detach();
        canvas.hidden = true; poster.hidden = false;
        container.dataset.state = "fallback";
      });
    }
    document.addEventListener("visibilitychange", () => {
      if (document.hidden) { stopTick(); detach(); target = NEUTRAL_FRAME; }
      else { attach(); if (current !== target) requestTick(); }
    }, { signal });
    return () => { disposed = true; stopTick(); detach(); controller.abort(); };
  }
  function setupHome() {
    const motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)"), hoverQuery = window.matchMedia("(hover: hover) and (pointer: fine)");
    const controller = new AbortController();
    const restart = () => renderMain();
    motionQuery.addEventListener("change", restart, { signal: controller.signal });
    hoverQuery.addEventListener("change", restart, { signal: controller.signal });
    const cleanTitle = setupHomeTitle(), cleanGaze = setupGaze();
    return () => { controller.abort(); cleanTitle(); cleanGaze(); };
  }
  function renderMain() {
    cleanupHome?.();
    cleanupHome = null;
    const canvas = $("#main-canvas");
    if (ui.previewWorkId && ui.module === "works") return renderWorkPreview(canvas);
    if (ui.module === "home") {
      canvas.innerHTML = `<section class="home-view"><div class="home-kicker">A SPACE THAT FEELS LIKE YOU</div>${homeTitle()}<p class="home-subtitle">A home for every idea. A space for creativity to grow.</p><div class="home-actions"><button class="primary-cta" type="button" data-action="continue-project">Start Creating <span>→</span></button><span>ONE SMALL STEP IS ENOUGH</span></div><div class="home-studio">CREATOR STUDIO</div><div class="home-art" id="home-art" aria-hidden="true"><img class="home-poster" src="${ASSETS}/hero.png" width="702" height="558" alt="" draggable="false" fetchpriority="high"><canvas id="gaze-canvas" class="gaze-canvas" width="702" height="558" hidden></canvas></div></section>`;
      cleanupHome = setupHome();
      return;
    }
    const renderers = { planning: renderPlanning, tools: renderTools, skills: renderSkills, assets: renderAssets, works: renderWorks, reviews: renderReviews };
    canvas.innerHTML = renderers[ui.module]();
    if (ui.highlightId) canvas.querySelector(`[data-record-id="${CSS.escape(ui.highlightId)}"]`)?.scrollIntoView({ block: "center" });
  }
  function moduleShell(moduleId, { actionLabel = "", action = "", filters = "", content = "", footer = "" }) {
    const module = MODULES.find(item => item.id === moduleId);
    return `<section class="module-view" style="--module-color:${module.color}"><header class="module-header"><span class="module-title-icon" aria-hidden="true">${module.symbol}</span><div><h1>${module.name}</h1><p>${module.subtitle}</p></div>${actionLabel ? `<button class="text-button compact primary" type="button" data-action="${action}">＋ ${actionLabel}</button>` : ""}</header><div class="module-filters">${filters}</div><div class="module-content">${content}</div>${footer || '<div class="pagination"><span>All caught up</span></div>'}</section>`;
  }
  function searchField(placeholder = "Search…") { return `<input class="search-field" id="module-search" type="search" value="${e(ui.search)}" placeholder="${e(placeholder)}" aria-label="${e(placeholder)}">`; }
  function chips(items, active, action) { return `<div class="filter-chips">${items.map(item => `<button type="button" class="chip ${active === item ? "active" : ""}" data-action="${action}" data-value="${e(item)}">${e(item)}</button>`).join("")}</div>`; }
  function emptyState(title, copy, withClear = true) { return `<div class="empty-state"><span class="empty-symbol">✦</span><h3>${e(title)}</h3><p>${e(copy)}</p>${withClear ? '<button class="text-button compact" type="button" data-action="clear-filters">Clear filters</button>' : ""}</div>`; }
  function paginate(items, key, perPage = 5) { const pages = Math.max(1, Math.ceil(items.length / perPage)); const page = Math.min(Math.max(1, ui.pages[key] || 1), pages); ui.pages[key] = page; return { items: items.slice((page - 1) * perPage, page * perPage), page, pages, total: items.length, key }; }
  function paginationHTML(result) {
    if (!result.total) return '<div class="pagination"><span>No records</span></div>';
    const numbers = Array.from({ length: result.pages }, (_, index) => index + 1).slice(0, 7);
    return `<div class="pagination"><button type="button" data-action="page" data-key="${result.key}" data-page="${result.page - 1}" ${result.page === 1 ? "disabled" : ""} aria-label="Previous page">‹</button>${numbers.map(page => `<button type="button" class="${page === result.page ? "active" : ""}" data-action="page" data-key="${result.key}" data-page="${page}">${page}</button>`).join("")}<span>${result.total} ${result.total === 1 ? "item" : "items"}</span><button type="button" data-action="page" data-key="${result.key}" data-page="${result.page + 1}" ${result.page === result.pages ? "disabled" : ""} aria-label="Next page">›</button></div>`;
  }
  function filtered(items, fields) { const term = ui.search.trim().toLowerCase(); return !term ? items : items.filter(item => fields.some(field => String(item[field] || "").toLowerCase().includes(term))); }

  function renderToday() {
    const all = data.tasks.filter(task => task.projectId === data.currentProjectId && task.date === todayKey);
    const open = all.filter(task => !task.done), done = all.filter(task => task.done), list = ui.taskTab === "open" ? open : done;
    $("#open-count").textContent = open.length; $("#done-count").textContent = done.length;
    $$('[data-action="task-tab"]').forEach(button => { button.classList.toggle("active", button.dataset.tab === ui.taskTab); button.setAttribute("aria-selected", String(button.dataset.tab === ui.taskTab)); });
    $("#today-date").textContent = `${formatDate(todayKey, { weekday: "long", month: "long", day: "numeric" })} · ${currentProject().name}`;
    const available = $("#today-task-list").clientHeight || 180, perPage = Math.max(2, Math.floor(available / 55)), pages = Math.max(1, Math.ceil(list.length / perPage));
    ui.taskPage = Math.min(ui.taskPage, pages);
    const visible = list.slice((ui.taskPage - 1) * perPage, ui.taskPage * perPage);
    $("#today-task-list").innerHTML = visible.length ? visible.map(task => `<div class="today-task" data-record-id="${task.id}"><button type="button" class="check-button ${task.done ? "checked" : ""}" data-action="toggle-task" data-id="${task.id}" aria-label="${task.done ? "Mark as not completed" : "Mark as completed"}">${task.done ? "✓" : ""}</button><div><div class="task-title ${task.done ? "done" : ""}">${e(task.title)}</div><small>${task.done && task.completedAt ? `Completed ${new Date(task.completedAt).toLocaleDateString("en-US", { month: "short", day: "numeric" })}` : "Today"}</small></div><button class="task-edit" type="button" data-action="edit-task" data-id="${task.id}" aria-label="Edit task">···</button></div>`).join("") : `<div class="empty-state"><span class="empty-symbol">${ui.taskTab === "open" ? "☕" : "✓"}</span><h3>${ui.taskTab === "open" ? "A clear little day" : "Nothing completed yet"}</h3><p>${ui.taskTab === "open" ? "No tasks are scheduled for today." : "Completed tasks will appear here."}</p></div>`;
    $("#today-pagination").innerHTML = list.length > perPage ? `<button type="button" data-action="today-page" data-page="${ui.taskPage - 1}" ${ui.taskPage === 1 ? "disabled" : ""}>‹</button><span>${ui.taskPage} / ${pages}</span><button type="button" data-action="today-page" data-page="${ui.taskPage + 1}" ${ui.taskPage === pages ? "disabled" : ""}>›</button>` : "";
    const percent = all.length ? Math.round(done.length / all.length * 100) : 0;
    $("#today-progress").innerHTML = `<div class="progress-copy"><span>Today’s progress</span><strong>${percent}%</strong></div><div class="progress-track" role="progressbar" aria-label="Today’s progress" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${percent}"><span style="width:${percent}%"></span></div><div class="progress-note">${all.length ? `${done.length} of ${all.length} tasks complete` : "No tasks scheduled — progress starts at zero."}</div>`;
  }
  function timelineDates() {
    if (ui.timelineRange === "day") return [ui.timelineAnchor];
    if (ui.timelineRange === "week") { const monday = startOfWeek(ui.timelineAnchor); return Array.from({ length: 7 }, (_, index) => addDays(monday, index)); }
    const anchor = parseDate(ui.timelineAnchor), count = new Date(anchor.getFullYear(), anchor.getMonth() + 1, 0).getDate();
    return Array.from({ length: count }, (_, index) => dateKey(new Date(anchor.getFullYear(), anchor.getMonth(), index + 1)));
  }
  function renderTimeline() {
    const dates = timelineDates(), anchor = parseDate(ui.timelineAnchor);
    $$('[data-action="timeline-range"]').forEach(button => button.classList.toggle("active", button.dataset.range === ui.timelineRange));
    $("#timeline-label").textContent = ui.timelineRange === "day" ? formatDate(ui.timelineAnchor, { month: "short", day: "numeric" }) : ui.timelineRange === "week" ? `${formatDate(dates[0], { month: "short", day: "numeric" })} – ${formatDate(dates[6], { month: "short", day: "numeric" })}` : anchor.toLocaleDateString("en-US", { month: "long", year: "numeric" });
    const rows = [{ id: "Visual", name: "Visual Inspiration", symbol: "◐", className: "visual" }, { id: "Content", name: "Content Inspiration", symbol: "✎", className: "content" }, { id: "Note", name: "Quick Notes", symbol: "✦", className: "note" }];
    $("#inspiration-grid").style.setProperty("--timeline-columns", dates.length);
    $("#inspiration-grid").innerHTML = `<div class="timeline-corner">IDEAS, BY DATE</div>${dates.map(key => `<div class="timeline-date ${key === todayKey ? "today" : ""}">${ui.timelineRange === "month" ? parseDate(key).getDate() : parseDate(key).toLocaleDateString("en-US", dates.length === 1 ? { weekday: "short", month: "short", day: "numeric" } : { weekday: "short", day: "numeric" })}</div>`).join("")}${rows.map(row => `<div class="timeline-row-label ${row.className}"><span>${row.symbol}</span>${row.name}</div>${dates.map(key => { const ideas = data.inspirations.filter(idea => idea.date === key && idea.category === row.id); return `<button type="button" class="inspiration-cell ${ideas.length ? "has-items" : ""}" data-action="inspiration-cell" data-date="${key}" data-category="${row.id}" aria-label="${ideas.length ? `View ${ideas.length} items` : `Add ${row.name}`} for ${formatDate(key)}">${ideas.length ? `<strong>${e(ideas[0].title)}</strong><small>${ideas.length > 1 ? `+${ideas.length - 1} more` : e(ideas[0].source || "Inspiration")}</small>` : '<span class="cell-add">＋</span>'}</button>`; }).join("")}`).join("")}`;
  }

  function renderPlanning() {
    const tabs = [["tasks", "Daily To-dos"], ["topics", "Topic Pool"], ["calendar", "Content Calendar"], ["deals", "Brand Deals"]];
    let filters = chips(tabs.map(([, label]) => label), tabs.find(([id]) => id === ui.planningTab)?.[1], "planning-tab"), content = "", footer = "", actionLabel = "Task", action = "add-task";
    if (ui.planningTab === "tasks") {
      filters += `<input class="filter-select" type="date" id="planning-date" value="${ui.selectedDate}" aria-label="Task date">${searchField("Search tasks…")}`;
      const tasks = filtered(data.tasks.filter(task => task.date === ui.selectedDate).sort((a, b) => Number(a.done) - Number(b.done)), ["title"]), result = paginate(tasks, "planning-tasks", 4);
      const overdue = ui.selectedDate === todayKey && !ui.search ? data.tasks.filter(task => !task.done && task.date < todayKey && task.projectId === data.currentProjectId) : [];
      content = `${overdue.length ? `<div class="detail-section"><h3>Overdue · kept on their original date</h3><div class="card-list">${overdue.map(task => `<article class="content-card"><div class="card-row"><div class="card-main"><h3>${e(task.title)}</h3><div class="card-meta"><span>${formatDate(task.date)}</span><span>${e(projectName(task.projectId))}</span></div></div><div class="card-actions"><button class="card-action" type="button" data-action="move-task-today" data-id="${task.id}">Move to today</button><button class="card-action icon-only" type="button" data-action="edit-task" data-id="${task.id}">✎</button></div></div></article>`).join("")}</div></div>` : ""}${result.total ? `<div class="card-list">${result.items.map(taskCard).join("")}</div>` : emptyState("Nothing scheduled", "This date is open. Add a task when you are ready.", false)}`;
      footer = paginationHTML(result);
    } else if (ui.planningTab === "topics") {
      actionLabel = "Topic"; action = "add-topic";
      filters += `<select class="filter-select" id="category-select"><option value="All">All statuses</option>${["Idea", "Drafting", "Ready", "Published"].map(value => `<option ${ui.category === value ? "selected" : ""}>${value}</option>`).join("")}</select>${searchField("Search topics…")}`;
      let topics = filtered(data.topics, ["title", "content", "platform"]); if (ui.category !== "All") topics = topics.filter(topic => topic.status === ui.category);
      const result = paginate(topics, "topics", 4);
      content = result.total ? `<div class="card-list">${result.items.map(topic => `<article class="content-card" data-record-id="${topic.id}"><div class="card-row"><div class="card-main"><h3>${e(topic.title)}</h3><p>${e(truncate(topic.content, 145))}</p><div class="card-meta"><span class="status-pill">${e(topic.status)}</span><span>${e(topic.platform || "No platform")}</span>${topic.sourceIdeaId ? `<span>From an inspiration</span>` : ""}</div></div><div class="card-actions">${topic.sourceIdeaId ? `<button class="card-action" type="button" data-action="view-idea" data-id="${topic.sourceIdeaId}">Source</button>` : ""}<button class="card-action icon-only" type="button" data-action="edit-topic" data-id="${topic.id}">✎</button><button class="card-action icon-only" type="button" data-action="delete-topic" data-id="${topic.id}">×</button></div></div></article>`).join("")}</div>` : emptyState("No topics found", "Try another filter or capture a new topic.");
      footer = paginationHTML(result);
    } else if (ui.planningTab === "calendar") {
      actionLabel = "Calendar Entry"; action = "add-calendar";
      const monthDate = parseDate(`${ui.calendarMonth}-01`);
      filters += `<button class="tiny-button" type="button" data-action="calendar-prev">‹</button><input class="filter-select" type="month" id="calendar-month" value="${ui.calendarMonth}"><button class="tiny-button" type="button" data-action="calendar-next">›</button><span class="status-pill">${monthDate.toLocaleDateString("en-US", { month: "long", year: "numeric" })}</span>`;
      content = renderCalendar(); footer = '<div class="pagination"><span>Select a date to view or add entries · Multiple entries per day are welcome</span></div>';
    } else {
      actionLabel = "Brand Deal"; action = "add-deal";
      filters += `<select class="filter-select" id="category-select"><option value="All">All statuses</option>${["Conversation", "Confirmed", "In Production", "Delivered", "Paid"].map(value => `<option ${ui.category === value ? "selected" : ""}>${value}</option>`).join("")}</select>${searchField("Search brand deals…")}`;
      let deals = filtered(data.deals, ["title", "brand", "note"]); if (ui.category !== "All") deals = deals.filter(deal => deal.status === ui.category);
      const result = paginate(deals, "deals", 4);
      content = result.total ? `<div class="card-list">${result.items.map(deal => `<article class="content-card"><div class="card-row"><div class="card-main"><h3>${e(deal.title)}</h3><p>${e(deal.brand)} · ${e(deal.note || "No notes")}</p><div class="card-meta"><span class="status-pill">${e(deal.status)}</span><span>Due ${formatDate(deal.deadline)}</span><span>${deal.amount ? `${e(deal.currency)} ${e(deal.amount)}` : "Amount not set"}</span><span>${e(projectName(deal.projectId))}</span></div></div><div class="card-actions"><button class="card-action icon-only" type="button" data-action="edit-deal" data-id="${deal.id}">✎</button><button class="card-action icon-only" type="button" data-action="delete-deal" data-id="${deal.id}">×</button></div></div></article>`).join("")}</div>` : emptyState("No brand deals found", "Keep collaborations organized without cluttering your creative day.");
      footer = paginationHTML(result);
    }
    return moduleShell("planning", { actionLabel, action, filters, content, footer });
  }
  function taskCard(task) {
    return `<article class="content-card" data-record-id="${task.id}"><div class="card-row"><button type="button" class="check-button ${task.done ? "checked" : ""}" data-action="toggle-task" data-id="${task.id}">${task.done ? "✓" : ""}</button><div class="card-main"><h3 class="${task.done ? "task-title done" : ""}">${e(task.title)}</h3><div class="card-meta"><span>${formatDate(task.date)}</span><span>${e(projectName(task.projectId))}</span><span class="status-pill">${task.done ? "Completed" : "To do"}</span>${task.sourceReviewId ? "<span>From a retrospective</span>" : ""}</div></div><div class="card-actions">${task.sourceReviewId ? `<button class="card-action" type="button" data-action="view-review" data-id="${task.sourceReviewId}">Source</button>` : ""}<button class="card-action icon-only" type="button" data-action="edit-task" data-id="${task.id}">✎</button><button class="card-action icon-only" type="button" data-action="delete-task" data-id="${task.id}">×</button></div></div></article>`;
  }
  function renderCalendar() {
    const month = parseDate(`${ui.calendarMonth}-01`), first = new Date(month.getFullYear(), month.getMonth(), 1); first.setDate(first.getDate() - (first.getDay() + 6) % 7);
    const days = Array.from({ length: 42 }, (_, index) => { const date = new Date(first); date.setDate(first.getDate() + index); return date; });
    return `<div class="calendar-grid">${["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map(day => `<div class="calendar-weekday">${day}</div>`).join("")}${days.map(date => { const key = dateKey(date), entries = data.calendar.filter(entry => entry.date === key); return `<button type="button" class="calendar-day ${date.getMonth() !== month.getMonth() ? "outside" : ""} ${key === todayKey ? "today" : ""}" data-action="calendar-day" data-date="${key}"><strong>${date.getDate()}</strong>${entries.slice(0, 2).map(entry => `<span class="calendar-entry">${e(entry.title)}</span>`).join("")}${entries.length > 2 ? `<span class="calendar-entry more">+${entries.length - 2} more</span>` : ""}</button>`; }).join("")}</div>`;
  }
  function renderTools() {
    const groups = ["Inspiration Sites", "Color Tools", "Font Library"];
    let tools = filtered(data.tools.filter(tool => tool.group === ui.toolGroup), ["name", "purpose", "category", "license"]);
    if (ui.category !== "All") tools = tools.filter(tool => tool.category === ui.category); if (ui.favoritesOnly) tools = tools.filter(tool => tool.favorite);
    const categories = [...new Set(data.tools.filter(tool => tool.group === ui.toolGroup).map(tool => tool.category))];
    const filters = `${chips(groups, ui.toolGroup, "tool-group")}<select class="filter-select" id="category-select"><option value="All">All categories</option>${categories.map(value => `<option ${ui.category === value ? "selected" : ""}>${e(value)}</option>`).join("")}</select><button class="chip ${ui.favoritesOnly ? "active" : ""}" type="button" data-action="toggle-favorites">♡ Favorites</button>${searchField("Search tools…")}`;
    const result = paginate(tools, "tools", 4);
    const content = result.total ? `<div class="card-list">${result.items.map(tool => `<article class="content-card"><div class="card-row"><div class="card-main"><h3>${e(tool.name)}</h3><p>${e(tool.purpose)}</p><div class="card-meta"><span class="status-pill">${e(tool.category)}</span><span>${e(tool.license || "External website · opens in a new tab")}</span></div></div><div class="card-actions"><button class="card-action icon-only favorite-button ${tool.favorite ? "active" : ""}" type="button" data-action="favorite-tool" data-id="${tool.id}">${tool.favorite ? "♥" : "♡"}</button><button class="card-action" type="button" data-action="open-url" data-url="${e(tool.url)}">Visit ↗</button>${tool.custom ? `<button class="card-action icon-only" type="button" data-action="edit-tool" data-id="${tool.id}">✎</button><button class="card-action icon-only" type="button" data-action="delete-tool" data-id="${tool.id}">×</button>` : ""}</div></div></article>`).join("")}</div>` : emptyState("No tools found", "Clear the filters or add a resource of your own.");
    return moduleShell("tools", { actionLabel: "Resource", action: "add-tool", filters, content, footer: paginationHTML(result) });
  }
  function renderSkills() {
    const categories = ["All", "Design", "Video", "Writing", "Office", "Web"];
    let skills = filtered(data.skills, ["name", "purpose", "category", "type"]); if (ui.category !== "All") skills = skills.filter(skill => skill.category === ui.category); if (ui.favoritesOnly) skills = skills.filter(skill => skill.favorite);
    const filters = `${chips(categories, ui.category, "skill-category")}<button class="chip ${ui.favoritesOnly ? "active" : ""}" type="button" data-action="toggle-favorites">♡ Favorites</button>${searchField("Search skills…")}`, result = paginate(skills, "skills", 4);
    const content = result.total ? `<div class="card-list">${result.items.map(skill => `<article class="content-card"><div class="card-row"><div class="card-main"><h3>${e(skill.name)}</h3><p>${e(skill.purpose)}</p><div class="card-meta"><span class="status-pill">${e(skill.category)}</span><span>${e(skill.type)}</span><span>Not installed · copy when needed</span></div></div><div class="card-actions"><button class="card-action icon-only favorite-button ${skill.favorite ? "active" : ""}" type="button" data-action="favorite-skill" data-id="${skill.id}">${skill.favorite ? "♥" : "♡"}</button><button class="card-action" type="button" data-action="view-skill" data-id="${skill.id}">Details</button><button class="card-action" type="button" data-action="copy-text" data-id="${skill.id}">Copy</button></div></div></article>`).join("")}</div>` : emptyState("No skills found", "Try another category or clear the favorites filter.");
    return moduleShell("skills", { filters, content, footer: paginationHTML(result) });
  }
  function renderAssets() {
    let assets = filtered(data.assets.filter(asset => asset.projectId === data.currentProjectId), ["name", "type", "usage", "note"]); if (ui.category !== "All") assets = assets.filter(asset => asset.type === ui.category);
    const filters = `${chips(["All", "Image", "Video", "Prompt", "Document"], ui.category, "asset-category")}${searchField(`Search ${currentProject().name}…`)}`, result = paginate(assets, "assets", 6), icons = { Image: "▧", Video: "▷", Prompt: "✦", Document: "≡" };
    const content = result.total ? `<div class="asset-grid">${result.items.map(asset => `<article class="asset-card"><div class="asset-visual ${asset.type === "Prompt" ? "prompt" : ""}">${icons[asset.type] || "□"}</div><div class="asset-copy"><h3>${e(asset.name)}</h3><p>${e(asset.usage || asset.note || "No usage note")}</p><div class="card-meta"><span class="status-pill">${e(asset.type)}</span><span>${formatDate(asset.createdAt?.slice(0, 10) || todayKey)}</span></div><div class="card-actions"><button class="card-action" type="button" data-action="view-asset" data-id="${asset.id}">View</button><button class="card-action icon-only" type="button" data-action="edit-asset" data-id="${asset.id}">✎</button><button class="card-action icon-only" type="button" data-action="delete-asset" data-id="${asset.id}">×</button></div></div></article>`).join("")}</div>` : emptyState("No assets here yet", "Add a link, prompt, or document note for the current project.", false);
    return moduleShell("assets", { actionLabel: "Asset", action: "add-asset", filters, content, footer: paginationHTML(result) });
  }
  function renderWorks() {
    let works = filtered(data.works, ["title", "description", "type"]); if (ui.category !== "All") works = works.filter(work => work.type === ui.category);
    const types = [...new Set(data.works.map(work => work.type))], filters = `<select class="filter-select" id="category-select"><option value="All">All work types</option>${types.map(value => `<option ${ui.category === value ? "selected" : ""}>${e(value)}</option>`).join("")}</select>${searchField("Search works…")}`, result = paginate(works, "works", 6), icons = { "Web Tool": "⌘", "HTML Presentation": "▤", "Web Page": "◫", Video: "▷" };
    const content = result.total ? `<div class="work-grid">${result.items.map(work => `<article class="work-card"><div class="work-cover"><span>${icons[work.type] || "✦"}</span></div><div class="work-copy"><h3>${e(work.title)}</h3><p>${e(work.description || "No description")}</p><div class="card-meta"><span class="status-pill">${e(work.type)}</span><span>${e(projectName(work.projectId))}</span></div><div class="card-actions"><button class="card-action" type="button" data-action="preview-work" data-id="${work.id}">Open Preview</button><button class="card-action icon-only" type="button" data-action="edit-work" data-id="${work.id}">✎</button><button class="card-action icon-only" type="button" data-action="delete-work" data-id="${work.id}">×</button></div></div></article>`).join("")}</div>` : emptyState("No works found", "Finished pieces will have room to shine here.");
    return moduleShell("works", { actionLabel: "Work", action: "add-work", filters, content, footer: paginationHTML(result) });
  }
  function renderReviews() {
    let reviews = filtered(data.reviews, ["title", "problem", "attempt", "lesson", "nextAction"]); if (ui.category !== "All") reviews = reviews.filter(review => review.projectId === ui.category);
    const filters = `<select class="filter-select" id="category-select"><option value="All">All projects</option>${data.projects.map(project => `<option value="${project.id}" ${ui.category === project.id ? "selected" : ""}>${e(project.name)}</option>`).join("")}</select>${searchField("Search lessons and notes…")}`, result = paginate(reviews.sort((a, b) => b.date.localeCompare(a.date)), "reviews", 3);
    const content = result.total ? `<div class="card-list">${result.items.map(review => `<article class="content-card review-card"><div class="card-row"><div class="card-main"><h3>${e(review.title)}</h3><p>${e(truncate(review.lesson || review.problem || review.attempt || "A short reflection", 150))}</p><div class="card-meta"><span>${formatDate(review.date)}</span><span>${e(projectName(review.projectId))}</span></div><div class="review-tags">${(review.tags || []).map(tag => `<span>${e(tag)}</span>`).join("")}</div></div><div class="card-actions"><button class="card-action" type="button" data-action="view-review" data-id="${review.id}">Read</button><button class="card-action icon-only" type="button" data-action="edit-review" data-id="${review.id}">✎</button><button class="card-action icon-only" type="button" data-action="delete-review" data-id="${review.id}">×</button></div></div></article>`).join("")}</div>` : emptyState("No reflections found", "A sentence is enough to begin a useful retrospective.");
    return moduleShell("reviews", { actionLabel: "Reflection", action: "add-review", filters, content, footer: paginationHTML(result) });
  }
  function renderWorkPreview(canvas) {
    const work = data.works.find(item => item.id === ui.previewWorkId);
    if (!work) { ui.previewWorkId = null; ui.previewExpanded = false; return renderMain(); }
    const url = safeUrl(work.url), preview = work.preview ? previewDocument(work.preview) : "";
    canvas.innerHTML = `<section class="preview-view ${ui.previewExpanded ? "expanded" : ""}"><header class="preview-toolbar"><button class="text-button compact" type="button" data-action="close-preview">← Back to works</button><h1>${e(work.title)}</h1><div class="preview-actions"><button class="tiny-button" type="button" data-action="refresh-preview">↻</button><button class="text-button compact" type="button" data-action="expand-preview">${ui.previewExpanded ? "Exit Expand" : "Expand"}</button>${url ? `<button class="text-button compact" type="button" data-action="open-url" data-url="${e(url)}">Open Externally ↗</button>` : ""}</div></header>${preview || url ? `<iframe class="preview-frame" title="${e(work.title)}" sandbox="allow-scripts allow-forms allow-modals" ${preview ? `srcdoc="${e(preview)}"` : `src="${e(url)}"`}></iframe>` : emptyState("No interactive preview", "Add a web address or choose an available demo preview.", false)}</section>`;
  }
  function previewDocument(type) {
    const base = `*{box-sizing:border-box}body{margin:0;font-family:Arial,sans-serif;color:#65183e;background:#fff9f2}button{font:inherit;cursor:pointer}`;
    if (type === "palette") return `<!doctype html><html><head><style>${base}.wrap{max-width:760px;margin:40px auto;padding:24px}.palette{display:grid;grid-template-columns:repeat(3,1fr);gap:12px}.swatch{border:1px solid #ad819d;border-radius:15px;overflow:hidden}.color{height:85px}.copy{border:0;background:white;width:100%;padding:12px;color:#65183e}.notice{margin-top:20px;padding:12px;background:#f6e8ef;border-radius:12px}</style></head><body><main class="wrap"><h1>Color Palette Playground</h1><p>Select a swatch to copy its hex value.</p><div class="palette">${[["Cream","#FFF9F2"],["Berry","#78264F"],["Rose","#DC80AA"],["Apricot","#F4D4A9"],["Lavender","#D6C5E0"],["Sage","#CBD8BB"]].map(([name,color]) => `<div class="swatch"><div class="color" style="background:${color}"></div><button class="copy" data-color="${color}">${name} · ${color}</button></div>`).join("")}</div><div class="notice" id="notice">A working preview inside Annie’s work station.</div></main><script>document.querySelectorAll('.copy').forEach(b=>b.onclick=async()=>{try{await navigator.clipboard.writeText(b.dataset.color)}catch{}notice.textContent=b.dataset.color+' selected.'})<\/script></body></html>`;
    if (type === "brief") return `<!doctype html><html><head><style>${base}main{height:100vh;display:grid;place-content:center;text-align:center;padding:30px}.slide{display:none;max-width:620px}.slide.active{display:block}h1{font-size:42px}p{font-size:18px;line-height:1.6;color:#917486}nav{position:fixed;bottom:25px;left:0;right:0;text-align:center}button{border:1px solid #ad819d;background:white;color:#65183e;border-radius:9px;padding:9px 16px}</style></head><body><main><section class="slide active"><h1>Make room for ideas.</h1><p>One purpose, one audience, and one clear next step.</p></section><section class="slide"><h1>Clarity over clutter.</h1><p>Keep the useful references. Let go of everything else.</p></section><section class="slide"><h1>Small steps, finished pieces.</h1><p>Leave enough energy to return tomorrow.</p></section></main><nav><button id="prev">← Previous</button><span id="count">1 / 3</span><button id="next">Next →</button></nav><script>let n=0;const s=[...document.querySelectorAll('.slide')];function show(){s.forEach((x,i)=>x.classList.toggle('active',i===n));count.textContent=(n+1)+' / 3'}prev.onclick=()=>{n=(n+2)%3;show()};next.onclick=()=>{n=(n+1)%3;show()}<\/script></body></html>`;
    return `<!doctype html><html><head><style>${base}article{max-width:650px;margin:50px auto;padding:25px}small{letter-spacing:2px;color:#917486}h1{font-family:Georgia,serif;font-size:50px;line-height:1.05}p{font-family:Georgia,serif;font-size:19px;line-height:1.8;color:#806778}blockquote{border-left:2px solid #dc80aa;padding-left:20px;font-style:italic}</style></head><body><article><small>THE SLOW LIVING JOURNAL · ENTRY 01</small><h1>A little room to notice.</h1><p>Today did not need to be extraordinary to be worth remembering. There was warm light on the desk, a page waiting to be filled, and enough time to begin without rushing.</p><blockquote>“Attention is a quiet way of caring.”</blockquote><p>This is a small editorial preview. Scroll, pause, and make yourself at home.</p></article></body></html>`;
  }

  function openModal(title, subtitle, body, footer = "", wide = false) {
    $("#modal-root").innerHTML = `<div class="modal-backdrop" data-action="backdrop-close"><section class="modal ${wide ? "wide" : ""}" role="dialog" aria-modal="true" aria-labelledby="modal-title"><header class="modal-header"><div><h2 id="modal-title">${e(title)}</h2>${subtitle ? `<p>${e(subtitle)}</p>` : ""}</div><button class="modal-close" type="button" data-action="close-modal" aria-label="Close">×</button></header><div class="modal-body">${body}</div>${footer ? `<footer class="modal-footer">${footer}</footer>` : ""}</section></div>`;
    setTimeout(() => $("#modal-root input:not([type=hidden]), #modal-root textarea, #modal-root select, #modal-root button")?.focus(), 0);
  }
  function closeModal() { $("#modal-root").innerHTML = ""; pendingConfirm = null; pendingImport = null; }
  function formBody(fields) { return `<form id="modal-form" onsubmit="return false"><div class="form-grid">${fields}</div></form>`; }
  function field(label, name, value = "", options = {}) {
    const { type = "text", required = false, full = false, placeholder = "", hint = "", min = "", step = "" } = options;
    return `<div class="form-field ${full ? "full" : ""}"><label for="field-${name}">${e(label)}${required ? " *" : ""}</label><input id="field-${name}" name="${name}" type="${type}" value="${e(value)}" ${required ? "required" : ""} placeholder="${e(placeholder)}" ${min !== "" ? `min="${min}"` : ""} ${step !== "" ? `step="${step}"` : ""}>${hint ? `<small>${e(hint)}</small>` : ""}</div>`;
  }
  function textArea(label, name, value = "", options = {}) {
    const { required = false, full = true, placeholder = "", hint = "" } = options;
    return `<div class="form-field ${full ? "full" : ""}"><label for="field-${name}">${e(label)}${required ? " *" : ""}</label><textarea id="field-${name}" name="${name}" ${required ? "required" : ""} placeholder="${e(placeholder)}">${e(value)}</textarea>${hint ? `<small>${e(hint)}</small>` : ""}</div>`;
  }
  function selectField(label, name, value, choices, options = {}) {
    const { full = false, required = false } = options;
    return `<div class="form-field ${full ? "full" : ""}"><label for="field-${name}">${e(label)}</label><select id="field-${name}" name="${name}" ${required ? "required" : ""}>${choices.map(choice => { const [choiceValue, choiceLabel] = Array.isArray(choice) ? choice : [choice, choice]; return `<option value="${e(choiceValue)}" ${String(value) === String(choiceValue) ? "selected" : ""}>${e(choiceLabel)}</option>`; }).join("")}</select></div>`;
  }
  function projectChoices(allowNone = false) { return [...(allowNone ? [["", "No project"]] : []), ...data.projects.map(project => [project.id, project.name])]; }
  function formValues() { const form = $("#modal-form"); if (!form?.reportValidity()) return null; return Object.fromEntries(new FormData(form).entries()); }
  function saveFooter(action, label = "Save", note = "Saved in this browser") { return `<span class="footer-note">${e(note)}</span><button class="text-button compact" type="button" data-action="close-modal">Cancel</button><button class="text-button compact primary" type="button" data-action="${action}">${e(label)}</button>`; }
  function confirmDialog(title, message, confirmLabel, callback, danger = false) {
    pendingConfirm = callback;
    openModal(title, "", `<p class="confirm-copy">${e(message)}</p>`, `<button class="text-button compact" type="button" data-action="close-modal">Cancel</button><button class="text-button compact ${danger ? "danger" : "primary"}" type="button" data-action="confirm-yes">${e(confirmLabel)}</button>`);
  }
  function openProjectForm(projectId = null) {
    const project = data.projects.find(item => item.id === projectId);
    openModal(project ? "Rename project" : "A new creative project", project ? "The project ID and every linked record will stay intact." : "Give your next idea a clear home.", formBody(`${field("Project name", "name", project?.name || "", { required: true, full: true })}${selectField("Stage", "stage", project?.stage || "Planning", STAGES, { full: true })}`), saveFooter("save-project", project ? "Save name" : "Create project")); $("#modal-form").dataset.id = projectId || "";
  }
  function openTaskForm(taskId = null, defaults = {}) {
    const task = data.tasks.find(item => item.id === taskId), record = task || { title: "", projectId: data.currentProjectId, date: ui.selectedDate || todayKey, ...defaults };
    openModal(task ? "Edit task" : defaults.sourceReviewId ? "Turn next action into a task" : "Add a task", defaults.sourceReviewId ? "Confirm the title, project, and date. This task will link back to its retrospective." : "One clear next step is enough.", formBody(`${field("Task title", "title", record.title, { required: true, full: true })}${field("Date", "date", record.date, { type: "date", required: true })}${selectField("Project", "projectId", record.projectId || "", projectChoices(true))}${record.sourceReviewId ? `<input type="hidden" name="sourceReviewId" value="${e(record.sourceReviewId)}">` : ""}`), saveFooter("save-task", defaults.sourceReviewId ? "Create linked task" : "Save task")); $("#modal-form").dataset.id = taskId || "";
  }
  function openTopicForm(topicId = null) {
    const topic = data.topics.find(item => item.id === topicId) || { title: "", content: "", status: "Idea", platform: "Blog" };
    openModal(topicId ? "Edit topic" : "Add a topic", "Shape an inspiration into a potential piece of content.", formBody(`${field("Title", "title", topic.title, { required: true, full: true })}${textArea("Content", "content", topic.content)}${selectField("Status", "status", topic.status, ["Idea", "Drafting", "Ready", "Published"])}${selectField("Target platform", "platform", topic.platform, ["Blog", "Pinterest", "Instagram", "YouTube", "Newsletter", "Other"])}`), saveFooter("save-topic")); $("#modal-form").dataset.id = topicId || "";
  }
  function openToolForm(toolId = null) {
    const tool = data.tools.find(item => item.id === toolId) || { name: "", purpose: "", group: ui.toolGroup, category: "Design Reference", url: "", license: "" };
    openModal(toolId ? "Edit resource" : "Add a resource", "Custom resources remain in this browser and can be included in backups.", formBody(`${field("Name", "name", tool.name, { required: true })}${selectField("Library", "group", tool.group, ["Inspiration Sites", "Color Tools", "Font Library"])}${field("Category", "category", tool.category, { required: true })}${field("Official link", "url", tool.url, { type: "url", required: true, placeholder: "https://" })}${textArea("Purpose", "purpose", tool.purpose, { required: true })}${textArea("License note", "license", tool.license || "", { hint: "For fonts, record the specific license. Do not assume commercial use is allowed." })}`), saveFooter("save-tool")); $("#modal-form").dataset.id = toolId || "";
  }
  function openAssetForm(assetId = null) {
    const asset = data.assets.find(item => item.id === assetId) || { name: "", type: "Prompt", usage: "", note: "", url: "", projectId: data.currentProjectId };
    openModal(assetId ? "Edit asset" : "Add an asset", "This preview stores links and text notes. Local file import comes in the file-storage phase.", formBody(`${field("Asset name", "name", asset.name, { required: true, full: true })}${selectField("Type", "type", asset.type, ["Image", "Video", "Prompt", "Document"])}${selectField("Project", "projectId", asset.projectId, projectChoices())}${field("Usage", "usage", asset.usage, { full: true })}${field("External URL (optional)", "url", asset.url, { type: "url", full: true, placeholder: "https://" })}${textArea("Prompt or notes", "note", asset.note)}`), saveFooter("save-asset")); $("#modal-form").dataset.id = assetId || "";
  }
  function openWorkForm(workId = null) {
    const work = data.works.find(item => item.id === workId) || { title: "", description: "", type: "Web Page", date: todayKey, projectId: data.currentProjectId, url: "", preview: "" };
    openModal(workId ? "Edit work" : "Add a finished work", "Use an external web address or select one of the built-in interactive demos.", formBody(`${field("Title", "title", work.title, { required: true, full: true })}${textArea("Description", "description", work.description)}${selectField("Type", "type", work.type, ["Web Page", "Web Tool", "HTML Presentation", "Video"])}${field("Completion date", "date", work.date, { type: "date", required: true })}${selectField("Project", "projectId", work.projectId, projectChoices())}${selectField("Built-in preview", "preview", work.preview || "", [["", "No built-in preview"], ["palette", "Color Palette Playground"], ["brief", "Creative Brief Mini Deck"], ["journal", "Slow Living Journal"]])}${field("Web URL (optional)", "url", work.url, { type: "url", full: true })}`), saveFooter("save-work")); $("#modal-form").dataset.id = workId || "";
  }
  function openReviewForm(reviewId = null) {
    const review = data.reviews.find(item => item.id === reviewId) || { title: "", date: todayKey, projectId: data.currentProjectId, tags: [], problem: "", attempt: "", lesson: "", nextAction: "" };
    openModal(reviewId ? "Edit reflection" : "Add a reflection", "A short note is enough. None of the reflection fields are mandatory.", formBody(`${field("Title", "title", review.title, { required: true, full: true })}${field("Date", "date", review.date, { type: "date", required: true })}${selectField("Project", "projectId", review.projectId, projectChoices(true))}${field("Tags", "tags", (review.tags || []).join(", "), { full: true, placeholder: "Design, Writing" })}${textArea("What was difficult?", "problem", review.problem)}${textArea("What did you try?", "attempt", review.attempt)}${textArea("What did you learn?", "lesson", review.lesson)}${textArea("Next action", "nextAction", review.nextAction)}`), saveFooter("save-review")); $("#modal-form").dataset.id = reviewId || "";
  }
  function openCalendarForm(entryId = null, defaultDate = ui.selectedDate) {
    const entry = data.calendar.find(item => item.id === entryId) || { title: "", date: defaultDate, projectId: data.currentProjectId, platform: "Blog", status: "Idea", note: "" };
    openModal(entryId ? "Edit calendar entry" : "Add a calendar entry", "Plan real content on a real date. Multiple entries can share a day.", formBody(`${field("Title", "title", entry.title, { required: true, full: true })}${field("Date", "date", entry.date, { type: "date", required: true })}${selectField("Project", "projectId", entry.projectId, projectChoices(true))}${selectField("Platform", "platform", entry.platform, ["Blog", "Pinterest", "Instagram", "YouTube", "Newsletter", "Other"])}${selectField("Status", "status", entry.status, ["Idea", "Draft", "Scheduled", "Published"])}${textArea("Note", "note", entry.note)}`), saveFooter("save-calendar")); $("#modal-form").dataset.id = entryId || "";
  }
  function openDealForm(dealId = null) {
    const deal = data.deals.find(item => item.id === dealId) || { brand: "", title: "", projectId: data.currentProjectId, amount: "", currency: "USD", deadline: addDays(todayKey, 7), status: "Conversation", note: "" };
    openModal(dealId ? "Edit brand deal" : "Add a brand deal", "Keep practical details visible without losing sight of the creative work.", formBody(`${field("Brand", "brand", deal.brand, { required: true })}${field("Deliverable / title", "title", deal.title, { required: true })}${selectField("Project", "projectId", deal.projectId, projectChoices(true))}${selectField("Status", "status", deal.status, ["Conversation", "Confirmed", "In Production", "Delivered", "Paid"])}${field("Amount", "amount", deal.amount, { type: "number", min: "0", step: "0.01" })}${selectField("Currency", "currency", deal.currency, ["USD", "CNY", "EUR", "GBP"])}${field("Deadline", "deadline", deal.deadline, { type: "date", required: true })}${textArea("Notes", "note", deal.note)}`), saveFooter("save-deal")); $("#modal-form").dataset.id = dealId || "";
  }
  function openInspirationForm(ideaId = null, defaults = {}) {
    const idea = data.inspirations.find(item => item.id === ideaId) || { title: "", content: "", date: ui.timelineAnchor, category: "Visual", projectId: data.currentProjectId, source: "Quick capture", ...defaults };
    openModal(ideaId ? "Edit inspiration" : "Capture a spark", "The original inspiration and its date stay here, even if you turn it into a topic.", formBody(`${field("Title", "title", idea.title, { required: true, full: true })}${textArea("A little more detail", "content", idea.content)}${field("Date", "date", idea.date, { type: "date", required: true })}${selectField("Category", "category", idea.category, [["Visual", "Visual Inspiration"], ["Content", "Content Inspiration"], ["Note", "Quick Notes"]])}${selectField("Project", "projectId", idea.projectId || "", projectChoices(true))}${field("Source", "source", idea.source || "")}`), saveFooter("save-inspiration")); $("#modal-form").dataset.id = ideaId || "";
  }

  function viewSkill(skillId) {
    const skill = data.skills.find(item => item.id === skillId); if (!skill) return;
    openModal(skill.name, `${skill.category} · ${skill.type}`, `<div class="detail-section"><h3>Purpose</h3><p>${e(skill.purpose)}</p></div><div class="detail-section"><h3>What to prepare</h3><p>${e(skill.preparation)}</p></div><div class="detail-section"><h3>Compatibility</h3><p>${e(skill.compatibility)}</p></div><div class="detail-section"><h3>Copyable example</h3><p>${e(skill.example)}</p></div>`, `<span class="footer-note">Favorite does not mean installed</span><button class="text-button compact" type="button" data-action="close-modal">Close</button><button class="text-button compact primary" type="button" data-action="copy-text" data-id="${skill.id}">Copy example</button>`);
  }
  function viewAsset(assetId) {
    const asset = data.assets.find(item => item.id === assetId); if (!asset) return;
    openModal(asset.name, `${asset.type} · ${projectName(asset.projectId)}`, `<div class="detail-section"><h3>Usage</h3><p>${e(asset.usage || "No usage note")}</p></div><div class="detail-section"><h3>${asset.type === "Prompt" ? "Prompt" : "Notes"}</h3><p>${e(asset.note || "No notes")}</p></div>${asset.url ? `<div class="detail-section"><h3>External resource</h3><p>${e(asset.url)}</p></div>` : ""}`, `<span class="footer-note">Text and links only in this preview</span><button class="text-button compact" type="button" data-action="close-modal">Close</button>${asset.note ? `<button class="text-button compact" type="button" data-action="copy-asset" data-id="${asset.id}">Copy text</button>` : ""}${safeUrl(asset.url) ? `<button class="text-button compact primary" type="button" data-action="open-url" data-url="${e(asset.url)}">Open Link ↗</button>` : ""}`);
  }
  function viewReview(reviewId) {
    const review = data.reviews.find(item => item.id === reviewId); if (!review) return;
    const assets = data.assets.filter(asset => asset.projectId && asset.projectId === review.projectId), works = data.works.filter(work => work.projectId === review.projectId), existingTask = data.tasks.find(task => task.sourceReviewId === review.id);
    openModal(review.title, `${formatDate(review.date)} · ${projectName(review.projectId)}`, `<div class="detail-section"><h3>What was difficult?</h3><p>${e(review.problem || "Not recorded")}</p></div><div class="detail-section"><h3>What did you try?</h3><p>${e(review.attempt || "Not recorded")}</p></div><div class="detail-section"><h3>What did you learn?</h3><p>${e(review.lesson || "Not recorded")}</p></div><div class="detail-section"><h3>Next action</h3><p>${e(review.nextAction || "No next action")}</p></div><div class="detail-section"><h3>Related project records</h3><p>${assets.length} assets · ${works.length} works</p><div class="detail-list">${works.map(work => `<button class="search-result" type="button" data-action="preview-work" data-id="${work.id}"><span>▶</span><span><strong>${e(work.title)}</strong><small>Open related work</small></span></button>`).join("")}</div></div>`, `<button class="text-button compact" type="button" data-action="edit-review" data-id="${review.id}">Edit</button>${review.nextAction ? `<button class="text-button compact primary" type="button" data-action="review-to-task" data-id="${review.id}">${existingTask ? "Open linked task" : "Turn into task"}</button>` : `<button class="text-button compact" type="button" data-action="close-modal">Close</button>`}`, true);
  }
  function viewCalendarDay(key) {
    const entries = data.calendar.filter(entry => entry.date === key); ui.selectedDate = key;
    openModal(formatDate(key, { weekday: "long", month: "long", day: "numeric" }), `${entries.length} ${entries.length === 1 ? "entry" : "entries"}`, entries.length ? `<div class="card-list">${entries.map(entry => `<article class="content-card"><div class="card-row"><div class="card-main"><h3>${e(entry.title)}</h3><p>${e(entry.note || "No note")}</p><div class="card-meta"><span class="status-pill">${e(entry.status)}</span><span>${e(entry.platform)}</span><span>${e(projectName(entry.projectId))}</span></div></div><div class="card-actions"><button class="card-action icon-only" type="button" data-action="edit-calendar" data-id="${entry.id}">✎</button><button class="card-action icon-only" type="button" data-action="delete-calendar" data-id="${entry.id}">×</button></div></div></article>`).join("")}</div>` : emptyState("An open day", "Add an entry only when there is something worth planning.", false), `<button class="text-button compact" type="button" data-action="close-modal">Close</button><button class="text-button compact primary" type="button" data-action="calendar-for-selected">＋ Add entry</button>`, true);
  }
  function viewIdeas(key, category) {
    const ideas = data.inspirations.filter(idea => idea.date === key && idea.category === category), categoryName = { Visual: "Visual Inspiration", Content: "Content Inspiration", Note: "Quick Notes" }[category];
    openModal(categoryName, formatDate(key, { weekday: "long", month: "long", day: "numeric" }), `<div class="card-list">${ideas.map(idea => `<article class="content-card"><div class="card-row"><div class="card-main"><h3>${e(idea.title)}</h3><p>${e(idea.content || "No extra detail")}</p><div class="card-meta"><span>${e(idea.source || "Inspiration")}</span><span>${e(projectName(idea.projectId))}</span>${idea.topicId ? "<span class=\"status-pill\">Converted to topic</span>" : ""}</div></div><div class="card-actions"><button class="card-action" type="button" data-action="idea-to-topic" data-id="${idea.id}">${idea.topicId ? "Open topic" : "To topic"}</button><button class="card-action icon-only" type="button" data-action="edit-inspiration" data-id="${idea.id}">✎</button><button class="card-action icon-only" type="button" data-action="delete-inspiration" data-id="${idea.id}">×</button></div></div></article>`).join("")}</div>`, `<button class="text-button compact" type="button" data-action="close-modal">Close</button><button class="text-button compact primary" type="button" data-action="idea-for-cell" data-date="${key}" data-category="${category}">＋ Add here</button>`, true);
  }
  function viewIdea(ideaId) {
    const idea = data.inspirations.find(item => item.id === ideaId); if (!idea) return toast("The source inspiration no longer exists.", true);
    openModal(idea.title, `Source inspiration · ${formatDate(idea.date)}`, `<div class="detail-section"><h3>Original note</h3><p>${e(idea.content || "No extra detail")}</p></div><div class="detail-section"><h3>Source</h3><p>${e(idea.source || "Not recorded")} · ${e({ Visual: "Visual Inspiration", Content: "Content Inspiration", Note: "Quick Notes" }[idea.category])}</p></div>`, `<button class="text-button compact" type="button" data-action="close-modal">Close</button><button class="text-button compact primary" type="button" data-action="edit-inspiration" data-id="${idea.id}">Edit original</button>`);
  }
  function openGlobalSearch() {
    openModal("Search your workspace", "Find tasks, topics, resources, assets, works, and reflections.", `<input class="search-field" style="max-width:none;width:100%;height:39px" id="global-search-input" type="search" placeholder="Type to search everything…"><div id="global-results" class="search-results" style="margin-top:12px"></div>`, `<span class="footer-note">Search stays on this device</span><button class="text-button compact" type="button" data-action="close-modal">Close</button>`, true); renderGlobalResults("");
  }
  function renderGlobalResults(term) {
    const query = term.trim().toLowerCase(), groups = [["Task","✓","planning",data.tasks,"title",item => `${formatDate(item.date)} · ${projectName(item.projectId)}`],["Topic","✎","planning",data.topics,"title",item => `${item.status} · ${item.platform}`],["Tool","⌘","tools",data.tools,"name",item => item.purpose],["Skill","S","skills",data.skills,"name",item => item.purpose],["Asset","▧","assets",data.assets,"name",item => `${item.type} · ${projectName(item.projectId)}`],["Work","▶","works",data.works,"title",item => item.description],["Reflection","R","reviews",data.reviews,"title",item => item.lesson],["Inspiration","✦","home",data.inspirations,"title",item => `${formatDate(item.date)} · ${item.category}`]];
    let results = []; if (query) groups.forEach(([kind,icon,module,records,fieldName,meta]) => records.filter(record => `${record[fieldName] || ""} ${meta(record) || ""}`.toLowerCase().includes(query)).forEach(record => results.push({ kind, icon, module, record, title: record[fieldName], meta: meta(record) }))); results = results.slice(0, 20);
    $("#global-results").innerHTML = !query ? '<div class="empty-state"><h3>What are you looking for?</h3><p>Search across the whole workspace.</p></div>' : results.length ? results.map(result => `<button class="search-result" type="button" data-action="search-result" data-module="${result.module}" data-kind="${result.kind}" data-id="${result.record.id}" data-title="${e(result.title)}"><span>${result.icon}</span><span><strong>${e(result.title)}</strong><small>${result.kind} · ${e(truncate(result.meta, 90))}</small></span></button>`).join("") : '<div class="empty-state"><h3>No matches</h3><p>Try a different word or phrase.</p></div>';
  }
  function openDataManager() {
    const records = DATA_ARRAYS.reduce((sum, key) => sum + data[key].length, 0), bytes = new Blob([JSON.stringify(data)]).size;
    openModal("Your workspace data", "Stored only in this browser. No cloud sync and no automatic Windows file saving.", `<div class="data-summary"><div class="data-stat"><strong>${records}</strong><span>Total records</span></div><div class="data-stat"><strong>${data.projects.length}</strong><span>Projects</span></div><div class="data-stat"><strong>${(bytes / 1024).toFixed(1)} KB</strong><span>Text data</span></div></div><div class="data-actions"><button class="text-button compact primary" type="button" data-action="export-data">Export full text backup</button><button class="text-button compact" type="button" data-action="import-data">Import backup</button><button class="text-button compact danger" type="button" data-action="reset-data">Restore demo data</button></div><div class="data-note">The backup includes projects, tasks, relationships, links, and text notes. This preview does not yet import or store local files. Browser data is not a Windows disk backup; keep an exported copy somewhere safe.</div>${recoveredStorage ? '<div class="data-note">Unreadable saved data was preserved under a separate recovery key.</div>' : ""}`, `<button class="text-button compact" type="button" data-action="close-modal">Done</button>`, true);
  }
  function downloadBackup() {
    const payload = { ...data, exportedAt: new Date().toISOString(), app: "Annie's work station" }, blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" }), url = URL.createObjectURL(blob), link = document.createElement("a");
    link.href = url; link.download = `annies-work-station-backup-${todayKey}.json`; document.body.append(link); link.click(); link.remove(); setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  function importBackup() {
    const input = document.createElement("input"); input.type = "file"; input.accept = "application/json,.json";
    input.addEventListener("change", async () => {
      const file = input.files?.[0]; if (!file) return; if (file.size > 10 * 1024 * 1024) return toast("This text backup is larger than the 10 MB preview limit.", true);
      try {
        const parsed = JSON.parse(await file.text()); if (!validData(parsed)) throw new Error("Invalid backup"); pendingImport = parsed;
        const count = DATA_ARRAYS.reduce((sum, key) => sum + parsed[key].length, 0);
        confirmDialog("Restore this backup?", `${file.name} contains ${count} records and ${parsed.projects.length} projects. Your current workspace will be exported first, then replaced. Nothing is sent online.`, "Export current & restore", () => { downloadBackup(); data = pendingImport; if (!data.projects.some(project => project.id === data.currentProjectId)) data.currentProjectId = data.projects[0].id; save(); ui.module = "home"; ui.previewWorkId = null; closeModal(); renderAll(); toast("Backup restored. Your previous workspace was exported."); });
      } catch { toast("That file is not a valid Annie’s work station backup. Your current data is unchanged.", true); }
    }, { once: true }); input.click();
  }

  function navigate(module, preserveFilters = false) {
    ui.module = module;
    ui.previewWorkId = null;
    ui.previewExpanded = false;
    ui.highlightId = null;
    if (!preserveFilters) {
      ui.search = "";
      ui.category = "All";
      ui.favoritesOnly = false;
      ui.pages = {};
    }
    closeModal();
    renderAll();
    $("#main-canvas").focus({ preventScroll: true });
  }

  async function copyText(text) {
    try {
      await navigator.clipboard.writeText(text);
      toast("Copied to clipboard.");
    } catch {
      const area = document.createElement("textarea");
      area.value = text;
      area.style.position = "fixed";
      area.style.opacity = "0";
      document.body.append(area);
      area.select();
      const success = document.execCommand("copy");
      area.remove();
      toast(success ? "Copied to clipboard." : "Copy failed. Select the text and copy it manually.", !success);
    }
  }

  function deleteRecord(collection, id, label, callback) {
    const record = data[collection].find(item => item.id === id);
    if (!record) return;
    confirmDialog(`Delete ${label}?`, `“${record.title || record.name || record.brand}” will be removed from this browser. Export a backup first if you may need it later.`, "Delete", () => {
      data[collection] = data[collection].filter(item => item.id !== id);
      callback?.();
      save();
      closeModal();
      renderAll();
      toast(`${label} deleted.`);
    }, true);
  }

  document.addEventListener("click", async event => {
    const button = event.target.closest("[data-action]");
    if (!button) return;
    const action = button.dataset.action;
    const id = button.dataset.id;
    if (action === "backdrop-close") {
      if (event.target.classList.contains("modal-backdrop")) closeModal();
      return;
    }
    if (action === "close-modal") return closeModal();
    if (action === "confirm-yes") {
      const callback = pendingConfirm;
      pendingConfirm = null;
      callback?.();
      return;
    }
    if (action === "navigate") return navigate(button.dataset.module);
    if (action === "global-search") return openGlobalSearch();
    if (action === "data-manager") return openDataManager();
    if (action === "fullscreen") {
      try {
        if (document.fullscreenElement) await document.exitFullscreen();
        else await document.documentElement.requestFullscreen();
      } catch { toast("Fullscreen is not available in this browser context.", true); }
      return;
    }
    if (action === "add-project") return openProjectForm();
    if (action === "edit-project") return openProjectForm(data.currentProjectId);
    if (action === "continue-project") {
      ui.planningTab = "tasks";
      ui.selectedDate = todayKey;
      return navigate("planning");
    }
    if (action === "week-day") {
      ui.selectedDate = button.dataset.date;
      ui.planningTab = "tasks";
      return navigate("planning");
    }
    if (action === "add-task") return openTaskForm(null, { date: ui.module === "planning" ? ui.selectedDate : todayKey });
    if (action === "edit-task") return openTaskForm(id);
    if (action === "toggle-task") {
      const task = data.tasks.find(item => item.id === id);
      if (!task) return;
      task.done = !task.done;
      task.completedAt = task.done ? new Date().toISOString() : null;
      save();
      renderAll();
      return;
    }
    if (action === "delete-task") return deleteRecord("tasks", id, "task");
    if (action === "task-tab") {
      ui.taskTab = button.dataset.tab;
      ui.taskPage = 1;
      return renderToday();
    }
    if (action === "today-page") {
      ui.taskPage = Math.max(1, Number(button.dataset.page));
      return renderToday();
    }
    if (action === "move-task-today") {
      const task = data.tasks.find(item => item.id === id);
      if (task) task.date = todayKey;
      save();
      renderAll();
      return toast("Task moved to today. Its progress now counts toward today.");
    }
    if (action === "planning-tab") {
      const labels = { "Daily To-dos": "tasks", "Topic Pool": "topics", "Content Calendar": "calendar", "Brand Deals": "deals" };
      ui.planningTab = labels[button.dataset.value];
      ui.search = "";
      ui.category = "All";
      return renderMain();
    }
    if (action === "page") {
      ui.pages[button.dataset.key] = Math.max(1, Number(button.dataset.page));
      return renderMain();
    }
    if (action === "clear-filters") {
      ui.search = "";
      ui.category = "All";
      ui.favoritesOnly = false;
      return renderMain();
    }
    if (action === "add-topic") return openTopicForm();
    if (action === "edit-topic") return openTopicForm(id);
    if (action === "delete-topic") return deleteRecord("topics", id, "topic", () => data.inspirations.forEach(idea => { if (idea.topicId === id) idea.topicId = null; }));
    if (action === "view-idea") return viewIdea(id);
    if (action === "tool-group") {
      ui.toolGroup = button.dataset.value;
      ui.category = "All";
      ui.search = "";
      ui.pages.tools = 1;
      return renderMain();
    }
    if (action === "skill-category" || action === "asset-category") {
      ui.category = button.dataset.value;
      ui.pages[ui.module] = 1;
      return renderMain();
    }
    if (action === "toggle-favorites") {
      ui.favoritesOnly = !ui.favoritesOnly;
      ui.pages[ui.module] = 1;
      return renderMain();
    }
    if (action === "favorite-tool" || action === "favorite-skill") {
      const collection = action === "favorite-tool" ? "tools" : "skills";
      const record = data[collection].find(item => item.id === id);
      record.favorite = !record.favorite;
      save();
      renderNavigation();
      renderMain();
      return;
    }
    if (action === "add-tool") return openToolForm();
    if (action === "edit-tool") return openToolForm(id);
    if (action === "delete-tool") return deleteRecord("tools", id, "resource");
    if (action === "view-skill") return viewSkill(id);
    if (action === "copy-text") {
      const skill = data.skills.find(item => item.id === id);
      if (skill) await copyText(skill.example);
      return;
    }
    if (action === "copy-asset") {
      const asset = data.assets.find(item => item.id === id);
      if (asset) await copyText(asset.note);
      return;
    }
    if (action === "open-url") {
      const url = safeUrl(button.dataset.url);
      if (url) window.open(url, "_blank", "noopener,noreferrer");
      else toast("No valid web address is available.", true);
      return;
    }
    if (action === "add-asset") return openAssetForm();
    if (action === "view-asset") return viewAsset(id);
    if (action === "edit-asset") return openAssetForm(id);
    if (action === "delete-asset") return deleteRecord("assets", id, "asset");
    if (action === "add-work") return openWorkForm();
    if (action === "edit-work") return openWorkForm(id);
    if (action === "delete-work") return deleteRecord("works", id, "work", () => { if (ui.previewWorkId === id) ui.previewWorkId = null; });
    if (action === "preview-work") {
      ui.module = "works";
      ui.previewWorkId = id;
      ui.previewExpanded = false;
      closeModal();
      renderNavigation();
      renderMain();
      return;
    }
    if (action === "close-preview") {
      ui.previewWorkId = null;
      ui.previewExpanded = false;
      return renderMain();
    }
    if (action === "refresh-preview") {
      renderMain();
      return toast("Preview refreshed.");
    }
    if (action === "expand-preview") {
      ui.previewExpanded = !ui.previewExpanded;
      return renderMain();
    }
    if (action === "add-review") return openReviewForm();
    if (action === "view-review") return viewReview(id);
    if (action === "edit-review") return openReviewForm(id);
    if (action === "delete-review") return deleteRecord("reviews", id, "reflection", () => data.tasks.forEach(task => { if (task.sourceReviewId === id) task.sourceReviewId = null; }));
    if (action === "review-to-task") {
      const review = data.reviews.find(item => item.id === id);
      if (!review) return;
      const existing = data.tasks.find(task => task.sourceReviewId === review.id);
      if (existing) {
        toast("This next action already has a linked task.");
        return openTaskForm(existing.id);
      }
      return openTaskForm(null, { title: review.nextAction, projectId: review.projectId || data.currentProjectId, date: todayKey, sourceReviewId: review.id });
    }
    if (action === "calendar-prev" || action === "calendar-next") {
      const month = parseDate(`${ui.calendarMonth}-01`);
      month.setMonth(month.getMonth() + (action === "calendar-next" ? 1 : -1));
      ui.calendarMonth = `${month.getFullYear()}-${pad(month.getMonth() + 1)}`;
      return renderMain();
    }
    if (action === "calendar-day") return viewCalendarDay(button.dataset.date);
    if (action === "add-calendar") return openCalendarForm(null, ui.selectedDate);
    if (action === "calendar-for-selected") return openCalendarForm(null, ui.selectedDate);
    if (action === "edit-calendar") return openCalendarForm(id);
    if (action === "delete-calendar") return deleteRecord("calendar", id, "calendar entry");
    if (action === "add-deal") return openDealForm();
    if (action === "edit-deal") return openDealForm(id);
    if (action === "delete-deal") return deleteRecord("deals", id, "brand deal");
    if (action === "timeline-range") {
      ui.timelineRange = button.dataset.range;
      return renderTimeline();
    }
    if (action === "timeline-prev" || action === "timeline-next") {
      const direction = action === "timeline-next" ? 1 : -1;
      if (ui.timelineRange === "day") ui.timelineAnchor = addDays(ui.timelineAnchor, direction);
      else if (ui.timelineRange === "week") ui.timelineAnchor = addDays(ui.timelineAnchor, direction * 7);
      else {
        const date = parseDate(ui.timelineAnchor);
        date.setMonth(date.getMonth() + direction);
        ui.timelineAnchor = dateKey(date);
      }
      return renderTimeline();
    }
    if (action === "timeline-today") {
      ui.timelineAnchor = todayKey;
      return renderTimeline();
    }
    if (action === "add-inspiration") return openInspirationForm(null, { date: ui.timelineAnchor });
    if (action === "inspiration-cell") {
      const ideas = data.inspirations.filter(idea => idea.date === button.dataset.date && idea.category === button.dataset.category);
      if (ideas.length) return viewIdeas(button.dataset.date, button.dataset.category);
      return openInspirationForm(null, { date: button.dataset.date, category: button.dataset.category });
    }
    if (action === "idea-for-cell") return openInspirationForm(null, { date: button.dataset.date, category: button.dataset.category });
    if (action === "edit-inspiration") return openInspirationForm(id);
    if (action === "delete-inspiration") return deleteRecord("inspirations", id, "inspiration");
    if (action === "idea-to-topic") {
      const idea = data.inspirations.find(item => item.id === id);
      if (!idea) return;
      let topic = idea.topicId ? data.topics.find(item => item.id === idea.topicId) : null;
      if (!topic) {
        topic = { id: uid("topic"), title: idea.title, content: idea.content, status: "Idea", platform: "Blog", sourceIdeaId: idea.id };
        data.topics.push(topic);
        idea.topicId = topic.id;
        save();
        toast("Topic created. The original inspiration remains on its date.");
      } else toast("Opened the existing linked topic.");
      ui.planningTab = "topics";
      navigate("planning");
      ui.highlightId = topic.id;
      ui.search = topic.title;
      renderMain();
      return;
    }
    if (action === "search-result") {
      const kind = button.dataset.kind;
      if (kind === "Topic") ui.planningTab = "topics";
      if (kind === "Task") {
        ui.planningTab = "tasks";
        const task = data.tasks.find(item => item.id === id);
        if (task) ui.selectedDate = task.date;
      }
      if (kind === "Tool") {
        const tool = data.tools.find(item => item.id === id);
        if (tool) ui.toolGroup = tool.group;
      }
      if (kind === "Asset") {
        const asset = data.assets.find(item => item.id === id);
        if (asset) data.currentProjectId = asset.projectId;
      }
      if (kind === "Inspiration") {
        const idea = data.inspirations.find(item => item.id === id);
        closeModal();
        if (idea) viewIdea(id);
        return;
      }
      navigate(button.dataset.module);
      ui.search = button.dataset.title;
      renderAll();
      return;
    }
    if (action === "export-data") {
      downloadBackup();
      return toast("Full text backup exported.");
    }
    if (action === "import-data") return importBackup();
    if (action === "reset-data") {
      confirmDialog("Restore the demo workspace?", "Your current workspace will be exported first. Then all browser records will be replaced by the original English demo data.", "Export current & restore", () => {
        downloadBackup();
        data = window.CreativeDemo.create();
        save();
        closeModal();
        navigate("home");
        toast("Demo workspace restored.");
      }, true);
      return;
    }

    const saveActions = {
      "save-project": () => {
        const values = formValues();
        if (!values) return;
        const project = data.projects.find(item => item.id === $("#modal-form").dataset.id);
        if (project) Object.assign(project, { name: values.name.trim(), stage: values.stage });
        else {
          const created = { id: uid("project"), name: values.name.trim(), stage: values.stage, createdAt: new Date().toISOString() };
          data.projects.push(created);
          data.currentProjectId = created.id;
        }
      },
      "save-task": () => {
        const values = formValues();
        if (!values) return;
        const task = data.tasks.find(item => item.id === $("#modal-form").dataset.id);
        if (task) Object.assign(task, { title: values.title.trim(), date: values.date, projectId: values.projectId || null });
        else data.tasks.push({ id: uid("task"), title: values.title.trim(), date: values.date, projectId: values.projectId || null, done: false, createdAt: new Date().toISOString(), completedAt: null, sourceReviewId: values.sourceReviewId || null });
        ui.selectedDate = values.date;
      },
      "save-topic": () => {
        const values = formValues();
        if (!values) return;
        const topic = data.topics.find(item => item.id === $("#modal-form").dataset.id);
        if (topic) Object.assign(topic, values);
        else data.topics.push({ id: uid("topic"), ...values, sourceIdeaId: null });
      },
      "save-tool": () => {
        const values = formValues();
        if (!values) return false;
        if (!safeUrl(values.url)) {
          toast("Enter a complete http:// or https:// address.", true);
          return false;
        }
        const tool = data.tools.find(item => item.id === $("#modal-form").dataset.id);
        if (tool) Object.assign(tool, values, { url: safeUrl(values.url) });
        else data.tools.push({ id: uid("tool"), ...values, url: safeUrl(values.url), favorite: false, custom: true });
        ui.toolGroup = values.group;
      },
      "save-asset": () => {
        const values = formValues();
        if (!values) return;
        if (values.url && !safeUrl(values.url)) {
          toast("Enter a complete http:// or https:// address, or leave the URL empty.", true);
          return false;
        }
        values.url = safeUrl(values.url);
        const asset = data.assets.find(item => item.id === $("#modal-form").dataset.id);
        if (asset) Object.assign(asset, values);
        else data.assets.push({ id: uid("asset"), ...values, createdAt: new Date().toISOString() });
      },
      "save-work": () => {
        const values = formValues();
        if (!values) return;
        if (values.url && !safeUrl(values.url)) {
          toast("Enter a complete http:// or https:// address, or leave the URL empty.", true);
          return false;
        }
        values.url = safeUrl(values.url);
        const work = data.works.find(item => item.id === $("#modal-form").dataset.id);
        if (work) Object.assign(work, values);
        else data.works.push({ id: uid("work"), ...values, cover: "" });
      },
      "save-review": () => {
        const values = formValues();
        if (!values) return;
        values.projectId ||= null;
        values.tags = values.tags.split(",").map(tag => tag.trim()).filter(Boolean);
        const review = data.reviews.find(item => item.id === $("#modal-form").dataset.id);
        if (review) Object.assign(review, values);
        else data.reviews.push({ id: uid("review"), ...values });
      },
      "save-calendar": () => {
        const values = formValues();
        if (!values) return;
        values.projectId ||= null;
        const entry = data.calendar.find(item => item.id === $("#modal-form").dataset.id);
        if (entry) Object.assign(entry, values);
        else data.calendar.push({ id: uid("calendar"), ...values });
        ui.selectedDate = values.date;
        ui.calendarMonth = values.date.slice(0, 7);
      },
      "save-deal": () => {
        const values = formValues();
        if (!values) return;
        values.projectId ||= null;
        const deal = data.deals.find(item => item.id === $("#modal-form").dataset.id);
        if (deal) Object.assign(deal, values);
        else data.deals.push({ id: uid("deal"), ...values });
      },
      "save-inspiration": () => {
        const values = formValues();
        if (!values) return;
        values.projectId ||= null;
        const idea = data.inspirations.find(item => item.id === $("#modal-form").dataset.id);
        if (idea) Object.assign(idea, values);
        else data.inspirations.push({ id: uid("idea"), ...values, topicId: null });
        ui.timelineAnchor = values.date;
      }
    };
    if (saveActions[action]) {
      const result = saveActions[action]();
      if (result === false || !$("#modal-form")) return;
      save();
      closeModal();
      renderAll();
      toast("Saved in this browser.");
    }
  });

  document.addEventListener("change", event => {
    const target = event.target;
    if (target.id === "project-select") {
      data.currentProjectId = target.value;
      ui.taskPage = 1;
      ui.pages = {};
      save();
      renderAll();
    } else if (target.id === "stage-select") {
      currentProject().stage = target.value;
      save();
      renderToolbar();
      toast("Project stage updated manually.");
    } else if (target.id === "category-select") {
      ui.category = target.value;
      ui.pages[ui.module] = 1;
      renderMain();
    } else if (target.id === "planning-date") {
      ui.selectedDate = target.value;
      ui.pages["planning-tasks"] = 1;
      renderMain();
      renderToolbar();
    } else if (target.id === "calendar-month") {
      ui.calendarMonth = target.value;
      renderMain();
    }
  });

  document.addEventListener("input", event => {
    if (event.target.id === "module-search") {
      clearTimeout(searchTimer);
      const value = event.target.value;
      searchTimer = setTimeout(() => {
        ui.search = value;
        ui.pages[ui.module] = 1;
        ui.pages[`planning-${ui.planningTab}`] = 1;
        renderMain();
        const input = $("#module-search");
        if (input) {
          input.focus();
          input.setSelectionRange(value.length, value.length);
        }
      }, 100);
    } else if (event.target.id === "global-search-input") renderGlobalResults(event.target.value);
  });

  document.addEventListener("keydown", event => {
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
      event.preventDefault();
      openGlobalSearch();
    } else if (event.key === "Escape") {
      if ($("#modal-root").children.length) closeModal();
      else if (ui.previewExpanded) {
        ui.previewExpanded = false;
        renderMain();
      }
    }
  });

  let resizeTimer;
  window.addEventListener("resize", () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(renderToday, 120);
  });

  setInterval(() => {
    const nextToday = dateKey(new Date());
    if (nextToday !== todayKey) {
      todayKey = nextToday;
      ui.selectedDate = todayKey;
      renderAll();
    }
  }, 60000);

  save();
  renderAll();
  if (recoveredStorage) setTimeout(() => toast("Unreadable saved data was preserved separately. Demo data is now open.", true), 300);
})();
