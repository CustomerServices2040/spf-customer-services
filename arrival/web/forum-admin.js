'use strict';
(()=>{const $=id=>document.getElementById(id),names=['التوجيه','التخطيط الأولي','المتغير المفاجئ','الاعتماد','الاستخلاص'];let csrf='',data=null;
async function api(path,body){const r=await fetch(path,{method:body===undefined?'GET':'POST',credentials:'same-origin',headers:{'Content-Type':'application/json','X-CSRF-Token':csrf},body:body===undefined?undefined:JSON.stringify(body),cache:'no-store'});const j=await r.json();if(!r.ok)throw Error(j.detail||'تعذر إتمام الطلب');return j}
const node=(t,s)=>{const n=document.createElement(t);n.textContent=s;return n};
function render(){const open=new Set([...document.querySelectorAll('#plans details[open]')].map(x=>x.dataset.key));const d=data,s=d.state;$('controls').hidden=false;$('login').hidden=true;$('state').textContent=names[s.stage]+' · '+s.finalCount+' / 6 خطط نهائية';$('stages').replaceChildren(...names.map((n,i)=>{const b=node('button',n);b.type='button';b.disabled=i<s.stage||i>=2&&!s.reveal;b.onclick=()=>command({action:'stage',stage:i});return b}));$('codes').replaceChildren(...d.tables.map(t=>{const n=node('article',t.name);n.append(node('bdi',t.code));return n}));$('plans').replaceChildren(...d.plans.map(p=>{const a=node('article',''),title=node('h3',p.table+' · '+(p.phase==='initial'?'أولية':'نهائية'));const info=node('p',p.facts.critical+'/8 أعمال أساسية · '+p.facts.used+' خانات · '+(p.decision==='ready'?'جاهز':'تصعيد'));const detail=node('details','');detail.dataset.key=p.table+':'+p.phase;detail.open=open.has(detail.dataset.key);detail.append(node('summary','عرض الخطة كاملة'),node('pre',p.matrix.map((row,i)=>'الفترة '+(i+1)+' : '+row.join(' / ')).join('\n')+'\nالمسؤولون: '+p.owners+'\nالمؤجل: '+p.deferred+'\nالمخاطر والشروط: '+p.risks+'\nالتكيف: '+p.adaptation));a.append(title,info,detail);return a}));}
let roomId=null;
async function refreshRoom(){
 const room=await api('/api/forum-room');roomId=room.id;
 $('room-commands').hidden=!roomId;
 if(roomId)$('audience-room').href='https://customerservices2040.github.io/spf-customer-services/legacy/forum/?room='+encodeURIComponent(roomId)+'#pride';
}
$('room-tools').addEventListener('click',async e=>{
 const b=e.target.closest('button');if(!b)return;
 const start=b.id==='start-room',cmd=b.dataset.room;
 if((start&&roomId||cmd==='reset'||cmd==='reveal')&&!confirm('تأكيد '+b.textContent+'؟'))return;
 b.disabled=true;
 try{
   if(start)await api('/api/admin/forum-room/start',{previous:roomId});
   else await api('/api/admin/forum-room/control',{id:roomId,command:cmd,stage:$('room-stage').selectedIndex});
   await refreshRoom();$('room-status').textContent=start?'بدأت جلسة المشاركة':'تم تنفيذ الأمر';
 }catch(err){$('room-status').textContent=err.message}finally{b.disabled=false}
});
async function refresh(){data=await api('/api/admin/sabla');render();await refreshRoom()}
async function command(b){try{await api('/api/admin/sabla',b);await refresh();$('notice').textContent='تم تحديث حالة النشاط'}catch(e){$('notice').textContent=e.message}}
$('login').onsubmit=async e=>{e.preventDefault();try{const f=Object.fromEntries(new FormData(e.target)),d=await api('/api/login',f);e.target.reset();if(d.role==='reception'){location.replace('/admin');return}if(d.role!=='organizer')throw Error('يتطلب حساب المنظم');csrf=d.csrf;await refresh()}catch(e){$('notice').textContent=e.message}};
document.querySelectorAll('[data-command]').forEach(b=>b.onclick=()=>{if(b.dataset.command!=='reveal'||confirm('إعلان المتغير لجميع الطاولات؟'))command({action:b.dataset.command})});
(async()=>{try{const d=await api('/api/admin/session');if(d.role==='reception'){location.replace('/admin');return}if(d.role!=='organizer')throw Error();csrf=d.csrf;await refresh()}catch{$('login').hidden=false}})();
setInterval(()=>{if(csrf&&!document.hidden)refresh().catch(e=>$('notice').textContent=e.message)},5000);
})();