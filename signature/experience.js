/* Keep the existing editor shortcut. The public impact route has been retired. */
(() => {
 'use strict';
 if (window.top!==window.self || !document.documentElement.hasAttribute('data-forum-appearance')) return;
 const toolbar=document.getElementById('forum-tools');
 if (!toolbar || document.getElementById('forum-design-edit')) return;
 const edit=document.createElement('button');
 edit.type='button';
 edit.className='outline';
 edit.id='forum-design-edit';
 edit.textContent='تحرير التصميم مباشرة';
 edit.onclick=()=>document.getElementById('bv-start')?.click();
 toolbar.append(edit);
})();
