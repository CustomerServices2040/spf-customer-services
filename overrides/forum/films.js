'use strict';
window.ForumFilms = (() => {
  const dialog = document.getElementById('film-dialog');
  const player = document.getElementById('film-player');
  const video = document.getElementById('gov-film');
  const notice = document.getElementById('film-status');
  const media=new Map();
  let opener, enteredFullscreen = false;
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
    video.src=window.ForumEditor?.value('film.'+id,'media/'+id+'.mp4')||'media/'+id+'.mp4';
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
    const label='تشغيل فيديو '+name;
    media.set('film.'+id,{label:'فيديو · '+name,src:'media/'+id+'.mp4'});
    b.title=label;b.setAttribute('aria-label',label);
    const icon=document.createElement('span');icon.setAttribute('aria-hidden','true');icon.textContent='▶';b.append(icon);
    if(!compact)b.append(document.createTextNode('فيديو الدائرة'));
    b.onclick=()=>play(id,name,b);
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
  return {media,governorateButton,detailButton,pin};
})();
