// Offline QB controls. All decisions and observations belong to the current
// controller. Do not write player maps, fixture data or career saves.
(function(w){
'use strict';
const R=w.RBC27,lib=w.RBC27DefenseControls?.lib;
if(!R||!lib||w.RBQuarterback)return;
const sessions=new WeakMap(),rolls=new WeakMap();
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const skill=p=>clamp(+p?.gmlskill||5,1,10);
const dir=c=>+c.gmldrivedir<0?-1:1;
const dist=(p,q)=>Math.hypot(p.x-q.x,p.y-q.y);
const active=c=>c&&!R.online()&&!R.bothHuman?.()&&!R.master()?.gmlgamepractice&&
  !+c.gmlkicking&&+c.gmldown>=1&&+c.gmldown<=4&&+c.gmlpossession===+c.gmlhuman_team;
const holder=b=>b?.gmlholder!=null&&b.gmlholder!==-4?w.GetWithArray(b.gmlholder)?.[0]:null;
const passPlay=(c,b)=>active(c)&&!c.gmlrunning_play&&c.rbOffensePlan?.call!=='run'&&+b?.gmlstate===2&&!b.gmlis_dead;
const defenders=()=>lib.list(lib.ASSET_DEFENSE).filter(d=>d&&!d.gmldead&&!d.gmloffense&&+d.gmlanim!==4);
function session(c){
  if(!sessions.has(c))sessions.set(c,{throws:[],ticks:0});
  return sessions.get(c);
}
function add(name,fn){R.modifiers(name).add('qb35',fn);}
const enabled=()=>w.RBC27Settings?.get('qbMechanics')!==false;
const local=(p,c)=>R.modifiers('control.localPlayer').apply(true,{player:p,cont:c});
const stick={id:null,x:0,y:0,force:0};
let pad,knob,owner,paint;
function center(){
  stick.id=null;stick.force=stick.x=stick.y=0;
  if(knob)knob.style.transform='';
}
function track(e){
  if(e.pointerId!==stick.id)return;
  const dx=e.clientX-stick.cx,dy=e.clientY-stick.cy;
  const distance=Math.hypot(dx,dy),r=clamp(distance/stick.radius,0,1);
  stick.x=dx/(distance||1);stick.y=dy/(distance||1);
  // Leave space for thumb jitter and give walking more of the stick travel.
  const input=clamp((r-.13)/.87,0,1);
  stick.force=input*(.68+.32*input);
  knob.style.transform='translate('+stick.x*r*stick.radius+'px,'+stick.y*r*stick.radius+'px)';
}
// Keep this pointer off the canvas. The engine can then use its first
// input slot for aiming, regardless of which thumb lands first.
function createPad(){
  pad=w.document.createElement('div');
  pad.id='qb-stick';
  pad.style.cssText='position:fixed;z-index:10;top:54%;transform:translateY(-50%);width:clamp(88px,26vmin,144px);aspect-ratio:1;box-sizing:border-box;background:radial-gradient(circle,#0c254488 25%,#08193244 26%,#08193266 65%,#081932aa 66%);border:3px solid #ffffffa6;border-radius:50%;touch-action:none;user-select:none;-webkit-user-select:none;-webkit-touch-callout:none;display:grid;place-items:center';
  knob=w.document.createElement('div');
  knob.style.cssText='pointer-events:none;width:36%;aspect-ratio:1;border:3px solid white;border-radius:50%;background:#103455de;box-shadow:0 3px #08193277';
  pad.append(knob);
  pad.onpointerdown=e=>{
    e.preventDefault();
    if(stick.id!==null)return;
    pad.setPointerCapture(e.pointerId);
    const box=pad.getBoundingClientRect();
    Object.assign(stick,{id:e.pointerId,cx:box.left+box.width/2,cy:box.top+box.height/2,radius:box.width*.34});
    track(e);
  };
  pad.onpointermove=track;
  pad.onpointerup=pad.onpointercancel=pad.onlostpointercapture=e=>{if(e.pointerId===stick.id)center();};
  w.addEventListener('blur',center);
  w.document.addEventListener('visibilitychange',center);
  w.document.body.append(pad);
}
function available(c,b){
  if(!active(c)||!enabled()||!b||w.RBC27PlayCall?.expanded?.()||b.gmlis_dead||+c.gmlstate!==2||w.global?.gmlgamepad||
     w.instance_exists(w.YYASSET_REF(0x4f)))return false;
  const state=+b.gmlstate;
  if(state!==5&&(c.gmlrunning_play||c.rbOffensePlan?.call==='run'||![0,1,2,18].includes(state)))return false;
  const q=state===5||state===2?holder(b):lib.list(lib.ASSET_OFFENSE).find(p=>+p.gmlposition===1&&p.gmloffense);
  return q?.gmloffense&&!q.gmldead&&(state===5?q.gmlqb_rushing:+q.gmlposition===1)&&local(q,c);
}
w.RBC27DefenseControls.onFrame?.((c,b)=>{
  if(!available(c,b)){
    if(owner){center();pad.style.display='none';owner=null;}
    return;
  }
  if(!pad)createPad();
  if(owner!==c){center();owner=c;pad.style.display='grid';}
  const stress=+b.gmlstate===2 ? w.RBC27MatchSkills?.pressure(holder(b),c)||0 : 0;
  const right=w.RBC27Settings.get('qbRight');
  const key=(right?3:0)+(stress>.62?2:stress>.15?1:0);
  if(key===paint)return;
  paint=key;
  pad.style.borderColor=stress>.62?'#ff535c':stress>.15?'#ffcb53':'#ffffffa6';
  pad.style.boxShadow=stress>.15?'0 0 0 4px #10182a88, inset 0 0 14px #ff9b3377':'none';
  pad.style.left=right?'auto':'max(5vw,env(safe-area-inset-left))';
  pad.style.right=right?'max(5vw,env(safe-area-inset-right))':'auto';
});
function drive(q,c,b){
  if(!c||owner!==c||+c.gmlstate!==2||(q.gmltackling&&q.gmltackling!==-4)||
     !enabled()||!active(c)||!b||b.gmlis_dead||
     !q.gmloffense||q.gmldead||holder(b)!==q||!local(q,c))return;
  const passing=passPlay(c,b)&&+q.gmlposition===1;
  if(!passing&&!(stick.id!==null&&+b.gmlstate===5&&q.gmlqb_rushing))return;
  const f=dir(c),gap=(c.gmlx_scrim-q.x)*f;
  if(passing){
    const s=start(c,q,b);
    if(stick.id===null&&!s.manual)return;
    s.manual=true;
    s.moving=stick.force>.15;
    if(gap<=2&&stick.x*f*stick.force>.25)w.gml_Script_s_qb_run(b,c,true);
    else if(gap<=3&&q.hspeed*f>0)q.hspeed=0;
  }
  const dx=+b.gmlstate===2&&gap<=3&&stick.x*f>0?0:stick.x;
  const dy=q.y<=135&&stick.y<0||q.y>=465&&stick.y>0?0:stick.y;
  steer(q,q.x+dx,q.y+dy,stick.force*Math.hypot(dx,dy));
  // Bleed off sprint momentum when easing back to a walk.
  const turn=dx*q.hspeed+dy*q.vspeed<0;
  const brake=stick.force===0?.64:turn?.78:.9+.1*stick.force;
  q.hspeed*=brake;q.vspeed*=brake;
}
add('control.qbStick',(v,{player,cont,ball})=>{
  if(owner)drive(player,cont,ball);
  return v;
});
function start(c,q,b){
  const s=session(c);
  if(s.plan!==c.rbOffensePlan||s.ball!==b||!s.live){
    Object.assign(s,{plan:c.rbOffensePlan,ball:b,live:true,ticks:0,y:q.y,
      manual:false,peak:0,fake:false,bit:false,moving:false});
  }
  return s;
}
function flash(text){
  const doc=w.document;
  if(!doc?.body)return;
  const el=doc.createElement('span');
  el.textContent=text;
  el.style.cssText='pointer-events:none;position:fixed;z-index:9999;top:14%;left:50%;transform:translateX(-50%);color:#ffda64;background:#081e38;padding:6px 10px;font:bold 3vmin RBCOperator8,monospace';
  doc.body.append(el);w.setTimeout(()=>el.remove(),640);
}
// A fake targets one underneath defender. A disciplined defender can
// ignore it. No change to ball ownership, snap timing or attempt counters.
function fake(q,c,b,s){
  s.fake=true;s.fakeAt=s.ticks;
  const angle=Number(b.gmldirec)*Math.PI/180;
  const lane=clamp(q.y-110*Math.sin(angle),144,456);
  const targets=defenders().filter(d=>[7,8,9].includes(+d.gmlposition)&&
    (d.x-q.x)*dir(c)>30&&(d.x-q.x)*dir(c)<240&&Math.abs(d.y-lane)<85);
  targets.sort((a,b)=>Math.abs(a.y-lane)-Math.abs(b.y-lane));
  const d=targets[0];
  if(d&&Math.random()<clamp(.46+.045*(skill(q)-skill(d)),.12,.82)){
    s.bit=true;s.frozen=d;
  }
  flash(s.bit?'PUMP FAKE • BIT!':'PUMP FAKE');
}
// Native steering keeps collision, speed, fatigue and sack rules intact.
function steer(p,x,y,force){
  p.gmljdir=w.point_direction(p.x,p.y,x,y);
  p.gmljforce=force;
}
add('offense.aim',(value,{player:p})=>{
  if(!p||p.gmldead||!p.gmloffense||+p.gmlposition!==5||!enabled())return value;
  const c=R.controller(),b=lib.currentBall();
  if(!passPlay(c,b))return value;
  const q=holder(b);
  if(!q||+q.gmlposition!==1||q.gmldead)return value;
  const s=start(c,q,b),x=+c.gmlx_scrim,f=dir(c);
  if(!Number.isFinite(x))return value;
  if((p.gmltackling&&p.gmltackling!==-4)||+p.gmlanim===4||s.ticks>95)return value;
  // Free linemen shade out around the pocket; once engaged, native blocks
  // take over. Only help against a threat in this lineman's lane.
  let threat=null,best=74;
  for(const d of defenders()){
    if((d.x-q.x)*f<0||Math.abs(d.y-p.y)>38||![6,7].includes(+d.gmlposition))continue;
    const gap=dist(p,d);
    if(gap<best){best=gap;threat=d;}
  }
  if(threat&&best>15){
    const edge=clamp(Math.abs(p.y-s.y)/75,0,1);
    const anchor=x-f*(8+edge*29);
    const tx=f*Math.min(f*threat.x-6,f*anchor);
    steer(p,tx,p.y+.62*(threat.y-p.y),clamp(best/44,.35,1));
  }
  return value;
});
// Reuse the runner's existing distance and time limits. Never stack on
// the Escape trait, apply after the line, or burst through a tackle.
add('ratings.scrambleBurst',(burst,{player:p,cont:c})=>{
  if(burst||!enabled()||!active(c)||!p?.gmlqb_rushing||!p.gmloffense||
     !(dir(c)*(c.gmlx_scrim-p.x)>0)||defenders().some(d=>dist(d,p)<16))return burst;
  const speed=clamp(+p.rbGameplaySpeed||5,1,10);
  return {factor:1.03+.012*speed,distance:30+speed*2,maxSteps:24};
});
add('blocking.resistance',(value,{cont:c,ball:b,player:p,run})=>{
  if(run||!enabled()||!passPlay(c,b)||!p?.gmloffense||+p.gmlposition!==5||!Number.isFinite(value))return value;
  const age=sessions.get(c)?.ticks||0;
  const grade=clamp((+p.gmlstrength||5)/10,0,1);
  return value*clamp(1.03+.17*grade-Math.max(0,age-50)*.0028,.78,1.2);
});
function finish(c,b,outcome){
  const s=sessions.get(c),a=s?.pending;
  if(!a||a.ball!==b)return;
  const depth=Math.round((b.x-a.line)*a.dir/20);
  if(Number.isFinite(depth)&&Number.isFinite(+b.y))s.throws.push({depth,y:+b.y,outcome,
    tipped:+b.rbRbc27DeflectionCount>0,pressure:a.pressure,moving:a.moving,fake:a.fake});
  s.pending=null;
}
add('match.step',(v,c)=>{
  if(!c||R.online())return v;
  const b=lib.currentBall(),old=sessions.get(c);
  if(!b)return v;
  if(old?.pending&&+b.gmlstate!==3){
    const st=+b.gmlstate;
    if(w.RBContact41?.waived(c,b))old.pending=null;
    else if(st===9)finish(c,b,'INT');
    else if(st===7||st===8)finish(c,b,st===8&&holder(b)?.gmloffense?'COMP':'MISS');
    else if([4,5,6].includes(st))finish(c,b,'COMP');
    else old.pending=null;
  }
  if(!passPlay(c,b)||+c.gmlstate!==2){if(old)old.live=false;return v;}
  const q=holder(b);
  if(!q||+q.gmlposition!==1||q.gmldead)return v;
  const s=start(c,q,b);
  s.ticks++;
  if(!enabled()||!local(q,c))return v;
  const pull=Number(b.gmldragdist)||0;
  s.peak=Math.max(s.peak,pull);
  if(!s.fake&&s.peak>=65&&pull>=22&&pull<=s.peak*.5)fake(q,c,b,s);
  if(s.bit&&s.ticks-s.fakeAt<11&&!s.frozen.gmldead){
    const d=s.frozen;
    if(Number.isFinite(d.hspeed))d.hspeed*=.65;
    if(Number.isFinite(d.vspeed))d.vspeed*=.65;
  }
  return v;
});
add('pass.prepare',(v,{ball:b})=>{
  const c=R.controller();
  if(!passPlay(c,b))return v;
  const q=holder(b);
  if(!q||+q.gmlposition!==1)return v;
  const s=start(c,q,b);
  s.release={ball:b,line:+c.gmlx_scrim,dir:dir(c),fake:s.fake,skill:skill(q),
    pace:Math.hypot(+q.hspeed,+q.vspeed),across:(+q.hspeed||0)*dir(c)<-.35,
    moving:enabled()&&s.manual&&Math.hypot(+q.hspeed,+q.vspeed)>.25,pressure:(w.RBC27MatchSkills?.pressure(q,c)||0)>.15};
  return v;
});
add('pass.released',(v,{ball:b})=>{
  const c=R.controller(),s=sessions.get(c),a=s?.release;
  if(!a||a.ball!==b)return v;
  s.release=null;s.live=false;
  if(!active(c)||+b.gmlstate!==3)return v;
  s.pending=a;
  if(a.moving&&Number.isFinite(b.gmldirec)){
    const movement=clamp(a.pace/1.6,.15,1);
    const platform=a.across?1.12:a.pressure?.9:.65;
    b.gmldirec+=(Math.random()-.5)*(4.6-.35*a.skill)*movement*platform;
  }
  return v;
});
// One chance to secure a contested ball, never a second interception
// roll. Native weather, pressure and stadium modifiers still run afterward.
function eligible(c,b,p){
  return active(c)&&p?.gmloffense&&[2,3,4].includes(+p.gmlposition)&&+b?.gmlstate===3&&
    b.gmlzvel<=0&&b.gmlheight>=10&&b.gmlheight<=30&&!+b.gmldropped_time&&p.y>=132&&p.y<=468;
}
add('catch.canSaveBobble',(saved,{cont:c,player:p,ball:b})=>{
  if(saved||!eligible(c,b,p))return saved;
  const seq=b.rbRbc27TipSequence;
  let record=rolls.get(b);
  if(!record||record.seq!==seq){record={seq,tries:new WeakMap()};rolls.set(b,record);}
  if(record.tries.has(p))return record.tries.get(p);
  const nearby=defenders().filter(d=>dist(p,d)<28).sort((a,b)=>dist(p,a)-dist(p,b));
  const edge=p.y<145||p.y>455;
  if(!nearby.length&&!edge)return false;
  const odds=clamp(.12+.045*skill(p)-(nearby.length ? .028*skill(nearby[0]) : 0)-(nearby.length>1 ? .13 : 0),.04,.58);
  const won=Math.random()<odds;
  record.tries.set(p,won);return won;
});
add('catch.completed',(v,{cont:c,player:p,ball:b})=>{
  if(!active(c)||!p?.gmloffense)return v;
  finish(c,b,'COMP');
  if([2,3,4].includes(+p.gmlposition)&&p.y>=132&&p.y<=468&&
    ((p.y<145&&p.vspeed<0)||(p.y>455&&p.vspeed>0))&&skill(p)>=6){
    p.vspeed=0;p.gmljforce=0;
    flash('TOE TAP!');
  }
  return v;
});
function take(c){
  const s=sessions.get(c);
  sessions.delete(c);
  return s?.throws||[];
}
// Chart terminal locations in yards from each snap, normalized for direction.
function chart(rows){
  const doc=w.document,d=doc.createElement('dialog');
  d.setAttribute('aria-label','Passing chart');
  d.style.cssText='background:#07172b;color:white;border:2px solid #5c829e;border-top:5px solid #ffc95c;width:min(92vw,610px);max-height:94dvh;box-sizing:border-box;padding:12px;overflow:auto;text-align:center;font:bold 14px monospace';
  const el=(tag,label,style='')=>{
    const n=doc.createElement(tag);n.textContent=label;n.style.cssText=style;d.append(n);return n;
  };
  const count=k=>rows.filter(a=>a.outcome===k).length;
  el('header','PASS CHART   /   '+count('COMP')+' OF '+rows.length+'   •   '+count('INT')+' INT','color:#ffda64;letter-spacing:1px');
  const cv=el('canvas','','display:block;width:100%;margin:8px auto;max-height:52dvh;object-fit:contain');
  cv.width=1000;cv.height=406;
  const g=cv.getContext('2d');
  const lo=Math.min(-10,...rows.map(a=>Math.floor(a.depth/10)*10));
  const hi=Math.max(40,...rows.map(a=>Math.ceil(a.depth/10)*10));
  const x=yard=>52+(yard-lo)*900/(hi-lo);
  g.fillStyle='#105344';g.fillRect(25,8,950,348);
  g.font='bold 21px monospace';g.textAlign='center';
  for(let yard=lo;yard<=hi;yard+=10){
    g.fillStyle=yard===0?'#ffe173':'#579785';g.fillRect(x(yard),8,3,348);
    g.fillStyle='#d3e8ed';g.fillText(yard===0?'LOS':String(yard),x(yard),386);
  }
  for(const a of rows){
    const u=x(a.depth),v=14+clamp((a.y-132)/336,0,1)*336;
    g.lineWidth=5;g.strokeStyle=a.outcome==='INT'?'#ff7283':a.outcome==='COMP'?'#76ffda':'#fff';
    g.beginPath();
    if(a.outcome==='COMP')g.arc(u,v,9,0,Math.PI*2);
    else if(a.outcome==='INT')g.rect(u-9,v-9,18,18);
    else {g.moveTo(u-8,v-8);g.lineTo(u+8,v+8);g.moveTo(u+8,v-8);g.lineTo(u-8,v+8);}
    g.stroke();
  }
  el('p','○ COMPLETE   × MISS   □ INT   /   AIR YARDS →','margin:4px 0');
  const splits=[['Pressure','pressure'],['Tipped','tipped'],['Moving','moving'],['Pump fake','fake']];
  const details=splits.map(([label,key])=>{
    const a=rows.filter(t=>t[key]);
    return a.length?label+' '+a.filter(t=>t.outcome==='COMP').length+'/'+a.length:'';
  }).filter(Boolean);
  if(details.length)el('p',details.join('  •  '),'color:#8aeede;margin:6px 0');
  el('button','BACK','width:100%;min-height:44px;border:none;color:#09172b;background:#ffda64;font:inherit').onclick=()=>d.close();
  d.onclose=()=>d.remove();
  doc.body.append(d);try{d.showModal();}catch(_){d.remove();}
}
function report(rows){
  if(!rows?.length||R.online())return;
  const final=w.document.getElementById('rb-final');
  if(!final)return chart(rows);
  const button=w.document.createElement('button');
  button.textContent='PASS CHART';button.style.background='#76e6da';
  button.onclick=()=>chart(rows);
  const next=final.querySelector?.('button[autofocus]');
  if(next){
    button.style.cssText=next.style.cssText;
    button.style.background='#76e6da';
    next.removeAttribute('style');
    next.replaceWith(button);
  }
  final.append(next||button);
}
w.RBQuarterback={take,report};
})(window);
