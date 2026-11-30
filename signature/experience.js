/* Signature Experience: a presentation route over existing content, never a data source. */
(() => {
 'use strict';
 if (window.top!==window.self) return;
 const base=new URL(document.currentScript.src), forum=document.documentElement.hasAttribute('data-forum-appearance');
 const stages=forum ? [
  ['overview','الرؤية','رؤية مشتركة تتحول إلى عمل','نبدأ من غاية الملتقى ودور المحافظات في تحويل التوجهات الاستراتيجية إلى ممارسة.','ما الأثر الذي نريد أن يلمسه المتعامل؟','الفكرة العامة وأهداف الملتقى'],
  ['map','الميدان','قرب من الناس، وفهم للواقع','نستعرض أعمال دوائر المحافظات ومواردها، ونقرأ اختلاف الاحتياجات من واقع البيانات المعروضة.','أين نحتاج إلى توجيه الجهد؟','خريطة المحافظات وأعمال الدوائر'],
  ['practices','التكامل','خبرات محلية قابلة للتوسع','ننتقل إلى الممارسات التي تستحق المشاركة، ونربط التعلم من الميدان بتحسين الخدمة.','أي ممارسة يمكن نقلها إلى بقية المحافظات؟','الممارسات ومجالاتها'],
  ['future','المستقبل','توجه واضح للمرحلة المقبلة','نختتم بالتوجهات المستقبلية ومبادراتها، لتكون مناقشة التطوير مرتبطة بما عرضناه من واقع وخبرات.','ما الأولويات التي تستحق الدعم؟','محاور التوجهات المستقبلية']
 ] : [
  ['methodology','الإنسان','تبدأ الخدمة بفهم المتعامل','نقرأ منهجية المديرية ومركزية العميل بوصفهما أساسا لتصميم التجربة وتطويرها.','كيف نضع احتياج المتعامل في مركز القرار؟','منهجية المديرية'],
  ['channels','الوصول','الخدمة الأقرب لكل احتياج','نستكشف قنوات الخدمة، ثم نربط تنوعها بسهولة الوصول وتكامل رحلة المتعامل.','كيف يصل المتعامل إلى الخدمة المناسبة؟','قنوات تقديم الخدمة'],
  ['performance','الأداء','من تقديم الخدمة إلى قياس أثرها','نراجع النتائج في فتراتها المعروضة، ونقرأ المؤشرات مع إجراءات تحسينها.','ماذا تقول النتائج، وأين نركز التحسين؟','الأداء والمؤشرات'],
  ['projects','المستقبل','تطوير يستند إلى واقع الخدمة','نصل إلى المشاريع وما تدعمه من تطوير للقدرات وتجربة المتعامل.','ما الخطوة التالية لتوسيع الأثر؟','المشاريع والمبادرات']
 ];
 const glyph='<svg viewBox="0 0 32 32" aria-hidden="true"><path d="m16 3 13 7-13 7L3 10Zm-13 14 13 7 13-7M3 24l13 7 13-7" fill="none" stroke="currentColor" stroke-width="1.5"/></svg>';
 const entry=document.createElement('button');entry.type='button';entry.className='signature-entry';entry.innerHTML=glyph+'<span>مسار الأثر</span>';entry.setAttribute('aria-haspopup','dialog');
 const toolbar=document.querySelector(forum?'#forum-tools':'.top-actions,.header-actions,.topbar');
 if(!toolbar)return;toolbar.append(entry);
 if(forum){
  const edit=document.createElement('button');edit.type='button';edit.className='outline';edit.id='forum-design-edit';edit.textContent='تحرير التصميم مباشرة';
  edit.onclick=()=>document.getElementById('bv-start')?.click();toolbar.insertBefore(edit,entry);
 }
 const shell=document.createElement('div');shell.id='signature-experience-host';document.body.append(shell);
 const root=shell.attachShadow({mode:'open'}),css=document.createElement('link');css.rel='stylesheet';css.href=new URL('experience.css'+base.search,base).href;root.append(css);
 const app=document.createElement('div');app.id='signature-experience';app.dir='rtl';app.dataset.context=forum?'forum':'busola';root.append(app);
 app.innerHTML=`<dialog aria-labelledby="sx-title"><header><div><span class="eyebrow">${forum?'ملتقى دوائر المحافظات':'بوصلة المتعامل'} · مسار الأثر</span><h2 id="sx-title">${forum?'من الميدان إلى المستقبل':'من احتياج المتعامل إلى الأثر'}</h2></div><button class="close" aria-label="إغلاق مسار الأثر">×</button></header><p class="intro">أربع زوايا لقراءة المنظومة. اختر طبقة لاستكشافها، أو ابدأ عرضا موجها عبر محتوى المنصة.</p><div class="workspace"><div class="layers" aria-label="طبقات مسار الأثر">${stages.map((s,i)=>`<button class="layer" style="--i:${i}" data-stage="${i}" aria-pressed="false"><span class="layer-icon">${glyph}</span><b>${s[1]}</b><span class="layer-line"></span></button>`).join('')}<span class="axis" aria-hidden="true"></span></div><div class="reading" aria-live="polite"><span class="caption"></span><h3></h3><p class="description"></p><div class="question"><small>سؤال يقود النقاش</small><p></p></div><button class="source"></button></div></div><footer><div class="dots" aria-label="مراحل العرض">${stages.map((s,i)=>`<button data-stage="${i}" aria-label="${s[1]}" aria-pressed="false"><span>${i+1}</span>${s[1]}</button>`).join('')}</div><button class="begin">ابدأ العرض الموجه</button></footer></dialog><div class="dock" hidden role="region" aria-label="التحكم بالعرض الموجه"><button class="previous" aria-label="المرحلة السابقة">السابق</button><button class="route-name" title="فتح مسار الأثر"></button><div class="clock"><time dir="ltr">00:00</time><button class="pause" aria-label="إيقاف مؤقت للوقت">إيقاف الوقت</button></div><button class="next">التالي</button><button class="finish" aria-label="إنهاء العرض الموجه">×</button></div>`;
 const $=q=>app.querySelector(q), dialog=$('dialog'), dock=$('.dock');
 let selected=0,running=false,seconds=0,clock=null,tick=0,elapsed=0,paused=false;
 function select(i){selected=i;const s=stages[i];app.querySelectorAll('[data-stage]').forEach(b=>b.setAttribute('aria-pressed',String(+b.dataset.stage===i)));$('.caption').textContent=`المرحلة ${i+1} من 4 · ${s[1]}`;$('.reading h3').textContent=s[2];$('.description').textContent=s[3];$('.question p').textContent=s[4];$('.source').textContent='استعراض '+s[5];$('.route-name').textContent=`${s[1]} · ${i+1} من 4`;$('.previous').disabled=i===0;$('.next').textContent=i===stages.length-1?'إنهاء':'التالي';}
 function open(){select(selected);dialog.showModal();}
 function close(){dialog.close();entry.focus({preventScroll:true});}
 function navigate(){const id=stages[selected][0];const link=document.querySelector(forum?`.main-nav [data-page="${id}"]`:`.top-navigation a[href="#${id}"]`);if(!link)return false;link.click();window.scrollTo({top:0,behavior:'instant'});return true;}
 function updateClock(){seconds=Math.floor((elapsed+(paused?0:performance.now()-tick))/1000);$('.clock time').textContent=String(Math.floor(seconds/60)).padStart(2,'0')+':'+String(seconds%60).padStart(2,'0');}
 function finish(){running=false;clearInterval(clock);clock=null;dock.hidden=true;document.documentElement.classList.remove('signature-guided');entry.focus({preventScroll:true});}
 function start(){if(!navigate())return;dialog.close();if(!running){seconds=elapsed=0;tick=performance.now();paused=false;$('.pause').textContent='إيقاف الوقت';clearInterval(clock);clock=setInterval(updateClock,1000);}running=true;dock.hidden=false;document.documentElement.classList.add('signature-guided');updateClock();$('.next').focus({preventScroll:true});}
 app.querySelectorAll('[data-stage]').forEach(b=>b.onclick=()=>select(+b.dataset.stage));entry.onclick=open;$('.close').onclick=close;$('.route-name').onclick=open;$('.begin').onclick=start;$('.source').onclick=()=>{if(navigate()){if(running)finish();dialog.close();}};
 $('.previous').onclick=()=>{if(selected>0){select(selected-1);navigate();}};$('.next').onclick=()=>{if(selected===stages.length-1)finish();else{select(selected+1);navigate();}};$('.finish').onclick=finish;
 $('.pause').onclick=()=>{if(!paused)elapsed+=performance.now()-tick;else tick=performance.now();paused=!paused;$('.pause').textContent=paused?'استئناف الوقت':'إيقاف الوقت';$('.pause').setAttribute('aria-label',paused?'استئناف الوقت':'إيقاف مؤقت للوقت');updateClock();};
 dialog.addEventListener('click',e=>{if(e.target===dialog){const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)close();}});
 // Prevent the underlying presentation from consuming dialog navigation keys.
 dialog.addEventListener('keydown',e=>e.stopPropagation());dialog.addEventListener('close',()=>{if(!running)entry.focus({preventScroll:true});});
 // Manual tab selection finishes the guided route rather than showing a misleading step.
 document.querySelector(forum?'.main-nav':'.top-navigation')?.addEventListener('click',e=>{if(running&&e.isTrusted&&e.target.closest('a,button'))finish();});
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&running&&!dialog.open){e.preventDefault();finish();}});
 const theme=()=>{app.dataset.theme=document.documentElement.dataset.busolaTheme||'original';};theme();new MutationObserver(theme).observe(document.documentElement,{attributes:true,attributeFilter:['data-busola-theme']});
 select(0);
})();
