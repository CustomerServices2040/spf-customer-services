(() => {
  'use strict';
  const endpoint=new URL('content-edits.json',document.currentScript.src);
  const page=location.pathname.split('/forum/').pop().replace(/index\.html$/,'').replace(/\/$/,'');
  const scope='participant.'+page+(page==='evaluation'?'.'+(new URLSearchParams(location.search).get('day')==='2'?2:1):'');
  const originals=new WeakMap();
  let values={},generation=0;
  const excluded='script,style,svg,textarea,input,[aria-hidden=true],[role=status],[role=alert],#receipt,#validation,#matrix,#changes,#review-body,#mobile-status,#answer-wall,#plans,#wall,#host-results,#roster,#session-timer';
  function scan(edits=values){
    const fields=new Map();
    function add(node,attr,label,raw,write){
      let slots=originals.get(node);if(!slots){slots={};originals.set(node,slots)}
      let entry=slots[attr];
      if(!entry||raw!==entry.last){
        if(!raw||(!/[\u0600-\u06ffA-Za-z]/.test(raw)))return;
        let hash=2166136261;for(const ch of raw)hash=Math.imul(hash^ch.charCodeAt(0),16777619);
        const shared=attr==='text'&&node.parentElement?.dataset.sharedCopy;
        const key=shared||scope+'.'+attr+'.'+(hash>>>0).toString(36);
        entry=slots[attr]={key,raw,last:raw};
      }
      const value=edits[entry.key]??entry.raw;
      if(value!==raw)write(value);
      entry.last=value;fields.set(entry.key,{label:label||entry.raw,value,image:attr==='src'});
    }
    const walker=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT);
    for(let n;n=walker.nextNode();){
      const el=n.parentElement;if(!el||el.closest(excluded)||!n.data.trim())continue;
      add(n,'text','',n.data,v=>n.data=v);
    }
    for(const el of document.querySelectorAll('[placeholder],img[src]')){
      if(el.matches('img')&&(/qr|barcode/i.test(el.src)||el.closest('[aria-live]')))continue;
      const attr=el.matches('img')?'src':'placeholder';
      add(el,attr,attr==='src'?'صورة · '+el.alt:'تلميح · '+el.placeholder,el.getAttribute(attr),v=>el.setAttribute(attr,v));
    }
    return fields;
  }
  window.ForumParticipantCopy={scan,preview(edits){generation++;values=edits;scan()}};
  let pending=false;
  new MutationObserver(()=>{if(!pending){pending=true;queueMicrotask(()=>{pending=false;scan()})}}).observe(document.body,{subtree:true,childList:true,characterData:true});
  const start=generation;fetch(endpoint,{cache:'no-store'}).then(r=>r.json()).then(data=>{if(start===generation){values=data.edits||{};scan()}}).catch(()=>{});
})();
