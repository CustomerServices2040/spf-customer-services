(()=>{
'use strict';
const form=document.querySelector('#login'),seat=document.querySelector('#table'),pin=document.querySelector('#pin'),send=form.querySelector('button'),status=document.querySelector('#status');
window.ARRIVAL_SERVICE_ORIGIN=location.origin;
const params=new URLSearchParams(location.search);
const requested=params.get('seat'),room=params.get('council');
form.onsubmit=async e=>{
 e.preventDefault();
 const code=pin.value.replace(/[٠-٩۰-۹]/g,d=>String(d.charCodeAt(0)%16));
 const table=seat.value;
 if(!/^\d{6}$/.test(code)){status.textContent='أدخل الرمز المكون من ستة أرقام';return}
 send.disabled=seat.disabled=pin.disabled=true;
 status.textContent='جار التحقق من الرمز…';
 const ctrl=new AbortController(),timer=setTimeout(()=>ctrl.abort(),18000);
 try{
  const response=await fetch('/api/forum-council',{method:'POST',credentials:'omit',headers:{'Content-Type':'application/json'},body:JSON.stringify({action:'join',seat:table,code}),signal:ctrl.signal});
  const data=await response.json();
  if(!response.ok){status.textContent=data.detail||'تعذر التحقق من الرمز';return}
  if(data.seat!==table||!/^[a-f0-9]{32}$/.test(data.id)||!/^[a-f0-9]{64}$/.test(data.key))throw Error();
  try{sessionStorage.setItem('spf-council-six-v2:'+data.id+':'+table,data.key)}
  catch{status.textContent='اسمح للمتصفح باستخدام تخزين الجلسة ثم أعد المحاولة.';return}
  pin.value='';
  location.replace('/council?seat='+table+'&council='+data.id);
 }catch{status.textContent='تعذر الاتصال. تحقق من اتصال الجهاز بالإنترنت ثم أعد المحاولة.'}
 finally{clearTimeout(timer);send.disabled=seat.disabled=pin.disabled=false}
};
if(!window.ForumCouncilData){status.textContent='تعذر تحميل الطاولات. حدث الصفحة.';return}
seat.add(new Option('اختر الطاولة',''));
for(const c of window.ForumCouncilData.chapters)if(c.key!=='all')seat.add(new Option('الطاولة '+c.key+' · '+c.name,c.key));
if(/^[1-6]$/.test(requested))seat.value=requested;
send.disabled=false;status.textContent='';
if(seat.value&&/^[a-f0-9]{32}$/.test(room)){
 let key;
 try{key=sessionStorage.getItem('spf-council-six-v2:'+room+':'+seat.value)}catch{}
 if(!key){status.textContent='أدخل الرمز لفتح الطاولة على هذا الجهاز.';return}
 const script=document.createElement('script');
 script.src='/council/session.js';
 script.onload=()=>{
  const home=document.querySelector('.cws-actions a');
  if(home){home.href=document.querySelector('#back').href;document.querySelector('footer').hidden=true}
 };
 script.onerror=()=>{status.textContent='تعذر تحميل المحاور. حدث الصفحة.'};
 document.body.append(script);
}
})();
