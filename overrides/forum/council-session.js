(() => {
  'use strict';
  const section = document.querySelector('#cooperation');
  const seed = window.ForumCouncilData;
  if (!section || !seed) return;
  const params = new URLSearchParams(location.search);
  const room = params.get('council');
  const role = params.get('seat') || 'host';
  const prefix = 'spf-council-six-v2:';
  const layoutVersion='six-v2';
  const ui=window.ForumCouncilUI;
  const labels = {
    axis:'عنوان المحور',desc:'التحدي',impact:'الأثر',solution:'الحل المقترح من المديرية',
    govWants:'المطلوب من التقسيم الإداري',divAlt:'الحل المقترح من التقسيم الإداري',divViews:'مرئيات التقسيم الإداري',divWants:'المطلوب من دوائر المحافظات',
    owner:'المسؤول عن التنفيذ',priority:'الأولوية',kpi:'المؤشر القابل للقياس',duration:'مدة التنفيذ',resources:'الموارد المطلوبة',innov:'الحل التطويري المتفق عليه',
    divAltOwner:'مسؤول الحل الآخر',divAltPriority:'أولوية الحل الآخر',divAltKpi:'مؤشر الحل الآخر',divAltDuration:'مدة الحل الآخر',divAltResources:'موارد الحل الآخر'
  };
  const tables = seed.chapters.filter(c=>c.key!=='all');
  const topics = seat=>seed.records.filter(r=>r.chapter===seat||r.sharedDivisions?.[seat]).map(r=>Object.fromEntries(Object.entries(r).map(([k,v])=>[k,k==='division'&&r.sharedDivisions?r.sharedDivisions[seat]:typeof v==='string'&&(Object.hasOwn(labels,k)||k==='proposingDivision'||k==='division'||k==='no')?window.ForumEditor?.value('council.'+r.id+'.'+k,v)??v:v])));
  const tableName = seat=>tables.find(c=>c.key===seat)?.name||'';
  const compatible=data=>data.tables&&Object.keys(data.tables).sort().join(',')===tables.map(c=>c.key).sort().join(',')&&(data.layoutVersion===layoutVersion||data.layout_version===layoutVersion);
  const el=(tag,copy,cls)=>{const n=document.createElement(tag);if(copy!=null)n.textContent=copy;if(cls)n.className=cls;return n;};
  const button=(copy,fn,cls)=>{const b=el('button',copy,cls);b.type='button';b.onclick=fn;return b;};
  const ref=(r)=>r.chapter==='all'?'مشترك':r.chapter.padStart(2,'0')+'-'+String(seed.records.filter(x=>x.chapter===r.chapter).findIndex(x=>x.id===r.id)+1).padStart(2,'0');
  const hash=async s=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s))),b=>b.toString(16).padStart(2,'0')).join('');
  const localKey=(id,seat)=>prefix+id+':'+seat;
  const target=(id,seat,key='')=>{const u=new URL(location.href);u.search='';u.searchParams.set('council',id);u.searchParams.set('seat',seat);u.hash=(seat==='screen'?'cooperation-results':'cooperation')+(key?'~'+key:'');return u.href;};
  const endpoint=id=>window.ARRIVAL_SERVICE_ORIGIN+'/api/forum-council?id='+encodeURIComponent(id);
  async function request(id,key,body){
    const headers={Authorization:'Bearer '+key};
    if(body)headers['Content-Type']='application/json';
    const res=await fetch(endpoint(id),{method:body?'POST':'GET',headers,body:body?JSON.stringify(body):undefined,cache:'no-store',signal:AbortSignal.timeout(16000)});
    const data=await res.json().catch(()=>({}));
    if(!res.ok||!data.role)throw Error(data.detail||data.error||'تعذر الاتصال بالجلسة. حاول مجددا.');
    return data;
  }
  if(!room){
    const controls=section.querySelector('.cc-room-tools');
    if(!controls)return;
    if(document.documentElement.classList.contains('participant-reader'))return;
    const start=button('بدء جلسة الطاولات',async()=>{
      start.disabled=true;
      const admin=window.ARRIVAL_SERVICE_ORIGIN+'/forum-admin?council=1';
      try{
        const token=sessionStorage.getItem('forum-programme-publisher');
        if(!token){location.assign(admin);return}
        const res=await fetch(window.ARRIVAL_SERVICE_ORIGIN+'/api/forum-council',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action:'launch',token}),signal:AbortSignal.timeout(12000)});
        if(res.status===403){location.assign(admin);return}
        const data=await res.json();
        if(!res.ok||!data.key)throw Error(data.detail||'تعذر فتح الجلسة');
        location.assign(target(data.id,'host',data.key));
      }catch(e){start.disabled=false;feedback.textContent=e.message;}
    });
    const feedback=el('span');feedback.setAttribute('role','alert');start.className='cc-primary';if(ui)start.prepend(ui.icon('people'));controls.append(start,feedback);return;
  }
  const key=sessionStorage.getItem(localKey(room,role))||(role==='host'?localStorage.getItem(localKey(room,role)):'');
  const shell=el('div',null,'cws cc-session');shell.dir='rtl';shell.dataset.noEdit='';
  const heading=el('h1'),lead=el('div'), actions=el('div',null,'cws-actions');
  const top=el('header',null,'cws-head');lead.append(el('small','ملتقى المديرين · المديرية العامة لخدمات المتعاملين'),heading);if(ui)heading.prepend(ui.icon('people'));top.append(lead,actions);
  const notice=el('p',null,'cws-notice');notice.setAttribute('role','status');
  const body=el('div',null,'cws-body');shell.append(top,notice,body);
  section.querySelector('.cc-book').hidden=true;const results=document.querySelector('#cooperation-results');const surface=role==='screen'&&results?results:section;surface.append(shell);if(role==='screen'&&results)results.querySelector('.cc-results-placeholder')?.remove();
  heading.append(document.createTextNode(role==='host'?'إدارة جلسة الطاولات':role==='screen'?'مختبر الحلول':'طاولة '+role+' · '+tableName(role)));
  let state=null, activeSeat=tables[0].key, activeId=null, editing=false, busy=false, loading=false;
  const announce=t=>{notice.textContent=t;};
  const entry=(seat,id)=>state?.tables[seat]?.entries[id];
  const merged=(seat,r)=>({...r,...entry(seat,r.id)?.changes});
  const count=(seat)=>topics(seat).filter(r=>entry(seat,r.id)).length+' / '+topics(seat).length;
  const links=new Map();
  const launch=el('dialog',null,'cws-dialog');shell.append(launch);
  async function share(){
    launch.replaceChildren(el('h2','روابط الطاولات والشاشة'),el('p','أعط ممثل كل طاولة رمزها فقط. يختار مجلس المشورة من الدليل ويدخل الرمز لإرسال الردود.'));
    for(const c of [...tables,{key:'screen',name:'الشاشة الرئيسية'}]){
      if(!links.has(c.key))links.set(c.key,target(room,c.key,await hash(key+':'+c.key)));
      const url=links.get(c.key),row=el('div',null,'cws-share'),a=el('a',c.key==='screen'?c.name:'طاولة '+c.key+' · '+c.name);
      a.href=url;a.target='_blank';a.rel='noopener noreferrer';
      row.append(a);
      if(c.key!=='screen'&&state?.codes){const code=el('bdi',state.codes[c.key],'seat-code');code.dir='ltr';row.append(code)}
      row.append(button('نسخ الرابط',async e=>{try{await navigator.clipboard.writeText(url);e.target.textContent='تم النسخ';}catch{const t=el('input');t.readOnly=true;t.value=url;row.append(t);t.select();}}));launch.append(row);
    }
    launch.append(button('إغلاق',()=>launch.close()));launch.showModal();
  }
  if(role==='host'){actions.append(button('روابط الطاولات والشاشة',share));actions.append(button('تصدير ردود الطاولات',()=>{if(!state)return;const report=tables.map(c=>({table:c.name,approved:state.tables[c.key].approved,topics:topics(c.key).map(r=>({id:r.id,original:r,decision:entry(c.key,r.id)?(Object.keys(entry(c.key,r.id).changes).length?'modified':'agreed'):'pending',submitted:entry(c.key,r.id)?merged(c.key,r):null}))}));const url=URL.createObjectURL(new Blob([JSON.stringify(report,null,2)],{type:'application/json'}));const a=el('a');a.href=url;a.download='council-responses.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}));}
  if(role==='screen')actions.append(button('ملء الشاشة',()=>document.fullscreenElement?document.exitFullscreen():shell.requestFullscreen()));
  const guest=tables.some(c=>c.key===role);
  if(guest)document.documentElement.classList.add('council-guest');
  const home=el('a',guest?'العودة إلى دليل المشارك':'العودة إلى المجلس');home.href=guest?'attend/':location.pathname+'?day=1#cooperation';actions.append(home);
  async function refresh(){
    if(!key){announce('افتح رابط الطاولة أو الشاشة كاملا من الميسر.');return;}
    if(loading||busy)return;
    loading=true;
    try{
      const next=await request(room,key);
      if(next.role!==role)throw Error('افتح الرابط المخصص لدورك.');
      if(next.layoutVersion!==layoutVersion||(role==='host'&&!compatible(next))||(tables.some(c=>c.key===role)&&!next.tables[role]))throw Error('هذه الجلسة لا تدعم توزيع الطاولات الست. يلزم تحديث خدمة الجلسات المركزية.');
      if(!state||next.revision>state.revision){const redraw=!state||!guest||next.published!==state.published||state.tables[role].version!==next.tables[role].version;state=next;if(!editing&&redraw)draw()}
      if(notice.dataset.failed){delete notice.dataset.failed;announce('عاد الاتصال بالجلسة.');}
    }catch(e){announce(e.message);notice.dataset.failed='true';}
    finally{loading=false;}
  }
  async function change(payload,success){
    if(busy)return;busy=true;shell.setAttribute('aria-busy','true');
    try{
      const next=await request(room,key,payload);state=next;editing=false;draw();announce(success);
    }catch(e){announce(e.message);return false;}
    finally{busy=false;shell.removeAttribute('aria-busy');}
    return true;
  }
  function selectSeat(){
    const nav=el('nav',null,'cws-seats');nav.setAttribute('aria-label','طاولات المجلس');
    for(const c of tables){
      const t=state.tables[c.key],b=button('',()=>{activeSeat=c.key;activeId=null;draw();});
      b.dataset.seat=c.key;b.setAttribute('aria-current',String(activeSeat===c.key));b.append(el('bdi',c.key.padStart(2,'0'),'cc-table-no'),el('strong',c.name),el('span',c.members||'','cc-table-members'),el('small',t.approved?'معتمدة':count(c.key)+' مرسل'));nav.append(b);
    }
    body.append(nav);
  }
  function detail(title,value){
    const card=el('article',null,'cws-card cc-main-card');const h=el('h3');if(ui)h.append(ui.icon(title===labels.desc?'issue':title===labels.impact?'impact':'route'));h.append(el('span',title));card.append(h,el('p',value||'لم ترد صياغة لهذا الحقل.'));return card;
  }
  function editor(seat,record){
    if(editing)return;
    editing=true;const old=entry(seat,record.id),base=merged(seat,record);
    const form=el('form',null,'cws-form');form.append(el('h2','صياغة الطاولة'));if(ui)form.append(ui.divisionStrip(base.division));
    const controls={};const more=el('details');more.append(el('summary','تفاصيل التنفيذ ومرئيات التقسيم'));
    for(const [field,label] of Object.entries(labels)){
      const l=el('label',label),input=el(field==='axis'?'input':'textarea');
      input.value=base[field]||'';input.maxLength=12000;input.required=field==='axis';l.append(input);
      (['axis','desc','impact','govWants','solution','divAlt','divViews','divWants','innov'].includes(field)?form:more).append(l);controls[field]=input;
    }
    form.append(more);const bar=el('div',null,'cws-actions'),submit=el('button','إرسال الصياغة للمراجعة','cws-primary');submit.type='submit';
    bar.append(submit,button('إلغاء',()=>{editing=false;draw();}));form.append(bar);
    body.replaceChildren(form);controls.axis.focus();
    form.onsubmit=async e=>{
      e.preventDefault();const changes={};
      for(const [field,input] of Object.entries(controls))if(input.value.trim()!==String(record[field]||'').trim())changes[field]=input.value.trim();
      submit.disabled=true;const ok=await change({action:'submit',id:record.id,version:old?.version||0,changes},'وصلت صياغة المحور إلى الميسر.');
      if(ok){advance(seat,record.id);}
      if(!ok){submit.disabled=false;await refresh();if((entry(seat,record.id)?.version||0)!==(old?.version||0)){
        submit.disabled=true;const msg=el('p','وصل تعديل آخر أثناء الكتابة. انسخ الصياغة التي تريد الاحتفاظ بها ثم افتح أحدث نسخة.');
        form.append(msg,button('فتح أحدث نسخة',()=>{editing=false;draw();editor(seat,record);}));
      }}
    };
  }
  function advance(seat,id){const assigned=topics(seat);const next=assigned.find(r=>!entry(seat,r.id));if(next){activeId=next.id;draw();}else{announce('اكتملت ردود الطاولة وأُرسلت للمنظمين للمراجعة والاعتماد.');}}
  function draw(){
    actions.querySelectorAll('[data-publish]').forEach(n=>n.remove());body.replaceChildren();
    if(role==='screen'){
      window.ForumPrideLinks?.lab(tables,k=>topics(k).map(r=>merged(k,r)),(r,k)=>({approved:!!state.tables[k]?.approved&&!!entry(k,r.id),changes:entry(k,r.id)?.changes}));
      window.ForumPrideLinks?.connected('lab',true);
    }
    if(role==='screen'&&!Object.keys(state.tables).length){body.append(el('h2','بانتظار اعتماد المحاور'),el('p','ستظهر الحلول هنا عند اعتماد أول طاولة.'));return;}
    const host=role==='host',screen=role==='screen',seat=host||screen?activeSeat:role,t=state.tables[seat];
    if(screen && window.ForumOutcomeDeck){
      const chosen=shell.dataset.selectedTable || activeSeat;
      const view=window.ForumOutcomeDeck(body,tables,key=>topics(key).map(r=>merged(key,r)),(r,key)=>({seat:key,changes:entry(key,r.id)?.changes,approved:!!state.tables[key]?.approved}));
      body.onclick=e=>{const tab=e.target.closest('.lab-tables [data-table]');if(tab)shell.dataset.selectedTable=tab.dataset.table};
      view.select(tables.find(c=>c.key===chosen)||tables[0]);return;
    }
    if(host||screen)selectSeat();
    if(host){
      const divergent=tables.every(c=>state.tables[c.key].approved) && seed.records.some(record=>{
        if(!record.sharedDivisions)return false;
        const versions=Object.keys(record.sharedDivisions).map(key=>{
          const changes=entry(key,record.id)?.changes || {};
          return JSON.stringify(Object.entries(changes).sort(([a],[b])=>a.localeCompare(b)));
        });
        return new Set(versions).size>1;
      });
      if(divergent)body.append(el('p','تختلف الصياغات المعتمدة للمحور المشترك. أعد فتح الطاولات المعنية لتوحيد الصياغة قبل العرض.','cws-notice'));
      const publish=button(state.published?'تم العرض على الشاشة':'عرض المحاور المعتمدة على الشاشة',()=>change({action:'publish',version:state.revision},'أرسلت المحاور المعتمدة إلى الشاشة.'),'cws-primary');publish.dataset.publish='';publish.disabled=state.published||divergent||!tables.every(c=>state.tables[c.key].approved);actions.prepend(publish);if(state.published){const restart=button('بدء جلسة جديدة',async()=>{if(confirm('بدء جلسة جديدة؟ احتفظ بروابط الجلسة السابقة أو صدّر ردودها قبل المتابعة.')){try{const result=await request(room,key,{action:'restart',version:state.revision});location.assign(target(result.id,'host',result.key))}catch(e){announce(e.message)}}});restart.dataset.publish='';actions.prepend(restart);const view=button('فتح فقرة مختبر الحلول',async()=>location.assign(target(room,'screen',await hash(key+':screen'))),'cws-primary');view.dataset.publish='';actions.prepend(view);}
    }
    const assigned=topics(seat),r=assigned.find(r=>r.id===activeId)||assigned.find(r=>!entry(seat,r.id))||assigned[0];activeId=r.id;
    const layout=el('div',null,'cws-layout'),side=el('nav',null,'cws-list'),main=el('section',null,'cws-topic');
    side.setAttribute('aria-label','محاور الطاولة');side.append(el('h2',tableName(seat)),el('small',t.approved?'اعتمد الميسر محاور الطاولة':count(seat)+' محور مرسل'));
    for(const record of assigned){
      const item=entry(seat,record.id),b=button('',()=>{activeId=record.id;draw();});b.dataset.topic=record.id;b.setAttribute('aria-current',String(r.id===record.id));
      b.append(el('small',ref(record)+' · '+(item?(t.approved?'معتمد':Object.keys(item.changes).length?'تعديل مرسل':'موافقة مرسلة'):'بانتظار القرار')),el('span',merged(seat,record).axis));side.append(b);
    }
    const m=merged(seat,r), item=entry(seat,r.id);
    if(screen && state.published && window.ForumOutcomeRecord){
      main.append(window.ForumOutcomeRecord(m,{approved:true,seat,changes:item?.changes}));
    } else {
    const topicHead=el('header',null,'cc-topic-head');topicHead.append(el('small',ref(r)+(r.chapter==='all'?' · صياغة طاولة '+seat:'')),el('h2',m.axis));if(ui)topicHead.append(ui.divisionStrip(m.division));else topicHead.append(el('p',m.division,'cc-division-strip'));main.append(topicHead);
    const cards=el('div',null,'cws-cards');for(const f of ['desc','impact','govWants'])cards.append(detail(labels[f],m[f]));main.append(cards);const solutions=el('section',null,'cws-solutions');solutions.append(el('h3','طاولة الحلول المشتركة'));const duo=el('div',null,'cc-room-duo');duo.append(ui?ui.solution('الحل المقترح من المديرية العامة لخدمات المتعاملين',m.solution,'services'):detail(labels.solution,m.solution),ui?ui.solution('الحل المقترح من '+(m.proposingDivision||'التقسيم الإداري المعني'),m.divAlt,'division'):detail(labels.divAlt,m.divAlt));solutions.append(duo,detail(labels.innov,m.innov));main.append(solutions);
    const extra=el('details');extra.append(el('summary','تفاصيل المحور والتنفيذ'));
    for(const f of Object.keys(labels).filter(f=>!['axis','desc','impact','govWants','solution','divAlt','innov'].includes(f)&&m[f]))extra.append(detail(labels[f],m[f]));main.append(extra);
    if(host&&item){
      const diff=el('details');diff.open=true;diff.append(el('summary','التعديلات المرسلة للمراجعة'));
      const pairs=Object.entries(item.changes);
      if(!pairs.length)diff.append(el('p','وافقت الطاولة على الصياغة الأصلية.'));
      for(const [field,value] of pairs){diff.append(el('h3',labels[field]),el('small','الصياغة الأصلية'),el('p',r[field]||'—'),el('small','صياغة الطاولة'),el('p',value||'حذف النص'));} main.append(diff);
    }
    if(!state.published){
      const bar=el('div',null,'cws-actions');
      if(host){
        const approve=button(t.approved?'إعادة فتح الطاولة للتعديل':'اعتماد محاور الطاولة',()=>change({action:t.approved?'reopen':'approve',version:t.version,seat},t.approved?'أعيد فتح الطاولة للتعديل.':'اعتمدت محاور الطاولة.'),'cws-primary');
        approve.disabled=!t.approved&&!assigned.every(r=>t.entries[r.id]);bar.append(approve);
      }else if(!t.approved){
        bar.append(button(item?'تعديل الصياغة المرسلة':'اقتراح تعديل',()=>editor(seat,r),'cws-primary'));
        if(!item)bar.prepend(button('الموافقة على المحور والحلول',async()=>{if(await change({action:'submit',id:r.id,changes:{},version:0},'وصلت موافقة الطاولة إلى الميسر.'))advance(seat,r.id);},'cws-primary'));
      }
      main.append(bar);
    }
    }
    const nav=el('div',null,'cws-actions cws-step');const i=assigned.findIndex(x=>x.id===r.id);const prev=button('السابق',()=>{activeId=assigned[i-1].id;draw();});prev.disabled=i===0;const next=button('التالي',()=>{activeId=assigned[i+1].id;draw();});next.disabled=i===assigned.length-1;nav.append(prev,el('strong',(i+1)+' / '+assigned.length),next);main.append(nav);layout.append(side,main);body.append(layout);
  }
  window.ForumEditor?.ready.then(()=>{if(state&&!editing)draw();});refresh();setInterval(()=>{if(!document.hidden&&(surface.classList.contains('active')||role==='screen'&&document.querySelector('#pride-links.active'))&&!state?.published)refresh();},4000);
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)refresh();});
})();

