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
  function record(r,{approved=false,seat,changes}={}){
    const card=node('article','','outcome-record');
    if(approved)card.dataset.noEdit='';
    card.dataset.editScope='outcome.'+r.id;
    const header=node('header');header.append(node('span',approved?'مخرج معتمد':'مدخل من المشورة','outcome-status'),node('h2',r.axis),node('p',r.division||'جميع التقسيمات المعنية','outcome-division'));
    card.append(header);
    const two=node('div','','outcome-pair');two.append(field('التحدي',r.desc||'لم يرد في المدخل'),field('الأثر',r.impact||'لم يرد في المدخل'));
    const agreedText=approved ? agreedProposal(seat,r,changes).trim() : '';
    const agreement=field('ما تم الاتفاق عليه',agreedText || (approved?'لم تسجل الطاولة حلا تطويريا لهذا المحور':'بانتظار اعتماد الحل التطويري'),'outcome-agreed');
    agreement.dataset.noEdit='';
    agreement.classList.toggle('is-pending',!agreedText);
    const mark=node('span',agreedText?'✓':'…','outcome-agreement-mark');
    mark.setAttribute('aria-hidden','true');
    agreement.querySelector('h3').prepend(mark,document.createTextNode(' '));
    card.append(agreement);
    const more=node('details','','lab-more');more.append(node('summary','التحدي والأثر وتفاصيل التنفيذ'),two);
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
