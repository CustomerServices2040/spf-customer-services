'use strict';
const $ = id => document.getElementById(id);
const days = window.ForumProgramme;
const names = ['اليوم الأول','اليوم الثاني'];
const muscatDate = new Date().toLocaleDateString('en-CA',{timeZone:'Asia/Muscat'});
let day = muscatDate === '2026-12-17' ? 2 : 1;
let live = null, browsing = false;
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
  for(const src of window.ForumCouncilData.records){
    const r=Object.fromEntries(Object.entries(src).map(([key,v])=>[key,shared.value('council.'+src.id+'.'+key,v)]));
    const d=create('details');d.append(create('summary',r.axis),create('strong',r.division),create('h3','التحدي'),create('p',r.desc),create('h3','الأثر'),create('p',r.impact),create('h3','الحل المقترح'),create('p',r.solution));const agreed=shared.value('outcomes.'+r.id+'.agreement','');
    if(agreed)d.append(create('h3','ما تم الاتفاق عليه'),create('p',agreed));
    body.append(d);
  }
}
function map() {
  const img=create('img');img.className='map';img.src='../assets/oman.png';img.alt='خريطة محافظات سلطنة عمان';
  const select=create('select');select.setAttribute('aria-label','اختر المحافظة');const data=window.FORUM_DATA.governorates;
  for(const [key,g] of Object.entries(data)){const option=create('option',g.name);option.value=key;select.append(option)}
  const visits=key=>Number(String(shared.value('data.governorates.'+key+'.transactions',data[key].transactions)).replace(/[,٬ ]/g,'').replace(/[٠-٩]/g,ch=>ch.charCodeAt(0)-1632));
  const result=create('p');result.setAttribute('aria-live','polite');function update(){result.textContent='الزيارات إلى المقر · '+(select.value==='all'?Object.keys(data).filter(k=>k!=='all').reduce((sum,k)=>sum+visits(k),0):visits(select.value)).toLocaleString('ar-OM')}
  select.onchange=update;update();body.append(img,select,result);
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
function show(row) {
  openDetail(row.title);body.append(create('p',row.detail));
  const section = new URL('../',location.href);
  section.searchParams.set('day',day);section.searchParams.set('view','participant');
  section.hash = row.key==='end'?'day-evaluation':row.page||'slide-'+row.key;
  switch(row.media || row.key) {
    case 'welcome':link('سجل حضورك',window.ARRIVAL_PARTICIPANT_URL);break;
    case 'pride':link('شارك بكلمة اعتزاز','../join.html?room='+encodeURIComponent(room)+'&wall=1');break;
    case 'simulation':body.append(create('p','ناقشوا ترتيب المهام مع أعضاء الطاولة، ثم يرسل ممثل واحد الخطة باسمها.'));link('فتح خطة الطاولة','../sabla/');break;
    case 'end':link('فتح التقييم','../evaluation/?day='+day);break;
    case 'planning':{
      const v=video('../'+material.planning.src);const picker=create('select');picker.setAttribute('aria-label','اختيار شريحة التخطيط');
      v.onloadedmetadata=()=>{const count=Math.ceil(v.duration/material.planning.slideSeconds);picker.replaceChildren();for(let i=0;i<count;i++){const o=create('option','الشريحة '+(i+1));o.value=i;picker.append(o)}}
      picker.onchange=()=>{v.currentTime=material.planning.slideSeconds*Number(picker.value)};v.ontimeupdate=()=>picker.value=Math.min(picker.length-1,Math.floor(v.currentTime/material.planning.slideSeconds));body.append(picker);link('تنزيل عرض التخطيط','../'+material.planning.file);break;
    }
    case 'support':{
      const frame=create('iframe');frame.title=row.title;frame.setAttribute('sandbox','allow-scripts');frame.allowFullscreen=true;frame.src='../'+material.support.src;body.append(frame);break;
    }
    case 'story':video('../'+material.story.src);break;
    case 'map':map();break;
    case 'future':link('استعرض التوجهات المستقبلية','future.html');break;
    case 'journey':readOverview();break;
    case 'consultation':case 'outcomes':case 'lab':body.append(create('h3','محاور المشورة'));council();break;
    default:if(row.slide){const img=create('img');img.src='../slides/'+String(row.slide).padStart(2,'0')+'.webp';img.alt=row.title;body.append(img)}
  }
  link('عرض الصفحة كما تظهر في الملتقى',section.href);
}
function updateBanner() {
  const row=live && slotRows(live.day).find(r=>r.key===live.key);
  $('now').textContent=row?names[live.day-1]+' · '+row.title:offline?'تعذر الاتصال بالبث':'بانتظار بدء البث';
  document.querySelector('.broadcast').dataset.state = row ? 'live' : 'idle';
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
$('intro').onclick=()=>{openDetail('فيديو الملتقى');video('../'+material.intro.src)};
$('register').href=window.ARRIVAL_PARTICIPANT_URL;$('eval').onclick=forms;
$('follow').onclick=()=>{if(live){day=live.day;render();show(slotRows(day).find(r=>r.key===live.key));browsing=false}};
document.querySelectorAll('[data-day]').forEach(b=>b.onclick=()=>{day=+b.dataset.day;browsing=true;render();updateBanner()});
dialog.addEventListener('close',()=>body.replaceChildren());
fetch(window.ARRIVAL_SERVICE_ORIGIN+'/api/forum-room').then(r=>r.json()).then(v=>{if(v.id)room=v.id}).catch(()=>{});
render();shared.ready.then(()=>{render();updateBanner()});poll();
