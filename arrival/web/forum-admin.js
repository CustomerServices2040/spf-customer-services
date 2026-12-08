'use strict';
(() => {
  const $=id=>document.getElementById(id);
  let csrf='',role='',data=null,arrival=false,room=null,days=[],busy=false,epoch=0;
  function node(tag,text){const n=document.createElement(tag);n.textContent=text;return n}
  async function api(path,body){
    const r=await fetch(path,{method:body===undefined?'GET':'POST',credentials:'same-origin',cache:'no-store',headers:{'Content-Type':'application/json','X-CSRF-Token':csrf},body:body===undefined?undefined:JSON.stringify(body)});
    const j=await r.json();if(!r.ok){const err=Error(j.detail||'تعذر إتمام الطلب');err.status=r.status;throw err}return j;
  }
  function signedOut(){
    epoch++;csrf='';data=null;room=null;$('controls').hidden=$('logout').hidden=true;$('login').hidden=false;
    $('plans').replaceChildren();
  }
  function gate(id,open,description){
    $(id).textContent=(open?'إغلاق ':'فتح ')+description;$(id).dataset.open=String(open);
  }
  function render(){
    const s=data.state;
    $('controls').hidden=$('logout').hidden=false;$('login').hidden=true;
    $('roster').hidden=$('feedback-export').hidden=role!=='organizer';
    $('arrival-state').textContent=arrival?'التسجيل مفتوح':'التسجيل مغلق';gate('arrival',arrival,'تسجيل الوصول');
    $('pride-state').textContent=room?(room.accepting?'الجدار يستقبل الإجابات':'استقبال الإجابات مغلق'):'تعذر التحقق من الجلسة';
    gate('pride',!!room?.accepting,'استقبال الإجابات');$('pride').disabled=!room;
    $('final-state').textContent=s.finalCount+' من ٦ خطط مستلمة · '+(s.finalOpen?'الاستقبال مفتوح':'الاستقبال مغلق');
    gate('final',s.finalOpen,'استقبال الخطط النهائية');gate('initial',s.initialOpen,'استقبال الخطط الأولية');
    $('initial').disabled=s.finalOpen||s.reveal;$('reveal').textContent=s.reveal?'إلغاء المستجد الطارئ':'إعلان المستجد الطارئ';
    $('reveal').setAttribute('aria-pressed',String(s.reveal));
    $('clock').textContent=s.running?'إيقاف مؤقت':'تشغيل المؤقت';$('clock').disabled=!s.running&&s.remaining===0;
    $('eval1').textContent=(days.includes(1)?'إغلاق':'فتح')+' تقييم اليوم الأول';$('eval2').textContent=(days.includes(2)?'إغلاق':'فتح')+' تقييم اليوم الثاني';
    $('lock').textContent=s.locked?'إلغاء اعتماد النتائج':'اعتماد النتائج وعرضها';
    $('begin').disabled=s.locked||s.reveal||s.initialOpen||s.finalOpen;
    for(const id of ['extend','clock','initial','final','reveal','restart'])if(s.locked)$(id).disabled=true;else if(['extend','restart','final','reveal'].includes(id))$(id).disabled=false;
    $('table-progress').replaceChildren(...data.tables.map(t=>{
      const phases=data.plans.filter(p=>p.table===t.name).map(p=>p.phase);
      const progress=data.progress?.[t.id];
      const status=phases.includes('final')?'استلمت الخطة النهائية':phases.includes('initial')?'استلمت الخطة الأولية':progress!==undefined?'قيد النقاش':'بانتظار المشاركة';
      return node('p',t.name+' · '+status+(progress!==undefined?' · '+progress+'/8 أعمال أساسية مسندة':''))
    }));
    const open=new Set([...$('plans').querySelectorAll('details[open]')].map(e=>e.dataset.plan));
    $('plans').replaceChildren(...data.plans.map(p=>{
      const d=document.createElement('details');d.dataset.plan=p.table+p.phase;d.open=open.has(d.dataset.plan);
      d.append(node('summary',p.table+' · '+(p.phase==='final'?'نهائية':'أولية')));
      p.matrix.forEach((row,i)=>d.append(node('p',(p.matrix.length===5?'اليوم ':'الفترة ')+(i+1)+' · '+row.map((v,j)=>v?'فريق '+['أ','ب','ج','د'][j]+' — '+(data.taskNames?.[v-1]||v):'').filter(Boolean).join(' / '))));
      for(const [k,label] of Object.entries({owners:'التنسيق',deferred:'المؤجل',risks:'المخاطر',adaptation:'التكيف'}))if(p[k])d.append(node('p',label+' · '+p[k]));
      d.append(node('b',p.decision==='ready'?'جاهز للتدشين':'يحتاج إلى تصعيد'));return d
    }));tick();
  }
  function tick(){if(!data)return;const s=data.state,n=Math.max(0,s.running?Math.ceil(s.end-s.serverTime-(Date.now()-data.at)/1000):s.remaining);$('time').textContent=String(Math.floor(n/60)).padStart(2,'0')+':'+String(n%60).padStart(2,'0')}
  async function refresh(){
    const ticket=++epoch;
    const [plans,config,feedback,pride]=await Promise.all([api('/api/admin/sabla'),api('/api/config'),api('/api/forum-evaluations'),api('/api/admin/forum-room/status').catch(()=>null)]);
    if(ticket!==epoch||!csrf)return;
    data=plans;data.at=Date.now();arrival=config.open;days=feedback.days;room=pride;render();
  }
  async function perform(fn){
    if(busy)return;busy=true;$('controls').inert=true;
    try{await fn();await refresh();$('notice').textContent='تم تحديث حالة الاستقبال'}
    catch(e){$('notice').textContent=e.message;if(e.status===401)signedOut()}
    finally{busy=false;$('controls').inert=false}
  }
  const command=action=>api('/api/admin/sabla',{action});
  $('begin').onclick=()=>perform(()=>command('begin'));
  $('extend').onclick=()=>perform(()=>command('extend'));
  $('lock').onclick=()=>{if(confirm(data.state.locked?'إلغاء الاعتماد وإخفاء النتائج عن العرض؟':'تثبيت الخطط المستلمة وعرض خلاصة النقاش؟'))perform(()=>command(data.state.locked?'unlock':'lock'))};
  $('arrival').onclick=()=>perform(()=>api('/api/admin/open',{open:!arrival}));
  $('pride').onclick=()=>perform(async()=>{if(!room)return;const id=room.id||(await api('/api/admin/forum-room/start',{previous:null})).id;await api('/api/admin/forum-room/control',{id,command:room.accepting?'close':'open'})});
  $('final').onclick=()=>perform(()=>command(data.state.finalOpen?'close-final':'open-final'));
  $('initial').onclick=()=>perform(()=>command(data.state.initialOpen?'close-initial':'open-initial'));
  $('clock').onclick=()=>perform(()=>command(data.state.running?'pause':'start'));
  $('restart').onclick=()=>{if(confirm('إعادة المؤقت إلى ٣٠ دقيقة؟'))perform(()=>command('restart'))};
  $('reveal').onclick=()=>{const action=data.state.reveal?'cancel-reveal':'reveal';perform(()=>command(action))};
  for(const day of [1,2])$('eval'+day).onclick=()=>perform(()=>api('/api/admin/feedback-gate',{day,open:!days.includes(day)}));
  async function enter(session){if(session.role==='reception'){location.replace('/admin');return}role=session.role;csrf=session.csrf;await refresh()}
  $('login').onsubmit=async e=>{e.preventDefault();try{const s=await api('/api/login',Object.fromEntries(new FormData(e.target)));e.target.reset();await enter(s);$('notice').textContent=''}catch(err){$('notice').textContent=err.message}};
  $('logout').onclick=async()=>{try{await api('/api/logout',{});signedOut();$('notice').textContent='تم تسجيل الخروج'}catch(e){$('notice').textContent=e.message}};
  api('/api/admin/session').then(enter).catch(()=>signedOut());
  setInterval(tick,500);setInterval(()=>{if(csrf&&!busy&&!document.hidden)refresh().catch(e=>{if(e.status===401)signedOut();$('notice').textContent=e.message})},3500);
})();

