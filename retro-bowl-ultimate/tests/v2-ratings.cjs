const fs=require('node:fs'),assert=require('node:assert/strict'),path=require('node:path');
global.window=global;
require('../game/js/p4697bd22435b65b51012f39982547e978ad33f7d093a2535f1dbc245eea89331.js');
const C=require('../game/js/pb7bd4e3a3472db13b75d214aa17f53f420e711eb70e6bb3d8d9df99cff424289.js');
const csv=fs.readFileSync(path.join(__dirname,'../game/html5game/v2/nfl_rosters_v2.csv'),'utf8');
C.loadRosterCsv(csv);
const s=C.create(-1,'Test',412);
const start=csv.trim().split(/\r?\n/).slice(1).map(r=>r.split(','));
assert.equal(s.teams.flat().length,768);
for(const r of start){
 const p=s.teams[Number(r[14])-900000].find(p=>p.name===r[1]+' '+r[2]&&p.pos===r[4]);
 assert.ok(p,r.join(','));
 assert.equal(p.ovr,Number(r[15]));
}
const migrated=JSON.parse(JSON.stringify(s));
for(const p of migrated.teams.flat())delete p.rbAttributes;
C.validate(migrated);
assert.deepEqual(migrated.teams,s.teams);
const once=JSON.stringify(migrated);
C.validate(migrated);
assert.equal(JSON.stringify(migrated),once);
assert(C.weighted('QB',[99,90,60,75])>C.weighted('WR',[99,90,60,75]));
assert(C.retirementChance({age:32,pos:'RB'})>C.retirementChance({age:32,pos:'QB'}));
for(const pos of new Set(C.slots)){
 for(let i=1;i<=99;i++){
  const p=C.rookie({id:i,pos,ovr:i,rbScoutGrade:i,college:{level:'p4'}});
  assert(p.ovr>=65&&p.ovr<=80);
  assert.equal(p.ovr,C.weighted(pos,p.rbAttributes));
  const n=p.ovr;C.rookie(p);assert.equal(p.ovr,n);
 }
}
const qb={id:2,pos:'QB',ovr:75,rbAttributes:[75,75,75,75]};
const before=C.fieldAbilities(qb,C.rating(qb));
qb.rbAttributes=[76,74,75,74];
assert(C.fieldAbilities(qb,C.rating(qb))[0]>before[0]);
function check(s){
 C.validate(s);
 for(const p of [...s.teams.flat(),...s.market,...s.board]){
  assert.equal(C.weighted(p.pos,C.attributes(p)),p.ovr);
  assert(C.validBars(C.abilities(p,C.rating(p))));
 }
}
check(s);
for(let i=0;i<6;i++){
 while(s.phase==='season')C.advance(s);
 assert.equal(s.phase,'renew');check(s);
 const old=s.year;
 C.draft(s,[]);
 assert.equal(s.year,old+1);check(s);
 for(const p of s.teams.flat())assert(!p.seasonStats);
 console.log(s.year,s.teams.flat().length)
}
const team=C.create(0,'Test',123);
const player=team.teams[0].find(p=>p.ovr<85&&C.canDevelop(p,''));
player.rbDevelopmentGames=4;
const values=C.abilities(player,C.rating(player));
const stat=values.slice(0,4).findIndex((v,i)=>v<values[i+4]);
const startOverall=player.ovr,attribute=C.attributes(player)[stat];
C.develop(team,player.id,stat,'');
assert(player.ovr>startOverall&&player.rbAttributes[stat]>attribute);
assert.equal(player.ovr,C.weighted(player.pos,player.rbAttributes));
assert.equal(C.developmentPoints(player),0);
const rival=C.create(-1,'Test',543);
while(rival.phase==='season')C.advance(rival);
const prospect={name:'Test Rookie',pos:'QB',age:22,ovr:98,nflPotential:99,rbScoutGrade:99,
  rbCareerProspect:'test',college:{level:'p4'},bars:[10,10,9,8,10,10,10,10]};
C.draft(rival,[prospect]);
const rookie=[...rival.teams.flat(),...rival.market].find(p=>p.rbCareerProspect==='test');
assert(rookie&&rookie.ovr===80&&rookie.nflPotential===99);
console.log('Opening rosters, migration, progression, season and rookie checks passed');
