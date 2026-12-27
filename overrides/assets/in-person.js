(() => {
  "use strict";
  // Register before the privacy controls and exhibition navigation collect links.
  const anchor = document.querySelector('.top-navigation a[href="#tajawob"]');
  const page = document.getElementById("in-person");
  if (!anchor || !page) return;
  if (!document.querySelector('.top-navigation a[href="#in-person"]')) {
    const link = document.createElement("a");
    link.href = "#in-person";
    link.textContent = "الشكاوى والبلاغات الحضورية";
    anchor.after(link);
  }
  const choices = page.querySelectorAll(".ip-switch button");
  choices.forEach(button => button.addEventListener("click", () => {
    choices.forEach(choice => {
      const active = choice === button;
      choice.setAttribute("aria-pressed", String(active));
      document.getElementById(choice.getAttribute("aria-controls")).hidden = !active;
    });
  }));
})();
