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
 grid();if(plans.length)showPlan();else $('plan').replaceChildren();if(!journey.hidden){$('analysisContent').hidden=true;renderJourney();}
}

/* Presentation journey: no changes to server scoring or stored submissions. */
const journey=elem('div','');journey.id='journey';journey.hidden=true;
const launcher=elem('button','رحلة كشف النتائج');launcher.type='button';
$('panel').querySelector('.bar').append(launcher);
$('analysisContent').before(journey);
const style=elem('style',`
#journey{background:#281b27;color:#fff;border-radius:20px;padding:clamp(16px,2vw,36px);margin:12px 0;min-height:65vh}
#journey h3{color:#f2d9a1;font-size:clamp(26px,3vw,54px);margin:.3em 0}
#journey p{color:#e8dce4}#journey nav{display:flex;flex-wrap:wrap;gap:8px;justify-content:center;margin:12px 0}
#journey button{background:#483343;color:white;border:1px solid #806475;font-size:clamp(15px,1.25vw,25px)}
#journey button[aria-pressed=true],#journey .j-primary{background:#e2c58a;color:#281b27;font-weight:800}
#journey .j-board{display:grid;gap:12px;grid-template-columns:repeat(3,minmax(0,1fr))}
#journey .j-card{background:#412d3d;border:1px solid #75576b;border-radius:14px;padding:clamp(12px,2vw,28px);text-align:center}
#journey .j-card strong{display:block;font-size:clamp(32px,5vw,90px);color:#f3d99d;line-height:1.2}
#journey .j-card:first-child{border-color:#e2c58a}
#journey .j-scroll{overflow:auto}#journey table{min-width:680px;border-spacing:5px}
#journey th{color:#efdaac;text-align:start;background:transparent;position:static}
#journey td{background:#41323f;border-radius:7px;padding:5px;text-align:center}
#journey td button{width:100%;margin:0;border:0;font-size:clamp(18px,2vw,34px);font-weight:800}
#journey .j-pair{display:grid;grid-template-columns:1fr 1fr;gap:16px}
#journey ol{padding-inline-start:1.5em;margin:0}#journey li{padding:4px 8px;border-bottom:1px solid #ffffff20;font-size:clamp(16px,1.4vw,26px)}
#journey .j-note{padding:12px;border-inline-start:4px solid #e2c58a;background:#412d3d;border-radius:8px}
#journey .j-card{animation:jAppear .3s ease-out}@keyframes jAppear{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:none}}
@media(max-width:700px){#journey .j-board{grid-template-columns:repeat(2,minmax(0,1fr))}#journey .j-pair{grid-template-columns:1fr}}
@media(prefers-reduced-motion:reduce){#journey .j-card{animation:none}}
`);document.head.append(style);
let step=0,revealed=0,chosen='',cohort=true,cellKey='';
const stages=['إعلان النتائج','خريطة التوافق','تحليل الخطط','أثر التحديث العاجل'];
const referenceIds=[2,4,7,9,1,6,3,8,11,12,10,5];
function demoFacts(p){const ref=referenceIds.filter(id=>p.reveal||id!==12),seq=p.matrix.flat().filter(Boolean);let correct=0;for(let i=0;i<ref.length;i++)for(let j=i+1;j<ref.length;j++)if(seq.indexOf(ref[i])<seq.indexOf(ref[j]))correct++;return {reference:ref,percent:Math.round(1000*correct/(ref.length*(ref.length-1)/2))/10}}
function factsOf(p){return p.facts||(preview?demoFacts(p):null)}
function btn(label,fn,active=false){const b=elem('button',label);b.type='button';b.setAttribute('aria-pressed',String(active));b.onclick=fn;return b}
function showJourney(){
 journey.replaceChildren();
 const top=elem('nav','');stages.forEach((s,i)=>top.append(btn((i+1)+' · '+s,()=>{step=i;renderJourney()},step===i)));top.append(btn('التحليل التفصيلي',()=>{journey.hidden=true;$('analysisContent').hidden=!available.length;launcher.setAttribute('aria-pressed','false')}));journey.append(top);
 journey.append(elem('p',preview?'بيانات تجريبية للفحص — ليست نتائج فعلية':'الخطط النهائية المستلمة فقط'));
 const cohorts=elem('nav','');const hasBefore=available.some(p=>!p.reveal),hasAfter=available.some(p=>p.reveal);
 if(!hasAfter)cohort=false;else if(!hasBefore)cohort=true;
 if(hasBefore&&hasAfter){cohorts.append(btn('قبل المستجد',()=>{cohort=false;revealed=0;renderJourney()},!cohort),btn('بعد المستجد',()=>{cohort=true;revealed=0;renderJourney()},cohort));journey.append(cohorts)}
 const group=available.filter(p=>!!p.reveal===cohort);
 journey.append(elem('h3',stages[step]));
 const note=t=>{const e=elem('p',t);e.className='j-note';journey.append(e);return e};
 const cards=()=>{const e=elem('div','');e.className='j-board';journey.append(e);return e};
 const card=(parent,title,value,sub)=>{const e=elem('article','');e.className='j-card';e.append(elem('span',title),elem('strong',value),elem('small',sub));parent.append(e)};
 if(step===0){
  const ranked=group.filter(p=>Number.isFinite(factsOf(p)?.percent)).sort((a,b)=>factsOf(b).percent-factsOf(a).percent);
  note('الدرجة تقيس توافق ترتيب المهام مع التسلسل المرجعي · '+num(group.length)+' من 6 طاولات');
  if(!ranked.length){note('لا توجد درجات متاحة.');return}
  const board=cards();ranked.forEach((p,i)=>{const rank=ranked.findIndex(q=>factsOf(q).percent===factsOf(p).percent)+1;const visible=i>=ranked.length-revealed;card(board,visible?p.table:'النتيجة القادمة',visible?num(factsOf(p).percent)+'٪':'—',visible?'المركز '+num(rank):'لم تكشف بعد')});
  const nav=elem('nav','');nav.append(btn(revealed>=ranked.length?'إعادة الكشف':'كشف النتيجة التالية',()=>{if(revealed>=ranked.length)revealed=0;else{const next=ranked[ranked.length-revealed-1],score=factsOf(next).percent;revealed=ranked.length-ranked.findIndex(p=>factsOf(p).percent===score)}renderJourney()}),btn('كشف الكل',()=>{revealed=ranked.length;renderJourney()}));journey.append(nav);
 }else if(step===1){
  if(!group.length){note('لا توجد خطط متاحة.');return}
  const active=catalog.slice(0,cohort?12:11),rows=active.map((name,i)=>({name,cells:Array.from({length:5},(_,d)=>group.filter(p=>p.matrix[d]?.includes(i+1)))}));
  const peak=r=>Math.max(...r.cells.map(x=>x.length)),n=group.length;
  const board=cards();card(board,'الطاولات المشاركة',num(n),'من أصل 6');card(board,'إجماع',n>1?num(rows.filter(r=>peak(r)===n).length):'—','مهام');card(board,'أغلبية دون إجماع',n>1?num(rows.filter(r=>peak(r)>n/2&&peak(r)<n).length):'—','مهام');
  const wrap=elem('div','');wrap.className='j-scroll';const table=elem('table','');const head=elem('tr','');head.append(elem('th','المهمة'),...days.slice(0,5).map(d=>elem('th',d)));table.append(head);
  const detail=elem('p','اختر خلية لمعرفة الطاولات التي اختارت اليوم.');detail.className='j-note';
  rows.forEach((r,i)=>{const tr=elem('tr','');tr.append(elem('th',cleanTask(r.name)));r.cells.forEach((list,d)=>{const td=elem('td','');const b=btn(list.length?num(list.length):'—',()=>{cellKey=i+'-'+d;detail.textContent=cleanTask(r.name)+' · '+days[d]+' · '+(list.map(p=>p.table).join('، ')||'لا اختيارات')});b.disabled=!list.length;b.style.background=list.length===n&&n>1?'#e2c58a':list.length>n/2&&n>1?'#37594c':'#483343';b.style.color=list.length===n&&n>1?'#281b27':'#fff';td.append(b);tr.append(td);if(cellKey===i+'-'+d&&list.length)detail.textContent=cleanTask(r.name)+' · '+days[d]+' · '+list.map(p=>p.table).join('، ')});table.append(tr)});wrap.append(table);journey.append(wrap,detail);note('الذهبي: إجماع · الأخضر: أغلبية · العنابي: اختيارات أخرى');
 }else{
  const eligible=step===3?available.filter(p=>p.reveal&&p.beforeUpdate):group;
  if(!eligible.length){note(step===3?'لا توجد خطط محفوظة قبل المستجد للمقارنة.':'لا توجد خطط متاحة.');return}
  if(!eligible.some(p=>p.table===chosen))chosen=eligible[0].table;
  const nav=elem('nav','');eligible.forEach(p=>nav.append(btn(p.table,()=>{chosen=p.table;renderJourney()},chosen===p.table)));journey.append(nav);
  const p=eligible.find(p=>p.table===chosen),f=factsOf(p);
  const pair=elem('div','');pair.className='j-pair';
  function column(title,seq){const e=elem('div','');e.className='j-card';e.style.textAlign='start';e.append(elem('h4',title));const ol=elem('ol','');seq.forEach(id=>ol.append(elem('li',cleanTask(catalog[id-1]||String(id)))));e.append(ol);pair.append(e)}
  if(step===2){if(!f?.reference){note('التسلسل المرجعي غير متاح.');return}note('درجة توافق '+p.table+' مع المرجع: '+num(f.percent)+'٪');column('التسلسل المرجعي',f.reference);column('تسلسل الطاولة',p.matrix.flat().filter(Boolean));}
  else{const before=p.beforeUpdate;note('الدرجة قبل المستجد: '+(before.facts?.percent??'—')+'٪ · الدرجة بعد المستجد: '+(f?.percent??'—')+'٪ · يختلف عدد المهام بين المرحلتين');column('قبل المستجد',before.matrix.flat().filter(Boolean));column('بعد المستجد',p.matrix.flat().filter(Boolean));}
  journey.append(pair);
 }
}
function renderJourney(){if(!journey.hidden)showJourney()}
launcher.onclick=()=>{journey.hidden=false;$('analysisContent').hidden=true;launcher.setAttribute('aria-pressed','true');step=0;revealed=0;cohort=true;showJourney()};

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
