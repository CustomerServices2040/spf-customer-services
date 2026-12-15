// Pack measured Arabic text boxes along a spiral. Never crop a response to fit.
(() => {
  const wall=document.getElementById('answer-wall');
  const empty=wall.firstElementChild.cloneNode(true);
  const controls=document.createElement('div');
  controls.className='orbit-controls';controls.hidden=true;wall.after(controls);
  let items=[],pages=[],page=0,paused=false,timer,raf,lastWidth,lastHeight;
  function button(title,handler){
    const b=document.createElement('button');b.type='button';b.textContent=title;
    b.onclick=handler;controls.append(b);return b;
  }
  button('السابق',()=>display(page-1));
  const label=document.createElement('bdi');controls.append(label);
  button('التالي',()=>display(page+1));
  const pause=button('إيقاف التبديل',()=>{
    paused=!paused;pause.textContent=paused?'متابعة التبديل':'إيقاف التبديل';schedule();
  });
  function schedule(){
    clearTimeout(timer);
    if(!paused&&!document.hidden&&pages.length>1)timer=setTimeout(()=>display(page+1),Math.max(12000,pages[page].letters*70));
  }
  function display(index){
    if(!pages.length)return;
    page=(index+pages.length)%pages.length;
    pages.forEach((group,i)=>group.nodes.forEach(el=>el.hidden=i!==page));
    label.textContent=(page+1)+' / '+pages.length;
    controls.hidden=pages.length<2;
    wall.scrollTop=0;schedule();
  }
  function layout(){
    const W=wall.clientWidth,H=wall.clientHeight;
    if(!W||!H){lastWidth=lastHeight=0;return}
    lastWidth=W;lastHeight=H;
    pages=[];wall.replaceChildren();controls.hidden=true;clearTimeout(timer);
    if(!items.length){wall.append(empty);return}
    const scale=Math.min(1.35,Math.max(.75,Math.sqrt(W*H/400000)));
    for(const [i,item] of items.entries()){
      const el=item.el=document.createElement('div');
      el.className='orbit-word';el.dir='auto';el.textContent=item.text;
      el.dataset.tone=i===0?0:1+item.seed%4;
      const size=(i===0?42:23+item.seed%11)+Math.min(12,Math.log2(item.count)*5);
      el.style.fontSize=Math.max(16,Math.round(scale*size*(item.text.length>75?.56:item.text.length>35?.72:1)))+'px';
      if(item.count>1){
        const count=document.createElement('bdi');count.textContent='×'+item.count;el.append(count);
      }
      wall.append(el);
    }
    const boxes=items.map(({el,seed,text})=>({el,seed,text,w:el.offsetWidth,h:el.offsetHeight}));
    const gap=Math.max(7,Math.round(scale*12));
    let pending=boxes;
    while(pending.length){
      const placed=[],rest=[];
      for(const box of pending){
        const {w,h,seed}=box;
        let found=false;
        for(let k=0;k<520;k++){
          const angle=k*2.399963+seed%31,r=Math.sqrt(k/510);
          const x=Math.round((W-w+W*r*Math.cos(angle))/2);
          const y=Math.max(0,Math.round((H-h+H*r*Math.sin(angle))/2));
          if(x<4||x+w>W-4||((y<4||y+h>H-4)&&placed.length))continue;
          if(placed.some(b=>x<b.x+b.w+gap&&x+w+gap>b.x&&y<b.y+b.h+gap&&y+h+gap>b.y))continue;
          box.x=x;box.y=y;found=true;break;
        }
        if(!found&&placed.length){rest.push(box);continue}
        box.el.style.left=(box.x??4)+'px';box.el.style.top=(box.y??0)+'px';
        placed.push(box);
      }
      pages.push({nodes:placed.map(b=>b.el),letters:placed.reduce((n,b)=>n+b.text.length,0)});
      pending=rest;
    }
    // Balance a sparse final group instead of rotating to a single short word.
    if(pages.length>1){
      const tail=pages.at(-1),before=pages.at(-2);
      if(tail.nodes.length===1&&tail.letters<75&&before.nodes.length>5){
        const word=tail.nodes[0];
        const candidates=before.nodes.filter(n=>n.offsetWidth<=(W-16)&&n.offsetHeight<H/4);
        if(candidates.length>=2&&word.offsetHeight<H/4){
          for(const [i,n] of [candidates.at(-1),candidates.at(-2)].entries()){
            before.nodes.splice(before.nodes.indexOf(n),1);
            tail.nodes.push(n);tail.letters+=n.textContent.length;
            n.style.left=(W-n.offsetWidth)/2+'px';
            n.style.top=(H*(i? .78:.22)-n.offsetHeight/2)+'px';
          }
        }
      }
    }
    display(page);
  }
  function redraw(){cancelAnimationFrame(raf);raf=requestAnimationFrame(layout)}
  new ResizeObserver(()=>{
    if(lastWidth!==wall.clientWidth||lastHeight!==wall.clientHeight)redraw();
  }).observe(wall);
  document.fonts.ready.then(redraw);
  document.addEventListener('visibilitychange',schedule);
  window.ForumCloud={update(values){
    const unique=new Map();
    for(const value of values){
      const text=value.trim().replace(/\s+/g,' ');
      if(!text)continue;
      if(unique.has(text)){unique.get(text).count++;continue}
      let seed=17;
      for(const ch of text)seed=(Math.imul(seed,31)+ch.codePointAt(0))>>>0;
      unique.set(text,{text,count:1,seed});
    }
    items=[...unique.values()].sort((a,b)=>b.count-a.count||a.text.length-b.text.length);
    page=0;redraw();
  }};
})();
