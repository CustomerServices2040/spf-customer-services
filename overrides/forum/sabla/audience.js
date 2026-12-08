'use strict';
(()=>{const root=document.getElementById('sabla-audience');if(!root)return;const S=window.Sabla;
root.innerHTML='<div class="sabla-board"><div class="sabla-top"><div class="sabla-title"><h1>سبلة التوافق</h1></div><div class="sabla-clock"><small id="sabla-stage">التوجيه</small><strong id="sabla-timer" dir="ltr">30:00</strong><small id="sabla-status">جارٍ التحقق من الاتصال</small></div></div><div class="sabla-layout"><article class="sabla-scenario"><span class="sabla-kicker">السيناريو</span><h2>خدمة جديدة تحت ضغط الوقت</h2><p style="font-size:var(--scenario-size)!important;line-height:1.65!important" id="sabla-scenario"></p><div id="sabla-change" hidden><strong>مستجد طارئ</strong><p></p></div><div class="sabla-metrics"><div><b>5</b><span>أيام عمل</span></div><div><b id="sabla-teams">4</b><span>فرق عمل</span></div><div><b id="sabla-capacity">20</b><span>فرصة لتوزيع الأعمال</span></div></div></article><aside class="sabla-invite"><span class="sabla-kicker">مشاركة الطاولة</span><div id="sabla-qr"></div><h2>امسح وابدأ</h2><p>امسحوا الرمز واختاروا اسم طاولتكم. يرسل أحد المشاركين الخطة بعد اتفاق الأعضاء.</p><a id="sabla-link" class="sabla-button" target="_blank" rel="noopener">فتح خطة الطاولة</a><p id="sabla-received">بانتظار بدء النشاط</p></aside></div><div class="sabla-track" id="sabla-track"></div></div>';
const $=id=>document.getElementById(id);$('sabla-scenario').textContent=S.scenario;
root.querySelectorAll('.sabla-metrics>div').forEach((m,i)=>m.prepend(S.symbol(['days','teams','tasks'][i],'sabla/')));
root.querySelector('.sabla-title').prepend(S.symbol('teams','sabla/'));
root.querySelector('.sabla-clock').prepend(S.symbol('clock','sabla/'));
const url=new URL('sabla/',location.href);$('sabla-link').href=url.href;
const qr=document.createElement('img');qr.src='sabla/participate.svg';qr.alt='رمز فتح استمارة الطاولة';qr.width=232;qr.height=232;$('sabla-qr').append(qr);
let data=null,skew=0,alertTimer,lastResponse=0;
const notice=document.createElement('div');
notice.className='sabla-urgent';notice.hidden=true;notice.setAttribute('role','alert');
notice.innerHTML='<div class="sabla-urgent-panel"><span aria-hidden="true" class="sabla-alarm">!</span><h2>مستجد طارئ</h2><p></p><div class="sabla-countdown" aria-hidden="true"></div></div>';
notice.querySelector('p').textContent=S.emergency;root.append(notice);
function updateAlert(d){
  clearTimeout(alertTimer);
  const ms=(d.revealedAt+30-d.serverTime)*1000;
  const active=d.reveal&&ms>0;
  if(active&&notice.hidden)notice.querySelector('.sabla-countdown').style.animationDelay=Math.min(0,ms-30000)+'ms';
  notice.hidden=!active;
  const card=$('sabla-change');
  card.hidden=!d.reveal||active;
  card.querySelector('p').textContent=d.reveal?S.emergency:'';
  if(active){
    alertTimer=setTimeout(()=>{notice.hidden=true;card.hidden=false},ms);
  }
}
function tick(){if(!data)return;const sec=Math.max(0,data.running?Math.ceil((data.end*1000-Date.now()-skew)/1000):data.remaining);$('sabla-timer').textContent=String(Math.floor(sec/60)).padStart(2,'0')+':'+String(sec%60).padStart(2,'0')}
const results=document.createElement('section');results.className='sabla-review-results';results.hidden=true;root.append(results);
let lastResults='';
function renderResults(d){
  const first=d.results&&results.hidden;results.hidden=!d.results;
  if(!d.results){lastResults='';return}
  const signature=JSON.stringify(d.results);if(signature===lastResults)return;lastResults=signature;
  const r=d.results;
  function item(tag,text){const el=document.createElement(tag);el.textContent=text;return el}
  results.replaceChildren(item('h2','ما الذي اتفقت عليه الطاولات؟'),item('p','خطط معتمدة: '+r.total+' · جاهزة للتدشين: '+r.ready+' · رفعت قرار عدم الجاهزية: '+(r.total-r.ready)));
  results.append(item('h3','أولويات اليوم الأول'));
  if(first&&root.offsetParent)results.scrollIntoView({block:'start'});
  const priorities=item('div','');priorities.className='sabla-priorities';
  r.firstDay.forEach((count,i)=>{
    if(!count)return;
    const card=item('article',''),bar=document.createElement('progress');
    bar.max=r.total;bar.value=count;bar.setAttribute('aria-label','عدد الطاولات التي اختارت '+S.tasks[i][0]);
    card.append(item('strong',S.tasks[i][0]),item('small',count===r.total?'اتفقت عليه جميع الطاولات':'اختارته '+count+' من '+r.total+' طاولات'),bar);
    priorities.append(card)
  });results.append(priorities);
  if(r.compared)results.append(item('h3','أثر المستجد على توزيع الأعمال'),item('p','في '+r.compared+' خطط قابلة للمقارنة، تأثر '+r.affected+' تكليفات للفريق د. أعيد إسناد '+r.moved+'، وبقي '+r.deferred+' خارج التوزيع النهائي.'));
  results.append(item('h3','استخلاص الدروس'),item('p','ما العمل الذي حافظتم عليه بعد المستجد؟ ما الذي أجلتموه، ولماذا؟ وأي ممارسة تنقلونها إلى العمل اليومي؟'));
}
async function poll(){if(document.hidden)return;try{const d=await S.api('/api/forum-sabla');if(typeof d.stage!=='number')throw Error();if(d.serverTime<lastResponse)return;lastResponse=d.serverTime;data=d;skew=d.serverTime*1000-Date.now();$('sabla-stage').textContent=d.locked?'استعراض النتائج':d.finalOpen?'الخطة النهائية':d.reveal?'مراجعة أثر المستجد':d.initialOpen?'التخطيط الأولي':'وقت النشاط';$('sabla-status').textContent=d.running?'المؤقت يعمل':'المؤقت متوقف';$('sabla-teams').textContent=d.reveal?3:4;$('sabla-capacity').textContent=d.reveal?15:20;updateAlert(d);renderResults(d);$('sabla-received').textContent=d.finalCount+' / 6 خطط نهائية مستلمة · '+(d.finalOpen?'الاستقبال مفتوح':'الاستقبال مغلق');$('sabla-track').replaceChildren(...['اقرؤوا السيناريو','وزعوا الأعمال','راجعوا الخطة','أرسلوا قرار الطاولة'].map((name,i)=>{const e=document.createElement('span');e.textContent=(i+1)+' · '+name;e.classList.toggle('active',i===(d.finalOpen?3:d.reveal?2:d.initialOpen?1:0));return e}));tick()}catch{$('sabla-status').textContent='تعذر الاتصال بخدمة النشاط';$('sabla-received').textContent='لا يمكن تأكيد الاستلام الآن'}}poll();setInterval(poll,2500);setInterval(tick,250);
})();

