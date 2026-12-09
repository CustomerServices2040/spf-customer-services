(()=>{'use strict';
const $=s=>document.querySelector(s),all=s=>[...document.querySelectorAll(s)];
const endpoint='https://api.github.com/repos/CustomerServices2040/spf-customer-services/contents/overrides/forum/content-edits.json';
const authProxy='https://customer-compass-github-auth.spf2040.chatgpt.site';
const original=JSON.parse(JSON.stringify(window.FORUM_DATA)),defaults=new Map();
let saved={},working={},baseline={},token='',editing=false,busy=false,loaded=false;
const own=(o,k)=>Object.prototype.hasOwnProperty.call(o,k);
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function notice(message){$('#editor-status').textContent=message;const t=$('#toast');t.textContent=message;t.classList.add('show');clearTimeout(notice.timer);notice.timer=setTimeout(()=>t.classList.remove('show'),6500)}
function clean(edits){if(!edits||typeof edits!=='object'||Array.isArray(edits))throw Error('ملف المحتوى غير صالح');const out={};for(const [k,v] of Object.entries(edits)){if(k.length>500||typeof v!=='string'||v.length>12000||k.split('.').some(s=>['__proto__','constructor','prototype'].includes(s)))throw Error('قيمة غير صالحة في ملف المحتوى');out[k]=v}return out}
function numberValue(value){return Number(String(value).replace(/[٠-٩]/g,c=>c.charCodeAt(0)-1632).replace(/[۰-۹]/g,c=>c.charCodeAt(0)-1776).replace(/[,٬،\s]/g,''))}
function sourceValue(key){const bits=key.slice(5).split('.');let value=window.FORUM_DATA;for(const bit of bits)value=value?.[bit];return value}
function updateData(values){Object.keys(window.FORUM_DATA).forEach(k=>delete window.FORUM_DATA[k]);Object.assign(window.FORUM_DATA,JSON.parse(JSON.stringify(original)));for(const [key,value] of Object.entries(values)){if(!key.startsWith('data.'))continue;const bits=key.slice(5).split('.'),last=bits.pop();let target=window.FORUM_DATA;for(const bit of bits){if(!own(target,bit)){target=null;break}target=target[bit]}if(!target||!own(target,last))continue;target[last]=typeof target[last]==='number'?numberValue(value):value}
 const g=window.FORUM_DATA.governorates,fields=['staff','transactions','community','field','proactive','selfService','appointments','whatsapp','qr'];for(const key of fields)g.all[key]=Object.entries(g).filter(([id])=>id!=='all').reduce((sum,[,g])=>sum+Number(g[key]),0);
}
function stableKey(el){const scope=el.closest('[data-edit-scope]')||el.closest('.page');if(!scope)return '';const parts=[];let node=el;while(node&&node!==scope){if(node.id){parts.unshift('#'+node.id);break}const siblings=[...node.parentElement.children].filter(e=>e.tagName===node.tagName&&!e.matches('[aria-hidden="true"],.card-symbol,.section-symbol,.mini-symbol,.future-symbol'));parts.unshift(node.tagName.toLowerCase()+':'+siblings.indexOf(node));node=node.parentElement}return 'text.'+(scope.dataset.editScope||scope.id)+'.'+parts.join('/')}

// Keep generated text, button labels and captions editable without replacing their controls.
const textOrigins=new WeakMap();
const roots='.programme-nav,.agenda-dialog[open],.main-nav,main .page,.forum-masthead,.bw,dialog[open]:not(.forum-login)';
const protectedContent='script,style,svg,textarea,select,[contenteditable="true"],[aria-hidden="true"],#editor-toolbar,#answer-wall,#answer-count,#connection,#join-short,#qr-wrap,#public-timer,#session-timer,.timer-block,[role="status"],#forum-tools,#session-controls,#session-setup,.arrival-code,#arrival-service-status';
function copyFields(visibleOnly){
 const fields=new Map();
 for(const area of all(roots)){
  if(area.matches('dialog:not(.agenda-dialog)')&&area.querySelector('input,form,textarea'))continue;
  if(visibleOnly&&!area.getClientRects().length)continue;
  const walker=document.createTreeWalker(area,NodeFilter.SHOW_TEXT);
  for(let node;node=walker.nextNode();){
   const el=node.parentElement;
   if(!el||el.closest(protectedContent)||el.closest('[data-forum-edit]')||!/[\u0600-\u065fA-Za-z]/.test(node.data)||!node.data.trim()||/^https?:/i.test(node.data.trim()))continue;
   if(visibleOnly&&!el.getClientRects().length)continue;
   let source=textOrigins.get(node);
   if(!source||node.data!==source.last){
    const original=node.data,scope=el.closest('[data-edit-scope],.page')?.id||'header';
    let hash=2166136261;for(const ch of original)hash=Math.imul(hash^ch.charCodeAt(0),16777619);
    source={original,key:'copy.'+scope+'.'+(hash>>>0).toString(36),last:original};textOrigins.set(node,source);
   }
   const val=own(working,source.key)?working[source.key]:source.original;
   if(node.data!==val)node.data=val;
   source.last=val;fields.set(source.key,val);
  }
 }
 return fields;
}
const mediaOrigins=new WeakMap();
function imageFields(visibleOnly){
 const fields=new Map();
 for(const img of all('main .page img,.forum-masthead img,.bw img')){
  if(img.closest('#qr-wrap,.arrival-code,[aria-live]')||/qr|barcode/i.test(img.alt+' '+img.id+' '+img.className))continue;
  if(visibleOnly&&!img.getClientRects().length)continue;
  const src=img.getAttribute('src');if(!src||/^(blob:|data:)/i.test(src))continue;
  let ref=mediaOrigins.get(img);if(!ref||ref.last!==src){
   const key='image.'+(img.closest('.page')?.id||'header')+'.'+src;
   if(key.length>500)continue;ref={key,src,last:src};mediaOrigins.set(img,ref);
  }
  const val=working[ref.key]||ref.src;
  if(val!==src&&validImage(val,ref.src))img.setAttribute('src',val);
  ref.last=img.getAttribute('src');fields.set(ref.key,{value:ref.last,label:'صورة · '+(img.alt||ref.src)});
 }
 return fields;
}
function validImage(value,original){if(value===original)return true;try{return new URL(value,document.baseURI).protocol==='https:'}catch{return false}}
function showFields(){
 if(!editing||busy)return;
 const dialog=document.createElement('dialog');dialog.className='forum-login';dialog.dir='rtl';
 dialog.style.cssText='width:min(640px,94vw);max-height:82vh;overflow:auto';
 const title=document.createElement('h2');title.textContent='محتوى الشاشة الحالية';dialog.append(title);
 const fields=copyFields(true);
 for(const el of all('[data-forum-edit]'))if(el.getClientRects().length&&!el.dataset.forumEdit.startsWith('data.governorates.all.'))fields.set(el.dataset.forumEdit,el.textContent);
 const media=imageFields(true);
 if(document.querySelector('#map')?.getClientRects().length){
  for(const [key,item] of window.ForumFilms?.media||[])media.set(key,{label:item.label,value:working[key]||item.src});
 }
 for(const [key,img] of media)fields.set(key,img.value);
 const inputs=[];
 for(const [key,val] of fields){
 const label=document.createElement('label');label.style.display='block';label.textContent=media.get(key)?.label||val.slice(0,85);
 const box=document.createElement('textarea');box.value=val;box.maxLength=12000;box.style.cssText='width:100%;font:inherit';label.append(box);dialog.append(label);inputs.push([key,val,box]);
 }
 const done=document.createElement('button');done.textContent='تطبيق على المسودة';done.onclick=()=>{
 for(const [key,val,box] of inputs){if(val===box.value)continue;if(media.has(key)&&(!box.value.trim()||!validImage(box.value,val))){box.setCustomValidity('أدخل رابط وسائط صالحا');box.reportValidity();box.oninput=()=>box.setCustomValidity('');return}if(key.startsWith('data.')&&typeof sourceValue(key)==='number'){const n=numberValue(box.value);if(!box.value.trim()||!Number.isInteger(n)||n<(key.endsWith('.staff')?1:0)){box.setCustomValidity('أدخل قيمة عددية صالحة');box.reportValidity();box.oninput=()=>box.setCustomValidity('');return}}}
 for(const [key,val,box] of inputs)if(val!==box.value)working[key]=box.value;
 dialog.close();apply();};
 const cancel=document.createElement('button');cancel.textContent='إغلاق';cancel.onclick=()=>dialog.close();
 dialog.append(done,cancel);dialog.onclose=()=>dialog.remove();document.body.append(dialog);dialog.showModal();
}
const choose=document.createElement('button');choose.textContent='تعديل محتوى الشاشة';choose.className='outline';choose.onclick=showFields;$('#save-content').before(choose);

// Participant pages share the published content file and the organizer's existing save action.
const participantPages=[
 ['evaluation/?day=1','استمارة تقييم اليوم الأول'],['evaluation/?day=2','استمارة تقييم اليوم الثاني'],
 ['sabla/','استمارة خطة الطاولة'],['join.html','مشاركة دروازة الاعتزاز'],
 ['facilitator.html','شاشة الميسر'],['arrival/index.html','مدخل تسجيل الوصول'],['arrival/checkin.html','مدخل المشارك']
];
function editParticipantPage(){
 if(!editing||busy)return;
 const dialog=document.createElement('dialog');dialog.className='forum-login';dialog.dir='rtl';
 dialog.style.cssText='width:min(720px,94vw);max-height:85vh;overflow:auto';
 const title=document.createElement('h2');title.textContent='تحرير صفحات المشاركين';
 const select=document.createElement('select');select.setAttribute('aria-label','اختر الصفحة');
 for(const [url,name] of participantPages)select.add(new Option(name,url));
 const frame=document.createElement('iframe');frame.title='تحميل محتوى الصفحة';frame.hidden=true;
 const fields=document.createElement('div'),close=document.createElement('button');
 close.textContent='العودة إلى المحرر';close.onclick=()=>dialog.close();
 function render(){
   try{
    const bridge=frame.contentWindow.ForumParticipantCopy;
    if(!bridge)throw Error();
    bridge.preview(working);fields.replaceChildren();
    for(const [key,field] of bridge.scan(working)){
      const label=document.createElement('label'),box=document.createElement('textarea');
      label.style.display='block';label.textContent=field.label;box.value=field.value;box.maxLength=12000;
      box.style.cssText='width:100%;font:inherit';box.oninput=()=>{
        if(field.image&&!validImage(box.value,field.value)){box.setCustomValidity('أدخل رابط صورة صالحا');box.reportValidity();return}
        box.setCustomValidity('');working[key]=box.value;
      };label.append(box);fields.append(label);
    }
   }catch{fields.textContent='تعذر تحميل محرر هذه الصفحة.'}
 }
 frame.onload=render;
 select.onchange=()=>{fields.textContent='جار تحميل المحتوى…';frame.src=select.value};
 dialog.append(title,select,fields,close,frame);dialog.onclose=()=>dialog.remove();document.body.append(dialog);dialog.showModal();select.onchange();
}
const participantButton=document.createElement('button');participantButton.className='outline';participantButton.textContent='صفحات المشاركين';participantButton.onclick=editParticipantPage;$('#save-content').before(participantButton);

function prepare(){
 const candidates=all('main .page h1,main .page h2,main .page h3,main .page p,main .page span,main .page strong,main .page small,main .page b,main .page em,main .page li');
 for(const el of candidates){if(el.closest('[data-no-edit]')||el.dataset.forumEdit||el.parentElement.closest('[data-forum-edit]'))continue;
 if(el.closest('#answer-wall,#answer-count,#connection,#wall-caption,#qr-wrap,#join-short,#current-mission,#stage-track,#emergency,.timer-block,.mission-limit,.gov-metrics,.work-row,.branch-stat,.branch-secondary,.future-orbit,.future-total,.future-focus>header>strong,.future-card>span,.future-card>b,.activity-footer,.agreement-rules,.paths-budget,.solution-cost,.solution-index,.solution-open,.solution-detail>aside,.reflection-count,.reflection-controls,.stage,.join-steps,.title-visual,[aria-hidden="true"]'))continue;
 if(el.closest('button')&&!el.closest('.solution-card'))continue;
 if(el.querySelector('svg,img,input,select,button,textarea,video,h1,h2,h3,p,span,strong,small,b,em,li')||!el.textContent.trim())continue;
 if(el.closest('#gov-detail')&&/^[\d,.%\s]+$/.test(el.textContent))continue;
 const key=stableKey(el);if(key)el.dataset.forumEdit=key;
 }
 for(const el of all('[data-forum-edit]')){const key=el.dataset.forumEdit;if(key.startsWith('data.governorates.all.')){el.removeAttribute('contenteditable');continue}if(!defaults.has(key))defaults.set(key,el.textContent);
 if(document.activeElement!==el){let value=own(working,key)?working[key]:key.startsWith('data.')?sourceValue(key):defaults.get(key);if(/^data\.governorates\.[^.]+\.(staff|transactions|community|field|proactive|selfService|appointments|whatsapp|qr)$/.test(key)&&value!==undefined&&Number.isFinite(numberValue(value)))value=numberValue(value).toLocaleString('en-US');if(value!==undefined&&el.textContent!==String(value))el.textContent=String(value)}
 if(editing){el.contentEditable='true';el.spellcheck=true;el.setAttribute('aria-label','نص قابل للتعديل');}else{el.removeAttribute('contenteditable');el.removeAttribute('aria-label')}
 }
 copyFields(false);imageFields(false);
}
function apply(){updateData(working);document.dispatchEvent(new Event('forum:content-applied'));prepare()}
function mode(active){editing=active;document.body.classList.toggle('forum-editing',active);$('#editor-toolbar').hidden=!active;$('#edit-content').disabled=active||!loaded;prepare()}
function headers(){return {Authorization:'Bearer '+token,Accept:'application/vnd.github+json','X-GitHub-Api-Version':'2022-11-28'}}
function decode(content){return new TextDecoder().decode(Uint8Array.from(atob(content.replace(/\s/g,'')),c=>c.charCodeAt(0)))}
function encode(content){return btoa(Array.from(new TextEncoder().encode(content),b=>String.fromCharCode(b)).join(''))}
async function remote(){const r=await fetch(endpoint+'?ref=main&t='+Date.now(),{headers:headers(),cache:'no-store'});if(!r.ok)throw Error('تعذر قراءة ملف المحتوى من GitHub');const meta=await r.json();return {sha:meta.sha,edits:clean(JSON.parse(decode(meta.content)).edits)}}
async function verify(candidate){const r=await fetch('https://api.github.com/repos/CustomerServices2040/spf-customer-services',{headers:{Authorization:'Bearer '+candidate,Accept:'application/vnd.github+json'}});if(!r.ok)throw Error('تعذر التحقق من حساب GitHub');const repo=await r.json();if(!repo.permissions?.push)throw Error('يلزم حساب يملك صلاحية تعديل مستودع المنصة');return candidate}
function login(){return new Promise((resolve,reject)=>{
 const dialog=document.createElement('dialog');dialog.className='forum-login';dialog.innerHTML='<form method="dialog"><button class="login-close" aria-label="إغلاق">×</button></form><span class="eyebrow">تعديل محتوى الملتقى</span><h2>الدخول عبر GitHub</h2><p>استخدم حسابًا مخوّلًا بتعديل المنصة. تبقى صلاحية الدخول في ذاكرة هذه الصفحة فقط.</p><button id="device-login" class="primary">الدخول عبر GitHub</button><div id="device-progress" role="status"></div><details><summary>الدخول برمز وصول مؤقت</summary><label for="forum-token">رمز بصلاحية Contents: Read and write</label><input id="forum-token" type="password" autocomplete="off"><button id="token-login" class="outline">تحقق وابدأ التحرير</button></details><p id="login-error" role="alert"></p>';
 document.body.appendChild(dialog);let closed=false,settled=false;dialog.addEventListener('close',()=>{closed=true;dialog.remove();if(!settled)reject(Error('تم إلغاء تسجيل الدخول'))});dialog.showModal();
 const success=value=>{if(closed)return;settled=true;dialog.close();resolve(value)};
 $('#token-login').onclick=async()=>{const button=$('#token-login');button.disabled=true;try{success(await verify($('#forum-token').value.trim()))}catch(e){if(!closed){$('#login-error').textContent=e.message;button.disabled=false}}};
 $('#device-login').onclick=async()=>{const button=$('#device-login');button.disabled=true;$('#login-error').textContent='';try{
 const r=await fetch(authProxy+'/device/code',{method:'POST',headers:{'Content-Type':'application/json'},body:'{}'});if(!r.ok)throw Error('تعذر بدء الدخول؛ يمكنك استخدام رمز وصول مؤقت');const flow=await r.json();if(closed)return;
 const url=new URL(flow.verification_uri);if(url.protocol!=='https:'||url.hostname!=='github.com')throw Error('رابط تسجيل الدخول غير صالح');
 $('#device-progress').innerHTML='<strong dir="ltr">'+esc(flow.user_code)+'</strong><a class="outline" target="_blank" rel="noopener" href="'+esc(url.href)+'">فتح GitHub وإدخال الرمز ↗</a><small>بانتظار الموافقة…</small>';
 let interval=Math.max(5,Number(flow.interval)||5)*1000;const end=Date.now()+(Number(flow.expires_in)||900)*1000;
 while(!closed&&Date.now()<end){await new Promise(r=>setTimeout(r,interval));if(closed)return;const response=await fetch(authProxy+'/oauth/access-token',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({device_code:flow.device_code})});const result=await response.json();if(closed)return;if(result.access_token){success(await verify(result.access_token));return}if(result.error==='slow_down')interval+=5000;else if(result.error&&result.error!=='authorization_pending')throw Error('لم تكتمل موافقة GitHub')}
 if(!closed)throw Error('انتهت مهلة الدخول؛ حاول مرة أخرى');
 }catch(e){if(!closed){$('#login-error').textContent=e.message;button.disabled=false}}};
})}
$('#edit-content').onclick=async()=>{if(busy)return;busy=true;$('#edit-content').disabled=true;try{if(!token)token=await login();const current=await remote();saved={...current.edits};baseline={...saved};working={...saved};apply();mode(true);notice('اضغط أي نص محدد لتعديله، ثم احفظ لنشره للجميع')}catch(e){token='';notice(e.message);$('#edit-content').disabled=!loaded}finally{busy=false}};
$('#cancel-content').onclick=()=>{if(busy)return;working={...saved};apply();mode(false);notice('تم إلغاء التعديلات غير المحفوظة')};
$('#save-content').onclick=async()=>{if(busy)return;busy=true;$('#save-content').disabled=true;$('#cancel-content').disabled=true;all('[contenteditable]').forEach(el=>el.contentEditable='false');try{
 const current=await remote(),next={...current.edits};for(const [key,value] of Object.entries(working)){if(value===baseline[key])continue;if(current.edits[key]!==baseline[key]&&current.edits[key]!==value)throw Error('عُدّل النص نفسه من جهاز آخر. ألغِ التعديل وافتح التحرير مجددًا لقراءة أحدث نسخة.');next[key]=value}
 const payload={version:1,updatedAt:new Date().toISOString(),edits:next};const r=await fetch(endpoint,{method:'PUT',headers:{...headers(),'Content-Type':'application/json'},body:JSON.stringify({branch:'main',sha:current.sha,message:'Update forum presentation content',content:encode(JSON.stringify(payload,null,2)+'\n')})});
 if(!r.ok)throw Error(r.status===409?'تغيّر الملف أثناء الحفظ. حاول الحفظ مجددًا.':'تعذر الحفظ إلى GitHub؛ تعديلاتك ما زالت متاحة لإعادة المحاولة.');saved=next;baseline={...next};working={...next};apply();mode(false);notice('حُفظت التعديلات في GitHub؛ تظهر للجميع بعد اكتمال النشر خلال دقائق.');
 }catch(e){notice(e.message)}finally{busy=false;$('#save-content').disabled=false;$('#cancel-content').disabled=false;prepare()}};
document.addEventListener('input',e=>{const el=e.target.closest('[data-forum-edit]');if(!editing||!el||busy)return;const key=el.dataset.forumEdit,value=el.textContent;
 if(key.startsWith('data.')&&typeof sourceValue(key)==='number'){const n=numberValue(value);if(!value.trim()||!Number.isFinite(n)||n<0||!Number.isInteger(n)||(key.endsWith('.staff')&&n<1)){el.dataset.invalid='true';$('#save-content').disabled=true;notice('أدخل عددًا صحيحًا موجبًا للموظفين، أو صفرًا فأكثر للأعمال');return}delete el.dataset.invalid}
 working[key]=value;$('#save-content').disabled=!!document.querySelector('[data-invalid]');
});
document.addEventListener('focusout',e=>{const el=e.target.closest?.('[data-forum-edit]');if(editing&&el?.dataset.forumEdit.startsWith('data.governorates.')&&!el.dataset.invalid){apply()}});
document.addEventListener('paste',e=>{if(!editing||!e.target.isContentEditable)return;e.preventDefault();const text=e.clipboardData.getData('text/plain');document.execCommand('insertText',false,text)});
window.addEventListener('beforeunload',e=>{if(editing&&JSON.stringify(working)!==JSON.stringify(saved)){e.preventDefault();e.returnValue=''}});
const observer=new MutationObserver(records=>{if(records.some(r=>r.type==='childList'&&[...r.addedNodes].some(n=>n.nodeType===1)))prepare()});observer.observe(document.body,{subtree:true,childList:true});
const ready=(async()=>{try{const r=await fetch('content-edits.json?v='+Date.now(),{cache:'no-store'});if(!r.ok)throw Error();saved=clean((await r.json()).edits);working={...saved};updateData(working);loaded=true;$('#edit-content').disabled=false}catch{notice('تعذر تحميل التعديلات المركزية؛ أعد فتح الصفحة قبل التحرير.')}prepare()})();
// Reuse the forum's verified, memory-only editor session for shared design writes.
window.BusolaPublishAppearance=async function(design,expectedSha){
 if(!token)token=await login();
 const url='https://api.github.com/repos/CustomerServices2040/spf-customer-services/contents/overrides/assets/appearance-shared.json';
 const response=await fetch(url+'?ref=main',{headers:headers(),cache:'no-store'});
 if(!response.ok){if(response.status===401)token='';throw Error('تعذر قراءة التصميم المركزي. حاول تسجيل الدخول مجددا.');}
 const current=await response.json();
 if(current.sha!==expectedSha)throw Error('تغير التصميم من جلسة أخرى. صدّر مسودتك ثم أعد تحميل الصفحة قبل الحفظ.');
 // Only the forum entry may change; preserve the latest Busola settings.
 const next=JSON.parse(decode(current.content));next.forum=design.forum;
 const result=await fetch(url,{method:'PUT',headers:{...headers(),'Content-Type':'application/json'},body:JSON.stringify({branch:'main',sha:current.sha,message:'Publish governorates forum shared design',content:encode(JSON.stringify(next,null,2)+'\n')})});
 if(!result.ok){if(result.status===401)token='';throw Error(result.status===409?'تغير التصميم أثناء الحفظ. أعد تحميل الصفحة بعد تصدير مسودتك.':'تعذر نشر التصميم. ما زالت مسودتك متاحة للمحاولة مجددا.');}
 return (await result.json()).content.sha;
};
window.ForumEditor={ready,prepare,setCouncilFields(id,fields){if(!editing||busy)throw Error('فعّل تحرير المحتوى أولًا');for(const [field,value] of Object.entries(fields))if(typeof value==='string'&&value.length<=12000)working['council.'+id+'.'+field]=value;},value:(k,v)=>own(working,k)?working[k]:v,get editing(){return editing}};
})();
