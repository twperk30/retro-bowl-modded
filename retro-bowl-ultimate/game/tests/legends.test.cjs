'use strict';
const assert=require('node:assert/strict'), fs=require('node:fs'), path=require('node:path'), vm=require('node:vm');
const L=require('../js/legends.js');
const read=n=>fs.readFileSync(path.join(__dirname,'../js',n),'utf8');
const R=require('../js/pa765a981e5f2c1e2c8a0f1f06b9b1897ecf3d9c4ad76bd6e51c7eead9d2a82a4.js');
const core='pb7bd4e3a3472db13b75d214aa17f53f420e711eb70e6bb3d8d9df99cff424289.js';
const names=[...L.catalog('college'),...L.catalog('nfl')].map(p=>p.name);
assert.equal(new Set(names).size,names.length);
assert.ok(L.catalog('college').some(p=>p.name==='Marcus Lattimore'));
const world={seed:31,year:1,teams:[],market:[]};
const schools=Array.from({length:24},(_,i)=>({uid:i+1,name:'School '+i,state:'SC',open:24,prestige:20+i*3,success:.55,needs:{},tier:1}));
function pool(year){
  const p=R.generate({seed:111,year,schools,userUid:1,options:{starShare:[0,0,0,0,0,1]}});
  p.prospects.forEach(q=>q.name='Generated '+q.id);
  return p;
}
const p=pool(1),before=JSON.stringify(p),oldWorld=JSON.stringify(world);
assert.deepEqual(L.seedCollege(world,p),[]);
assert.equal(JSON.stringify(p),before);
assert.equal(JSON.stringify(world),oldWorld);
assert.equal(L.enabled(world),false);
assert.ok(L.setEnabled(world,true));
const ids=L.seedCollege(world,p);
assert.equal(ids.length,2);
const prior=JSON.parse(before);
assert.equal(p.prospects.length,prior.prospects.length);
p.prospects.forEach((q,i)=>{
  assert.equal(q.id,prior.prospects[i].id);assert.equal(q.pos,prior.prospects[i].pos);
  assert.deepEqual(q.suitors,prior.prospects[i].suitors);
  if(q.rbLegendId){assert.equal(q.stars,5);assert.deepEqual(q.pots,[10,10,10,10]);}
});
assert.deepEqual(L.seedCollege(world,p),ids);
const decoded=R.decode(R.encode(p));
assert.equal(decoded.prospects.length,p.prospects.length);
for(const id of ids){
  const row=L.catalog('college').find(q=>q.id===id),q=decoded.prospects.find(q=>q.name===row.name);
  assert.ok(q);assert.deepEqual(q.bars,row.bars);assert.deepEqual(q.pots,[10,10,10,10]);
}
const reload=JSON.parse(JSON.stringify(world)),p2=pool(2),ids2=L.seedCollege(reload,p2);
assert.equal(ids2.length,2);assert.ok(ids2.every(id=>!ids.includes(id)));
const short={year:3,seed:111,prospects:[{id:1,pos:'QB',stars:3,status:0,name:'Three star'}]};
assert.deepEqual(L.seedCollege(reload,short),[]);
const full=Array.from({length:260},(_,i)=>({name:'Rookie '+i,pos:'QB',ovr:70,rbCareerProspect:i===259?'mine':undefined}));
const draft=L.draftClass(reload,full);
assert.equal(draft.length,260);assert.equal(full.length,260);assert.ok(draft.some(q=>q.rbCareerProspect==='mine'));
assert.equal(draft.filter(q=>q.rbLegendId).length,2);
const oldIds=reload.rbLegends.nfl.map(q=>q.id);reload.year++;
const next=L.draftClass(reload,[]);
assert.equal(next.length,2);assert.ok(next.every(q=>!oldIds.includes(q.rbLegendId)));
L.setEnabled(reload,false);assert.deepEqual(L.draftClass(reload,full),full);
const qb={id:100000,name:'Career QB',pos:'QB',ovr:95,careerStats:{games:180,yards:45000,touchdowns:300}};
const journeyman={id:100001,name:'Journeyman',pos:'QB',careerStats:{games:15,yards:45000}};
assert.ok(L.induct(reload,qb,2));assert.equal(L.induct(reload,qb,2),false);assert.equal(L.induct(reload,journeyman,2),false);
assert.ok(L.induct(reload,journeyman,2,80));assert.equal(L.hall(reload).length,2);
const ol={id:5,name:'Career OL',pos:'OL',ovr:93,careerStats:{games:170}};
L.trackPeak(ol);ol.ovr=55;assert.ok(L.achievement(ol));
const award={n:'College Star',uid:1,school:'School 1',pos:'WR'};
assert.equal(L.collegeHall({1:{allAmerica:[award,award]}}).length,0);
assert.equal(L.collegeHall({1:{allAmerica:[award]},2:{allAmerica:[award]}})[0].aa,2);
assert.equal(L.collegeHall({1:{heisman:award}})[0].heisman,1);
// Execute the actual franchise core and box score in a browser-like VM.
const window={console},ctx=vm.createContext({window,console});
for(const file of ['legends.js','p4697bd22435b65b51012f39982547e978ad33f7d093a2535f1dbc245eea89331.js',core])vm.runInContext(read(file),ctx,{filename:file});
const C=window.RBC27FranchiseCore, A=window.RBC27Legends;
C.loadRosterCsv(fs.readFileSync(path.join(__dirname,'../html5game/v2/nfl_rosters.csv'),'utf8'));
const s=C.create(C.SPECTATOR,'Coach',12345);
assert.ok(!A.enabled(s));A.setEnabled(s,true);
for(const q of s.teams[0]){q.age=48;q.careerStats={games:180,yards:35000,rush_yards:12000,tackles:850,sacks:100};q.ovr=93;}
for(let w=0;w<22;w++)C.advance(s);
assert.equal(s.phase,'renew');assert.ok(A.hall(s).length>0);
const retired=s.teams.flat().filter(q=>q.retired&&A.achievement(q));
assert.ok(retired.length>0);assert.ok(retired.every(q=>A.hall(s).some(h=>h.id===q.id)));
C.draft(s,[{name:'Career Prospect',pos:'QB',ovr:99,age:22,rbCareerProspect:'career1',bars:[9,9,7,9,10,10,10,10]}]);
assert.equal(s.phase,'season');
const roster=[...s.teams.flat(),...s.market];
const legendary=roster.filter(q=>q.rbLegendId);
assert.equal(legendary.length,2);assert.equal(new Set(legendary.map(q=>q.id)).size,2);
assert.ok(roster.some(q=>q.rbCareerProspect==='career1'));
assert.ok(legendary.every(q=>C.validBars(q.bars)));
C.validate(JSON.parse(JSON.stringify(s)));
assert.equal(A.hall(s).some(h=>h.id===retired[0].id),true);
const snapshot=JSON.parse(JSON.stringify(s));assert.ok(A.enabled(snapshot));
assert.equal(snapshot.rbLegends.nfl.length,2);
console.log('Patch 36: historical classes, real recruit serialization, save isolation, real NFL season/retirement/draft, career prospect preservation, and Hall of Fame passed.');
