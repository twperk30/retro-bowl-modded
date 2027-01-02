const assert=require('node:assert/strict');
let online=false,def=[];
const w=global.window={RBC27:{online:()=>online,master:()=>({}),modifiers:()=>({add(){}})},
  GetWithArray:()=>def,YYASSET_REF:id=>id};
require('../game/js/broadcast40.js');
require('../game/js/match-skills.js');
const B=w.RBBroadcast40,c={gmlstate:2,gmldown:1,gmlpossession:0,gmlquarter:2,gmlteam_score:[0,7],gmlyards:10,gmlx_scrim:900,gmldrivedir:1};
const s=B.book(c);
function play(states,yards){
  for(const st of [0,2,...states])B.snap(c,{gmlstate:st,gmlxdead:900+c.gmldrivedir*yards*20});
  B.resolve(c,{},states.at(-1));
}
play([3,5,4],21);assert.match(B.next(c),/21/);assert.equal(B.next(c),null);
play([3,5,8],5);play([3,5,6],5);assert.equal(B.next(c),null);
play([3,5,4],12);assert.match(B.next(c),/4/);
c.gmldown=3;play([3,7],21);play([3,5,4],10);play([11],-4);
assert.match(B.next(c),/1 for 3/);
assert.deepEqual([s.teams[0].comp,s.teams[0].pass,s.teams[0].sacks,s.teams[0].chunk],[5,6,1,1]);
c.gmlstate=3;play([3,5,6],45);c.gmlstate=2;online=true;play([3,7],5);online=false;
c.gmlkicking=1;play([3,5,4],30);c.gmlkicking=0;assert.equal(s.seq,7);
c.gmlpossession=1;c.gmldrivedir=-1;c.gmldown=4;play([5,4],13);
assert.equal(s.teams[1].best,13);play([3,9,5,6],32);assert.equal(s.teams[1].comp,0);
assert.equal(s.highlights.at(-1).label,'INTERCEPTION');
play([5,4],2);Object.assign(c,{gmlquarter:4,gmlminutes:0,gmlseconds:18.2,gmlteam_score:[15,7]});
assert.match(B.next(c),/19 seconds.*two to tie/);
for(let i=0;i<20;i++)play([3,5,4],25);
assert.equal(s.highlights.length,12);assert.equal(s.teams[1].history.length,6);
B.finish(c);assert.equal(B.book(c).seq,0);
const M=w.RBC27MatchSkills,q={x:0,y:0,gmloffense:true,gmlposition:1,id:10};
const r={x:34,y:0,hspeed:-3};def=[r];
const rush=M.pressure(q,c),hit=M.leverage(r,q);
r.hspeed=3;assert(M.pressure(q,c)<rush);assert(M.leverage(r,q)<hit);
r.hspeed=-3;r.gmltackling=8;assert(M.pressure(q,c)<rush);
console.log('Snaps, replays, streaks, late clock, pressure and leverage passed');
