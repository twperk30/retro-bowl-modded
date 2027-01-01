const fs=require('node:fs'),assert=require('node:assert/strict');
global.window=global;
const dir=__dirname+'/../game/js/';
const load=id=>require(dir+fs.readdirSync(dir).find(f=>f.startsWith(id)));
const weeks={},callbacks=[];
global.RBC27={week:{listen:(id,fn)=>weeks[id]=fn},online:()=>false,knobs(){},feature(){},modifiers:()=>({add(){}})};
load('p4697');const C=load('pb7bd');
C.loadRosterCsv(fs.readFileSync(dir+'../html5game/v2/nfl_rosters_v2.csv','utf8'));
global.RBC27Awards=load('p9214');
global.RBC27ProNewsCore=load('pf956');
load('pf8cf');load('honors');
const A=global.RBHonors,s=C.create(1,'Test',412);
while(s.week<18)C.advance(s);
assert(!s.rbAwards?.[1]);
C.advance(s);const saved=JSON.stringify(s.rbAwards[1]);
const awards=A.nfl(s.rbAwards[1]);
assert(awards.length>=3);
assert.equal(awards.at(-1).winner.id,s.rbAwards[1].mvp[0].id);
const pending=global.setTimeout;
global.document={};global.setTimeout=f=>callbacks.push(f);
while(s.week<22){
  const prev=s.week;C.advance(s);A.pro(s,prev);
  assert.equal(callbacks.length,s.week===22?1:0);
}
assert.equal(JSON.stringify(s.rbAwards[1]),saved);
C.validate(JSON.parse(JSON.stringify(s)));
C.advance(s);A.pro(s,22);assert.equal(callbacks.length,1);
assert.equal(A.nfl({final:false}).length,0);
const a={n:'Test Winner',school:'Test'},entry={heisman:a,finalists:[a,{n:'Other'}]};
global.RBC27Awards.history=()=>({4:entry});
const roll=weeks.honors37.after;
for(const slots of [4,8,12,24]){
  const m={gmlco_mode:true,gmlfirst_week_postseason:15,gmlextra_weeks_endofseason:2,slots,gmlweek:16};
  const count=callbacks.length;
  roll({master:m,year:4,week:15});assert.equal(callbacks.length,count);
  m.gmlweek++;roll({master:m,year:4,week:16});assert.equal(callbacks.length,count+1);
  m.gmlweek++;roll({master:m,year:4,week:17});assert.equal(callbacks.length,count+1);
}
global.setTimeout=pending;
assert.equal(A.college(entry)[0].winner,a);assert.equal(entry.finalists[0],a);
console.log('Awards lock after week 18, pre-title NFL show, college rollover and archive integrity passed');
