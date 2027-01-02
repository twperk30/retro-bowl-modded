const assert=require('node:assert/strict');
let step,paused=0;
const maps={1:{position:1,rb_franchise_id:101,fname:'Jordan',lname:'Mills',stat_yards:0},
  2:{position:3,rb_franchise_id:202,stat_yards:0},3:{tla:'ABC'},4:{tla:'XYZ'},5:{stat:350}};
const lists={10:[1],11:[2]},c={gmlstate:2,gmlteam_roster:[10,11],gmlhuman_team:0,gmlteam:[3,4]};
const pro={clubs:[0,1],league:{teams:[[{id:101,pos:'QB',name:'Jordan Mills',seasonStats:{yards:4500},careerStats:{yards:6000}}],
  [{id:202,pos:'WR',name:'Other player'}]],rbTeamRecords:{'0:pass_yards':{value:490},'1:rec_yards':{value:155}}}};
const ball={x:550,y:230,gmlstate:2},m={gmlco_mode:true};
global.window={RBC27:{controller:()=>c,modifiers:()=>({add:(id,f)=>step=f}),master:()=>m,online:()=>false},
  RBC27DefenseControls:{lib:{list:()=>[],currentBall:()=>ball}},RBC27FranchiseMatch:{recordState:()=>pro},
  ds_exists:(i,t)=>!!(t===1?maps:lists)[i],ds_map_exists:(i,k)=>k in maps[i],ds_map_find_value:(i,k)=>maps[i][k],
  ds_list_size:i=>lists[i].length,ds_list_find_value:(i,j)=>lists[i][j],
  gml_Script_s_get_record:(a,b,k)=>k==='ui_BestPassGame'?5:-4,
  rbLeagueBook:()=>({'game:pass_yards':{value:554},'season:pass_yards':{value:5000},'career:pass_yards':{value:6000,id:101}}),
  gml_Script_s_pause_is_available:()=>true,gml_Script_s_pause_toggle:()=>{paused++;c.gmlstate=c.gmlstate===2?10:2;},
  requestAnimationFrame:()=>{},setTimeout:()=>{},clearTimeout(){},addEventListener(){},removeEventListener(){}};
let button;
global.document={body:{append(){}},createElement(tag){
  const el={style:{},append(){},remove(){},isConnected:true,getContext:()=>new Proxy({},{get:()=>()=>{}})};
  if(tag==='button')button=el;return el;
}};
require('../game/js/college50.js');
require('../game/js/jumbotron.js');
const {scan,targets}=window.RBJumbotron;
let rows=targets(c,m,pro);
maps[1].stat_yards=490.01;
assert.deepEqual(scan(rows),[]);
maps[1].stat_yards=555.1;
assert.deepEqual(scan(rows).map(h=>[h.type,h.value,h.old]),[['TEAM + NFL',555,554],['NFL',5055,5000]]);
maps[1].stat_yards=566;
assert.deepEqual(scan(rows),[]);
maps[2].stat_yards=254;
assert.equal(scan(rows)[0].name,'Other player');
maps[1].stat_yards=0;
rows=targets(c,m,null);
maps[1].stat_yards=355;
assert.deepEqual(scan(rows),[]); // a save high alone is insufficient
maps[3].name='South Carolina';
maps[1].stat_yards=0;
rows=targets(c,m,null);
maps[1].stat_yards=510;
assert.deepEqual(scan(rows),[]);
maps[1].stat_yards=511;
assert.deepEqual(scan(rows).map(h=>[h.type,h.old]),[['SCHOOL',510]]);
maps[1].stat_yards=734;
assert.deepEqual(scan(rows),[]);
maps[1].stat_yards=735;
assert.deepEqual(scan(rows).map(h=>h.type),['FBS']);
maps[1].stat_yards=0;
rows=targets(c,m,null);
maps[1].stat_yards=735;
assert.deepEqual(scan(rows).map(h=>[h.type,h.old,h.teamOld]),[['SCHOOL + FBS',734,510]]);
maps[1].stat_touchdowns=11;
assert.equal(scan(rows)[0].type,'SCHOOL');
maps[1].stat_touchdowns=12;
assert.equal(scan(rows)[0].type,'FBS');
maps[1].stat_touchdowns=0;
maps[1].stat_yards=0;
step(0,c);maps[1].stat_yards=556;step(0,c);
assert.equal(paused,0);
ball.gmlstate=4;ball.gmlis_dead=true;
for(let i=0;i<10;i++)step(0,c);
assert.equal(c.gmlstate,10);button.onclick();button.onclick();
assert.equal(c.gmlstate,2);assert.equal(paused,2);
console.log('Record thresholds, opponent, Yearbook, dead ball, pause and skip passed');
// A one-TD save high is not a franchise record, and a tied mark must stay silent.
const {teamHigh}=window.RBJumbotron;
for(let i=0;i<32;i++){
  for(const label of ['pass_yards','pass_touchdowns','rush_yards','rush_touchdowns','rec_yards','rec_touchdowns','sacks','int','completions','receptions'])
    assert.ok(teamHigh({},i,label).value>0);
  assert.ok(teamHigh({},i,'rec_touchdowns').value>=3);
  assert.equal(teamHigh({},i,'tackles'),null);
}
assert.equal(teamHigh({},10,'pass_yards').value,497);
assert.equal(teamHigh({},18,'sacks').value,4.5);
assert.equal(teamHigh({},22,'rec_touchdowns').value,5);
assert.equal(teamHigh({},32,'rec_touchdowns'),null);
pro.clubs[1]=18;
pro.league.teams[18]=pro.league.teams[1];
pro.league.rbTeamRecords['18:rec_touchdowns']={value:1};
const rec='18:rec_touchdowns';
window.rbLeagueBook=()=>({'game:rec_touchdowns':{value:5}});
rows=targets(c,m,pro);
for(const n of [1,2,3,4]){
  maps[2].stat_touchdowns=n;
  assert.deepEqual(scan(rows),[]);
}
maps[2].stat_touchdowns=5;
assert.deepEqual(scan(rows).map(x=>[x.type,x.old,x.value]),[['TEAM',4,5]]);
maps[2].stat_touchdowns=6;
assert.deepEqual(scan(rows).map(x=>[x.type,x.old,x.value]),[['NFL',5,6]]);
pro.league.rbTeamRecords[rec].value=7;
assert.equal(teamHigh(pro.league,18,'rec_touchdowns').value,7);
console.log('32 franchise baselines and Eagles 1 to 2 regression passed');
