'use strict';
window.createForumProgramme = function (showPage) {
  const $ = id => document.getElementById(id);
  const dialog = $('agenda-dialog');
  const days = window.ForumProgramme;
  const names = ['اليوم الأول', 'اليوم الثاني'];
  const dates = ['الأربعاء، ١٦ ديسمبر ٢٠٢٦', 'الخميس، ١٧ ديسمبر ٢٠٢٦'];
  const labels = {welcome:'حياكم الله','arrival-reception':'تسجيل الوصول', pride:'دروازة الاعتزاز', 'pride-results':'نتائج جدار الاعتزاز', overview:'نبذة عامة', map:'الخريطة التفاعلية', activity:'سبلة التوافق', cooperation:'المشورة', 'cooperation-results':'مختبر الحلول', 'pride-links':'قيم الصندوق', future:'التوجهات المستقبلية', evaluation:'تقييم الملتقى'};
  const captions = {1:'لقاء المديرين',2:'مرحبًا بكم في لقاء المديرين',3:'هاشم الهاشمي · المدير العام لخدمات المتعاملين',4:'عصام البلوشي · مدير دائرة الحماية الاجتماعية بمسقط',5:'حيّ على الصلاة',6:'الفوالة',7:'دروازة الاعتزاز',8:'المشورة',9:'سبلة التوافق',10:'مختبر الحلول'};
  let day = 1, rows = [], sequence = [], at = 0, extra = '';
  function element(tag, text, cls) {
    const el = document.createElement(tag);
    if (text) el.textContent = text;
    if (cls) el.className = cls;
    return el;
  }
  function selectDay(value) {
    day = value;
    rows = window.forumDayRows(day);
    const closing = rows[rows.length-1];
    sequence = rows.flatMap(row => [
      ...(row.direct || row.key === 'welcome' || row === closing ? [] : [{row, page:'programme-slide', hash:'slide-' + row.key}]),
      ...(row.page ? [{row, page:row.page, hash:row === closing ? 'day-evaluation' : row.page}] : []),
      ...(row.key === 'welcome' ? [{row, page:'arrival-reception', hash:'arrival-reception'}] : [])
    ]);
    document.querySelectorAll('[data-day]').forEach(b => b.setAttribute('aria-pressed', String(+b.dataset.day === day)));
    $('agenda-date').textContent = dates[day - 1];
    $('agenda-rows').replaceChildren(...rows.map(row => {
      const b = element('button');
      b.type = 'button';
      b.dataset.slot = row.key;
      const time = element('bdi', String(rows.indexOf(row)+1).padStart(2,'0'), 'agenda-time');
      const copy = element('span', '', 'agenda-copy');
      copy.append(element('strong',row.title),element('small',row.detail || 'استمارة المشاركين'));
      if (row.time) {
        const schedule = element('bdi', row.time, 'agenda-clock');
        schedule.dir = 'ltr';
        time.append(schedule);
      }
      b.append(time,copy);
      if (row.page) b.append(element('span',labels[row.page],'agenda-tab'));
      b.onclick = () => { dialog.close(); go(sequence.findIndex(item => item.row === row)); };
      return b;
    }));
  }
  function drawSlide(row, number, archive) {
    const stage = $('slide-stage');
    stage.dataset.editScope='programme.'+day+'.'+row.key;
    stage.replaceChildren();
    stage.classList.toggle('media-slide', Boolean(row.media) && !archive);
    stage.classList.toggle('caption-slide', !archive && (Boolean(row.media) || row.key === 'policy'));
    const showOriginal = Boolean(archive) || number === 3;
    stage.classList.toggle('original-slide', showOriginal);
    if (showOriginal) {
      const image = new Image();
      image.src = 'slides/' + String(number).padStart(2,'0') + '.webp';
      image.alt = captions[number];
      image.width = 1920; image.height = 1080;
      stage.append(image);
      if(number===1){
        const lockup=document.querySelector('.arrival-issuer-lockup').cloneNode(true);
        lockup.classList.add('slide-cover-logos');
        stage.append(lockup);
      }
    } else {
      const logos=element('div','','slide-issuers');
      for(const [file,name] of [['spf-logo-reception-white.svg','صندوق الحماية الاجتماعية'],['meeting-logo-corrected.svg','لقاء المديرين']]){
        const img=new Image();img.src='assets/'+file;img.alt=name;logos.append(img);
      }
      const copy = element('div','','slide-copy');
      if(row.key==='lab')copy.append(element('div','','lab-art'));
      const meta=element('span',names[day-1]);
      const heading=element('h1',row.title);
      heading.style.setProperty('font-size','var(--projection-title,8.7cqw)','important');
      heading.style.setProperty('line-height','1.22','important');
      if (row.media) {
        const trigger = element('button', '', 'programme-title-button');
        trigger.type = 'button';
        trigger.setAttribute('aria-haspopup', 'dialog');
        trigger.title = row.media === 'story' ? 'تشغيل الفيديو' : 'فتح العرض';
        const title = element('span', row.title, 'programme-title-text');
        title.dataset.forumEdit = 'text.programme.' + day + '.' + row.key + '.div:1/h1:0';
        trigger.append(title);
        trigger.onclick = () => {
          if (!document.body.classList.contains('forum-editing')) window.ForumFilms.openProgramme(row.media, trigger);
        };
        heading.replaceChildren(trigger);
      }
      copy.append(meta,heading);
      const detail=number===3 || number===4 ? captions[number] : row.detail;
      if(detail && detail!==row.title)copy.append(element('p',detail));
      stage.append(logos,copy);
    }
    stage.append(element('span','ملتقى المديرين الثالث - ديسمبر ٢٠٢٦','slide-edition'));
  }
  function drawEvaluation() {
    const root = $('evaluation-invite');
    root.dataset.editScope='evaluation.invite.'+day;
    const stage = element('div','','arrival-stage evaluation-stage');
    const copy = element('div','','arrival-copy');
    const logos = document.querySelector('.arrival-issuer-lockup').cloneNode(true);
    const heading=element('h1','تقييم '+names[day-1]);heading.id='evaluation-heading';heading.style.setProperty('font-size','clamp(36px,5vw,78px)','important');heading.dataset.forumEdit='evaluation.invite.title.'+day;
    copy.append(logos,heading,element('p','افتح الاستمارة من الدليل أو امسح الرمز لمشاركة تقييمك.'));
    const card = element('div','','evaluation-code');
    const img = new Image(); img.src = 'evaluation/qr-'+day+'.svg'; img.alt = 'رمز استمارة '+names[day-1]; img.width=320; img.height=320;
    const link = element('a','فتح استمارة التقييم','primary'); link.href = 'evaluation/?day='+day; link.target=document.documentElement.classList.contains('participant-reader')?'_self':'_blank'; link.rel='noopener';
    card.append(img,link);stage.append(copy,card);root.replaceChildren(stage);
  }
  function go(index, accessory='', write=true) {
    if(index < 0 || index >= sequence.length) return;
    at=index; extra=accessory;
    const {row,page,hash}=sequence[at];
    const extraSlide = extra.startsWith('screen-') && Number(extra.slice(7));
    const target = extraSlide ? 'programme-slide' : extra || page;
    if(target==='programme-slide') drawSlide(row,extraSlide || row.slide,extraSlide);
    if(target==='evaluation') drawEvaluation();
    showPage(target);
    window.publishForumSlot?.(day, row.key, extra || target);
    $('now-title').textContent = extraSlide ? captions[extraSlide] : extra==='practices' ? 'الممارسات' : extra==='evaluation' ? 'تقييم الملتقى' : target==='arrival-reception' ? labels[target] : row.title;
    $('now-time').textContent = '';
    $('prev-slot').disabled = !extra && at===0;
    $('next-slot').disabled = !extra && at===sequence.length-1;
    document.querySelectorAll('[data-slot]').forEach(b=>b.setAttribute('aria-current',b.dataset.slot===row.key && !extra ? 'step':'false'));
    if(write && !document.documentElement.hasAttribute('data-busola-intro')){
      const u=new URL(location.href);u.searchParams.set('day',String(day));u.hash=extra||hash;
      history.replaceState(null,'',u);
    }
  }
  function openPage(page) {
    if(dialog.open) dialog.close();
    if(page==='practices') {go(at,page);return;}
    let found=sequence.findIndex(item=>item.page===page);
    if(found<0){
      const other=days.findIndex(items=>items.some(item=>item.page===page));
      if(other<0)return;
      selectDay(other+1);found=sequence.findIndex(item=>item.page===page);
    }
    go(found);
  }
  function step(delta) {if(extra){go(at);return;}go(at+delta);}
  function start() {
    const requested=location.hash.slice(1);
    const requestedDay=Number(new URLSearchParams(location.search).get('day'));
    selectDay(requestedDay===2 ? 2 : 1);
    if(['screen-1','screen-4','practices'].includes(requested)){go(0,requested);return;}
    const i=sequence.findIndex(item=>item.hash===requested);
    if(i>=0)go(i);else if(requested && (requested in labels))openPage(requested);else go(0);
  }
  document.querySelectorAll('[data-day]').forEach(b=>b.onclick=()=>{if(+b.dataset.day!==day){const keep=sequence[at]?.page;selectDay(+b.dataset.day);if(keep==='pride'||keep==='pride-results')openPage('pride-results');else if(keep==='pride-links')openPage(keep);else go(0);}});
  document.querySelectorAll('[data-page]').forEach(b=>b.onclick=()=>openPage(b.dataset.page));
  document.querySelectorAll('[data-extra-slide]').forEach(b=>b.onclick=()=>{dialog.close();go(at,'screen-'+b.dataset.extraSlide);});
  $('prev-slot').onclick=()=>step(-1);$('next-slot').onclick=()=>step(1);
  $('show-agenda').onclick=()=>{dialog.showModal();dialog.querySelector('[aria-current="step"]')?.scrollIntoView({block:'nearest'});};
  window.addEventListener('hashchange',start);
  return {start,step,openPage};
};
