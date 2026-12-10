'use strict';
(()=>{

const $=id=>document.getElementById(id),num=n=>n.toLocaleString('ar-EG');
let names=[], tasks=[], plans=[], maps=[], snapshot='', selected=null;
const days=['اليوم الأول','اليوم الثاني','اليوم الثالث','اليوم الرابع','اليوم الخامس','لم تسند'];
function elem(tag,text){const e=document.createElement(tag);e.textContent=text;return e}
function chip(text){const e=elem('span',text);e.className='chip';return e}
const panel=$('panel');
let ownsFullscreen=false;
$('openPanel').onclick=()=>{
  panel.showModal();
  $('openPanel').setAttribute('aria-expanded','true');
  const root=document.documentElement;
  if(!document.fullscreenElement && document.fullscreenEnabled && root.requestFullscreen){
    root.requestFullscreen().then(()=>{
      ownsFullscreen=true;
      if(!panel.open)leaveFullscreen();
    }).catch(()=>{ /* The dialog still fills the viewport. */ });
  }
};
function leaveFullscreen(){
  if(ownsFullscreen && document.fullscreenElement===document.documentElement){
    document.exitFullscreen().catch(()=>{});
  }
  ownsFullscreen=false;
}
$('closePanel').onclick=()=>panel.close();
panel.onclose=()=>{
  leaveFullscreen();
  $('openPanel').setAttribute('aria-expanded','false');
  $('openPanel').focus();
};
document.addEventListener('fullscreenchange',()=>{
  if(ownsFullscreen && !document.fullscreenElement && panel.open)panel.close();
});
let showAll=false,dayFocus=-1,filter='all';
const dayLabels=['الأول','الثاني','الثالث','الرابع','الخامس','غير مسند'];
function model(){
 return tasks.map((task,i)=>{
  const eligible=source.map((p,j)=>j).filter(j=>i<11||source[j].reveal);
  const cells=days.map((_,d)=>eligible.filter(j=>(maps[j].get(i+1)?.d??5)===d));
  const n=eligible.length,peak=Math.max(0,...cells.slice(0,5).map(x=>x.length));
  const best=cells.slice(0,5).map((x,d)=>x.length===peak&&peak>0?d:-1).filter(d=>d>=0);
  return {task,i,n,cells,peak,best,rate:n?peak/n:0};
 });
}
function level(count,total,d){return d===5?'unassigned':total>1&&count===total?'unanimous':total>1&&count>total/2?'majority':count/total>=.34?'medium':'low'}
function cleanTask(t){return t.replace(/^[\s\d٠-٩]+[·.\-:]\s*/,'')}
function displayDetail(r,d,focus=false){
 selected=r.i+'-'+d;
 const ids=r.cells[d]; const detail=$('info');detail.replaceChildren();
 const top=elem('div','');top.className='pulse-detail-head';
 const copy=elem('div','');copy.append(elem('small',d===5?'لم تسند':days[d]),elem('h3',cleanTask(r.task)));
 const score=elem('strong',num(ids.length)+' / '+num(r.n));score.className='pulse-score';top.append(copy,score);detail.append(top);
 detail.append(elem('p',num(Math.round(ids.length/r.n*100))+'٪ من الطاولات المؤهلة اختارت هذا الموضع.'));
 const chips=elem('div','');chips.className='pulse-detail-chips';
 ids.forEach(j=>chips.append(chip(names[j]+(d===5?'':' · أولوية '+num(maps[j].get(r.i+1).t+1)))));detail.append(chips);
 document.querySelectorAll('.pulse-dot').forEach(x=>x.setAttribute('aria-pressed',String(x.dataset.key===selected)));
 if(focus&&window.matchMedia('(max-width:1100px)').matches)detail.scrollIntoView({block:'nearest',behavior:'smooth'});
}
function grid(){
 const rows=model(),valid=rows.filter(r=>r.n>0),unanimous=valid.filter(r=>r.n>1&&r.peak===r.n),majority=valid.filter(r=>r.n>1&&r.peak>r.n/2&&r.peak<r.n),spread=valid.filter(r=>r.n>1&&r.peak<=r.n/2);
 $('heat-majority').textContent=plans.length>1?num(majority.length):'—';$('heat-unanimous').textContent=plans.length>1?num(unanimous.length):'—';$('heat-spread').textContent=plans.length>1?num(spread.length):'—';$('heat-tables').textContent=num(plans.length)+' / '+num(6);
 $('pulse-more').textContent=showAll?'عرض مختصر':'عرض جميع المهام ('+num(valid.length)+')';$('pulse-more').setAttribute('aria-pressed',String(showAll));
 $('pulse-filter').value=filter;
 const sorted=valid.slice().sort((a,b)=>b.rate-a.rate||a.i-b.i);
 let visible=filter==='agreement'?sorted.filter(r=>r.n>1&&r.rate>.5):filter==='spread'?sorted.filter(r=>r.n>1&&r.rate<=.5):valid;
 if(!showAll&&filter==='all'){const priority=[...sorted.slice(0,5),...sorted.slice(-3)].map(r=>r.i);visible=valid.filter(r=>priority.includes(r.i));}
 const body=$('pulse-body');body.replaceChildren();
 const hasMissing=valid.some(r=>r.cells[5].length);
 const columns=hasMissing?6:5; $('pulse-chart').style.setProperty('--days',columns);
 const header=elem('div','');header.className='pulse-row pulse-header';header.append(elem('span','المهام'));
 days.slice(0,columns).forEach((d,i)=>{const btn=elem('button',i===5?'غير مسند':'اليوم '+num(i+1));btn.type='button';btn.setAttribute('aria-pressed',String(dayFocus===i));btn.onclick=()=>{dayFocus=dayFocus===i?-1:i;grid()};header.append(btn)});body.append(header);
 visible.forEach(r=>{
  const row=elem('div','');row.className='pulse-row';const title=elem('span',cleanTask(r.task));title.className='pulse-task';row.append(title);
  r.cells.slice(0,columns).forEach((ids,d)=>{
   const cell=elem('div','');cell.className='pulse-cell';if(dayFocus!==-1&&dayFocus!==d)cell.classList.add('pulse-dim');
   if(ids.length){const dot=elem('button','');dot.type='button';dot.className='pulse-dot';dot.dataset.level=level(ids.length,r.n,d);dot.dataset.key=r.i+'-'+d;dot.style.setProperty('--dot',Math.round(20+Math.sqrt(ids.length/6)*28)+'px');dot.setAttribute('aria-label',r.task+'، '+days[d]+'، '+num(ids.length)+' من '+num(r.n));dot.setAttribute('aria-pressed',String(dot.dataset.key===selected));dot.append(elem('strong',num(ids.length)));dot.onclick=()=>displayDetail(r,d,true);cell.append(dot)}else cell.append(elem('span','·'));
   row.append(cell);
  });body.append(row);
 });
 if(!visible.length)body.append(elem('p',plans.length?'لا توجد مهام ضمن هذا الاختيار.':'لا توجد خطط ضمن هذا الاختيار.'));
 $('pulse-count').textContent='عرض '+num(visible.length)+' من '+num(valid.length)+' مهمة';
 const bars=$('pulse-days');bars.replaceChildren();const totals=days.slice(0,5).map((_,d)=>valid.reduce((sum,r)=>sum+r.cells[d].length,0));const max=Math.max(1,...totals);
 totals.forEach((n,d)=>{const button=elem('button','');button.type='button';button.className='pulse-day';button.setAttribute('aria-pressed',String(dayFocus===d));button.setAttribute('aria-label',days[d]+'، '+num(n)+' إسنادا');const bar=elem('span','');bar.className='pulse-bar';bar.style.setProperty('--height',Math.round(n/max*100)+'%');button.append(elem('strong',num(n)),bar,elem('small',dayLabels[d]));button.onclick=()=>{dayFocus=dayFocus===d?-1:d;grid()};bars.append(button)});
 const insights=$('pulse-insights');insights.replaceChildren();
 const ranked=dayFocus>=0?valid.filter(r=>r.cells[dayFocus].length).sort((a,b)=>b.cells[dayFocus].length-a.cells[dayFocus].length):sorted;
 $('pulse-insight-title').textContent=dayFocus>=0?'أولويات '+days[dayFocus]:'أبرز نقاط التوافق';
 const choose=ranked.filter(r=>dayFocus>=0||r.n>1&&r.rate>.5).slice(0,3);
 choose.forEach(r=>{const d=dayFocus>=0?dayFocus:r.best[0],count=r.cells[d].length;const btn=elem('button','');btn.type='button';btn.className='pulse-insight';btn.append(elem('span',cleanTask(r.task)),elem('small',days[d]),elem('strong',num(count)+'/'+num(r.n)));btn.onclick=()=>displayDetail(r,d,true);insights.append(btn)});
 if(!choose.length)insights.append(elem('p',dayFocus>=0?'لا توجد مهام مسندة في هذا اليوم.':'لا توجد أغلبية ضمن الاختيار الحالي.'));
 const old=selected&&selected.split('-').map(Number),r=old&&valid.find(x=>x.i===old[0]);
 if(r&&r.cells[old[1]]?.length)displayDetail(r,old[1]);else if(sorted[0]?.best.length)displayDetail(sorted[0],sorted[0].best[0]);else{$('info').textContent='تظهر تفاصيل الطاولة هنا عند اختيار دائرة.';selected=null;}
}
$('pulse-more').onclick=()=>{showAll=!showAll;grid()};
$('pulse-filter').onchange=()=>{filter=$('pulse-filter').value;grid()};
function showPlan(){const j=+$('which').value,box=$('plan');box.replaceChildren();if(!plans[j])return;plans[j].forEach((row,d)=>{const e=elem('div','');e.className='line';e.append(elem('b',days[d]),...row.flatMap((id,t)=>id?[chip('الأولوية '+num(t+1)+' · '+tasks[id-1])]:[]));if(!row.some(Boolean))e.append(elem('span','دون تكليف'));box.append(e)});box.append(elem('p','المهام غير المسندة · '+(tasks.filter((_,i)=>(i<11||source[j].reveal)&&!maps[j].has(i+1)).join('، ')||'جميع المهام مسندة')))}
function mode(single){$('plan').hidden=$('whichLabel').hidden=!single;$('grid').hidden=$('kindLabel').hidden=single;$('individual').setAttribute('aria-pressed',single);$('overview').setAttribute('aria-pressed',!single);if(single&&plans.length)showPlan()}
$('overview').onclick=()=>mode(false);$('individual').onclick=()=>mode(true);$('kind').onchange=refresh;$('which').onchange=showPlan;

// Example decisions for a rehearsal; stored submissions always take precedence.
const examples=[
 [1,2,4,7,9,6,3,8,11,10,5],[2,4,7,9,6,1,3,8,11,10,5],
 [4,2,8,1,7,6,9,3,11,10,5],[2,7,4,1,9,6,3,11,8,10,5],
 [6,2,4,8,7,9,1,3,11,10,5],[2,4,7,9,1,6,8,3,11,10,5]
];
let available=[],source=[],catalog=[],preview=false;
function refresh(){
 const selection=$('kind').selectedIndex;
 source=available.filter(p=>selection===0||p.reveal===(selection===2));
 const previous=names[+$('which').value];
 names=source.map(p=>p.table);tasks=catalog.slice(0,source.some(p=>p.reveal)?12:11);plans=source.map(p=>p.matrix);
 maps=plans.map(plan=>{const map=new Map();plan.forEach((row,d)=>row.forEach((id,t)=>{if(id)map.set(id,{d,t})}));return map});
 $('which').replaceChildren(...names.map((name,i)=>new Option(name,i)));
 if(names.includes(previous))$('which').value=String(names.indexOf(previous));
 $('sample').textContent=(preview?'بيانات تجريبية للفحص · ':'خطط نهائية مستلمة · ')+num(plans.length)+' طاولات';
 if(!plans.length)$('sample').textContent+=' · لا توجد خطط ضمن الاختيار الحالي.';
 $('analysisContent').hidden=!available.length;
 grid();if(plans.length)showPlan();else $('plan').replaceChildren();
}
window.planAnalysis={update(submitted,taskNames,reveal=false){
 const final=submitted.filter(p=>p.phase==='final');
 const key=JSON.stringify([final,taskNames,reveal]);
 if(key===snapshot)return;snapshot=key;
 preview=!final.length && !!taskNames?.length;catalog=taskNames||[];
 available=preview?examples.map((example,index)=>{
   const ids=example.slice();if(reveal)ids.splice(index%2?9:8,0,12);
   return {table:['السبلة','الرؤية','الوفاق','البرزة','المشورة','العريش'][index],reveal,
     matrix:[ids.slice(0,2),ids.slice(2,5),ids.slice(5,7),ids.slice(7,10),ids.slice(10)]};
 }):final;
 refresh();
}};
})();
