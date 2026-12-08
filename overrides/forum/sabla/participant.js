'use strict';
(() => {
  const S=window.Sabla, $=id=>document.getElementById(id);
  const days=['الأول','الثاني','الثالث','الرابع','الخامس'], teams=['أ','ب','ج','د'];
  const fields=['owners','deferred','risks','adaptation','decision'];
  let table=0, day=0, cols=4, phase='final', state=null, busy=false, polling=false;
  const empty=()=>days.map(()=>[0,0,0,0]);
  let grid=empty();
  const key=()=> 'spf-sabla-week-v2-'+table;
  function read(key){try{return JSON.parse(localStorage.getItem(key))||{}}catch{return {}}}
  function save(){
    const v={matrix:grid,consensus:$('consensus').checked};
    fields.forEach(id=>v[id]=$(id).value);
    try{localStorage.setItem(key(),JSON.stringify(v))}catch{}
    return v;
  }
  function loadTable(){
    let draft=read(key());const legacy=read('spf-sabla-dec2026-draft');
    if(!draft.matrix && String(legacy.table)===String(table))draft=legacy;
    grid=empty().map((row,i)=>row.map((_,j)=>Number(draft.matrix?.[i]?.[j])||0));
    fields.forEach(id=>$(id).value=draft[id]||'');
    $('consensus').checked=!!draft.consensus;$('receipt').textContent='';$('code').value='';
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
      S.tasks.forEach((t,i)=>sel.add(new Option(t[0]+(i<8?' · أساسي':' · تطويري'),String(i+1))));
      sel.value=String(grid[day][j]);sel.onchange=()=>{grid[day][j]=Number(sel.value);save();draw()};
      label.append(sel);group.append(label);
    }
    $('matrix').replaceChildren(group);
    $('day-tabs').replaceChildren(...days.map((name,i)=>{
      const b=document.createElement('button');b.type='button';b.textContent='اليوم '+name;
      b.setAttribute('aria-pressed',String(i===day));b.onclick=()=>{day=i;draw();$('day-tabs').children[i].focus()};return b;
    }));
    validate();
  }
  function sync(){
    const open=state&&(phase==='final'?state.finalOpen:state.initialOpen);
    $('submit').disabled=busy||!open;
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
  $('scenario').textContent=S.scenario;$('roles').textContent=S.roles.join(' · ');
  $('table').append(...S.tables.map((name,i)=>new Option(name,String(i))));
  const nominated=new URLSearchParams(location.search).get('table');
  if(nominated!==null && /^[0-5]$/.test(nominated))table=Number(nominated);
  else {const last=read('spf-sabla-week-table');if(Number.isInteger(last)&&last>=0&&last<6)table=last}
  $('table').value=String(table);loadTable();draw();
  $('table').onchange=()=>{save();table=Number($('table').value);day=0;try{localStorage.setItem('spf-sabla-week-table',JSON.stringify(table))}catch{}loadTable();draw()};
  S.tasks.forEach((t,i)=>{const li=document.createElement('li');li.textContent=t[0]+' — '+t[1]+(t[3]===0?' · اليوم الأول':t[2].length?' · بعد '+t[2].map(id=>S.tasks[id-1][0]).join(' و '):'');$('tasks').append(li)});
  $('plan').addEventListener('input',e=>{if(fields.includes(e.target.id)||e.target.id==='consensus')save()});
  $('plan').onsubmit=async e=>{
    e.preventDefault();if(!state||busy)return;
    const a=validate(),v=save();
    if(a.issues.length){$('receipt').textContent=a.issues[0];return}
    if(v.decision==='ready'&&a.missing.length){$('receipt').textContent='أكملوا الأعمال الأساسية أو اختاروا التصعيد.';return}
    busy=true;sync();
    try{
      const res=await S.api('/api/forum-sabla',{...v,matrix:matrix(),table,phase,code:$('code').value.trim()});
      if(!res.received)throw Error('تعذر تأكيد الاستلام');
      $('receipt').textContent='تم استلام '+(phase==='initial'?'الخطة الأولية':'الخطة النهائية')+' لطاولة '+S.tables[table]+' لدى الميسر.';
    }catch(err){$('receipt').textContent=err.message+' · بقيت المسودة على الجهاز.'}
    finally{busy=false;sync()}
  };
  poll();setInterval(poll,3500);
})();
