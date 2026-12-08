'use strict';
(() => {
  const data=window.ForumCouncilData;
  const value=(r,field)=>window.ForumEditor?.value('council.'+r.id+'.'+field,r[field]||'')||'';
  const node=(tag,copy,cls)=>{const n=document.createElement(tag);if(copy)n.textContent=copy;if(cls)n.className=cls;return n;};
  function field(label,body,cls){
    const box=node('section','',cls);box.append(node('h3',label),node('p',body));return box;
  }
  function record(r,{approved=false,agreed='',edit=false}={}){
    const card=node('article','','outcome-record');
    card.dataset.editScope='outcome.'+r.id;
    const header=node('header');header.append(node('span',approved?'مخرج معتمد':agreed?'حل متفق عليه':'مدخل من المشورة','outcome-status'),node('h2',r.axis),node('p',r.division||'جميع التقسيمات المعنية','outcome-division'));
    card.append(header);
    const two=node('div','','outcome-pair');two.append(field('التحدي',r.desc||'لم يرد في المدخل'),field('الأثر',r.impact||'لم يرد في المدخل'));
    const agreedText=agreed || (approved ? [r.solution,r.divAlt].filter(Boolean).join('\n\n') : '');
    const agreement=field('ما تم الاتفاق عليه',agreedText || 'بانتظار توثيق الاتفاق','outcome-agreed');
    if(edit)agreement.querySelector('p').dataset.forumEdit='outcomes.'+r.id+'.agreement';
    agreement.classList.toggle('is-pending',!agreedText);const mark=node('span',agreedText?'✓':'—','outcome-agreement-mark');mark.setAttribute('aria-hidden','true');agreement.prepend(mark);card.append(agreement,two);
    if(!approved){
      const proposals=node('details');proposals.open=false;
      proposals.append(node('summary','الحلول المطروحة في المشورة'));
      if(r.solution)proposals.append(field('مقترح المديرية العامة لخدمات المتعاملين',r.solution));
      if(r.divAlt)proposals.append(field('مقترح '+(r.proposingDivision||'التقسيم الإداري المعني'),r.divAlt));
      if(!r.solution&&!r.divAlt)proposals.append(node('p','لم يُسجّل مقترح لهذا المحور.'));
      card.append(proposals);
    }
    const execution=node('details');execution.append(node('summary','تفاصيل التنفيذ والمتابعة'));
    const dl=node('dl');
    for(const [k,label] of Object.entries({owner:'المسؤول عن التنفيذ',priority:'الأولوية',duration:'مدة التنفيذ',kpi:'مؤشر المتابعة',resources:'الموارد المطلوبة',divAltOwner:'مسؤول المقترح الآخر',divAltDuration:'مدة المقترح الآخر',divAltPriority:'أولوية المقترح الآخر',divAltKpi:'مؤشر المقترح الآخر',divAltResources:'موارد المقترح الآخر'})){
      if(r[k])dl.append(node('dt',label),node('dd',r[k]));
    }
    execution.append(dl.children.length?dl:node('p','تُستكمل التفاصيل عند اعتماد المخرج.'));card.append(execution);return card;
  }
  window.ForumOutcomeRecord=record;
  const root=document.getElementById('solution-book');
  if(!root || !data)return;
  const title=node('header','','outcome-head');title.append(node('span','ملتقى المديرين'),node('h1','مختبر الحلول'),node('p','من تحديات الطاولات إلى حلول قابلة للتنفيذ والمتابعة.'));
  const filters=node('div','','outcome-filters'),table=node('select'),topic=node('select');
  function selectLabel(text,control){const label=node('label',text);label.append(control);return label;}
  for(const c of data.chapters)table.add(new Option(c.key==='all'?'المحور المشترك':c.name,c.key));
  filters.append(selectLabel('الطاولة',table),selectLabel('المحور',topic));
  const panel=node('div');
  root.append(title,filters,panel);
  function draw(){
    const src=data.records.find(r=>r.id===topic.value);
    if(!src)return;
    const r=Object.fromEntries(Object.entries(src).map(([k,v])=>[k,typeof v==='string'?value(src,k):v]));
    const agreed=window.ForumEditor?.value('outcomes.'+src.id+'.agreement','');
    panel.replaceChildren(record(r,{agreed:agreed==='بانتظار توثيق الاتفاق'?'':agreed,edit:true}));
  }
  function topics(){
    const previous=topic.value;
    topic.replaceChildren(...data.records.filter(r=>r.chapter===table.value).map(r=>new Option(value(r,'axis'),r.id)));
    if([...topic.options].some(o=>o.value===previous))topic.value=previous;
    draw();
  }
  table.onchange=topics;topic.onchange=draw;
  document.addEventListener('forum:content-applied',topics);
  window.ForumEditor?.ready.then(topics);topics();
})();
