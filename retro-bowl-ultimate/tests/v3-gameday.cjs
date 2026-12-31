const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const [brain,franchise,core]=["pb09cad483d418e8f77a7ef7ad2b0a0d0d1fe795515ae04dc2252b59792343f56.js","p105a639f97a425034bdc03b91e38e7e7fa20947554100241dfbda0c6e4c462fc.js","pb7bd4e3a3472db13b75d214aa17f53f420e711eb70e6bb3d8d9df99cff424289.js"];
const source=file=>fs.readFileSync(require.resolve('../game/js/'+file),'utf8');
const hooks={},buttons=new Map();
let c,online=false,practice=false,labels=[],frames=[],options;
const R={feature(){},knobs(){},hook(){},on:()=>true,value:()=>.5,controller:()=>c,
  master:()=>({gmlgamepractice:practice}),bothHuman:()=>false,online:()=>online,
  modifiers:k=>({add:(id,f)=>hooks[k+id]=f})};
const w={RBC27:R,RBDefense:{},RBC27Difficulty:{brain:()=>4},RBC27Realism:{active:()=>true},RBC27Knobs:{knob:()=>true}};
vm.runInNewContext(source(brain),{window:w});
function call(kind){
  c.rbDefensePlanSerial++;
  for(let i=0;i<3;i++){
    if(kind==='R')hooks['run.readDelaycpuBrainReads'](10,{cont:c});
    else hooks['pass.releasedcpuBrainCount']();
  }
}
const row=()=>hooks['defense.coverageWeightscpuBrainHabits']([25,25,25,25,0],{cont:c});
function script(seq){
  c={gmlhuman_team:0,gmlpossession:0,rbDefensePlanSerial:0};
  for(const k of seq)call(k);
  return row();
}
assert.equal(script('RP'),undefined);
assert(script('RPRP')[0]>25);
assert(script('PRPR')[0]<25);
assert(script('RRPRRP')[0]>25);
call('R');call('R');assert(row()[0]<25);
assert(script('RRPPRRPP')[0]>25);
assert.equal(script('RPPR'),undefined);
online=true;assert.equal(script('RPRP'),undefined);online=false;
practice=true;assert.equal(script('RPRP'),undefined);practice=false;
assert.equal(script(''),undefined);
const C=require('../game/js/'+core);
w.RBC27FranchiseCore=C;
w.RBC27FranchiseMatch={venue:()=>({away:{},home:{}})};
w.RBC27FranchiseRooms={active:()=>true,previewBadge(){},open(view,draw){
  labels=[];frames=[];buttons.clear();
  draw({top(){},sprite(){},prematch:(pair,title,opts)=>{options=opts;return {};},
    btn:(title,x,y,width,click,height)=>{assert(x+width<=480&&y+height<=270);buttons.set(title,click);return {};},
    label:v=>labels.push(String(v)),frame:title=>frames.push(title)});
}};
vm.runInNewContext(source(franchise),{window:w});
function inspect(s){
  const user=s.user,prior=JSON.stringify(s);
  const opts={ball:2,crowd:true,home:1,away:1};
  w.RBC27Franchise.careerPregame(s,opts,{});
  buttons.get('GAMEDAY')();
  assert.equal(frames.length,2);
  assert(labels.includes('MATCHUP TIP'));
  const qb=C.lineup(s,user).find(p=>p.pos==='QB');
  assert(labels.includes(qb.name.slice(0,17)));
  const recent=labels.filter(v=>/^[WLT]  /.test(v));
  assert.equal(recent.length,s.week===1?0:6);
  buttons.get('PREGAME')();assert.equal(options,opts);
  assert.equal(JSON.stringify(s),prior);
  w.RBC27Franchise.openEmbedded(s,{},'pregame');
  buttons.get('GAMEDAY')();assert.equal(frames.length,2);
  buttons.get('PREGAME')();assert(buttons.has('PLAY'));
}
C.loadRosterCsv(fs.readFileSync(__dirname+'/../game/html5game/v2/nfl_rosters_v2.csv','utf8'));
const s=C.create(18,'Test',123);
inspect(s);
while(s.week<7)C.advance(s);
if(!C.game(s))C.advance(s);
inspect(s);
console.log('Sequence reads, duplicate callbacks, career and franchise scouting passed');
module.exports=inspect;
