'use strict';
window.ForumFilms = (() => {
  const dialog = document.getElementById('film-dialog');
  const player = document.getElementById('film-player');
  const video = document.getElementById('gov-film');
  const notice = document.getElementById('film-status');
  let opener, enteredFullscreen = false;
  const southVideo=fetch(new URL('media/south_sharqiyah.mp4',location.href),{method:'HEAD',cache:'no-cache'}).then(r=>r.ok&&String(r.headers.get('content-type')).includes('video')).catch(()=>false);
  function endFilm(){
    video.pause();video.removeAttribute('src');video.load();enteredFullscreen=false;
    if(document.fullscreenElement===player) document.exitFullscreen().catch(()=>{});
    opener?.focus({preventScroll:true});
  }
  dialog.addEventListener('close',endFilm);
  dialog.querySelector('#film-close').onclick=()=>dialog.close();
  document.addEventListener('fullscreenchange',()=>{
    if(document.fullscreenElement===player) enteredFullscreen=true;
    else if(enteredFullscreen && dialog.open) dialog.close();
  });
  video.addEventListener('webkitendfullscreen',()=>{if(dialog.open)dialog.close();});
  video.addEventListener('error',()=>{if(dialog.open && video.hasAttribute('src'))notice.textContent='تعذر تحميل الفيديو. تحقق من الاتصال ثم أعد فتحه.';});
  function play(id,name,button){
    opener=button;notice.textContent='';document.getElementById('film-title').textContent='أعمال دائرة الحماية الاجتماعية بمحافظة '+name;
    video.src='media/'+id+'.mp4';
    dialog.showModal();
    if(player.requestFullscreen) player.requestFullscreen().catch(()=>{});
    else if(video.webkitEnterFullscreen) {
      const enter=()=>{if(dialog.open)try{video.webkitEnterFullscreen();}catch{}};
      video.addEventListener('loadedmetadata',enter,{once:true});
    }
    video.play().catch(()=>{if(dialog.open && !video.error)notice.textContent='اضغط تشغيل لبدء الفيديو.';});
  }
  function detailButton(id,name,compact=false){
    const b=document.createElement('button');b.type='button';b.className='film-button'+(compact?' compact':'');
    const pending=id==='south_sharqiyah';
    const label=pending?'فيديو جنوب الشرقية · يُضاف لاحقًا':'تشغيل فيديو '+name;
    b.title=label;b.setAttribute('aria-label',label);b.disabled=pending;
    const icon=document.createElement('span');icon.setAttribute('aria-hidden','true');icon.textContent=pending?'◷':'▶';b.append(icon);
    if(!compact)b.append(document.createTextNode(pending?'يُضاف الفيديو لاحقًا':'فيديو الدائرة'));
    if(!pending)b.onclick=()=>play(id,name,b);
    else southVideo.then(available=>{if(!available)return;b.disabled=false;b.title='تشغيل فيديو '+name;b.setAttribute('aria-label',b.title);icon.textContent='▶';if(!compact)b.replaceChildren(icon,document.createTextNode('فيديو الدائرة'));b.onclick=()=>play(id,name,b);});
    return b;
  }
  function governorateButton(id,name){
    const b=document.createElement('button');b.type='button';b.dataset.gov=id;b.textContent=name;return b;
  }
  function pin(id,name,x,y){
    const group=document.createElement('div');group.className='film-pin';group.style.left=x+'%';group.style.top=y+'%';
    const b=governorateButton(id,name);b.className='map-pin';b.setAttribute('aria-label','محافظة '+name);
    group.append(b,detailButton(id,name,true));return group;
  }
  return {governorateButton,detailButton,pin};
})();
