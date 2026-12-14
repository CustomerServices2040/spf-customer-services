'use strict';
window.ForumFilms = (() => {
  const dialog = document.getElementById('film-dialog');
  const player = document.getElementById('film-player');
  const video = document.getElementById('gov-film');
  const notice = document.getElementById('film-status');
  const media=new Map();
  const support = document.getElementById('support-dialog');
  const frameHost = document.getElementById('support-frame');
  const planning = document.getElementById('planning-controls');
  const previous = document.getElementById('planning-prev');
  const next = document.getElementById('planning-next');
  const count = document.getElementById('planning-count');
  const slideSeconds = 12;
  const programme = {
    intro: {title: 'فيديو الملتقى', src: 'media/forum-intro.mp4'},
    planning: {title: 'رسم الدرب · عرض دائرة التخطيط', src: 'media/planning.mp4'},
    story: {title: 'خلف كل خدمة حكاية', src: 'media/service-story.mp4'}
  };
  let opener, enteredFullscreen = false;
  function endFilm(){
    planning.hidden = true;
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
  function playFilm(src, title, button, showPlanning = false) {
    opener = button;
    notice.textContent = '';
    document.getElementById('film-title').textContent = title;
    planning.hidden = !showPlanning;
    if (showPlanning) {
      previous.disabled = next.disabled = true;
      count.textContent = '';
    }
    video.src = src;
    dialog.showModal();
    if (!document.fullscreenElement && player.requestFullscreen) {
      player.requestFullscreen().catch(() => {});
    } else if (!document.fullscreenElement && !showPlanning && video.webkitEnterFullscreen) {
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
  function updateSlides() {
    if (planning.hidden || !Number.isFinite(video.duration)) return;
    const total = Math.ceil(video.duration / slideSeconds);
    const current = Math.min(total - 1, Math.floor(video.currentTime / slideSeconds));
    previous.disabled = current === 0;
    next.disabled = current === total - 1;
    const label = 'الشريحة ' + (current + 1) + ' من ' + total;
    if (count.textContent !== label) count.textContent = label;
  }
  function changeSlide(offset) {
    if (!Number.isFinite(video.duration)) return;
    const current = Math.min(Math.ceil(video.duration / slideSeconds) - 1, Math.floor(video.currentTime / slideSeconds));
    video.currentTime = (current + offset) * slideSeconds;
    updateSlides();
  }
  previous.onclick = () => changeSlide(-1);
  next.onclick = () => changeSlide(1);
  video.addEventListener('loadedmetadata', updateSlides);
  video.addEventListener('timeupdate', updateSlides);
  video.addEventListener('playing', () => { notice.textContent = ''; });
  support.addEventListener('close', () => {
    frameHost.replaceChildren();
    opener?.focus({preventScroll:true});
  });
  function openProgramme(key, button) {
    if (key === 'support') {
      opener = button;
      const frame = document.createElement('iframe');
      frame.title = 'عرض الدعم المؤسسي ودوائر المحافظات';
      frame.src = 'presentations/institutional-support.html';
      frame.allowFullscreen = true;
      frameHost.replaceChildren(frame);
      support.showModal();
      return;
    }
    const film = programme[key];
    if (film) playFilm(film.src, film.title, button, key === 'planning');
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
