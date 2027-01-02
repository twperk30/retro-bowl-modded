const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
function code(file){return fs.readFileSync(require.resolve('../game/'+file),'utf8');}
const scenarios=[];
for(const dir of [-1,1]){
 const goal=dir===1?2300:300;
 const c={gmldrivedir:dir,gmlkicking:0,gmldown:1};
 const r={gmloffense:true,x:goal-2*dir,y:300,gmlfacing:-dir};
 const b={gmlstate:5,gmlholder:42,x:goal};
 let online=false;
 const D={playing:()=>false,crossedGoalLine:()=>false};
 const w={RBDefense:D,YYASSET_REF:i=>i,GetWithArray:id=>id===42?[r]:id===105?[c]:[],
   RBC27:{online:()=>online,master:()=>({}),hook:(name,id,make)=>{w.check=make(ball=>{
     if(dir*(ball.x-goal)>0&&r.gmlfacing===dir&&r.y>=132&&r.y<=468)ball.gmlstate=6;
   })}}};
 vm.runInNewContext(code('js/p5c319a6d21760cac24eb091f2e363f14c624a00c5e2d058f4ce43dbd0532cb0b.js'),{window:w});
 w.check(b);assert.equal(b.gmlstate,6);assert.equal(b.x,goal);assert.equal(r.gmlfacing,-dir);
 b.gmlstate=5;b.x=goal-dir*2;r.x=goal+dir;w.check(b);assert.equal(b.gmlstate,5);
 for(const edge of [132,468]){
  r.y=edge;w.check(b);assert.equal(b.gmlstate,6);
  b.gmlstate=5;r.x=b.x=goal-12*dir;r.y=edge===132?133:467;w.check(b);
  b.x=goal+dir;r.y=edge===132?128:472;w.check(b);assert.equal(b.gmlstate,5);
 }
 r.y=300;b.x=goal;online=true;w.check(b);assert.equal(b.gmlstate,5);
 online=false;c.gmlkicking=1;w.check(b);assert.equal(b.gmlstate,5);
 c.gmlkicking=0;b.gmlholder=-4;w.check(b);assert.equal(b.gmlstate,5);
 b.gmlholder=42;assert.equal(D.crossedGoalLine(c,b,r),true);
}
for(const [width,height] of [[844,390],[667,375],[1024,768]]){
 const c={gmlquarter:4,gmlminutes:1,gmlseconds:12,gmlpossession:0,gmlhuman_team:0,gmldown:1,gmlstate:2,gmlscrimmage:1};
 const qb={id:1,x:400,y:300,gmloffense:true,gmlposition:1};
 const b={gmlstate:0},buttons=new Map();
 let id=100,tick,layer=0,runoff=0,attempts=0,popup=false,onMessage,draws=0;
 const guiW=270*width/height;
 const lib={gml:()=>true,currentBall:()=>b,cornerX:()=>18,cornerY:h=>220-h,ASSET_OFFENSE:108,ASSET_CONTROLLER:105,
   list:i=>i===108?[qb]:[c]};
 const w={rb_hud_draw_player:()=>++draws,RBC27DefenseControls:{lib,onFrame:f=>tick??=f},RBC27:{on:()=>true,online:()=>false,master:()=>({}),
   feature(){},knobs(){},hook(){},modifiers:key=>({add(owner,fn){if(key==='message.choiceHandled')onMessage=fn;},apply:v=>v})},
   g_pBuiltIn:{get_current_time:()=>500},display_get_gui_width:()=>guiW,
   layer_create:()=>++layer,layer_exists:i=>i===layer,layer_destroy:()=>buttons.clear(),
   instance_create_layer(x,y){buttons.set(++id,{id,x,y});return id;},YYASSET_REF:i=>i,
   instance_exists:i=>i===0x4f?popup:buttons.has(i),GetWithArray:i=>[buttons.get(i)],
   gml_Script_s_throw_ball(){attempts++},gml_Script_s_receive_ball(){b.gmlstate=5;},
   RBC27Kneel:{take:p=>p.kneeling=true},RBC27Timeouts:{runoff:(z,n)=>runoff=n}};
 vm.runInNewContext(code('js/peb1e43517bf461a65bfdd47d23f0a7e7ef9996f2788558fdbaf73c477b413d47.js'),{window:w});
 function tap(label){
   const btn=[...buttons.values()].find(e=>e.gmltext.startsWith(label));
   assert.ok(btn,label);btn.gmlonClickAction();tick(c);
 }
 vm.runInNewContext(code('js/qb.js'),{window:w});
 c.rbOffensePlan={call:'medium',serial:1};
 tick(c);assert.equal(buttons.size,2);
 assert([...buttons.values()].every(e=>!/[\r\n]/.test(e.gmltext)));
 tap('CALL');assert(w.RBC27PlayCall.expanded());
 assert(![...buttons.values()].some(e=>/QB MOVES|PUMP|ROLL/.test(e.gmltext)));
 tap('BACK');assert(!w.RBC27PlayCall.expanded());
 buttons.clear();tick(c);assert.equal(buttons.size,2);
 for(const quarter of [2,4])for(const down of [1,2,3]){
   Object.assign(c,{gmlquarter:quarter,gmldown:down,gmlminutes:0,gmlseconds:18});
   tick(c);assert.equal(buttons.size,2);
   const stale=[...buttons.values()][0];
   if(down===2)tap('CALL');
   if(down!==3){assert.equal(onMessage(false),false);assert.equal(buttons.size,0);}
   popup=true;stale.gmlonClickAction();
   const before=draws;w.rb_hud_draw_player();assert.equal(draws,before);
   for(let frame=0;frame<5;frame++){tick(c);assert.equal(buttons.size,0);}
   popup=false;tick(c);assert.equal(buttons.size,2);
   w.rb_hud_draw_player();assert.equal(draws,before+1);
   assert([...buttons.values()].some(e=>e.gmltext.startsWith('HOT')));
   popup=true;tick(c);popup=false;c.gmlkicking=1;tick(c);assert.equal(buttons.size,0);
   c.gmlkicking=0;
 }
 Object.assign(c,{gmlquarter:4,gmlminutes:1,gmlseconds:12});
 c.gmldown=4;tick(c);assert.equal(buttons.size,0);
 c.gmldown=2;tick(c);tap('CALL');
 for(const e of buttons.values())assert(e.x>=0&&e.x+92<=guiW&&e.y>=0&&e.y+26<=270);
 tap('SPIKE');assert.equal(attempts,1);assert.equal(b.gmlstate,7);assert.equal(c.gmlseconds,11);
 c.gmlquarter=2;b.gmlstate=0;tick(c);tap('CALL');tap('KNEEL');
 assert(qb.kneeling);assert.equal(runoff,7);assert.equal(b.gmlstate,5);
}
const cpu=code('js/pb09cad483d418e8f77a7ef7ad2b0a0d0d1fe795515ae04dc2252b59792343f56.js');
function extract(name){
 const start=cpu.indexOf('  function '+name+'(');assert(start>=0);
 return cpu.slice(start,cpu.indexOf('\n  }',start)+4);
}
{
 const mod=(a,b)=>a%b,root={yyfmod:mod};
 const choose=vm.runInNewContext('('+extract('choosePat')+')',{root});
 for(const [a,b,q,ot,two] of [[55,7,4,false,false],[63,7,4,false,false],[71,7,4,false,false],
   [24,0,1,false,false],[7,55,4,false,true],[15,7,4,false,true],[55,7,5,true,true],[55,7,5,false,true]]){
   for(const side of [0,1]){
     const c={gmlteam_score:side?[b,a]:[a,b],gmlpossession:side,gmlquarter:q,gmlcollege_overtime:ot,gmlcomm_stage:10};
     assert.equal(choose(c,()=>{assert.equal(root.yyfmod(16,8),0);return root.yyfmod(Math.abs(a-b),8)===0;},null,[]),two);
     assert.equal(root.yyfmod,mod);
     assert.throws(()=>choose(c,()=>{throw Error('test');},null,[]),/test/);
     assert.equal(root.yyfmod,mod);
   }
 }
}
const pat=vm.runInNewContext('('+extract('patMakeChance')+')');
assert(pat(9,7)>.98&&pat(9,7)<1&&pat(1,0)<pat(8,5));
const knee=vm.runInNewContext('('+extract('kneelTime')+')',{on:()=>true,cpuHasBall:()=>true,
 userTimeouts:c=>c.gmltimeouts,clockBurn:(n,k)=>12*n-9*k,PLAY_SECONDS:12,KNEEL_RUNOFF:7,KNEEL_PLAY_SECONDS:2});
const late={gmlquarter:4,gmlminutes:0,gmlseconds:9,gmlpossession:0,gmlteam_score:[21,20],gmldown:2,gmlscrimmage:-25,gmltimeouts:0};
assert(knee(late));assert(!knee({...late,gmltimeouts:3}));assert(!knee({...late,gmlteam_score:[17,21]}));
assert(knee({...late,gmlquarter:2,gmlseconds:5}));assert(!knee({...late,gmlscrimmage:-49}));
console.log('Goal-line, pylon, pre-snap, late-clock and PAT checks passed');
{
 const hits=[],c={},runner={id:44,gmloffense:true,x:40,y:30,hspeed:-2,vspeed:0};
 const w={global:{gmlmaster_ball:{gmlholder:44,gmlstate:5}},GetWithArray:()=>[runner],
   ds_map_find_value:(m,k)=>m[k],ds_map_set:(m,k,v)=>m[k]=v,RBDefense:{},
   gml_Script_s_fieldtxt:(p,other,s)=>hits.push(s),
   RBC27:{master:()=>({}),controller:()=>c,online:()=>false,knobs(){},modifiers:()=>({add(){}}),
     hook:(k,owner,fn)=>{if(k==='s_check_tackling')w.tackle=fn(p=>p.gmlpmap.stat_tackles++);}}};
 vm.runInNewContext(code('js/pd2ef1852cbef8c3f94da5a55925ceb9f55089baa86c3deced079e67cfb2bd446.js'),{window:w});
 const p={id:7,gmltackling:44,gmlposition:7,hspeed:1,vspeed:0,gmlpmap:{stat_tackles:0}};
 w.tackle(p,c);assert.equal(hits.length,0);
 p.hspeed=5;w.tackle(p,c);w.tackle(p,c);assert.deepEqual(hits,['BIG HIT!']);
}
{
 const mods={};
 const w={ds_exists:()=>true,ds_map_find_value:(m,k)=>m[k],RBC27:{online:()=>false,master:()=>({}),
  modifiers:k=>({add:(id,f)=>mods[k]=f})}};
 vm.runInNewContext(code('js/match-skills.js'),{window:w});
 const reach=skill=>mods['catch.reach'](15,{cont:{gmldown:1},player:{gmloffense:true,gmlposition:4,gmlpmap:{skill}}});
 assert(reach(10)>reach(5));
 const L=require('../game/js/legends.js'),season={teams:[],market:[],year:1,seed:4};
 const pool={year:1,seed:123,prospects:['RB','QB','WR','TE','DB','RB','WR','QB'].map((pos,id)=>({pos,id,status:0,stars:5}))};
 assert.equal(L.seedCollege(season,pool).length,0);L.setEnabled(season,true);
 assert.equal(L.seedCollege(season,pool).length,2);
 L.seedCollege(season,pool);
 assert.equal(pool.prospects.filter(p=>p.rbLegendId).length,2);
 assert.equal(L.collegeHall({1:{heisman:{n:'Test',uid:1,pos:'QB'}}}).length,1);
}
{
 const ui={at:(...args)=>args.join(','),gp:x=>x,button:(label,o)=>JSON.stringify(o.attrs)+label};
 const obj={style:{},classList:{toggle(){}},appendChild(){},querySelector:()=>obj,querySelectorAll:()=>[obj],
   addEventListener:(type,fn)=>obj.click=fn};
 const app={},queue=[obj,app,{}],document={getElementById:()=>obj,head:obj,createElement:()=>queue.shift()};
 vm.runInNewContext(code('js/menu.js'),{window:{RBC27UI:ui},navigator:{},document,setTimeout:(fn,n)=>{if(!n)fn()}});
 assert(obj.innerHTML.includes('UPDATES'));
 function click(page){obj.click({target:{closest:()=>({dataset:{app:page}})},stopPropagation(){}});}
 for(const [tab,n] of [['log',49],['play',9]])for(let i=0;i<n;i++){
   click('guide-'+tab+'-'+i);
   assert(app.innerHTML.includes((i+1)+(tab==='log'?'/':' / ')+n));
   assert.equal(app.innerHTML.includes('BUILD 5.1.0'),tab==='log');
   assert(!/undefined|gage|dixon/i.test(app.innerHTML));
 }
 click('close');assert.equal(app.innerHTML,'');
}
console.log('Impact, receiver, legends and guide checks passed');
{
 const s=code('js/p2a63b670ff72504153b10b95a4a9b76a7373b29cd959b577b7a355d37d3886f9.js');
 let rolls=0,roll=.5,bats=0;
 const player={id:10,gmlposition:6,gmlskill:10,gmlballdist:14};
 const ball={gmlstate:3,gmlheight:16,gmlholder:-4,gmlbullet_throw:true};
 const make=vm.runInNewContext('('+s.slice(s.indexOf('  function balancedCollision'),s.indexOf('\n  }',s.indexOf('  function balancedCollision'))+4)+')',{
   controller:()=>({gmldown:1}),ball:()=>ball,scrimmageSnap:()=>true,playerIsCPU:()=>true,
   root:{gml_Script_s_drop_ball:()=>bats++},RBC27:{online:()=>false},bulletRolls:new WeakMap(),
   receiverCheck:null,Math:Object.assign(Object.create(Math),{random:()=>{rolls++;return roll;}})
 });
 const check=make(()=>true);
 assert.equal(check(player),false);assert.equal(check(player),false);assert.equal(rolls,1);
 roll=.1;ball.rbRbc27TipSequence=1;assert.equal(check(player),false);assert.equal(bats,1);
 roll=.001;ball.rbRbc27TipSequence=2;assert.equal(check(player),true);
 player.gmlballdist=19;assert.equal(check(player),false);
}
console.log('Bullet contact and single-roll checks passed');
{
 const src=code('js/p2a63b670ff72504153b10b95a4a9b76a7373b29cd959b577b7a355d37d3886f9.js');
 const start=src.indexOf('  function balancedCollision');
 let nfl=true,cpu=true,online=false,roll=0,rolls=0,bats=0,native=0;
 const ball={gmlstate:3,gmlheight:18,gmlholder:-4};
 const line=Array.from({length:4},(_,id)=>({id,gmlposition:6,gmlskill:6,gmlballdist:12}));
 const wrap=vm.runInNewContext('('+src.slice(start,src.indexOf('\n  }',start)+4)+')',{
   controller:()=>({gmldown:2}),ball:()=>ball,scrimmageSnap:()=>true,playerIsCPU:()=>cpu,
   root:{RBC27FranchiseMatch:{active:()=>nfl},gml_Script_s_drop_ball:()=>bats++},
   RBC27:{online:()=>online},reachModifiers:{apply:()=>0},bulletRolls:new WeakMap(),receiverCheck:null,
   Math:Object.assign(Object.create(Math),{random:()=>{rolls++;return roll;}})
 });
 const check=wrap(()=>{native++;return true});
 for(let i=0;i<15000;i++){
   ball.rbRbc27TipSequence=i;ball.rbRbc27DeflectionCount=0;
   ball.gmlbullet_throw=!!(i%2);roll=(i+.5)/15000;
   for(let frame=0;frame<3;frame++)for(const p of line)check(p);
 }
 assert.equal(rolls,15000);assert.equal(bats,1000);assert.equal(native,204);
 ball.rbRbc27TipSequence++;ball.gmlbullet_throw=false;ball.gmlheight=45;
 assert(!check(line[0]));ball.gmlheight=12;
 assert(!check({...line[0],gmlballdist:25}));assert.equal(rolls,15000);
 assert(check({...line[0],gmlposition:7}));assert(check({...line[0],gmlposition:8}));
 cpu=false;assert(check(line[0]));cpu=true;online=true;assert(check(line[0]));
 online=false;nfl=false;assert(check(line[0]));assert.equal(rolls,15000);
}
console.log('NFL line: 1,000 swats on 15,000 reachable passes, with four rushers and three frames each');
