const assert=require('node:assert/strict'),mods={};
const R={master:()=>({}),online:()=>false,bothHuman:()=>false,on:()=>true,controller:()=>c,
  modifiers:k=>({add:(name,fn)=>(mods[k]??=[]).push(fn)}),matchEnd:{listen(){}}};
const c={gmlstate:2,gmlpossession:0,gmlhuman_team:0,gmlx_scrim:1100,gmldrivedir:1,gmldown:1,gmlquarter:1,gmlyards:10};
const b={gmlstate:2};
function player(id,pos,x,y,rating,gmloffense=true){return {id,gmlinum:id,gmlposition:pos,x,y,gmloffense,rating,gmlpmap:id};}
const qb=player(1,1,1020,300,8),a=player(2,5,1098,300,8),h=player(3,5,1098,315,7),r=player(4,4,1100,180,9);
const d=player(6,6,1105,300,5,false),db=player(7,8,1105,180,6,false),db2=player(8,8,1170,410,9,false);
const off=[qb,a,h,r],def=[d,db,db2];
const w=global.window={RBC27:R,RBC27DefenseControls:{lib:{currentBall:()=>b}},RBGameplayRatings:{attribute:p=>p.rating},
 GetWithArray:n=>n===108?off:def,YYASSET_REF:n=>n};
const run=(k,v,x)=>mods[k].reduce((v,f)=>f(v,x),v),step=()=>run('match.step',0,c);
require('../game/js/field44.js');
const F=w.RBField;
a.gmltackling=d.id;step();
const resist=()=>run('blocking.resistance',100,{player:a,cont:c,ball:b});
const helped=resist();h.y=365;step();assert(helped>resist());
assert(run('ratings.releaseBurst',1,{player:r,cont:c,ball:b})>1);
b.gmlzvel=-1;b.x=1100;b.y=180;
assert(run('catch.reach',2,{player:r,cont:c,ball:b})>2);
for(let i=0;i<3;i++){
 b.gmlstate=0;step();r.y=180;b.gmlstate=2;step();r.y=205;b.gmlstate=3;step();
 run('catch.completed',0,{player:r,cont:c});F.result(c,{b,caught:true,kind:'pass',yards:9});
}
assert.equal(F.shell(c,2,{}).db,'inside');assert.equal(run('defense.shade',null,{cont:c}).receiver,r);
const by={7:r,8:h};c.rbDefenseCoverage=1;F.shadow(c,by);assert.equal(by[8],r);
c.gmlpossession=1;assert.equal(F.history(c).length,0);c.gmlpossession=0;
R.online=()=>true;assert.equal(resist(),100);assert.equal(run('defense.shade',null,{cont:c}),null);R.online=()=>false;
module.exports={w,F,R,c,b,off,def,d,db,r,qb,a,h,run,step,assert};
