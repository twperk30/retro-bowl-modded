const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const src=prefix=>fs.readFileSync(__dirname+'/../game/js/'+fs.readdirSync(__dirname+'/../game/js').find(n=>n.startsWith(prefix)),'utf8');
let online=false,hook;
const map={skill:7,strength:7,speed:7,stamina:7};
const w={RBC27:{modifiers:()=>({add(){},apply:v=>v}),on:()=>false,online:()=>online,feature(){},knobs(){},
 hook(name,id,fn){if(name==='s_create_match_message')hook=fn;}},
 RBDefense:{},GetWithArray:()=>[],YYASSET_REF:x=>x,ds_map_find_value:(m,k)=>m[k],ds_exists:()=>true,
 gml_Script_s_get_attribute:(a,b,m,k)=>m[k]};
const context={window:w};
vm.runInNewContext(src('p79826'),context);
const F=w.RBGameplayRatings;
function play(pos=1,off=true,p={}) {
 Object.assign(p,{gmlpmap:map,gmlposition:pos,gmloffense:off,gmlmy_throw_power:0,gmlmy_kick_power:0});
 F.apply(p);return p;
}
const keys=['skill','strength','speed','stamina'];
const school=play();
assert.equal(school.gmlskill,F.gameplayRating(7));
function set(a){
 const s=src('pe0e54');
 const field=s.slice(s.indexOf('var nfl=!even'),s.indexOf('if(p.rb_franchise_id!=null){'));
 assert(field.includes('rb_nfl_field'));
 vm.runInNewContext(field,{even:false,native:map,p:a?{rb_franchise_id:0,rbNFL:a}:{},ds_map_set:(m,k,v)=>m[k]=v});
}
let prev;
for(let n=1;n<=99;n++){
 set(keys.map(()=>n));
 const q=play(),db=play(8,false);
 assert.equal(q.rbProRatings.skill,n);
 const vals=[q.gmlskill,q.gmlstrength,q.gmlmy_accel,q.gmlstamina,q.gmlmy_throw_power,db.rbOffenseSpeedCap,db.gmlmy_tackle_limit,play(10).gmlmy_kick_power];
 if(prev)vals.forEach((v,i)=>assert(v>prev[i],'rating '+n+' metric '+i+' = '+v+' vs '+prev[i]));
 prev=vals;
}
set([78,90,76,66]);const qb=play();
set([79,90,76,66]);const next=play();
assert(next.gmlskill>qb.gmlskill);assert.equal(qb.gmlmy_throw_power,next.gmlmy_throw_power);
assert.equal(qb.gmlmy_accel,next.gmlmy_accel);
online=true;assert.equal(play().rbProRatings,null);online=false;
set(null);play(1,true,qb);assert.equal(qb.gmlskill,school.gmlskill);assert.equal(qb.rbProRatings,null);
assert.deepEqual(keys.map(k=>map[k]),[7,7,7,7]);
vm.runInNewContext(src('press.js'),context);
const message={};w.GetWithArray=()=>[message];
const emit=hook((a,b,n)=>{message.gmlsub_text=a;return n;});
for(const [label,expect] of [['T FISHER 1 YDS','T FISHER 1 YD'],['T FISHER 11 YDS','T FISHER 11 YDS'],['T FISHER 21 YDS','T FISHER 21 YDS'],['A 1 VERGE','A 1 VERGE']]){
 assert.equal(emit(label,null,6),6);assert.equal(message.gmlsub_text,expect);
}
console.log('All 99 NFL steps, school fallback, roster reuse, online exclusion and yard grammar passed');
