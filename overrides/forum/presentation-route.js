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
  start.onclick = () => { show(0); panel.showModal(); next.focus(); };
  previous.onclick = () => show(Math.max(0, current - 1));
  next.onclick = () => show((current + 1) % steps.length);
  panel.addEventListener("keydown", event => {
    if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
      event.preventDefault();
      event.stopPropagation();
      show(Math.max(0, Math.min(steps.length - 1, current + (event.key === "ArrowLeft" ? 1 : -1))));
    }
  });
  panel.addEventListener("close", () => { reveal?.cancel(); start.focus({preventScroll:true}); });
})();
