'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const C=require('../js/pb7bd4e3a3472db13b75d214aa17f53f420e711eb70e6bb3d8d9df99cff424289.js');
const read=n=>fs.readFileSync(path.join(__dirname,'../html5game/v2',n),'utf8');
const old=read('nfl_rosters.csv'),precise=read('nfl_rosters_v2.csv');
const prevRows=old.trim().split(/\r?\n/),newRows=precise.trim().split(/\r?\n/);
assert.equal(newRows.length,769);assert.equal(newRows.length,prevRows.length);
assert.equal(newRows[0],prevRows[0]+',Overall');
for(let i=1;i<newRows.length;i++){
  const fields=newRows[i].split(',');
  assert.equal(fields.slice(0,15).join(','),prevRows[i]);
  assert.match(fields[15],/^\d{1,2}$/);
  assert.ok(+fields[15]>=1&&+fields[15]<=99);
}
C.loadRosterCsv(old);
const legacy=C.create(C.SPECTATOR,'Legacy',12345);
const oldPlayers=legacy.teams.flat();assert.equal(oldPlayers.length,768);
const legacySnapshot=JSON.stringify(legacy);
C.loadRosterCsv(precise);
const league=C.create(C.SPECTATOR,'Precise',12345),players=league.teams.flat();
assert.equal(players.length,768);assert.equal(league.teams.length,32);
let differences=0;
for(let i=0;i<players.length;i++){
  const p=players[i],old=oldPlayers[i],fields=newRows[i+1].split(',');
  assert.equal(p.name,fields[1]+' '+fields[2]);
  assert.equal(p.pos,fields[4]);assert.equal(p.id,old.id);
  assert.equal(p.ovr,+fields[15]);
  assert.deepEqual(p.bars,old.bars);
  assert.deepEqual(C.abilities(p,C.rating(p)),p.bars);
  assert.ok(C.validBars(p.bars));assert.equal(p.rbBarsRating,C.rating(p));
  if(p.ovr!==old.ovr)differences++;
}
assert.equal(differences,359);
assert.equal(JSON.stringify(legacy),legacySnapshot);
C.validate(JSON.parse(legacySnapshot));
C.validate(JSON.parse(JSON.stringify(league)));
// New OVR column is validated; bad input must not replace the valid opening.
for(const bad of ['0','100','79.5','abc','']){
 const malformed=newRows.slice();
 malformed[1]=malformed[1].replace(/,\d+$/,','+bad);
 assert.throws(()=>C.loadRosterCsv(malformed.join('\n')),/Invalid NFL player/);
}
assert.equal(C.create(C.SPECTATOR,'Still valid',12345).teams[0][0].ovr,players[0].ovr);
// A real development point still increments the saved overall and anchors bars.
const coached=C.create(0,'Coach',12345),prospect=coached.teams[0].find(p=>C.canDevelop(p,''));
assert.ok(prospect);prospect.rbDevelopmentGames=4;
const a=C.abilities(prospect,C.rating(prospect)),stat=a.findIndex((v,i)=>i<4&&v<a[i+4]),before=prospect.ovr;
C.develop(coached,prospect.id,stat,'');
assert.equal(prospect.ovr,Math.min(99,before+2));
assert.equal(prospect.rbBarsRating,C.rating(prospect));
// The current ratings are not reloaded on rollover.
for(let i=0;i<22;i++)C.advance(league);
assert.equal(league.phase,'renew');C.validate(JSON.parse(JSON.stringify(league)));
console.log('Patch 38: all 768 exact opening OVRs, 359 one-point corrections, unchanged native bars and old saves, safe schema and development PASS.');
