const fs=require('node:fs'),assert=require('node:assert/strict');
const path=__dirname+'/../game/js/';
const core=require(path+fs.readdirSync(path).find(f=>f.startsWith('pbd5f')));
let size,selected,order,track,actions={},raf,after,fixture;
const labels=[];
const ctx={fillRect(){},fillText(s){labels.push(s);assert(!/undefined|NaN/.test(s))},save(){},restore(){},translate(){}};
const el=()=>({style:{},append(b){if(b.textContent)actions[b.textContent]=b;},setAttribute(){},addEventListener(){},
 replaceChildren(){actions={};},focus(){},showModal(){},remove(){},getContext:()=>ctx,clientWidth:844,clientHeight:390});
const w=global.window={RBC27:{online:()=>false,week:{listen:(_,o)=>after=o.after}},
 RBC27PlayoffCore:core,RBC27Playoffs:{built:()=>size,size:()=>selected},RBC27Rankings:{order:()=>order},
 ds_map_find_value:(m,k)=>m[k],ds_map_set:(m,k,v)=>m[k]=v,ds_list_size:l=>l.length,ds_list_find_value:(l,i)=>l[i],
 gml_Script_s_get_fix_by_competition_id:(a,b,id)=>id===6008?fixture:-4,
 gml_Script_s_is_fix_filled:()=>true,gml_Script_s_is_fix_played:()=>true,gml_Script_s_get_fix_winner_id:()=>30,
 document:{body:el(),createElement:el},Audio:class{constructor(src){track=this;this.src=src;this.currentTime=0}play(){}pause(){this.stopped=true}},
 performance:{now:()=>0},requestAnimationFrame:f=>raf=f,cancelAnimationFrame(){},RBC27Display:{fit:()=>({guiWidth:584,guiHeight:270})}};
require(path+'selection.js');require(path+'campus.js');
for(size of core.SIZES){
 selected=size;
 const teams=Array.from({length:36},(_,uid)=>({uid,name:uid===11?'Notre Dame':'School '+uid,tla:'U'+uid,wins:9,losses:2,
   conference:uid===30?17:uid===28?3:uid===11?7:[4,14,16,17][uid%4],ranking_points:100-uid}));
 order=teams.slice();
 const m={gmlteamlist:teams,gmlschedule:[],gmlweek:15,gmlyear:2,gmlco_mode:true,gmlmap_options:{op_soundfx:1},gmlmyteam_id:3};
 fixture=null;
 after({master:m});
 m.gmlweek++;fixture={home_team:30,away_team:3};
 [order[0],order[1]]=[order[1],order[0]];
 const p=w.RBSelection.build(m);
 assert.equal(p.size,size);assert.equal(p.seeds.length,size);assert.equal(p.out.length,4);
 assert.equal(p.top[0].move,1);assert.equal(p.top[1].move,-1);
 assert.equal(p.conferences[8].winner.uid,30);
 assert.equal(p.byes,({4:0,8:0,12:4,24:8})[size]);
 assert.deepEqual(p.pairs.flat().sort((a,b)=>a-b),Array.from({length:size-p.byes},(_,i)=>p.byes+i+1));
 for(const [a,b] of p.pairs)assert.equal(a+b,size+p.byes+1);
 for(const id of [28,30])assert.equal(p.seeds.some(t=>t.uid===id),size!==4);
 if(size===12)assert(p.seeds.some(t=>t.name==='NOTRE DAME'));
 assert(!p.final);assert(!m.gmlcfp12_seed_uids);
 w.RBCampus.open(m);assert(!actions['SELECTION SUNDAY']);actions['PLAYOFF PICTURE'].onclick();assert(actions['FIRST FOUR OUT']);actions.BACK.onclick();
 selected=core.next(size);
 m.gmlweek=17;m.gmlcfp12_seed_year=2;m.gmlcfp12_seed_schedule=m.gmlschedule;
 m.gmlcfp12_seed_uids=p.seeds.map(t=>t.uid).reverse();
 if(size===4)m.gmlcfp12_seed_uids.push(4,5,6,7,8,9,10,11);
 const official=w.RBSelection.build(m);assert(official.final);
 assert.deepEqual(official.seeds.map(t=>t.uid),m.gmlcfp12_seed_uids.slice(0,size));
 assert.equal(w.RBSelection.format(official),size+' TEAMS  /  NEXT YEAR '+selected);
 m.gmlweek++;order.reverse();delete m.gmlcfp12_seed_uids;
 const later=w.RBSelection.build(m);
 for(const k of ['seeds','out'])assert.deepEqual(later[k].map(t=>t.uid),official[k].map(t=>t.uid));
 w.RBCampus.open(m);actions['SELECTION SUNDAY'].onclick();assert(track.src.includes('selection.mp3'));
 actions.MUTE.onclick();assert(track.muted);
 for(const t of [.2,8,11,17,21]){track.currentTime=t;raf(t*1000)}
 assert(labels.includes('CFP  /  '+size+' TEAMS'));
 const stale=track.onended;actions.SKIP.onclick();assert(track.stopped);assert(actions['FIRST FOUR OUT']);
 actions.REPLAY.onclick();stale();assert(actions.SKIP);track.onended();actions.GAMEDAY.onclick();actions.BACK.onclick();
 m.gmlyear++;m.gmlweek=1;assert(!w.RBSelection.build(m).final);
}
console.log('FBS 4/8/12/24 projections, bids, title results, weekly changes, locked seeds, selection audio controls passed');
