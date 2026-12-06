(function () {
  "use strict";

  const TASKS_URL = "assets/tasks-data.json";
  const RELEASE_URL = "assets/release.json";
  const CURRENT_RELEASE = (() => {
    try {
      return new URL(document.currentScript?.src || "", location.href).searchParams.get("v") || "";
    } catch (_) {
      return "";
    }
  })();
  function syncPresentationHeader() {
    const root = document.documentElement;
    const measurements = [
      ['.topbar', '--presentation-header-height'],
      ['.ux-nav-groups', '--presentation-nav-height'],
      ['.chapter-footer', '--presentation-footer-height']
    ];
    measurements.forEach(([selector, variable]) => {
      const node = document.querySelector(selector);
      if (node) root.style.setProperty(variable, `${Math.ceil(node.getBoundingClientRect().height)}px`);
    });
  }
  window.addEventListener('resize', syncPresentationHeader);
  document.addEventListener('fullscreenchange', syncPresentationHeader);
  document.addEventListener('webkitfullscreenchange', syncPresentationHeader);
  document.addEventListener('DOMContentLoaded', () => {
    const observer = new ResizeObserver(syncPresentationHeader);
    ['.topbar', '.ux-nav-groups', '.chapter-footer'].forEach(selector => {
      const node = document.querySelector(selector);
      if (node) observer.observe(node);
    });
    new MutationObserver(syncPresentationHeader).observe(document.documentElement, {attributes: true, attributeFilter: ['class']});
    document.fonts?.ready.then(syncPresentationHeader);
    syncPresentationHeader();
  });
  const NAV_GROUPS = [
    ["من نحن", ["about"]],
    ["الملخص التنفيذي", ["overview", "performance", "achievements"]],
    ["المتعامل والقنوات", ["methodology", "coverage", "channels", "contact-center", "practices", "tajawob"]],
    ["التنفيذ", ["operational-plan", "work-tracker", "risk-register"]],
    ["الحوكمة والمبادرات", ["directorate", "committees", "projects", "community-line"]],
    ["المركز الإعلامي", ["media-center", "service-achievements", "recognitions"]],
    ["التواصل والإعلام", ["communications"]]
  ];

  const $ = (selector, context = document) => context.querySelector(selector);
  const $$ = (selector, context = document) => Array.from(context.querySelectorAll(selector));

  async function ensureCurrentRelease() {
    if (!CURRENT_RELEASE) return;
    try {
      const response = await fetch(`${RELEASE_URL}?t=${Date.now()}`, { cache: "no-store" });
      if (!response.ok) return;
      const manifest = await response.json();
      if (!manifest.revision || manifest.revision === CURRENT_RELEASE) return;
      const target = new URL(location.href);
      target.searchParams.set("release", manifest.revision);
      location.replace(target.href);
    } catch (_) {
      // Keep the current view available if the release check is temporarily unreachable.
    }
  }

  function escapeHtml(value) {
    return String(value).replace(/[&<>'"]/g, character => ({
      "&": "&amp;", "<": "&lt;", ">": "&gt;", "'": "&#39;", '"': "&quot;"
    })[character]);
  }

  function addSectionSearch(navigation, targets) {
    const trigger = document.createElement("button");
    trigger.type = "button";
    trigger.className = "ux-section-search";
    trigger.textContent = "بحث الأقسام";
    trigger.setAttribute("aria-haspopup", "dialog");
    navigation.append(trigger);

    const dialog = document.createElement("dialog");
    dialog.className = "reading-dialog";
    dialog.setAttribute("aria-labelledby", "section-search-title");
    dialog.innerHTML = `<header><h2 data-calculated id="section-search-title">بحث في أقسام المنصة</h2><form method="dialog"><button aria-label="إغلاق البحث">×</button></form></header>
      <input type="search" aria-label="اسم القسم" placeholder="اكتب اسم القسم أو التبويب" autocomplete="off">
      <output aria-live="polite"></output><div class="reading-results"></div>`;
    document.body.append(dialog);
    const input = dialog.querySelector("input");
    const results = dialog.querySelector(".reading-results");
    const normalize = text => text.normalize("NFKC").replace(/[\u064B-\u065F\u0670ـ]/g, "").replace(/[أإآ]/g, "ا").replace(/ى/g, "ي").trim();
    function render() {
      const fragment = document.createDocumentFragment();
      const words = normalize(input.value).split(/\s+/);
      let count = 0;
      targets.forEach(link => {
        const group = link.closest("details").querySelector("summary").firstChild.textContent;
        const label = link.textContent.trim();
        const haystack = normalize(group + " " + label);
        if (!words.every(word => haystack.includes(word))) return;
        const row = document.createElement("button");
        row.type = "button";
        const title = document.createElement("b");
        const category = document.createElement("small");
        title.textContent = label;
        category.textContent = group;
        row.append(title, category);
        row.onclick = () => {
          dialog.close();
          link.click();
          const id = link.hash.slice(1);
          const heading = document.getElementById(id)?.querySelector("h1,h2");
          if (heading && !document.querySelector(".spf-secure-modal.open")) {
            heading.tabIndex = -1;
            heading.focus({preventScroll:true});
          }
        };
        fragment.append(row);
        count++;
      });
      results.replaceChildren(fragment);
      dialog.querySelector("output").textContent = count ? `الأقسام المطابقة · ${count}` : "لم نجد قسماً بهذا الاسم. جرّب كلمة أقصر.";
    }
    trigger.onclick = () => {input.value = ""; render(); dialog.showModal(); input.focus();};
    input.addEventListener("input", render);
    input.addEventListener("keydown", e => {
      if (e.key === "ArrowDown") {e.preventDefault(); results.querySelector("button")?.focus();}
      if (e.key === "Enter") {e.preventDefault(); results.querySelector("button")?.click();}
    });
    document.addEventListener("keydown", e => {
      if (!(e.ctrlKey || e.metaKey) || e.key.toLowerCase() !== "k" || e.target.isContentEditable ||
          e.target.closest("input,textarea,select,dialog") || document.querySelector("dialog[open],.modal.open,.spf-secure-modal.open") ||
          !trigger.getClientRects().length) return;
      e.preventDefault(); trigger.click();
    });
  }

  function connectHeadlineMetrics() {
    const destinations = [
      ["channels", "استعرض قنوات الخدمة"],
      ["performance", "استعرض حجم الأعمال"],
      ["performance", "استعرض نتائج الأداء"],
      ["coverage", "استعرض شبكة الوصول"]
    ];
    const cards = document.querySelectorAll("#heroMetrics > .metric-card");
    destinations.forEach(([id,label], index) => {
      const link = document.querySelector('.top-navigation a[href="#' + id + '"]');
      if (!link || !cards[index]) return;
      const action = document.createElement("button");
      action.className = "reading-drill";
      action.type = "button";
      action.textContent = label + " ←";
      action.onclick = () => {
        link.click();
        const heading = document.getElementById(id)?.querySelector("h1,h2");
        if (heading) {heading.tabIndex=-1; heading.focus({preventScroll:true});}
      };
      cards[index].append(action);
    });
  }

  function addWorkforceComparison() {
    const chart = document.querySelector("#directorate .unit-distribution .unit-bars");
    if (!chart) return;
    const sources = Array.from(chart.children).filter(row=>row.querySelector("span b"));
    if (sources.length < 2) return;
    const comparison = document.createElement("details");
    comparison.className = "workforce-compare";
    comparison.innerHTML = `<summary>قارن عدد الموظفين بين وحدتين</summary><div class="workforce-pair"></div>`;
    chart.before(comparison);
    const picks = [];
    const names = row=>Array.from(row.querySelector("span").childNodes).filter(n=>n.nodeType===Node.TEXT_NODE).map(n=>n.textContent.trim()).join(" ").trim();
    for (let side=0;side<2;side++) {
      const column = document.createElement("div");
      const select = document.createElement("select");
      select.setAttribute("aria-label",side ? "الوحدة الثانية" : "الوحدة الأولى");
      sources.forEach((row,i)=>select.add(new Option(names(row),String(i))));
      select.selectedIndex=side;
      const value = document.createElement("output");
      const unit = document.createElement("span");
      unit.dataset.calculated = "true"; unit.textContent = "عدد الموظفين";
      column.append(select,unit,value); comparison.lastElementChild.append(column);
      picks.push({select,value});
      select.addEventListener("change",render);
    }
    function render(){
      picks.forEach(({select,value},i)=>{
        Array.from(select.options).forEach((option,j)=>{
          option.disabled = j === picks[1-i].select.selectedIndex;
          option.textContent = names(sources[j]);
        });
        value.textContent = sources[select.selectedIndex].querySelector("b").textContent.trim() || "—";
      });
    }
    comparison.addEventListener("toggle",render);
    const observer = new MutationObserver(render);
    observer.observe(chart,{subtree:true,childList:true,characterData:true});
    render();
  }

  function addExecutiveComparison() {
    const overview = document.querySelector("#overview.executive-hero");
    const cards = Array.from(document.querySelectorAll("#performance .component-card"))
      .filter(card => card.querySelectorAll(".quarter-result-row > div").length === 2);
    if (!overview || !cards.length) return;
    const panel = document.createElement("aside");
    panel.className = "executive-compare";
    panel.setAttribute("aria-labelledby", "executive-compare-title");
    panel.innerHTML = `<h3 id="executive-compare-title" data-calculated>الأداء بين ربعين</h3>
      <label><select aria-label="مؤشر المقارنة الربعية"></select></label>
      <div class="executive-plot" aria-live="polite" aria-atomic="true">
        <div class="executive-bars"></div><output></output>
      </div><button type="button">تفاصيل الأداء ←</button>`;
    overview.append(panel);
    const select = panel.querySelector("select");
    const rows = panel.querySelector(".executive-bars");
    const difference = panel.querySelector("output");
    cards.forEach((card,i) => select.add(new Option("", String(i))));
    function render() {
      cards.forEach((card,i) => { select.options[i].textContent = card.querySelector("h3")?.textContent.trim() || "—"; });
      const source = cards[select.selectedIndex].querySelectorAll(".quarter-result-row > div");
      rows.replaceChildren();
      const values = Array.from(source, quarter => {
        const row = document.createElement("div");
        const caption = document.createElement("span");
        const number = document.createElement("bdi");
        const track = document.createElement("i");
        const bar = document.createElement("i");
        caption.dataset.calculated = "true";
        caption.textContent = quarter.querySelector("small")?.textContent.trim() || "—";
        number.textContent = quarter.querySelector("b")?.textContent.trim() || "—";
        const parsed = number.textContent.replace(/[٠-٩]/g, d=>d.charCodeAt(0)-1632)
          .replace("٫",".").match(/^(\d+(?:\.\d+)?)\s*[%٪]$/);
        const value = parsed && Number(parsed[1]) <= 100 ? Number(parsed[1]) : null;
        track.setAttribute("aria-hidden","true");
        if (value !== null) { bar.style.inlineSize = value + "%"; track.append(bar); }
        else track.hidden = true;
        row.append(caption, number, track);
        rows.append(row);
        return value;
      });
      difference.hidden = values.includes(null);
      if (!difference.hidden) {
        const change = Number((values[1] - values[0]).toFixed(2));
        difference.textContent = change === 0 ? "استقرار بين الربعين" :
          (change > 0 ? "ارتفاع بمقدار " : "انخفاض بمقدار ") + Math.abs(change) + (Number.isInteger(change) && Math.abs(change) >= 3 && Math.abs(change) <= 10 ? " نقاط مئوية" : " نقطة مئوية");
      }
    }
    select.onchange = render;
    panel.querySelector("button").onclick = () => {
      document.querySelector('.top-navigation a[href="#performance"]')?.click();
      const title = document.querySelector("#performance h2");
      if (title) { title.tabIndex = -1; title.focus({preventScroll:true}); }
    };
    const observer = new MutationObserver(render);
    cards.forEach(card => observer.observe(card, {childList:true, characterData:true, subtree:true}));
    render();
  }

  function addQuarterComparison() {
    const region = document.querySelector("#performance .kpi-components");
    if (!region) return;
    const cards = Array.from(region.querySelectorAll(".component-card")).filter(card => card.querySelector(".quarter-result-row > div"));
    if (!cards.length) return;
    const open = document.createElement("button");
    open.className = "reading-action";
    open.type = "button";
    open.textContent = "مقارنة النتائج الربعية";
    open.setAttribute("aria-haspopup", "dialog");
    region.before(open);
    const dialog = document.createElement("dialog");
    dialog.className = "reading-dialog comparison-dialog";
    dialog.setAttribute("aria-labelledby", "quarter-comparison-title");
    dialog.innerHTML = `<header><h2 data-calculated id="quarter-comparison-title">مقارنة النتائج الربعية</h2><form method="dialog"><button aria-label="إغلاق المقارنة">×</button></form></header>
      <label>المؤشر<select></select></label><div class="reading-chart" aria-live="polite"></div>`;
    document.body.append(dialog);
    const select = dialog.querySelector("select");
    function render() {
      const chart = dialog.querySelector(".reading-chart");
      chart.replaceChildren();
      const card = cards[select.selectedIndex];
      for (const source of card.querySelectorAll(".quarter-result-row > div")) {
        const row = document.createElement("div");
        const title = document.createElement("span");
        const value = document.createElement("bdi");
        title.dataset.calculated = "true";
        title.textContent = source.querySelector("small")?.textContent.trim() || "";
        value.textContent = source.querySelector("b")?.textContent.trim() || "—";
        row.append(title, value);
        const decimal = value.textContent.replace(/[٠-٩]/g, n => n.charCodeAt(0)-1632).replace("٫",".").match(/^(\d+(?:\.\d+)?)\s*[%٪]$/);
        if (decimal && Number(decimal[1]) <= 100) {
          const track = document.createElement("div");
          track.className = "reading-track";
          track.setAttribute("aria-hidden","true");
          const bar = document.createElement("i");
          bar.style.inlineSize = decimal[1]+"%";
          track.append(bar); row.append(track);
        }
        chart.append(row);
      }
    }
    open.onclick = () => {
      select.replaceChildren(...cards.map((card,i) => new Option(card.querySelector("h3").textContent, String(i))));
      render(); dialog.showModal();
    };
    select.onchange = render;
  }

  function buildGroupedNavigation() {
    const source = $(".top-navigation");
    if (!source || $(".ux-nav-groups")) return;

    const originalLinks = new Map(
      $$("a[href^='#']", source).map(link => [link.getAttribute("href").slice(1), link])
    );
    const navigation = document.createElement("nav");
    navigation.className = "ux-nav-groups";
    navigation.setAttribute("aria-label", "التنقل المختصر بين أقسام المنصة");

    NAV_GROUPS.forEach(([label, ids]) => {
      const available = ids.filter(id => originalLinks.has(id));
      if (!available.length) return;
      const details = document.createElement("details");
      details.dataset.sections = available.join(" ");
      details.innerHTML = `<summary>${escapeHtml(label)}<span aria-hidden="true">⌄</span></summary><div class="ux-nav-menu"></div>`;
      const menu = $(".ux-nav-menu", details);
      if (label === "التواصل والإعلام") {
        const original = originalLinks.get("communications");
        const subTabs = [
          ["intro", "نبذة عامة"],
          ["strategy", "التوجه الاستراتيجي"],
          ["channels", "المنصات والوصول"],
          ["community", "التواصل المجتمعي"],
          ["performance", "الأداء والمؤشرات"],
          ["coordination", "التحديات والتكامل"],
          ["savings", "نظام الادخار"]
        ];
        subTabs.forEach(([id, name]) => {
          const link = document.createElement("a");
          link.href = "#communications";
          link.dataset.commTab = id;
          link.textContent = name;
          link.addEventListener("click", event => {
            event.preventDefault();
            original.click();
            window.dispatchEvent(new CustomEvent("spf:communications-tab", { detail: { tab: id } }));
            details.open = false;
          });
          menu.appendChild(link);
        });
        navigation.appendChild(details);
        return;
      }
      available.forEach(id => {
        const original = originalLinks.get(id);
        const link = document.createElement("a");
        link.href = `#${id}`;
        link.textContent = original.textContent.trim();
        link.addEventListener("click", event => {
          event.preventDefault();
          original.click();
          details.open = false;
        });
        menu.appendChild(link);
      });
      navigation.appendChild(details);
    });

    // Reuse the same links (including the communications sub-tabs) in the compact navigator.
    const jump = document.createElement("select");
    jump.className = "ux-nav-jump";
    jump.setAttribute("aria-label", "انتقل إلى قسم");
    const targets = [];
    for (const group of navigation.querySelectorAll("details")) {
      const options = document.createElement("optgroup");
      options.label = group.querySelector("summary").firstChild.textContent;
      for (const link of group.querySelectorAll("a")) {
        options.append(new Option(link.textContent, String(targets.length)));
        targets.push(link);
      }
      jump.append(options);
    }
    jump.addEventListener("change", () => targets[jump.selectedIndex]?.click());
    navigation.prepend(jump);
    addSectionSearch(navigation, targets);
    source.after(navigation);
    document.documentElement.classList.add("ux-enhanced");
    const closeOthers = event => {
      const opened = event.target.closest("details");
      if (!opened?.open) return;
      $$("details", navigation).forEach(item => { if (item !== opened) item.open = false; });
    };
    navigation.addEventListener("toggle", closeOthers, true);
    document.addEventListener("click", event => {
      if (!event.target.closest(".ux-nav-groups")) $$("details[open]", navigation).forEach(item => { item.open = false; });
    });

    const sync = () => {
      const activeId = (location.hash || "#overview").slice(1);
      $$("details", navigation).forEach(group => {
        const active = group.dataset.sections.split(" ").includes(activeId);
        group.classList.toggle("active", active);
        $$("a", group).forEach(link => {
          const current = link.dataset.commTab ? activeId === "communications" && link.dataset.commTab === (window.__SPF_COMM_TAB__ || "intro") : link.getAttribute("href") === `#${activeId}`;
          link.classList.toggle("active", current);
          if (current) link.setAttribute("aria-current", "page"); else link.removeAttribute("aria-current");
        });
      });
      const index = targets.findIndex(link => link.getAttribute("aria-current") === "page");
      if (index >= 0) jump.selectedIndex = index;
      const skip = $(".ux-skip-link");
      if (skip) skip.href = `#${activeId}`;
    };
    window.addEventListener("spf:chapter-changed", sync);
    window.addEventListener("spf:communications-changed", sync);
    window.addEventListener("hashchange", sync);
    window.addEventListener("popstate", sync);
    source.addEventListener("click", () => setTimeout(sync, 0));
    sync();
  }

  function addAccessibilityAids() {
    if (!$(".ux-skip-link")) {
      const skip = document.createElement("a");
      skip.className = "ux-skip-link";
      skip.href = location.hash || "#overview";
      skip.textContent = "تجاوز إلى محتوى القسم";
      skip.addEventListener("click", () => {
        const section = $(skip.getAttribute("href"));
        if (section) {
          section.tabIndex = -1;
          setTimeout(() => section.focus({ preventScroll: true }), 0);
        }
      });
      document.body.prepend(skip);
    }

    $$("img:not([loading])").forEach((image, index) => {
      if (index > 2 && !image.closest("#overview")) image.loading = "lazy";
    });
  }

  function arabicDate(iso) {
    const date = new Date(iso);
    if (Number.isNaN(date.getTime())) return "";
    return new Intl.DateTimeFormat("ar-OM-u-nu-latn", {
      day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Muscat"
    }).format(date);
  }

  function taskSummary(tasks) {
    const summary = { total: tasks.length, done: 0, active: 0, late: 0, risk: 0, progress: 0, pending: 0 };
    tasks.forEach(task => {
      if (task.status === "منجز") { summary.done += 1; return; }
      summary.active += 1;
      const pct = Number(task.pct);
      if (task.overdue) summary.late += 1;
      else if (!Number.isFinite(pct) || pct <= 0) summary.pending += 1;
      else if (pct < 50) summary.risk += 1;
      else summary.progress += 1;
    });
    summary.rate = summary.total ? Math.round(summary.done / summary.total * 100) : 0;
    return summary;
  }

  function departmentSummary(tasks) {
    const result = new Map();
    tasks.forEach(task => {
      const name = String(task.dept || "غير محدد").trim();
      if (!result.has(name)) result.set(name, { total: 0, done: 0 });
      const row = result.get(name);
      row.total += 1;
      if (task.status === "منجز") row.done += 1;
    });
    result.forEach(row => { row.rate = row.total ? Math.round(row.done / row.total * 100) : 0; });
    return result;
  }

  function setText(selector, value, context = document) {
    const element = $(selector, context);
    if (!element) return;
    element.removeAttribute("data-edit-key");
    element.textContent = String(value);
  }

  function updateDepartmentCards(departments) {
    $$("#work-tracker .tracker-departments article").forEach(card => {
      const label = $("span", card)?.textContent.trim();
      const row = departments.get(label);
      if (!row) return;
      setText(".tracker-dept-ratio", `${row.done} / ${row.total}`, card);
      const bar = $("i em", card);
      if (bar) bar.style.width = `${row.rate}%`;
      setText("small", `${row.rate}% من البنود منجزة`, card);
    });

    $$('[data-board-dept]').forEach(card => {
      const label = $("span", card)?.textContent.trim();
      const row = departments.get(label);
      if (row) setText("strong", `${row.rate}%`, card);
    });
  }

  function updateKanban(summary) {
    const values = { late: summary.late, risk: summary.risk, progress: summary.progress, pending: summary.pending, done: summary.done };
    Object.entries(values).forEach(([className, count]) => {
      const column = $(`#trackerKanban .tracker-kanban-column.${className}`);
      if (!column) return;
      const title = $("h4 span", column)?.textContent.replace(/^[!△◷○✓]\s*/, "").trim() || "الحالة";
      setText("h4 strong", count, column);
      column.setAttribute("aria-label", `${title}: ${count} مهام`);
    });
  }

  function addIntegrityNote(summary, updatedAt) {
    const head = $("#trackerKanban .tracker-kanban-head");
    if (!head) return;
    let note = $(".ux-integrity-note", head);
    if (!note) {
      note = document.createElement("p");
      note.className = "ux-integrity-note";
      note.setAttribute("role", "status");
      head.appendChild(note);
    }
    note.textContent = `الأرقام محسوبة مباشرة من السجل المركزي · ${summary.total} بندًا · ${arabicDate(updatedAt)}`;
  }

  function applyTaskData(payload) {
    const tasks = Array.isArray(payload?.tasks) ? payload.tasks : [];
    if (!tasks.length) return;
    const summary = taskSummary(tasks);
    const departments = departmentSummary(tasks);

    setText("#trackerRate", `${summary.rate}%`);
    setText("#trackerRateSummary", `${summary.done} من أصل ${summary.total} بندًا`);
    const rateBar = $("#trackerRateBar");
    if (rateBar) rateBar.style.width = `${summary.rate}%`;
    setText("#trackerTotalCount", summary.total);
    setText("#trackerDoneCount", summary.done);
    setText("#trackerProgressCount", summary.active);
    setText("#trackerCountSummary", `${departments.size} أقسام تشغيلية`);

    setText("#boardRate", `${summary.rate}%`);
    setText("#boardDone", `${summary.done} منجزًا`);
    setText("#boardProgressCount", `${summary.active} قيد الإجراء`);
    setText("#boardDeptCount strong", departments.size);
    setText("#boardTotalItems strong", summary.total);
    const boardBar = $("#boardRateBar");
    if (boardBar) boardBar.style.width = `${summary.rate}%`;

    const note = $("#work-tracker .section-note");
    if (note) {
      note.removeAttribute("data-edit-key");
      note.textContent = `آخر تحديث أسبوعي · ${arabicDate(payload.updated_at)}`;
    }
    updateDepartmentCards(departments);
    updateKanban(summary);
    addIntegrityNote(summary, payload.updated_at);
  }

  async function loadTaskData() {
    try {
      const response = await fetch(`${TASKS_URL}?v=${Date.now()}`, { cache: "no-store" });
      if (!response.ok) throw new Error("تعذر تحميل سجل الأعمال");
      applyTaskData(await response.json());
    } catch (error) {
      const head = $("#trackerKanban .tracker-kanban-head");
      if (head && !$(".ux-integrity-note", head)) {
        const note = document.createElement("p");
        note.className = "ux-integrity-note error";
        note.textContent = "تعذر التحقق من تطابق مؤشرات الأعمال مع السجل المركزي";
        head.appendChild(note);
      }
    }
  }

  // Executive presentation mirrors the saved headline indicators.
  function syncHeadlineIndicators() {
    const source = $$(".hero-metrics .metric-card > strong");
    const target = $$("#boardModePanel .board-slide:first-child .board-metric-grid > article > strong");
    source.forEach((value, index) => {
      if (!target[index]) return;
      target[index].removeAttribute("data-edit-key");
      target[index].setAttribute("data-calculated", "true");
      target[index].textContent = value.textContent;
    });
    const period = $("#overview .hero-meta > span")?.textContent.trim();
    const heading = $("#boardModePanel .board-slide:first-child .board-slide-heading > p");
    if (period && heading) {
      heading.removeAttribute("data-edit-key");
      heading.setAttribute("data-calculated", "true");
      heading.textContent = `قراءة مركزة لأبرز مؤشرات المديرية · ${period}`;
    }
    const caption = $("#boardModePanel .board-slide:first-child .board-metric-grid > article:nth-child(3) > small");
    if (caption) {
      caption.removeAttribute("data-edit-key");
      caption.setAttribute("data-calculated", "true");
      caption.textContent = "مؤشر التواصل ورضا المستفيدين";
    }
  }

  document.addEventListener("spf:content-applied", syncHeadlineIndicators);

  function addComparisonBars() {
    const quarters = Array.from(document.querySelectorAll(".quarter-result-row > div"));
    const riskScores = Array.from(document.querySelectorAll(".risk-score-flow .score"));
    const value = element => {
      const raw = element.querySelector("b")?.textContent.trim() || "";
      const digits = raw.replace(/[٠-٩]/g, digit => String(digit.charCodeAt(0) - 1632))
        .replace("٫", ".").replace(/[%٪\s]/g, "");
      return digits !== "" && /^\d+(?:\.\d+)?$/.test(digits) ? Number(digits) : NaN;
    };
    function update() {
      const highest = Math.max(1, ...riskScores.map(value).filter(Number.isFinite));
      for (const [nodes, maximum] of [[quarters, 100], [riskScores, highest]]) {
        for (const node of nodes) {
          const n = value(node);
          node.toggleAttribute("data-visual-ratio", Number.isFinite(n) && n <= maximum);
          if (Number.isFinite(n)) node.style.setProperty("--reading-fill", (100 * n / maximum) + "%");
        }
      }
    }
    update();
    const observer = new MutationObserver(update);
    for (const node of [...quarters, ...riskScores]) {
      observer.observe(node, {childList:true, characterData:true, subtree:true});
    }
  }

  // Shortcuts keep the chapter URL intact, including when returning from another chapter.
  function addChapterContents() {
    const sections = {
      directorate: [[".mission-grid","الرسالة"],[".org-and-people","الهيكل الإداري"],[".unit-distribution","توزيع الموظفين"]],
      methodology: [[".customer-system","مركزية المتعامل"],[".strategic-indicators","المؤشرات الاستراتيجية"],[".methodology-pipeline","منهجية العمل"],[".journey-strip","رحلة المتعامل"],[".method-roadmap","خارطة الطريق"]],
      channels: [[".channel-story-grid","قنوات الخدمة"],[".access-ecosystem","منافذ الوصول"],[".smart-center","المركز الذكي"],[".model-branch","الفرع النموذجي"]],
      performance: [[".primary-kpi-hero","المؤشر الرئيسي"],[".kpi-components","النتائج الربعية"],[".operational-priority-grid","الأداء التشغيلي"],[".workload-overview","حجم الأعمال"]],
      tajawob: [[".tj-report","تحليل الطلبات"],[".tajawob-flow","مسار الطلب"],[".tajawob-challenges","التحديات"],[".tajawob-response-guide","دليل الردود"]],
      "community-line": [[".community-plan-download","خطة التواصل"],[".community-impact-grid","أثر التواصل"],[".community-story-grid-v2","الأنشطة"],[".community-channel-strip","قنوات التواصل"]],
      "media-center": [[".media-stat-strip","المؤشرات"],[".catalog-heading","التقارير والإصدارات"],[".media-flow-v2","مسار العمل"]],
      achievements: [[".achievement-feature","المعايير الدولية"],[".timeline","الإنجازات"],[".community-details","الأثر المجتمعي"]],
      "risk-register": [[".risk-summary","ملخص المخاطر"],[".risk-scale","مقياس التقييم"],[".risk-cards","تفاصيل المخاطر"]]
    };
    for (const [id, destinations] of Object.entries(sections)) {
      const section = document.getElementById(id);
      if (!section) continue;
      const nav = document.createElement("nav");
      nav.className = "chapter-contents";
      nav.setAttribute("aria-label", "تنقّل داخل هذا القسم");
      for (const [selector, label] of destinations) {
        const target = section.querySelector(selector);
        if (!target) continue;
        const button = document.createElement("button");
        button.type = "button";
        button.textContent = label;
        button.addEventListener("click", () => {
          target.tabIndex = -1;
          target.focus({preventScroll:true});
          const quiet = matchMedia("(prefers-reduced-motion: reduce)").matches ||
            document.documentElement.dataset.appearanceMotion === "off";
          target.scrollIntoView({block:"start",behavior:quiet ? "instant" : "smooth"});
        });
        target.classList.add("chapter-destination");
        nav.append(button);
      }
      if (nav.children.length < 2) continue;
      const caption = document.createElement("strong");
      caption.dataset.calculated = "true";
      caption.textContent = "في هذا القسم";
      nav.prepend(caption);
      section.firstElementChild.after(nav);
    }
  }

  function addIntroductionReader() {
    const stack = document.querySelector("#about .about-slide-stack");
    const slides = Array.from(stack?.querySelectorAll(":scope > figure") || []);
    if (slides.length < 2) return;
    const nav = document.createElement("nav");
    nav.className = "about-index";
    nav.setAttribute("aria-label","فهرس العرض التعريفي");
    const title = document.createElement("strong");
    title.dataset.calculated = "true";
    title.textContent = "فهرس العرض";
    const list = document.createElement("div");
    list.className = "about-index-list";
    const select = document.createElement("select");
    select.setAttribute("aria-label","اختر شريحة من العرض");
    nav.append(title,list,select);
    const controls = document.createElement("div");
    controls.className = "about-reader-controls";
    controls.innerHTML = `<button type="button" data-prev>→ السابق</button><output aria-live="polite" aria-atomic="true"></output>
      <button type="button" data-next>التالي ←</button><button type="button" data-expand aria-pressed="false">عرض الكل</button>`;
    stack.classList.add("about-reader");
    stack.prepend(nav);
    stack.append(controls);
    let current = 0;
    let expanded = false;
    const count = slides.length;
    const prev = controls.querySelector("[data-prev]");
    const next = controls.querySelector("[data-next]");
    const expand = controls.querySelector("[data-expand]");
    const buttons = slides.map((slide,index) => {
      const name = slide.querySelector("img")?.alt || "الشريحة "+(index+1);
      const button = document.createElement("button");
      button.type = "button";
      const number = document.createElement("bdi");
      number.textContent = String(index+1).padStart(2,"0");
      button.append(number,document.createTextNode(name));
      button.onclick = () => show(index);
      list.append(button);
      select.add(new Option((index+1)+" · "+name,String(index)));
      return button;
    });
    function show(index) {
      current = Math.min(count-1,Math.max(0,index));
      slides.forEach((slide,i)=>slide.classList.toggle("about-current",i===current));
      buttons.forEach((button,i)=>button.setAttribute("aria-current",i===current ? "step" : "false"));
      controls.querySelector("output").textContent = "الشريحة "+(current+1)+" من "+count;
      select.selectedIndex = current;
      prev.disabled = current===0;
      next.disabled = current===count-1;
      const button = buttons[current];
      if (stack.getClientRects().length && list.clientHeight) {
        const delta = button.getBoundingClientRect().top - list.getBoundingClientRect().top;
        if (delta<0 || delta+button.offsetHeight>list.clientHeight) list.scrollTop+=delta;
      }
    }
    select.onchange = () => show(select.selectedIndex);
    prev.onclick = () => show(current-1);
    next.onclick = () => show(current+1);
    expand.onclick = () => {
      expanded = !expanded;
      stack.classList.toggle("about-expanded",expanded);
      expand.textContent = expanded ? "عرض شريحة واحدة" : "عرض الكل";
      expand.setAttribute("aria-pressed",String(expanded));
      if (!expanded) show(current);
    };
    stack.addEventListener("keydown",event=>{
      if (expanded || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey ||
          event.target.closest("select,input,textarea,[contenteditable=true]")) return;
      if (!["ArrowLeft","ArrowRight","Home","End"].includes(event.key)) return;
      event.preventDefault();
      event.stopPropagation();
      show(event.key==="Home" ? 0 : event.key==="End" ? count-1 : current+(event.key==="ArrowLeft" ? 1 : -1));
      if (list.contains(event.target)) buttons[current].focus({preventScroll:true});
    });
    show(0);
  }

  function boot() {
    addIntroductionReader();
    addChapterContents();
    addComparisonBars();
    ensureCurrentRelease();
    buildGroupedNavigation();
    addQuarterComparison();
    addExecutiveComparison();
    addWorkforceComparison();
    connectHeadlineMetrics();
    const groupedNav = document.querySelector(".ux-nav-groups");
    if (groupedNav) new ResizeObserver(syncPresentationHeader).observe(groupedNav);
    syncPresentationHeader();
    addAccessibilityAids();
    syncHeadlineIndicators();
    loadTaskData();
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot, { once: true });
  else boot();
  window.addEventListener("pageshow", loadTaskData);
  window.addEventListener("pageshow", ensureCurrentRelease);
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible") ensureCurrentRelease();
  });
  window.setInterval(ensureCurrentRelease, 60_000);
})();

// Filter the complete source-backed catalog; keep source text unchanged.
(() => {
  const initRecognitions = () => {
    const search = document.getElementById('recognitionSearch');
    if (!search) return;
    const governorate = document.getElementById('recognitionGovernorate');
    const year = document.getElementById('recognitionYear');
    const cards = [...document.querySelectorAll('.recognition-card')];
    const section = search.closest("section");
    const heading = section.querySelector(".recognition-results-head");
    const results = document.getElementById("recognitionCount");
    results.setAttribute("role", "status");
    const switcher = document.createElement("div");
    switcher.className = "recognition-view";
    switcher.setAttribute("role", "group");
    switcher.setAttribute("aria-label", "طريقة عرض الشهادات والدروع");
    switcher.innerHTML = '<button type="button" data-view="list" aria-pressed="true">قائمة السجلات</button><button type="button" data-view="gallery" aria-pressed="false">معرض الشهادات</button>';
    heading.append(switcher);
    section.dataset.catalogView = "list";
    switcher.addEventListener("click", event => {
      const choice = event.target.closest("button[data-view]");
      if (!choice) return;
      section.dataset.catalogView = choice.dataset.view;
      for (const button of switcher.children) {
        button.setAttribute("aria-pressed", String(button === choice));
      }
    });
    const normalize = value => value.normalize('NFKC').replace(/[\u064B-\u065F\u0670\u0640]/g, '').replace(/[أإآ]/g, 'ا').toLowerCase();
    const apply = () => {
      const query = normalize(search.value.trim());
      let count = 0;
      cards.forEach(card => {
        card.hidden = !(normalize(card.textContent).includes(query) && (!governorate.value || card.dataset.governorate === governorate.value) && (!year.value || card.dataset.year === year.value));
        if (!card.hidden) count++;
      });
      results.textContent = `عرض ${count} من ${cards.length} سجلًا`;
      document.getElementById('recognitionEmpty').hidden = count !== 0;
    };
    search.addEventListener('input', apply);
    governorate.addEventListener('change', apply);
    year.addEventListener('change', apply);
    document.getElementById('recognitionReset').addEventListener('click', () => { search.value = ''; governorate.value = ''; year.value = ''; apply(); });
    apply();
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', initRecognitions); else initRecognitions();
})();

