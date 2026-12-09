'use strict';
(()=>{

const $=id=>document.getElementById(id),num=n=>n.toLocaleString('ar-EG');
let names=[], tasks=[], plans=[], maps=[], snapshot='', selected=null;
const days=['اليوم الأول','اليوم الثاني','اليوم الثالث','اليوم الرابع','اليوم الخامس','لم تسند'],teams=['أ','ب','ج','د'];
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
function grid(){const body=document.querySelector('tbody');body.replaceChildren();$('info').textContent='اختر رقما لاستعراض التفاصيل.';
tasks.forEach((task,i)=>{if(($('kind').selectedIndex===1&&i>=8)||($('kind').selectedIndex===2&&i<8))return;const row=elem('tr','');row.append(elem('th',task));
days.forEach((day,d)=>{const ids=names.map((_,j)=>j).filter(j=>(maps[j].get(i+1)?.d??5)===d),td=elem('td','٠');if(ids.length){const b=elem('button',num(ids.length));b.className='num';b.style.background=d===5?'#f2dfbe':['','#edf4ee','#d6e8da','#b9d7c5','#89b39a','#527c65','#35594b'][ids.length];if(d!==5&&ids.length>=5)b.style.color='white';b.setAttribute('aria-label',task+'، '+day+'، '+num(ids.length));b.setAttribute('aria-pressed',false);b.dataset.key=i+'-'+d;b.onclick=()=>{selected=b.dataset.key;document.querySelectorAll('.num').forEach(x=>x.setAttribute('aria-pressed',x===b));$('info').replaceChildren(elem('b',task+' · '+day+' · '+num(ids.length)+' من '+num(plans.length)+' طاولات'),elem('br',''),...ids.map(j=>chip(names[j]+(d===5?'':' · الفريق '+teams[maps[j].get(i+1).t]))))};td.replaceChildren(b)}row.append(td)});body.append(row)});
const choice=[...body.querySelectorAll('button')].find(b=>b.dataset.key===selected);if(choice)choice.click();else selected=null;
}
function showPlan(){const j=+$('which').value,box=$('plan');box.replaceChildren();plans[j].forEach((row,d)=>{const e=elem('div','');e.className='line';e.append(elem('b',days[d]),...row.flatMap((id,t)=>id?[chip('الفريق '+teams[t]+' · '+tasks[id-1])]:[]));if(!row.some(Boolean))e.append(elem('span','دون تكليف'));box.append(e)});box.append(elem('p','المهام غير المسندة · '+(tasks.filter((_,i)=>!maps[j].has(i+1)).join('، ')||'جميع المهام مسندة')))}
function mode(single){$('plan').hidden=$('whichLabel').hidden=!single;$('grid').hidden=$('kindLabel').hidden=single;$('individual').setAttribute('aria-pressed',single);$('overview').setAttribute('aria-pressed',!single);if(single)showPlan()}
const head=elem('tr','');['المهمة',...days].forEach(x=>head.append(elem('th',x)));document.querySelector('thead').append(head);$('overview').onclick=()=>mode(false);$('individual').onclick=()=>mode(true);$('kind').onchange=grid;$('which').onchange=showPlan;

// Preview data is local to the facilitator's analysis and is never submitted.
const previewPlans=[
 {table:'السبلة',matrix:[[1,2,3],[4,5,9],[6,7,8],[10,11],[12]]},
 {table:'الرؤية',matrix:[[2,1,3],[4,9,10],[5,6,7],[8,11],[12]]},
 {table:'الوفاق',matrix:[[3,2,1],[5,4,11],[8,6],[7,12],[9]]},
 {table:'البرزة',matrix:[[1,3,2],[4,10],[6,5],[7,9],[8]]},
 {table:'المشورة',matrix:[[2,3,1],[5,9],[4,10,12],[6,8],[7,11]]},
 {table:'العريش',matrix:[[3,1,2],[4,5],[7,11],[8,12],[10]]}
];

window.planAnalysis={update(submitted,taskNames){
 const final=submitted.filter(p=>p.phase==='final');
 const preview=final.length===0 && !!taskNames?.length;
 const current=preview ? previewPlans : final.filter(p=>Array.isArray(p.matrix)&&p.matrix.length===5&&p.matrix.every(Array.isArray));
 const key=JSON.stringify([taskNames,current.map(p=>[p.table,p.matrix]),final.length]);
 if(key===snapshot)return;
 snapshot=key;
 const previous=names[+$('which').value];
 names=current.map(p=>p.table);tasks=taskNames||[];plans=current.map(p=>p.matrix);
 maps=plans.map(plan=>{const map=new Map();plan.forEach((row,d)=>row.forEach((id,t)=>{if(id)map.set(id,{d,t})}));return map});
 $('which').replaceChildren(...names.map((name,i)=>new Option(name,i)));
 if(names.includes(previous))$('which').value=String(names.indexOf(previous));
 $('sample').textContent=preview ? 'بيانات تجريبية للفحص · ٦ طاولات. تظهر النتائج الفعلية هنا عند استلام أول خطة نهائية.' : plans.length?'عدد الخطط النهائية المشمولة في التحليل · '+num(plans.length):'بانتظار خطط نهائية بنموذج الأيام الخمسة.';
 if(final.length>plans.length)$('sample').textContent+=' · خطط بنموذج سابق خارج التحليل: '+num(final.length-plans.length);
 $('analysisContent').hidden=!plans.length;
 grid();if(plans.length)showPlan();else $('plan').replaceChildren();
}};

})();
