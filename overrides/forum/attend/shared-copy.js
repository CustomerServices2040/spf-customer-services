// Resolve the same published editor keys used by the main forum.
(() => {
  const base = new URL('../', document.currentScript.src);
  let edits = {};
  const value = (key, fallback) => Object.hasOwn(edits,key) ? edits[key] : fallback;
  function copy(scope, text) {
    let hash=2166136261;
    for(const ch of text) hash=Math.imul(hash^ch.charCodeAt(0),16777619);
    return value('copy.'+scope+'.'+(hash>>>0).toString(36),text);
  }
  const ready = fetch(new URL('content-edits.json',base), {cache:'no-store'})
    .then(response=>response.ok?response.json():{}).then(data=>{edits=data.edits||{}}).catch(()=>{});
  window.ForumEditor = {ready,value,copy,prepare(){}};
})();
