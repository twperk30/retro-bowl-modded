const assert=require('node:assert/strict'),fs=require('node:fs');
const path=__dirname+'/../game/js/';
const run=prefix=>require(path+fs.readdirSync(path).find(f=>f.startsWith(prefix)&&f.endsWith('.js')));
let track,actions={},raf,modal,online=false;
const ctx={fillRect(){},fillText(s){assert(!/undefined|NaN/.test(s))},save(){},restore(){},translate(){}};
const el=()=>({style:{},append(b){if(b.textContent)actions[b.textContent]=b;},setAttribute(){},addEventListener(){},
 replaceChildren(){actions={};},focus(){},showModal(){modal=this;},remove(){if(this===modal)modal=null;},getContext:()=>ctx,clientWidth:844,clientHeight:390});
const w=global.window={RBC27:{feature(){},on:()=>true,master:()=>({gmlmap_options:{op_soundfx:1}}),online:()=>online},
 document:{body:el(),createElement:el},ds_map_find_value:(m,k)=>m[k],
 Audio:class{constructor(url){track=this;this.url=url;this.currentTime=0}play(){}pause(){this.stopped=true}},
 performance:{now:()=>0},requestAnimationFrame:f=>raf=f,cancelAnimationFrame(){},
 RBC27Display:{fit:()=>({guiWidth:584,guiHeight:270})}};
run('p4697');const C=w.RBC27FranchiseCore=run('pb7bd');
C.loadRosterCsv(fs.readFileSync(__dirname+'/../game/html5game/v2/nfl_rosters_v2.csv','utf8'));
run('p105a');run('campus');run('sunday');
const api=w.RBSunday,state=C.create(18,'Broadcast',123);
let bye=false;
for(let week=1;week<=22;week++){
 const before=JSON.stringify(state),show=api.build(state);
 assert(show);assert.equal(show.slate.length,state.weeks[week-1].length);
 assert.deepEqual(api.build(state),show);
 if(week===1)assert(!show.ticker.some(line=>line.startsWith('FINAL')));
 if(week===1)assert.equal(show.picture,null);
 else {
   assert.deepEqual(show.picture.map(c=>c.teams.map(t=>t.id)),week<=18?C.seeds(C.table(state)):state.seeds);
   for(const conf of show.picture){
     assert.equal(conf.teams.filter(t=>t.role!=='OUT').length,week<=19?7:2**(22-week));
     assert.equal(conf.matchups.length,week<=19?3:week===20?2:1);
     if(week===18){
       const next=structuredClone(state);
       next.week=19;
       next.seeds=C.seeds(C.table(state));
       next.weeks[18]=show.picture.flatMap(c=>[1,2,3].map(i=>({away:c.teams[7-i].id,home:c.teams[i].id,a:null,h:null})));
       assert.deepEqual(conf.matchups,api.build(next).picture[conf.name==='NFC'?1:0].matchups);
     }
   }
 }
 if(week===7){
   module.exports=show;
   const sample=structuredClone(show),lines=[];
   sample.featured.home.yards=3584.1766004980664;
   sample.featured.away.yards=2155.9;
   api.frame({...ctx,fillText:s=>lines.push(s)},11,sample,584,270);
   assert(lines.some(s=>s.startsWith('3584 YDS ')));
   assert(lines.some(s=>s.startsWith('2156 YDS ')));
   assert.equal(sample.featured.home.yards,3584.1766004980664);
 }
 if(week<=18&&!C.game(state)){
   bye=true;assert(show.stories.some(([tag])=>tag==='BYE WEEK'));
 }
 for(const game of show.slate){
   assert(game.picks.filter(p=>p.id===game.pick.id).length>=2);
   for(const team of [game.home,game.away]){
     const qb=C.lineup(state,team.id).find(p=>p.pos==='QB');
     assert.equal(qb.name,team.qb);assert.equal(team.yards,qb.seasonStats?.yards||0);
   }
 }
 api.open(state);
 assert(modal&&track.url.includes('sunday.mp3'));
 actions.MUTE.onclick();assert(track.muted);
 for(const t of [.1,5,9,13,17,21,26]){track.currentTime=t;raf(t*1000)}
 const stale=track.onended;
 actions.SKIP.onclick();assert(track.stopped);
 if(week>1){
   actions['PLAYOFF PICTURE'].onclick();
   assert(modal&&actions.AFC&&actions.NFC);
   actions['DESK PICKS'].onclick();
   assert(modal&&actions.MATCHUP);
 }else assert(!actions['PLAYOFF PICTURE']);
 actions.REPLAY.onclick();stale();assert(actions.SKIP);
 track.onended();actions.BACK.onclick();assert(!modal);
 assert.equal(JSON.stringify(state),before);
 C.advance(state);
}
assert(bye);assert.equal(api.build(state),null);
online=true;assert.equal(api.build({...state,phase:'season',week:1}),null);
if(require.main===module)console.log('Sunday Report: 22 weeks including bye, postseason, stats, predictions, controls and save isolation passed');
