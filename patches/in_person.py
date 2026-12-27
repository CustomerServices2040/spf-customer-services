"""SPF in-person report, Jan–Nov 2026. Only October has SLA detail."""

VISITS = 3287
COMPLAINTS = 1177
INQUIRIES = 1677
UNSPECIFIED = VISITS - COMPLAINTS - INQUIRIES
MONTHS = 11
# The previous non-digital subtotal covers the six branch channels only.
DIGITAL = 453921
PHYSICAL = 358448 + VISITS
TOTAL = DIGITAL + PHYSICAL
DAILY = round(TOTAL / 220)
DIGITAL_PCT = f"{100 * DIGITAL / TOTAL:.1f}"
PHYSICAL_PCT = f"{100 * PHYSICAL / TOTAL:.1f}"

# Independent top-five lists. A service is not the overall request type.
DIRECTORATES = [
    ("الاشتراكات", 1226),
    ("المستحقات", 800),
    ("إصابات العمل والأمراض المهنية والشؤون الطبية", 762),
    ("خدمات المتعاملين", 268),
    ("إصابات العمل والأمراض المهنية", 35),
]
SERVICES = [
    ("الرد على الاستفسارات", 623),
    ("تقديم الشكاوى", 167),
    ("تسجيل منفعة دعم دخل الأسر", 124),
    ("إلغاء المبالغ الإضافية", 103),
    ("الإبلاغ عن إصابات العمل والأمراض المهنية", 96),
]


def ranking(rows, key, title, hidden=False):
    bars = "".join(f"""
        <li><span>{label}</span><bdi data-calculated>{value:,}</bdi>
        <div class="ip-track" aria-hidden="true"><i style="width:{100*value/rows[0][1]:.2f}%"></i></div></li>"""
        for label, value in rows)
    return f'<ol id="ip-{key}" aria-label="{title}"{" hidden" if hidden else ""}>{bars}</ol>'


def render_in_person():
    parts = [("الشكاوى", COMPLAINTS), ("الاستفسارات", INQUIRIES), ("زيارات لم يحدد نوعها", UNSPECIFIED)]
    legend = "".join(f"""
        <li><i aria-hidden="true"></i><span>{name}</span><bdi>{value:,}</bdi>
        <bdi>{value/VISITS:.1%}</bdi></li>""" for name, value in parts)
    return f"""
    <section class="section-block" id="in-person" aria-labelledby="ip-title" hidden>
      <div class="ip-heading">
        <div><span>المتعامل والقنوات</span><h2 id="ip-title">الشكاوى والبلاغات عبر الحضور الشخصي</h2></div>
        <div class="ip-period"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="5" width="18" height="16" rx="3"/><path d="M7 3v4m10-4v4M3 10h18M8 15h2m4 0h2"/></svg>يناير – نوفمبر 2026</div>
      </div>
      <div class="ip-grid">
        <div class="ip-hero" data-bs-surface="dark">
          <div class="ip-figure">
            <div><h3>إجمالي الزيارات المنجزة</h3><bdi data-animate-number>{VISITS:,}</bdi></div>
            <svg class="ip-people" viewBox="0 0 144 112" aria-hidden="true">
              <path d="M12 100V58a60 53 0 0 1 120 0v42M22 100V58a50 43 0 0 1 100 0v42" opacity=".28"/>
              <path d="M5 101h134M29 101V83h86v18M34 83V72q0-10 12-10h10q12 0 12 10v11M79 83v-9q0-10 12-10h9q10 0 10 10v9"/>
              <circle cx="51" cy="49" r="9"/><circle cx="95" cy="51" r="9"/>
              <path d="M68 43V30a5 5 0 0 1 5-5h25a5 5 0 0 1 5 5v5M68 43l9-6h8M78 31h12M63 92h18"/>
            </svg>
          </div>
          <div class="ip-stats">
            <div><bdi>100%</bdi><span>نسبة الإنجاز</span></div>
            <div><bdi>{round(VISITS/MONTHS):,}</bdi><span>متوسط الزيارات شهريا</span></div>
          </div>
        </div>
        <div class="ip-box ip-mix" data-bs-surface="light">
          <h3>توزيع الزيارات حسب نوع الطلب</h3>
          <div class="ip-split">
            <div class="ip-ring" style="--end1:{COMPLAINTS/VISITS:.4%};--end2:{(COMPLAINTS+INQUIRIES)/VISITS:.4%}" aria-hidden="true">
              <bdi>{COMPLAINTS/VISITS:.1%}</bdi><span>شكاوى</span>
            </div>
            <ul>{legend}</ul>
          </div>
          <p>لم يرد عدد مستقل للبلاغات في التقرير.</p>
        </div>
        <div class="ip-box ip-rank" data-bs-surface="light">
          <div class="ip-row"><h3>الأعلى في عدد الزيارات</h3>
            <div class="ip-switch" role="group" aria-label="عرض أعلى خمس نتائج حسب">
              <button type="button" aria-pressed="true" aria-controls="ip-directorates">المديريات</button>
              <button type="button" aria-pressed="false" aria-controls="ip-services">الخدمات</button>
            </div>
          </div>
          {ranking(DIRECTORATES, "directorates", "أعلى خمس مديريات")}
          {ranking(SERVICES, "services", "أعلى خمس خدمات", True)}
        </div>
        <div class="ip-box ip-month" data-bs-surface="light">
          <div class="ip-row"><h3>معالجة الطلبات</h3><span>أكتوبر 2026</span></div>
          <div class="ip-result">
            <svg viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="24" r="20"/><path d="m14 24 7 7 14-15"/></svg>
            <div><bdi>286</bdi><span>طلبا مكتملا من أصل 286 طلبا</span></div>
          </div>
          <div class="ip-sla"><span>الإنجاز ضمن المدة المحددة</span><bdi>100%</bdi></div>
          <div class="ip-stats">
            <div><bdi>0</bdi><span>طلبات تجاوزت المدة</span></div>
            <div><bdi>0</bdi><span>طلبات مصعدة</span></div>
          </div>
        </div>
      </div>
    </section>"""
