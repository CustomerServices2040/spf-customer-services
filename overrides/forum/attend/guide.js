'use strict';
const $ = id => document.getElementById(id);
const days = window.ForumProgramme;
const names = ['اليوم الأول','اليوم الثاني'];
const muscatDate = new Date().toLocaleDateString('en-CA',{timeZone:'Asia/Muscat'});
let day = muscatDate === '2026-12-17' ? 2 : 1;
let live = null, browsing = false;
const slotRows = n => [...days[n-1],{key:'end',title:'تقييم '+names[n-1],detail:'استمارة تقييم الملتقى'}];
const create = (tag,copy) => Object.assign(document.createElement(tag),{textContent:copy || ''});
const dialog = $('detail'), body = $('body');
function link(title,href) {
  const a=create('a',title);a.className='link';a.href=href;body.append(a);return a;
}
function forms() {
  openDetail('تقييم الملتقى');
  for(const n of [1,2]) link('تقييم '+names[n-1],'../evaluation/?day='+n);
}
function openDetail(title) {
  browsing=true; $('detail-title').textContent=title;body.replaceChildren();
  if(!dialog.open)dialog.showModal();
  updateBanner();
}
function video(src) {
  const el=create('video');el.controls=true;el.playsInline=true;el.preload='metadata';el.src=src;body.append(el);return el;
}
function council() {
  for(const r of window.ForumCouncilData.records){
    const d=create('details');d.append(create('summary',r.axis),create('strong',r.division),create('h3','التحدي'),create('p',r.desc),create('h3','الأثر'),create('p',r.impact),create('h3','الحل المقترح'),create('p',r.solution));body.append(d);
  }
}
function map() {
  const img=create('img');img.className='map';img.src='../assets/oman.png';img.alt='خريطة محافظات سلطنة عمان';
  const select=create('select');select.setAttribute('aria-label','اختر المحافظة');const data=window.FORUM_DATA.governorates;
  for(const [key,g] of Object.entries(data)){const option=create('option',g.name);option.value=key;select.append(option)}
  const result=create('p');result.setAttribute('aria-live','polite');function update(){result.textContent='الزيارات إلى المقر · '+Number(data[select.value].transactions).toLocaleString('ar-OM')}
  select.onchange=update;update();body.append(img,select,result);
}
function show(row) {
  openDetail(row.title);body.append(create('p',row.detail));
  switch(row.key) {
    case 'welcome':link('سجل حضورك',window.ARRIVAL_PARTICIPANT_URL);break;
    case 'pride':link('شارك بكلمة اعتزاز','../join.html?room='+encodeURIComponent(room)+'&wall=1');break;
    case 'simulation':body.append(create('p','ناقشوا ترتيب المهام مع أعضاء الطاولة، ثم يرسل ممثل واحد الخطة باسمها.'));link('فتح خطة الطاولة','../sabla/');break;
    case 'end':link('فتح التقييم','../evaluation/?day='+day);break;
    case 'planning':{
      const v=video('../media/planning.mp4');const picker=create('select');picker.setAttribute('aria-label','اختيار شريحة التخطيط');
      for(let i=0;i<16;i++){const o=create('option','الشريحة '+(i+1));o.value=i;picker.append(o)}
      picker.onchange=()=>{v.currentTime=12*Number(picker.value)};v.ontimeupdate=()=>picker.value=Math.min(15,Math.floor(v.currentTime/12));body.append(picker);link('تنزيل عرض التخطيط','../presentations/planning.pptx');break;
    }
    case 'support':{
      const frame=create('iframe');frame.title=row.title;frame.setAttribute('sandbox','allow-scripts');frame.allowFullscreen=true;frame.src='../presentations/institutional-support.html';body.append(frame);break;
    }
    case 'story':video('../media/service-story.mp4');break;
    case 'map':map();break;
    case 'future':link('استعرض التوجهات المستقبلية','future.html');break;
    case 'journey':body.append(create('p','يجمع الملتقى الإدارة العليا بقيادات المحافظات لتحويل التوجهات الاستراتيجية إلى أولويات عمل. نستشرف التحديات، ونوائم الأهداف مع واقع المحافظات، ونناقش الحلول والمبادرات.'));break;
    case 'consultation':case 'outcomes':case 'lab':body.append(create('h3','محاور المشورة'));council();break;
    default:if(row.slide){const img=create('img');img.src='../slides/'+String(row.slide).padStart(2,'0')+'.webp';img.alt=row.title;body.append(img)}
  }
}
function updateBanner() {
  const row=live && slotRows(live.day).find(r=>r.key===live.key);
  $('now').textContent=row?names[live.day-1]+' · '+row.title:offline?'تعذر الاتصال بالبث':'بانتظار بدء البث';
  const action = $('action');
  const target = row && ({
    welcome: ['سجل حضورك', window.ARRIVAL_PARTICIPANT_URL],
    simulation: ['فتح خطة الطاولة', '../sabla/'],
    end: ['تقييم اليوم', '../evaluation/?day='+live.day],
    pride: ['شارك في جدار الاعتزاز', '../join.html?room='+encodeURIComponent(room)+'&wall=1']
  })[row.key];
  action.hidden = !target;
  if(target){action.textContent=target[0];action.href=target[1]}
  $('follow').hidden=!row;$('follow').textContent=browsing?'العودة للفقرة الحالية':'فتح الفقرة الحالية';
}
function render() {
  document.querySelectorAll('[data-day]').forEach(b=>b.setAttribute('aria-pressed',String(+b.dataset.day===day)));
  $('rows').replaceChildren(...slotRows(day).map(row=>{
    const b=create('button');b.className='row';const t=create('bdi',row.time||'');t.dir='ltr';
    b.append(t,create('strong',row.title));if(live?.day===day && live.key===row.key){b.setAttribute('aria-current','step');b.append(create('small','الآن'))}
    b.onclick=()=>show(row);return b;
  }));
}
let room='4afd88e2-80f1-4f19-825b-b3cd5bd46a3e',offline=false;
async function poll() {
  try{
    const r=await fetch(window.ARRIVAL_SERVICE_ORIGIN+'/api/forum-programme',{cache:'no-store',signal:AbortSignal.timeout(12000)});
    if(!r.ok)throw Error();const v=await r.json();
    const next=v.live && [1,2].includes(v.day) && slotRows(v.day).some(row=>row.key===v.key)?v:null;
    if(next&&!browsing&&!dialog.open)day=next.day;
    if(next?.day!==live?.day||next?.key!==live?.key){live=next;render()}
    offline=false;
  }catch{offline=true;if(live){live=null;render()}}
  updateBanner();setTimeout(poll,7000);
}
$('intro').onclick=()=>{openDetail('فيديو الملتقى');video('../media/forum-intro.mp4')};
$('register').href=window.ARRIVAL_PARTICIPANT_URL;$('eval').onclick=forms;
$('follow').onclick=()=>{if(live){day=live.day;render();show(slotRows(day).find(r=>r.key===live.key));browsing=false}};
document.querySelectorAll('[data-day]').forEach(b=>b.onclick=()=>{day=+b.dataset.day;browsing=true;render();updateBanner()});
dialog.addEventListener('close',()=>body.replaceChildren());
fetch(window.ARRIVAL_SERVICE_ORIGIN+'/api/forum-room').then(r=>r.json()).then(v=>{if(v.id)room=v.id}).catch(()=>{});
render();poll();
