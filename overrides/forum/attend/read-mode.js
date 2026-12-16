// Show the actual published page to readers without activating presenter controls.
if(new URLSearchParams(location.search).get('view')==='participant'){
  document.documentElement.classList.add('participant-reader');
  const style=document.createElement('style');
  style.textContent='.participant-reader .cc-room-tools,.participant-reader [data-cc-action=done],.participant-reader [data-cc-action=edit],.participant-reader #print-arrival,.participant-reader .site-header,.participant-reader .programme-nav,.participant-reader #exit-presentation,.participant-reader #editor-toolbar,.participant-reader .bs-chrome,.participant-reader #forum-tools,.participant-reader [data-admin-only]{display:none!important}.reader-back{display:block;padding:12px 5%;background:#355748;color:white!important;text-align:right;font:600 16px/1.6 Tahoma,sans-serif}';
  document.head.append(style);
  const embedded=window!==top && new URLSearchParams(location.search).has('follow');
  if(embedded){
    document.addEventListener('click',e=>{
      const a=e.target.closest?.('a[href]');
      if(a){a.target='_blank';a.rel='noopener'}
      if(e.composedPath().some(n=>n.id==='forum-inline-welcome')&&e.composedPath().some(n=>n.tagName==='BUTTON')){
        e.preventDefault();e.stopImmediatePropagation();window.open('arrival/checkin.html','_blank','noopener');
      }
    },true);
  }
  document.addEventListener('DOMContentLoaded',()=>{
    if(embedded)return;
    const back=document.createElement('a');back.href='attend/';back.className='reader-back';back.textContent='العودة إلى دليل المشارك';document.body.prepend(back);
    function action(where,text,href){
      const link=document.createElement('a');link.className='guide-action primary';link.href=href;link.textContent=text;document.querySelector(where)?.prepend(link);
    }
    action('#welcome','تسجيل الحضور','arrival/checkin.html');
    action('#arrival-reception','تسجيل الحضور','arrival/checkin.html');
    action('#cooperation','مشاركة الطاولة من الدليل','attend/?council=1');
    if(location.hash==='#welcome')document.querySelector('#forum-inline-welcome')?.addEventListener('click',e=>{if(e.composedPath().some(n=>n.tagName==='BUTTON'))location.assign('arrival/checkin.html')},true);
  });
  for(const type of ['click','submit','keydown'])document.addEventListener(type,e=>{
    if(e.target.closest?.('#pride-links,.orbit-controls button,.reader-back,summary,.ft-axis-nav,.lab-tables button,.lab-return,[data-gov],#evaluation-invite a,#sabla-link,#join-link,.programme-title-button,.film-button,#film-dialog button,#film-dialog a,#support-dialog button,[data-tab],[data-pager],#prev-gov,#next-gov,[data-cc-chapter],[data-cc-open],[data-cc-action=next],[data-cc-action=prev],[data-cc-action=expand],[data-cc-action=nav],.guide-action')||type==='keydown'&&['Tab','ArrowUp','ArrowDown','PageDown','PageUp','Home','End'].includes(e.key))return;
    if(type==='click'&&!e.target.closest('button,a,input,select,textarea,summary,[role=button]'))return;
    e.preventDefault();e.stopImmediatePropagation();
  },true);
}
