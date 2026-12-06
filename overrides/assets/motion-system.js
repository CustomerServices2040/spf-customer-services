(()=>{'use strict';
const motion=()=>document.documentElement.dataset.appearanceMotion||'standard';
const reduce=()=>matchMedia('(prefers-reduced-motion: reduce)').matches||motion()==='off';
const numberSelector=[
  '.hero-metrics .metric-card>strong','.metric-value','.plan-hero-kpis>article>strong',
  '.tracker-summary>article>strong','.board-metric-grid>article>strong','.board-proof strong',
  '.board-portfolio strong','.work-total strong','.gov-metrics strong','.work-row b',
  '.branch-stat strong','.reach>strong','.overview-kpis .kpi>strong','.future-total>b',
  '.future-orbit>strong','.map-badge>b','.budget-values strong','.premises-metrics strong',
  '.tajawob-hero strong','.tajawob-type-grid strong','.tajawob-peaks strong',
  '.score-ring strong','.component-ring strong','.target-ring strong','.half-year-details>b',
  '.recognition-total-visual>strong','.recognition-years b','.achievement-total strong',
  '.operational-priority-grid strong','[data-animate-number]'
].join(',');
const barSelector=[
  '.micro-bar i','.split-bar i','.work-row em','.budget-progress i','.half-year-meter i',
  '.tracker-kanban-progress i','.tracker-kanban-progress em','.progress-bar i','.bar-fill',
  '#trackerRateBar','#boardRateBar','.pillar-progress i'
].join(',');
const ringSelector='.score-ring,.component-ring,.target-ring,.budget-ring,.recognition-donut,.donut,.ring';
const revealSelector=[
  '.metric-card','.kpi','.plan-hero-kpis>article','.tracker-summary>article','.branch-stat',
  '.future-card','.solution-card','.agreement-rules>article','.scenario-story>article',
  '.tajawob-type-grid>article','.tajawob-peaks>article','.recognition-card',
  '.service-achievement-card','.operational-priority-grid>article'
].join(',');
const played=new WeakMap(),animations=new Set();
const editing=()=>document.body?.matches('.editing,.forum-editing')||!!document.querySelector('[contenteditable="true"]:focus');
const canMotion=()=>!reduce()&&!editing()&&typeof Element.prototype.animate==='function';
function play(element,frames,options){
 if(!canMotion()||!element?.getClientRects().length)return;
 const a=element.animate(frames,options);animations.add(a);
 const clear=()=>animations.delete(a);a.finished.then(clear,clear);
}
function animateNumber(element){
 if(element.closest('[contenteditable="true"],.editing,.forum-editing,[role="timer"],[aria-live]'))return;
 const value=element.textContent.trim();if(!/^[+\-]?[0-9٠-٩۰-۹][0-9٠-٩۰-۹,٬،.\s]*%?$/.test(value))return;
 if(played.get(element)===value)return;
 played.set(element,value);element.classList.add('motion-number');
 // Animate the actual displayed number, not its text node. Editors and live data
 // never see fabricated intermediate values; the accessible value stays stable.
 play(element,[{opacity:.72,translate:'0 5px'},{opacity:1,translate:'0 0'}],
  {duration:motion()==='calm'?500:motion()==='lively'?240:350,easing:'cubic-bezier(.2,.8,.2,1)'});
}
function reveal(element){
 element.classList.add('motion-visible');
 if(element.matches(numberSelector))animateNumber(element);
}
const visibility=typeof IntersectionObserver==='function'?new IntersectionObserver(entries=>entries.forEach(entry=>{
 if(!entry.isIntersecting)return;reveal(entry.target);visibility.unobserve(entry.target);
}),{threshold:0,rootMargin:'0px 0px -2%'}):null;
function observe(element){if(!visibility||reduce()||editing())reveal(element);else visibility.observe(element)}
function prepare(root=document){
  const scope=root.nodeType===1?root:document;
  scope.querySelectorAll(numberSelector).forEach(element=>observe(element));
  scope.querySelectorAll(barSelector).forEach(element=>{if(element.dataset.motionReady)return;element.dataset.motionReady='1';element.classList.add('motion-bar');observe(element)});
  scope.querySelectorAll(ringSelector).forEach(element=>{if(element.dataset.motionReady)return;element.dataset.motionReady='1';element.classList.add('motion-ring');observe(element)});
  scope.querySelectorAll(revealSelector).forEach((element,index)=>{if(element.dataset.motionReveal)return;element.dataset.motionReveal='1';element.style.transitionDelay=Math.min(index%6,4)*35+'ms';element.classList.add('motion-reveal');observe(element)});
  scope.querySelectorAll('.map-pin').forEach((element,index)=>{if(element.dataset.motionReady)return;element.dataset.motionReady='1';element.style.transitionDelay=Math.min(index%8,5)*35+'ms';element.classList.add('motion-map-pin');observe(element)});
  scope.querySelectorAll('svg path[data-animate],svg circle[data-animate]').forEach(element=>{if(element.dataset.motionReady)return;element.dataset.motionReady='1';element.classList.add('motion-chart-stroke');observe(element)});
}
let queued=false;const schedule=()=>{if(queued)return;queued=true;requestAnimationFrame(()=>{queued=false;prepare()})};
new MutationObserver(records=>{
 for(const record of records){
  if(record.type==='characterData'){
   const parent=record.target.parentElement;if(parent?.matches(numberSelector))observe(parent);
  }else if(record.addedNodes.length)schedule();
 }
}).observe(document.documentElement,{subtree:true,childList:true,characterData:true});
const stopMotion=()=>{if(reduce()||editing()){animations.forEach(a=>a.cancel());document.querySelectorAll('.motion-reveal,.motion-bar,.motion-ring,.motion-map-pin,.motion-chart-stroke').forEach(reveal)}};
matchMedia('(prefers-reduced-motion: reduce)').addEventListener?.('change',stopMotion);
new MutationObserver(stopMotion).observe(document.documentElement,{attributes:true,attributeFilter:['data-appearance-motion']});
function watchEditMode(){if(document.body)new MutationObserver(stopMotion).observe(document.body,{attributes:true,attributeFilter:['class']})}
if(document.body)watchEditMode();else document.addEventListener('DOMContentLoaded',watchEditMode,{once:true});
let lastView='';
function viewEntrance(){
 const isForum=document.documentElement.hasAttribute('data-forum-appearance');
 const id=isForum?document.querySelector('main>.page.active')?.id:location.hash.slice(1)||'overview';
 if(!id||id===lastView)return;lastView=id;
 const page=document.getElementById(id);
 if(!page||!canMotion()||document.documentElement.hasAttribute('data-busola-intro'))return;
 const candidates=isForum?[...page.children].filter(el=>!el.hidden).slice(0,2):[page.querySelector('.section-heading,.hero-copy')].filter(Boolean);
 candidates.forEach((el,i)=>play(el,[{opacity:.86,translate:'0 8px'},{opacity:1,translate:'0 0'}],{duration:350,delay:i*45,easing:'cubic-bezier(.2,.8,.2,1)'}));
}
window.addEventListener('hashchange',()=>requestAnimationFrame(viewEntrance));
document.addEventListener('click',e=>{if(e.target.closest('.main-nav [data-page]'))requestAnimationFrame(viewEntrance)});
document.addEventListener('spf:content-applied',schedule);document.addEventListener('forum:content-applied',schedule);
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',()=>prepare(),{once:true});else prepare();
})();
