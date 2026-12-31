const assert=require('node:assert/strict'), fs=require('node:fs'), vm=require('node:vm');
const source=fs.readFileSync(__dirname+'/../js/match-form.js','utf8');
function setup(level) {
  const mods={},hooks={},maps={1:{attitude:75,condition:100,stamina:3},2:{attitude:75,condition:100,stamina:9},3:{attitude:10,condition:100,stamina:5}};
  const c={gmlpossession:0,gmlhuman_team:0,gmldown:1,gmlkicking:0,gmlquarter:1,gmlplay_start:1,gmldrivedir:1,gmlx_scrim:1000};
  const players=[{id:11,gmlpmap:1,gmlposition:2,gmlinum:2,gmloffense:true},{id:22,gmlpmap:2,gmlposition:7,gmlinum:7,gmloffense:false}];
  const master={gmlco_mode:level==='college',gmlgamepractice:0};
  const env={online:false,ball:null};
  const w={RBC27:{online:()=>env.online,master:()=>master,controller:()=>c,modifiers:n=>({add:(_,fn)=>{mods[n]=fn;}}),hook:(n,_,fn)=>{hooks[n]=fn;}}, RBDefense:{ball:()=>env.ball},ds_exists:m=>!!maps[m],ds_map_exists:(m,k)=>k in maps[m],ds_map_find_value:(m,k)=>maps[m][k],GetWithArray:()=>players,YYASSET_REF:x=>x};
  vm.runInNewContext(source,{window:w});
  const form=w.RBC27MatchForm, rating=mods['ratings.matchSetup'], resolve=mods['play.resolved'];
  const fields=()=>({gmlmy_accel:1,rbOffenseSpeedCap:10,rbGameplaySpeedBuff:1,gmlskill:10,gmlstrength:10,gmlmy_tackle_limit:10});
  const fresh=p=>{Object.assign(p,fields()); rating(false,{player:p,cont:c});return p;};
  const play=(holder,yards,state=4)=>{env.ball={gmlxdead:1000+yards*20,gmlstate:state};c.gmlplay_start++;resolve(false,{ball:env.ball,cont:c,holder,state});};
  return {w,c,players,maps,master,env,form,resolve,fresh,play,hooks};
}
for (const level of ['college','NFL']) {
  const {w,c,players,maps,master,env,form,resolve,fresh,play,hooks}=setup(level);
  const [runner,defender]=players;
  const before=JSON.stringify(maps);
  assert.equal(fresh(runner).gmlskill,10);
  play(runner,25);
  assert.ok(form.read(runner,c).momentum>0);
  assert.ok(form.read(defender,c).momentum<0);
  const load=form.read(runner,c).load, momentum=form.read(runner,c).momentum;
  resolve(false,{ball:env.ball,cont:c,holder:runner,state:4});
  assert.equal(form.read(runner,c).load,load);
  assert.equal(form.read(runner,c).momentum,momentum);
  for(let i=0;i<12;i++)play(runner,6);
  assert.ok(form.read(runner,c).load>form.read(defender,c).load);
  assert.ok(fresh(runner).gmlmy_accel<1);
  assert.ok(fresh(defender).gmlmy_accel<1);
  assert.ok(fresh(runner).gmlmy_accel>=0.875);
  c.gmlquarter=3;
  assert.ok(form.read(runner,c).load<load+12);
  let tired=form.read(runner,c).load;
  players.splice(0,1);
  for(let i=0;i<3;i++)play(defender,0);
  assert.ok(form.read(runner,c).load<tired);
  c.gmlpossession=1; // flip actual teams; not keyed on the human toggle
  const cpu={id:33,gmlposition:4,gmlinum:4,gmloffense:true,gmlpmap:3};players.push(cpu);
  const moraleSkill=fresh(cpu).gmlskill; maps[3].attitude=75;
  assert.ok(fresh(cpu).gmlskill>moraleSkill); maps[3].attitude=10;
  play(cpu,30,8); // sideline gain
  assert.ok(form.read(cpu,c).momentum>0); assert.equal(form.read(cpu,c).momentum,-form.read(defender,c).momentum);
  env.ball={gmlstate:3,gmlholder:-4,gmlxdead:1000};c.gmlplay_start++;
  const pick=hooks.s_receive_ball(p=>{env.ball.gmlstate=5;env.ball.gmlholder=p.id;});
  const old=form.read(cpu,c).momentum;
  pick(defender);
  const picked=form.read(cpu,c).momentum;
  assert.ok(picked<old);
  resolve(false,{ball:env.ball,cont:c,holder:defender,state:4});
  assert.equal(form.read(cpu,c).momentum,picked);
  assert.equal(JSON.stringify(maps),before);
  env.online=true;assert.equal(fresh(cpu).gmlskill,10);assert.equal(form.read(cpu,c),null);
  env.online=false;master.gmlgamepractice=1;assert.equal(fresh(cpu).gmlmy_accel,1);
  master.gmlgamepractice=0;c.gmlquarter=1;assert.equal(form.read(cpu,c).load,0);
  console.log(level+': momentum, workload, substitutions, morale, interception deduplication, halftime, mode isolation, save safety passed');
}
