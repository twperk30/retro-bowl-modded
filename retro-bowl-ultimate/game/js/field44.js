// Offline snap observations. Live instances belong to a single snap only.
// Learn from the same accepted plays as the game stats, never play selection.
(function(w){
'use strict';
const R=w.RBC27,L=w.RBC27DefenseControls?.lib;
if(!R||!L)return;
const games=new WeakMap(),finished=new WeakMap(),extensions=[];
const clamp=(n,a,b)=>Math.max(a,Math.min(n,b));
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const players=n=>Object.values(w.GetWithArray(w.YYASSET_REF(n))||{}).filter(p=>p&&!p.gmldead);
const solo=c=>c&&!R.online()&&!R.bothHuman?.()&&!R.master()?.gmlgamepractice;
const valid=c=>solo(c)&&!+c.gmlkicking&&!c.rbLivePunt&&c.gmldown>=1&&c.gmldown<=4;
const live=c=>valid(c)&&+c.gmlstate===2;
const learning=c=>valid(c)&&R.on('cpuLearnsYou')&&R.on('cpuCoverage')&&+c.gmlpossession===+c.gmlhuman_team;
const recv=p=>p.gmloffense&&[2,3,4].includes(+p.gmlposition)&&!p.gmlte_blocking&&!p.rbOffenseLeadBlock;
const metric=(p,k)=>clamp(+w.RBGameplayRatings?.attribute(p,k,5)||5,1,10);
const key=p=>String(p.gmlpmap>0?p.gmlpmap:'slot'+p.gmlinum);
function game(c){
  if(!games.has(c))games.set(c,{sides:[[],[]],n:0});
  return games.get(c);
}
function notify(k,...args){for(const e of extensions)e[k]?.(...args);}
function snap(c){
  const s=games.get(c)?.snap;
  return s&&!s.closed&&s.o===+c.gmlpossession?s:null;
}
function stats(s,p){
  if(!s.attrs.has(p))s.attrs.set(p,Object.fromEntries(['skill','speed','stamina','strength'].map(k=>[k,metric(p,k)])));
  return s.attrs.get(p);
}
function nearest(p,list,r=Infinity){
  let near=null;
  for(const q of list){const d=dist(p,q);if(d<r&&!q.gmldead){near=q;r=d;}}
  return near;
}
function begin(c,b,g){
  const o=players(108),d=players(109);
  const s=g.snap={c,b,o:+c.gmlpossession,dir:+c.gmldrivedir,q:+c.gmlquarter,down:+c.gmldown,
    off:o,def:d,line:o.filter(p=>+p.gmlposition===5),qb:o.find(p=>+p.gmlposition===1),
    attrs:new Map(),time:0,pairs:new Map(),routes:new Map(),helpers:new Map(),pressures:0};
  for(const p of o.filter(recv))s.routes.set(p,{y:p.y,vy:0,turn:-100,route:'vertical'});
  notify('begin',s,g);return s;
}
// Match blockers by actual engagement, then by proximity. A free guard
// must be close enough to help and cannot leave a free rusher in his gap.
function pocket(s){
  const rush=s.def.filter(d=>!d.gmldead&&+d.gmlanim!==4&&(+d.gmlposition===6||d.hspeed*s.dir<-.35));
  s.pairs.clear();s.helpers.clear();
  const taken=new Set(),free=[];
  const ol=s.line.filter(p=>!p.gmldead&&+p.gmlanim!==4);
  for(const p of ol){
    const d=rush.find(d=>+p.gmltackling===+d.id);
    if(d){taken.add(d);s.pairs.set(p,d);}else if(!(p.gmltackling>0))free.push(p);
  }
  for(const p of free){
    const d=nearest(p,rush.filter(d=>!taken.has(d)&&Math.abs(d.y-p.y)<19),36);
    if(d){taken.add(d);s.pairs.set(p,d);}
  }
  for(const p of free)if(!s.pairs.has(p)){
    const lead=nearest(p,[...s.pairs.keys()].filter(q=>!s.helpers.has(q)&&dist(p,s.pairs.get(q))<24),24);
    if(lead){s.helpers.set(lead,p);s.double=true;}
  }
  if(s.qb&&!s.c.gmlrunning_play){
    const d=nearest(s.qb,rush.filter(d=>!taken.has(d)),45);
    if(d){s.pressures++;s.edge=Math.sign(d.y-s.qb.y);}
  }
}
function protection(v,{player:p,cont:c,run}){
  const s=snap(c),d=s?.pairs.get(p);
  if(!d||!live(c)||!Number.isFinite(v))return v;
  const a=stats(s,p),z=stats(s,d),help=s.helpers.get(p);
  const gap=.55*(a.strength-z.strength)+.45*(a.skill-(run?z.strength:z.speed));
  const angle=Math.abs(p.y-d.y)>10?.04:0;
  const collapse=run?0:clamp((s.time-65)/360,0,.13);
  const boost=help ? .07+.009*stats(s,help).strength:0;
  return v*clamp(1+.018*gap+boost-angle-collapse,.80,1.26);
}
function readRoutes(s,b){
  for(const [p,r] of s.routes){
    if(!recv(p)||p.gmldead)continue;
    const vy=+p.vspeed||0;
    if(Math.abs(vy-r.vy)>.55&&s.time>4)r.turn=s.time;
    r.vy=vy;
    const lateral=p.y-r.y,depth=(p.x-s.c.gmlx_scrim)*s.dir/20;
    if(Math.abs(lateral)>13)r.route=lateral*(300-r.y)>0?'inside':'outside';
    else if(depth>3&&p.hspeed*s.dir<-.25)r.route='comeback';
    if(+b.gmlstate===3&&b.gmlzvel<0&&dist(p,b)<42&&(!s.near||dist(p,b)<s.near)){
      s.near=dist(p,b);s.target=p;
    }
  }
}
function burst(v,{player:p,cont:c,ball:b}){
  const s=snap(c),r=s?.routes.get(p);
  if(!r||!live(c)||![2,3].includes(+b?.gmlstate)||!recv(p)||c.gmlrunning_play)return v;
  const cut=s.time-r.turn<7;
  if(!cut&&s.time>16)return v;
  const d=nearest(p,s.def,22),a=stats(s,p);
  const leverage=d?(a.strength-stats(s,d).strength)*.006:0;
  return v*(1+clamp((a.skill-5)*.008+leverage+(cut?.018:0),-.04,.075));
}
function catchWindow(v,{player:p,cont:c,ball:b}){
  const s=snap(c);
  if(!s||!live(c)||!recv(p)||b?.gmlzvel>=0||!Number.isFinite(v))return v;
  const d=nearest(p,s.def,20);
  if(!d)return v;
  const a=stats(s,p),z=stats(s,d);
  const shield=dist(p,b)<dist(d,b)&&dist(p,d)>6;
  return v+clamp(.18*(a.skill-z.skill)+.09*(a.strength-z.strength)+(shield?.65:0),-.85,1.8);
}
function history(c){return games.get(c)?.sides[+c.gmlpossession]||[];}
function trend(rows){
  const last=rows.slice(-7),count=new Map();
  for(const row of last)if(row.caught&&row.target)count.set(row.target,(count.get(row.target)||0)+1);
  const hot=[...count].find(([,n])=>n>=3)?.[0];
  const inside=last.filter(r=>r.caught&&r.route==='inside').length;
  const deep=last.filter(r=>r.caught&&r.yards>=18).length;
  return {hot,inside,deep};
}
function shell(c,coverage,looks){
  if(!learning(c)||coverage===4)return looks;
  const t=trend(history(c)),result={...looks};
  if(t.inside>=3)result.db='inside';
  else if(t.deep>=2)result.db='off';
  else if(c.gmldown>=2&&Math.random()<.24){
    result.lb=coverage>=2?'mugged':'dropped';
    result.db=coverage===0?'standard':'pressed';
    result.disguised=true;
  }
  notify('shell',c,result,t);
  return result;
}
function shadow(c,by){
  if(!learning(c)||+c.rbDefenseCoverage>1||!by[7]||!by[8])return;
  const hot=trend(history(c)).hot;if(!hot)return;
  const corners=players(109).filter(d=>[7,8].includes(+d.gmlinum));
  if(corners.length!==2)return;
  const best=corners.sort((a,b)=>metric(b,'skill')-metric(a,'skill'))[0],slot=+best.gmlinum;
  if(metric(best,'skill')>=8&&key(by[15-slot])===hot)[by[7],by[8]]=[by[8],by[7]];
}
function result(c,play){
  const g=games.get(c),s=snap(c);
  if(!s||!solo(c)||s.b!==play.b)return;
  s.closed=true;
  const p=s.caught||s.target;
  const row={...play,target:p&&key(p),route:s.routes.get(p)?.route,pressure:s.pressures>1,
    double:!!s.double,edge:s.edge,down:s.down,quarter:s.q};
  delete row.b;
  const rows=g.sides[s.o];rows.push(row);if(rows.length>64)rows.shift();g.n++;
  notify('result',s,g,row);
}
function step(v,c){
  if(!c||!live(c))return v;
  const b=L.currentBall(),st=+b?.gmlstate;
  if(!b||st===0||st===18){const g=game(c);g.snap=null;notify('ready',c,g);return v;}
  if(![1,2,3,5].includes(st)||b.gmlis_dead)return v;
  const g=game(c);
  let s=snap(c);
  if(!s||s.b!==b)s=begin(c,b,g);
  s.time++;
  if(st===1||st===2||st===5&&c.gmlrunning_play)pocket(s);
  if(st===2||st===3)readRoutes(s,b);
  notify('step',s,g,st);
  return v;
}
const add=(k,f)=>R.modifiers(k).add('field44',f);
// The nearest pursuer closes directly. Stagger the support behind him
// so that a cutback doesn't beat the entire defense at once.
add('run.pursuitTarget',(v,{player:p,cont:c,carrier:q})=>{
  const s=snap(c);
  if(!s||!live(c)||!R.on('smartPursuit')||!q?.gmloffense||!s.def.includes(p)||
     !(q.hspeed*s.dir>.3)||!((q.x-p.x)*s.dir>32))return v;
  const gap=dist(p,q);
  if(gap<=44)return v;
  if(s.chase?.carrier!==q||s.time-s.chase.tick>=10){
    const trailers=s.def.filter(d=>!d.gmldead&&(q.x-d.x)*s.dir>0).sort((a,b)=>dist(a,q)-dist(b,q));
    s.chase={carrier:q,tick:s.time,trailers};
  }
  const rank=s.chase.trailers.indexOf(p);
  if(rank<=0)return v;
  const side=(rank%2?1:-1)*(q.y<300?1:-1);
  const width=Math.min(54,18*Math.ceil(rank/2))*clamp((gap-44)/90,0,1);
  const y=clamp(v.y+side*width,132,468);
  return {...v,y};
});
add('match.step',step);
add('blocking.resistance',protection);
add('ratings.releaseBurst',burst);
add('catch.reach',catchWindow);
add('catch.completed',(v,{player:p,cont:c})=>{const s=snap(c);if(s&&recv(p))s.caught=p;return v;});
add('defense.coverageWeights',(v,{cont:c})=>{
  if(!learning(c))return v;
  const t=trend(history(c));
  return v.map((n,i)=>n*(t.deep>=2?[.65,.85,1.24,1.25,1][i]:t.inside>=3?[.85,1,1.28,.94,1][i]:1));
});
add('defense.shade',(v,{cont:c})=>{
  if(!learning(c))return v;
  const hot=trend(history(c)).hot;if(!hot)return v;
  const receiver=players(108).find(p=>recv(p)&&key(p)===hot);
  return receiver?{receiver,weight:.72}:v;
});
R.matchEnd.listen('field44',{before(x){
  const c=x.inst?.gmlteam_score?x.inst:R.controller(),g=games.get(c);
  if(g){notify('end',c,g);finished.set(c,g);games.delete(c);}
}});
w.RBField={summary:c=>games.get(c)||finished.get(c),game,snap,stats,clamp,dist,nearest,metric,key,valid,live,solo,learning,history,trend,
  shell,shadow,result,players,recv,use:e=>extensions.push(e)};
})(window);
