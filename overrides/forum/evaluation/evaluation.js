'use strict';
(() => {
  const day = new URLSearchParams(location.search).get('day')==='2'?2:1;
  const data=window.ForumQuestions[day],$=id=>document.getElementById(id);
  const el=(tag,copy,cls)=>{const n=document.createElement(tag);if(copy)n.textContent=copy;if(cls)n.className=cls;return n;};
  const key='forum-evaluation-2026-12-day-'+day;
  let id=crypto.randomUUID(),received=false;
  function restore(){try{return JSON.parse(sessionStorage.getItem(key)||'{}')||{};}catch{return {};}}
  function save(value){try{sessionStorage.setItem(key,JSON.stringify(value));}catch{}}
  const draft=restore();
  if(typeof draft.id==='string')id=draft.id;
  $('date').textContent=day===1?'الأربعاء، ١٦ ديسمبر ٢٠٢٦':'الخميس، ١٧ ديسمبر ٢٠٢٦';
  $('title').textContent=day===1?'تقييم اليوم الأول':'تقييم اليوم الثاني والملتقى';
  $('intro').textContent=data.intro;$('thanks').textContent=data.thanks;
  function group(name,title,description,answers){
    const field=el('fieldset');field.append(el('legend',title,'sr'),el('p',title,'question'));
    if(description)field.append(el('p',description,'description'));
    const choices=el('div','','options');
    for(const [value,label] of answers){
      const option=el('label'),radio=el('input');radio.type='radio';radio.name=name;radio.value=value;radio.required=true;radio.checked=draft.fields?.[name]===value;
      option.append(radio,el('span',label));choices.append(option);
    }
    field.append(choices);return field;
  }
  if(day===2)$('attendance').append(group('attendance','الحضور في الملتقى','',[['both','اليومان معًا'],['second','اليوم الثاني فقط']]));
  const fmt=new Intl.NumberFormat('ar-OM-u-nu-arab');
  data.ratings.forEach((q,i)=>{
    const split=q.text.indexOf(':'),title=q.text.slice(0,split);
    const answers=Array.from({length:11},(_,score)=>[String(score),fmt.format(score)]);
    if(q.na)answers.push(['na','لا ينطبق']);
    $('ratings').append(group('q'+i,fmt.format(i+1)+' · '+title,q.text.slice(split+1).trim(),answers));
  });
  data.prompts.forEach((q,i)=>{
    const label=el('label',q,'prompt'),input=el('textarea');input.name='comment'+i;input.rows=3;input.maxLength=2000;input.value=draft.fields?.[input.name]||'';
    label.append(el('small',' (اختياري)'),input);$('prompts').append(label);
  });
  function fields(){return Object.fromEntries(new FormData($('survey')));}
  function done(){received=true;$('survey').hidden=true;$('received').hidden=false;$('received').focus();}
  if(draft.received)done();
  else save({id,fields:fields()});
  $('survey').oninput=()=>save({id,fields:fields()});
  $('survey').onsubmit=async e=>{
    e.preventDefault();if(received||$('submit').disabled)return;
    const f=fields();
    const payload={id,day,attendance:f.attendance||null,scores:data.ratings.map((_,i)=>f['q'+i]==='na'?null:Number(f['q'+i])),comments:data.prompts.map((_,i)=>f['comment'+i].trim())};
    $('submit').disabled=true;$('status').textContent='جارٍ إرسال التقييم…';
    try{
      const url=new URL('/api/forum-evaluations',window.ARRIVAL_SERVICE_ORIGIN);
      const res=await fetch(url,{method:'POST',credentials:'omit',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload),signal:AbortSignal.timeout(25000)});
      const result=await res.json();
      if(!res.ok || result.received!==true || result.id!==id)throw Error();
      save({id,received:true});done();
    }catch{$('status').textContent='تعذر تأكيد استلام التقييم. بقيت إجاباتك في هذه الصفحة، ويمكنك إعادة الإرسال.';}
    finally{$('submit').disabled=false;}
  };
})();
