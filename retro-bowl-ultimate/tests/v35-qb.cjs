const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const src=k=>fs.readFileSync(__dirname+'/../game/js/'+k+'.js','utf8');
const hooks={},q={id:77,x:900,y:300,hspeed:0,vspeed:-1,gmlskill:9,gmlposition:1,gmloffense:true};
const d={x:1020,y:300,gmlposition:7,gmlskill:3,hspeed:1,vspeed:1};
const c={gmldown:1,gmlpossession:0,gmlhuman_team:0,gmldrivedir:1,gmlx_scrim:1000,gmlstate:2,rbOffensePlan:{call:'medium'}};
const b={gmlstate:2,gmlholder:77,gmldirec:0,gmlheight:14,gmlzvel:-2};
const line={x:991,y:301,gmloffense:true,gmlposition:5,gmlstrength:9};
const lib={currentBall:()=>b,ASSET_DEFENSE:109,list:()=>[d]};
let frame,pad,enabled=true,right=false,popup=false,online=false,draws=0,roll=.2;
const w={RBC27Settings:{get:k=>k==='qbRight'?right:enabled},
 YYASSET_REF:x=>x,instance_exists:()=>popup,addEventListener(){},
 gml_Script_s_qb_run(){b.gmlstate=5;q.gmlposition=2;q.gmlqb_rushing=true;},
 document:{addEventListener(){},body:{append(el){if(el.id)pad=el}},createElement(){return {
 style:{},append(){},setPointerCapture(){},getBoundingClientRect:()=>({left:0,top:0,width:100,height:100})}}},setTimeout(){},
 RBC27:{online:()=>online,controller:()=>c,master:()=>({}),modifiers:k=>({apply:x=>x,add:(id,f)=>hooks[k]=f})},
 RBC27DefenseControls:{lib,onFrame:f=>frame=f},GetWithArray:id=>id===77?[q]:[],point_direction:(x,y,a,b)=>Math.atan2(y-b,a-x)*180/Math.PI};
vm.runInNewContext(src('qb'),{window:w,Math:Object.assign(Object.create(Math),{random(){draws++;return roll;}})});
const api=w.RBQuarterback,step=()=>hooks['match.step'](null,c),aim=p=>hooks['offense.aim'](null,{player:p});
const block=()=>hooks['blocking.resistance'](10,{cont:c,ball:b,player:line,run:false});
const drive=()=>hooks['control.qbStick'](null,{player:q,cont:c,ball:b});
const down=y=>pad.onpointerdown({preventDefault(){},pointerId:7,clientX:50,clientY:y});
const up=()=>pad.onpointerup({pointerId:7});
frame(c,b);assert.equal(pad.style.right,'auto');w.RBC27PlayCall={expanded:()=>true};frame(c,b);assert.equal(pad.style.display,'none');
w.RBC27PlayCall.expanded=()=>false;frame(c,b);assert.equal(pad.style.display,'grid');
right=true;frame(c,b);assert.equal(pad.style.left,'auto');
down(35);drive();assert(q.gmljforce>0&&q.gmljforce<.5);
pad.onpointermove({pointerId:7,clientX:50,clientY:0});drive();assert.equal(q.gmljforce,1);
pad.onpointercancel({pointerId:7});q.gmljforce=1;drive();assert.equal(q.gmljforce,0);
popup=true;frame(c,b);assert.equal(pad.style.display,'none');popup=false;
enabled=false;frame(c,b);assert.equal(pad.style.display,'none');assert.equal(block(),10);
b.gmldragdist=90;step();b.gmldragdist=38;step();assert.equal(draws,0);
enabled=true;frame(c,b);b.gmldragdist=90;step();b.gmldragdist=38;
for(let i=0;i<15;i++)step();
assert.equal(draws,1);assert(d.hspeed<1);assert.equal(b.gmlstate,2);
aim(line);assert(line.gmljforce>0);
const fresh=block();
for(let i=0;i<120;i++)step();
assert(fresh>block());assert.equal(draws,1);
assert.equal(api.take(c).length,0);
const release=(move,depth,state)=>{
  c.rbOffensePlan={call:'deep'};b.gmlstate=2;b.gmlholder=77;b.gmldirec=0;
  q.x=c.gmlx_scrim-c.gmldrivedir*70;
  step();aim(q);
  if(move.startsWith('ROLL')){down(move==='ROLL UP'?0:100);drive();up();}
  if(move==='ROLL UP')assert(q.gmljdir>0);
  if(move==='ROLL DOWN')assert(q.gmljdir<0);
  hooks['pass.prepare'](null,{ball:b});b.gmlstate=3;b.gmlholder=-4;
  hooks['pass.released'](null,{ball:b});
  assert.equal(b.gmldirec!==0,move.startsWith('ROLL'));
  b.x=c.gmlx_scrim+depth*20*c.gmldrivedir;b.y=140;b.gmlstate=state;
  if(state!==3){step();step();}
};
release('ROLL UP',15,7);c.gmldrivedir=-1;
release('ROLL DOWN',25,9);release('POCKET',-2,3);
const wr={x:b.x,y:138,gmlposition:4,gmloffense:true,gmlskill:9,vspeed:-1};
d.x=wr.x;d.y=wr.y+4;
const ctx={cont:c,player:wr,ball:b},save=()=>hooks['catch.canSaveBobble'](false,ctx);
const start=draws;assert(save());roll=.99;assert(save());assert.equal(draws,start+1);
b.rbRbc27TipSequence=1;assert(!save());
hooks['catch.completed'](false,ctx);assert.equal(wr.vspeed,0);
const rows=api.take(c);
assert.equal(rows.map(a=>a.outcome+a.depth).join(','),'MISS15,INT25,COMP-2');assert.equal(api.take(c).length,0);
wr.y=131;wr.vspeed=-1;hooks['catch.completed'](false,ctx);assert.equal(wr.vspeed,-1);
const burst=a=>hooks['ratings.scrambleBurst'](a,{player:{...q,gmlqb_rushing:true,rbGameplaySpeed:8},cont:c});
assert(burst(null).factor>1);assert.equal(burst(42),42);
b.gmlstate=2;b.gmlholder=77;q.x=1001;frame(c,b);down(50);
pad.onpointermove({pointerId:7,clientX:0,clientY:50});drive();assert.equal(b.gmlstate,5);assert(q.gmlqb_rushing);
up();enabled=false;assert.equal(burst(null),null);enabled=true;
const hidden=()=>{frame(c,b);assert.equal(pad.style.display,'none');};
online=true;hidden();assert.equal(burst(null),null);assert.equal(block(),10);
online=false;c.gmlkicking=1;hidden();assert.equal(block(),10);
c.gmlkicking=0;c.gmlrunning_play=true;assert.equal(block(),10);
c.gmlrunning_play=false;c.gmlpossession=1;hidden();
console.log('QB: one fake, pocket timing, scramble cap, both rollout directions, sideline, catch roll, throw chart and exclusions passed');
// Render both the standalone franchise chart and a final-score button.
const elements=[],paint=[];
let dialog=null,final=null;
function node(tag){
 const el={tag,style:{},setAttribute(){},append(n){elements.push(n)},showModal(){dialog=this},
 close(){this.onclose()},remove(){dialog=null},getContext:()=>({fillRect(){},fillText(){},beginPath(){},
 arc(x,y){paint.push(['circle',x,y])},moveTo(x,y){paint.push(['cross',x,y])},lineTo(){},rect(x,y){paint.push(['square',x,y])},stroke(){}})};
 return el;
}
w.document={body:node('body'),getElementById:()=>final,createElement:node};
api.report(rows);assert(dialog);
assert(paint.every(([,x,y])=>Number.isFinite(x+y)&&x>=0&&x<1000&&y>=0&&y<406));
assert.deepEqual([...new Set(paint.map(x=>x[0]))],['cross','square','circle']);
elements.find(n=>n.textContent==='BACK').onclick();assert(!dialog);
final=node('dialog');api.report(rows);assert(!dialog);
elements.find(n=>n.textContent==='PASS CHART').onclick();assert(dialog);
console.log('Postgame chart coordinates and controls passed');
let topAction;
const next={style:{cssText:'flex:1'},removeAttribute(){},replaceWith(b){topAction=b}};
final.querySelector=()=>next;
api.report(rows);
assert.equal(topAction.textContent,'PASS CHART');
assert.equal(elements.at(-1),next);
assert.equal(typeof topAction.onclick,'function');
