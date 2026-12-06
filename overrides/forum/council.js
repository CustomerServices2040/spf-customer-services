(() => {
  'use strict';
  const root=document.querySelector('#cooperation .cc-book'), source=document.getElementById('cc-content-source');
  if(!root||!source)return;
  const seed=JSON.parse(source.textContent), chapters=seed.chapters, storage='forum-cooperation-review-v1';
  const localAllowed=root.hasAttribute('data-review-local');
  const labels={axis:'عنوان المحور',desc:'شرح المحور والتحدي',division:'التقسيم الإداري المعني',impact:'الأثر المؤسسي المباشر',govWants:'ما تطلبه دوائر المحافظات من التقسيم',solution:'الحل المقترح',owner:'المسؤول عن التنفيذ',priority:'الأولوية',kpi:'المؤشر القابل للقياس',duration:'مدة التنفيذ',resources:'الموارد المطلوبة',innov:'مقترح ابتكاري / تطويري',divViews:'مرئيات التقسيم الإداري',divWants:'ما يطلبه التقسيم من دوائر المحافظات',divAlt:'الحل الآخر من التقسيم الإداري',divAltOwner:'المسؤول عن تنفيذ الحل الآخر',divAltPriority:'أولوية الحل الآخر',divAltKpi:'مؤشر قابل للقياس للحل الآخر',divAltDuration:'مدة تنفيذ الحل الآخر',divAltResources:'الموارد المطلوبة للحل الآخر'};
  let edits={}, records=[], current=null, previousFocus=null, stage=false, phase=0;
  if(localAllowed)try{const x=JSON.parse(localStorage.getItem(storage)||'{}');if(x&&typeof x==='object')edits=x;}catch{}
  const read=()=>{records=chapters.flatMap(c=>seed.records.filter(a=>a.chapter===c.key).map(a=>{
    const x=edits[a.id]||{},safe={};
    for(const k of Object.keys(labels))if(typeof x[k]==='string')safe[k]=x[k].slice(0,12000);
    return {...a,...safe};
  }));};read();
  const $=k=>root.querySelector(k), $$=k=>[...root.querySelectorAll(k)];
  const el=(tag,t,cls)=>{const e=document.createElement(tag);if(t!=null)e.textContent=t;if(cls)e.className=cls;return e;};
  const nfmt=new Intl.NumberFormat('ar-OM-u-nu-arab',{useGrouping:false}), num=n=>nfmt.format(n);
  const ref=a=>a.no||a.id, chapter=a=>chapters.find(c=>a.chapter===c.key);
  const normalize=(s='')=>String(s).normalize('NFKD').replace(/[\u064b-\u065f\u0670\u0640]/g,'').replace(/[أإآ]/g,'ا').replace(/ى/g,'ي').replace(/[٠-٩۰-۹]/g,d=>'٠١٢٣٤٥٦٧٨٩'.includes(d)?'٠١٢٣٤٥٦٧٨٩'.indexOf(d):'۰۱۲۳۴۵۶۷۸۹'.indexOf(d)).toLowerCase().trim();
  const home=$('[data-cc-view="home"]'), reader=$('[data-cc-view="reader"]'), dialog=$('#cc-editor'), query=$('#cc-query');
  const say=t=>$('#cc-announcement').textContent=t;
  const button=(t,k,v)=>{const e=el('button',t);e.type='button';if(k)e.dataset[k]=v;return e;};
  function row(title,sub,number,id,common=false){
    const b=button(null,'ccOpen',id);b.className='cc-row'+(common?' cc-common':'');
    const lbl=el('span',title);lbl.append(el('small',sub));const r=el('b',number);r.dir='auto';
    const arrow=el('i','←');arrow.setAttribute('aria-hidden','true');b.append(r,lbl,arrow);return b;
  }
  // Presentation layer: reuse the original Council palette and all source fields.
  const presentationStyle=el('style');
  presentationStyle.textContent=`
#cooperation #cc-chapters{position:relative;grid-template-columns:repeat(3,minmax(0,1fr));gap:14px;isolation:isolate}
#cooperation #cc-chapters::before{content:"";position:absolute;inset:12% 16%;border:1px solid var(--cc-gold);border-radius:45%;z-index:-1;pointer-events:none}
#cooperation #cc-chapters .cc-row{grid-column:auto;min-height:110px;grid-template-columns:38px 1fr 16px;background:var(--cc-white)}
#cooperation #cc-chapters .cc-row:hover{background:var(--cc-paper);border-color:var(--cc-gold);transform:translateY(-2px)}
#cooperation #cc-chapters .cc-common{grid-area:2/2;min-height:126px;background:var(--cc-pine);color:var(--cc-white);border:1px solid var(--cc-gold)}
#cooperation #cc-chapters .cc-common :is(b,i,small){color:var(--cc-gold)}
#cooperation #cc-chapters .cc-common:hover{background:var(--cc-forest)}
#cooperation #cc-chapters .cc-row span{font-size:clamp(.95rem,1.25vw,1.14rem)}
#cooperation .cc-reading.cc-stage{width:100%;max-width:none;min-height:100dvh;padding:clamp(16px,3vw,48px) clamp(18px,5vw,86px) 120px;background:radial-gradient(ellipse at top right,var(--cc-pine),var(--cc-forest) 65%);overflow:auto;overscroll-behavior:contain}
#cooperation .cc-stage .cc-toolbar,#cooperation .cc-stage .cc-track{max-width:1420px;margin-inline:auto}
#cooperation .cc-stage .cc-track{background:#ffffff22}
#cooperation .cc-stage .cc-track span{background:var(--cc-gold)}
#cooperation .cc-stage .cc-leaf{max-width:1420px;padding:clamp(12px,2.4vw,38px) 0 90px}
#cooperation .cc-stage #cc-breadcrumb{color:var(--cc-gold);font-size:clamp(.85rem,1.25vw,1.15rem)}
#cooperation .cc-stage #cc-topic{font-size:clamp(1.75rem,3.45vw,3.85rem);line-height:1.35;margin:9px 0 18px;color:var(--cc-white)}
#cooperation .cc-stage #cc-summary{display:none}
#cooperation .cc-stage #cc-stage-detail{font-size:clamp(1.12rem,1.85vw,2rem);line-height:1.62;white-space:normal}
#cooperation .cc-phase-nav{display:flex;gap:8px;flex-wrap:wrap;margin:0 0 20px}
#cooperation .cc-phase-nav button{flex:1 1 125px;min-height:40px;font-size:clamp(.78rem,1.1vw,1rem);color:var(--cc-white);border-color:#ffffff37;background:#ffffff09;text-align:start}
#cooperation .cc-phase-nav button[aria-current="step"]{background:var(--cc-gold);color:var(--cc-forest);border-color:var(--cc-gold)}
#cooperation .cc-phase-nav button[data-done="true"]{border-color:var(--cc-muted)}
#cooperation .cc-phase-panel{border-top:1px solid var(--cc-gold);padding-top:clamp(14px,2vw,26px);animation:cc-reveal .32s ease-out both}
#cooperation .cc-phase-heading{color:var(--cc-gold);font-size:clamp(1.1rem,1.7vw,1.65rem);margin:0 0 10px;font-weight:800}
#cooperation .cc-phase-copy{font-size:clamp(1.15rem,2vw,2.15rem);line-height:1.65;white-space:pre-line;overflow-wrap:anywhere;color:var(--cc-white)}
#cooperation .cc-phase-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:clamp(12px,2vw,28px);align-items:start}
#cooperation .cc-solution{padding:clamp(14px,2vw,26px);border:1px solid var(--cc-line);border-top:4px solid var(--cc-gold);border-radius:12px;background:var(--cc-white);color:var(--cc-ink)}
#cooperation .cc-solution.cc-division{border-top-color:var(--cc-muted);background:var(--cc-paper)}
#cooperation .cc-solution h3{color:var(--cc-deep);font-size:clamp(1rem,1.5vw,1.55rem);line-height:1.45;margin-bottom:12px}
#cooperation .cc-solution.cc-division h3{color:var(--cc-pine)}
#cooperation .cc-solution .cc-phase-copy{font-size:clamp(1.02rem,1.55vw,1.65rem);color:var(--cc-ink)}
#cooperation .cc-phase-extra{margin-top:18px;border-top:1px solid #ffffff30;padding-top:10px;font-size:clamp(.95rem,1.25vw,1.3rem)}
#cooperation .cc-phase-extra .cc-field{background:#ffffff0c;color:var(--cc-white)}
#cooperation .cc-phase-extra .cc-field dt{color:var(--cc-gold)}
#cooperation .cc-stage .cc-step{max-width:1420px;margin:0 auto;background:var(--cc-forest);gap:10px}
#cooperation .cc-stage .cc-step button[data-cc-action="next"]:not(:disabled){background:var(--cc-gold);color:var(--cc-forest);border-color:var(--cc-gold)}
#cooperation .cc-stage .cc-step button{min-height:48px;font-size:clamp(.82rem,1.2vw,1.13rem)}
#cooperation .cc-phase-counter{color:var(--cc-gold);font-size:clamp(.78rem,1.1vw,1rem);text-align:center}
@keyframes cc-reveal{from{opacity:0;transform:translateY(9px)}to{opacity:1;transform:translateY(0)}}
@media(max-width:760px){#cooperation #cc-chapters{grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}#cooperation #cc-chapters::before{display:none}#cooperation #cc-chapters .cc-common{grid-area:auto;grid-column:1/-1;grid-row:1;min-height:80px}#cooperation #cc-chapters .cc-row{min-height:88px;padding:9px;grid-template-columns:28px 1fr 12px}#cooperation .cc-phase-grid{grid-template-columns:1fr}#cooperation .cc-stage .cc-step{inset-inline:12px}#cooperation .cc-stage #cc-topic{font-size:clamp(1.5rem,5vw,2.5rem)}}
@media(max-width:420px){#cooperation #cc-chapters{grid-template-columns:1fr}#cooperation .cc-phase-nav button{flex-basis:40%}#cooperation .cc-phase-counter{max-width:90px}}
@media(prefers-reduced-motion:reduce){#cooperation .cc-phase-panel{animation:none!important}#cooperation #cc-chapters .cc-row{transform:none!important}}
`;
  document.head.append(presentationStyle);
  const phaseNames=['المحور','الأثر','المطلوب','الحلول المقترحة'];
  const counter=el('span',null,'cc-phase-counter');counter.hidden=true;
  const nextButton=$('[data-cc-action="next"]'), prevButton=$('[data-cc-action="prev"]');
  nextButton.before(counter);
  function renderPhase(a){
    const detail=$('#cc-stage-detail');detail.replaceChildren();detail.hidden=false;
    const nav=el('nav',null,'cc-phase-nav');nav.setAttribute('aria-label','مراحل عرض المحور');
    phaseNames.forEach((name,i)=>{const b=button(num(i+1)+' · '+name,'ccPhase',String(i));if(i===phase)b.setAttribute('aria-current','step');if(i<phase)b.dataset.done='true';nav.append(b);});
    const panel=el('section',null,'cc-phase-panel');panel.append(el('h2',phaseNames[phase],'cc-phase-heading'));
    const copy=(value,fallback='لم يرد نص في المادة المرجعية.')=>el('p',String(value||'').trim()||fallback,'cc-phase-copy');
    if(phase===0){panel.append(copy(a.desc));}
    if(phase===1){panel.append(copy(a.impact));}
    if(phase===2){panel.append(copy(a.govWants));}
    if(phase===3){
      const grid=el('div',null,'cc-phase-grid');
      const solution=(title,value,cls,fallback)=>{const box=el('section',null,'cc-solution '+cls);box.append(el('h3',title),copy(value,fallback));return box;};
      grid.append(solution('المديرية العامة لخدمات المتعاملين',a.solution,'','لم يرد حل مقترح في المادة المرجعية.'),solution('التقسيم الإداري المعني',a.divAlt,'cc-division','لم يرد حل بديل مقترح في المادة المرجعية.'));panel.append(grid);
      const extra=el('details',null,'cc-phase-extra');extra.append(el('summary','تفاصيل التنفيذ ومرئيات التقسيم الإداري'));
      const data=rows(a,['division','owner','priority','kpi','duration','resources','innov','divViews','divWants','divAltOwner','divAltPriority','divAltKpi','divAltDuration','divAltResources']);
      if(data.children.length){extra.append(data);panel.append(extra);}
    }
    detail.append(nav,panel);counter.hidden=false;counter.textContent='المرحلة '+num(phase+1)+' / '+num(phaseNames.length);
    prevButton.textContent=phase>0?'→ المرحلة السابقة':'→ المحور السابق';
    nextButton.textContent=phase<phaseNames.length-1?'إظهار '+phaseNames[phase+1]+' ←':'المحور التالي ←';
    const pos=records.indexOf(a);prevButton.disabled=phase===0&&pos===0;nextButton.disabled=phase===phaseNames.length-1&&pos===records.length-1;
  }
  function goPhase(i){phase=Math.max(0,Math.min(phaseNames.length-1,i));const a=records.find(x=>x.id===current);if(a){renderPhase(a);reader.scrollTo(0,0);say(phaseNames[phase]);}}
  function renderIndex(){
    const terms=normalize(query.value).split(/\s+/).filter(Boolean), searching=terms.length>0, target=$('#cc-results'), grid=$('#cc-chapters');
    target.hidden=!searching; grid.hidden=searching; $('[data-cc-action="clear"]').hidden=!query.value;
    if(!searching){
      target.replaceChildren();grid.replaceChildren(...chapters.map(c=>{
        const list=records.filter(a=>a.chapter===c.key), title=c.key==='all'?'محور مشترك لجميع الطاولات':c.name;
        return row(title,c.key==='all'?'ابدأ بمحور يجمع الطاولات':'عدد المحاور: '+num(list.length),c.key==='all'?'الكل':num(+c.key),list[0].id,c.key==='all');
      }));return;
    }
    const matches=records.filter(a=>{const hay=normalize(Object.values(a).join(' ')+' '+chapter(a).name);return terms.every(q=>hay.includes(q));});
    const count=el('p',matches.length?'نتائج البحث: '+num(matches.length):'لا توجد نتائج. جرّب رقم المحور أو كلمة أخرى.','cc-note');
    count.setAttribute('role','status');const list=el('div',null,'cc-grid');list.append(...matches.map(a=>row(a.axis,chapter(a).name,ref(a),a.id)));target.replaceChildren(count,list);
  }
  function rows(a,keys){const out=el('dl',null,'cc-fieldgrid');
    keys.forEach(k=>{if(!a[k])return;const d=el('div',null,'cc-field');d.append(el('dt',labels[k]),el('dd',a[k]));out.append(d);});
    return out;
  }
  const groupings=[
    ['سياق المحور والأثر',['division','impact','govWants']],
    ['الحل المقترح ومؤشرات التنفيذ',['solution','owner','priority','kpi','duration','resources','innov']],
    ['مرئيات التقسيم الإداري والحل البديل',['divViews','divWants','divAlt','divAltOwner','divAltPriority','divAltKpi','divAltDuration','divAltResources']]
  ];
  function show(id,{focus=true}={}){
    const a=records.find(x=>x.id===id);if(!a)return;
    current=id;home.hidden=true;reader.hidden=false;
    const pos=records.indexOf(a), ch=chapter(a), label=ch.key==='all'?'المحور المشترك':'الطاولة '+num(+ch.key)+' · '+ch.name;
    $('#cc-progress').textContent='المحور '+num(pos+1)+' من '+num(records.length);
    $('.cc-track span').style.width=((pos+1)/records.length*100)+'%';
    $('#cc-breadcrumb').textContent=label+' / '+ref(a);
    $('#cc-chapter-label').textContent=ch.name;
    $('#cc-topic').textContent=a.axis;const full=a.desc||'';const lead=full;$('#cc-summary').textContent=lead;
    const buttons=records.filter(x=>a.chapter===x.chapter).map(x=>{const b=button(null,'ccOpen',x.id);b.append(el('bdi',ref(x)),el('span',x.axis));if(x.id===a.id)b.setAttribute('aria-current','true');return b;});
    $('#cc-chapter-items').replaceChildren(...buttons);
    const groups=groupings.flatMap(([name,keys],i)=>{const data=rows(a,keys);if(!data.children.length)return [];const d=el('details');d.open=i===0;d.append(el('summary',name),data);return [d];});
    if(localAllowed){const d=el('div',null,'cc-editbar');d.append(button('تحرير المحور محليًا','ccAction','edit'));groups.push(d);}
    $('#cc-fields').replaceChildren(...groups);
    const detail=$('#cc-stage-detail');detail.replaceChildren();
    if(stage){renderPhase(a);}else{detail.hidden=true;counter.hidden=true;prevButton.textContent='→ السابق';nextButton.textContent='التالي ←';prevButton.disabled=pos===0;nextButton.disabled=pos===records.length-1;}
    if(focus){if(stage)reader.scrollTo(0,0);else window.scrollTo(0,0);$('#cc-topic').focus({preventScroll:true});}
  }
  function closeStage(){stage=false;reader.classList.remove('cc-stage');reader.removeAttribute('role');reader.removeAttribute('aria-modal');reader.removeAttribute('aria-labelledby');document.body.classList.remove('cc-stage-open');$('[data-cc-action="stage"]').textContent='وضع العرض ⛶';$('#cc-stage-detail').hidden=true;if(current)show(current,{focus:false});}
  function toggleStage(){if(stage){closeStage();$('[data-cc-action="stage"]').focus();return;}stage=true;phase=0;reader.classList.add('cc-stage');reader.setAttribute('role','dialog');reader.setAttribute('aria-modal','true');reader.setAttribute('aria-labelledby','cc-topic');document.body.classList.add('cc-stage-open');$('[data-cc-action="stage"]').textContent='إنهاء العرض ×';show(current);}
  function index(focus=true){if(stage)closeStage();reader.hidden=true;home.hidden=false;renderIndex();if(focus){if(previousFocus?.isConnected){previousFocus.focus();}else $('#cc-index-title').focus();}}
  function step(d){if(stage&&phase+d>=0&&phase+d<phaseNames.length){goPhase(phase+d);return;}const i=records.findIndex(x=>x.id===current);if(records[i+d]){phase=stage&&d<0?phaseNames.length-1:0;show(records[i+d].id);}}
  function edit(){if(!localAllowed)return;const a=records.find(x=>x.id===current);if(!a)return;
    $('#cc-edit-fields').replaceChildren(...Object.entries(labels).map(([k,title])=>{
      const l=el('label',title);const field=el(k==='axis'?'input':'textarea');field.name=k;field.value=a[k]||'';field.maxLength=12000;if(k==='axis')field.required=true;l.append(field);return l;
    }));dialog.showModal();
  }
  function download(){const data={chapters,records:seed.records.map(a=>records.find(x=>x.id===a.id))};const url=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}));
    const a=el('a');a.href=url;a.download='مجلس التعاون - بيانات المحاور.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
  }
  dialog.querySelector('form').addEventListener('submit',e=>{
    e.preventDefault();if(!localAllowed)return;const data=Object.fromEntries(new FormData(e.target));
    if(!data.axis?.trim())return;
    edits[current]=data;let saved=true;try{localStorage.setItem(storage,JSON.stringify(edits));}catch{saved=false;}
    read();dialog.close();show(current);say(saved?'حُفظ التعديل في هذا المتصفح.':'التعديل لهذه الجلسة فقط، تعذّر حفظه محليًا.');
  });
  const launch=button('ابدأ العرض التفاعلي ⛶','ccAction','start-stage');launch.className='cc-gold';$('.cc-heroactions').prepend(launch);$('[data-cc-action="index"]').className='cc-ghost';
  query.addEventListener('input',renderIndex);
  root.addEventListener('click',e=>{
    const b=e.target.closest('button');if(!b||!root.contains(b))return;
    if(b.dataset.ccPhase!==undefined&&stage){goPhase(Number(b.dataset.ccPhase));$('#cc-topic').focus({preventScroll:true});return;}
    if(b.dataset.ccOpen){if(!home.hidden)previousFocus=b;show(b.dataset.ccOpen);return;}
    switch(b.dataset.ccAction){
      case 'index':$('#cc-index-title').focus();break;
      case 'start':previousFocus=b;show(records[0].id);break;
      case 'start-stage':previousFocus=b;show(records[0].id);toggleStage();break;
      case 'home':index();break;
      case 'clear':query.value='';renderIndex();query.focus();break;
      case 'next':step(1);break;
      case 'prev':step(-1);break;
      case 'stage':toggleStage();break;
      case 'edit':edit();break;
      case 'cancel':dialog.close();break;
      case 'download':download();break;
    }
  });
  window.addEventListener('keydown',e=>{
    if(!root.closest('#cooperation').classList.contains('active')||reader.hidden||dialog.open||e.altKey||e.ctrlKey||e.metaKey||e.target.isContentEditable||/INPUT|SELECT|TEXTAREA/.test(e.target.tagName))return;
    if(e.key==='Escape'&&stage){e.preventDefault();e.stopImmediatePropagation();toggleStage();return;}
    if(e.key==='Tab'&&stage){
      const all=[...reader.querySelectorAll('button:not(:disabled),summary')].filter(x=>x.getClientRects().length);
      if(all.length&&((e.shiftKey&&document.activeElement===all[0])||(!e.shiftKey&&document.activeElement===all.at(-1))||!reader.contains(document.activeElement))){e.preventDefault();(e.shiftKey?all.at(-1):all[0]).focus();}
    }
    if(stage&&e.code==='Space'&&!/BUTTON|SUMMARY|A/.test(e.target.tagName)){e.preventDefault();e.stopImmediatePropagation();step(1);return;}
    if(['ArrowLeft','ArrowRight','PageDown','PageUp'].includes(e.key)){e.preventDefault();e.stopImmediatePropagation();step(['ArrowLeft','PageDown'].includes(e.key)?1:-1);}
  },true);
  new MutationObserver(()=>{if(stage&&!root.closest('#cooperation').classList.contains('active'))closeStage();}).observe(root.closest('#cooperation'),{attributes:true,attributeFilter:['class']});
  renderIndex();
})();
