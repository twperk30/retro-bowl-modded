// Run with node from any directory. Exercise the actual renewal path in isolation.
const fs = require('node:fs');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const source = fs.readFileSync(require.resolve('../game/js/p832948bb49b860bad2df2547dda42c88f6702c0d5739977782b68e41fda5b86c.js'), 'utf8');
function extract(name) {
  const start = source.indexOf('  function ' + name + '(');
  assert.ok(start >= 0);
  return source.slice(start, source.indexOf('\n  }', start) + 4);
}
for (const explore of [true, false]) for (const persist of [true, false]) {
  const player = {id: 7, rbCareerProspect:'test', years:0, seasonStats:{games:17, yards:4020},
    lastGame:{games:1}, lastGameWeek:18, careerStats:{games:53, yards:12000}};
  const original = {teams:[[player]], market:[], phase:'renew', year:5};
  const ctx = {
    state:original,
    careerStatus:()=>({finished:true,player,entry:{ref:'test'}}),
    gmOffseason(s) {
      s.year++;
      s.phase='season';
      for (const p of s.teams.flat()) {
        delete p.seasonStats;
        delete p.lastGame;
        delete p.lastGameWeek;
      }
    },
    C:{freeAgent:(s,p)=>p, validate:()=>{}},
    writeDynasty:()=>persist, explore
  };
  const run=()=>vm.runInNewContext(extract('careerPlayer')+'\n'+extract('careerRenew')+
    '\ncareerRenew({},explore)',ctx);
  if(persist) assert.equal(run(),true);
  else assert.throws(run,/Could not save next season/);
  assert.equal(player.seasonStats.games,17);
  if (!persist) {assert.equal(ctx.state,original); continue;}
  const roster=ctx.state.teams.flat().concat(ctx.state.market);
  assert.equal(roster.length,1);
  assert.equal(ctx.state.market.length,Number(explore));
  const next=roster[0];
  assert.equal(next.careerStats.games,53);
  assert.equal(next.careerStats.yards,12000);
  for(const key of ['seasonStats','lastGame','lastGameWeek']) assert.equal(next[key],undefined);
}
