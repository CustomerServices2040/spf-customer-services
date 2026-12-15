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
    window.planAnalysis.update([],[]);if($('panel').open)$('panel').close();epoch++;csrf='';data=null;room=null;$('controls').hidden=$('logout').hidden=true;$('login').hidden=false;
    $('plans').replaceChildren();
  }
  function gate(id,open,description){
    $(id).textContent=(open?'إغلاق ':'فتح ')+description;$(id).dataset.open=String(open);
  }
  function render(){
    const s=data.state;
    window.planAnalysis.update(data.plans,data.taskNames,s.reveal);
    $('controls').hidden=$('logout').hidden=false;$('login').hidden=true;
    $('reset-section').hidden=!['organizer','gates'].includes(role);
    $('roster').hidden=$('feedback-export').hidden=role!=='organizer';
    $('arrival-state').textContent=arrival?'التسجيل مفتوح':'التسجيل مغلق';gate('arrival',arrival,'تسجيل الوصول');
    $('pride-state').textContent=room?(room.accepting?'الجدار يستقبل الإجابات':'استقبال الإجابات مغلق'):'تعذر التحقق من الجلسة';
    if(room)$('pride-state').textContent+=' · '+room.count+' من '+room.capacity;
    $('initial-note').textContent=s.reveal?'ألغ التحديث العاجل للعودة إلى المرحلة الأولية':s.finalOpen?'أغلق استقبال الخطط النهائية أولا':'خطط أولية مستلمة · '+data.plans.filter(p=>p.phase==='initial').length+' من 6';
    gate('pride',!!room?.accepting,'استقبال الإجابات');$('pride').disabled=!room;
    $('final-state').textContent=s.finalCount+' من ٦ خطط مستلمة · '+(s.finalOpen?'الاستقبال مفتوح':'الاستقبال مغلق');
    gate('final',s.finalOpen,'استقبال الخطط النهائية');gate('initial',s.initialOpen,'استقبال الخطط الأولية');
    $('initial').disabled=s.finalOpen||s.reveal;$('reveal').textContent=s.reveal?'إلغاء التحديث العاجل':'تفعيل التحديث العاجل';
    $('reveal').setAttribute('aria-pressed',String(s.reveal));
    $('clock').textContent=s.running?'إيقاف مؤقت':'تشغيل المؤقت';$('clock').disabled=!s.running&&s.remaining===0;
    $('eval1').textContent=(days.includes(1)?'إغلاق':'فتح')+' تقييم اليوم الأول';$('eval2').textContent=(days.includes(2)?'إغلاق':'فتح')+' تقييم اليوم الثاني';
    const open=new Set([...$('plans').querySelectorAll('details[open]')].map(e=>e.dataset.plan));
    $('plans').replaceChildren(...data.plans.map(p=>{
      const d=document.createElement('details');d.dataset.plan=p.table+p.phase;d.open=open.has(d.dataset.plan);
      const final=p.phase==='final';
      const facts=p.facts;
      const score=facts.percent.toLocaleString('ar-EG')+'٪';
      d.append(node('summary',p.table+' · '+(final?'نهائية':'أولية')+' · '+score),
        node('p',(p.reveal?'بعد المستجد الإعلامي':'قبل المستجد الإعلامي')+' · '+facts.correct+' من '+facts.total+' مقارنة ترتيب صحيحة'),
        node('h3','تسلسل الطاولة'));
      p.matrix.forEach((row,i)=>d.append(node('p','اليوم '+(i+1)+' · '+(row.filter(Boolean).map(v=>data.taskNames[v-1]).join(' ← ')||'دون مهام'))));
      d.append(node('h3','الترتيب الموصى به للتعقيب'),
        node('ol',''));
      const reference=d.lastElementChild;
      for(const id of facts.reference)reference.append(node('li',data.taskNames[id-1]));
      if(p.beforeUpdate)d.append(node('p','درجة الخطة المحفوظة قبل المستجد · '+p.beforeUpdate.facts.percent+'٪'));
      for(const [k,label] of Object.entries({owners:'مبرر ترتيب الأولويات',deferred:'المؤجل',risks:'المخاطر',adaptation:'التكيف'}))if(p[k])d.append(node('p',label+' · '+p[k]));
      return d
    }));
    if(!data.plans.some(p=>p.phase==='final'))$('plans').prepend(node('p','بانتظار تسليم أول خطة نهائية.'));
    tick();
  }
  const clockDigits=new Intl.NumberFormat("ar-OM-u-nu-arab",{minimumIntegerDigits:2});
  function tick(){if(!data)return;const s=data.state,n=Math.max(0,s.running?Math.ceil(s.end-s.serverTime-(Date.now()-data.at)/1000):s.remaining);$('time').textContent=clockDigits.format(Math.floor(n/60))+' دقيقة و'+clockDigits.format(n%60)+' ثانية'}
  async function refresh(){
    const ticket=++epoch;
    const [plans,config,feedback,pride]=await Promise.all([api('/api/admin/sabla'),api('/api/config'),api('/api/forum-evaluations'),api('/api/admin/forum-room/status').catch(()=>null)]);
    if(ticket!==epoch||!csrf)return;
    data=plans;data.at=Date.now();arrival=config.open;days=feedback.days;room=pride;render();
  }
  async function perform(fn,success){
    if(busy)return;busy=true;$('controls').inert=true;
    try{const result=await fn();await refresh();$('notice').textContent=success?success(result):'تم تحديث حالة الاستقبال'}
    catch(e){$('notice').textContent=e.message;if(e.status===401)signedOut()}
    finally{busy=false;$('controls').inert=false}
  }
  $('openPanel').addEventListener('click',()=>refresh().catch(e=>{$('notice').textContent=e.message}));
  $('council-start').onclick=()=>perform(async()=>{
    const {id,key}=await api('/api/admin/council',{});
    location.assign('https://customerservices2040.github.io/spf-customer-services/legacy/forum/?council='+id+'&seat=host#cooperation~'+key);
  });
  $('start-programme').onclick = () => perform(async () => {
    const {token} = await api('/api/admin/programme-start', {});
    location.assign('https://customerservices2040.github.io/spf-customer-services/legacy/forum/?day='+(new Date().toLocaleDateString('sv-SE',{timeZone:'Asia/Muscat'})==='2026-12-17'?2:1)+'#broadcast=' + encodeURIComponent(token));
  });
  const resetScope=$('reset-scope');
  resetScope.onchange=()=>{$('clear-submissions').disabled=!resetScope.value};
  $('clear-submissions').onclick=()=>{
    const scope=resetScope.value;
    if(!scope||!confirm('هل تريد حذف '+resetScope.selectedOptions[0].text+' نهائيا؟'))return;
    perform(()=>api('/api/admin/participation-reset',{scope,confirmed:true}),result=>{
      resetScope.value='';resetScope.onchange();
      const count=Object.values(result.deleted).reduce((sum,n)=>sum+n,0);
      return 'اكتمل حذف المشاركات المحددة. عدد السجلات المحذوفة '+count.toLocaleString('ar-EG');
    });
  };
  const command=action=>api('/api/admin/sabla',{action});
  $('arrival').onclick=()=>perform(()=>api('/api/admin/open',{open:!arrival}));
  $('pride').onclick=()=>perform(async()=>{if(!room)return;const id=room.id;await api('/api/admin/forum-room/control',{id,command:room.accepting?'close':'open'})});
  $('final').onclick=()=>perform(()=>command(data.state.finalOpen?'close-final':'open-final'));
  $('initial').onclick=()=>perform(()=>command(data.state.initialOpen?'close-initial':'open-initial'));
  $('clock').onclick=()=>perform(()=>command(data.state.running?'pause':'start'));
  $('restart').onclick=()=>{if(confirm('إعادة المؤقت إلى ٣٠ دقيقة؟'))perform(()=>command('restart'))};
  $('reveal').onclick=()=>{const action=data.state.reveal?'cancel-reveal':'reveal';perform(()=>command(action))};
  for(const day of [1,2])$('eval'+day).onclick=()=>perform(()=>api('/api/admin/feedback-gate',{day,open:!days.includes(day)}));
  async function enter(session){if(session.role==='reception'){location.replace('/admin');return}role=session.role;csrf=session.csrf;await refresh();if(location.search==='?council=1')$('council-start').click()}
  $('login').onsubmit=async e=>{e.preventDefault();try{const s=await api('/api/login',Object.fromEntries(new FormData(e.target)));e.target.reset();await enter(s);$('notice').textContent=''}catch(err){$('notice').textContent=err.message}};
  $('logout').onclick=async()=>{try{await api('/api/logout',{});signedOut();$('notice').textContent='تم تسجيل الخروج'}catch(e){$('notice').textContent=e.message}};
  api('/api/admin/session').then(enter).catch(()=>signedOut());
  setInterval(tick,500);setInterval(()=>{if(csrf&&!busy&&!document.hidden)refresh().catch(e=>{if(e.status===401)signedOut();$('notice').textContent=e.message})},9000);
})();
