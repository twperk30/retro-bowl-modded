const assert=require('node:assert/strict');
const random=Math.random;Math.random=()=>.99;
let c,b,d,p,map,online=false,pro=false,human=false;
const mods={};
const w=global.window={
 RBC27:{controller:()=>c,online:()=>online,bothHuman:()=>human,master:()=>({}),
  modifiers:k=>({add:(name,f)=>(mods[k]??=[]).push(f)}),layer(){},matchEnd:{listen(){}}},
 RBC27DefenseControls:{lib:{currentBall:()=>b}},RBC27FranchiseMatch:{active:()=>pro},
 gml_Script_s_kick_ball:b=>b.gmlholder.gmlpmap.stat_attempts++,gml_Script_s_check_ball_collision:()=>true,gml_Script_s_check_tackling:()=>true,gml_Script_s_start_replay:(c,o,n)=>n,
 ds_map_find_value:(m,k)=>m[k],ds_map_set:(m,k,v)=>m[k]=v,ds_exists:()=>true
};
require('../game/js/contact41.js');
require('../game/js/broadcast40.js');
const run=(k,ctx,val=0)=>mods[k].reduce((a,f)=>f(a,ctx),val);
const step=()=>run('match.step',c),reach=()=>run('tackle.reach',{args:[d,p,b,c]},1);
const replay=n=>w.gml_Script_s_start_replay(c,c,n);
const stats=()=>w.RBBroadcast40.book(c).teams;
function setup(dir=1){
 c={gmlstate:2,gmldown:4,gmlpossession:0,gmlquarter:3,gmldrivedir:dir,gmlx_scrim:1300+dir*200,gmlscrimmage:10};
 map={stat_attempts:4,stat_int:1};
 b={gmlstate:2,gmlholder:{id:1,gmlposition:1,gmlpmap:map},x:c.gmlx_scrim,y:300,gmlzvel:-2,gmlheight:26};
 p={id:2,x:c.gmlx_scrim+400*dir,y:300,gmloffense:true,gmlposition:3,gmlcollsize:10};
 d={id:3,x:p.x-6*dir,y:300,gmlposition:8,hspeed:2*dir};
 step();
}
function pass(){
 run('pass.prepare',{ball:b});map.stat_attempts++;b.gmlstate=3;b.gmlholder=-4;step();
}
function grab(){reach();p.gmltackling=d.id;d.gmltackling=p.id;}
function arrive(){b.x=p.x-c.gmldrivedir*24;step();}
function miss(){b.gmlstate=7;step();c.gmldown=5;replay(0);}
for(pro of [true,false])for(const dir of [-1,1]){
 setup(dir);pass();grab();arrive();miss();replay(0);
 assert.equal(c.gmldown,1);assert.equal(c.gmlscrimmage,pro?30:25);
 assert.equal(map.stat_attempts,4);assert.equal(stats()[1].flags,1);assert.equal(stats()[0].plays,0);
 setup(dir);grab();for(let i=0;i<7;i++)step();pass();miss();
 assert.equal(c.gmlscrimmage,pro?15:20);
}
setup();pass();p.hspeed=2;reach();step();arrive();miss();assert.equal(c.gmldown,1);
setup();pass();grab();arrive();
assert.equal(w.gml_Script_s_check_ball_collision(d),false);
assert.equal(w.gml_Script_s_check_ball_collision(p),true);
b.gmlstate=9;map.stat_int++;step();
assert.equal(replay(3),0);assert.equal(map.stat_int,1);assert.equal(stats()[0].picks,0);
for(const mode of ['online','two','tipped','late','stationary','unreachable','blocker','passing by','jump']){
 online=mode==='online';human=mode==='two';setup();pass();
 if(mode==='late')b.x=p.x;
 if(mode==='stationary')d.hspeed=0;
 if(mode==='blocker')p.gmlte_blocking=true;
 if(mode==='jump')d.gmlanim=10;
 if(mode==='passing by'){p.hspeed=2;reach();step();p.x+=5;}else grab();
 if(mode==='tipped')b.rbRbc27DeflectionCount=1;
 if(mode!=='unreachable')arrive();
 miss();assert.equal(c.gmldown,5,mode);assert.equal(map.stat_attempts,5);
}
setup();pass();grab();arrive();b.gmlstate=5;b.gmlholder=p.id;step();
run('catch.completed',{player:p,ball:b,cont:c});
d.x=p.x+4;assert.equal(reach(),1);
d.id=4;assert.equal(reach(),-10);
d.gmlanim=5;d.gmltackling=-4;d.gmlnearest_opp=p.id;
assert.equal(w.gml_Script_s_check_tackling(d),undefined);
for(let i=0;i<8;i++)step();
assert.equal(w.gml_Script_s_check_tackling(d),true);
assert.equal(reach(),1);
b.gmlstate=4;step();replay(0);assert.equal(stats()[1].flags,0);assert.equal(stats()[0].comp,1);
let ol=[],ds=[];
w.YYASSET_REF=x=>x;
w.GetWithArray=k=>k===108?ol:k===109?ds:[...ol,...ds].filter(x=>x.id===k);
const label=()=>w.RBBroadcast40.book(c).highlights.at(-1)?.label;
function presnap(){
 b.gmlstate=0;step();step();b.gmlstate=1;step();miss();
}
for(const dir of [1,-1]){
 setup(dir);c.gmlyards=8;ds=[{x:c.gmlx_scrim-10*dir,y:250}];presnap();
 assert.match(label(),/OFFSIDES/);assert.equal(c.gmldown,4);assert.equal(c.gmlyards,3);
 setup(dir);c.gmlyards=3;ds=[{x:c.gmlx_scrim-10*dir,y:250}];presnap();
 assert.equal(c.gmldown,1);
 setup(dir);ol=[{x:c.gmlx_scrim+8*dir,hspeed:2*dir,gmlposition:5,y:255}];ds=[];presnap();
 assert.match(label(),/FALSE START/);assert.equal(c.gmlyards,15);assert.equal(c.gmlscrimmage,5);
 setup(dir);ol=[{x:c.gmlx_scrim-9*dir,gmlposition:5,y:250}];ds=[{x:c.gmlx_scrim-10*dir,y:250}];presnap();
 assert.match(label(),/ENCROACHMENT/);ol=[];ds=[];
}
setup();b.gmlholder.x=1520;pass();miss();assert.match(label(),/ILLEGAL FORWARD/);assert.equal(c.gmldown,5);
for(const age of [2,15]){
 setup();Object.assign(b.gmlholder,{x:1450,y:250});pass();b.x=1570;
 ds=[{x:1457,y:250,hspeed:-2}];for(let i=0;i<age;i++)step();miss();
 assert.equal(stats()[1].flags,Number(age===15));
}
ds=[];
for(pro of [false,true]){
 setup();pass();p.hspeed=2;d.x=p.x+6;d.hspeed=0;
 run('tackle.reach',{args:[p,d,b,c]});p.gmltackling=d.id;d.gmltackling=p.id;
 step();step();arrive();miss();
 assert.match(label(),/OFFENSIVE PASS INTERFERENCE/);assert.equal(stats()[0].flags,1);
 assert.equal(c.gmldown,4);assert.equal(c.gmlyards,pro?20:25);
}
setup();
const lineman={id:50,gmlposition:5,gmloffense:true,x:1500,y:250,gmltackling:51};
ol=[lineman];ds=[{id:51,x:1506,y:255,gmltackling:50}];
for(let i=0;i<120;i++)step();
assert.equal(w.RBContact41.waived(c,b,7),false);
ds[0].x=1492;for(let i=0;i<8;i++)step();miss();
assert.match(label(),/OFFENSIVE HOLDING/);assert.equal(c.gmlscrimmage,0);
ds[0].x=1506;b.gmlstate=0;step();b.gmlstate=2;step();ds[0].x=1492;
for(let i=0;i<15;i++)step();miss();assert.equal(stats()[0].flags,1);
ol=[];ds=[];pro=true;
setup();b.gmlholder.x=1400;b.gmlholder.y=300;ds=[{x:1414,y:300,hspeed:-2}];
pass();b.x=1430;b.gmlheight=4;for(let i=0;i<6;i++)step();miss();assert.match(label(),/GROUNDING/);
ds=[];ol=[{gmlposition:5,x:1550}];setup();pass();arrive();miss();assert.match(label(),/INELIGIBLE/);
setup();pass();b.x=1495;step();miss();assert.equal(stats()[0].flags,0);
ol=[];setup();grab();for(let i=0;i<4;i++)step();pass();miss();assert.match(label(),/ILLEGAL CONTACT/);
setup();b.gmlholder.x=1450;b.gmlholder.y=250;pass();b.x=1600;
ds=[{x:1457,y:250,hspeed:-2}];for(let i=0;i<15;i++)step();
b.gmlstate=5;b.gmlholder=p.id;step();run('catch.completed',{player:p,ball:b,cont:c});
b.gmlstate=4;step();c.gmlscrimmage=30;replay(0);assert.equal(c.gmlscrimmage,40);assert.equal(stats()[0].comp,1);
assert.equal(stats()[1].penaltyYards,10);
setup();ds=[{id:8,gmlposition:6,x:1904,y:300}];ol=[p];b.gmlstate=4;b.gmlholder=p.id;
Math.random=()=>0;step();replay(0);assert.match(label(),/FACEMASK/);assert.equal(c.gmlscrimmage,25);
setup();ds=[{id:8,gmlposition:6,x:1510,y:250}];ol=[{id:7,gmlposition:5,x:1490,y:250}];
presnap();assert.match(label(),/FALSE START/);assert.equal(c.gmlscrimmage,5);
b.gmlstate=0;step();step();b.gmlstate=1;step();miss();assert.equal(stats()[0].flags,1);
Math.random=random;
Math.random=()=>0;
setup();c.gmlkicking=1;w.gml_Script_s_kick_ball(b);b.gmlstate=15;
assert.equal(replay(7),0);assert.equal(c.gmlkicking,0);assert.equal(map.stat_attempts,4);
assert.match(label(),/ROUGHING THE KICKER/);assert.equal(c.gmldown,1);
setup();const tx={receivingTeam:1};assert.equal(w.RBContact41.punt(c,tx,-20),-30);
assert.equal(w.RBContact41.punt(c,tx,-30),-30);assert.equal(stats()[1].flags,1);
setup();online=true;assert.equal(w.RBContact41.punt(c,{receivingTeam:0},-10),-10);online=false;
// Seeded model check. Exercise the eligibility windows across drives,
// using legal blocks. No real fouls injected in this sample.
let seed=41;
Math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
setup();
const counts={};
for(let i=0;i<100000;i++){
 c.gmldown=1+i%4;c.gmlyards=10;c.gmlscrimmage=10;c.gmlpossession=(i>>3)%2;
 c.gmlminutes=i%8?1:0;c.gmlquarter=4;
 const drive=stats().reduce((n,a)=>n+a.flags,0);
 b.gmlstate=0;b.gmlholder=-4;
 ol=[{id:7,gmlposition:5,x:1490,y:250,gmltackling:8,gmloffense:true},p];
 ds=[{id:8,gmlposition:6,x:1498,y:250,gmltackling:7},{id:9,gmlposition:8,x:1894,y:300,hspeed:2}];
 step();step();b.gmlstate=1;step();b.gmlstate=2;
 for(let j=0;j<4;j++)step();
 if(w.RBContact41.waived(c,b,7)||i%4===0)miss();
 else {b.gmlstate=i%7?4:8;b.gmlholder=p.id;step();replay(0);}
 if(stats().reduce((n,a)=>n+a.flags,0)>drive){
   const k=label().split(' / ')[0];counts[k]=(counts[k]||0)+1;
 }
}
Math.random=random;
const total=Object.values(counts).reduce((n,a)=>n+a,0);
assert(total>1000&&total<3500);assert(!Object.keys(counts).some(k=>/HOLDING/.test(k)));
console.log('4.1 contact and enforcement passed.',total,'simulated flags per 100000 synthetic snaps',counts);
