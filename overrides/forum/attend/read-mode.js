// Show the actual published page to readers without activating presenter controls.
if(new URLSearchParams(location.search).get('view')==='participant'){
  document.documentElement.classList.add('participant-reader');
  const style=document.createElement('style');
  style.textContent='.participant-reader .site-header,.participant-reader .programme-nav,.participant-reader #exit-presentation,.participant-reader #editor-toolbar,.participant-reader .bs-chrome,.participant-reader #forum-tools,.participant-reader [data-admin-only]{display:none!important}.reader-back{display:block;padding:12px 5%;background:#355748;color:white!important;text-align:right;font:600 16px/1.6 Tahoma,sans-serif}';
  document.head.append(style);
  document.addEventListener('DOMContentLoaded',()=>{
    const back=document.createElement('a');back.href='attend/';back.className='reader-back';back.textContent='العودة إلى دليل المشارك';document.body.prepend(back);
  });
  for(const type of ['click','submit','keydown'])document.addEventListener(type,e=>{
    if(e.target.closest?.('.reader-back,summary,.ft-axis-nav,.lab-tables button,[data-gov]')||type==='keydown'&&['Tab','ArrowUp','ArrowDown','PageDown','PageUp','Home','End'].includes(e.key))return;
    if(type==='click'&&!e.target.closest('button,a,input,select,textarea,summary,[role=button]'))return;
    e.preventDefault();e.stopImmediatePropagation();
  },true);
}
