/* Patch 31: offline pressure, wet-weather crosswind and positional abilities.
 * Uses the native passing, catching, kicking and rating extension points.
 * Applies on both sides of the field in college and pro games. */
(function(root){
  'use strict';
  var R=root&&root.RBC27;
  if(!R||root.RBC27MatchSkills)return;
  var ID='matchSkills31', winds=new WeakMap(), releases=new WeakMap();
  function clamp(n,a,b){return Math.max(a,Math.min(b,n));}
  function live(c){var m=R.master();return !!c&&!R.online()&&!(m&&m.gmlgamepractice);}
  function scrimmage(c){
    var down=Number(c&&c.gmldown);
    return live(c)&&!Number(c.gmlkicking)&&down>=1&&down<=4;
  }
  function list(asset){try{return Object.values(root.GetWithArray(root.YYASSET_REF(asset))||{});}catch(_){return [];}}
  function first(handle){try{return Object.values(root.GetWithArray(handle)||{})[0]||null;}catch(_){return null;}}
  function rating(p,k){
    if(p?.rbProRatings&&Number.isFinite(p.rbProRatings[k]))
      return root.RBGameplayRatings.attribute(p,k,1);
    if(k==='skill'&&p?.rbCollegeSignature?.name==='Secured Catch'&&p.rbCollegeSignature.tier===4)return 10;
    var map=p&&p.gmlpmap;
    try {
      if(map==null||map===-4||map===0||!root.ds_exists(map,1))return 0;
      if(root.ds_map_exists&&!root.ds_map_exists(map,k))return 0;
      return clamp(Number(root.ds_map_find_value(map,k))||0,0,10);
    }catch(_){return 0;}
  }
  // A specialization is earned from the actual roster's high ratings.
  // No random assignments, new save keys, or changes to existing gem traits.
  function ability(p){
    if(!p)return null;
    var pos=Number(p.gmlposition), sp=rating(p,'speed'), st=rating(p,'strength'), sk=rating(p,'skill');
    if(pos===1&&sk>=9)return 'POCKET COMPOSURE';
    if(pos===2&&st>=9)return 'POWER BACK';
    if(pos===2&&sp>=9)return 'BREAKAWAY';
    if(pos===3&&sk>=9)return 'SECURE TARGET';
    if(pos===4&&sk>=9)return 'SURE HANDS';
    if(pos===4&&sp>=9)return 'DEEP THREAT';
    if(pos===5&&st>=9)return 'PASS PRO';
    if(pos===6&&st>=9)return 'POWER RUSHER';
    if(pos===7&&sk>=9)return 'SURE TACKLER';
    if((pos===8||pos===9)&&sk>=9)return 'BALL HAWK';
    return null;
  }
  function scale(p,k,f){if(typeof p[k]==='number'&&Number.isFinite(p[k]))p[k]*=f;}
  R.modifiers('ratings.matchSetup').add(ID,function(value,ctx){
    var p=ctx&&ctx.player,c=ctx&&ctx.cont;
    if(!p)return value;
    p.rbMatchAbility=null;
    const signature=p.rbCollegeSignature=live(c)?root.RBCollege51?.lookup(p):null;
    if(signature?.name==='Long Range')scale(p,'gmlmy_kick_power',1+.015*signature.tier);
    if(!scrimmage(c))return value;
    if(signature){
      const {name,tier}=signature;
      p.rbMatchAbility=name;
      if(['Freight Train','Iron Wall','Enforcer','Secure Tackler'].includes(name)){
        for(const k of ['gmlstrength','rbOLBaseStrength'])scale(p,k,1+.025*tier);
        for(const k of ['gmlmy_tackle_limit','rbOLBaseTackleLimit'])scale(p,k,1+.018*tier);
      }
      if(name==='Ankle Breaker'||name==='Deep Threat'){
        for(const k of ['gmlmy_accel','rbOffenseSpeedCap','rbGameplaySpeedBuff'])scale(p,k,1+.015*tier);
      }
      return value;
    }
    var name=p.rbMatchAbility=ability(p);
    if(name==='POWER BACK'||name==='PASS PRO'||name==='POWER RUSHER'||name==='SURE TACKLER'){
      scale(p,'gmlstrength',1.06);scale(p,'gmlmy_tackle_limit',1.04);
      scale(p,'rbOLBaseStrength',1.06);scale(p,'rbOLBaseTackleLimit',1.04);
    }
    if(name==='BREAKAWAY'||name==='DEEP THREAT'){
      scale(p,'gmlmy_accel',1.035);scale(p,'rbOffenseSpeedCap',1.035);scale(p,'rbGameplaySpeedBuff',1.035);
    }
    return value;
  });
  R.modifiers('catch.reach').add(ID,function(reach,ctx){
    if(!ctx||!scrimmage(ctx.cont)||!Number.isFinite(reach))return reach;
    var p=ctx.player,name=ability(p),pos=Number(p?.gmlposition);
    // Restore a modest skilled receiver window without giving defenders a
    // larger interception radius, or making unreachable passes catchable.
    if(p?.gmloffense&&[2,3,4].includes(pos))reach+=1.6+(pos===4?.29:.19)*rating(p,'skill');
    // Reward a receiver tracking a descending ball in stride. No boost to picks.
    if(p?.gmloffense&&[2,3,4].includes(pos)&&ctx.ball?.gmlzvel<0&&p.gmlintheclear){
      const b=ctx.ball,dx=b.x-p.x,dy=b.y-p.y,dist=Math.hypot(dx,dy);
      const v=Math.hypot(p.hspeed,p.vspeed);
      if(v>.25&&dist>0&&p.y>=135&&p.y<=465){
        const alignment=(dx*p.hspeed+dy*p.vspeed)/(v*dist);
        reach+=clamp(alignment,0,1)*rating(p,'skill')*.14;
      }
    }
    const sig=p?.rbCollegeSignature;
    if(sig?.name==='Secured Catch'||sig?.name==='Secure Hands')return reach+.75*sig.tier;
    if(sig?.name==='Ball Hawk')return reach+.55*sig.tier;
    return name==='SURE HANDS'||name==='SECURE TARGET'||name==='BALL HAWK'?reach+1.4:reach;
  });
  R.modifiers('catch.canSaveBobble').add(ID,function(saved,ctx){
    if(saved)return saved;
    var p=ctx?.player,b=ctx?.ball;
    if(!scrimmage(ctx?.cont)||!p?.gmloffense||![2,3,4].includes(Number(p.gmlposition))||
       rating(p,'skill')<7||!b||Number(b.gmlstate)!==3||Number(b.gmlheight)<12||
       Number(b.gmldropped_time)>0)return false;
    // Only clean, in-reach catches for skilled receivers. Native weather,
    // crowd-induced drops and contested catches still apply after this check.
    return !!p.gmlintheclear&&!list(0x6d).some(function(d){
      return d&&!d.gmloffense&&!d.gmldead&&Math.hypot(Number(d.x)-Number(p.x),Number(d.y)-Number(p.y))<34;
    });
  });
  // Only relative motion along the line of contact transfers into the hit.
  function closing(a,t){
    const dx=t.x-a.x,dy=t.y-a.y,d=Math.hypot(dx,dy);
    if(!(d>.01))return 0;
    return (((+a.hspeed||0)-(+t.hspeed||0))*dx+((+a.vspeed||0)-(+t.vspeed||0))*dy)/d;
  }
  function leverage(a,t){
    const toward=closing(a,t),speed=Math.hypot(+a.hspeed||0,+a.vspeed||0)+Math.hypot(+t.hspeed||0,+t.vspeed||0);
    if(speed<.3||Math.hypot(a.x-t.x,a.y-t.y)<.01)return 1;
    // A glancing hit or a diving chase carries less force than a square hit.
    const angle=clamp(toward/speed,0,1);
    return clamp(.94+.06*angle+.02*clamp(toward,0,4),.94,1.08);
  }
  R.modifiers('tackle.strength').add(ID,function(value,ctx){
    var c=ctx?.cont,a=ctx?.attacker,t=ctx?.target,b=ctx?.ball;
    if(!scrimmage(c)||!a||a.gmloffense||!t?.gmloffense||!b||b.gmlholder!=t.id||
       !Number.isFinite(value)||a.gmldead||t.gmldead)return value;
    const help=Number(c.gmlpossession)===Number(c.gmlhuman_team)?1:1.04+.012*rating(a,'skill');
    return value*help*leverage(a,t);
  });
  function pressure(qb,c){
    if(!qb||!scrimmage(c)||!qb.gmloffense||Number(qb.gmlposition)!==1)return 0;
    let first=0,second=0;
    for(const d of list(0x6d)){
      if(!d||d.gmloffense||d.gmldead||Number(d.gmlanim)===4)continue;
      const dist=Math.hypot(qb.x-d.x,qb.y-d.y);
      if(!(dist<54))continue;
      // Project three steps at most. A blocked defender still matters at contact.
      const approach=clamp(closing(d,qb)*3,-6,9);
      const engaged=d.gmltackling!=null&&+d.gmltackling>0&&d.gmltackling!=qb.id;
      const risk=clamp((45-dist+approach)/30,0,1)*(engaged&&dist>19?.38:1);
      if(risk>first){second=first;first=risk;}else second=Math.max(second,risk);
    }
    return clamp(first+.18*second,0,1)*(qb.rbCollegeSignature?1-.13*qb.rbCollegeSignature.tier:ability(qb)==='POCKET COMPOSURE'?.65:1);
  }
  function wetWind(c){
    var w=root.RBC27Weather;
    if(!live(c)||!w||!w.enabled())return 0;
    var type=w.type();
    if(type!=='rain'&&type!=='snow')return 0;
    var wind=winds.get(c);
    if(wind===undefined){wind=(Math.random()<0.5?-1:1)*(0.45+0.55*Math.random());winds.set(c,wind);}
    var level=w.level();
    return wind*(type==='snow'?1.0:level==='pouring'?1.0:level==='rain'?0.7:0.35);
  }
  R.modifiers('pass.prepare').add(ID,function(value,ctx){
    var b=ctx&&ctx.ball,c=R.controller();
    if(!b)return value;
    releases.delete(b);
    if(!scrimmage(c))return value;
    var holder=first(b.gmlholder);
    if(holder&&holder.gmloffense&&Number(holder.gmlposition)===1){
      releases.set(b,{pressure:pressure(holder,c),wind:wetWind(c),cont:c,skill:rating(holder,'skill')||5});
    }
    return value;
  });
  R.modifiers('pass.released').add(ID,function(value,ctx){
    var b=ctx&&ctx.ball, release=b&&releases.get(b);
    if(!release)return value;
    releases.delete(b);
    if(!scrimmage(release.cont)||Number(b.gmlstate)!==3)return value;
    var stress=release.pressure, dir=Number(b.gmldirec);
    // Bad platform costs throw speed; moderate pressure offers a chance at
    // a slightly off-target throw. Existing aiming and native accuracy stay.
    if(stress>0){
      scale(b,'gmlvelocity',1-0.07*stress);
      scale(b,'gmlzvel',1-0.04*stress);
      // Smooth error as the pocket collapses. Avoid sudden full-strength misses.
      if(Number.isFinite(dir))dir+=(Math.random()-Math.random())*stress*(2.9-.13*release.skill);
    }
    if(Number.isFinite(dir)){
      // Crosswind is consistent throughout the game, not a random jitter.
      dir+=1.5*release.wind*Math.cos(dir*Math.PI/180);
      b.gmldirec=dir;
    }
    return value;
  });
  R.modifiers('kick.direction').add(ID,function(dir,ctx){
    if(!ctx||!ctx.ball||!Number.isFinite(dir))return dir;
    var c=R.controller();
    return dir+2.0*wetWind(c)*Math.cos(dir*Math.PI/180);
  });
  root.RBC27MatchSkills={ability:ability,pressure:pressure,wind:wetWind,leverage};
})(typeof window!=='undefined'?window:null);
