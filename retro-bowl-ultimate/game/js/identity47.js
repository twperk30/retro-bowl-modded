// Temporary match load and tactical decisions are separate from saved ratings.
(function(w){
'use strict';
const F=w.RBField,R=w.RBC27;if(!F)return;
const {clamp,stats,live,snap,history,game,key}=F;
const schemes=['BALANCED','QUICK GAME','VERTICAL','POWER','ADAPTIVE'];
const descriptions=[
  'Use the normal playbook for the down and distance.',
  'More quick concepts and faster releases. Fewer deep shots.',
  'More posts and deeper concepts. Longer holds expose your tackles.',
  'Prioritize run blocking and intermediate routes. Less help on dropbacks.',
  'Start balanced. At halftime, shorten routes against pressure or attack a defense sitting underneath.'
];
let choice=4;
try{const n=Number(w.localStorage?.getItem('rb.plan47')??4);if(schemes[n])choice=n;}catch(_){}
function plan(c){
  if(!F.valid(c)||+c.gmlpossession!==+c.gmlhuman_team)return 0;
  const g=game(c);
  const auto=w.RBC27CareerMatchday?.careerMatch?.()||w.RBC27Journey?.proMatch?.()||choice===4;
  if(!auto)return choice;
  if(c.gmlquarter<3)return 0;
  if(g.half==null){
    const h=history(c).filter(r=>r.quarter<=2);
    const passes=h.filter(r=>r.kind==='pass');
    g.half=h.filter(r=>r.pressure||r.sack).length>=2?1:
      passes.length>=3&&passes.filter(r=>r.caught&&r.yards<12).length>=3?2:
      h.filter(r=>r.kind==='run'&&r.yards>=5).length>=2?3:0;
  }
  return g.half;
}
function mix(c,base){
  const weights=[[1,1,1],[1.75,.89,.53],[.68,1.15,1.9],[1.12,1.25,.56]][plan(c)];
  return base.map((v,i)=>v*weights[i]);
}
function style(pos,a){
  const {strength:x,speed:y,skill:z}=a;
  if(pos===1)return y>z&&y>x?'SCRAMBLER':x>z?'BIG ARM':'DISTRIBUTOR';
  if(pos===5)return x>z?'DRIVE BLOCKER':'PROTECTOR';
  if(pos>=6)return x>y&&x>z?'ENFORCER':y>z?'PURSUIT':'TECHNICIAN';
  return x>z&&x>y?'POWER':y>z?'BURNER':'SURE HANDS';
}
function profile(s,p){
  const side=p.gmloffense?s.o:1-s.o,id=side+'-'+key(p),pool=s.pool;
  if(!pool.has(id)){
    const a=stats(s,p);
    pool.set(id,{side,name:p.gmlpos_name2||['','QB','RB','TE','WR','OL','DL','LB','DB','S'][p.gmlposition]||'PLAYER',
      style:style(+p.gmlposition,a),load:0,stinger:0,uses:0,peak:0});
  }
  return pool.get(id);
}
function wear(z){return clamp((z.load-25)*.0011,0,.065)+(z.stinger?.045:0);}
function impact(d,p){
  const dx=d.x-p.x,dy=d.y-p.y;
  const closing=((p.hspeed-d.hspeed)*dx+(p.vspeed-d.vspeed)*dy)/Math.max(1,Math.hypot(dx,dy));
  return clamp((closing||0)/4,-.4,1);
}
function report(g){
  if(!g?.pool)return [];
  const lines=[];
  for(let o=0;o<2;o++){
    const h=g.sides[o];if(!h.length)continue;
    const top=[...g.pool.values()].filter(z=>z.side===o&&z.uses).sort((a,b)=>b.uses-a.uses).slice(0,3);
    const rush=h.filter(r=>r.pressure).length,doubles=h.filter(r=>r.double).length;
    lines.push([o,rush+' pressures faced  /  '+doubles+' snaps with help']);
    for(const p of top)lines.push([o,p.name+'  /  '+p.style+'  /  '+p.uses+' touches'+(p.hurt?'  /  STINGER':'')]);
  }
  if(g.half!=null)lines.push([g.human,'After halftime  /  '+schemes[g.half]]);
  return lines;
}
F.use({
  begin(s,g){
    g.human=+s.c.gmlhuman_team;g.pool??=new Map();s.pool=g.pool;s.scheme=plan(s.c);
    if(s.q>2&&!g.rested){for(const z of g.pool.values())z.load*=.48;g.rested=true;}
  },
  step(s,g,st){
    if(st===5&&!s.runner)s.runner=s.off.find(p=>+p.id===+s.b.gmlholder);
    if(st===2&&s.qb&&s.time===1)s.qStyle=profile(s,s.qb).style;
  },
  result(s,g,row){
    const carrier=s.caught||s.runner||(row.sack?s.qb:null);
    for(const z of g.pool.values()){z.load=Math.max(0,z.load-6);z.stinger=Math.max(0,z.stinger-1);}
    const uses=new Set([carrier,s.qb&&row.kind==='pass'?s.qb:null,s.tackler]);
    for(const p of uses){
      if(!p)continue;
      const z=profile(s,p),a=stats(s,p);
      const hit=p===carrier?(s.hit||0):0;
      z.uses++;z.load=clamp(z.load+(p===s.qb&&!row.sack?6:13)+hit*10+
        Math.min(6,s.time/35)-a.stamina*.75,0,100);
      z.peak=Math.max(z.peak,z.load);
      if(hit>.80&&z.load>47&&!z.stinger&&Math.random()<.045){
        z.stinger=2;z.hurt=true;row.stinger=z.name;
      }
    }
    row.scheme=schemes[s.scheme];row.impact=s.hit||0;
  }
});
const add=(k,f)=>R.modifiers(k).add('identity47',f);
add('blocking.resistance',(v,{cont:c,player:p,run})=>{
  const s=snap(c);if(!s||!live(c)||!p)return v;
  const z=profile(s,p);
  return v*(1+(s.scheme===3?(run?.075:-.04):0)+(z.style===(run?'DRIVE BLOCKER':'PROTECTOR')?.025:0));
});
add('ratings.releaseBurst',(v,{cont:c,player:p,ball:b})=>{
  const s=snap(c);if(!s||!live(c)||![2,3,5].includes(+b?.gmlstate))return v;
  const z=profile(s,p);
  return v*(1+(z.style==='BURNER'&&s.time<=16?.022:0)-wear(z));
});
add('catch.reach',(v,{cont:c,player:p})=>{
  const s=snap(c);if(!s||!live(c)||!F.recv(p))return v;
  const z=profile(s,p);return v+(z.style==='SURE HANDS'?.35:0)-wear(z)*7;
});
add('tackle.strength',(v,{cont:c,ball:b,attacker:d,target:p})=>{
  const s=snap(c);if(!s||!live(c)||!p||!d||+p.id!==+b?.gmlholder||d.gmloffense||!p.gmloffense)return v;
  const a=profile(s,d),z=profile(s,p),hit=impact(d,p);
  if(s.hit==null||hit>s.hit){s.hit=hit;s.tackler=d;}
  return v*clamp(1+.07*hit+(a.style==='ENFORCER'?.03:0)-(z.style==='POWER'?.04:0)+wear(z)-wear(a),.88,1.14);
});
add('pass.released',(v,{ball:b})=>{
  const c=R.controller(),s=snap(c);
  if(!s||!live(c)||!s.qb||+b.gmlstate!==3||!(b.gmlvelocity>0))return v;
  const z=profile(s,s.qb),moving=Math.hypot(s.qb.hspeed,s.qb.vspeed)>.8;
  const boost=z.style==='BIG ARM'?.018:z.style==='SCRAMBLER'&&moving?.014:z.style==='DISTRIBUTOR'&&s.time<55?.012:0;
  const factor=1+boost-wear(z)*.35;
  // Preserve the aim point by shortening the flight as velocity increases.
  b.gmlvelocity*=factor;b.gmlzvel/=factor;
  return v;
});
w.RBPlan={mix,plan,report,style,wear,impact,profile,schemes,descriptions,get choice(){return choice;},
  cycle(){choice=(choice+1)%schemes.length;try{w.localStorage.setItem('rb.plan47',choice);}catch(_){}}};
})(window);
