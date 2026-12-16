// Shared presenter and reader view. The shadow root isolates the projector typography.
(() => {
 'use strict';
 const host=document.getElementById('pride-links');
 if(!host)return;
 const shadow=host.attachShadow({mode:'open'});
 shadow.innerHTML=`<link rel="stylesheet" href="pride-links.css?v=lab-count-2">
<div id="majlis-pride-flow" lang="ar" dir="rtl" data-phase="0" aria-label="من الاعتزاز إلى الاتفاق">
  <header>
    <div class="brand">ملتقى دوائر المحافظات <b></b> مجلس المشورة</div>
    <h2>من الاعتزاز إلى الاتفاق</h2>
    <small><span class="tally">جدار الاعتزاز</span><span class="health" role="status"></span></small>
  </header>
  <nav aria-label="مراحل العرض">
    <button type="button" data-jump="0" aria-current="step">جدار الاعتزاز</button>
    <span></span>
    <button type="button" data-jump="1">قيم الصندوق</button>
    <span></span>
    <button type="button" data-jump="2" aria-label="ما اتفقنا عليه، افتح مختبر الحلول" title="فتح مختبر الحلول">ما اتفقنا عليه</button>
  </nav>
  <div class="stage">
    <div class="empty" role="status"></div><div class="ornament" aria-hidden="true"><div></div></div>
    <div class="map">
      <div class="wordset" role="group" aria-label="أبرز الكلمات والعبارات في جدار الاعتزاز">
        <button type="button" class="word" data-id="0" hidden><span></span></button>
        <button type="button" class="word" data-id="0" hidden><span></span></button>
        <button type="button" class="word" data-id="1" hidden><span></span></button>
        <button type="button" class="word" data-id="1" hidden><span></span></button>
        <button type="button" class="word" data-id="2" hidden><span></span></button>
        <button type="button" class="word" data-id="2" hidden><span></span></button>
        <button type="button" class="word" data-id="3" hidden><span></span></button>
        <button type="button" class="word" data-id="3" hidden><span></span></button>
      </div>
      <svg class="threads" viewBox="0 0 100 800" preserveAspectRatio="none" aria-hidden="true"></svg>
      <div class="values" role="group" aria-label="قيم صندوق الحماية الاجتماعية">
        <button type="button" data-id="0"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2 8l4-4 5 2 4-2 7 4-3 9-3 1-3 3-9-7z M6 14l4-4 6 6m-5-10-4 4 2 2 4-3 6 6"/></svg><span>الشراكة</span></button>
        <button type="button" data-id="1"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 18v-2a7 7 0 1 1 6 0v2z M10 21h4 M12 18v-6l-2-2m2 2 2-2"/></svg><span>الابتكار</span></button>
        <button type="button" data-id="2"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 21v-3a6 6 0 0 1 12 0v3M13 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0M16 4a4 4 0 0 1 0 7M17 14a6 6 0 0 1 4 6"/></svg><span>الشمولية</span></button>
        <button type="button" data-id="3"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v18m-5 0h10M3 7l9-2 9 2M5 7l-3 8h6zM19 7l-3 8h6z"/></svg><span>النزاهة</span></button>
      </div>
      <svg class="ties" viewBox="0 0 100 800" preserveAspectRatio="none" aria-hidden="true"></svg>
      <div class="results" role="group" aria-label="عناوين الاتفاقات في مختبر الحلول">
        <button type="button" data-id="0">بانتظار الاعتماد</button>
        <button type="button" data-id="1">بانتظار الاعتماد</button>
        <button type="button" data-id="2">بانتظار الاعتماد</button>
        <button type="button" data-id="3">بانتظار الاعتماد</button>
      </div>
    </div>
  </div>
  <div class="note" aria-live="polite" aria-atomic="true"><span></span><button type="button" class="clear" hidden>كل القيم</button><button type="button" class="browse" disabled hidden><span>بانتظار الاتفاقات</span></button></div>
  <dialog aria-labelledby="detail-heading"><div class="detail-head"><strong id="detail-heading" class="detail-title"></strong><button type="button" class="dismiss">إغلاق</button></div><div class="accords"></div></dialog>
  <footer>
    <button type="button" class="prev" disabled><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 12h18m-7-7 7 7-7 7"/></svg> السابق</button>
    <button type="button" class="auto"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 4v16l13-8z"/></svg><span>عرض تلقائي</span></button>
    <button type="button" class="next"><span>كشف القيم</span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M21 12H3m7-7-7 7 7 7"/></svg></button>
  </footer>
</div>
`;
 const root=shadow.getElementById('majlis-pride-flow');
 const get=s=>root.querySelector(s), all=s=>Array.from(root.querySelectorAll(s));
 const list=get('.wordset'), words=all('.word'), values=all('.values button'),results=all('.results button');
 const next=get('.next'),prev=get('.prev'),auto=get('.auto'),clear=get('.clear');
 const reduce=matchMedia('(prefers-reduced-motion: reduce)');
 const notes=['أبرز العبارات المرتبطة بالقيم بحسب تكرارها في المشاركات','ربط تفسيري بين عبارات الجدار وقيم الصندوق','اختر البطاقة لفتح المختبر أو القيمة لعرض اتفاقاتها'];
 let phase=0,selected=-1,timer=null,compact=root.clientWidth<=550;
  // Reviewed against the exact agreed proposal, not the axis or draft solution.
  // A change in wording invalidates the editorial heading until the new text is reviewed.
  const reviewed={
    "2M03": ["5f1sxn", 0, "تصحيح البيانات بالتعاون مع الشركاء", 0],
    "2M02": ["1eoomc8", 1, "محاكاة المعاش والمكافأة بالحاسبة الذكية", 1],
    "1M16": ["mrxsx3", 2, "تقدير احتياج كل محافظة من الكوادر", 2],
    "2M28": ["1dis53o", 3, "إظهار مراحل المعاملة وأسباب الإرجاع أو الرفض", 3],
    "1M17": ["k3rko3", 2, "رفع مبادرات تحفيز موظفي الصفوف الأمامية للدراسة", 4],
    "1M23": ["1ee8bgg", 0, "تنظيم قبول الهبات وفتح حساب للرعاة بعد الاعتماد", 5],
    "1M24": ["av0psc", 3, "مقترح لضبط صرف نفقات الفعاليات من النثرية", 6],
    "1M25": ["1pjqx0s", 1, "دراسة اختصار إجراءات الإيفاد", 7],
    "1M39": ["1lmdtqr", 2, "دراسة دعم تنقل مديري الدوائر بحسب الحاجة", 8],
    "2M01": ["1x7qc68", 1, "معالجة الطلبات المتكررة من أول تواصل", 9],
    "2M04": ["dumroi", -1, "الاكتفاء بالحل المطبق للأمان الوظيفي", 10],
    "2M05": ["gohcn8", 2, "إتاحة المعالجة اليدوية لحالات الإجازات الاستثنائية", 11],
    "2M07": ["1pt2nhi", -1, "رفع موضوع المنافع إلى الرئيس ونائبه", 12],
    "2M08": ["ghnldn", 0, "مشاركة تحديثات الخدمات عبر منصة الجاهزية", 13],
    "2M15": ["4o2m3w", -1, "الاستفادة من نظام استشعار انقطاعات الربط", 14],
    "2M29": ["9q0udh", 2, "تزويد الفروع بخدمات لاسلكية خلال 2027", 15],
    "2M31": ["1y6piie", -1, "دراسة الأثر الرجعي للمستحقات والمنافع", 16],
    "2M33": ["1ekuxn0", -1, "عدم إصدار بيان الاستحقاقات الدوري", 17],
    "3M01": ["1mijjz3", 0, "تعيين ضباط اتصال للمنافع في الدوائر والتقسيمات المعنية", 18],
    "3M09": ["rehmbr", 0, "ربط مواعيد تقييم العجز بالمؤسسات الصحية", 19],
    "3M10": ["mfpssx", 2, "توسيع صلاحيات الاطلاع على بلاغات إصابات العمل", 20],
    "3M11": ["10cfs3w", 0, "نقل المعرفة إلى جهات العمل وتنفيذ زيارات ميدانية", 21],
    "4M06": ["152suht", 1, "متابعة طلبات المحاكم إلكترونيا", 22],
    "4M19": ["1987p7c", 1, "إعداد تقارير حكومية تفاعلية حسب الطلب", 23],
    "4M20": ["12cvo2y", 3, "ربط أداء الخدمات بخطط تصحيحية محددة المسؤوليات", 24],
    "4M21": ["1n42tpq", 3, "توحيد مرجع الإجراءات والصلاحيات", 25],
    "4M22": ["5hdpg2", 3, "اعتماد معايير موحدة لجاهزية الخدمات قبل الإطلاق", 26],
    "4M26": ["xt028i", 3, "تحديث المرجع التشريعي وتوثيق تواريخ النفاذ", 27],
    "4M34": ["mb8r2d", 3, "توثيق الاستشارة القانونية للحالات المعقدة", 28],
    "5M01": ["1x7qc68", 1, "معالجة الطلبات المتكررة من أول تواصل", 29],
    "5M12": ["npcj6c", 3, "مطابقة بيانات العقود والاشتراكات وكشف الفروقات", 30],
    "5M13": ["1jztp7", 0, "توحيد الخصم المباشر بالتعاون مع البنوك", 31],
    "5M14": ["1qum7uj", 1, "محاكاة تكلفة شراء المدد الاعتبارية", 32],
    "5M18": ["1y3hsn8", 2, "رصد أسئلة المجتمع وتوجيه التوعية بحسب المحافظة", 33],
    "5M40": ["umh3uv", 3, "تقييم جاهزية الفعاليات للتغطية الإعلامية بمعايير محددة", 34],
    "5M45": ["1ejcb9k", 2, "إتاحة بوابة دعم معرفي موحدة للمحافظات", 35],
    "6M36": ["snf1e9", 0, "تحديد مسؤولي اتصال للطوارئ في كل فرع", 36],
    "6M30": ["1m2b87e", 2, "استمرارية الخدمة في جميع المحافظات وقت الطوارئ", 37],
    "6M37": ["ms58kd", 3, "التدقيق الذاتي الإلكتروني قبل إرسال المعاملة", 38],
    "6M38": ["15x93ar", 1, "تجربة الخدمات الرقمية في فروع محددة قبل التعميم", 39]
  };
  function fingerprint(str){
    let h=2166136261;
    for(const c of str.trim().replace(/\s+/gu,' ')) h=Math.imul(h^c.codePointAt(0),16777619);
    return (h>>>0).toString(36);
  }
  const groups=['الشراكة','الابتكار','الشمولية','النزاهة'];
  const meaning=['العمل المشترك وتكامل الأدوار','تطوير أساليب العمل وتجربة حلول جديدة','مراعاة اختلاف الاحتياجات وإتاحة الخدمة للجميع','الوضوح والمساءلة وحماية الحقوق'];
  // Whole expressions from visible submissions. Count a term once per submission;
  // retain the original wording and never assign a generic word to a value.
  const dictionary=[
    ['الشراكة','روح الفريق','الفريق الواحد','التعاون','العمل الجماعي','التكامل','نتكامل','العمل معا','تعاون الفريق','التكاتف','الشركاء','العمل المشترك','العمل بروح الفريق'],
    ['الابتكار','الإبداع','التجديد','ابتكار الحلول','الريادة المؤسسية','حلول مبتكرة','تبسيط الإجراءات','التحول الرقمي','التطوير المستمر','أفكار جديدة','أفكار مبتكرة','التفكير الإبداعي'],
    ['الشمولية','خدمة المجتمع','كافة شرائح المجتمع','جميع فئات المجتمع','خدمة الجميع','تكافؤ الفرص','خدمة الإنسان','خدمة الناس','خدمة المستفيدين','العدالة الاجتماعية','التكافل الاجتماعي','كبار السن','الأشخاص ذوو الإعاقة','شمول الجميع','القرب من الناس','خدمة الوطن والمواطن','مجتمع متآلف متراحم','المجتمع','الناس'],
    ['النزاهة','المصداقية','الشفافية','الصدق','الإنصاف','الأمانة','صون الحقوق','حفظ الحقوق','العدالة','المساءلة','الثقة','ثقة المستفيدين','الإخلاص','صون كرامة الإنسان']
  ];
  const normalize=s=>s.normalize('NFKC').replace(/[\u0610-\u061a\u064b-\u065f\u0670\u06d6-\u06edـ]/gu,'').replace(/[أإآٱ]/g,'ا').replace(/ى/g,'ي').replace(/ه$/,'ة');
  const key=s=>normalize(s).replace(/^ال/,'');
  const terms=dictionary.flatMap((set,g)=>set.map((label,index)=>({g,label,index,parts:label.split(' ').map(key)}))).sort((a,b)=>b.parts.length-a.parts.length);
  function matchWall(lines){
    const hits=new Map();
    for(const line of lines){
      const tokens=line.replace(/خدم[ةه][ًٌٍَُِّْ]*المجتمع/gu,'خدمة المجتمع').match(/[\p{L}\p{M}ـ]+|[،؛.!؟]/gu)||[];
      const seen=new Set();
      for(let i=0;i<tokens.length;i++){
        const term=terms.find(t=>t.parts.every((p,n)=>{
          if(!tokens[i+n])return false;
          const raw=normalize(tokens[i+n]);
          return key(raw)===p || key(raw.replace(/^[وف]/,''))===p || key(raw.replace(/^[وف]?[بكل](?=ال)/,''))===p || key(raw.replace(/^[وف]?لل/,'ال'))===p;
        }));
        if(!term)continue;
        seen.add(term);i+=term.parts.length-1;
      }
      for(const t of seen)hits.set(t,(hits.get(t)||0)+1);
    }
    return groups.map((_,g)=>[...hits].filter(([t])=>t.g===g).sort(([a,n],[b,m])=>m-n||a.index-b.index).map(([t,count])=>({text:t.label,count})));
  }
  let grouped=groups.map(()=>[]),agreements=[],visibleCount=0;
  const states={lab:null,wall:null};
  function lab(chapters,rows,options){
    const next=[];
    for(const chapter of chapters){
      for(const record of rows(chapter.key).filter(window.ForumLabIncludes)){
        const {approved,changes}=options(record,chapter.key);
        if(!approved)continue;
        const body=window.ForumAgreedProposal(chapter.key,record,changes).trim();
        if(!body)continue;
        const id=chapter.key+record.id;
        const entry=reviewed[id];
        const verified=entry && entry[0]===fingerprint(body);
        const group=verified?entry[1]:-1;
        const title=verified?entry[2]:'محور '+record.axis;
        const same=next.find(a=>a.group===group && a.body===body && a.title===title);
        const source={seat:chapter.key,topic:record.id,name:chapter.name};
        if(same)same.sources.push(source);
        else next.push({id,sources:[source],group,title,body,axis:record.axis,verified});
      }
    }
    agreements=next;
    agreements.sort((a,b)=>(reviewed[a.id]?.[3]??1000)-(reviewed[b.id]?.[3]??1000));
    for(const [i,b] of results.entries()){
      const items=agreements.filter(a=>a.group===i);
      b.replaceChildren();
      const main=items[0],count=items.length;
      const badge=node('span','');badge.className='total';
      const unit=count===1?'اتفاق':count===2?'اتفاقان':count>=3&&count<=10?'اتفاقات':'اتفاقا';
      badge.append(node('bdi',String(count)),node('small',unit));
      b.append(badge,node('span',main?.title||'لا يوجد اتفاق مرتبط'));
      b.disabled=!main;
      b.dataset.record=main?.id||'';
      const label=groups[i]+'، '+count+' '+unit;
      b.setAttribute('aria-label',main?label+'، فتح '+main.title+' في مختبر الحلول، طاولة '+main.sources[0].name:label);
      values[i].setAttribute('aria-label',label);
    }
    get('.browse').disabled=!agreements.length;
    get('.browse span').textContent=agreements.length?'كل الاتفاقات ('+agreements.length+')':'بانتظار الاتفاقات';
    if(dialog.open)details(filter);
  }
  function node(tag,text){
    const el=document.createElement(tag);el.textContent=text;return el;
  }
  const dialog=get('dialog');
  let filter=-1,followRecord='';
  function details(id){
    filter=id;
    const content=get('.accords'),opened=[...content.querySelectorAll('details[open]')].map(x=>x.dataset.record);
    content.replaceChildren();
    get('.detail-title').textContent=id<0?'اتفاقات مختبر الحلول':groups[id]+' · '+meaning[id];
    const entries=agreements.filter(a=>id<0||a.group===id);
    if(!entries.length)content.append(node('p','لا توجد اتفاقات معتمدة لعرضها حاليا.'));
    for(const item of entries){
      const d=document.createElement('details');d.dataset.record=item.id;d.name='pride-agreement';
      const s=node('summary',item.title);
      s.append(node('small',item.sources.map(t=>'طاولة '+t.name).join('، ')+' · '+(groups[item.group]||'دون تصنيف')));
      d.append(s);if(item.verified)d.append(node('strong',item.axis));d.append(node('p',item.body));
      for(const source of item.sources){
        const go=node('button','فتح في مختبر الحلول · طاولة '+source.name);
        go.type='button';go.className='lab-link';go.onclick=()=>openLab(source);
        d.append(go);
      }
      d.open=opened.includes(item.id);
      content.append(d);
    }
    if(!dialog.open){dialog.showModal();content.scrollTop=0}
    if(followRecord){
      for(const row of content.children){
        if(row.dataset.record!==followRecord)continue;
        row.open=true;content.scrollTop=row.offsetTop-get('.detail-head').offsetHeight;
      }
    }
  }
  get('.dismiss').onclick=()=>dialog.close();
  dialog.addEventListener('close',()=>{followRecord=''});
  get('.browse').onclick=()=>{stop();details(-1)};
  dialog.addEventListener('keydown',e=>e.stopPropagation());
  function refreshWords(){
    const peak=Math.max(1,...grouped.flat().map(t=>t.count));
    words.forEach((el,i)=>{
      const term=grouped[i>>1][i%2];
      el.firstElementChild.textContent=term?.text||'';
      el.hidden=!term;
      el.style.setProperty('--rank',term?peak===1 ? .55 : Math.log(term.count)/Math.log(peak):0);
      el.firstElementChild.classList.toggle('hero',!!term&&term.count===peak);
      const single=grouped[i>>1].length===1 && i%2===0;
      el.style.gridRow=single?(i+1)+' / span 2':String(i+1);
      const y=(i>>1)*200+100;
      get('.threads').children[i].setAttribute('d',single?'M100 '+y+'H0':'M100 '+(i*100+50)+' C48 '+(i*100+50)+' 60 '+y+' 0 '+y);
    });
    missing.forEach((el,g)=>{el.hidden=!!grouped[g].length});
    all('.threads path').forEach((el,i)=>el.style.visibility=words[i].hidden?'hidden':'visible');
    if(!phase)cloud();
    emphasize(selected);
  }
  function connected(key,value){
    if(states[key]===value)return;
    states[key]=value;
    get('.health').textContent=states.wall===false?'تعذر تحديث الجدار':states.lab===false?'تعذر تحديث المختبر':states.wall===null?'جار تحديث الجدار':states.lab===null?'جار تحديث المختبر':'';
    emphasize(selected);
  }
  function status(){
    const noTerms=!grouped.some(g=>g.length);
    get('.empty').hidden=phase!==0||!noTerms;
    get('.empty').textContent=!states.wall?(states.wall===false?'تعذر الاتصال بجدار الاعتزاز':'جار تحميل المشاركات…'):visibleCount?'لم ترد بعد عبارات مرتبطة بالقيم':'بانتظار مشاركات جدار الاعتزاز';
    get('.tally').textContent=visibleCount?visibleCount+' '+(visibleCount>=3&&visibleCount<=10?'مشاركات':'مشاركة')+' في الجدار':'جدار الاعتزاز';
    const pair=grouped[selected]?.slice(0,2).map(t=>'«'+t.text+'»').join(' و');
    get('.note span').textContent=selected<0?notes[phase]:[pair,groups[selected],meaning[selected]].filter(Boolean).join(' · ');
  }

 function path(g,start,end){
   const p=document.createElementNS('http://www.w3.org/2000/svg','path');
   p.dataset.id=g;p.setAttribute('pathLength','1');
   p.setAttribute('d','M 100 '+start+' C 48 '+start+' 60 '+end+' 0 '+end);
   return p;
 }
 for(let i=0;i<4;i++){
   let y=100+i*200;
   get('.threads').append(path(i,y-50,y),path(i,y+50,y));
   get('.ties').append(path(i,y,y));
 }
 function cloud(){
   const ranked=words.filter(w=>!w.hidden).sort((a,b)=>Number(b.style.getPropertyValue('--rank'))-Number(a.style.getPropertyValue('--rank')));
   const rows=compact?[[4],[1],[0],[3,2],[5],[6,7]]:[[4,1],[5,0,3],[2,6,7]];
   if(!ranked.length){list.replaceChildren();return}
   list.replaceChildren();
   rows.forEach(part=>{
     const line=document.createElement('div');line.className='cloudrow';
     part.forEach(i=>{if(ranked[i])line.append(ranked[i])});if(line.children.length)list.append(line);
   });
   fit();
 }
 function fit(){
   if(phase!==0||!list.clientWidth)return;
   words.forEach(w=>w.style.removeProperty('font-size'));
   let ratio=1;
   for(const r of list.children){
     const gap=parseFloat(getComputedStyle(r).columnGap)||0;
     const total=Array.from(r.children).reduce((n,e)=>n+e.offsetWidth,0);
     ratio=Math.min(ratio,(r.clientWidth-gap*(r.children.length-1)-8)/Math.max(1,total));
   }
   const freeHeight=list.clientHeight-(list.children.length-1)*(parseFloat(getComputedStyle(list).rowGap)||0);
   const required=Array.from(list.children).reduce((sum,row)=>sum+row.offsetHeight,0);
   if(required)ratio=Math.min(ratio,freeHeight/required);
   if(ratio<1)words.filter(w=>!w.hidden).forEach(w=>w.style.fontSize=(parseFloat(getComputedStyle(w).fontSize)*ratio)+'px');
 }
 function emphasize(id){
   selected=id;
   all('.map [data-id]').forEach(el=>{
     el.classList.toggle('dim',id>=0&&+el.dataset.id!==id);
     if(el.tagName==='BUTTON')el.setAttribute('aria-pressed',String(+el.dataset.id===id));
   });
   clear.hidden=id===-1;
   get('.browse').hidden=phase!==2;
   status();
 }
 function visibleItems(){
   return [...words.map(w=>w.firstElementChild),...values,...results].filter(el=>el.offsetWidth>0);
 }
 function move(to,chosen=-1){
   const old=phase;
   if(to!==2&&dialog.open)dialog.close();
   if(old===to){emphasize(chosen);return}
   const oldPos=new Map(visibleItems().map(el=>[el,el.getBoundingClientRect()]));
   (get('.map').getAnimations?.({subtree:true})||[]).forEach(anim=>anim.cancel());
   phase=to;root.dataset.phase=String(phase);
   if(to===0)cloud();
   else if(old===0){words.forEach(w=>w.style.removeProperty('font-size'));list.replaceChildren(...words,...missing)}
   all('nav button').forEach((btn,i)=>{if(i===to)btn.setAttribute('aria-current','step');else btn.removeAttribute('aria-current')});
   all('nav>span').forEach((span,i)=>span.classList.toggle('lit',to>i));
   prev.disabled=to===0;
   next.querySelector('span').textContent=['كشف القيم','كشف الاتفاقات','إعادة العرض'][phase];
   emphasize(chosen);
   if(!reduce.matches&&root.offsetWidth){
     visibleItems().forEach((el,i)=>{
       const now=el.getBoundingClientRect(),oldBox=oldPos.get(el);if(!now.width||!now.height)return;
       const ease='cubic-bezier(.22,.82,.23,1)';
       if(oldBox){
         const x=oldBox.left+oldBox.width/2-now.left-now.width/2;
         const y=oldBox.top+oldBox.height/2-now.top-now.height/2;
         const scale=el.tagName==='SPAN'?Math.min(oldBox.height/now.height,oldBox.width/now.width):1;
         el.animate([{transform:'translate('+x+'px,'+y+'px) scale('+scale+')'},{transform:'none'}],{duration:780,delay:(i%8)*23,easing:ease,fill:'backwards'});
       }else{
         el.animate([{transform:'translateX(26px) scale(.93)',opacity:0},{transform:'none',opacity:el.classList.contains('dim') ? .36 : 1}],{duration:520,delay:(results.includes(el)&&old===0?1020:490)+(+el.dataset.id)*82,fill:'backwards',easing:ease});
       }
     });
     if(to>0)all('.threads path, .ties path').forEach(p=>{
       if(p.parentNode.classList.contains('ties')&&to!==2)return;
       const late=old===0&&p.parentNode.classList.contains('ties');
       p.animate([{strokeDasharray:'1 1',strokeDashoffset:1},{strokeDasharray:'1 1',strokeDashoffset:0}],{delay:(late?865:380)+Number(p.dataset.id)*80,duration:570,easing:'ease-in-out',fill:'backwards'});
     });
   }
 }
 function stop(){
   clearTimeout(timer);timer=null;auto.querySelector('span').textContent='عرض تلقائي';auto.setAttribute('aria-pressed','false');
 }
 function play(){
   if(timer!==null){stop();return}
   if(phase===2)move(0);
   emphasize(-1);auto.querySelector('span').textContent='إيقاف العرض';auto.setAttribute('aria-pressed','true');
   function advance(){
     move(phase+1);
     if(phase===2){stop();return}
     timer=setTimeout(advance,3800);
   }
   timer=setTimeout(advance,phase===0?1750:1200);
 }
 next.onclick=()=>{stop();move((phase+1)%3,phase===1?selected:-1)};
 prev.onclick=()=>{stop();if(phase)move(phase-1,phase===2?selected:-1)};
 auto.onclick=play;
 clear.onclick=()=>{stop();emphasize(-1)};
 let openPage,returnState;
 function openLab(source){
   stop();
   returnState={step:phase,group:selected};
   if(dialog.open)dialog.close();
   window.ForumLab.jump(source?.seat,source?.topic);
   openPage('cooperation-results');
   window.ForumLab.reveal();
 }
 all('nav button').forEach(btn=>btn.onclick=()=>{
   stop();
   if(btn.dataset.jump==='2')openLab();
   else move(+btn.dataset.jump);
 });
 get('.map').addEventListener('click',event=>{
   const hit=event.target.closest('button[data-id]');if(!hit)return;
   stop();const id=Number(hit.dataset.id);
   if(results.includes(hit)){
     const item=agreements.find(a=>a.id===hit.dataset.record);
     if(item)openLab(item.sources[0]);
     return;
   }
   if(phase===2&&values.includes(hit)&&!results[id].disabled){emphasize(id);details(id);return}
   if(phase===0)move(1,id);
   else if(phase===1&&values.includes(hit))move(2,id);
   else emphasize(selected===id?-1:id);
 });

 const missing=groups.map((g,i)=>{
   const el=node('span','لم ترد عبارة مباشرة');el.className='missing';
   el.style.gridRow=(2*i+1)+' / span 2';return el;
 });

 refreshWords();lab([],()=>[],()=>({}));
 shadow.querySelector('link').addEventListener('load',fit);
 const projector=()=>host.toggleAttribute('data-projector',document.body.classList.contains('presenting'));
 projector();
 new MutationObserver(projector).observe(document.body,{attributes:true,attributeFilter:['class']});
 new ResizeObserver(()=>{
   const small=root.clientWidth<=550;
   if(small!==compact){compact=small;if(phase===0)cloud()}
   else fit();
 }).observe(root);
 document.fonts.ready.then(fit);
 window.ForumPrideLinks={
   bind(navigate){openPage=navigate},
   back(){
     const state=returnState||{step:2,group:-1};
     openPage('pride-links');
     move(state.step,state.group);
     requestAnimationFrame(()=>get('nav [aria-current]').focus({preventScroll:true}));
   },
   wall(lines){visibleCount=lines.length;grouped=matchWall(lines);refreshWords()},
   lab,connected,
   active(on){
     if(!document.getElementById('cooperation-results').classList.contains('active')){
       window.ForumLab?.clear();returnState=null;
     }
     if(!on){stop();if(dialog.open)dialog.close();return}
     stop();move(0);fit();document.dispatchEvent(new Event('forum:links-open'));
   },
   focus(){
     const focus={slide:String(phase),topic:String(selected),tab:dialog.open?'list'+filter:'closed'};
     if(dialog.open)focus.axis=get('details[open]')?.dataset.record;
     return focus;
   },
   follow(state){
     stop();
     const step=Number(state.slide),id=Number(state.topic);
     if([0,1,2].includes(step))move(step,[0,1,2,3].includes(id)?id:-1);
     if(/^list(-1|[0-3])$/.test(state.tab)){
       followRecord=state.axis||'';
       details(Number(state.tab.slice(4)));
       for(const row of all('details')){
         row.open=row.dataset.record===state.axis;
         if(row.open)get('.accords').scrollTop=row.offsetTop-get('.detail-head').offsetHeight;
       }
     }
     else if(dialog.open)dialog.close();
   }
 };
 if(host.classList.contains('active'))window.ForumPrideLinks.active(true);
})();
