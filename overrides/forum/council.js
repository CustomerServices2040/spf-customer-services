(() => {
  'use strict';
  const root=document.querySelector('#cooperation .cc-book'), source=document.getElementById('cc-content-source');
  if(!root||!source)return;
  const seed=JSON.parse(source.textContent), chapters=seed.chapters, storage='forum-cooperation-review-v1';
  const localAllowed=root.hasAttribute('data-review-local');
  const labels={axis:'عنوان المحور',desc:'شرح المحور والتحدي',division:'التقسيم الإداري المعني',impact:'الأثر المؤسسي المباشر',govWants:'ما تطلبه دوائر المحافظات من التقسيم',solution:'الحل المقترح',owner:'المسؤول عن التنفيذ',priority:'الأولوية',kpi:'المؤشر القابل للقياس',duration:'مدة التنفيذ',resources:'الموارد المطلوبة',innov:'مقترح ابتكاري / تطويري',divViews:'مرئيات التقسيم الإداري',divWants:'ما يطلبه التقسيم من دوائر المحافظات',divAlt:'الحل الآخر من التقسيم الإداري',divAltOwner:'المسؤول عن تنفيذ الحل الآخر',divAltPriority:'أولوية الحل الآخر',divAltKpi:'مؤشر قابل للقياس للحل الآخر',divAltDuration:'مدة تنفيذ الحل الآخر',divAltResources:'الموارد المطلوبة للحل الآخر'};
  let edits={}, records=[], current=null, previousFocus=null, stage=false;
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
    $('#cc-topic').textContent=a.axis;const full=a.desc||'';const lead=stage&&full.length>260?full.slice(0,260).replace(/\s+\S*$/,'')+'…':full;$('#cc-summary').textContent=lead;
    const buttons=records.filter(x=>a.chapter===x.chapter).map(x=>{const b=button(null,'ccOpen',x.id);b.append(el('bdi',ref(x)),el('span',x.axis));if(x.id===a.id)b.setAttribute('aria-current','true');return b;});
    $('#cc-chapter-items').replaceChildren(...buttons);
    const groups=groupings.flatMap(([name,keys],i)=>{const data=rows(a,keys);if(!data.children.length)return [];const d=el('details');d.open=i===0;d.append(el('summary',name),data);return [d];});
    if(localAllowed){const d=el('div',null,'cc-editbar');d.append(button('تحرير المحور محليًا','ccAction','edit'));groups.push(d);}
    $('#cc-fields').replaceChildren(...groups);
    const detail=$('#cc-stage-detail');detail.replaceChildren();
    if(lead!==full){const d=el('details');d.append(el('summary','عرض الشرح الكامل'),el('p',full));detail.append(d);} if(a.solution){const d=el('details');d.append(el('summary','إظهار الحل المقترح'),el('p',a.solution));detail.append(d);}
    detail.hidden=!(stage&&detail.children.length);
    $('[data-cc-action="prev"]').disabled=pos===0;$('[data-cc-action="next"]').disabled=pos===records.length-1;
    if(focus){if(stage)reader.scrollTo(0,0);else window.scrollTo(0,0);$('#cc-topic').focus({preventScroll:true});}
  }
  function closeStage(){stage=false;reader.classList.remove('cc-stage');reader.removeAttribute('role');reader.removeAttribute('aria-modal');reader.removeAttribute('aria-labelledby');document.body.classList.remove('cc-stage-open');$('[data-cc-action="stage"]').textContent='وضع العرض ⛶';$('#cc-stage-detail').hidden=true;if(current)show(current,{focus:false});}
  function toggleStage(){if(stage){closeStage();$('[data-cc-action="stage"]').focus();return;}stage=true;reader.classList.add('cc-stage');reader.setAttribute('role','dialog');reader.setAttribute('aria-modal','true');reader.setAttribute('aria-labelledby','cc-topic');document.body.classList.add('cc-stage-open');$('[data-cc-action="stage"]').textContent='إنهاء العرض ×';show(current);}
  function index(focus=true){if(stage)closeStage();reader.hidden=true;home.hidden=false;renderIndex();if(focus){if(previousFocus?.isConnected){previousFocus.focus();}else $('#cc-index-title').focus();}}
  function step(d){const i=records.findIndex(x=>x.id===current);if(records[i+d])show(records[i+d].id);}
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
  query.addEventListener('input',renderIndex);
  root.addEventListener('click',e=>{
    const b=e.target.closest('button');if(!b||!root.contains(b))return;
    if(b.dataset.ccOpen){if(!home.hidden)previousFocus=b;show(b.dataset.ccOpen);return;}
    switch(b.dataset.ccAction){
      case 'index':$('#cc-index-title').focus();break;
      case 'start':previousFocus=b;show(records[0].id);break;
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
    if(['ArrowLeft','ArrowRight','PageDown','PageUp'].includes(e.key)){e.preventDefault();e.stopImmediatePropagation();step(['ArrowLeft','PageDown'].includes(e.key)?1:-1);}
  },true);
  new MutationObserver(()=>{if(stage&&!root.closest('#cooperation').classList.contains('active'))closeStage();}).observe(root.closest('#cooperation'),{attributes:true,attributeFilter:['class']});
  renderIndex();
})();
