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
  for(const placeholder of document.querySelectorAll('script[data-src]')){
    const src=new URL(placeholder.dataset.src,document.baseURI);
    src.searchParams.set('v',version);
    const script=document.createElement('script');
    script.src=src.href;
    await new Promise((resolve,reject)=>{
      script.onload=resolve;script.onerror=reject;document.body.append(script);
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
