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
    if(!scrimmage(c))return value;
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
  R.modifiers('tackle.strength').add(ID,function(value,ctx){
    var c=ctx?.cont,a=ctx?.attacker,t=ctx?.target,b=ctx?.ball;
    if(!scrimmage(c)||!a||a.gmloffense||!t?.gmloffense||!b||b.gmlholder!=t.id||
       Number(c.gmlpossession)===Number(c.gmlhuman_team)||!Number.isFinite(value))return value;
    // Help AI teammates finish actual wrap-ups, based on the defender's raw
    // skill. Do not boost interception reach or defender sprint speed.
    return value*(1.04+.012*rating(a,'skill'));
  });
  // Pressure comes from the actual distance to a live pass rusher, rather
  // than from difficulty or whether the QB is controlled by the user.
  function pressure(qb,c){
    if(!qb||!scrimmage(c)||!qb.gmloffense||Number(qb.gmlposition)!==1)return 0;
    var near=Infinity,count=0;
    list(0x6d).forEach(function(d){
      if(!d||d.gmloffense||d.gmldead||Number(d.gmlanim)===4)return;
      var dist=Math.hypot(Number(qb.x)-Number(d.x),Number(qb.y)-Number(d.y));
      if(dist<near)near=dist;
      if(dist<=45)count++;
    });
    // 20 field pixels per yard. A clean pocket has no extra penalty.
    var p=clamp((45-near)/30,0,1);
    if(count>1)p=clamp(p+(count-1)*0.12,0,1);
    return p*(ability(qb)==='POCKET COMPOSURE'?0.65:1);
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
      releases.set(b,{pressure:pressure(holder,c),wind:wetWind(c),cont:c});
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
      if(Number.isFinite(dir)&&Math.random()<0.25*stress)dir+=(Math.random()<0.5?-1:1)*(1+2*stress);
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
  root.RBC27MatchSkills={ability:ability,pressure:pressure,wind:wetWind};
})(typeof window!=='undefined'?window:null);
