const vm=require('node:vm'),fs=require('node:fs'),assert=require('node:assert/strict');
const teams=Array.from({length:12},(_,uid)=>({uid,name:'School '+uid,tla:'U'+uid,colshirt:'225599',wins:8,losses:1,ranking_points:100-uid}));
const schedule=Array.from({length:6},(_,i)=>({away_team:i*2,home_team:i*2+1,week:3,away_score:-1,home_score:-1}));
const m={gmlteamlist:teams,gmlschedule:schedule,gmlyear:1,gmlweek:3,gmlco_mode:true,gmlmap_options:{op_soundfx:1}};
const winner={n:'Jay Lee',school:'School 1',pos:'QB',line:'30 TD'};
let writes=0,history={},raf,track,modal,actions={},labels=[],after;
const ctx={save(){},restore(){},translate(){},fillRect(){},fillText(s){labels.push(s)}};
const el=()=>({style:{},append(b){if(b.textContent)actions[b.textContent]=b;},setAttribute(){},addEventListener(){},
 replaceChildren(){actions={};},focus(){},showModal(){modal=this;},remove(){modal=null;},getContext:()=>ctx,clientWidth:844,clientHeight:390});
const w={RBC27:{online:()=>false,week:{listen:(id,obj)=>after=obj.after}},RBC27Awards:{history:()=>history},
 ds_map_find_value:(m,k)=>m[k],ds_map_set:(m,k,v)=>{m[k]=v;writes++},ds_exists:()=>true,
 ds_list_size:a=>a.length,ds_list_find_value:(a,i)=>a[i],RBC27Rankings:{order:()=>teams},
 gml_Script_s_get_subdivision:()=>1,RBC27Display:{fit:()=>({guiWidth:584,guiHeight:270})},
 document:{body:el(),createElement:el},Audio:class{constructor(src){this.src=src;track=this;this.currentTime=0}play(){}pause(){this.stopped=true}},
 performance:{now:()=>0},requestAnimationFrame:f=>{raf=f},cancelAnimationFrame(){}};
let draws=0,expire;
const preview={pName:'obj_prematch',DrawGUI(){return ++draws;}};
w.JSON_game={GMObjects:[preview]};
w.RBC27.master=()=>m;
w.document.getElementById=()=>({getBoundingClientRect:()=>({left:0,top:0,width:693,height:390})});
w.setTimeout=fn=>{expire=fn;return 1};w.clearTimeout=()=>{};
vm.runInNewContext(fs.readFileSync(require.resolve('../game/js/campus.js'),'utf8'),{window:w,console});
const api=w.RBCampus;
assert.equal(preview.DrawGUI({rbScene:{}}),1);assert(!actions.GAMEDAY);
m.rbHS=true;preview.DrawGUI({});assert(!actions.GAMEDAY);m.rbHS=false;
m.gmlco_mode=false;m.gmlqb_mode=true;
preview.DrawGUI({});const shortcut=actions.GAMEDAY;assert(shortcut);
preview.DrawGUI({});assert.equal(actions.GAMEDAY,shortcut);
// The supplied 2622 x 1206 phone screenshot has a centered 2144 x 1206 menu.
for(const [left,top,width,height] of [[239,0,2144,1206],[0,0,480,270],[0,96,1024,576]]){
 w.document.getElementById=()=>({getBoundingClientRect:()=>({left,top,width,height})});
 preview.DrawGUI({});
 const s=shortcut.style,k=height/270,x=parseFloat(s.left),y=parseFloat(s.top);
 const half=parseFloat(s.width)/2;
 assert(x-half>left+42*k&&x+half<left+176*k);
 assert(Math.abs(y-top-248*k)<.01);
 assert.equal(parseFloat(s.height),32*k);
 if(width===2144)assert(x-half>425&&x+half<1026&&Math.abs(y-1107)<2);
}
shortcut.onclick();assert(modal&&actions['WATCH PICKS']);actions.BACK.onclick();assert(!modal);
expire();shortcut.onclick();assert(!modal);
m.gmlco_mode=true;m.gmlqb_mode=false;
preview.DrawGUI({});assert.notEqual(actions.GAMEDAY,shortcut);api.hidePregame();

for(const field of ['rbHS'])assert(!api.eligible({...m,[field]:true}));
w.RBC27.online=()=>true;assert(!api.eligible(m));w.RBC27.online=()=>false;
assert(api.eligible({...m,gmlco_mode:false,gmlqb_mode:true}));
schedule[5].neutral_site=1;schedule[0].rivalry_name='State Cup';
const card=api.slate(m);
assert.equal(card.games.length,5);assert.equal(card.games[0].home.id,1);
teams[0].losses=12;
assert.deepEqual(JSON.stringify(api.slate(m)),JSON.stringify(card));assert.equal(writes,1);
api.open(m);assert(!actions.HEISMAN);actions['WATCH PICKS'].onclick();
assert.match(track.src,/campus\.mp3/);actions.MUTE.onclick();assert(track.muted);
for(const t of [1,7.6,12,16,19,23]){track.currentTime=t;raf(t*1000)}
assert(labels.includes('COACH PICKS SCHOOL 1')||labels.includes('COACH PICKS SCHOOL 0'));
const stale=track.onended;
actions.SKIP.onclick();assert(track.stopped);assert(actions.REPLAY);
actions.REPLAY.onclick();stale();assert(actions.SKIP);
modal.oncancel({preventDefault(){}});assert(!modal&&track.stopped);
m.gmlweek=4;schedule[0].away_score=7;schedule[0].home_score=14;
schedule.push({week:4,away_team:0,home_team:3,away_score:-1,home_score:-1});
after({master:m});const next=api.slate(m);
assert(next.records.every(([a,b])=>a+b===1));assert.equal(next.games.length,1);
history={1:{heisman:winner}};
api.open(m);actions['WATCH PICKS'].onclick();assert.match(track.src,/campus-short/);
actions.SKIP.onclick();actions.HEISMAN.onclick();assert.match(track.src,/trophy-short/);
track.currentTime=4.4;raf(4400);assert(labels.includes('JAY LEE'));track.onended();actions.BACK.onclick();
history[1].finalists=[winner,{...winner,n:'Alex'},{...winner,n:'Bob'}];
api.open(m);actions.HEISMAN.onclick();assert.match(track.src,/trophy\.mp3/);
labels=[];track.currentTime=1;raf(1000);assert(labels.includes('THE FINALISTS'));assert.equal(history[1].finalists[0],winner);
actions.SKIP.onclick();actions.BACK.onclick();
m.gmlyear++;assert(api.slate(m).records.every(([a,b])=>!a&&!b));
console.log('Campus selection, picks, season records, mute, skip, replay, saved winners and isolation passed');
