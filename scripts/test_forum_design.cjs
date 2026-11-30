const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const source=fs.readFileSync('overrides/forum/editor.js','utf8');
const block=source.slice(source.indexOf('window.BusolaPublishAppearance='),source.indexOf('window.ForumEditor='));
async function scenario({stale=false,fail=false}={}){
 const requests=[];let logins=0;
 const existing={version:1,busola:{appearance:{theme:'navy'},visual:{version:1,rules:[]}},forum:{old:true}};
 const context={window:{},token:'',login:async()=>{logins++;return 'test-only';},headers:()=>({}),decode:atob,encode:btoa,fetch:async(url,options)=>{requests.push({url,options});return options.method==='PUT'?{ok:!fail,status:fail?401:200,json:async()=>({content:{sha:'next'}})}:{ok:true,json:async()=>({sha:stale?'changed':'base',content:btoa(JSON.stringify(existing))})};},JSON,Error};
 vm.createContext(context);vm.runInContext(block,context);
 const updated={forum:{appearance:{theme:'meeting'},visual:{version:1,rules:[]}},busola:{shouldNeverOverwrite:true}};
 if(stale){await assert.rejects(context.window.BusolaPublishAppearance(updated,'base'),/تغير التصميم/);assert.equal(requests.length,1);}
 else if(fail){await assert.rejects(context.window.BusolaPublishAppearance(updated,'base'),/تعذر نشر/);assert.equal(context.token,'');}
 else {assert.equal(await context.window.BusolaPublishAppearance(updated,'base'),'next');const payload=JSON.parse(requests[1].options.body);const written=JSON.parse(atob(payload.content));assert.deepEqual(written.busola,existing.busola);assert.deepEqual(written.forum,updated.forum);assert.equal(payload.sha,'base');assert.equal(payload.branch,'main');assert.equal(logins,1);}
}
(async()=>{await scenario();await scenario({stale:true});await scenario({fail:true});console.log('Forum shared design: preserves Busola, detects concurrent writes, reports failure and clears expired auth.');})().catch(e=>{console.error(e);process.exit(1)});
