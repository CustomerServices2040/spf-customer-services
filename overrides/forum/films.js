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
  const tourStart = document.getElementById('film-tour-start');
  const tourNext = document.getElementById('film-tour-next');
  const closeButton = document.getElementById('film-close');
  const tour = ['musandam', 'north_batinah', 'buraimi', 'south_batinah', 'muscat',
    'dhahirah', 'dakhiliyah', 'north_sharqiyah', 'south_sharqiyah', 'wusta', 'dhofar'];
  const count = new Intl.NumberFormat('ar-OM-u-nu-arab');
  let tourIndex = -1;
  let opener, enteredFullscreen = false;
  function endFilm(){
    tourIndex = -1;
    tourNext.hidden = true;
    closeButton.textContent = 'إغلاق ×';
    video.pause();video.removeAttribute('src');video.load();enteredFullscreen=false;
    if(document.fullscreenElement===player) document.exitFullscreen().catch(()=>{});
    opener?.focus({preventScroll:true});
  }
  dialog.addEventListener('close',endFilm);
  closeButton.onclick=()=>dialog.close();
  document.addEventListener('fullscreenchange',()=>{
    if(document.fullscreenElement===player) enteredFullscreen=true;
    else if(enteredFullscreen && dialog.open) dialog.close();
  });
  video.addEventListener('webkitendfullscreen',()=>{if(dialog.open)dialog.close();});
  video.addEventListener('error',()=>{
    if(dialog.open && video.hasAttribute('src')) notice.textContent = tourIndex < 0
      ? 'تعذر تحميل الفيديو. تحقق من الاتصال ثم أعد فتحه.'
      : 'تعذر تحميل فيديو المحافظة. يمكنك تخطي المقطع أو العودة إلى الخريطة.';
  });
  function filmSource(id) {
    const fallback = 'media/' + id + '.mp4';
    return window.ForumEditor?.value('film.' + id, fallback) || fallback;
  }
  function advanceTour() {
    if (!dialog.open || tourIndex < 0) return;
    if (tourIndex === tour.length - 1) dialog.close();
    else playStop(tourIndex + 1);
  }
  function playStop(index) {
    tourIndex = index;
    const id = tour[index];
    const name = window.FORUM_DATA.governorates[id].name;
    const title = name + ' · ' + count.format(index + 1) + ' من ' + count.format(tour.length);
    tourNext.hidden = false;
    tourNext.textContent = index === tour.length - 1 ? 'إنهاء الجولة' : 'تخطي المقطع';
    closeButton.textContent = 'العودة إلى الخريطة';
    document.querySelector('#gov-nav [data-gov="' + id + '"]')?.click();
    playFilm(filmSource(id), title, tourStart);
  }
  tourStart.onclick = () => playStop(0);
  tourNext.onclick = advanceTour;
  video.addEventListener('ended', advanceTour);
  function playFilm(src, title, button) {
    opener = button;
    notice.textContent = '';
    document.getElementById('film-title').textContent = title;
    video.loop = tourIndex < 0 && src === programme.intro.src;
    video.src = src;
    const opening = !dialog.open;
    if (opening) dialog.showModal();
    if (opening && !document.fullscreenElement && player.requestFullscreen) {
      player.requestFullscreen().catch(() => {});
    } else if (opening && tourIndex < 0 && !document.fullscreenElement && video.webkitEnterFullscreen) {
      video.addEventListener('loadedmetadata', () => {
        if (dialog.open && video.getAttribute('src') === src) {
          try { video.webkitEnterFullscreen(); } catch {}
        }
      }, {once: true});
    }
    video.play().catch(error => {
      if (error.name !== 'AbortError' && dialog.open && !video.error && video.getAttribute('src') === src)
        notice.textContent = 'اضغط تشغيل لبدء الفيديو.';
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
      playFilm(filmSource(id), 'أعمال دائرة الحماية الاجتماعية بمحافظة ' + name, b);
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
