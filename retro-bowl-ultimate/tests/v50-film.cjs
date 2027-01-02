const {w,F,R,c,b,step,assert,off,def}=require('./v44-field.cjs');
const store=new Map(),lib=w.RBC27DefenseControls.lib;
w.localStorage={setItem:(k,v)=>store.set(k,v),getItem:k=>store.get(k)};
w.RBC27Saves={active:()=>1};
Object.assign(lib,{ASSET_OFFENSE:108,ASSET_DEFENSE:109,list:id=>id===108?off:def});
c.gmlteam=[1,2];c.gmlteam_score=[35,28];
w.ds_exists=()=>true;w.ds_map_exists=(id,k)=>k==='name';w.ds_map_find_value=id=>['','A','B'][id];
const listeners=[];
R.matchEnd.listen=(k,h)=>listeners.push(h);
delete require.cache[require.resolve('../game/js/field44.js')];
require('../game/js/field44.js');
require('../game/js/jumbotron.js');
require('../game/js/identity47.js');
require('../game/js/film50.js');
const field=w.RBField;
function play(){
 b.gmlstate=0;step();b.x=1120;b.y=205;b.gmlstate=2;step();
 b.x=1300;field.result(c,{b,kind:'pass',caught:true,yards:24});
}
for(let i=0;i<6;i++)play();
const film=w.RBFilm.summary(c);
assert.equal(film.clips.length,4);
assert.equal(film.clips[0].frames[0].x,1120);
assert.equal(film.clips[0].frames[1].x,1300);
assert.equal(w.RBFilm.tendency(c),'deep');
listeners[0].before({inst:c});
assert.equal(w.RBFilm.summary(c),film);
assert.equal(store.size,1);
assert(![...store.values()][0].includes('frames'));
play();
assert.equal(w.RBFilm.summary(c).past.margin,7);
assert.equal(field.shell(c,2,{}).db,'off');
assert.match(w.RBFilm.story(c,[]).line,/won by 7/);
const items=[];
let drawn=0;
w.document={createElement:()=>({style:{},getContext:()=>new Proxy({},{get:()=>()=>drawn++})})};
w.performance={now:()=>0};w.requestAnimationFrame=fn=>fn(4200);
w.RBFilm.attach({append:(...a)=>items.push(...a),isConnected:true},film,['A','B']);
items[2].onclick();assert(drawn>100);
listeners[0].before({inst:c});
w.RBC27Saves.active=()=>2;play();assert.equal(w.RBFilm.summary(c).past,null);
console.log('Play capture, clip limit, postgame retention, rendering, adaptive rematch and slot isolation passed');
// A long non-scoring gain and a turnover survive a blowout.
function record(yards,td=false,intercept=false){
 b.gmlstate=0;step();b.gmlstate=2;step();
 field.result(c,{b,kind:'pass',yards,caught:!intercept,td,intercept});
}
record(82);record(0,false,true);
for(const n of [28,45,76,77])record(n,true);
const post=w.RBFilm.summary(c);
assert.deepEqual(post.clips.map(k=>k.yards),[82,0,77,76]);
assert.match(post.clips[1].title,/INT/);
const queue=[],ui=[];
w.requestAnimationFrame=fn=>queue.push(fn);
w.RBFilm.attach({append:(...a)=>ui.push(...a),isConnected:true},post,['A','B']);
ui[2].onclick();queue.shift()(800);
ui[1].onclick();queue.shift()(900);assert.equal(queue.length,0);
ui[1].onclick();queue.shift()(3500);assert.equal(queue.length,0);
ui[1].onclick();queue.shift()(100);assert.equal(queue.length,1);
const {run,r}=require('./v44-field.cjs');
for(const dir of [-1,1]){
 c.gmldrivedir=dir;b.gmlstate=0;step();b.gmlstate=5;step();
 Object.assign(r,{x:1200,y:230,hspeed:dir*3});
 def.forEach((p,i)=>Object.assign(p,{x:r.x-dir*(80+70*i),y:230}));
 const aim=p=>run('run.pursuitTarget',{x:r.x,y:r.y},{cont:c,player:p,carrier:r}).y;
 assert.equal(aim(def[0]),230);
 assert(aim(def[1])>230&&aim(def[2])<230);
 def[1].x=r.x-20*dir;assert.equal(aim(def[1]),230);
 R.online=()=>true;assert.equal(aim(def[2]),230);R.online=()=>false;
}
