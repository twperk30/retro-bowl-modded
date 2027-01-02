const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const menu=fs.readFileSync(__dirname+'/../game/js/menu.js','utf8');
const running=require('../build-version.json').version;
const button={isConnected:true,getClientRects:()=>[1]},status={};
let version=running,fetches=0,saved=true,accept=false,reload=null;
const w={location:{href:'https://example.org/test/game/?slot=1'},frameElement:{id:'game'},
 parent:{location:{href:'https://example.org/test/?slot=1#home',replace:url=>reload=url}},
 RBC27Home:{state:{ready:true}},RBSaveStorage:{unsavedWrites:()=>!saved},confirm:()=>accept};
const ctx={window:w,URL,AbortController,setTimeout,clearTimeout,fetch:async url=>{
 assert.equal(new URL(url).pathname,'/test/build-version.json');fetches++;
 if(!version)throw Error('Offline');
 return {ok:true,json:async()=>({version})};
}};
vm.runInNewContext(menu.slice(menu.indexOf('  const running='),menu.indexOf('  function guide('))+';this.installed=running;',ctx);
assert.equal(ctx.installed,running);
assert.equal(ctx.newer('2.0.0'),false);
assert.throws(()=>ctx.newer('broken'));
assert(ctx.newer('4.7.10'));
assert.deepEqual(Array.from(ctx.versionParts('3.0.0')),[3,0,0,Number.MAX_SAFE_INTEGER]);
const click=()=>button.onclick({stopPropagation(){}});
(async()=>{
 ctx.bindBuild({querySelector:key=>key==='#rbm-status'?status:button});
 assert.equal(fetches,0);
 await click();assert.match(status.textContent,/latest/);
 version=null;await click();assert.match(status.textContent,/online/);
 version='4.7.10';await click();assert.equal(button.textContent,'UPDATE NOW');
 await click();assert.equal(reload,null);
 accept=true;saved=false;await click();assert.equal(reload,null);
 saved=true;await click();assert.equal(reload,'https://example.org/test/?slot=1&refresh=4.7.10#home');
 console.log('Manual update checks, offline recovery, confirmation and save guard passed');
})().catch(e=>{console.error(e);process.exitCode=1});
