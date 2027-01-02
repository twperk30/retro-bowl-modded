const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
global.window=global;
require('../game/js/honors');require('../game/js/decisions');
const D=RBDecisions,shows=[];
RBHonors.play=cards=>{shows.push(cards[0]);return true;};
const h={commit:4,fname:'Ty',lname:'Perkins',position:'QB'};
const row={name:'South Carolina',uid:4,offer:true};
const rows=[row,{name:'B',uid:3,offer:false},{name:'C',uid:1,offer:true}];
assert(!D.sign(h,rows[2],rows));
const dir=__dirname+'/../game/js/';
const recruit=fs.readFileSync(dir+fs.readdirSync(dir).find(f=>f.startsWith('pc0b8a')),'utf8');
const test={root:{RBDecisions,requestAnimationFrame:f=>test.next=f},transitioning:true,
 C:{room:()=>test.room,warn:()=>assert.fail()},room:2,st:{rows},o:{h},S:{committed:()=>row},close:()=>test.closed=true};
vm.runInNewContext(recruit.slice(recruit.indexOf('  function finishTransition()'),recruit.indexOf("  // The season's games"))+';finishTransition()',test);
test.next();assert.equal(shows.length,0);
test.room=3;test.next();test.next();assert(test.closed);assert.equal(shows.length,1);
assert.deepEqual(shows[0].options,['C','South Carolina']);assert.equal(shows[0].chosen,1);
assert.equal(shows[0].winner.n,'Ty Perkins');
for(const pick of [1,32,33,224,0]){
 const q=Object.freeze({club:5,entry:Object.freeze({pick,draftClub:pick?18:-1})});
 assert(D.draft(q,'Test QB','QB',id=>{assert.equal(id,18);return 'Philadelphia';}));
 const card=shows.at(-1);
 assert.equal(card.round,Math.ceil(pick/32));assert.equal(card.winner.team,pick?'Philadelphia':'Free agency');
}
assert(!D.draft({entry:{pick:4,draftClub:-1}},'Invalid','QB',()=>assert.fail()));
const g=new Proxy({},{get:()=>()=>{}});
for(const c of shows){
 const card=RBHonors.timeline([c])[0];
 assert.equal(card.end,10);
 for(const width of [480,584,760])for(const t of [0,4.5,4.6,5.5,8,9.99])for(const reduced of [false,true])
   card.scene(g,card,t,width,reduced);
}
console.log('Signing transition, eligible offers, draft boundaries, free agency, motion and viewport tests passed');
