// Read the invitation fragment before the Forum router normalizes the tab URL.
(() => {
  const params=new URLSearchParams(location.search), id=params.get('council'), seat=params.get('seat');
  if(!id||!seat)return;
  const match=location.hash.match(/^#(?:cooperation|cooperation-results)~([0-9a-f]{64})$/);
  if(match)sessionStorage.setItem('spf-council-six-v1:'+id+':'+seat,match[1]);
  history.replaceState(null,'',location.pathname+location.search+(seat==='screen'?'#cooperation-results':'#cooperation'));
})();
