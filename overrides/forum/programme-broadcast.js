// Only the presenter tab opened from the organizer's console can broadcast.
(() => {
  const seat=new URLSearchParams(location.search).get('seat');
  if(document.documentElement.classList.contains('participant-reader') || (seat && seat!=='host' && seat!=='screen'))return;
  const storageKey='forum-programme-publisher';
  const incoming=/^#broadcast=([A-Za-z0-9_-]{43})$/.exec(location.hash);
  if(incoming){
    sessionStorage.setItem(storageKey,incoming[1]);
    history.replaceState(null,'',location.pathname+location.search);
  }
  const find=s=>document.querySelector(s);
  const token=sessionStorage.getItem(storageKey);
  if(!token){
    addEventListener('DOMContentLoaded',()=>{
      badge('البث متوقف · ابدأ من الإدارة',false);
      const label=find('#broadcast-health'), admin=find('#manage-all');
      if(label&&admin){
        const a=document.createElement('a');
        a.href=admin.href;a.target='_blank';a.rel='noopener';a.style.color='inherit';
        a.textContent=label.textContent;label.replaceChildren(a);
      }
    });
    return;
  }
  let slot,sending=false,retry=0,stopped=false,connected=false;

  function badge(text,good){
    const owner=find('.now-slot');
    if(!owner)return;
    let el=find('#broadcast-health');
    if(!el){el=document.createElement('small');el.id='broadcast-health';el.setAttribute('role','status');owner.append(el)}
    el.textContent=text;el.dataset.ok=String(good);
  }
  function focusOf(key,page){
    const focus={page};
    if(page==='map'){
      focus.gov=find('#gov-nav [data-gov][aria-pressed=true]')?.dataset.gov||'all';
      focus.tab=find('#gov-detail [data-tab].active')?.dataset.tab;
    }
    if(page==='future')focus.axis=find('#future [data-axis][aria-pressed=true]')?.dataset.axis;
    if(page==='cooperation'){
      focus.seat=find('.cws-seats [aria-current=true]')?.dataset.seat||find('#cc-table-nav [aria-current=true]')?.dataset.ccChapter;
      focus.topic=find('.cws-list [aria-current=true]')?.dataset.topic||find('#cc-chapter-items [aria-current=true]')?.dataset.ccOpen;
    }
    if(page==='cooperation-results')focus.seat=find('#cooperation-results .lab-tables [aria-pressed=true]')?.dataset.table;
    if(key==='planning' && find('#film-dialog[open]')){
      const player=find('#gov-film');
      focus.slide=String(Math.floor(player.currentTime/12)+1);
    }
    if((key==='support' || key==='policy') && find('#support-dialog[open] iframe')){
      focus.media=key;
      try{focus.slide=find('#support-frame iframe').contentDocument.getElementById('count')?.textContent.split('/')[0].trim()}catch{}
    }
    if(find('#film-dialog[open]'))focus.media=find('#gov-film')?.getAttribute('src')?.split('/').pop().split('.')[0];
    return focus;
  }
  async function publish(){
    if(sending||!slot||stopped)return;
    clearTimeout(retry);sending=true;
    const current=slot;
    try{
      const res=await fetch(window.ARRIVAL_SERVICE_ORIGIN+'/api/forum-programme',{
        method:'POST',headers:{'Content-Type':'text/plain'},credentials:'omit',body:JSON.stringify({...current,token}),signal:AbortSignal.timeout(connected?4000:10000)
      });
      if(res.status===403){
        stopped=true;sessionStorage.removeItem(storageKey);
        badge('انتهى البث · افتحه من الإدارة',false);return
      }
      if(!res.ok)throw Error();
      connected=true;badge('● بث مباشر',true);
    }catch{badge('جار إعادة الاتصال بالبث',false);retry=setTimeout(publish,650)}
    finally{sending=false;if(current!==slot)publish()}
  }
  window.publishForumSlot=(day,key,page)=>{
    const next={day,key,focus:focusOf(key,page)};
    if(JSON.stringify(slot)!==JSON.stringify(next)){slot=next;publish()}
  };
  const refresh=()=>{if(slot&&!stopped)window.publishForumSlot(slot.day,slot.key,slot.focus.page)};
  for(const event of ['click','change','seeked','close'])document.addEventListener(event,()=>requestAnimationFrame(refresh),true);
  setInterval(refresh,300);
  setInterval(publish,20000);
  addEventListener('online',publish);
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)publish()});
})();
