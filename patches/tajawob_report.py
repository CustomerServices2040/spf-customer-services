"""Tajawob dashboard, January through November 2026, report dated 9 December."""

# Month, suggestions, complaints, reports, inquiries, completed requests
MONTHS = [
    ("يناير", 43, 181, 11, 175, 381),
    ("فبراير", 44, 228, 0, 220, 466),
    ("مارس", 12, 177, 2, 180, 362),
    ("أبريل", 34, 315, 1, 371, 715),
    ("مايو", 9, 236, 2, 711, 925),
    ("يونيو", 18, 285, 0, 519, 822),
    ("يوليو", 25, 290, 3, 640, 956),
    ("أغسطس", 27, 159, 1, 677, 861),
    ("سبتمبر", 44, 290, 1, 1358, 1673),
    ("أكتوبر", 50, 376, 4, 1357, 1770),
    ("نوفمبر", 27, 202, 0, 1130, 1359),
]
TYPES = [
    ("المقترحات", 329, 'M9 18h6m-5 3h4M8 13a6 6 0 1 1 8 0c-1 1-2 2-2 3h-4c0-1-1-2-2-3Z'),
    ("الشكاوى", 2677, 'M4 4h16v13H9l-5 4V4Zm8 3v4m0 2v1'),
    ("البلاغات", 18, 'M5 21V4c5-4 9 4 15 0v10c-6 4-10-4-15 0'),
    ("الاستفسارات", 7266, 'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0Zm-12-2a3 3 0 1 1 5 2c-1 1-2 1-2 3m0 2h.01'),
]


def render_tajawob():
    totals = [sum(row[i] for row in MONTHS) for i in range(1, 5)]
    total, done = sum(totals), sum(row[-1] for row in MONTHS)
    assert total == 10435 and done == 10290 == sum(row[1] for row in TYPES)
    maximum = max(sum(row[1:5]) for row in MONTHS)
    types, bars, rows = [], [], []
    for (name, completed, path), count in zip(TYPES, totals):
        rate = round(100 * completed / count)
        types.append(f'''<div class="tj-kind"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="{path}"/></svg>
          <h4>{name}</h4><strong dir="ltr">{count:,}</strong>
          <meter min="0" max="100" value="{rate}" aria-label="نسبة إنجاز {name}"></meter>
          <small>{completed:,} منجز · <bdi>{rate}%</bdi></small></div>''')
    for month, *values in MONTHS:
        count = sum(values[:4])
        rate = 100 * values[-1] / count
        bars.append(f'<div class="tj-column"><bdi>{count:,}</bdi><i style="height:{100*count/maximum:.1f}%"></i><small>{month}</small></div>')
        cells = ''.join(f'<td>{v:,}</td>' for v in [*values[:4], count, values[-1]])
        rows.append(f'<tr><th scope="row">{month}</th>{cells}<td><bdi>{rate:.1f}%</bdi></td></tr>')
    return f'''
    <div class="tj-report" id="tajawob-report-october">
      <div class="tj-summary"><div class="tj-outcome"><span>نسبة إنجاز الطلبات</span><strong dir="ltr">{100*done/total:.1f}%</strong><small>المستهدف 100%</small></div>
        <dl><div><dt>إجمالي الطلبات</dt><dd>{total:,}</dd></div><div><dt>الطلبات المنجزة</dt><dd>{done:,}</dd></div><div><dt>غير المنجزة</dt><dd>{total-done:,}</dd></div></dl></div>
      <h3>الطلبات حسب النوع</h3><div class="tj-kinds">{''.join(types)}</div>
      <div class="tj-analysis"><figure><figcaption><h3>حجم الطلبات شهريا</h3><small>أعلى حجم في أكتوبر · {maximum:,} طلبا</small></figcaption>
        <div class="tj-chart">{''.join(bars)}</div></figure>
        <aside><h3>أوقات الذروة</h3><dl><div><dt>أعلى ساعة</dt><dd>12 مساء <small>839 طلبا</small></dd></div>
        <div><dt>أعلى أيام الأسبوع</dt><dd>الأحد <small>1,782 طلبا</small></dd></div><div><dt>أعلى يوم منفرد</dt><dd>28 سبتمبر <small>249 طلبا</small></dd></div></dl></aside></div>
      <details><summary>تفاصيل الطلبات والإنجاز لكل شهر</summary><div class="tj-scroll" tabindex="0" role="region" aria-label="جدول الطلبات الشهرية"><table><thead><tr>
        {''.join('<th scope="col">'+s+'</th>' for s in ['الشهر','المقترحات','الشكاوى','البلاغات','الاستفسارات','الإجمالي','المنجز','الإنجاز'])}
        </tr></thead><tbody>{''.join(rows)}</tbody></table></div></details>
      <details><summary>مرجع المقارنة · عام 2025</summary><p>استقبلت المنصة 3,481 طلبا خلال سنة 2025 كاملة، وبلغت نسبة الإنجاز 74%.</p></details>
    </div>'''
