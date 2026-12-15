// Select one published revision for the guide and all its shared programme sources.
(async () => {
  const root = new URL('../../', document.currentScript.src);
  const release = new URL('assets/release.json',root);
  async function revision(){
    const response=await fetch(release,{cache:'no-store',signal:AbortSignal.timeout(4500)});
    if(!response.ok)throw Error();
    return (await response.json()).revision;
  }
  const version=await revision().catch(()=>String(Date.now()));
  const scripts=[...document.querySelectorAll('script[data-src]')];
  for(const placeholder of scripts){
    const src=new URL(placeholder.dataset.src,document.baseURI);
    src.searchParams.set('v',version);
    const preload=document.createElement('link');preload.rel='preload';preload.as='script';preload.href=src.href;document.head.append(preload);
  }
  for(const placeholder of scripts){
    const src=new URL(placeholder.dataset.src,document.baseURI);
    src.searchParams.set('v',version);
    const script=document.createElement('script');
    script.src=src.href;
    await new Promise((resolve,reject)=>{
      script.onload=resolve;
      script.onerror=()=>{
        const again=document.createElement('script');src.searchParams.set('retry','1');
        again.onload=resolve;again.onerror=reject;again.src=src.href;document.body.append(again);
      };
      document.body.append(script);
    });
  }
  async function refresh(){
    if(document.hidden||document.querySelector('dialog[open],details[open],form:focus-within,video'))return;
    const latest=await revision().catch(()=>null);
    if(latest&&latest!==version)location.reload();
  }
  window.addEventListener('pageshow',e=>{if(e.persisted)refresh()});
  setInterval(refresh,60000);
})().catch(()=>{const message=document.createElement('p');message.textContent='تعذر تحميل محتوى الملتقى. حدّث الصفحة للمحاولة مجددا.';document.querySelector('main').prepend(message)});
