const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
global.window=global;
require('../game/js/p4697bd22435b65b51012f39982547e978ad33f7d093a2535f1dbc245eea89331.js');
const C=require('../game/js/pb7bd4e3a3472db13b75d214aa17f53f420e711eb70e6bb3d8d9df99cff424289.js');
const source=fs.readFileSync(require.resolve('../game/js/p832948bb49b860bad2df2547dda42c88f6702c0d5739977782b68e41fda5b86c.js'),'utf8');
function extract(name){
  const i=source.indexOf('  function '+name+'(');
  assert(i>=0);
  return source.slice(i,source.indexOf('\n  }',i)+4);
}
function exercise(state){
  const x={C,state,root:{},careerAllowed:()=>true,tradeOpen:()=>false,
    writeDynasty:()=>true,writeSoon(){}};
  vm.runInNewContext(['careerPlayer','careerStatus','careerProgress','careerPractice','careerSpend','careerUpgrade','earnPoints'].map(extract).join('\n'),x);
  const player=()=>x.careerPlayer(x.state.rbPlayerCareer.ref).player;
  const entry=()=>x.state.rbPlayerCareer;
  const old=player().ovr, balance=entry().points;
  const cost=old>=95?32:20;
  assert.equal(x.careerStatus().upgrade.cost,cost);
  x.writeDynasty=()=>false;
  assert.throws(()=>x.careerUpgrade(),/save/);
  assert.equal(entry().points,balance);
  x.writeDynasty=()=>true;
  assert(x.careerUpgrade());
  assert.equal(player().ovr,old+1);
  assert.equal(entry().points,balance-cost);
  x.state=JSON.parse(JSON.stringify(x.state));
  assert.equal(x.careerUpgrade(null,cost),false);
  assert.equal(entry().points,balance-cost);
  assert(x.careerSpend(null,3,0));
  assert.equal(player().ovr,old+1);
  for(let i=0;i<2;i++)x.careerPractice(null,'practice',85);
  assert.equal(entry().points,balance-cost-2);
  assert.equal(player().ovr,old+1);
  assert(!x.careerSpend(null,1,-1));
  const wait=old>=95?10:6;
  assert.equal(entry().developmentWait,wait);
  x.state.year++;
  for(let i=1;i<=wait;i++){
    assert(!x.careerUpgrade(null,cost));
    x.earnPoints(i,true);
    x.earnPoints(i,true);
    assert.equal(entry().developmentWait,wait-i);
  }
  assert(x.careerUpgrade(null,cost));
  assert.equal(player().ovr,old+2);
  player().nflPotential=player().ovr;
  entry().developmentWait=0;
  assert(!x.careerUpgrade(null,cost));
  assert.equal(x.careerProgress({spent:2},{ovr:79}).cost,1);
  assert(x.careerProgress({},{ovr:99}).capped);
}
for(const ovr of [91,96]){
  const p={id:1,name:'Test',pos:'QB',ovr,years:2,rbCareerProspect:'one',nflPotential:99};
  exercise({teams:[[p]],phase:'season',year:1,week:1,weeks:[[]],
    rbPlayerCareer:{ref:'one',points:100}});
}
console.log('NFL point costs, training, reload, wait and rollback passed');
module.exports=exercise;
