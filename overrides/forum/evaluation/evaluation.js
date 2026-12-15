'use strict';
(() => {
  const day = new URLSearchParams(location.search).get('day')==='2'?2:1;
  const data=window.ForumQuestions[day],$=id=>document.getElementById(id);
  const el=(tag,copy,cls)=>{const n=document.createElement(tag);if(copy)n.textContent=copy;if(cls)n.className=cls;return n;};
  const baseKey='forum-evaluation-2026-12-day-'+day;
  let revision=0;
  try{revision=Number(sessionStorage.getItem(baseKey+'-revision'))||0}catch{}
  const key=()=>baseKey+(revision?'@'+revision:'');
  async function checkRevision(){
    const response=await fetch(new URL('/api/forum-evaluations',window.ARRIVAL_SERVICE_ORIGIN),{cache:'no-store',signal:AbortSignal.timeout(7000)});
    if(!response.ok)throw Error();
    const data=await response.json();
    const open=data.days.includes(day);
    $('availability').hidden=open||received;
    $('availability').textContent=open?'':'تقييم هذا اليوم مغلق حاليا. يمكنك الاحتفاظ بالإجابات هنا حتى يفتح الميسر الاستقبال.';
    const current=data.revision||0;
    if(current===revision)return open;
    revision=current;
    try{sessionStorage.setItem(baseKey+'-revision',current)}catch{}
    id=crypto.randomUUID();received=false;
    $('survey').reset();$('received').hidden=true;$('survey').hidden=false;
    $('status').textContent='تمت تهيئة التقييم. يمكنك الآن تعبئة استمارة جديدة.';
    save({id,fields:fields()});
    return false;
  }
  checkRevision().catch(()=>{});
  window.addEventListener('pageshow',e=>{if(e.persisted)checkRevision().catch(()=>{})});
  let id=crypto.randomUUID(),received=false;
  function restore(){try{return JSON.parse(sessionStorage.getItem(key())||'{}')||{};}catch{return {};}}
  function save(value){try{sessionStorage.setItem(key(),JSON.stringify(value));}catch{}}
  const draft=restore();
  if(typeof draft.id==='string')id=draft.id;
  $('title').textContent=day===1?'تقييم اليوم الأول':'تقييم اليوم الثاني';
  $('intro').textContent=data.intro;$('thanks').textContent=data.thanks;
  const faces = [
    ['0','غير راض إطلاقا','M6 18 Q12 8 18 18'],
    ['3','غير راض','M7 17 Q12 12 17 17'],
    ['5','محايد','M7 16 H17'],
    ['7','راض','M7 15 Q12 20 17 15'],
    ['10','راض جدا','M6 14 Q12 24 18 14 Z']
  ];
  function faceIcon(mouth){
    const ns='http://www.w3.org/2000/svg', svg=document.createElementNS(ns,'svg');
    svg.setAttribute('viewBox','0 0 24 24');svg.setAttribute('aria-hidden','true');
    for(const [tag,attrs] of [['circle',{cx:12,cy:12,r:10}],['circle',{cx:8.5,cy:9,r:0.8,fill:'currentColor'}],['circle',{cx:15.5,cy:9,r:0.8,fill:'currentColor'}],['path',{d:mouth}]]){
      const shape=document.createElementNS(ns,tag);
      Object.entries(attrs).forEach(([k,v])=>shape.setAttribute(k,v));svg.append(shape);
    }
    return svg;
  }
  function group(name,title,description,answers){
    const field=el('fieldset');field.append(el('legend',title,'sr'),el('p',title,'question'));
    if(description)field.append(el('p',description,'description'));
    const choices=el('div','','options');
    if(name.startsWith('q'))choices.classList.add('faces');
    for(const [value,label,mouth] of answers){
      const option=el('label'),radio=el('input');radio.type='radio';radio.name=name;radio.value=value;radio.required=true;radio.checked=draft.fields?.[name]===value;
      const caption=el('span',label);
      if(mouth)caption.prepend(faceIcon(mouth));
      if(value==='na')option.className='not-applicable';
      option.append(radio,caption);choices.append(option);
    }
    field.append(choices);return field;
  }
  if(day===2)$('attendance').append(group('attendance','الحضور في الملتقى','',[['both','اليومان معًا'],['second','اليوم الثاني فقط']]));
  const fmt=new Intl.NumberFormat('ar-OM-u-nu-arab');
  data.ratings.forEach((q,i)=>{
    const split=q.text.indexOf(':'),title=q.text.slice(0,split);
    const answers=faces.slice();
    if(q.na)answers.push(['na','لا ينطبق']);
    $('ratings').append(group('q'+i,fmt.format(i+1)+' · '+title,q.text.slice(split+1).trim(),answers));
  });
  data.prompts.forEach((q,i)=>{
    const label=el('label',q,'prompt'),input=el('textarea');input.name='comment'+i;input.rows=3;input.maxLength=2000;input.value=draft.fields?.[input.name]||'';
    label.append(el('small',' (اختياري)'),input);$('prompts').append(label);
  });
  function fields(){return Object.fromEntries(new FormData($('survey')));}
  setInterval(()=>{if(!document.hidden&&!received)checkRevision().catch(()=>{})},12000);
  function done(){$('availability').hidden=true;received=true;$('survey').hidden=true;$('received').hidden=false;$('received').focus();}
  if(draft.received)done();
  else save({id,fields:fields()});
  $('survey').oninput=()=>save({id,fields:fields()});
  $('survey').onsubmit=async e=>{
    e.preventDefault();if(received||$('submit').disabled)return;
    const f=fields();
    const payload={id,day,revision,attendance:f.attendance||null,scores:data.ratings.map((_,i)=>f['q'+i]==='na'?null:Number(f['q'+i])),comments:data.prompts.map((_,i)=>f['comment'+i].trim())};
    $('submit').disabled=true;$('status').textContent='جارٍ إرسال التقييم…';
    try{
      if(!await checkRevision()){if(!$('availability').hidden)$('status').textContent='التقييم مغلق حاليا. بقيت إجاباتك محفوظة على هذه الصفحة.';return}
      const url=new URL('/api/forum-evaluations',window.ARRIVAL_SERVICE_ORIGIN);
      const res=await fetch(url,{method:'POST',credentials:'omit',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload),signal:AbortSignal.timeout(25000)});
      const result=await res.json();
      if(res.status===409){$('status').textContent=result.detail||'تغيرت حالة الاستمارة. أعد المحاولة.';return}
      if(!res.ok || result.received!==true || result.id!==id)throw Error();
      save({id,received:true});done();
    }catch{$('status').textContent='تعذر تأكيد استلام التقييم. بقيت إجاباتك في هذه الصفحة، ويمكنك إعادة الإرسال.';}
    finally{$('submit').disabled=false;}
  };
})();
