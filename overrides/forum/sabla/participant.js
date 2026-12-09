'use strict';
(() => {
  const S=window.Sabla, $=id=>document.getElementById(id);
  const assignmentLabels=[
    'تحديد متطلبات الخدمة ومسؤوليات التنفيذ',
    'تجهيز الأنظمة وبيئة العمل لتشغيل الخدمة',
    'تقييم المخاطر وضمان استمرار الخدمات القائمة',
    'تحديد خطوات استقبال الطلب ومعالجته',
    'اختبار الأنظمة وصلاحيات الوصول قبل التدشين',
    'تدريب الموظفين على إجراءات تقديم الخدمة',
    'إعداد رسائل توضح شروط الخدمة وقنواتها',
    'مراجعة الجاهزية وتحديد آلية الدعم والتصعيد',
    'إعداد إجابات موسعة عن أسئلة المتعاملين',
    'إجراء اختبارات تقنية إضافية بعد التجهيز',
    'إعداد مواد تدريبية إضافية للموظفين',
    'إعداد لوحة إضافية لمتابعة أداء الخدمة'
  ];
  const days=['الأول','الثاني','الثالث','الرابع','الخامس'], teams=['أ','ب','ج','د'];
  const fields=['owners','deferred','risks','adaptation','decision'];
  let table=null, day=0, cols=4, phase='final', state=null, busy=false, polling=false;
  const empty=()=>days.map(()=>[0,0,0,0]);
  let grid=empty();
  const key=()=> 'spf-sabla-week-v2-'+table;
  function read(key){try{return JSON.parse(localStorage.getItem(key))??{}}catch{return {}}}
  function save(){
    const v={matrix:grid,consensus:$('consensus').checked};
    fields.forEach(id=>v[id]=$(id).value);
    try{if(table!==null)localStorage.setItem(key(),JSON.stringify(v))}catch{}
    return v;
  }
  function loadTable(){
    let draft=read(key());const legacy=read('spf-sabla-dec2026-draft');
    if(table!==null && !draft.matrix && String(legacy.table)===String(table))draft=legacy;
    grid=empty().map((row,i)=>row.map((_,j)=>Number(draft.matrix?.[i]?.[j])||0));
    fields.forEach(id=>{$(id).value=draft[id]||'';$(id).disabled=table===null});
    $('consensus').disabled=table===null;
    $('consensus').checked=!!draft.consensus;$('receipt').textContent='';
  }
  const matrix=()=>grid.map(row=>row.slice(0,cols));
  function validate(){
    const a=S.analyze(matrix());
    const rest=a.missing.map(id=>S.tasks[id-1][0]).join('، ');
    $('validation').textContent='الأعمال الأساسية المكتملة '+a.critical+' من 8'+(a.issues.length?' · '+a.issues.join(' / '):rest?' · المتبقي: '+rest:' · اكتملت الأعمال الأساسية');
    return a;
  }
  function draw(){
    const group=document.createElement('div');group.className='sabla-matrix-row';
    const heading=document.createElement('h3');heading.textContent='توزيع أعمال اليوم '+days[day];group.append(heading);
    for(let j=0;j<cols;j++){
      const label=document.createElement('label'),sel=document.createElement('select');
      label.textContent='الفريق '+teams[j];sel.append(new Option('دون تكليف','0'));
      assignmentLabels.forEach((label,i)=>sel.add(new Option(label,String(i+1))));
      sel.disabled=table===null;sel.value=String(grid[day][j]);sel.onchange=()=>{grid[day][j]=Number(sel.value);save();draw()};
      label.append(sel);group.append(label);
    }
    $('matrix').replaceChildren(group);
    $('day-tabs').replaceChildren(...days.map((name,i)=>{
      const b=document.createElement('button');b.type='button';const title=document.createElement('strong'),load=document.createElement('small');title.textContent='اليوم '+name;
      load.textContent=grid[i].slice(0,cols).filter(Boolean).length+' / '+cols+' تكليفات';b.append(title,load);
      b.setAttribute('aria-pressed',String(i===day));b.onclick=()=>{day=i;draw();$('day-tabs').children[i].focus()};return b;
    }));
    validate();
  }
  function sync(){
    const open=state&&(phase==='final'?state.finalOpen:state.initialOpen);
    $('submit').disabled=busy||!open||table===null;
    $('submit').textContent=busy?'جار إرسال الخطة':open?(phase==='final'?'إرسال الخطة النهائية':'إرسال الخطة الأولية'):'استقبال الخطط مغلق';
    $('adaptation-label').hidden=!state?.reveal;$('adaptation').required=!!state?.reveal;
  }
  async function poll(){
    if(polling||document.hidden)return;polling=true;
    try{
      const d=await S.api('/api/forum-sabla');if(d.version!==2)throw Error();
      state=d;phase=d.initialOpen?'initial':'final';
      const next=d.reveal?3:4;if(cols!==next){cols=next;draw()}
      $('change').hidden=!d.reveal;$('change').textContent=d.reveal?S.emergency:'';
      $('live-status').textContent=d.finalOpen?'استقبال الخطط النهائية مفتوح':d.initialOpen?'استقبال الخطط الأولية مفتوح':'يمكنكم إعداد المسودة حتى يفتح الميسر الاستقبال';
    }catch{state=null;$('live-status').textContent='تعذر الاتصال. يمكنكم مواصلة إعداد المسودة على هذا الجهاز.'}
    finally{polling=false;sync()}
  }
  document.querySelectorAll('#plan>section>h2').forEach((h,i)=>h.prepend(S.symbol(['table','days','agreement'][i])));
  $('scenario').textContent=S.scenario;const duties=['يحدد ما يجب أن تقدمه الخدمة عند التدشين.','يتحقق من جاهزية النظام والصلاحيات ونتائج الاختبارات.','يرسم خطوات استقبال الطلب ومعالجته في الدائرة.','يحدد من يحتاج إلى التدريب ومتى يكتمل تأهيله.','يصوغ الرسالة التي توضح للمتعاملين الخدمة وقنواتها.','يراجع المخاطر وشروط الجاهزية قبل اتخاذ القرار.','يرتب الأعمال بين الفرق ويتابع ما يجب إنجازه أولا.'];
  S.roles.forEach((name,i)=>{const term=document.createElement('dt'),detail=document.createElement('dd');term.textContent=name;detail.textContent=duties[i];$('roles').append(term,detail)});
  $('table').append(...S.tables.map((name,i)=>new Option(name,String(i))));
  const nominated=new URLSearchParams(location.search).get('table');
  if(nominated!==null && /^[0-5]$/.test(nominated))table=Number(nominated);
  else {const last=read('spf-sabla-week-table');if(Number.isInteger(last)&&last>=0&&last<6)table=last}
  $('table').value=table===null?'':String(table);loadTable();draw();
  $('table').onchange=()=>{save();table=$('table').value===''?null:Number($('table').value);day=0;try{localStorage.setItem('spf-sabla-week-table',JSON.stringify(table))}catch{}loadTable();draw();sync()};
  S.tasks.forEach(([title,description,deps,first],i)=>{
    const card=document.createElement('li'),badge=document.createElement('small'),name=document.createElement('strong'),body=document.createElement('p'),when=document.createElement('span');
    badge.textContent=i<8?'عمل أساسي':'عمل تطويري';name.textContent=title;body.textContent=description;
    when.textContent=first===0?'ينفذ في اليوم الأول':deps.length?'بعد إكمال '+deps.map(id=>S.tasks[id-1][0]).join(' و'):'يمكن جدولته في أي يوم';
    card.append(badge,name,body,when);$('tasks').append(card);
  });
  $('plan').addEventListener('input',e=>{if(fields.includes(e.target.id)||e.target.id==='consensus')save()});
  $('plan').onsubmit=async e=>{
    e.preventDefault();if(!state||busy)return;
    const a=validate(),v=save();
    if(a.issues.length){$('receipt').textContent=a.issues[0];return}
    if(v.decision==='ready'&&a.missing.length){$('receipt').textContent='أكملوا الأعمال الأساسية أو اختاروا التصعيد.';return}
    busy=true;sync();
    try{
      const res=await S.api('/api/forum-sabla',{...v,matrix:matrix(),table,phase});
      if(!res.received)throw Error('تعذر تأكيد الاستلام');
      $('receipt').textContent='تم استلام '+(phase==='initial'?'الخطة الأولية':'الخطة النهائية')+' لطاولة '+S.tables[table]+' لدى الميسر.';
    }catch(err){$('receipt').textContent=err.message+' · بقيت المسودة على الجهاز.'}
    finally{busy=false;sync()}
  };
  poll();setInterval(poll,3500);
})();

