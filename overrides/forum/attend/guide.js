'use strict';
const $ = id => document.getElementById(id);
const days = window.ForumProgramme;
const names = ['اليوم الأول','اليوم الثاني'];
const muscatDate = new Date().toLocaleDateString('en-CA',{timeZone:'Asia/Muscat'});
let day = muscatDate === '2026-12-17' ? 2 : 1;
let live = null, browsing = false, following = false, waiting = false, focusView = null;
let gates=null,room='4afd88e2-80f1-4f19-825b-b3cd5bd46a3e',offline=false;
const api=window.ARRIVAL_SERVICE_ORIGIN;
const wallUrl=()=>'../join.html?room='+encodeURIComponent(room)+'&wall=1';
const material = window.ForumMaterials;
const shared = window.ForumEditor;
const slotRows = n => window.forumDayRows(n).map(row => {
  const scope='text.programme.'+n+'.'+row.key+'.div:1/';
  return {...row,title:shared.value(scope+'h1:0',shared.copy('header',row.title)),
    detail:shared.value(scope+'p:0',shared.copy('header',row.detail||''))};
});
const create = (tag,copy) => Object.assign(document.createElement(tag),{textContent:copy || ''});
const dialog = $('detail'), body = $('body');
function link(title,href) {
  const a=create('a',title);a.className='link';a.href=href;body.append(a);return a;
}
function openDetail(title,sync=false) {
  dialog.classList.remove('on-air');waiting=false;following=sync;browsing=!sync;focusView=null;
  $('detail-title').textContent=title;body.replaceChildren();
  if(!dialog.open)dialog.showModal();
  dialog.scrollTop=0;updateBanner();
}
function video(src) {
  const el=create('video');el.controls=true;el.playsInline=true;el.preload='metadata';el.src=src;body.append(el);return el;
}
function chapterSelect(all=true){
  const select=create('select');select.setAttribute('aria-label','الطاولة');
  if(all)select.add(new Option('جميع الطاولات',''));
  for(const c of window.ForumCouncilData.chapters){
    if(c.key!=='all')select.add(new Option('الطاولة '+c.key+' · '+c.name,c.key));
  }
  return select;
}
function seatForm(){
  const form=create('form');form.id='join-seat';
  const seat=chapterSelect(false);seat.name='seat';
  const code=create('input');code.inputMode='numeric';code.maxLength=6;code.required=true;
  code.id='seat-code';code.autocomplete='off';code.placeholder='ــــــ';
  const label=create('label','رمز الطاولة من الميسر');label.htmlFor=code.id;
  const send=create('button','الدخول باسم الطاولة'),error=create('p');error.setAttribute('role','alert');
  const direct=create('a','فتح صفحة الطاولة المباشرة');
  direct.className='link';
  const setDirect=()=>{direct.href=api+'/council?seat='+seat.value};
  seat.addEventListener('change',setDirect);setDirect();
  form.append(create('h3','لممثل الطاولة'),seat,label,code,send,error,direct);body.append(form);
  form.onsubmit=async e=>{
    e.preventDefault();
    const pin=code.value.trim().replace(/[٠-٩]/g,c=>c.charCodeAt(0)-1632).replace(/[۰-۹]/g,c=>c.charCodeAt(0)-1776);
    if(!/^[0-9]{6}$/.test(pin)){error.textContent='أدخل الرمز المكون من ستة أرقام';return}
    const selected=seat.value;
    send.disabled=seat.disabled=code.disabled=true;
    error.textContent='جار التحقق من الرمز…';
    const endpoint=api+'/api/forum-council';
    async function submit(simple){
      const controller=new AbortController();
      const timer=setTimeout(()=>controller.abort(),simple?16000:10000);
      try{
        const res=await fetch(endpoint+(simple?'/join':''),{
          method:'POST',credentials:'omit',signal:controller.signal,
          headers:{'Content-Type':simple?'text/plain':'application/json'},
          body:simple?selected+':'+pin:JSON.stringify({action:'join',seat:selected,code:pin})
        });
        if(res.status>=500)throw Error('service');
        const data=await res.json();
        if(!res.ok){
          error.textContent=typeof data.detail==='string'?data.detail:'تعذر التحقق من الرمز. أعد فتح مجلس المشورة.';
          return null;
        }
        if(!/^[a-f0-9]{32}$/.test(data.id)||data.seat!==selected||!/^[a-f0-9]{64}$/.test(data.key))throw Error('response');
        return data;
      }finally{clearTimeout(timer)}
    }
    try{
      let data;
      try{data=await submit(false)}
      catch{
        if(!form.isConnected)return;
        error.textContent='تأخر الاتصال. جار إعادة المحاولة…';
        data=await submit(true);
      }
      if(!data||!form.isConnected)return;
      error.textContent='تم التحقق. جار فتح الطاولة…';
      const url=new URL('../',location.href);
      url.search=new URLSearchParams({day:'1',council:data.id,seat:selected});
      url.hash='cooperation~'+data.key;
      try{location.assign(url.href)}catch{error.textContent='تم التحقق من الرمز. افتح دليل المشارك في سفاري أو كروم للدخول إلى الطاولة.'}
    }catch(e){
      error.textContent=!navigator.onLine?'انقطع الإنترنت. تحقق من الشبكة وأعد المحاولة.':
        e.name==='AbortError'?'انتهت مهلة الاتصال. أعد المحاولة أو اطلب رابط الطاولة من الميسر.':
        'تعذر الاتصال من الدليل. افتح صفحة الطاولة المباشرة أدناه وأدخل الرمز نفسه.';
    }finally{send.disabled=seat.disabled=code.disabled=false}
  };
}
function council(withJoin=false) {
  if(withJoin){
    body.append(create('p','يمكن للجميع الاطلاع على المحاور. يتولى ممثل واحد إرسال ردود الطاولة.'));
    if(following){const b=create('button','الدخول باسم الطاولة');b.onclick=openCouncil;body.append(b)}
    else if(gates?.council!=='published')seatForm();
  }
  const select=chapterSelect(),list=create('div'),notice=create('small');
  body.append(create('h3','محاور المشورة'),select,notice,list);
  let published=null,focus={};
  function draw(){
    list.replaceChildren();
    for(const src of window.ForumCouncilData.records){
      if(select.value&&select.value!==src.chapter&&!src.sharedDivisions?.[select.value])continue;
      const r=Object.fromEntries(Object.entries(src).map(([key,v])=>[key,shared.value('council.'+src.id+'.'+key,v)]));
      const owner=select.value || (src.sharedDivisions ? Object.keys(src.sharedDivisions)[0] : src.chapter);
      if(select.value && src.sharedDivisions)r.division=src.sharedDivisions[select.value];
      const entry=published?.[owner]?.entries[src.id];
      if(entry)Object.assign(r,entry.changes);
      const d=create('details');d.dataset.topic=r.id;
      d.append(create('summary',r.axis),create('strong',r.division));
      const agreed=entry ? (r.innov || 'لم تسجل الطاولة حلا تطويريا لهذا المحور') : 'بانتظار اعتماد الحل التطويري';
      for(const [title,text] of [['التحدي',r.desc],['الأثر',r.impact],['مقترح المديرية',r.solution],
      ['مقترح التقسيم المعني',r.divAlt],[entry?'✓ ما تم الاتفاق عليه':'ما تم الاتفاق عليه',agreed],['المسؤول عن التنفيذ',r.owner],['مدة التنفيذ',r.duration],['مؤشر المتابعة',r.kpi]]){
        if(text)d.append(create('h3',title),create('p',text));
      }
      if(focus.topic===r.id){d.open=true;list.prepend(d)}else list.append(d);
    }
  }
  select.onchange=()=>{focus={};draw()};
  focusView=f=>{focus=f;select.value=/^[1-6]$/.test(f.seat)?f.seat:'';draw()};
  if(!following)draw();
  if(gates?.council==='published'||!gates)fetch(api+'/api/forum-council',{cache:'no-store'}).then(r=>r.json()).then(data=>{
    if(!data.published||!list.isConnected)return;
    published=data.tables;notice.textContent='النتائج المعتمدة';draw()
  }).catch(()=>{notice.textContent='تعذر جلب النتائج المعتمدة. المعروض هو محاور النقاش.'});
}
function openCouncil(){openDetail('مجلس المشورة');council(true)}
function map() {
  const img=create('img');img.className='map';img.src='../assets/oman.png';img.alt='خريطة محافظات سلطنة عمان';
  const select=create('select');select.setAttribute('aria-label','اختر المحافظة');const data=window.FORUM_DATA.governorates;
  for(const [key,g] of Object.entries(data))select.add(new Option(g.name,key));
  const result=create('div');result.setAttribute('aria-live','polite');
  function update(tab='work'){
    const key=select.value,g=data[key];result.replaceChildren();result.className='';
    const rows=tab==='practices'?window.FORUM_DATA.practices[key]:({achievements:window.FORUM_DATA.achievements,certificates:window.FORUM_DATA.recognitions})[tab]?.filter(r=>key==='all'||r.governorate===g.name);
    if(rows?.length){
      for(const r of rows)result.append(create('h3',r.title||r.governorate),create('p',r.description));
      return
    }
    result.className='facts';
    for(const [field,title] of Object.entries({transactions:'زيارة إلى المقر',whatsapp:'واتساب',field:'خدمة ميدانية',proactive:'خدمة استباقية',selfService:'خدمة ذاتية',community:'نشاط مجتمعي',appointments:'حجز موعد',staff:'موظف'})){
      const val=k=>shared.value('data.governorates.'+k+'.'+field,data[k][field]);
      const num=key==='all'?Object.keys(data).filter(k=>k!=='all').reduce((sum,k)=>sum+Number(String(val(k)).replace(/[,٬ ]/g,'').replace(/[٠-٩]/g,ch=>ch.charCodeAt(0)-1632)),0):val(key);
      const fact=create('p',title);fact.append(create('b',num.toLocaleString('ar-OM')));result.append(fact);
    }
  }
  select.onchange=()=>update();body.append(img,select,result);
  focusView=f=>{select.value=Object.hasOwn(data,f.gov)?f.gov:'all';update(f.tab)};if(!following)focusView({});
}
function embed(src,title,mode){
  const frame=create('iframe');frame.title=title;frame.allowFullscreen=true;
  let focus={};
  function apply(){
    if(!frame.isConnected)return;
    const doc=frame.contentDocument;
    if(mode==='future'&&focus.axis){
      const axis=doc?.querySelector('[data-axis="'+CSS.escape(focus.axis)+'"]');
      if(axis&&axis.getAttribute('aria-pressed')!=='true')axis.click();
    }else if((mode==='support'||mode==='policy')&&focus.slide){
      const current=parseInt(doc?.getElementById('count')?.textContent,10);
      const move=Number(focus.slide)-current;
      for(let i=0;i<Math.min(80,Math.abs(move));i++)doc.getElementById(move>0?'next':'prev')?.click();
    }
  }
  frame.onload=apply;frame.src=src;body.append(frame);focusView=f=>{focus=f;apply()};
}
async function readOverview() {
  const section=create('section');body.append(section);
  try {
    const response=await fetch('../index.html',{cache:'no-store'});
    if(!response.ok)throw Error();
    const source=new DOMParser().parseFromString(await response.text(),'text/html').querySelector('#overview');
    for(const el of source.querySelectorAll('h1,h2,h3,p,strong,li')){
      const fallback=shared.copy('overview',el.textContent.trim());
      const pieces=[];let node=el;
      const owner=el.closest('[data-edit-scope]')||source;
      while(node && node!==owner){
        if(node.id){pieces.unshift('#'+node.id);break}
        const siblings=[...node.parentElement.children].filter(n=>n.tagName===node.tagName&&!n.matches('[aria-hidden="true"],.card-symbol,.section-symbol,.mini-symbol,.future-symbol'));
        pieces.unshift(node.tagName.toLowerCase()+':'+siblings.indexOf(node));node=node.parentElement;
      }
      const text=shared.value(el.dataset.forumEdit||'text.'+(owner.dataset.editScope||owner.id)+'.'+pieces.join('/'),fallback);
      if(text && el.tagName!=='H1')section.append(create(['H2','H3'].includes(el.tagName)?'h3':'p',text));
    }
  }catch{section.append(create('p','تعذر تحميل الفكرة العامة. أعد فتح الفقرة للمحاولة.'))}
}
let activityAt=0;
function updateActivity(){
  const clock=$('remaining'),activity=gates?.activity;
  if(!clock)return;
  if(!activity||offline){clock.textContent='بانتظار الاتصال بالمؤقت';return}
  const seconds=Math.max(0,activity.seconds-(activity.running?Math.floor((Date.now()-activityAt)/1000):0));
  clock.textContent='الوقت المتبقي · '+Math.floor(seconds/60)+' دقيقة و'+(seconds%60)+' ثانية';
  $('urgent').hidden=!activity.reveal;
}
setInterval(updateActivity,1000);
function activity(){
  const clock=create('strong');clock.id='remaining';
  const urgent=create('p',window.Sabla?.emergency);urgent.id='urgent';urgent.hidden=true;
  body.append(clock,urgent,create('p',window.Sabla?.scenario),create('p','ناقشوا ترتيب المهام مع أعضاء الطاولة، ثم يرسل ممثل واحد الخطة باسمها.'));
  link('فتح خطة الطاولة','../sabla/');updateActivity();
}
function show(row,sync=false) {
  openDetail(row.title,sync);body.append(create('p',row.detail));
  const section = new URL('../',location.href);
  section.searchParams.set('day',day);section.searchParams.set('view','participant');
  section.hash = row.key==='end'?'day-evaluation':row.page||'slide-'+row.key;
  const focus=sync?live.focus||{}:{};
  if(focus.page==='arrival-reception')section.hash=focus.page;
  if(focus.page==='programme-slide')section.hash='slide-'+row.key;
  if(['screen-1','screen-4','practices'].includes(focus.page)){
    section.hash=focus.page;
    if(focus.page==='practices'){
      $('detail-title').textContent='الممارسات';
      body.replaceChildren();
      for(const [key,items] of Object.entries(window.FORUM_DATA.practices)){
        for(const item of items){
          const detail=create('details');detail.append(create('summary',(window.FORUM_DATA.governorates[key]?.name||'')+' · '+item.title),create('p',item.description));body.append(detail);
        }
      }
    }else{
      $('detail-title').textContent=focus.page==='screen-1'?'لقاء المديرين':'مدير دائرة الحماية الاجتماعية بمسقط';
      const img=create('img');img.src='../slides/0'+focus.page.slice(-1)+'.webp';img.alt=$('detail-title').textContent;body.replaceChildren(img);
    }
    if(!sync)link('عرض الصفحة',section.href);return;
  }
  if(focus.media==='forum-intro'){video('../'+material.intro.src)}
  if(focus.media&&Object.hasOwn(window.FORUM_DATA.governorates,focus.media)&&focus.media!=='all'){
    const id=focus.media;
    body.append(create('h3','فيديو محافظة '+window.FORUM_DATA.governorates[id].name));
    video('../'+shared.value('film.'+id,'media/'+id+'.mp4'));
  }
  switch(row.media || row.key) {
    case 'welcome':link('سجل حضورك',window.ARRIVAL_PARTICIPANT_URL);break;
    case 'pride':link('شارك بكلمة اعتزاز',wallUrl());break;
    case 'simulation':activity();break;
    case 'end':link('فتح التقييم','../evaluation/?day='+day);break;
    case 'planning':{
      const v=video('../'+material.planning.src);const picker=create('select');picker.setAttribute('aria-label','اختيار شريحة التخطيط');
      let slide=1;
      function syncSlide(){if(v.readyState&&Number.isFinite(v.duration))v.currentTime=Math.min(v.duration-0.1,(slide-1)*material.planning.slideSeconds)}
      focusView=f=>{slide=Number(f.slide)||1;syncSlide()};
      v.onloadedmetadata=()=>{if(sync)syncSlide();const count=Math.ceil(v.duration/material.planning.slideSeconds);picker.replaceChildren();for(let i=0;i<count;i++){const o=create('option','الشريحة '+(i+1));o.value=i;picker.append(o)}}
      picker.onchange=()=>{v.currentTime=material.planning.slideSeconds*Number(picker.value)};v.ontimeupdate=()=>picker.value=Math.min(picker.length-1,Math.floor(v.currentTime/material.planning.slideSeconds));body.append(picker);link('تنزيل عرض التخطيط','../'+material.planning.file);break;
    }
    case 'policy':case 'support':{
      embed('../'+material[row.key].src,row.title,row.key);break;
    }
    case 'story':video('../'+material.story.src);break;
    case 'map':map();break;
    case 'future':if(sync)embed('future.html',row.title,'future');link('استعرض التوجهات المستقبلية','future.html');break;
    case 'journey':readOverview();break;
    case 'consultation':case 'outcomes':case 'lab':council(row.key==='consultation');break;
    default:if(row.slide){const img=create('img');img.src='../slides/'+String(row.slide).padStart(2,'0')+'.webp';img.alt=row.title;body.append(img)}
  }
  if(sync)focusView?.(live.focus||{});
  if(!sync)link('عرض الصفحة',section.href);
}
function updateBanner() {
  const row=live && slotRows(live.day).find(r=>r.key===live.key);
  const message=offline?'جار إعادة الاتصال بالبث':row?names[live.day-1]+' · '+row.title:offline?'جار إعادة الاتصال بالبث':waiting?'ستفتح الفقرة تلقائيا عند بدء العرض':gates?'بانتظار بدء البث':'جار التحقق من البث…';
  if($('now').textContent!==message)$('now').textContent=message;
  $('wait-live').hidden=!!row;
  $('wait-live').textContent=waiting?'إلغاء الانتظار':'المتابعة عند البدء';
  $('wait-live').setAttribute('aria-pressed',String(waiting));
  document.querySelector('.broadcast').dataset.state = row ? 'live' : 'idle';
  const action = $('action');
  const target = row && ({
    welcome: ['سجل حضورك', window.ARRIVAL_PARTICIPANT_URL],
    simulation: ['فتح خطة الطاولة', '../sabla/'],
    end: ['تقييم اليوم', '../evaluation/?day='+live.day],
    pride: ['شارك في جدار الاعتزاز', wallUrl()]
  })[row.key];
  action.hidden = !target;
  if(target){action.textContent=target[0];action.href=target[1]}
  $('follow').hidden=!row;$('follow').textContent=browsing?'العودة لمتابعة الميسر':'متابعة الميسر';
  $('tracking').hidden=!following;
  $('tracking').textContent=offline?'انقطع الاتصال · جار إعادة المحاولة':row?'متابعة مباشرة · '+names[live.day-1]:'توقف البث · بانتظار الميسر';
}
const programmeIcons = {
  welcome: 'badge', address: 'mic', pride: 'chat', map: 'map', support: 'table',
  journey: 'compass', simulation: 'table', coffee: 'coffee', consultation: 'chat',
  prayer: 'moon', lab: 'light', planning: 'compass', harvest: 'leaf', lunch: 'lunch',
  direction: 'compass', future: 'compass', policy: 'book', outcomes: 'book',
  honours: 'star', closing: 'flag', story: 'film', recap: 'book', end: 'flag'
};
function icon(name, className = 'icon') {
  const ns = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(ns, 'svg');
  svg.setAttribute('class', className);
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('focusable', 'false');
  const use = document.createElementNS(ns, 'use');
  use.setAttribute('href', 'symbols.svg#' + name);
  svg.append(use);
  return svg;
}
function render() {
  document.querySelectorAll('[data-day]').forEach(b=>b.setAttribute('aria-pressed',String(+b.dataset.day===day)));
  $('rows').replaceChildren(...slotRows(day).map(row => {
    const button = create('button');
    button.className = 'row';
    const marker = create('span');
    marker.className = 'row-marker';
    marker.append(icon(programmeIcons[row.key] || 'calendar'));
    button.append(marker, create('strong', row.title));
    if (live?.day === day && live.key === row.key) {
      button.setAttribute('aria-current', 'step');
      button.append(create('small', 'الآن'));
    }
    if (row.time) {
      const time = create('bdi', row.time);
      time.dir = 'ltr';
      button.append(time);
    }
    button.append(icon('chevron', 'row-end'));
    button.onclick = () => show(row);
    return button;
  }));
}
function updateGates(data){
  gates=data;activityAt=Date.now();updateActivity();
  if(data?.room)room=data.room;
  $('wall').href=wallUrl();
  function status(id,open,yes='متاح الآن',no='بانتظار الفتح'){
    const el=$(id);el.dataset.open=String(!!open&&!!data);
    el.querySelector('small').textContent=data?(open?yes:no):'تحقق عند الفتح';
  }
  status('register',data?.arrival);status('wall',data?.pride);
  status('plan',data?.initial||data?.final,data?.final?'الخطة النهائية':'الخطة الأولية','استعراض المهام');
  status('council',data?.council==='open','استقبال الردود',data?.council==='published'?'نتائج معتمدة':'عرض المحاور');
  for(const d of [1,2])status('eval'+d,data?.days?.includes(d));
}
function accept(v){
    const next=v.live && [1,2].includes(v.day) && slotRows(v.day).some(row=>row.key===v.key)?v:null;
    const changed=next?.day!==live?.day||next?.key!==live?.key;
    const focusChanged=JSON.stringify(next?.focus)!==JSON.stringify(live?.focus);
    const surfaceChanged=next?.focus?.page!==live?.focus?.page||next?.focus?.media!==live?.focus?.media;
    const roomChanged=gates?.room!==v.gates?.room;
    offline=false;
    if(JSON.stringify(gates)!==JSON.stringify(v.gates))updateGates(v.gates);
    live=next;
    if(next&&(following||!browsing))day=next.day;
    if(changed)render();
    if(waiting&&live&&!dialog.open)follow();
    else if(following&&dialog.open&&live){
      if(changed||surfaceChanged||(roomChanged&&live.key==='pride'))follow();
      else if(focusChanged)focusView?.(live.focus||{});
    }

  updateBanner();
}
const endpoint=api+'/api/forum-programme';
let source,watchdog,reconnect,timer,request,receiving=false;
function stop(){
  clearTimeout(watchdog);clearTimeout(reconnect);clearTimeout(timer);
  source?.close();source=null;receiving=false;
  request?.abort();request=null;
}
async function poll(){
  if(document.hidden||receiving||request)return;
  const current=request=new AbortController();
  const deadline=setTimeout(()=>current.abort(),4500);
  try{
    const response=await fetch(endpoint,{cache:'no-store',signal:current.signal});
    if(!response.ok)throw Error();
    const v=await response.json();
    if(request===current)accept(v);
  }catch{if(request===current){offline=true;updateBanner()}}
  finally{
    clearTimeout(deadline);
    if(request===current){
      request=null;
      timer=setTimeout(poll,(following||waiting?850:2700)+Math.random()*200);
    }
  }
}
function connect(){
  if(document.hidden||source)return;
  if(!window.EventSource){poll();return}
  function fallback(){
    clearTimeout(watchdog);source?.close();source=null;receiving=false;
    clearTimeout(timer);poll();
    reconnect=setTimeout(connect,9000+Math.random()*2000);
  }
  try{source=new EventSource(endpoint+'?stream=1')}catch{fallback();return}
  const active=source;
  watchdog=setTimeout(fallback,3000);
  source.onerror=()=>{if(active===source)fallback()};
  source.onmessage=e=>{
    if(active!==source)return;
    clearTimeout(watchdog);
    watchdog=setTimeout(fallback,11000);
    let data;
    try{data=JSON.parse(e.data)}catch{fallback();return}
    receiving=true;clearTimeout(timer);request?.abort();request=null;accept(data);
  };
}
function resume(){stop();if(!document.hidden){connect();timer=setTimeout(poll,450)}}
function follow(){
  if(!live)return;
  day=live.day;render();
  const row=slotRows(day).find(r=>r.key===live.key);
  const f=live.focus||{};
  if(f.media||!f.page){
    show(row,true);
    body.querySelectorAll('a').forEach(a=>{a.target='_blank';a.rel='noopener'});
    return;
  }
  const hash=f.page==='programme-slide'?'slide-'+row.key:f.page==='evaluation'?'day-evaluation':f.page;
  const url=new URL('../index.html',location.href);
  url.search=new URLSearchParams({day,view:'participant',follow:'1'});url.hash=hash;
  let frame=$('live-page');
  if(!frame||frame.dataset.day!==String(day)){
    openDetail(row.title,true);
    frame=create('iframe');frame.id='live-page';frame.dataset.day=day;
    frame.src=url.href;body.append(frame);
    frame.onload=()=>{
      if(!frame.isConnected)return;
      frame.contentWindow.addEventListener('hashchange',()=>{if(frame.isConnected)focusView?.(live?.focus||{})});
      focusView?.(live?.focus||{});
    };
  }else{
    body.querySelector('.live-actions')?.remove();
    if(frame.dataset.hash!==hash){
      frame.contentDocument?.querySelectorAll('dialog[open]').forEach(d=>d.close());
      if(frame.contentWindow.location.pathname===url.pathname)frame.contentWindow.location.replace(url.href);
      else frame.src=url.href;
    }
  }
  frame.dataset.hash=hash;frame.title=row.title;
  dialog.classList.add('on-air');dialog.scrollTop=0;
  $('detail-title').textContent=f.page==='practices'?'الممارسات':row.title;
  const actions=create('div');actions.className='live-actions';
  updateBanner();
  if(!$('action').hidden){
    const a=create('a',$('action').textContent);a.href=$('action').href;a.target='_blank';a.rel='noopener';actions.append(a);
  }
  if(row.key==='consultation'){
    const join=create('a','الدخول باسم الطاولة');join.href='?council=1';join.target='_blank';join.rel='noopener';actions.append(join);
  }
  if(actions.childElementCount)body.prepend(actions);
  focusView=state=>{
    const doc=frame.contentDocument;
    if(!doc||doc.location.hash!==url.hash)return;
    function choose(group,attr,value){
      if(!value)return;
      const el=doc.querySelector(group+' [data-'+attr+'="'+CSS.escape(value)+'"]');
      if(el&&!el.matches('[aria-pressed=true],[aria-current=true],.active'))el.click();
    }
    if(state.page==='map'){choose('#gov-nav','gov',state.gov);choose('#gov-detail','tab',state.tab)}
    if(state.page==='future')choose('#future','axis',state.axis);
    if(state.page==='cooperation'){
      choose('#cc-table-nav','cc-chapter',state.seat);choose('#cc-chapter-items','cc-open',state.topic);
    }
    if(state.page==='cooperation-results')choose('.lab-tables','table',state.seat);
  };
  focusView(f);
}
$('intro').onclick=()=>{openDetail('فيديو الملتقى');video('../'+material.intro.src)};
$('register').href=window.ARRIVAL_PARTICIPANT_URL;$('council').onclick=openCouncil;
$('follow').onclick=follow;
$('wait-live').onclick=()=>{waiting=!waiting;updateBanner()};
document.querySelectorAll('[data-day]').forEach(b=>b.onclick=()=>{day=+b.dataset.day;waiting=false;browsing=true;render();updateBanner()});
dialog.addEventListener('close',()=>{dialog.classList.remove('on-air');following=false;focusView=null;body.replaceChildren();updateBanner()});
document.addEventListener('visibilitychange',resume);addEventListener('online',resume);addEventListener('pagehide',stop);addEventListener('pageshow',e=>{if(e.persisted)resume()});
render();shared.ready.then(()=>{render();updateBanner()});resume();
if(new URLSearchParams(location.search).get('council')==='1')openCouncil();
