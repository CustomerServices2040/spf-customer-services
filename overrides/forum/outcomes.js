'use strict';
(() => {
  const data=window.ForumCouncilData;
  const value=(r,field)=>window.ForumEditor?.value('council.'+r.id+'.'+field,r[field]||'')||'';
  const node=(tag,copy,cls)=>{const n=document.createElement(tag);if(copy)n.textContent=copy;if(cls)n.className=cls;return n;};
  function symbol(name){
    const n=document.createElementNS('http://www.w3.org/2000/svg','svg');
    const use=document.createElementNS(n.namespaceURI,'use');use.setAttribute('href','sabla/symbols.svg#'+name);
    n.setAttribute('class','lab-icon');n.setAttribute('aria-hidden','true');n.append(use);return n;
  }
  function field(label,body,cls){
    const box=node('section','',cls);box.append(node('h3',label),node('p',body));return box;
  }
  function agreedProposal(seat, record, changes={}) {
    if(seat !== '1' || Object.hasOwn(changes,'innov')) return record.innov || '';
    const edited=['solution','divAlt'].filter(field=>changes[field]?.trim());
    return edited.length===1 ? changes[edited[0]] : record.innov || '';
  }
  window.ForumAgreedProposal=agreedProposal;
  // One editorial entry per table and topic. A revised proposal must never inherit
  // the previous summary or value. Keep the approved source for details and exports.
  // Fields: proposal fingerprint, value index, list title, display order, presentation text.
  const reviewed={
    "2M03": ["5f1sxn", 0, "تصحيح البيانات بالتعاون مع الشركاء", 0, "حصر مشكلات البيانات ومخاطر نقصها، والعمل مع الشركاء على تصحيحها."],
    "2M02": ["1eoomc8", 1, "محاكاة المعاش والمكافأة بالحاسبة الذكية", 1, "تطوير حاسبة تتيح للمستفيد مقارنة أثر تغيير مدة الاشتراك أو تاريخ التقاعد على المعاش أو المكافأة المتوقعة."],
    "1M16": ["mrxsx3", 2, "تقدير احتياج كل محافظة من الكوادر", 2, "تقدير احتياج كل محافظة من الموظفين عبر «توازن»، وتبسيط الإجراءات واستخدام الذكاء الاصطناعي ودراسة تبادل الدعم بين الدوائر وقت الذروة."],
    "2M28": ["1dis53o", 3, "تتبع المعاملة وتوضيح أسباب الإرجاع أو الرفض", 3, "تمكين المستفيد من تتبع معاملته ومعرفة المدة المتوقعة لإنجازها وأسباب إرجاعها أو رفضها، واستكمال المطلوب عبر البوابة أو تطبيق «حماية»."],
    "1M17": ["k3rko3", 2, "رفع مقترحات الحوافز وتأكيد العلاوة لموظفي الصفوف الأمامية", 4, "يرفع الدعم المؤسسي مقترحات الحوافز غير المالية خلال ثلاثة أشهر، مع تأكيد الاتفاق السابق على علاوة لموظفي الصفوف الأمامية."],
    "1M23": ["1ee8bgg", 0, "تنظيم قبول الهبات وفتح حساب للرعاة", 5, "تعتمد المديرية العامة للمالية إجراءات قبول الهبات والوصايا، ثم تفتح حسابا للرعاة. وتدرس مديرية الحلول الرقمية ربطه بالمنصة أو بموقع الصندوق."],
    "1M24": ["av0psc", 3, "مقترح لضبط صرف نفقات الفعاليات من النثرية", 6, "اقتراح تغطية نفقات الفعاليات من النثرية ضمن السقف المحدد لكل مرة، على أن يحل حساب الرعاة محل مخصصات الفعاليات عند فتحه."],
    "1M25": ["1pjqx0s", 1, "دراسة اختصار إجراءات الإيفاد", 7, "يدرس الدعم المؤسسي اختصار إجراءات الإيفاد، ويرفع نتائج الدراسة في الربع الأول من عام 2027."],
    "1M39": ["1lmdtqr", 2, "دراسة توفير مركبات وإدراج حوافز سفر للمديرين", 8, "دراسة استئجار مركبات لمديري الدوائر بحسب الحاجة، وإدراج تذاكر سفر أو بدائل لها ضمن حوافز مديري الدوائر في مسندم والدقم."],
    "2M01": ["1x7qc68", 1, "معالجة الطلبات المتكررة من أول تواصل", 9, "تمكين موظفي المحافظات من معالجة الطلبات المتكررة من أول تواصل، بمرجع موحد وصلاحيات محددة، وإحالة الحالات المتخصصة إلكترونيا."],
    "2M04": ["dumroi", -1, "الاكتفاء بالحل المطبق للأمان الوظيفي", 10, "الاكتفاء بالحل المطبق حاليا للأمان الوظيفي، وعدم إعادة طرح المبادرة."],
    "2M05": ["gohcn8", 2, "معالجة طلبات الإجازات يدويا عند تعذر الربط", 11, "استخدام المسار اليدوي المتاح لمعالجة طلبات الإجازات عند تعذر استكمال البيانات آليا، مع توثيق التعديلات ومطابقتها عند عودة الربط."],
    "2M07": ["1pt2nhi", -1, "رفع مقترح إدارة طلبات المنافع إلى الرئيس ونائبه", 12, "رفع مقترح توحيد إدارة طلبات المنافع وتتبعها إلى الرئيس ونائب الرئيس للنظر فيه."],
    "2M08": ["ghnldn", 0, "مشاركة تحديثات الخدمات عبر منصة الجاهزية", 13, "ربط التقسيمات بمنصة داخلية تنشر تحديثات الإجراءات فور صدورها، وتتيح الأدلة وتقيس جاهزية الموظفين قبل إطلاق الخدمات."],
    "2M15": ["4o2m3w", -1, "رصد انقطاعات الربط واستمرارية الخدمة", 14, "يوجد نظام لرصد انقطاعات الربط. ويقترح تطوير مسارات بديلة لاستمرار الخدمة وإعادة معالجة الطلبات المتعثرة تلقائيا."],
    "2M29": ["9q0udh", 2, "تزويد الفروع بخدمات لاسلكية خلال 2027", 15, "تزويد الفروع بخدمات لاسلكية خلال 2027. وتتوفر حاليا آلية لتتبع الأعطال، مع مقترح لإصدار تقارير دورية عن جاهزية الفروع."],
    "2M31": ["1y6piie", -1, "دراسة الأثر الرجعي للمستحقات والمنافع", 16, "لا تزال معالجة الأثر الرجعي قيد الدراسة لجميع المستحقات والمنافع، ومن المقترحات عرض مراحل المعالجة في تطبيق «حماية»."],
    "2M33": ["1ekuxn0", -1, "عدم إصدار بيان الاستحقاقات الدوري", 17, "عدم إصدار بيان دوري باستحقاقات المستفيدين."],
    "3M01": ["1mijjz3", 0, "تعيين ضباط اتصال للمنافع في الدوائر والتقسيمات المعنية", 18, "تعيين ضابط اتصال ونائب لكل منفعة في الدوائر والتقسيمات المعنية، واستخدام شاشات المتابعة الحالية حتى يتيح النظام الجديد تتبع الطلبات بالتفصيل."],
    "3M09": ["rehmbr", 0, "ربط مواعيد تقييم العجز بالمؤسسات الصحية", 19, "ربط مواعيد تقييم العجز وقراراته بالمؤسسات الصحية المرخصة، وإتاحة متابعة مراحل الطلب والمدة اللازمة لإنجازه في النظام الجديد."],
    "3M10": ["mfpssx", 2, "توسيع صلاحيات الاطلاع على بلاغات إصابات العمل", 20, "توسيع صلاحيات الاطلاع على بلاغات إصابات العمل وتدريب الموظفين، وتعيين ضباط اتصال ونواب لهم، مع إتاحة تتبع البلاغات في النظام الجديد."],
    "3M11": ["10cfs3w", 0, "توعية جهات العمل وتبادل مستندات الإصابات", 21, "توعية جهات العمل بزيارات ميدانية في 2027، وطلب تعميم لتوفير مستندات الإصابات، ثم إتاحة الحصول عليها إلكترونيا من الجهات الحكومية."],
    "4M06": ["152suht", 1, "متابعة طلبات المحاكم إلكترونيا", 22, "تمكين مكاتب المحاماة من تقديم طلبات المحاكم ومتابعتها إلكترونيا، وتطوير المساعد القانوني لاستقبال طلبات الجهات القضائية وتتبعها."],
    "4M19": ["1987p7c", 1, "إعداد تقارير حكومية تفاعلية حسب الطلب", 23, "إعداد لوحة تعرض بيانات المستفيدين المحدثة حسب المحافظة والفئة والعمر والجنس، وتتيح إصدار تقارير مخصصة للجهات الحكومية."],
    "4M20": ["12cvo2y", 3, "ربط أداء الخدمات بخطط تصحيحية محددة المسؤوليات", 24, "مقارنة أداء القنوات بنتائج الرضا والشكاوى، وتحديد المسؤول والمدة لكل إجراء تصحيحي، ثم قياس أثره."],
    "4M21": ["1n42tpq", 3, "توحيد مرجع الإجراءات والصلاحيات", 25, "توحيد السياسات والإجراءات والصلاحيات في مرجع إلكتروني يوضح مسار كل خدمة وينبه الموظفين عند التحديث."],
    "4M22": ["5hdpg2", 3, "اعتماد معايير موحدة لجاهزية الخدمات قبل الإطلاق", 26, "تقييم جاهزية الخدمات قبل إطلاقها بمعايير موحدة تشمل اختبار المسارات وتحديث الأدلة وتدريب الموظفين، ثم قياس أثر الإطلاق."],
    "4M26": ["xt028i", 3, "تحديث المرجع التشريعي وتوثيق تواريخ النفاذ", 27, "تحديث المساعد القانوني بالنصوص والتعديلات وتواريخ نفاذها، وربطها بالخدمات والإجراءات المعنية في مرجع تشريعي موحد."],
    "4M34": ["mb8r2d", 3, "توثيق الاستشارة القانونية للحالات المعقدة", 28, "إتاحة استشارة قانونية عاجلة لموظفي الفروع، مع رد رسمي موثق خلال مهلة محددة أو توضيح سبب التمديد ومدته."],
    "5M01": ["1x7qc68", 1, "معالجة الطلبات المتكررة من أول تواصل", 29, "تمكين موظفي المحافظات من معالجة الطلبات المتكررة من أول تواصل، بمرجع موحد وصلاحيات محددة، وإحالة الحالات المتخصصة إلكترونيا."],
    "5M12": ["npcj6c", 3, "مطابقة بيانات العقود والاشتراكات وكشف الفروقات", 30, "تتولى وزارة العمل مطابقة عقود غير العمانيين مع الاشتراكات آليا قبل إصدار المطالبات، بمتابعة المديرية العامة للاشتراكات ومكتب نائب الرئيس التنفيذي."],
    "5M13": ["1jztp7", 0, "توحيد الخصم المباشر بالتعاون مع البنوك", 31, "ربط الصندوق بالبنوك المشاركة لتفعيل الخصم المباشر إلكترونيا، وجدولة التحصيل ومطابقة المدفوعات والتنبيه عند التعثر."],
    "5M14": ["1qum7uj", 1, "محاكاة تكلفة شراء المدد الاعتبارية", 32, "تطوير حاسبة تتيح للمؤمن عليه مقارنة تكلفة شراء المدد الاعتبارية والأثر التأميني المتوقع لكل خيار."],
    "5M18": ["1y3hsn8", 2, "رصد أسئلة المجتمع وتوجيه التوعية بحسب المحافظة", 33, "يجمع سفراء التوعية الأسئلة المتكررة في كل محافظة، ويحللها مرصد نبض المجتمع لتوجيه مبادرات التوعية وقياس أثرها."],
    "5M40": ["umh3uv", 3, "تقييم جاهزية الفعاليات للتغطية الإعلامية بمعايير محددة", 34, "تحديد أولويات التغطية الإعلامية بتقييم أثر كل فعالية وارتباطها بأهداف الصندوق وتوافر البيانات والمتحدثين."],
    "5M45": ["1ejcb9k", 2, "إتاحة بوابة دعم معرفي موحدة للمحافظات", 35, "توفير بوابة موحدة لدوائر المحافظات تجمع الأدلة والحلول المعتمدة، وتتيح تقديم الاستفسارات ومتابعتها."],
    "6M36": ["snf1e9", 0, "تنسيق الاستجابة للطوارئ وتعزيز سلامة الفروع", 36, "تعيين مسؤولي اتصال للطوارئ في الفروع خلال الربع الأول من 2027، وتدريب الموظفين والحراس وفحص متطلبات السلامة واستكمال الربط الأمني."],
    "6M30": ["1m2b87e", 2, "استمرارية الخدمة في جميع المحافظات وقت الطوارئ", 37, "إعداد خطط استمرارية الخدمة للمحافظات في الربع الأول من 2027، وتقييم المخاطر في الثاني، وتوعية الموظفين في الثالث، واختبار الخطط في الرابع."],
    "6M37": ["ms58kd", 3, "التدقيق الذاتي الإلكتروني قبل إرسال المعاملة", 38, "إلزام موظف الفرع باستكمال قائمة تدقيق إلكترونية قبل إرسال أي معاملة."],
    "6M38": ["15x93ar", 1, "تجربة الخدمات الرقمية في فروع محددة قبل التعميم", 39, "فحص كل خدمة رقمية جديدة تقنيا وأمنيا، ثم تجربتها في فرع أو فرعين لمدة أسبوعين لرصد المشكلات قبل تعميمها."],
  };
  function fingerprint(str){
    let h=2166136261;
    for(const c of str.trim().replace(/\s+/gu,' ')) h=Math.imul(h^c.codePointAt(0),16777619);
    return (h>>>0).toString(36);
  }
  function review(seat,id,body){
    const entry=reviewed[seat+id];
    if(!entry||entry[0]!==fingerprint(body))return null;
    const [,group,title,order,summary]=entry;
    return {group,title,order,summary};
  }
  window.ForumAgreementReview=review;
  function record(r,{approved=false,seat,changes}={}){
    const card=node('article','','outcome-record');
    if(approved)card.dataset.noEdit='';
    card.dataset.editScope='outcome.'+r.id;
    const header=node('header');header.append(node('span',approved?'مخرج معتمد':'مدخل من المشورة','outcome-status'),node('h2',r.axis),node('p',r.division||'جميع التقسيمات المعنية','outcome-division'));
    card.append(header);
    const two=node('div','','outcome-pair');two.append(field('التحدي',r.desc||'لم يرد في المدخل'),field('الأثر',r.impact||'لم يرد في المدخل'));
    const agreedText=approved ? agreedProposal(seat,r,changes).trim() : '';
    const copy=agreedText && review(seat,r.id,agreedText);
    const agreement=field('ما تم الاتفاق عليه',copy?.summary || agreedText || (approved?'لم تسجل الطاولة حلا تطويريا لهذا المحور':'بانتظار اعتماد الحل التطويري'),'outcome-agreed');
    agreement.dataset.noEdit='';
    agreement.classList.toggle('is-pending',!agreedText);
    const mark=node('span',agreedText?'✓':'…','outcome-agreement-mark');
    mark.setAttribute('aria-hidden','true');
    agreement.querySelector('h3').prepend(mark,document.createTextNode(' '));
    card.append(agreement);
    const more=node('details','','lab-more');more.append(node('summary','التحدي والأثر وتفاصيل التنفيذ'),two);
    if(copy){
      more.querySelector('summary').textContent='نص الاتفاق الكامل والتحدي والأثر وتفاصيل التنفيذ';
      more.insertBefore(field('نص الاتفاق كما ورد من الطاولة',agreedText,'lab-original'),two);
    }
    card.append(more);
    if(!approved){
      const proposals=node('details');proposals.open=false;
      proposals.append(node('summary','الحلول المطروحة في المشورة'));
      if(r.solution)proposals.append(field('مقترح المديرية العامة لخدمات المتعاملين',r.solution));
      if(r.divAlt)proposals.append(field('مقترح '+(r.proposingDivision||'التقسيم الإداري المعني'),r.divAlt));
      if(!r.solution&&!r.divAlt)proposals.append(node('p','لم يُسجّل مقترح لهذا المحور.'));
      more.append(proposals);
    }
    const execution=node('details');execution.append(node('summary','تفاصيل التنفيذ والمتابعة'));
    const dl=node('dl');
    for(const [k,label] of Object.entries({owner:'المسؤول عن التنفيذ',priority:'الأولوية',duration:'مدة التنفيذ',kpi:'مؤشر المتابعة',resources:'الموارد المطلوبة',divAltOwner:'مسؤول المقترح الآخر',divAltDuration:'مدة المقترح الآخر',divAltPriority:'أولوية المقترح الآخر',divAltKpi:'مؤشر المقترح الآخر',divAltResources:'موارد المقترح الآخر'})){
      if(r[k])dl.append(node('dt',label),node('dd',r[k]));
    }
    execution.append(dl.children.length?dl:node('p','تُستكمل التفاصيل عند اعتماد المخرج.'));more.append(execution);return card;
  }
  window.ForumOutcomeRecord=record;
  const includedInLab=record=>!(record.chapter==='1' && record.id==='M32');
  window.ForumLabIncludes=includedInLab;
  // Address a result by its table and stable record ID, including shared axes.
  const section=document.getElementById('cooperation-results');
  let target=null;
  function clear(){
    target=null;
    section?.querySelectorAll('.lab-return-row,.lab-head .lab-return').forEach(el=>el.remove());
    section?.querySelectorAll('.lab-target').forEach(el=>el.classList.remove('lab-target'));
  }
  function jump(seat,topic){
    clear();
    target={seat,topic};
  }
  function reveal(){
    if(!target||!section?.classList.contains('active'))return;
    const pane=section.querySelector('.lab-axes');
    if(!pane)return;
    if(target.seat&&pane.dataset.table!==target.seat){
      const button=Array.from(section.querySelectorAll('.lab-tables button')).find(b=>b.dataset.table===target.seat);
      if(button){button.click();return}
    }
    const card=target.topic&&Array.from(pane.querySelectorAll('.outcome-record')).find(c=>c.dataset.labTopic===target.topic);
    const anchor=card||section.querySelector('.lab-head');
    if(!anchor||anchor.querySelector('.lab-return'))return;
    const back=node('button','العودة إلى الاتفاقات','lab-return');
    back.type='button';back.dataset.noEdit='';
    back.onclick=()=>window.ForumPrideLinks.back();
    if(card){
      card.classList.add('lab-target');
      const label=node('div','','lab-return-row');
      label.dataset.noEdit='';
      label.append(node('strong','مختبر الحلول · '+pane.querySelector('.lab-axis-head h2').textContent),back);
      card.prepend(label);
    }else anchor.append(back);
    requestAnimationFrame(()=>{
      if(!anchor.isConnected||!target||!section.classList.contains('active'))return;
      const top=Math.max(0,...Array.from(document.querySelectorAll('.site-header,.programme-nav'))
        .filter(el=>['fixed','sticky'].includes(getComputedStyle(el).position)&&el.offsetHeight)
        .map(el=>el.getBoundingClientRect().bottom));
      anchor.style.scrollMarginTop=(top+16)+'px';
      anchor.scrollIntoView({block:'start',behavior:'instant'});
      back.focus({preventScroll:true});
    });
  }
  if(section)window.ForumLab={jump,reveal,clear,focus:()=>target?{tab:'agreements',topic:target.topic,...(target.seat?{seat:target.seat}:{})}:{}};
  function deck(root, chapters, records, options) {
    const nav=node('nav','','lab-tables'),pane=node('section','','lab-axes');
    nav.setAttribute('aria-label','اختيار الطاولة');
    const layout=node('div','','lab-layout');
    const intro=node('header','','lab-head');
    intro.append(symbol('agreement'),node('h1','مختبر الحلول'));
    layout.append(nav,pane);root.replaceChildren(intro,layout);
    const title=node('h2','الطاولات');title.prepend(symbol('table'));nav.append(title);
    const digits=new Intl.NumberFormat('ar-OM-u-nu-arab');
    const number=n=>digits.format(n);
    function select(chapter){
      pane.dataset.table=chapter.key;
      const rows=records(chapter.key).filter(includedInLab);
      for(const b of nav.querySelectorAll('button'))b.setAttribute('aria-pressed',String(b.dataset.table===chapter.key));
      const heading=node('header','','lab-axis-head');
      heading.dataset.noEdit='';
      heading.append(node('h2','طاولة '+chapter.name),node('p',chapter.members||''),node('small',number(rows.length)+' محاور'));
      heading.querySelector('h2').prepend(symbol('axis'));pane.replaceChildren(heading);
      rows.forEach((r,i)=>{
        const card=record(r,options(r,chapter.key));card.dataset.labTopic=r.id;card.querySelector('header').prepend(node('span',(r.chapter==='all'?'المحور المشترك':'المحور '+number(i+1)),'lab-index'));pane.append(card);
      });
      reveal();
    }
    chapters.forEach((c,i)=>{
      const b=node('button');b.type='button';b.dataset.table=c.key;
      const symbol=node('span',number(i+1),'lab-number');b.append(symbol,node('strong',c.name));
      b.onclick=()=>{
        if(target&&(target.seat!==c.key||pane.dataset.table===c.key))clear();
        select(c);window.ForumEditor?.prepare();
      };nav.append(b);
    });
    return {select};
  }
  window.ForumOutcomeDeck=deck;
  const root=document.getElementById('solution-book');if(!root||!data)return;
  const chapters=data.chapters.filter(c=>c.key!=='all');
  let announced=null,loading=false;
  async function syncResults(){
    if(loading||document.hidden || new URLSearchParams(location.search).get('seat')==='screen')return;
    loading=true;
    try{
      const r=await fetch(window.ARRIVAL_SERVICE_ORIGIN+'/api/forum-council',{cache:'no-store',signal:AbortSignal.timeout(8500)});
      if(!r.ok)throw Error();
      const next=await r.json();
      if(!announced||announced.id!==next.id||announced.revision!==next.revision){announced=next;draw()}
      window.ForumPrideLinks?.connected('lab',true);
    }catch{window.ForumPrideLinks?.connected('lab',false)}finally{loading=false}
  }
  document.addEventListener('visibilitychange',syncResults);
  document.addEventListener('forum:links-open',syncResults);
  setInterval(()=>{if(document.querySelector('#cooperation-results.active,#pride-links.active'))syncResults()},9000);
  syncResults();
  function draw(){
    const active=root.querySelector('[aria-pressed="true"]')?.dataset.table;
    const rows=key=>data.records.filter(r=>r.chapter===key||r.sharedDivisions?.[key]).map(src=>
      ({...Object.fromEntries(Object.entries(src).map(([k,v])=>[k,k==='division'&&src.sharedDivisions?src.sharedDivisions[key]:typeof v==='string'?value(src,k):v])),...announced?.tables?.[key]?.entries?.[src.id]?.changes}));
    const options=(r,key)=>({seat:key,changes:announced?.tables?.[key]?.entries?.[r.id]?.changes,approved:!!announced?.tables?.[key]?.entries?.[r.id] && announced.tables[key].approved});
    if(announced)window.ForumPrideLinks?.lab(chapters,rows,options);
    const view=deck(root,chapters,rows,options);
    view.select(chapters.find(c=>c.key===active)||chapters[0]);
    window.ForumEditor?.prepare();
  }
  document.addEventListener('forum:content-applied',draw);window.ForumEditor?.ready.then(draw);draw();
})();
