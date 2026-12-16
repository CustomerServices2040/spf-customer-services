'use strict';
window.ForumFilms = (() => {
  const dialog = document.getElementById('film-dialog');
  const player = document.getElementById('film-player');
  const video = document.getElementById('gov-film');
  const notice = document.getElementById('film-status');
  const media=new Map();
  const support = document.getElementById('support-dialog');
  const frameHost = document.getElementById('support-frame');
  const programme = window.ForumMaterials;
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
  function playFilm(src, title, button) {
    opener = button;
    notice.textContent = '';
    document.getElementById('film-title').textContent = title;
    video.loop = src === programme.intro.src;
    video.src = src;
    dialog.showModal();
    if (!document.fullscreenElement && player.requestFullscreen) {
      player.requestFullscreen().catch(() => {});
    } else if (!document.fullscreenElement && video.webkitEnterFullscreen) {
      video.addEventListener('loadedmetadata', () => {
        if (dialog.open && video.getAttribute('src') === src) {
          try { video.webkitEnterFullscreen(); } catch {}
        }
      }, {once: true});
    }
    video.play().catch(() => {
      if (dialog.open && !video.error) notice.textContent = 'اضغط تشغيل لبدء الفيديو.';
    });
  }
  video.addEventListener('playing', () => { notice.textContent = ''; });
  support.addEventListener('close', () => {
    frameHost.replaceChildren();
    opener?.focus({preventScroll:true});
  });
  function openProgramme(key, button) {
    if (['support','policy','planning'].includes(key)) {
      opener = button;
      const frame = document.createElement('iframe');
      frame.title = programme[key].title;
      document.getElementById('support-title').textContent = frame.title;
      frame.src = programme[key].src;
      frame.allowFullscreen = true;
      frameHost.replaceChildren(frame);
      support.showModal();
      if (key === 'planning') frame.focus();
      return;
    }
    const film = programme[key];
    if (film) playFilm(film.src, film.title, button);
  }
  const programmeFilm = document.getElementById('programme-film');
  programmeFilm.onclick = () => openProgramme('intro', programmeFilm);
  function detailButton(id,name,compact=false){
    const b=document.createElement('button');b.type='button';b.className='film-button'+(compact?' compact':'');
    const label='تشغيل فيديو '+name;
    media.set('film.'+id,{label:'فيديو · '+name,src:'media/'+id+'.mp4'});
    b.title=label;b.setAttribute('aria-label',label);
    const icon=document.createElement('span');icon.setAttribute('aria-hidden','true');icon.textContent='▶';b.append(icon);
    if(!compact)b.append(document.createTextNode('فيديو الدائرة'));
    b.onclick = () => {
      const src = window.ForumEditor?.value('film.' + id, 'media/' + id + '.mp4') || 'media/' + id + '.mp4';
      playFilm(src, 'أعمال دائرة الحماية الاجتماعية بمحافظة ' + name, b);
    };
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
  return {media,governorateButton,detailButton,pin,openProgramme};
})();
