// Single-player scrimmage only. Observe real route engagements and leave
// both the catch roll and the first legal tackle to the engine.
(function(w){
'use strict';
const R=w.RBC27,L=w.RBC27DefenseControls?.lib;
if(!R||!L)return;
const snaps=new WeakMap(),alignments=new WeakMap(),games=new WeakMap();
const pro=()=>!!(w.RBC27FranchiseMatch?.active?.()||w.RBC27HighSchools?.proSelection?.());
const players=asset=>w.YYASSET_REF?Object.values(w.GetWithArray(w.YYASSET_REF(asset))||{}):[];
const offense=()=>players(0x6c),defense=()=>players(0x6d);
const engaged=(a,b)=>id(a.gmltackling)===id(b)&&id(b.gmltackling)===id(a);
const motion=p=>Math.hypot(+p.hspeed||0,+p.vspeed||0);
const closing=(a,b)=>((b.x-a.x)*(+a.hspeed||0)+(b.y-a.y)*(+a.vspeed||0))/Math.max(.1,dist(a,b));
const id=x=>Number(x?.id??x);
const receiver=p=>p?.gmloffense&&!p.gmldead&&[2,3,4].includes(+p.gmlposition)&&!p.gmlte_blocking&&!p.rbOffenseLeadBlock;
const solo=c=>c&&!R.online()&&!R.bothHuman?.()&&!R.master()?.gmlgamepractice;
const offline=c=>solo(c)&&!+c.gmlkicking&&!c.rbLivePunt;
const active=c=>offline(c)&&+c.gmlstate===2&&+c.gmldown>=1&&+c.gmldown<=4;
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const instance=k=>typeof k==='object'&&k?.id!=null?k:id(k)>0?w.GetWithArray(k)?.[0]:null;
function series(c){
  if(!games.has(c))games.set(c,{serial:0,last:-10,holds:[-10,-10]});
  const game=games.get(c);game.serial++;
  return game;
}
function start(c,b){
  const s={game:series(c),need:+c.gmlyards||10,blocks:new Map(),b,down:+c.gmldown,o:+c.gmlpossession,dir:+c.gmldrivedir,line:+c.gmlx_scrim,
    spot:+c.gmlscrimmage,quarter:+c.gmlquarter,tick:0,grabs:new Map()};
  snaps.set(c,s);return s;
}
function state(c,b){
  const s=snaps.get(c);
  return s&&s.b===b&&!s.closed&&s.o===+c.gmlpossession?s:null;
}
function notice(line){
  const doc=w.document;
  if(!doc?.body)return;
  doc.getElementById('flag41')?.remove();
  const el=doc.createElement('div');el.id='flag41';el.textContent=line;
  el.style.cssText='position:fixed;top:16%;left:50%;transform:translateX(-50%);z-index:12;pointer-events:none;background:#251d39;color:#ffdc59;border-bottom:3px solid #ffdc59;font:3vmin RBCOperator8,monospace;line-height:1.45;padding:1.2vmin 2vmin;text-align:center;white-space:pre';
  doc.body.append(el);w.setTimeout(()=>el.remove(),1900);
}
// Yardage is signed from the offense's perspective. Use the native
// incomplete-ball path for whistles so a nullified play never scores.
function call(s,kind,amount,first=false,stop=false,loss=false){
  if(s.flag||!Number.isFinite(amount)||!amount||!Number.isFinite(s.spot)||Math.abs(s.spot)>=50)return;
  const against=amount<0?s.o:1-s.o;
  if(kind.endsWith('HOLDING')){
    if(s.game.serial-s.game.holds[against]<8)return;
    s.game.holds[against]=s.game.serial;
  }
  const limit=amount<0?(50+s.spot)/2:(50-s.spot)/2;
  const yards=kind==='DEFENSIVE PASS INTERFERENCE'?amount:Math.sign(amount)*Math.min(Math.abs(amount),limit);
  s.game.last=s.game.serial;
  s.flag={kind,yards,against,first,stop,loss};
  notice('FLAG  /  '+kind);
}
function flag(s,kind,depth){
  const nfl=pro(),goal=50-s.spot;
  if(kind==='DEFENSIVE HOLDING')call(s,kind,nfl?5:10,true);
  else call(s,kind,Math.min(nfl?depth:Math.min(depth,15),Math.max(goal/2,goal-(nfl?1:2))),true);
}
// One draw per opportunity, never per frame or per nearby player.
// The weights are per 10,000 eligible plays, not percentages per player.
// No invented holding calls. Contact and alignment evidence take priority.
function rare(s,phase,rows,scale=1){
  if(s.flag||s[phase]||s.game.serial-s.game.last<5)return;
  s[phase]=true;
  let roll=Math.random()*10000/scale;
  for(const [weight,kind,yards,first=false] of rows){
    if((roll-=weight)>=0)continue;
    call(s,kind,yards,first,phase!=='finishRoll'&&phase!=='kickRoll');
    return;
  }
}
function discipline(p){
  const skill=Math.max(1,Math.min(10,+p?.gmlskill||5));
  return 1+(5-skill)*.055;
}
function presnapRoll(s,c){
  const front=offense().filter(p=>+p.gmlposition===5&&!p.gmldead);
  const rush=defense().filter(d=>+d.gmlposition===6&&!d.gmldead);
  if(!front.length||!rush.length)return;
  const loud=s.down>=3,late=+c.gmlquarter>=2&&+c.gmlminutes===0;
  const sub=s.game.lastSide!==s.o||s.down===1;
  s.game.lastSide=s.o;
  rare(s,'alignmentRoll',[
    [(loud?56:36)*discipline(front[0]),'FALSE START',-5],
    [(loud?39:24)*discipline(rush[0]),'OFFSIDES',5],
    [9,'ENCROACHMENT',5],[8,'NEUTRAL ZONE INFRACTION',5],
    [late?12:0,'DELAY OF GAME',-5],[sub?8:0,'TOO MANY MEN ON DEFENSE',5],
    [sub?5:0,'ILLEGAL SUBSTITUTION',-5],[6,'ILLEGAL FORMATION',-5],
    [c.gmlrunning_play?0:5,'ILLEGAL MOTION',-5],[sub?4:0,'ILLEGAL SHIFT',-5],
    [loud?3:0,'DISCONCERTING SIGNALS',5],[2,'SIDELINE INTERFERENCE',-5]
  ]);
}
function tackleRoll(s,b,st){
  const p=instance(b.gmlholder);
  if(!p?.gmloffense)return;
  const d=defense().filter(d=>!d.gmldead&&dist(d,p)<20).sort((a,z)=>dist(a,p)-dist(z,p))[0];
  if(!d)return;
  const behind=(p.x-d.x)*s.dir>1,edge=st===8||p.y<=140||p.y>=460;
  const high=motion(d)>1.7||+d.gmlanim===5;
  rare(s,'finishRoll',[
    [st===4?55:0,'FACEMASK',15,true],
    [behind&&st===4?34:0,'HORSE COLLAR',15,true],
    [edge?65:0,'LATE HIT',15,true],
    [high?25:0,'UNNECESSARY ROUGHNESS',15,true],
    [high&&s.caught&&!pro()?12:0,'TARGETING',15,true],
    [high&&s.caught&&pro()?12:0,'HIT ON DEFENSELESS RECEIVER',15,true],
    [st===4?7:0,'TRIPPING',15,true],
    [s.down>=3?5:0,'UNSPORTSMANLIKE CONDUCT',15,true],
    [s.down>=3?4:0,'TAUNTING',15,true]
  ],discipline(d));
}
function passFouls(s,b){
  if(s.flag||!s.origin||b.rbRbc27DeflectionCount>0)return;
  // An uncovered lineman must actually be downfield at release, and the
  // pass must cross the line. Screens and engaged blockers are exempt.
  if(s.ineligible&&(b.x-s.line)*s.dir>20)
    call(s,'INELIGIBLE DOWNFIELD',-5,false,true);
  if(s.pressure&&b.gmlzvel<0&&b.gmlheight<6&&(b.x-s.line)*s.dir< -20&&
      s.tick-s.release>=5&&!offense().some(p=>receiver(p)&&dist(b,p)<95)){
    const loss=(s.line-s.origin.x)*s.dir/20;
    if(loss>0&&loss<50+s.spot)call(s,'INTENTIONAL GROUNDING',-Math.max(pro()?10:0,loss),false,true,true);
  }
}
// Sample the final pre-snap alignment, before the first legal rush step.
function alignment(c,b){
  const dir=+c.gmldrivedir,line=+c.gmlx_scrim;
  const prev=alignments.get(c);
  const ol=offense().filter(p=>!p.gmldead&&+p.gmlposition===5);
  const ds=defense().filter(d=>!d.gmldead);
  const off=ds.find(d=>(d.x-line)*dir< -5);
  const jump=ol.find(p=>(p.x-line)*dir>5&&p.hspeed*dir>1);
  const touch=off&&ol.some(p=>dist(p,off)<8);
  const kind=touch?'ENCROACHMENT':off&&jump?'NEUTRAL ZONE INFRACTION':off?'OFFSIDES':jump?'FALSE START':null;
  alignments.set(c,{b,line,dir,kind,stable:prev?.b===b&&prev.line===line&&prev.dir===dir});
}
function snapFoul(s,c){
  const a=alignments.get(c);alignments.delete(c);
  if(!a?.stable||a.b!==s.b||a.line!==s.line||a.dir!==s.dir)return;
  if(!a.kind){presnapRoll(s,c);return;}
  call(s,a.kind,a.kind==='FALSE START'?-5:5,false,true);
}
// A legal face-up block can last the entire play. Only track a blocker
// still latched on after a defender has actually passed his outside hip.
function blocks(s){
  for(const p of offense()){
    if(+p.gmlposition!==5||p.gmldead||!(id(p.gmltackling)>0)){s.blocks.delete(p);continue;}
    const d=instance(p.gmltackling);
    if(!d||d.gmloffense||d.gmldead||!engaged(p,d)){s.blocks.delete(p);continue;}
    let g=s.blocks.get(p);
    const past=(p.x-d.x)*s.dir;
    if(!g||g.d!==d){g={d,front:false,ticks:0};s.blocks.set(p,g);}
    if(past<=0)g.front=true;
    if(g.front&&s.tick>=4&&s.tick<30)rare(s,'blockRoll',[
      [10,'ILLEGAL HANDS TO THE FACE',5,true],[8,'HANDS TO THE FACE - OFFENSE',-10],
      [past>3?16:0,'BLOCK IN THE BACK',-10],[past>3?4:0,'CLIPPING',-15],
      [s.tick>8?4:0,'CHOP BLOCK',-15],[4,'ILLEGAL LOW BLOCK',-15],
      [3,'BLINDSIDE BLOCK',-15],[3,'TRIPPING - OFFENSE',-15]
    ],discipline(p));
    if(!g.front||past<6||Math.abs(p.y-d.y)<3||dist(p,d)>18){g.ticks=0;continue;}
    if(!g.ticks)g.x=d.x;
    if(++g.ticks>=8&&(g.x-d.x)*s.dir<1&&motion(d)<.65)call(s,'OFFENSIVE HOLDING',-10,false,true);
  }
}
function passer(s,b){
  const q=s.q;if(!q||q.gmldead||s.tick-s.release<12||dist(q,s.origin)>26)return;
  for(const d of defense()){
    if(d.gmldead||id(d.gmltackling)>0&&id(d.gmltackling)!==id(q))continue;
    if(dist(d,q)<9&&closing(d,q)>1.45&&dist(d,b)>36){
      call(s,'ROUGHING THE PASSER',15,true);return;
    }
  }
}
function push(s,p,d,b){
  if(!receiver(p)||!d||d.gmloffense||d.gmldead||![7,8,9].includes(+d.gmlposition)||
     (p.x-s.line)*s.dir<20||dist(p,d)>=+d.gmlcollsize||dist(b,p)<=24||dist(b,d)<=24||
     closing(p,d)<1.45||closing(d,p)>.3||+b.rbRbc27DeflectionCount>0)return;
  if(!s.push)s.push={p,d,at:s.tick,x:d.x,y:d.y,held:0};
}
function reviewPush(s,b){
  const g=s.push;if(!g)return;
  if(s.tick-g.at>10||!receiver(g.p)||+b.rbRbc27DeflectionCount>0){s.push=null;return;}
  if(engaged(g.p,g.d))g.held++;
  if(!g.held){s.push=null;return;}
  if(g.held>=3&&b.gmlzvel<0&&b.gmlheight<=32&&Math.min(dist(b,g),dist(b,g.p))<=28)
    call(s,'OFFENSIVE PASS INTERFERENCE',pro()?-10:-15,false,true);
}
// A closing defender has to initiate a grab or stop a route. A nearby DB,
// crossing paths, blocking assignments or playing the ball are insufficient.
function track(s,d,p,b){
  if(!receiver(p)||!d||d.gmloffense||d.gmldead||![7,8,9].includes(+d.gmlposition)||
     p.y<132||p.y>468||+d.gmlanim===10||+b.rbRbc27DeflectionCount>0)return;
  const depth=(p.x-s.line)*s.dir/20;
  const dx=p.x-d.x,dy=p.y-d.y,gap=dist(p,d);
  if(depth<=1||gap>=+p.gmlcollsize||gap<.01)return;
  const close=((+d.hspeed||0)*dx+(+d.vspeed||0)*dy)/gap;
  if(close<.45||close<=-((+p.hspeed||0)*dx+(+p.vspeed||0)*dy)/gap)return;
  const air=+b.gmlstate===3;
  if(!air&&depth<=5)return;
  if(air&&(dist(p,b)<=22||dist(d,b)<=22||b.gmlzvel<=0&&b.gmlheight<12))return;
  if(s.grabs.get(d)?.p===p)return;
  s.grabs.set(d,{d,p,vx:+p.hspeed||0,vy:+p.vspeed||0,x:p.x,y:p.y,depth,air,at:s.tick,held:0});
}
function review(s,b,st){
  for(const [d,g] of s.grabs){
    const linked=id(d.gmltackling)===id(g.p)&&id(g.p.gmltackling)===id(d);
    if(linked)g.held++;
    // A hard cut-off can stop the route without starting a tackle.
    const age=s.tick-g.at,speed=Math.hypot(g.vx,g.vy);
    if(g.air&&age===2&&speed>1&&dist(d,g.p)<+g.p.gmlcollsize&&
       (g.p.x-g.x)*g.vx+(g.p.y-g.y)*g.vy<.5*speed*speed)g.blocked=true;
    if((!g.held&&!g.blocked&&(!g.air||age>=2))||age>12||!receiver(g.p)||+b.rbRbc27DeflectionCount>0){
      s.grabs.delete(d);continue;
    }
    if(!g.air){
      if(g.held>=7&&dist(g.p,g)<4&&motion(g.p)<.7)s.hold=g.depth;
      else if(g.held>=4&&dist(g.p,g)<3&&pro())s.illegal=true;
      if(!linked||st===3)s.grabs.delete(d);
    }else if((g.held||g.blocked)&&st===3&&b.gmlzvel<0&&b.gmlheight<=32&&b.gmlheight>=3&&
        Math.min(dist(b,g.p),dist(b,g))<=28){
      flag(s,'DEFENSIVE PASS INTERFERENCE',g.depth);
    }
  }
  if(st===3&&s.hold)flag(s,'DEFENSIVE HOLDING',s.hold);
}
R.modifiers('match.step').add('contact41',(v,c)=>{
  if(!c)return v;
  const b=L.currentBall(),st=+b?.gmlstate;
  if(!b||st===0||st===18){
    snaps.delete(c);
    if(st===0&&active(c))alignment(c,b);else alignments.delete(c);
    return v;
  }
  if(!active(c)||![1,2,3,5].includes(st)||b.gmlis_dead)return v;
  let s=state(c,b);
  if(!s&&st!==5){s=start(c,b);snapFoul(s,c);}
  if(!s)return v;
  s.tick++;
  if(st===2&&!s.flag)blocks(s);
  if(st===3&&!s.flag){passer(s,b);reviewPush(s,b);passFouls(s,b);}
  if((st===2||st===3)&&!s.flag&&!c.gmlrunning_play)review(s,b,st);
  return v;
});
R.modifiers('pass.prepare').add('contact41',(v,{ball:b})=>{
  const c=R.controller();
  if(active(c)&&b&&!c.gmlrunning_play){
    const s=state(c,b)||start(c,b),q=instance(b.gmlholder);
    if(+q?.gmlposition===1&&q.gmlpmap&&q.gmlpmap!==-4&&w.ds_exists(q.gmlpmap,1)){
      s.map=q.gmlpmap;
      s.attempts=+w.ds_map_find_value(s.map,'stat_attempts');
      s.picks=+w.ds_map_find_value(s.map,'stat_int');
    }
    if(+q?.gmlposition===1){
      s.q=q;s.release=s.tick;s.origin={x:q.x,y:q.y};
      s.ineligible=offense().some(p=>+p.gmlposition===5&&!p.gmldead&&!(id(p.gmltackling)>0)&&
        (p.x-s.line)*s.dir>(pro()?20:60)+5);
      s.pressure=Math.abs(q.y-300)<48&&defense().some(d=>!d.gmldead&&dist(d,q)<22&&closing(d,q)>.5);
      if((q.x-s.line)*s.dir>10)call(s,'ILLEGAL FORWARD PASS',-5,false,true,true);
    }
    if(s.hold)flag(s,'DEFENSIVE HOLDING',s.hold);
    else if(s.illegal)call(s,'ILLEGAL CONTACT',5,true);
  }
  return v;
});
R.modifiers('catch.completed').add('contact41',(v,{player:p,cont:c,ball:b})=>{
  if(!active(c)||!receiver(p)||!b||id(b.gmlholder)!==id(p))return v;
  const s=state(c,b)||start(c,b);
  if(!s.caught){
    s.caught=p;s.when=s.tick;s.grabs.clear();
    // Force a fresh lane read on the first AI-controlled step.
    p.rbVisionNext=0;
  }
  return v;
});
function fresh(s,p,b){
  return s&&p&&s.caught===p&&+b.gmlstate===5&&id(b.gmlholder)===id(p)&&!b.gmlis_dead&&s.tick-s.when<8;
}
R.modifiers('tackle.reach').add('contact41',(value,ctx)=>{
  const [d,p,b,c]=ctx.args;
  if(!c||!b||!d)return value;
  if(d.gmloffense){
    if(+b.gmlstate===3&&active(c)&&!b.gmlis_dead){
      const live=state(c,b);if(live&&!live.flag)push(live,d,p,b);
    }
    return value;
  }
  if(!receiver(p))return value;
  const s=state(c,b);if(!s||!active(c))return value;
  if(!s.flag&&!c.gmlrunning_play&&[2,3].includes(+b.gmlstate)&&!b.gmlis_dead)track(s,d,p,b);
  if(!fresh(s,p,b))return value;
  if(id(p.gmltackling)>0&&id(p.gmltackling)!==id(d))return -Number(p.gmlcollsize);
  // A trailer must reach the receiver, not just the edge of his sprite.
  const trailing=(p.x-d.x)*s.dir>0;
  return trailing&&s.tick-s.when<4?Math.min(0,value)-Math.min(2,+p.gmlcollsize*.25):value;
});
R.modifiers('tackle.strength').add('contact41',(value,{attacker:d,target:p,ball:b,cont:c})=>{
  const s=c&&state(c,b);
  if(!s||!d||d.gmloffense||!fresh(s,p,b)||!active(c)||!Number.isFinite(value))return value;
  const age=s.tick-s.when;
  if((p.x-d.x)*s.dir<=0)return value;
  return value*(1-(1-age/8)*(.08+.012*Math.min(10,+p.gmlskill||5)));
});
// Keep installed game hooks intact when adding the final whistle checks.
function layer(name,wrap){
  const key='gml_Script_'+name,previous=w[key];
  if(typeof previous!=='function')return;
  const next=wrap(previous),scripts=w.JSON_game?.Scripts;
  w[key]=next;
  if(Array.isArray(scripts))for(let i=0;i<scripts.length;i++)if(scripts[i]===previous)scripts[i]=next;
  R.layer(name,'contact41',previous);
}
layer('s_check_ball_position',native=>function(b,other){
  if(b&&[1,2,3].includes(+b.gmlstate)){
    const c=R.controller(),s=c&&state(c,b);
    if(s?.flag?.stop&&active(c)){
      b.gmlstate=3;b.gmlholder=-4;b.gmlbouncecount=1;b.gmlheight=0;b.gmlvelocity=0;
    }
  }
  return native.apply(this,arguments);
});
layer('s_create_match_message',native=>function(b,other,code){
  if(+code===7&&waived(R.controller(),b,7))return;
  return native.apply(this,arguments);
});
// A defender cannot start a pick-six on a flagged pass. A legal
// offensive catch still goes through the existing collision checks.
layer('s_check_ball_collision',native=>function(p){
  const c=R.controller(),s=c&&snaps.get(c);
  if(s?.flag&&!s.closed&&+s.b.gmlstate===3&&s.b===L.currentBall()&&active(c)&&
     (s.flag.stop||!p?.gmloffense))return false;
  return native.apply(this,arguments);
});
// Diving contact bypasses the native radius check entirely.
layer('s_check_tackling',native=>function(d){
  if(d&&!d.gmloffense&&+d.gmlanim===5&&!d.gmldead&&!(id(d.gmltackling)>0)){
    const c=R.controller(),b=L.currentBall(),s=c&&state(c,b),p=s?.caught;
    if(p&&fresh(s,p,b)&&active(c)&&id(d.gmlnearest_opp)===id(p)&&id(p.gmltackling)>0&&
       id(p.gmltackling)!==id(d)&&dist(p,d)<20)return;
  }
  return native.apply(this,arguments);
});
function waived(c,b,st=+b.gmlstate){
  const s=c&&state(c,b);
  return !!(s?.flag&&!s.caught&&[7,9,21].includes(st));
}
// Punt returns have a separate possession handoff. Change only the
// starting field position, once, after ownership is resolved.
function punt(c,tx,spot){
  if(!solo(c)||tx.called41||Math.abs(spot)>=49)return spot;
  tx.called41=true;
  const s={game:series(c),o:tx.receivingTeam,spot,quarter:+c.gmlquarter};
  rare(s,'kickRoll',[
    [65,'BLOCK IN THE BACK',-10],[18,'CLIPPING',-15],
    [14,'ILLEGAL FAIR CATCH SIGNAL',-5],[21,'KICK CATCH INTERFERENCE',15],
    [13,'ILLEGAL TOUCHING',5],[18,'FACEMASK',15]
  ]);
  if(!s.flag)return spot;
  record(c,s,s.flag.yards,'FIRST DOWN');
  return spot+s.flag.yards;
}
function record(c,s,yards,result){
  const {kind,against}=s.flag;
  w.RBBroadcast40?.penalty?.(c,against,s.quarter,kind,Math.abs(yards));
  notice(kind+'\n'+Math.round(Math.abs(yards))+' YD  /  '+result);
}
const kicks=new WeakMap();
layer('s_kick_ball',native=>function(b){
  const c=R.controller();
  if(solo(c)&&+c.gmlkicking===1&&+c.gmldown>=1&&+c.gmldown<=4&&b===L.currentBall()){
    const s=start(c,b),k=instance(b.gmlholder);
    if(k?.gmlpmap&&w.ds_exists(k.gmlpmap,1)){
      s.map=k.gmlpmap;s.attempts=+w.ds_map_find_value(s.map,'stat_attempts');
    }
    kicks.set(c,s);
  }
  return native.apply(this,arguments);
});
function missedKick(c,s){
  if(!s||s!==kicks.get(c)||s.closed||!solo(c)||s.b!==L.currentBall()||
     +s.b.gmlstate!==15||+c.gmlkicking!==1||s.o!==+c.gmlpossession)return false;
  kicks.delete(c);
  rare(s,'kickRoll',[[24,'ROUGHING THE KICKER',15,true],[35,'RUNNING INTO THE KICKER',5],
    [12,'LEAPING',15,true],[12,'LEVERAGE',15,true],[23,'OFFSIDES',5]]);
  if(!s.flag)return false;
  c.gmlkicking=0;
  return true;
}
// The controller has already advanced the down here. Set the next series
// before replay and fourth-down decisions. Never award passing yards.
layer('s_start_replay',native=>function(inst,other,code){
  const c=R.controller(),s=c&&snaps.get(c);
  const retry=+code===7&&+c?.gmlstate===2&&missedKick(c,s);
  if(s&&!s.closed&&!s.flag&&offline(c)&&+c.gmlstate===2&&s.o===+c.gmlpossession&&
     s.b===L.currentBall()&&+code===0&&[4,8].includes(+s.b.gmlstate))tackleRoll(s,s.b,+s.b.gmlstate);
  if(!s||s.closed||!s.flag||!offline(c)||+c.gmlstate!==2||s.o!==+c.gmlpossession||
     s.b!==L.currentBall())return native.apply(this,arguments);
  s.closed=true;
  const b=s.b,st=+b.gmlstate;
  const miss=+code===0&&st===7;
  const pick=+code===3&&[4,8,9,21].includes(st)&&!s.caught;
  const extra=(s.finishRoll||s.flag.kind==='ROUGHING THE PASSER'&&s.caught)&&+code===0&&[4,8].includes(st);
  if(!retry&&!miss&&!pick&&!extra){
    notice('FLAG DECLINED');return native.apply(this,arguments);
  }
  const {first,loss}=s.flag;
  const spot=s.finishRoll?+c.gmlscrimmage:extra?Math.max(s.spot,+c.gmlscrimmage):s.spot;
  const yards=extra?Math.min(15,(50-spot)/2):s.flag.yards;
  if(!extra&&s.map&&w.ds_exists(s.map,1)){
    for(const [k,old] of [['stat_attempts',s.attempts],['stat_int',s.picks]]){
      if(Number.isFinite(old)&&+w.ds_map_find_value(s.map,k)===old+1)w.ds_map_set(s.map,k,old);
    }
  }
  const reset=first||yards>=s.need;
  c.gmlscrimmage=spot+yards;c.gmldown=reset?1:s.down+Number(loss);c.gmlyards=reset?10:s.need-yards;
  record(c,s,yards,reset?'FIRST DOWN':loss?'LOSS OF DOWN':'REPLAY DOWN');
  arguments[2]=0;
  return native.apply(this,arguments);
});
w.RBContact41={punt,waived,settling:(c,p,b)=>fresh(state(c,b),p,b)};
})(window);
