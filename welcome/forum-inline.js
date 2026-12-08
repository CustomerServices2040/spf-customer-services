(() => {
  const host = document.getElementById('forum-inline-welcome');
  if (!host) return;
  const shadow = host.attachShadow({mode:'open'});
  const css = document.createElement('link');
  css.rel='stylesheet';
  const url = new URL('welcome.css', document.currentScript.src);
  url.search = new URL(document.currentScript.src).search;
  css.href=url.href;shadow.append(css);
  let settings={};
  try {settings=JSON.parse(localStorage.getItem('busola.forum.welcome.v1'))||{}} catch {}
  const view=window.BusolaWelcome.mount(shadow,{
    context:'forum',inline:true,admin:true,settings,
    theme:document.documentElement.dataset.busolaTheme || 'meeting',
    onEnter:()=>document.querySelector('[data-page="arrival-reception"]').click(),
    onSave:config=>localStorage.setItem('busola.forum.welcome.v1',JSON.stringify(config))
  });
  const root=shadow.querySelector('.bw');
  root.classList.add('bw-inline');
  const edition=document.createElement('p');
  edition.className='bw-edition';edition.textContent='ملتقى المديرين الثالث - ديسمبر ٢٠٢٦';
  root.querySelector('.bw-copy').prepend(edition);
  const edit=document.createElement('button');edit.type='button';edit.textContent='تحرير الصفحة الترحيبية';
  edit.onclick=()=>{document.querySelector('#agenda-rows [data-slot="welcome"]').click();view.edit()};
  document.getElementById('editor-toolbar').append(edit);
  new MutationObserver(()=>root.dataset.theme=document.documentElement.dataset.busolaTheme||'meeting')
    .observe(document.documentElement,{attributes:true,attributeFilter:['data-busola-theme']});
})();
