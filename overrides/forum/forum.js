(async()=>{'use strict';await window.ForumEditor.ready;const D=window.FORUM_DATA,$=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)],fmt=n=>Number(n).toLocaleString('en-US');
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const storage={get(k){try{return localStorage.getItem(k)}catch{return null}},set(k,v){try{localStorage.setItem(k,v)}catch{}},remove(k){try{localStorage.removeItem(k)}catch{}}};
// Public session identifier only; organizer credentials remain private.
const defaultRoom='4afd88e2-80f1-4f19-825b-b3cd5bd46a3e';
const params=new URLSearchParams(location.search);let room=params.get('room')||storage.get('spf-forum-organizer-wall')||defaultRoom,page='arrival-reception',gov='all',govTab='work',certPage=0,lastWall='',lastActivity='',clockSkew=0,localActivityView=null,localPath=0,reflectionIndex=0,hostSignature='',previousStage=-1,previousView='',suggestedView='scenario';
let live={state:{stage:0,view:'scenario',reveal:false,timerRemaining:300,timerRunning:false},answers:[],accepting:false};
const wallService='https://busola-arrival-e038.onrender.com';
let nativeWall=!params.has('room')||room===defaultRoom||params.get('wall')==='1';
const API=window.FORUM_API_BASE||'';let hostToken=room?sessionStorage.getItem('spf-host-'+room)||'':'';
if(room)storage.set('spf-forum-room',room);
// Store the most recent successfully retrieved public wall, per session.
const wallCacheKey=()=> 'spf-forum-wall-v1:'+room;
let wallSavedAt=0;
function restoreWall(){
  wallSavedAt=0;live.answers=[];
  if(nativeWall){
    try{
      const saved=JSON.parse(storage.get(wallCacheKey())||'null');
      if(saved && Array.isArray(saved.answers) && saved.answers.every(a=>typeof a.text==='string')){
        live.answers=saved.answers;wallSavedAt=Number(saved.at)||0;
      }
    }catch{}
  }
  lastWall='';drawWall();wallStatus(false);
}
function wallStatus(online){
  const total=Number($('#answer-count').textContent).toLocaleString('ar-OM-u-nu-arab');
  const label='عدد المشاركات · '+total;
  $('#wall-recap-status').textContent=online?label:wallSavedAt?label+' · آخر نتائج محفوظة':'جار تحميل النتائج…';
  $('#connection').textContent=online?(live.accepting?'متصل · تظهر الإجابات فور إرسالها':'الاستقبال متوقف · النتائج محفوظة ومتاحة'):(wallSavedAt?'عرض آخر نتائج محفوظة · جار التحديث':'جار الاتصال بالجدار…');
  window.ForumPrideLinks?.connected('wall',online||Boolean(wallSavedAt));
}
function toast(t){$('#toast').textContent=t;$('#toast').classList.add('show');setTimeout(()=>$('#toast').classList.remove('show'),3500)}
function setRoom(id,token=''){
 nativeWall=false;room=id;hostToken=token;restoreWall();storage.set('spf-forum-room',id);if(token)sessionStorage.setItem('spf-host-'+id,token);
 const url=new URL(location.href);url.searchParams.set('room',id);history.replaceState(null,'',url.pathname+url.search+location.hash);qr();drawSessionControls();
}
async function createSession(){
 const buttons=[$('#create-session'),$('#setup-live-room')].filter(Boolean);buttons.forEach(button=>button.disabled=true);$('#session-error').textContent='';
 try{const response=await fetch(API+'/api/rooms',{method:'POST'}),data=await response.json();if(!response.ok||!data.id||!data.token)throw Error(data.error||'تعذر بدء الجلسة');setRoom(data.id,data.token);await poll();toast('بدأت جلسة جديدة وظهر رمز المشاركة');}
 catch(error){$('#session-error').textContent=error.message||'تعذر بدء الجلسة';}
 finally{buttons.forEach(button=>button.disabled=false)}
}
async function hostSend(body){
 if(!room||!hostToken){$('#session-error').textContent='ابدأ جلسة جديدة أولًا';return}
 $('#session-error').textContent='';
 try{const response=await fetch(API+'/api/rooms/'+encodeURIComponent(room),{method:'POST',headers:{'Content-Type':'application/json','Authorization':'Bearer '+hostToken},body:JSON.stringify(body)}),data=await response.json();if(!response.ok)throw Error(data.error||'تعذر تنفيذ الأمر');await poll();}
 catch(error){$('#session-error').textContent=error.message||'تعذر تنفيذ الأمر'}
}
function activityCommand(command,value){return hostSend({action:'activity',command,...(value===undefined?{}:{value})})}
function drawSessionControls(){
 const ready=Boolean(room&&hostToken),state=live.state||{};$('#session-setup').hidden=ready;$('#session-controls').hidden=!ready;if(!ready)return;
 $('#session-id').textContent=room.slice(0,8);$('#session-connection').textContent=live.accepting?'استقبال الإجابات مفتوح':'استقبال الإجابات متوقف';
 $('#accept-answers').disabled=Boolean(live.accepting);$('#stop-answers').disabled=!live.accepting;
 $('#session-stages').innerHTML=stages.map((name,index)=>`<button class="${Number(state.stage)===index?'active':''}" data-session-stage="${index}">${index+1} · ${name}</button>`).join('');
 $$('[data-session-stage]').forEach(button=>button.onclick=()=>activityCommand('stage',Number(button.dataset.sessionStage)));
 $('#session-stage-name').textContent=stages[Number(state.stage)||0];$('#reveal-update').disabled=Boolean(state.reveal);$('#reveal-update').textContent=state.reveal?'تم إظهار التحديث':'إظهار التحديث على الشاشة';
}
const wallPages=new Set(['pride','pride-results','pride-links']);
function navigate(id){if(!$('#'+id)?.classList.contains('page'))return;page=id;$$('.page').forEach(el=>el.classList.toggle('active',el.id===id));$$('[data-page]').forEach(b=>{b.classList.toggle('active',b.dataset.page===id);b.setAttribute('aria-current',b.dataset.page===id?'page':'false')});window.scrollTo(0,0);window.ForumCloud.showResultsOnly(id==='pride-results');window.ForumPrideLinks?.active(id==='pride-links');if(wallPages.has(id))poll();}
const programme=window.createForumProgramme(navigate);
window.ForumPrideLinks?.bind(programme.openPage);
$$('[data-go]').forEach(b=>b.onclick=()=>programme.openPage(b.dataset.go));
async function full(wall=false){try{if(document.fullscreenElement){await document.exitFullscreen();document.body.classList.remove('wall-focus','presenting')}else{document.body.classList.toggle('wall-focus',wall);document.body.classList.add('presenting');await document.documentElement.requestFullscreen()}}catch{document.body.classList.toggle('wall-focus',wall);document.body.classList.add('presenting');toast('تم توسيع مساحة العرض. استخدم ملء الشاشة من المتصفح إذا لم يدعمه الجهاز.')}}
$('#fullscreen').onclick=()=>full();$('#wall-fullscreen').onclick=()=>full(true);document.addEventListener('fullscreenchange',()=>{if(!document.fullscreenElement)document.body.classList.remove('wall-focus','presenting')});document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!document.querySelector('dialog[open]'))document.body.classList.remove('wall-focus','presenting');if(e.target.isContentEditable||e.target.closest('dialog')||/INPUT|TEXTAREA|SELECT/.test(e.target.tagName)||e.altKey||e.ctrlKey||e.metaKey)return;if(!e.defaultPrevented&&!document.querySelector('dialog[open]')&&!e.target.closest('video,[role="slider"]')){
 if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();programme.step(e.key==='ArrowLeft'?1:-1)}
}if(e.key.toLowerCase()==='f')full(page==='pride')});
const geo={musandam:[69,7],buraimi:[25,25],dhahirah:[22,39],wusta:[24,66],dhofar:[22,86],north_batinah:[77,23],south_batinah:[81,33],muscat:[85,43],dakhiliyah:[35,49],north_sharqiyah:[79,56],south_sharqiyah:[81,70]};
const ids=Object.keys(D.governorates);$('#gov-nav').replaceChildren(...ids.map(id=>window.ForumFilms.governorateButton(id,id==='all'?'جميع المحافظات':D.governorates[id].name)));$('#map-pins').replaceChildren(...Object.entries(geo).map(([id,[x,y]])=>window.ForumFilms.pin(id,D.governorates[id].name,x,y)));
const workKeys=[['transactions','زيارة إلى المقر'],['whatsapp','واتساب (يناير–نوفمبر)'],['field','خدمة ميدانية'],['proactive','خدمة استباقية'],['selfService','خدمة ذاتية'],['community','نشاط مجتمعي']];
const population={'مسقط':612670,'ظفار':247723,'مسندم':36932,'البريمي':77161,'الداخلية':416156,'شمال الباطنة':615828,'جنوب الباطنة':384828,'جنوب الشرقية':254642,'شمال الشرقية':217200,'الظاهرة':182044,'الوسطى':27915};
function record(r,cert=false){return `<article class="achievement"><div class="award-year" dir="ltr">${esc(r.cycle||r.year)}<small>${cert?'سنة التكريم':'سنة الإنجاز'}</small></div><div>${gov==='all'?`<small>${esc(r.governorate||'غير محددة في المصدر')}</small>`:''}${cert?'':`<h3>أفضل منفذ لتقديم الخدمة</h3>`}<p>${esc(r.description)}</p>${r.image?`<img src="${esc(r.image)}" alt="${esc(r.description)}" loading="lazy">`:''}<footer>${esc(r.issuer)}</footer></div></article>`}
function drawGov(){const g=D.governorates[gov],a=D.achievements.filter(x=>gov==='all'||x.governorate===g.name),cert=D.recognitions.filter(x=>gov==='all'||x.governorate===g.name),total=workKeys.reduce((s,[k])=>s+g[k],0),practices=D.practices[gov]||[];
 $$('[data-gov]').forEach(b=>{b.classList.toggle('active',b.dataset.gov===gov);b.setAttribute('aria-pressed',String(b.dataset.gov===gov))});if(govTab==='achievements'&&!a.length||govTab==='certificates'&&!cert.length||govTab==='practices'&&!practices.length)govTab='work';
 let content='';
 if(govTab==='work'){const max=Math.max(...workKeys.map(([k])=>g[k])),daily=(total/g.staff/(11*22)).toFixed(1);content=`<div class="work-rows">${workKeys.map(([k,label])=>`<div class="work-row"><div><span>${label}</span><b dir="ltr">${editable("data.governorates."+gov+"."+k,fmt(g[k]))}</b></div><i><em style="width:${g[k]/max*100}%"></em></i></div>`).join('')}</div><section class="branch-insights" aria-label="مؤشرات الحجز والتقييم"><div class="branch-stat-grid"><article class="branch-stat appointments" data-stat-icon="calendar"><span>حجز موعد</span><strong dir="ltr">${editable("data.governorates."+gov+".appointments",fmt(g.appointments))}</strong></article><article class="branch-stat daily-feature" data-stat-icon="daily"><span>المعدل اليومي التقديري لكل موظف</span><strong dir="ltr">${daily}</strong></article><article class="branch-stat ratings" data-stat-icon="qr"><span>تقييم عبر QR</span><strong dir="ltr">${editable("data.governorates."+gov+".qr",fmt(g.qr))}</strong></article></div>${gov!=='all'?`<div class="branch-secondary"><span>العمانيون في المحافظة · أغسطس <bdi>2026</bdi> <bdi><strong>${fmt(population[g.name])}</strong></bdi></span></div>`:''}</section>${gov==='dakhiliyah'?`<details style="margin-top:18px"><summary>مقر دائرة الحماية الاجتماعية بمحافظة الداخلية</summary><p class="context-note">المساحة <bdi>632</bdi> متر مربع · الإيجار <bdi>2,214</bdi> ريال عُماني شهريًا · تكلفة التنفيذ <bdi>267,980</bdi> ريال عُماني</p><a class="text-button" target="_blank" rel="noopener" href="https://customerservices2040.github.io/spf-customer-services/legacy/reports/dakhiliyah-june-2026.html">تقرير الدائرة · يونيو 2026 ↗</a></details>`:''}`;}
 if(govTab==='achievements'){const paged=a.slice(certPage*3,certPage*3+3);content=paged.map(r=>record(r)).join('')+pager(a.length,3);}
 if(govTab==='certificates'){content='<div class="cert-list">'+cert.slice(certPage*3,certPage*3+3).map(r=>record(r,true)).join('')+'</div>'+pager(cert.length,3);}
 if(govTab==='practices')content=practices.map(x=>`<article class="achievement"><div><h3>${esc(x.title)}</h3><p>${esc(x.description)}</p></div></article>`).join('');
 $('#gov-detail').dataset.editScope='governorate.'+gov+'.'+govTab+'.'+certPage;$('#gov-detail').innerHTML=`<div class="gov-header"><div><small>${gov==='all'?'شبكة دوائر الحماية الاجتماعية':'دائرة الحماية الاجتماعية'}</small><h2>${gov==='all'?'جميع المحافظات':'محافظة '+g.name}</h2></div>${gov!=='all'?'<button class="outline" data-gov="all">العودة إلى الخريطة ↗</button>':'<small>يناير–نوفمبر 2026</small>'}</div><div class="gov-metrics"><div><span>إجمالي الأعمال المتاحة</span><strong dir="ltr">${fmt(total)}</strong><small>يناير–نوفمبر 2026</small></div><div><span>الكوادر البشرية</span><strong dir="ltr">${editable("data.governorates."+gov+".staff",fmt(g.staff))}</strong><small>موظفًا وموظفة</small></div><div><span>الإنجازات</span><strong dir="ltr">${a.length}</strong><small>أفضل منافذ الخدمة</small></div></div><div class="gov-tabs"><button class="${govTab==='work'?'active':''}" data-tab="work">أعمال الدائرة</button>${a.length?`<button class="${govTab==='achievements'?'active':''}" data-tab="achievements">الإنجازات <bdi>${a.length}</bdi></button>`:''}${cert.length?`<button class="${govTab==='certificates'?'active':''}" data-tab="certificates">الشهادات والدروع <bdi>${cert.length}</bdi></button>`:''}${practices.length?`<button data-tab="practices" class="${govTab==='practices'?'active':''}">الممارسات</button>`:''}</div><div class="gov-tab-content">${content}</div><div class="gov-bottom"><button class="text-button" id="prev-gov">→ المحافظة السابقة</button><span>${gov==='all'?'اختر المحافظة لبدء العرض':'حديث مدير الدائرة · دقيقتان إلى ثلاث'}</span><button class="text-button" id="next-gov">المحافظة التالية ←</button></div>`;
 $$('[data-tab]').forEach(b=>b.onclick=()=>{govTab=b.dataset.tab;certPage=0;drawGov()});$$('[data-gov]').forEach(b=>b.onclick=()=>{gov=b.dataset.gov;govTab='work';certPage=0;drawGov()});$$('[data-pager]').forEach(b=>b.onclick=()=>{certPage+=Number(b.dataset.pager);drawGov()});if(gov!=='all')$('#gov-detail .gov-header').append(window.ForumFilms.detailButton(gov,g.name));
 $('#prev-gov').onclick=()=>changeGov(-1);$('#next-gov').onclick=()=>changeGov(1);
}
function pager(n,size){return n<=size?'':`<div class="pagination"><button class="outline" data-pager="-1" ${certPage===0?'disabled':''}>→ السابق</button><span>${certPage+1} / ${Math.ceil(n/size)}</span><button class="outline" data-pager="1" ${(certPage+1)*size>=n?'disabled':''}>التالي ←</button></div>`}
function changeGov(delta){const at=ids.indexOf(gov);gov=ids[(at+delta+ids.length)%ids.length];certPage=0;govTab='work';drawGov()}drawGov();
const stages=['الاستعداد','التفاوض الأول','التكيف مع المستجد','تثبيت القرار','الاستخلاص'],minutes=[5,5,7,3,10];
const missions=[
 ['افهموا الموقف وتفويضاتكم','اقرؤوا السيناريو والحلول المتاحة، ثم افتحوا المغلفات وليقرأ كل مشارك تفويضه بصمت.','لا تسجّلوا قرارًا بعد؛ افهموا الصورة كاملة أولًا.'],
 ['تفاوضوا واختاروا حزمة أولية','وازنوا بين الحلول وتكلفتها التشغيلية، وتوصلوا إلى اختيار يوافق عليه جميع أعضاء الطاولة.','سجّلوا على الجهاز الحلول المختارة ونقاط كل حل، على ألا يتجاوز المجموع 100 نقطة.'],
 ['أعيدوا التوافق بعد المستجد','راجعوا اختياراتكم في ضوء التحديث العاجل، وعدّلوا الحزمة بالاتفاق الكامل.','حدّثوا الاختيارات والنقاط على الجهاز، واكتبوا كيف استجبتم للمستجد.'],
 ['ثبّتوا القرار النهائي','راجعوا المجموع وتأكدوا من موافقة الأعضاء السبعة قبل اعتماد إجابة الطاولة.','أرسلوا القرار النهائي من جهاز الطاولة: الحلول، مجموع النقاط، ومبرر الاختيار.'],
 ['استخلصوا الدروس وشاركوها','ناقشوا أثر التنسيق الداخلي وتكامل الأدوار، وما يمكن نقله من المحاكاة إلى العمل.','دوّنوا أهم درس أو ممارسة قابلة للتطبيق في العمل.']
];
function editable(key,text,tag='span',attrs=''){return `<${tag} data-forum-edit="${key}" ${attrs}>${esc(window.ForumEditor.value(key,text))}</${tag}>`}
function drawActivity(force=false){
 const s=live.state,stage=Math.max(0,Math.min(4,Number(s.stage)||0));const nextHost=JSON.stringify([stage,s.view,s.reveal,s.focusPath,s.emergency]);
 if(nextHost!==hostSignature){if(stage!==previousStage)suggestedView=['scenario','paths','paths','rules','reflection'][stage];else if(s.view!==previousView)suggestedView=s.view;previousStage=stage;previousView=s.view;localActivityView=null;localPath=0;hostSignature=nextHost}
 const view='scenario',focus=0;
 const sig=JSON.stringify([nextHost,view,focus,reflectionIndex]);if(!force&&sig===lastActivity)return;lastActivity=sig;
 const mission=missions[stage];
 $('#stage-label').textContent=stages[stage];
 $('#stage-track').innerHTML=stages.map((t,i)=>`<div class="stage ${i===stage?'active':i<stage?'complete':''}" ${i===stage?'aria-current="step"':''}><b>${i+1}</b><span>${t}</span><small><bdi>${minutes[i]}</bdi> دقائق</small></div>`).join('');
 $('#current-mission').innerHTML=`<div class="mission-number" aria-hidden="true">0${stage+1}</div><div class="mission-copy"><span class="mission-kicker">المطلوب الآن من كل طاولة</span>${editable('activity.mission.'+stage+'.title',mission[0],'h2')}${editable('activity.mission.'+stage+'.body',mission[1],'p')}</div><div class="mission-record"><span>ما يُسجّل على الجهاز</span>${editable('activity.mission.'+stage+'.record',mission[2],'strong')}</div>`;
 $$('[data-activity-view]').forEach(b=>{b.classList.toggle('active',b.dataset.activityView===view);b.setAttribute('aria-pressed',String(b.dataset.activityView===view))});$('#follow-host').hidden=!localActivityView;
 $('#emergency').hidden=!s.reveal;if(s.reveal)$('#emergency').innerHTML='<h2>تحديث عاجل من الإدارة العليا</h2><p>'+esc(s.emergency||'')+'</p>';
 let html='';
 if(view==='scenario')html=`<article class="scenario-board"><div class="scenario-heading"><span class="eyebrow">السيناريو</span>${editable('activity.scenario.title','خدمة جديدة… دون تنسيق مسبق','h2')}</div><div class="scenario-text">${editable('data.scenario',D.scenario,'p')}</div></article>`;
 if(view==='rules')html=`<div class="participation-grid"><article class="participation-steps"><span class="eyebrow">من النقاش إلى القرار</span><h2>كيف تعمل الطاولة؟</h2>${[['اقرؤوا','تعرّفوا إلى السيناريو ومسارات الحلول، وليقرأ كل مشارك تفويضه بصمت.'],['تفاوضوا','ناقشوا الأولويات واستمعوا إلى جميع الأعضاء، دون تعيين قائد مباشر.'],['دوّنوا وتحققوا','سجّلوا الحلول على جهاز الطاولة، واجمعوا نقاطها وتحققوا من موافقة الجميع.']].map((x,i)=>`<div><b>${i+1}</b><section>${editable('activity.ruleStep.'+i+'.title',x[0],'h3')}${editable('activity.ruleStep.'+i+'.body',x[1],'p')}</section></div>`).join('')}</article><div class="agreement-rules"><article><strong dir="ltr">100</strong><div><h3>نقطة كحد أقصى</h3><p>حفاظًا على استمرارية الخدمات الأساسية.</p></div></article><article><strong dir="ltr">7/7</strong><div><h3>إجماع كامل</h3><p>دون تصويت بالأغلبية أو انسحاب.</p></div></article><article><strong>معًا</strong><div><h3>دون قائد للطاولة</h3><p>الحوار والتفاوض مسؤولية الجميع.</p></div></article></div></div>`;
 if(view==='paths'){
  html=`<div class="paths-head"><div><h2>أيّ المسارات تختارون؟</h2><p>اضغط المسار لقراءة تفاصيله على الشاشة.</p></div><div class="paths-budget"><bdi>${D.paths.reduce((sum,p)=>sum+p.points,0)}</bdi> نقطة لكل الحلول <span>المتاح للطاولة <bdi>100</bdi></span></div></div><div class="solution-grid">${D.paths.map(p=>`<button class="solution-card" data-solution="${p.id}"><span class="solution-index">المسار ${p.id}</span>${editable('data.paths.'+(p.id-1)+'.title',p.title,'h3')}<div class="solution-cost"><strong dir="ltr">${p.points}</strong><span>نقطة جهد</span></div><span class="solution-open">قراءة التفاصيل ←</span></button>`).join('')}<div class="solution-reminder"><b>اختياركم جماعي</b><p>اختاروا ما يمكن تنفيذه ضمن السقف؛ لا يلزم اختيار كل المسارات.</p><strong>حوار · تفاوض · توافق</strong></div></div>`;
  if(focus){const p=D.paths.find(p=>p.id===focus);if(p)html=`<div class="solution-detail"><div><button class="outline" id="all-solutions">→ جميع المسارات</button><span class="eyebrow">المسار ${p.id} من ${D.paths.length}</span>${editable('data.paths.'+(p.id-1)+'.title',p.title,'h2')}${editable('data.paths.'+(p.id-1)+'.description',p.description,'p')}</div><aside><strong dir="ltr">${p.points}</strong><span>نقطة جهد</span><small>من سقف الطاولة: 100 نقطة</small></aside></div>`}
 }
 if(view==='reflection'){const i=Math.min(reflectionIndex,D.questions.length-1);html=`<div class="reflection-stage"><span class="eyebrow">نتعلّم من التجربة</span><div class="reflection-count"><b>${i+1}</b> / ${D.questions.length}</div>${editable('data.questions.'+i,D.questions[i],'h2')}<div class="reflection-controls"><button class="outline" data-reflection="-1" ${i===0?'disabled':''}>→ السابق</button><span>ناقشوا · شاركوا · استخلصوا</span><button class="primary" data-reflection="1" ${i===D.questions.length-1?'disabled':''}>التالي ←</button></div></div>`}
 $('#activity-content').innerHTML=html;
 $$('[data-solution]').forEach(b=>b.onclick=e=>{if(window.ForumEditor.editing)return;localActivityView='paths';localPath=Number(b.dataset.solution);drawActivity()});
 if($('#all-solutions'))$('#all-solutions').onclick=()=>{localActivityView='paths';localPath=0;drawActivity()};
 $$('[data-reflection]').forEach(b=>b.onclick=()=>{reflectionIndex+=Number(b.dataset.reflection);drawActivity()});
 window.ForumEditor.prepare();
}
$$('[data-activity-view]').forEach(b=>b.onclick=()=>{localActivityView=b.dataset.activityView;localPath=0;drawActivity()});
$('#follow-host').onclick=()=>{localActivityView=null;localPath=0;drawActivity()};
function clock(){const s=live.state;const sec=s.timerRunning?Math.max(0,Math.ceil((s.timerEnd-Date.now()-clockSkew)/1000)):s.timerRemaining;const value=String(Math.floor(sec/60)).padStart(2,'0')+':'+String(sec%60).padStart(2,'0');$('#public-timer').textContent=value;$('#public-timer').classList.toggle('countdown-ended',sec===0);$('#timer-state').textContent=sec===0?'انتهى وقت المرحلة':s.timerRunning?'الوقت يعمل الآن':'المؤقت متوقف';if($('#session-timer'))$('#session-timer').textContent=value}
function qr(){if(!room)return;const url=new URL('join.html',location.href);url.search='?room='+encodeURIComponent(room)+(nativeWall?'&wall=1':'');$('#qr-wrap').innerHTML='';if(nativeWall){const img=new Image(204,204);img.alt='رمز المشاركة في دروازة الاعتزاز';img.src=wallService+'/api/forum-pride/'+encodeURIComponent(room)+'/qr.svg';$('#qr-wrap').append(img)}else if(window.QRCode)new QRCode($('#qr-wrap'),{text:url.href,width:204,height:204,colorDark:'#213e34',colorLight:'#ffffff',correctLevel:QRCode.CorrectLevel.M});else $('#qr-wrap').textContent='استخدم رابط المشاركة أدناه';$('#join-link').href=url.href;$('#join-link').hidden=false;$('#join-short').textContent=url.host+url.pathname;}
function drawWall(){
 const answers=live.answers.filter(a=>!a.hidden);
 const signature=JSON.stringify(answers);
 $('#answer-count').textContent=answers.length;
 if(signature===lastWall)return;
 lastWall=signature;
 const visible=answers.map(a=>String(a.text||''));
 window.ForumCloud.update(visible);
 window.ForumPrideLinks?.wall(visible);
}
let polling=false;
async function poll(){
 if(!room||polling)return;
 polling=true;
 try{
  const id=room,native=nativeWall;
  const url=(native?wallService+'/api/forum-pride/':API+'/api/rooms/')+encodeURIComponent(id);
  const response=await fetch(url,{cache:'no-store'});
  if(!response.ok)throw Error();
  const data=await response.json();
  if(room!==id||native!==nativeWall)return;
  if(!Array.isArray(data.answers)||!data.answers.every(a=>a && typeof a.text==='string'))throw Error('Invalid wall response');
  live=native?{...live,...data,serverTime:Date.now()}:data;
  if(native){wallSavedAt=Date.now();storage.set(wallCacheKey(),JSON.stringify({answers:data.answers,at:wallSavedAt,revision:data.revision}));}
  clockSkew=live.serverTime-Date.now();drawWall();wallStatus(true);
  drawActivity();clock();drawSessionControls();
 }catch{
  wallStatus(false);
  if(!wallSavedAt){
    $('#wall-recap-status').textContent='تعذر تحديث النتائج · نعيد المحاولة تلقائيا';
    $('#connection').textContent='تعذر الاتصال · نعيد المحاولة تلقائيا';
  }
 }finally{polling=false}
}

$('#manage-session').onclick=()=>{drawSessionControls();const panel=$('#session-panel');if(panel.showModal)panel.showModal();else panel.setAttribute('open','')};
$('#setup-live-room').onclick=()=>document.getElementById('manage-all').click();$('#create-session').onclick=createSession;$('#new-session').onclick=createSession;
$('#accept-answers').onclick=()=>hostSend({action:'accepting',value:true});$('#stop-answers').onclick=()=>hostSend({action:'accepting',value:false});
$('#timer-start').onclick=()=>activityCommand('start');$('#timer-pause').onclick=()=>activityCommand('pause');$('#timer-restart').onclick=()=>activityCommand('restart');
$('#reveal-update').onclick=()=>activityCommand('reveal');$('#reset-activity').onclick=()=>activityCommand('reset');
document.addEventListener('forum:content-applied',()=>{drawGov();drawActivity(true)});qr();restoreWall();drawActivity();clock();drawSessionControls();window.ForumEditor.prepare();programme.start();poll();
async function syncOrganizerRoom(){
 if(params.has('room') || document.hidden)return;
 try{
   const r=await fetch(window.ARRIVAL_SERVICE_ORIGIN+'/api/forum-room',{cache:'no-store'});
   if(!r.ok)return;const {id}=await r.json();
   if(id){storage.set('spf-forum-organizer-wall',id);
    if(id!==room||!nativeWall){nativeWall=true;room=id;hostToken='';storage.set('spf-forum-room',id);restoreWall();qr();poll();}
  }
 }catch{}
}
syncOrganizerRoom();setInterval(syncOrganizerRoom,15000);setInterval(()=>{if(!document.hidden)poll()},2500);setInterval(clock,250);document.addEventListener('visibilitychange',()=>{if(!document.hidden)poll()});
})();

// Keep sticky navigation below the measured brand bar on every viewport.
(()=>{const header=document.querySelector('.site-header');if(!header)return;const sync=()=>document.documentElement.style.setProperty('--forum-header-height',Math.ceil(header.getBoundingClientRect().height+8)+'px');new ResizeObserver(sync).observe(header);sync()})();


// Keep organizer controls accessible without occupying the mobile presentation area.
(() => {
  const header = document.querySelector('.forum-masthead');
  const toggle = document.getElementById('forum-tools-toggle');
  if (!header || !toggle) return;
  toggle.hidden = false;
  header.classList.add('has-tools-menu');
  function setExpanded(open) {
    toggle.setAttribute('aria-expanded', String(open));
    header.classList.toggle('tools-expanded', open);
  }
  toggle.addEventListener('click', () => setExpanded(toggle.getAttribute('aria-expanded') !== 'true'));
  header.addEventListener('keydown', event => {
    if (event.key === 'Escape' && header.classList.contains('tools-expanded')) {
      setExpanded(false);
      toggle.focus();
    }
  });
  document.addEventListener('fullscreenchange', () => setExpanded(false));
})();
