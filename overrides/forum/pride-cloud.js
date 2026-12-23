// Pack measured Arabic text boxes along a spiral. Never crop a response to fit.
(() => {
  const wall=document.getElementById('answer-wall');
  const originalPanel=wall.parentElement;
  const originalFooter=wall.nextElementSibling;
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
  function wordElement(item,index){
    const el=document.createElement('div');
    el.className='orbit-word';el.dir='auto';el.textContent=item.text;
    el.dataset.tone=index===0?0:1+item.seed%4;
    return el;
  }
  function recapCloud(width,height){
    const cloud=document.createElement('div');
    cloud.className='recap-cloud';
    // Put the most frequent words near the middle of the wrapping lines.
    items.forEach((item,index)=>{
      const el=wordElement(item,index);
      el.style.fontSize=(1+0.58*Math.log2(item.count))+'em';
      if(index%2===0)cloud.prepend(el);
      else cloud.append(el);
    });
    wall.append(cloud);
    let low=0,high=Math.min(104,width*.085,height*.20);
    // Measure the Arabic glyphs after wrapping and fit all rows to one screen.
    for(let i=0;i<12;i++){
      const size=(low+high)/2;
      cloud.style.fontSize=size+'px';
      if(cloud.offsetHeight<=height*.94 && cloud.scrollWidth<=cloud.clientWidth+1)low=size;
      else high=size;
    }
    cloud.style.fontSize=low+'px';
  }
  function layout(){
    const W=wall.clientWidth,H=wall.clientHeight;
    if(!W||!H){lastWidth=lastHeight=0;return}
    lastWidth=W;lastHeight=H;
    pages=[];wall.replaceChildren();controls.hidden=true;clearTimeout(timer);
    if(!items.length){wall.append(empty);return}
    if(wall.parentElement.id==='wall-recap-content'||wall.parentElement===originalPanel){
      recapCloud(W,H);
      return;
    }
    const scale=W>=800 ? Math.min(2.6, W/525) : Math.min(1.35,Math.max(.75,Math.sqrt(W*H/400000)));
    for(const [i,item] of items.entries()){
      const el=item.el=wordElement(item,i);
      const size=21+13*Math.log2(item.count);
      el.style.fontSize=(scale*size).toFixed(2)+'px';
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
  function normalize(word){
    return word.normalize('NFKC').toLowerCase().replace(/[\u0610-\u061a\u064b-\u065f\u0670\u06d6-\u06edـ]/gu,'').replace(/[أإآٱ]/g,'ا').replace(/ى/g,'ي');
  }
  const ignored=new Set(normalize('في من إلى على عن مع لدى عند بين خلال نحو منذ حتى دون قبل بعد فوق تحت أمام خلف كل بعض أي هذا هذه ذلك تلك هؤلاء الذي التي الذين ما ماذا من هو هي هم هن نحن أنا أنتم أنت ان إن بأن لأن كأن كان كانت يكون تكون قد لقد لقد لا لم لن ليس ليست نعم أو أم ثم كما كيف حيث جدا أكثر أيضا فقط لي لنا له لها لهم لك لكم به بها بهم فيه فيها فيها منهم منا منه منها عليه عليها عليها عنها عنه بما فيما مما بما فيه أعتز نعتز أفتخر نفتخر أفخر فخور فخورة كوني موظف موظفة أعمل نعمل أشعر عندما كلما دائما شيء أشياء مثل أهم أجل انه أنها انني أنني بأنني بأني وأني كما the and for from with to of a an in at is are on our my as by it').split(/\s+/));
  const expressions=['روح الفريق','خدمة الناس','خدمة المجتمع','خدمة المستفيدين','ثقة المستفيدين','الحماية الاجتماعية','تبسيط الإجراءات','كبار السن','العمل الجماعي','تجربة المتعامل','جودة الخدمة','سرعة الإنجاز','دوائر المحافظات','تكافؤ الفرص','تعاون الفريق'];
  const phraseKey=word=>normalize(word).replace(/^ال/,'');
  const phrases=new Map(expressions.map(label=>[label.split(' ').map(phraseKey).join(' '),label]));
  const known=new Map();
  for(const word of ('الابتكار الشراكة الشمولية النزاهة العطاء التفاني الإنجاز الثقة التميز الإخلاص الاستدامة المسؤولية التقدير الاحترام الإنصات التعاون التكاتف الفريق الخدمة الخدمات المستفيدين المستفيد المتعامل المتعاملين المجتمع الناس الإجراءات المحافظات الصندوق الزملاء الزميلات الأثر الأسرة الأسر '+expressions.join(' ')).split(' ')){
    const key=normalize(word);known.set(key,word);
    if(key.startsWith('ال'))known.set(key.slice(2),word);
  }
  function tokenize(value){
    // Split the joined spelling before looking for the complete expression.
    const tokens=value.normalize('NFKC').replace(/خدم[ةه][ًٌٍَُِّْ]*المجتمع/gu,'خدمة المجتمع').match(/[\p{L}\p{M}ـ]+/gu)||[];
    return tokens.map(raw=>{
      let key=normalize(raw);
      const forms=[key,key.replace(/^[وف]/,''),key.replace(/^[وف]?[بكل](?=ال)/,''),key.replace(/^[وف]?لل/,'ال')];
      if(forms.some(f=>ignored.has(f)) || key.length<2)return null;
      const recognized=[...forms,key.replace(/^[وف]?[بكل]/,'')].find(f=>known.has(f));
      const stripped=recognized || forms.find(f=>f.startsWith('ال')&&f.length>3) || key;
      return {key:recognized?normalize(known.get(recognized)):stripped,label:recognized?known.get(recognized):raw.replace(/^[وفب](?=ال)/,'')};
    });
  }
  function keywords(value){
    const tokens=tokenize(value),found=new Map();
    for(let i=0;i<tokens.length;i++){
      const word=tokens[i];if(!word)continue;
      const pair=tokens[i+1] && phraseKey(word.key)+' '+phraseKey(tokens[i+1].key);
      if(pair&&phrases.has(pair)){found.set(pair,phrases.get(pair));i++}
      // A standalone audience label adds no separate theme to the wall.
      else if(phraseKey(word.key)!=='مجتمع')found.set(word.key,word.label);
    }
    return found;
  }
  window.ForumCloud={showResultsOnly(on){
    const panel=on ? document.getElementById('wall-recap-content') : originalPanel;
    if(wall.parentElement===panel)return;
    panel.insertBefore(wall,on ? null : originalFooter);
    wall.after(controls);
    redraw();
  },update(values){
    const unique=new Map();
    for(const value of values){
      for(const [key,text] of keywords(value)){
        if(unique.has(key)){unique.get(key).count++;continue}
        let seed=17;
        for(const ch of key)seed=(Math.imul(seed,31)+ch.codePointAt(0))>>>0;
        unique.set(key,{text,count:1,seed});
      }
    }
    items=[...unique.values()].sort((a,b)=>b.count-a.count||a.seed-b.seed);
    const heading=empty.querySelector('h3');
    if(heading)heading.textContent=values.length?'بانتظار كلمات ذات معنى':'لكل منا ما يعتز به';
    const hint=empty.querySelector('p');
    if(hint)hint.textContent=values.length?'تظهر هنا الكلمات المفتاحية الواردة في المشاركات.':'تظهر هنا كلمات المشاركين عند إرسالها.';
    page=0;redraw();
  }};
})();
