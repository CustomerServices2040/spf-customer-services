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
    window.planAnalysis.update(data.plans,data.taskNames);
    $('controls').hidden=$('logout').hidden=false;$('login').hidden=true;
    $('roster').hidden=$('feedback-export').hidden=role!=='organizer';
    $('arrival-state').textContent=arrival?'التسجيل مفتوح':'التسجيل مغلق';gate('arrival',arrival,'تسجيل الوصول');
    $('pride-state').textContent=room?(room.accepting?'الجدار يستقبل الإجابات':'استقبال الإجابات مغلق'):'تعذر التحقق من الجلسة';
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
      const facts=p.matrix.length===5 ? p.facts : null;
      const scored=final && Number.isInteger(facts?.critical) && Array.isArray(facts.missing);
      const score=scored ? ' · '+facts.critical+' من 8' : '';
      d.append(node('summary',p.table+' · '+(final?'خطة نهائية':'خطة أولية')+score));
      if(scored){
        const missing=new Set(facts.missing);
        const names=data.taskNames.slice(0,8);
        const completed=names.filter((_,i)=>!missing.has(i+1));
        const pending=names.filter((_,i)=>missing.has(i+1));
        d.append(node('h3','تفاصيل درجة الأعمال الإلزامية'),
          node('p','أعمال مسندة وفق الشروط · '+(completed.join('، ')||'لا توجد')),
          node('p','أعمال لم تسند · '+(pending.join('، ')||'لا توجد')),
          node('p',pending.length?'للنقاش · ما أثر تأجيل '+pending[0]+'؟ وما المطلوب لمعالجته؟':'للنقاش · بعد تغطية الأعمال الثمانية، ما الخطر الذي أخذتموه في الحسبان عند اتخاذ قرار التدشين؟'));
      }else if(final){
        d.append(node('p','تراجع هذه الخطة يدويا وفق نموذجها الأصلي.'));
      }
      d.append(node('h3','توزيع الأعمال وقرار الطاولة'));
      p.matrix.forEach((row,i)=>d.append(node('p',(p.matrix.length===5?'اليوم ':'الفترة ')+(i+1)+' · '+row.map((v,j)=>v?'فريق '+['أ','ب','ج','د'][j]+' — '+(data.taskNames?.[v-1]||v):'').filter(Boolean).join(' / '))));
      for(const [k,label] of Object.entries({owners:'التنسيق',deferred:'المؤجل',risks:'المخاطر',adaptation:'التكيف'}))if(p[k])d.append(node('p',label+' · '+p[k]));
      d.append(node('b',p.decision==='ready'?'جاهز للتدشين':'يحتاج إلى تصعيد'));return d
    }));
    if(!data.plans.some(p=>p.phase==='final'))$('plans').prepend(node('p','بانتظار تسليم أول خطة نهائية.'));
    tick();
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
  $('arrival').onclick=()=>perform(()=>api('/api/admin/open',{open:!arrival}));
  $('pride').onclick=()=>perform(async()=>{if(!room)return;const id=room.id;await api('/api/admin/forum-room/control',{id,command:room.accepting?'close':'open'})});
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
  setInterval(tick,500);setInterval(()=>{if(csrf&&!busy&&!document.hidden)refresh().catch(e=>{if(e.status===401)signedOut();$('notice').textContent=e.message})},9000);
})();

