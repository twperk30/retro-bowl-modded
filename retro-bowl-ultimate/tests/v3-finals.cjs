const assert=require('node:assert/strict');
global.window=global;
const C=require('../game/js/pb7bd4e3a3472db13b75d214aa17f53f420e711eb70e6bb3d8d9df99cff424289.js');
const player={id:17,pos:'RB',age:33,ovr:84,seasonStats:{rush_yards:1452,rush_touchdowns:20}};
const state={year:4,rbAwards:{4:{final:true,allPro:[{id:17}]}}};
const risk=C.retirementChance(player,state);
assert(risk<C.retirementChance(player));
assert(C.retirementChance(player)<C.retirementChance({...player,seasonStats:{}}));
assert(risk<C.retirementChance(player,state,93));
assert(risk<C.retirementChance({...player,seasonStats:{...player.seasonStats,injuryWeeks:8}},state));
assert.equal(C.retirementChance({...player,pos:'QB'},state),0);
const listeners={};
global.RBC27={online:()=>false,master:()=>({gmlweek:7}),matchEnd:{listen:(k,h)=>listeners[k]=h},modifiers:()=>({add(){}})};
global.ds_map_find_value=(id,k)=>id[k];
require('../game/js/p2155fe67800f4efef76dfe8cffc3e0fef8fa26653034171126ad3221e03e9eff.js');
const rows=[0,1].map(()=>({firstChild:{},lastChild:{},style:{}}));
const fields={header:{},h2:{},button:{}};
let active=null;
global.document={
 body:{append:d=>active=d},getElementById:()=>active,
 createElement:()=>({setAttribute(){},querySelector:k=>fields[k],querySelectorAll:()=>rows,
  showModal(){assert.equal(active,this)},close(){this.onclose()},remove(){active=null}})
};
const h=listeners['college/final'];
for(const [side,score,label] of [[0,[21,17],'VICTORY'],[1,[21,17],'DEFEAT'],[0,[7,7],'TIE']]){
 const ctx={inst:{gmlteam_score:score,gmlteam:[{name:'Away'},{name:'Home'}],gmlhuman_team:side}};
 h.after(ctx,h.before(ctx));
 assert.equal(fields.h2.textContent,label);
 assert.deepEqual(rows.map(r=>r.lastChild.textContent),score);
 assert.match(rows[side].firstChild.textContent,/YOU/);
 fields.button.onclick();assert.equal(active,null);
}
for(const [score,flags,ot] of [[[7,73],{},false],[[27,30],{gmlcollege_overtime:true},true],[[17,20],{gmlhad_ot_possession:[1,1]},true]]){
 const ctx={inst:{gmlquarter:5,gmlteam_score:score,gmlteam:[{name:'Away'},{name:'Home'}],gmlhuman_team:1,...flags}};
 h.after(ctx,h.before(ctx));assert.equal(fields.header.textContent.includes('• OT'),ot);fields.button.onclick();
}
RBC27.showFinal(['Dallas','Philadelphia'],[20,26],1,'NFL',7,true);
assert.match(fields.header.textContent,/NFL.*OT/);
assert.equal(fields.h2.textContent,'VICTORY');
fields.button.onclick();
RBC27.online=()=>true;
RBC27.showFinal(['Dallas','Philadelphia'],[20,26],1,'NFL',7);
assert.equal(active,null);
console.log('Veteran retirement and final score handlers passed');
