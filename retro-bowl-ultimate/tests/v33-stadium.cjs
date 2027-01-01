const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const hooks={},m={gmlweek:14,gmlco_mode:true,gmlschedule:1,gmlteamlist:2};
const a={uid:20,rank:5,name:'Clemson',conference:1},h={uid:21,rank:0,name:'South Carolina',conference:1,colshirt:'73000A'};
const context={fixture:{rivalry_name:'South Carolina vs Clemson'}};
const w={RBC27:{master:()=>m,online:()=>false,hook:(k,id,fn)=>hooks[k]=fn,feature(){}},
 RBC27Night:{upcoming:()=>'night'},ds_map_find_value:(map,k)=>map[k],
 rb_crowd_match_context:()=>context,rb_crowd_rank:t=>t.rank,rb_crowd_jersey_rgb:()=>0,
 rb_crowd_fan_rating:()=>80,rb_crowd_game_type:()=>'regular'};
const dir=__dirname+'/../game/js/';
for(const prefix of ['campus','stadium','p5b891','entrance']){
 const file=fs.readdirSync(dir).find(f=>f.startsWith(prefix)&&f.endsWith('.js'));
 vm.runInNewContext(fs.readFileSync(dir+file,'utf8'),{window:w,console});
}
const api=w.RBStadium,teams=[a,h],p=api.describe(m,teams);
assert.equal(p.title,'PALMETTO BOWL');assert.equal(p.label,'BLACKOUT');assert(p.night);
const crowd=w.RBC27DynamicCrowd;
w.rb_crowd_theme=hooks['window.rb_crowd_theme'](()=>({mode:'standard'}));
const desc=crowd.describe({gmlteam:teams},m,crowd.rng(100));
assert.equal(desc.theme.mode,'solid');assert.equal(desc.theme.primary,0x121420);
const fans=crowd.population(desc,crowd.rng(100));
assert(fans.length>0&&fans.every(f=>f.color===0x121420));
const labels=[],colors=new Set(),c={save(){},restore(){},translate(){},scale(){},fillText(s){labels.push(s)},fillRect(){colors.add(this.fillStyle)}};
w.RBTunnel.frame(c,1,teams.map(t=>({...t,primary:'#73000a',shirt:'#ffffff',code:'SC'})),'COLLEGE',584,270,p);
assert(labels.includes('PALMETTO BOWL')&&labels.includes('BLACKOUT  /  NIGHT GAME')&&colors.has('#121420'));
const plan=(home,rank=13)=>api.plan('Elsewhere',home,'',false,false,'day',8,rank,0x222244);
assert.equal(plan('Penn State').label,'WHITEOUT');
assert.equal(plan('Tennessee').theme.mode,'checker');
assert.equal(plan('Oregon').theme.mode,'stripe');
assert.equal(plan('Oregon',0).theme,null);
assert.equal(api.rivalry('X','Y','FCS guarantee'),'');
assert.equal(api.rivalry('Auburn','Alabama'),'IRON BOWL');
assert(api.upset(p,[17,20]));assert(!api.upset(p,[20,17]));
assert(!api.upset({...p,hr:19},[17,20]));assert(api.upset({...p,hr:20},[17,20]));
context.neutral=true;
const neutral=api.describe(m,teams);assert(!neutral.theme&&!api.upset(neutral,[0,7]));
assert.equal(crowd.describe({gmlteam:teams},m,crowd.rng(2)).theme.mode,'split');
for(const field of ['rbHS','gmlgamepractice'])assert.equal(api.describe({...m,[field]:true},teams),null);
w.RBC27.online=()=>true;assert.equal(api.describe(m,teams),null);
w.RBC27.online=()=>false;w.RBC27FranchiseMatch={active:()=>true};assert.equal(api.describe(m,teams),null);
let count=0,raf;
w.performance={now:()=>0};w.requestAnimationFrame=fn=>raf=fn;
w.document={createElement:()=>({style:{},isConnected:true,setAttribute(){},getContext:()=>({fillRect(){count++}})})};
const dialog={open:true,insertBefore(){},querySelector(){}};
api.storm(dialog,p);raf(300);assert(count>100);const first=count;dialog.open=false;raf(500);assert.equal(first,count);
raf=null;w.matchMedia=()=>({matches:true});api.storm(dialog,p);assert.equal(raf,null);
console.log('Rivalry, lighting, crowd rendering, eligibility and home upset checks passed');
