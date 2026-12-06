(function () {
  "use strict";

  const axes = [
    {
      number: "01",
      tone: "knowledge",
      title: "إدارة وتعزيز المعرفة",
      summary: "تطوير معرفة الموظفين ومهاراتهم وتبادل الخبرات بين الدوائر، مع برامج معرفية وتدريبية للطلبة والشباب والفئات المستهدفة.",
      items: [
        ["مسابقة التحدي الرمضانية", "جنوب الباطنة"],
        ["إدارة المعرفة والتدريب التبادلي", "مسندم"],
        ["صيفي تعلم وابتكار", "شمال الشرقية"],
        ["صيفنا إبداع وريادة", "شمال الباطنة"],
        ["مذيع المستقبل", "شمال الباطنة"],
        ["محاضرات وورش توعوية للقطاعين الحكومي والخاص", "دوائر المحافظات"],
        ["التدريب على الإسعافات الأولية والتوعية بالسلامة المهنية", "دوائر المحافظات"],
        ["التوعية بتأمين الإجازات المرضية وغير الاعتيادية", "دوائر المحافظات"]
      ]
    },
    {
      number: "02",
      tone: "digital",
      title: "التمكين الرقمي وتوظيف الذكاء الاصطناعي",
      summary: "تطوير مهارات الموظفين في الأدوات الرقمية والذكاء الاصطناعي، والتوسع في إدارة الوثائق والمعاملات إلكترونيًا لتحسين كفاءة العمل.",
      items: [
        ["تطوير مهارات التصميم باستخدام كانفا", "جنوب الباطنة"],
        ["إدارة الوثائق والعمليات اللاورقية", "مسندم"]
      ]
    },
    {
      number: "03",
      tone: "belonging",
      title: "ترسيخ الانتماء والتقدير والاحتفال بالمناسبات",
      summary: "تعزيز انتماء الموظفين وتقديرهم وإبراز مواهبهم، والاحتفال بالمناسبات الوطنية والاجتماعية والأيام المرتبطة بالفئات المستهدفة.",
      items: [
        ["مهارات خارج الصندوق", "جنوب الباطنة"],
        ["بيئة عمل ملهمة وتكريم الموظف الملهم", "مسندم"],
        ["قرنقشوة للأطفال الأيتام", "شمال الباطنة"],
        ["يوم الأم واليوم العالمي للمسنين", "شمال الباطنة"],
        ["اليوم الوطني ويوم المرأة العمانية ويوم الشباب العماني ويوم المعلم", "دوائر المحافظات"],
        ["أيام الأرامل والمرأة الريفية والطفل واليتيم والأشخاص ذوي الإعاقة", "دوائر المحافظات"],
        ["يوم الشباب الخليجي", "مسندم"],
        ["برنامج صيف ممتع", "جنوب الباطنة"]
      ]
    },
    {
      number: "04",
      tone: "community",
      title: "تعزيز الدور المجتمعي والوصول الشامل",
      summary: "إيصال التوعية والخدمات إلى المجتمع عبر الحملات والفعاليات المحلية، وتقديم أنشطة تراعي احتياجات الفئات المختلفة وتسهّل وصولها إلى الخدمة.",
      items: [
        ["التوعية في الأسواق الشعبية", "شمال الشرقية"],
        ["حملة الشركاء في السوادي", "جنوب الباطنة"],
        ["إعداد مصطلحات الصندوق بلغة الإشارة", "جنوب الباطنة"],
        ["ندوة المرأة ومهرجان صحار", "شمال الباطنة"],
        ["شركاء النجاح للأطفال ذوي الإعاقة", "شمال الباطنة"],
        ["حملات خزائن وبركاء والرميس وفعالية جرب جنوب الباطنة", "جنوب الباطنة"],
        ["مهرجانات سور العقر وقلعة بهلا والجبل الأخضر وصيف منح", "الداخلية"],
        ["مهرجانا شتاء وصيف الوسطى", "الوسطى"],
        ["مهرجان الظاهرة وملتقيات الظاهرة وضنك وينقل", "الظاهرة"],
        ["ملتقى مصيرة الشتوي", "جنوب الشرقية"],
        ["موسما صرب ضلكوت ورخيوت", "ظفار"],
        ["مهرجان جنوب الباطنة", "جنوب الباطنة"],
        ["اليوم العالمي للعدالة الاجتماعية", "مسقط"],
        ["اليوم العالمي للعمل الإنساني", "مسندم"],
        ["أنشطة متلازمة داون والتوحد والطفل الأصم ولغة الإشارة وملتقى المتعاملين الثالث", "دوائر المحافظات"]
      ]
    },
    {
      number: "05",
      tone: "partnership",
      title: "بناء الشراكات وتعزيز التكامل المؤسسي",
      summary: "تفعيل التعاون مع الجهات الحكومية والقطاع الخاص، وتعزيز التنسيق بين دوائر المحافظات لتنفيذ الأنشطة المشتركة والاستفادة من الموارد المتاحة.",
      items: [
        ["استضافة أنشطة الجهات الحكومية والخاصة بمبنى الدائرة", "شمال الشرقية"],
        ["الشراكة مع المقاهي لإقامة لقاءات توعوية", "شمال الشرقية"],
        ["موظف اتصال مع الجهات الحكومية", "ظفار"],
        ["منتدى رواد الأعمال", "شمال الباطنة"],
        ["فعاليات مشتركة في شليم وجزر الحلانيات", "الوسطى وظفار"],
        ["فعاليات مشتركة في مصيرة", "الوسطى وظفار وجنوب الشرقية"],
        ["زيارة محافظ مسندم", "مسندم"]
      ]
    }
  ];

  const escapeHtml = value => String(value).replace(/[&<>"']/g, character => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  })[character]);

  function addPracticeSearch(target) {
    const intro = target.closest("section")?.querySelector(".practices-intro");
    if (!intro) return;
    const tools = document.createElement("div");
    tools.className = "practice-search";
    tools.innerHTML = '<label><span>ابحث في الممارسات</span><input type="search" placeholder="اسم الممارسة أو المحافظة أو المحور"></label><button type="button" hidden>مسح البحث</button><output aria-live="polite"></output>';
    intro.append(tools);
    const input = tools.querySelector("input");
    const clear = tools.querySelector("button");
    const status = tools.querySelector("output");
    const sections = [...target.querySelectorAll(".practice-axis")];
    const normalize = text => text.normalize("NFKC").replace(/[\u064B-\u065F\u0670\u0640]/g, "").replace(/[أإآ]/g, "ا").trim().toLowerCase();
    function update() {
      const terms = normalize(input.value).split(/\s+/).filter(Boolean);
      let visible = 0;
      for (const axis of sections) {
        const heading = axis.querySelector("h3").textContent;
        let matches = 0;
        for (const item of axis.querySelectorAll(".practice-item")) {
          const content = normalize([heading, ...Array.from(item.children, child => child.textContent)].join(" "));
          const shown = terms.every(term => content.includes(term));
          item.toggleAttribute("data-search-hidden", !shown);
          if (shown) matches++;
        }
        axis.toggleAttribute("data-search-hidden", !matches);
        visible += matches;
      }
      clear.hidden = !terms.length;
      target.toggleAttribute("data-filtered", Boolean(terms.length));
      status.textContent = terms.length ? (visible ? "الممارسات المطابقة · " + visible.toLocaleString("ar-OM") : "لم نجد ممارسة مطابقة") : "";
    }
    input.addEventListener("input", update);
    clear.addEventListener("click", () => {input.value = ""; update(); input.focus();});
    // Filter against visible copy, including edits made in the original editor.
    const observer = new MutationObserver(() => { if (input.value) update(); });
    observer.observe(target, {characterData:true, childList:true, subtree:true});
  }

  function render(target) {
    const ordered = [axes[0], axes[1], axes[4], axes[2], axes[3]];
    const cards = ordered.map((axis, index) => `
      <article class="practice-axis practice-axis--${axis.tone}">
        <header class="practice-axis-head">
          <span class="practice-axis-number" aria-hidden="true">${String(index + 1).padStart(2, "0")}</span>
          <div><h3>${escapeHtml(axis.title)}</h3><p>${escapeHtml(axis.summary)}</p></div>
          <strong>${axis.items.length}<small>ممارسات</small></strong>
        </header>
        <div class="practice-items">
          ${axis.items.map(([title, place]) => `<div class="practice-item"><b>${escapeHtml(title)}</b><span>${escapeHtml(place)}</span></div>`).join("")}
        </div>
      </article>`);
    target.innerHTML = `<div class="practice-grid-top">${cards[0]}<div class="practice-side-stack">${cards[1]}${cards[2]}</div></div>${cards[3]}${cards[4]}`;
    addPracticeSearch(target);
  }

  function boot() {
    document.querySelectorAll("[data-practices-grid]").forEach(render);
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot, { once: true });
  else boot();
})();
