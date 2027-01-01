const assert=require('node:assert/strict'),fs=require('node:fs');
const hooks={},mods={};
let career=false,mine=false,on=false,online=false,events=0;
const p={id:11,gmloffense:true,gmlposition:4},b={gmlholder:11,gmlstate:5};
const c={gmlpossession:0,gmlhuman_team:0,gmlstate:2,gmlkicking:0,rbDefensePlanSerial:1};
const w=global.window={global:{gmlmaster_ball:1},GetWithArray:()=>[b],RBC27Settings:{get:()=>on},
  RBC27CareerMatchday:{careerMatch:()=>career},RBC27:{feature(){},knobs(){},master:()=>({}),
    online:()=>online,bothHuman:()=>false,controller:()=>c,on:()=>false,onlineHost:()=>false,
    hook:(k,owner,fn)=>hooks[k]=fn(()=>events++),
    modifiers:k=>({add:(owner,fn)=>mods[k]=fn,apply:v=>k==='control.localPlayer'?(!career||mine):v})}};
const dir=__dirname+'/../game/js/';
require(dir+fs.readdirSync(dir).find(f=>f.startsWith('p3edf')));
const caught=()=>mods['catch.completed'](false,{cont:c,player:p,ball:b});
function control(expected){
  const n=events;hooks.s_check_human_control(p);assert.equal(events-n,Number(expected));
}
control(true);caught();control(false);on=true;control(true);
career=true;control(false);mine=true;on=false;control(true);
career=false;online=true;control(true);online=false;
c.rbDefensePlanSerial++;control(true);caught();control(false);
b.gmlstate=0;mods['match.step'](null,c);b.gmlstate=5;control(true);
require(dir+'press.js');
const game={names:['A','B'],score:[17,24],side:0,week:1,league:'NFL'};
const store={getItem(k){return this[k]},setItem(k,v){this[k]=v}};
const {series,story}=w.RBPress;
assert.equal(series(game,store,1,1),null);
game.week=6;game.score=[31,14];
const h=series(game,store,1,1);
assert(h.revenge);assert.equal(h.record,'1–1');assert.equal(h.last,'17–24');
assert.equal(series(game,store,1,1).record,h.record);
assert.equal(series(game,store,2,1),null);
assert.equal(new Set(story(game,h).lines.map(x=>x[2])).size,3);
console.log('Receiver control respects career, handoffs and online. Rematches and media responses passed.');
