const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const dir=path.join(__dirname,'../js'),read=p=>fs.readFileSync(path.join(dir,fs.readdirSync(dir).find(n=>n.startsWith(p))),'utf8');
const section=(s,a,b)=>{let start=s.indexOf(a),end=s.indexOf(b,start);assert(start>=0&&end>start);return s.slice(start,end);};
const brain=read('pb09cad'), catching=read('p2a63'), skills=read('match-skills'),ratings=read('p79826');
for(const level of ['college','NFL']){
 let random=.96;
 const c={gmlcomm_stage:11,gmlpossession:0,gmlhuman_team:1,gmldown:1,gmlkicking:0,gmlteam_roster:[4,5],gmlteam_defense:[5,9]};
 const m={gmlgamepractice:0,gmlco_mode:level==='college'}, original=(n)=>n===8?0:2;
 const root={irandom:original,gml_Script_s_get_player_by_position_from_roster:()=>1,ds_exists:()=>true,ds_map_find_value:(map,k)=>k==='skill'?9:10};
 const env=vm.createContext({root,Math:{...Math,max:Math.max,min:Math.min,random:()=>random,},Array,Number});
 vm.runInContext(section(brain,'function patMakeChance','RBC27.hook(\'s_update_commentary\''),env);
 assert(env.patMakeChance(9,10)>.97);assert(env.patMakeChance(1,0)<env.patMakeChance(9,10));
 const r=env.simulatedPat(c,{},()=>root.irandom(8),null,[]);assert.equal(r,1);assert.equal(root.irandom,original);
 random=.999;assert.equal(env.simulatedPat(c,{},()=>root.irandom(8),null,[]),0);
 c.gmlcomm_stage=4;const old=c.gmlteam_defense;
 env.simDefense(c,()=>{assert(c.gmlteam_defense[1]>9);assert.equal(c.gmlteam_defense[0],5);},null,[]);assert.equal(c.gmlteam_defense,old);
 assert.throws(()=>env.simDefense(c,()=>{throw Error('test');},null,[]));assert.equal(c.gmlteam_defense,old);
 const b={gmlstate:3,gmlholder:-4,gmlbullet_throw:true,gmlheight:18,rbRbc27TipSequence:1};
 const dl={gmlposition:6,gmloffense:false,gmlballdist:7,gmlskill:7},wr={gmlposition:4,gmloffense:true,gmlballdist:7};
 let calls=0,bats=0,online=false;
 const mock={root:{gml_Script_s_drop_ball:()=>{bats++;b.gmlzvel=.5;}},Math:{...Math,random:()=>random,max:Math.max,min:Math.min,abs:Math.abs},Number,WeakMap,
   RBC27:{online:()=>online},controller:()=>c,ball:()=>b,scrimmageSnap:()=>true,playerIsCPU:()=>false,
   reachModifiers:{apply:v=>v},saveBobble:{apply:v=>v},completed:{apply:v=>v},receiverCheck:null,bulletRolls:new WeakMap()};
 const ctx=vm.createContext(mock);
 vm.runInContext(section(catching,'function balancedCollision','// ---- Ball skills by position.'),ctx);
 const collide=ctx.balancedCollision(()=>{calls++;return true;});
 random=.5;assert.equal(collide(dl,{}),false);random=.01;assert.equal(collide(dl,{}),false);assert.equal(calls,0);
 b.rbRbc27TipSequence++;random=.15;assert.equal(collide(dl,{}),false);assert.equal(bats,1);assert.equal(collide(dl,{}),false);assert.equal(bats,1);
 b.rbRbc27TipSequence++;random=.01;assert.equal(collide(dl,{}),true);assert.equal(calls,1);
 assert.equal(collide(wr,{}),true);assert.equal(calls,2);
 const mods={}, maps={4:{skill:8},6:{skill:8}},d={gmlposition:6,gmloffense:false,gmlpmap:6,x:200,y:200};
 const w={RBC27:{master:()=>m,online:()=>online,modifiers:n=>({add:(_,f)=>mods[n]=f})},YYASSET_REF:n=>n,GetWithArray:()=>[d],ds_exists:id=>!!maps[id],ds_map_exists:(id,k)=>k in maps[id],ds_map_find_value:(id,k)=>maps[id][k]};
 vm.runInNewContext(skills,{window:w}); const p={gmlposition:4,gmloffense:true,gmlpmap:4,x:100,y:100,gmlintheclear:true,id:7};
 assert(mods['catch.reach'](0,{player:p,cont:c})>2);assert.equal(mods['catch.reach'](0,{player:d,cont:c}),0);
 assert(mods['catch.canSaveBobble'](false,{player:p,cont:c,ball:b}));d.x=105;d.y=105;assert(!mods['catch.canSaveBobble'](false,{player:p,cont:c,ball:b}));
 assert(mods['tackle.strength'](1,{cont:c,attacker:d,target:p,ball:{gmlholder:7}})>1);
 online=true;assert.equal(mods['tackle.strength'](1,{cont:c,attacker:d,target:p,ball:{gmlholder:7}}),1);
 assert(ratings.includes('route ? .94 : 1')&&ratings.includes('if(route)scale=.94;'));
 console.log(level+': PAT odds, temporary defense rating, DL one-roll bullet picks and bats, receiver reach, tackle and mode guards PASS');
}
