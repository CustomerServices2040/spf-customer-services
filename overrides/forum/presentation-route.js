/* The presenter reads the same four steps as the overview, including saved edits. */
(() => {
  "use strict";
  const route = document.querySelector("#overview .purpose-route");
  const steps = Array.from(route?.querySelectorAll("article") || []);
  if (!steps.length) return;

  const start = document.createElement("button");
  start.type = "button";
  start.className = "forum-route-start outline";
  start.setAttribute("aria-haspopup", "dialog");
  start.dataset.noEdit = "";
  start.textContent = "عرض مسار الفكرة العامة";
  route.after(start);

  const panel = document.createElement("dialog");
  panel.className = "forum-route-panel";
  panel.dataset.noEdit = "";
  panel.setAttribute("aria-labelledby", "route-context");
  panel.innerHTML = `<header><h2 id="route-context">مسار الفكرة العامة</h2>
      <form method="dialog"><button aria-label="إغلاق مسار العرض">×</button></form></header>
    <div class="route-markers" aria-label="خطوات المسار"></div>
    <div class="route-reading" aria-live="polite" aria-atomic="true">
      <small></small><h3></h3><p></p>
    </div><footer><button data-previous>السابق</button><button data-next>التالي</button></footer>`;
  document.body.append(panel);

  const markers = panel.querySelector(".route-markers");
  const reading = panel.querySelector(".route-reading");
  const previous = panel.querySelector("[data-previous]");
  const next = panel.querySelector("[data-next]");
  let current = 0;
  let reveal;
  const title = step => step.querySelector(":scope > span").textContent.trim();
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  function show(index) {
    const step = steps[index];
    current = index;
    Array.from(markers.children).forEach((button, i) => {
      button.setAttribute("aria-current", i === index ? "step" : "false");
      button.setAttribute("aria-label", title(steps[i]));
    });
    reading.querySelector("small").textContent = `${index + 1} / ${steps.length}`;
    reading.querySelector("h3").textContent = title(step);
    reading.querySelector("p").textContent = step.querySelector("p").textContent.trim();
    previous.disabled = index === 0;
    next.textContent = index === steps.length - 1 ? "العودة إلى البداية" : "التالي";
    reveal?.cancel();
    if (!reduced.matches && document.documentElement.dataset.appearanceMotion !== "off" && panel.open) {
      reveal = reading.animate([{transform:"translateX(-10px)",opacity:.6},{transform:"translateX(0)",opacity:1}],{duration:240,easing:"ease-out"});
    }
  }
  steps.forEach((step, index) => {
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = String(index + 1);
    button.onclick = () => show(index);
    markers.append(button);
  });
  let origin = start;
  function openAt(index, button) {
    origin = button; show(index); panel.showModal();
    markers.children[index].focus();
  }
  steps.forEach((step,index) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "forum-step-open";
    button.dataset.noEdit = "";
    button.setAttribute("aria-haspopup","dialog");
    button.setAttribute("aria-label","عرض خطوة " + title(step));
    button.textContent = "↗";
    button.onclick = () => openAt(index,button);
    step.append(button);
  });
  start.onclick = () => openAt(0,start);
  previous.onclick = () => show(Math.max(0, current - 1));
  next.onclick = () => show((current + 1) % steps.length);
  panel.addEventListener("keydown", event => {
    if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
      event.preventDefault();
      event.stopPropagation();
      show(Math.max(0, Math.min(steps.length - 1, current + (event.key === "ArrowLeft" ? 1 : -1))));
    }
  });
  panel.addEventListener("close", () => { reveal?.cancel(); origin.focus({preventScroll:true}); });
})();

/* A local holding slide between agenda items. Changes to the preview never advance the live room. */
(() => {
  const nav = document.querySelector(".main-nav");
  if (!nav) return;
  const items = Array.from(nav.querySelectorAll("button[data-page]")).map(button => ({
    button, section:document.getElementById(button.dataset.page)
  })).filter(item=>item.section);
  if (!items.length) return;
  const dialog = document.createElement("dialog");
  dialog.className = "forum-program";
  dialog.dataset.noEdit = "";
  dialog.setAttribute("aria-labelledby","forum-program-name");
  dialog.innerHTML = `<header><strong>برنامج الملتقى</strong><form method="dialog"><button aria-label="إغلاق برنامج الملتقى">×</button></form></header>
    <div class="program-spread"><article aria-live="polite" aria-atomic="true">
      <small></small><h2 id="forum-program-name"></h2><p></p>
      <button class="program-enter" type="button">فتح الفقرة ←</button>
    </article><div class="program-list" aria-label="فقرات البرنامج"></div></div>`;
  document.body.append(dialog);
  const list = dialog.querySelector(".program-list");
  const slide = dialog.querySelector("article");
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  let selected = 0;
  let opener;
  let entered = false;
  let reveal;
  const label = item => Array.from(item.button.childNodes).filter(n=>n.nodeType===Node.TEXT_NODE).map(n=>n.textContent.trim()).join(" ").trim() || item.section.querySelector("h1")?.textContent.trim();
  const headingFor = section => section.querySelector(".ft-content h1") || section.querySelector("h1");
  function preview(index) {
    selected = index;
    const {section} = items[index];
    slide.querySelector("small").textContent = "الفقرة " + (index+1) + " من " + items.length;
    slide.querySelector("h2").textContent = section.id==="future" ? label(items[index]) : headingFor(section)?.textContent.trim() || label(items[index]);
    const description = section.querySelector(".page-intro p,.purpose-copy p,.arrival-copy p,.practices-intro p,.activity-identity p,.map-head-route span");
    slide.querySelector("p").textContent = description?.textContent.trim() || "";
    Array.from(list.children).forEach((btn,i)=>btn.setAttribute("aria-pressed",String(i===index)));
    reveal?.cancel();
    if(dialog.open && !reduced.matches && document.documentElement.dataset.appearanceMotion!=="off") {
      reveal = slide.animate([{opacity:.45,transform:"translateX(-12px)"},{opacity:1,transform:"none"}],{duration:230,easing:"ease-out"});
    }
  }
  items.forEach((item,i)=>{
    const btn = document.createElement("button");
    btn.type = "button";
    const num = document.createElement("bdi");
    num.textContent = String(i+1).padStart(2,"0");
    btn.append(num,document.createTextNode(label(item)));
    btn.onclick = ()=>preview(i);
    list.append(btn);
  });
  for(const container of [document.querySelector(".arrival-copy"), document.querySelector(".purpose-copy"), document.querySelector("#forum-tools")].filter(Boolean)) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "forum-program-open";
    button.dataset.noEdit = "";
    button.setAttribute("aria-haspopup","dialog");
    button.textContent = "استعرض برنامج الملتقى";
    button.onclick = ()=>{
      opener = button; entered = false;
      items.forEach((item,index)=>{list.children[index].lastChild.textContent=label(item);});
      preview(Math.max(0,items.findIndex(item=>item.section.classList.contains("active"))));
      dialog.showModal(); list.children[selected].focus();
    };
    container.append(button);
  }
  dialog.querySelector(".program-enter").onclick = ()=>{
    entered = true; dialog.close();
    const item = items[selected];
    item.button.click();
    const heading = headingFor(item.section);
    if(heading) {heading.tabIndex = -1; heading.focus({preventScroll:true});}
  };
  dialog.onclose = ()=>{reveal?.cancel(); if(!entered) opener?.focus({preventScroll:true});};
  dialog.addEventListener("keydown",e=>{
    if (!["ArrowLeft","ArrowRight","Home","End"].includes(e.key)) return;
    e.preventDefault(); e.stopPropagation();
    const i = e.key==="Home" ? 0 : e.key==="End" ? items.length-1 : Math.min(items.length-1,Math.max(0,selected+(e.key==="ArrowLeft"?1:-1)));
    preview(i); list.children[i].focus();
  });
})();
