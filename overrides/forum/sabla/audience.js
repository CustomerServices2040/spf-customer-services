'use strict';
(()=>{const root=document.getElementById('sabla-audience');if(!root)return;const S=window.Sabla;
root.innerHTML='<div class="sabla-board"><div class="sabla-top"><div class="sabla-title"><h1>سبلة التوافق</h1></div><div class="sabla-clock"><small id="sabla-stage">التوجيه</small><div class="sabla-units" role="timer"><span><strong id="sabla-minutes">٣٠</strong>دقيقة</span><span><strong id="sabla-seconds">٠٠</strong>ثانية</span></div><small id="sabla-status">جارٍ التحقق من الاتصال</small></div></div><div class="sabla-layout"><article class="sabla-scenario"><span class="sabla-kicker">السيناريو</span><h2 data-forum-edit="sabla.scenario.title">تدشين منفعة جديدة</h2><p style="font-size:var(--scenario-size)!important;line-height:1.65!important" id="sabla-scenario" data-forum-edit="sabla.scenario.body"></p><div id="sabla-change" hidden><strong>تحديث عاجل</strong><p></p></div><div class="sabla-metrics"><div><b>5</b><span>أيام عمل</span></div><div><b id="sabla-count">11</b><span>مهمة في الخطة</span></div><div><b>3</b><span>مهام يوميا كحد أقصى</span></div></div></article><aside class="sabla-invite"><span class="sabla-kicker">مشاركة الطاولة</span><div id="sabla-qr"></div><h2>امسح وابدأ</h2><p>امسحوا الرمز واختاروا اسم طاولتكم. يرسل أحد المشاركين الخطة بعد اتفاق الأعضاء.</p><a id="sabla-link" class="sabla-button" target="_blank" rel="noopener">فتح لوحة العمل</a><p id="sabla-received">بانتظار بدء النشاط</p></aside></div><div class="sabla-track" id="sabla-track"></div></div>';
const $=id=>document.getElementById(id);$('sabla-scenario').textContent=S.scenario;window.ForumEditor?.ready.then(()=>window.ForumEditor.prepare());
root.querySelectorAll('.sabla-metrics>div').forEach((m,i)=>m.prepend(S.symbol(['days','teams','tasks'][i],'sabla/')));
root.querySelector('.sabla-title').prepend(S.symbol('teams','sabla/'));
root.querySelector('.sabla-clock').prepend(S.symbol('clock','sabla/'));
const url=new URL('sabla/',location.href);$('sabla-link').href=url.href;
const qr=document.createElement('img');qr.src='sabla/participate.svg';qr.alt='رمز فتح استمارة الطاولة';qr.width=232;qr.height=232;$('sabla-qr').append(qr);
let data=null,skew=0,alertTimer,lastResponse=0;
const notice=document.createElement('div');
notice.className='sabla-urgent';notice.hidden=true;notice.setAttribute('role','alert');
notice.innerHTML='<div class="sabla-urgent-panel"><span aria-hidden="true" class="sabla-alarm">!</span><h2>تحديث عاجل</h2><p></p><div class="sabla-countdown" aria-hidden="true"></div></div>';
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
const digits=new Intl.NumberFormat("ar-OM-u-nu-arab",{minimumIntegerDigits:2});
function tick(){if(!data)return;const sec=Math.max(0,data.running?Math.ceil((data.end*1000-Date.now()-skew)/1000):data.remaining);$('sabla-minutes').textContent=digits.format(Math.floor(sec/60));$('sabla-seconds').textContent=digits.format(sec%60)}
async function poll(){if(document.hidden)return;try{const d=await S.api('/api/forum-sabla');if(typeof d.stage!=='number')throw Error();if(d.serverTime<lastResponse)return;lastResponse=d.serverTime;data=d;skew=d.serverTime*1000-Date.now();$('sabla-stage').textContent='وقت النشاط الكامل';$('sabla-status').textContent=d.running?'المؤقت يعمل':'المؤقت متوقف';$('sabla-count').textContent=d.reveal?12:11;updateAlert(d);$('sabla-received').textContent=d.finalCount+' / 6 خطط نهائية مستلمة · '+(d.finalOpen?'الاستقبال مفتوح':'الاستقبال مغلق');$('sabla-track').replaceChildren(...['اقرؤوا السيناريو','رتبوا الأولويات','راجعوا الخطة','أرسلوا خطة الطاولة'].map((name,i)=>{const e=document.createElement('span');e.textContent=(i+1)+' · '+name;e.classList.toggle('active',i===(d.finalOpen?3:d.reveal?2:d.initialOpen?1:0));return e}));tick()}catch{$('sabla-status').textContent='تعذر الاتصال بخدمة النشاط';$('sabla-received').textContent='لا يمكن تأكيد الاستلام الآن'}}poll();setInterval(poll,2500);setInterval(tick,250);
})();
