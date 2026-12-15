'use strict';
(() => {
  const S=window.Sabla, $=id=>document.getElementById(id);
  const days=['الأول','الثاني','الثالث','الرابع','الخامس'];
  const fields=['owners','deferred','risks','adaptation'];
  let table=null, day=0, revealed=false, state=null, busy=false, polling=false;
  const empty=()=>days.map(()=>[0,0,0]);
  let grid=empty();
  let revision=0;
  const key=()=> 'spf-sabla-priority-v3-'+table+(revision?'@'+revision:'');
  function read(key){try{return JSON.parse(localStorage.getItem(key))??{}}catch{return {}}}
  function save(){
    const v={matrix:grid,consensus:$('consensus').checked};
    fields.forEach(id=>v[id]=$(id).value);
    try{if(table!==null)localStorage.setItem(key(),JSON.stringify(v))}catch{}
    return v;
  }
  function loadTable(){
    let draft=read(key());
    grid=empty().map((row,i)=>row.map((_,j)=>Number(draft.matrix?.[i]?.[j])||0));
    fields.forEach(id=>{$(id).value=draft[id]||'';$(id).disabled=table===null});
    $('consensus').disabled=table===null;
    $('consensus').checked=!!draft.consensus;$('receipt').textContent='';
  }
  const matrix=()=>grid.map(row=>row.map(id=>id===12&&!revealed?0:id));
  function draw(){
    const group=document.createElement('div');group.className='sabla-matrix-row';
    const heading=document.createElement('h3');heading.textContent='توزيع أعمال اليوم '+days[day];group.append(heading);
    for(let j=0;j<3;j++){
      const label=document.createElement('label'),sel=document.createElement('select');
      label.textContent=['الأولوية الأولى','الأولوية الثانية','الأولوية الثالثة'][j];
      sel.append(new Option('دون مهمة','0'));
      S.tasks.slice(0,revealed?12:11).forEach(([name],i)=>sel.add(new Option(name,String(i+1))));
      sel.disabled=table===null;sel.value=String(matrix()[day][j]);
      sel.onchange=()=>{
        const next=Number(sel.value),previous=matrix()[day][j];
        if(next)for(const row of grid){const pos=row.indexOf(next);if(pos>=0)row[pos]=previous}
        grid[day][j]=next;save();draw();
      };
      label.append(sel);group.append(label);
    }
    $('matrix').replaceChildren(group);
    $('day-tabs').replaceChildren(...days.map((name,i)=>{
      const b=document.createElement('button');b.type='button';const title=document.createElement('strong'),load=document.createElement('small');title.textContent='اليوم '+name;
      load.textContent=matrix()[i].filter(Boolean).length+' / 3 مهام';b.append(title,load);
      b.setAttribute('aria-pressed',String(i===day));b.onclick=()=>{day=i;draw();$('day-tabs').children[i].focus()};return b;
    }));
  }
  function sync(){
    const open=state?.reveal && state.finalOpen;
    $('submit').disabled=busy||!open||table===null;
    $('submit').textContent=busy?'جار إرسال الخطة':open?'إرسال الخطة النهائية':state&&!revealed?'التسليم بعد التحديث العاجل':'استقبال الخطط مغلق';
    $('adaptation-label').hidden=!state?.reveal;$('adaptation').required=!!state?.reveal;
  }
  async function poll(){
    if(polling||document.hidden)return;polling=true;
    try{
      const d=await S.api('/api/forum-sabla');if(d.version!==3)throw Error();
      if((d.revision||0)!==revision){revision=d.revision||0;loadTable();draw()}
      state=d;
      if(revealed!==d.reveal){revealed=d.reveal;draw();drawCards()}
      $('change').hidden=!d.reveal;$('change').textContent=d.reveal?S.emergency:'';
      $('live-status').textContent=!revealed?'احفظوا مسودة الخطة على هذا الجهاز حتى يعلن الميسر التحديث العاجل.':d.finalOpen?'استقبال الخطط النهائية مفتوح':'أضيفت المهمة الثانية عشرة. راجعوا الخطة حتى يفتح الميسر الاستقبال.';
    }catch{state=null;$('live-status').textContent='تعذر الاتصال. يمكنكم مواصلة إعداد المسودة على هذا الجهاز.'}
    finally{polling=false;sync()}
  }
  document.querySelectorAll('#plan>section>h2').forEach((h,i)=>h.prepend(S.symbol(['table','days','agreement'][i])));
  $('scenario').textContent=S.scenario;
  $('table').append(...S.tables.map((name,i)=>new Option(name,String(i))));
  const nominated=new URLSearchParams(location.search).get('table');
  if(nominated!==null && /^[0-5]$/.test(nominated))table=Number(nominated);
  else {const last=read('spf-sabla-week-table');if(Number.isInteger(last)&&last>=0&&last<6)table=last}
  $('table').value=table===null?'':String(table);loadTable();draw();
  $('table').onchange=()=>{save();table=$('table').value===''?null:Number($('table').value);day=0;try{localStorage.setItem('spf-sabla-week-table',JSON.stringify(table))}catch{}loadTable();draw();sync()};
  function drawCards(){
    $('tasks').replaceChildren(...S.tasks.slice(0,revealed?12:11).map(([title,description,activities],cardIndex)=>{
      const card=document.createElement('li'),name=document.createElement('strong'),body=document.createElement('p'),list=document.createElement('ul');
      name.textContent=title+(cardIndex===11?' · التحديث العاجل':'');body.textContent=description;for(const activity of activities){
        const item=document.createElement('li');
        item.textContent=activity;
        list.append(item);
      }
      card.append(name,body,list);return card;
    }));
  }
  drawCards();
  $('plan').addEventListener('input',e=>{if(fields.includes(e.target.id)||e.target.id==='consensus')save()});
  $('plan').onsubmit=async e=>{
    e.preventDefault();if(!state?.reveal||!state.finalOpen||table===null||busy)return;
    const v=save(),count=matrix().flat().filter(Boolean).length;
    if(count!==12){$('receipt').textContent='وزعوا جميع المهام المتاحة قبل إرسال الخطة.';return}
    busy=true;sync();
    try{
      const res=await S.api('/api/forum-sabla',{...v,matrix:matrix(),table,phase:'final',revision,version:3,reveal:revealed});
      if(!res.received)throw Error('تعذر تأكيد الاستلام');
      $('receipt').textContent='تم استلام الخطة النهائية لطاولة '+S.tables[table]+' لدى الميسر.';
    }catch(err){$('receipt').textContent=err.message+' · بقيت المسودة على الجهاز.'}
    finally{busy=false;sync()}
  };
  document.addEventListener('visibilitychange',poll);addEventListener('online',poll);poll();setInterval(poll,2000);
})();
