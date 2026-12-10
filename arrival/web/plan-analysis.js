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
function grid(){
 const body=document.querySelector('tbody');body.replaceChildren();$('info').textContent='اختر خلية لمعرفة الطاولات وأولوياتها.';
 let majority=0,unanimous=0,spread=0;
 tasks.forEach((task,i)=>{
  const eligible=source.map((p,j)=>j).filter(j=>i<11||source[j].reveal);
  const counts=days.map((_,d)=>eligible.filter(j=>(maps[j].get(i+1)?.d??5)===d));
  const peak=Math.max(0,...counts.slice(0,5).map(x=>x.length));
  if(eligible.length){if(peak===eligible.length)unanimous++;if(peak>eligible.length/2)majority++;else spread++;}
  const row=elem('tr',''),label=elem('th',task);label.scope='row';row.append(label);
  days.forEach((day,d)=>{
   const ids=counts[d],ratio=eligible.length?ids.length/eligible.length:0,td=elem('td','');
   if(!ids.length){td.className='heat-empty';td.textContent='—';row.append(td);return;}
   const b=elem('button','');b.type='button';b.className='num heat-cell';
   const level=d===5?'unassigned':ratio===1?'unanimous':ratio>.5?'majority':ratio>=.34?'medium':'low';
   b.dataset.level=level;b.dataset.key=i+'-'+d;
   b.append(elem('strong',num(ids.length)),elem('small',num(Math.round(ratio*100))+'٪'));
   if(d<5&&ratio>.5&&eligible.length>1){const flag=elem('span',ratio===1?'إجماع':'أغلبية');flag.className='heat-flag';b.append(flag);}
   b.setAttribute('aria-label',task+'، '+day+'، '+num(ids.length)+' من '+num(eligible.length)+' طاولات');b.setAttribute('aria-pressed','false');
   b.onclick=()=>{selected=b.dataset.key;document.querySelectorAll('.num').forEach(x=>x.setAttribute('aria-pressed',String(x===b)));$('info').replaceChildren(elem('b',task+' · '+day+' · '+num(ids.length)+' من '+num(eligible.length)+' طاولات'),elem('br',''),...ids.map(j=>chip(names[j]+(d===5?'':' · الأولوية '+num(maps[j].get(i+1).t+1)))));};
   td.append(b);row.append(td);
  });body.append(row);
 });
 $('heat-majority').textContent=num(majority);$('heat-unanimous').textContent=num(unanimous);$('heat-spread').textContent=num(spread);
 const choice=[...body.querySelectorAll('button')].find(b=>b.dataset.key===selected);if(choice)choice.click();else selected=null;
}
function showPlan(){const j=+$('which').value,box=$('plan');box.replaceChildren();plans[j].forEach((row,d)=>{const e=elem('div','');e.className='line';e.append(elem('b',days[d]),...row.flatMap((id,t)=>id?[chip('الأولوية '+num(t+1)+' · '+tasks[id-1])]:[]));if(!row.some(Boolean))e.append(elem('span','دون تكليف'));box.append(e)});box.append(elem('p','المهام غير المسندة · '+(tasks.filter((_,i)=>(i<11||source[j].reveal)&&!maps[j].has(i+1)).join('، ')||'جميع المهام مسندة')))}
function mode(single){$('plan').hidden=$('whichLabel').hidden=!single;$('grid').hidden=$('kindLabel').hidden=single;$('individual').setAttribute('aria-pressed',single);$('overview').setAttribute('aria-pressed',!single);if(single&&plans.length)showPlan()}
const head=elem('tr','');['المهمة',...days].forEach(x=>head.append(elem('th',x)));document.querySelector('thead').append(head);$('overview').onclick=()=>mode(false);$('individual').onclick=()=>mode(true);$('kind').onchange=refresh;$('which').onchange=showPlan;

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
