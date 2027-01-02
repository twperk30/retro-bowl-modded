/* Debug player path through the shared NFL world. The league owns rosters,
 * drafting, fixtures and contracts. A live match borrows a temporary lineup. */
(function(root){
  'use strict';
  const H=root.RBC27Journey, C=root.RBC27Career, L=()=>root.RBC27ProLeague;
  if(!H||!C)return;
  const cap=n=>Math.max(0,Math.min(100,Math.round(n)));
  const row=(label,detail,id)=>({label,detail,go:typeof id==='function'?id:()=>H.open(id)});
  const team=i=>i>=0?L().team(i):'FREE AGENT';
  let draft,match=false;
  H.proMatch=()=>match;
  // NFL player career: score a real fourth-down attempt once, then apply
  // its trust consequences to the saved athlete only after a valid game.
  // Native callbacks remain in charge of every football result.
  const R=root.RBC27, fourthOwner='career/pro-fourth-trust';
  let fourthGame=null;
  function fourthDelta(approved,converted,desperate){
    return converted ? (approved?1:3) : (approved?-1:desperate?-2:-4);
  }
  function eligible(c){
    return !!(match&&fourthGame&&c&&!R.online()&&
      Number(c.gmlpossession)===Number(c.gmlhuman_team)&&
      Number(c.gmlkicking)===0&&['QB','RB','WR','TE','OL'].includes(fourthGame.pos));
  }
  function fourthKey(c){
    return [c.gmlquarter,c.gmlminutes,c.gmlseconds,c.gmlscrimmage,c.gmlyards,c.gmlpossession].join('|');
  }
  function recommend(c,approved){
    if(!eligible(c)||Number(c.gmldown)!==4)return;
    const key=fourthKey(c), old=fourthGame.pending;
    if(old&&old.c===c&&old.key===key)return;
    const score=c.gmlteam_score||[],side=Number(c.gmlhuman_team);
    const seconds=60*Number(c.gmlminutes)+Number(c.gmlseconds);
    const desperate=Number(c.gmlquarter)>=4&&Number(score[side])<Number(score[1-side])&&seconds<=120;
    fourthGame.pending={c,key,approved,desperate,side};
  }
  function finishFourth(c,converted){
    const p=fourthGame?.pending;
    if(!p||p.c!==c)return;
    fourthGame.pending=null;
    fourthGame.entries.push({delta:fourthDelta(p.approved,converted,p.desperate),
      label:converted?'FOURTH DOWN CONVERTED':'FOURTH DOWN FAILED'});
  }
  function discardFourth(c){
    if(fourthGame?.pending?.c===c)fourthGame.pending=null;
  }
  // Register layers rather than taking ownership away from the replay
  // and CPU modules. Keep script_execute's cached function pointer live.
  function fourthLayer(name,wrap){
    const key='gml_Script_'+name, previous=root[key];
    if(typeof previous!=='function')return;
    const next=wrap(previous);
    root[key]=next;
    const scripts=root.JSON_game?.Scripts;
    if(Array.isArray(scripts))for(let i=0;i<scripts.length;i++)if(scripts[i]===previous)scripts[i]=next;
    R.layer(name,fourthOwner,previous);
  }
  fourthLayer('s_go_for_it_or_not',native=>function(c){
    const result=native.apply(this,arguments);
    if(eligible(c)&&Number(c.gmldown)===4)
      recommend(c,Number(c.gmlcomm_stage)===24);
    return result;
  });
  // The native clickable popup is untouched. If the coach offered a kick,
  // an ensuing offensive snap means the athlete overruled that advice.
  R.modifiers('message.choiceHandled').add(fourthOwner,function(handled,ctx){
    if(handled)return handled;
    const c=R.controller();
    const no=typeof kgml_Script_btn_response_kick_no==='undefined'?100999:kgml_Script_btn_response_kick_no;
    const punt=typeof kgml_Script_btn_response_punt_yes==='undefined'?101001:kgml_Script_btn_response_punt_yes;
    const fg=typeof kgml_Script_btn_response_fg_yes==='undefined'?101003:kgml_Script_btn_response_fg_yes;
    if(eligible(c)&&ctx.left===no&&(ctx.right===punt||ctx.right===fg))
      recommend(c,false);
    return handled;
  });
  for(const name of ['btn_response_punt_yes','btn_response_fg_yes']){
    fourthLayer(name,native=>function(){
      if(match)discardFourth(R.controller());
      return native.apply(this,arguments);
    });
  }
  // A replay is entered AFTER native updates down and yardage (including
  // incomplete passes and sacks), BEFORE the result destroys the formation.
  fourthLayer('s_start_replay',native=>function(inst,other,code){
    const c=R.controller(), p=fourthGame?.pending, action=Number(code);
    if(eligible(c)&&p?.c===c){
      const down=Number(c.gmldown);
      if(action===1)finishFourth(c,true);
      else if([2,3,4,8].includes(action))finishFourth(c,false);
      else if(action===0&&(down===1||down===5))finishFourth(c,down===1);
      else if([5,6,7,9,10,11].includes(action))discardFourth(c);
    }
    return native.apply(this,arguments);
  });
  // Some native plays resolve directly without entering replay.
  fourthLayer('s_action_result',native=>function(inst,other,code){
    const c=R.controller(), action=Number(code);
    if(match&&fourthGame?.pending?.c===c){
      if([5,6,7,9,10,11].includes(action))discardFourth(c);
      else if(eligible(c)&&Number(c.gmldown)===4){
        if(action===1)finishFourth(c,true);
        else if([2,3,4,8].includes(action))finishFourth(c,false);
      }
    }
    return native.apply(this,arguments);
  });
  function applyFourthTrust(x,entries){
    if(!entries?.length||!x.pro||x.preview)return;
    // The NFL phone/coaches page reads journey.social.hc, not the college
    // master relationship. Initialize using the existing social system.
    const trust=root.RBC27CareerSocial?.trust(x.s);
    const d=x.s.journey?.social;
    if(!d)return;
    let hc=Number.isFinite(Number(d.hc))?Number(d.hc):Number(trust?.coach??50);
    const causes=d.causes||(d.causes=[]);
    for(const entry of entries){
      const next=cap(hc+entry.delta), actual=next-hc;
      hc=next;
      causes.unshift(entry.label+' / HC '+(actual>0?'+':'')+actual);
    }
    d.hc=hc;
    causes.length=Math.min(causes.length,4);
  }

  function board(x){
    const history=(x.s.seasons||[]).concat(x.s.season||[]);
    const games=history.reduce((n,a)=>n+(a.g||0),0);
    const rating=history.reduce((n,a)=>n+(a.rating||0),0);
    const film=games?cap(rating/games*8+Math.min(20,games)):30;
    const talent=root.RBC27CareerBuilder.grade(x.s);
    const reps=x.j.combine||{};
    const drills=cap(Array.from({length:7},(_,i)=>reps[i]?.score??35).reduce((a,b)=>a+b)/7);
    const interview=cap(reps[7]?.score??35);
    const world=!x.preview&&L().state();
    const position=x.pos==='LB'?'OLB':x.pos;
    const teams=Array.from({length:32},(_,i)=>{
      const peers=world?.teams?.[i]?.filter(p=>p.pos===position)||[];
      const starter=peers.length?Math.max(...peers.map(p=>p.ovr)):62+(i*17+position.length)%31;
      return {club:i,need:cap(65+talent-starter),starter};
    }).sort((a,b)=>b.need-a.need||a.club-b.club);
    const fit=teams[0].need;
    const score=cap(.35*film+.25*talent+.20*drills+.10*interview+.10*fit);
    const round=score<55?'UDFA':'ROUND '+Math.min(7,Math.max(1,Math.ceil((90-score)/5)));
    return {score,film,talent,drills,interview,fit,round,teams};
  }
  H.scouting=board;
  root.RBC27.modifiers('proLeague.careerProspect').add('career/career-pro',function(p,ctx){
    if(!p||!C.fullAllowed())return p;
    const s=C.state(ctx.master);
    if(!s)return p;
    const b=board({s,pos:s.position||'QB',j:s.journey||{}});
    const adjust=Math.round((b.score-65)*.5);
    p.ovr=Math.max(50,Math.min(96,p.ovr+adjust));
    p.nflPotential=Math.min(99,Math.max(p.ovr,p.nflPotential||p.ovr));
    p.rbScoutGrade=b.score;
    const played=(s.seasons||[]).filter(r=>r.g>0);
    const rates=played.map(r=>(r.rating||0)/r.g);
    const spread=rates.length>1?Math.max(...rates)-Math.min(...rates):0;
    const honors=root.RBC27Awards?.history?.(ctx.master)||{};
    const match=a=>a?.n===p.name&&a?.pos===p.pos;
    const awards=Object.values(honors).reduce((sum,r)=>sum+Number(match(r?.heisman))+
      Number(Array.isArray(r?.allAmerica)&&r.allAmerica.some(match)),0);
    const missed=Number(s.rbInjuryWeeks)||0;
    p.rbDraftContext=Math.min(4,awards*1.5)+(rates.length>1?2-Math.min(5,spread):0)
      -Math.min(6,missed*.5+(Number(s.hurt)>0?2:0));
    root.RBC27FranchiseCore.rookie(p);
    return p;
  });
  const gold='#ffda78',mint='#74e5bd',muted='#c2badb',red='#ff9a93',ink='var(--j-ink,#211930)',strip='var(--j-strip,#372a50)';
  const fmt=n=>'$'+Math.round(n||0).toLocaleString('en-US');
  const salary=q=>'$'+(q.salary||0)+'M';
  const term=q=>q.years+' YEAR'+(q.years===1?'':'S');
  const pay=q=>Math.round((q.salary||0)*1000000/18);
  const title=x=>x.pro?.player?.name||[x.s.fname,x.s.lname].filter(Boolean).join(' ')||'YOUR PLAYER';
  const btn=(label,to,l,y,w,h,cls='j-tab')=>H.button(label,l,y,w,h,typeof to==='string'?()=>H.open(to):to,cls);
  function stock(x,b){
    const {box,text:t,bar,portrait}=H.ui;
    return box(9,35,158,194,ink)+portrait(x,54,41,65)+t(title(x),14,111,148,18,10,gold,'center')+
      t(x.pos+'   '+b.talent+' OVR',13,131,150,16,9,'#fff','center')+
      t('STOCK   '+b.score,15,157,146,16,9,muted,'center')+bar(24,178,127,6,b.score)+
      t(b.round,15,193,146,24,13,mint,'center');
  }
  H.page('scouting',x=>{
    const {text:t,bar}=H.ui,b=board(x);
    let out=stock(x,b)+t('DRAFT GRADE',181,36,140,16,9,gold)+t('SCORE',336,36,58,16,8,muted)+t('WEIGHT',407,36,60,16,8,muted,'right');
    [['GAME FILM','film',35,'stats'],['ABILITY','talent',25,'attributes'],['WORKOUT','drills',20,'combine'],
      ['INTERVIEW','interview',10,'combine'],['TEAM FIT','fit',10,'mock']].forEach(([name,key,weight,id],i)=>{
      const y=58+i*34;
      out+=btn(name,id,179,y,104,29,'j-flat')+bar(292,y+11,60,7,b[key])+
        t(b[key],358,y,35,29,9,'#fff','right')+t(weight+'%',404,y,60,29,9,gold,'right');
    });
    return {title:'SCOUT REPORT',extra:out,footer:t('Teams draft by need and ability.',155,238,310,27,8,muted,'right')};
  });
  H.page('mock',x=>{
    const {text:t,box:b,logo,bar}=H.ui,teams=board(x).teams,page=H.frame(),start=page.clubs||0;
    let out='';
    for(const l of [9,243]){
      out+=b(l,35,228,195,ink)+t('CLUB',l+8,38,100,16,8,gold)+t(x.pos+' OVR',l+115,38,57,16,8,muted)+t('FIT',l+187,38,32,16,8,muted,'right');
    }
    teams.slice(start,start+16).forEach((r,i)=>{
      const l=i<8?9:243,y=58+(i%8)*21;
      out+=b(l+3,y,222,20,i%2?ink:strip)+logo(r.club,l+5,y+1,18,true)+t(team(r.club),l+27,y,93,20)+
        t(r.starter,l+124,y,34,20,8,muted)+bar(l+157,y+7,30,6,r.need)+t(r.need,l+188,y,30,20,8,mint,'right');
    });
    return {title:'TEAM INTEREST',extra:out,footer:t('Starter rating vs your ability',152,238,191,27,8,muted)+
      btn(start?'TOP 16':'NEXT 16',()=>{page.clubs=start?0:16;H.refresh();},352,238,117,28)};
  });
  H.preDraft=(m,done)=>{
    const x=H.context();
    if(!x||x.preview||x.j.filed)return false;
    draft=done;x.j.declaring=true;H.save();return H.home('draftPrep');
  };
  H.page('draftPrep',x=>{
    const {text:t,box:b}=H.ui,count=Object.keys(x.j.combine||{}).length;
    let out=stock(x,board(x))+t('ROAD TO THE DRAFT',180,40,282,20,11,gold)+
      t(count+' / 8 RESULTS FILED',181,65,169,17,8,muted);
    for(let i=0;i<8;i++)out+=b(353+i*14,70,10,8,x.j.combine?.[i]?mint:'#705986');
    out+=btn('COMBINE','combine',179,90,139,32,count===8?'j-tab':'j-primary')+btn('DRAFT STOCK','scouting',323,90,146,32)+
      btn('TEAM INTEREST','mock',179,128,139,32)+btn('CALL HOME','family',323,128,146,32)+
      t(count<8?'Missing events count as 35 / 100.':'All results filed.',180,166,285,21,8,count<8?gold:mint)+
      btn('ENTER DRAFT','enterDraft',179,193,290,34,count===8?'j-primary':'j-tab');
    return {title:'DRAFT PREP',extra:out};
  });
  function declare(x){
    if(x.preview){H.mockPro(x,board(x).score<55?'FREE AGENT':'DRAFT NIGHT');H.home('draftNight');return;}
    if(!draft&&!x.j.declaring)return H.toast('From junior year, Continue into a new season to declare.');
    x.j.declaring=false;x.j.filed=true;H.save();
    const done=draft;draft=null;H.close();
    if(done)return done();
    if(!root.RBC27CareerOffseason?.resumeDraft()){
      x.j.declaring=true;x.j.filed=false;H.save();H.home('draftPrep');H.toast('Could not enter the draft. Try again.');
    }
  }
  H.page('enterDraft',x=>{
    const {text:t}=H.ui,count=Object.keys(x.j.combine||{}).length;
    return {title:'ENTER THE DRAFT?',extra:stock(x,board(x))+
      t('End your college career?',180,50,283,26,11,gold)+
      t('You cannot return to school once',180,91,282,16)+t('you declare.',180,107,282,16)+
      t(count<8?(8-count)+' missing events count as 35.':'All combine events complete.',180,143,282,19,8,count<8?red:mint)+
      btn('GO BACK',H.back,179,187,134,38)+btn('DECLARE',()=>declare(x),319,187,150,38,'j-primary')};
  });
  H.mockPro=(x,label)=>{
    const free=label==='FREE AGENT',vet=label==='VETERAN'||label==='RETIREMENT';
    x.j.proYear=vet?8:1;
    H.testPro({week:1,year:x.j.proYear,club:free?-1:4,opponent:6,age:vet?29:22,salary:4,years:vet?1:4,
      entry:{pick:free?0:43,draftClub:free?-1:4},player:{name:'Jordan Hill',start:!free,stats:{}},
      offers:free?[{club:5,gap:5},{club:12,gap:1},{club:19,gap:-4}]:[]});
  };
  function draftLine(q){
    return q?.entry?.pick?'ROUND '+Math.ceil(q.entry.pick/32)+'   PICK '+q.entry.pick+'   '+team(q.entry.draftClub):'UNDRAFTED FREE AGENT';
  }
  function notYet(label){
    const {box,text:t}=H.ui;
    return {title:label,extra:box(12,44,456,168,ink)+t('Prepare for the draft to join the league.',25,83,430,26,10,gold,'center')+
      btn('DRAFT PREP','draftPrep',125,137,230,38,'j-primary')};
  }
  H.page('draftNight',x=>{
    const q=x.pro;
    if(!q)return notYet('DRAFT NIGHT');
    const debut=!x.j.draftDay;
    if(debut){x.j.draftDay=draftLine(q);H.news(x,'DRAFT NIGHT',x.j.draftDay);}
    const watch=()=>root.RBDecisions?.draft(q,title(x),x.pos,team);
    if(debut)watch();
    const {box:b,text:t,logo,portrait}=H.ui,pick=q.entry.pick,club=q.entry.draftClub;
    const recent=!x.preview&&L().state()?.rbDrafts?.slice(-1)[0]?.picks;
    const tracker=(recent||[]).filter(r=>!pick||r.n<=pick).slice(-3);
    let out=b(9,35,462,117,ink)+b(9,35,462,3,gold)+portrait(x,17,47,79)+
      t(pick?'ROUND '+Math.ceil(pick/32)+'     PICK '+pick:'UNDRAFTED',100,45,277,18,10,gold,'center')+
      t(pick?team(club):'FREE AGENCY',100,68,277,24,14,'#fff','center')+
      t(title(x)+'   '+x.pos,100,94,277,20,10,mint,'center')+logo(club,387,48,74,true)+
      t(q.club<0?'Review offers to earn a roster spot.':term(q)+'   /   '+salary(q)+' PER YEAR   /   '+salary({salary:q.years*q.salary})+' TOTAL',19,124,438,22,9,muted,'center');
    if(tracker.length)tracker.forEach((r,i)=>{
      const l=9+i*155;
      out+=b(l,157,151,34,r.n===pick?'#225046':strip)+logo(r.club,l+4,161,26,true)+
        t('#'+r.n+' '+team(r.club),l+35,158,110,15,8,gold)+t(r.pos+' '+r.name,l+35,173,110,15);
    });
    else {
      const round=Math.ceil(pick/32);
      for(let i=1;i<=7;i++)out+=b(9+(i-1)*66,157,62,33,i===round?'#225046':strip)+
        t('RD '+i,9+(i-1)*66,157,62,33,9,i===round?gold:muted,'center');
    }
    out+=btn('FAMILY','family',9,197,85,32)+btn('DRAFT REPORT','scouting',99,197,116,32)+
      btn('PRESS CONFERENCE','media',220,197,131,32)+btn('ROOKIE YEAR',()=>H.home('hub'),356,197,115,32,'j-primary');
    return {title:'DRAFT NIGHT',extra:out,footer:btn('REPLAY DRAFT',watch,183,238,252,27)};
  });
  function sign(x,o,choice){
    try{
      if(x.preview){x.pro.club=o.club;x.pro.player.start=o.gap>=0;x.pro.offers=[];if(choice){x.pro.salary=choice.salary;x.pro.years=choice.years;}}
      else if(!L().careerSign(x.m,o.club,choice?.id))return H.toast('Club or contract no longer available');
      H.news(x,'SIGNED',team(o.club)+' brings in a new '+x.pos+'.');H.home('hub');
    }catch(e){C.warn('contract',e);H.toast('Could not save that contract');}
  }
  function sim(x,result){
    const q=x.pro,paid=q.club>=0&&q.week<=18?pay(q):0;
    try{
      if(x.preview){
        if(q.week===22){q.finished=true;q.years--;}
        else {q.week++;q.opponent=q.week<=18?(q.week*3+1)%32:-1;}
      }else if(!L().careerWeek(x.m,q.week,result))return H.toast('Check your contract and schedule');
      applyFourthTrust(x,result?.fourthTrust);
      const y=H.context();
      try{if(!x.preview)root.RBCareer38?.proResult(y,q,L().state());}catch(e){C.warn('career feed',e);}
      if(paid){
        x.s.money=(x.s.money||0)+paid;
        x.j.proEarnings=(x.j.proEarnings||0)+paid;
      }
      if(y.pro?.finished){
        H.news(y,'SEASON COMPLETE',team(q.club)+'   /   Pro year '+(x.j.proYear||1));
      }
      H.save();
      // Show the box score straight after any week the player appeared in.
      const played=!x.preview&&y.pro?.entry?.pointsWeek&&y.pro.entry.pointsWeek!==q.entry?.pointsWeek;
      if(played)H.open('proGame');else H.home('hub');
      if(!x.preview&&q.club>=0&&q.opponent>=0){
        try{
          const g=L().state().weeks[q.week-1]?.find(g=>g.away===q.club||g.home===q.club);
          if(g)R.showFinal?.([team(g.away),team(g.home)],[g.a,g.h],g.home===q.club?1:0,'NFL',q.week,result?.ot);
        }catch(e){C.warn('final score',e);}
      }
      if(!x.preview&&q.week===21)root.RBHonors?.pro(L().state(),q.week);
      if(!x.preview&&!q.retired&&y.pro?.retired){
        const dialog=root.document?.getElementById('rb-final');
        const induct=()=>root.RBCareer38?.induct(y);
        if(dialog?.open)dialog.addEventListener('close',induct,{once:true});else induct();
      }
    }catch(e){C.warn('pro week',e);H.home('hub');H.toast('Game could not be saved. Retry the week.');}
  }
  H.page('proPregame',x=>{
    const q=x.pro,F=root.RBC27FranchiseCore,U=root.RBC27FranchiseUniforms,M=root.RBC27FranchiseMatch;
    if(!q?.player||!q.player.start||q.opponent<0||q.finished)return notYet('MATCH UNAVAILABLE');
    const {text:t,box:b,logo}=H.ui,frame=H.frame();
    const state=x.preview?null:{...L().state(),user:q.club},game=state&&F.game(state);
    if(!game&&!x.preview)return notYet('MATCH UNAVAILABLE');
    const pair=game?[game.away,game.home]:[q.opponent,q.club];
    const clubs=pair.map(id=>root.RBC27Franchise.club(id));
    const opts=frame.matchOptions||(frame.matchOptions={away:0,home:0,ball:Math.max(0,Math.min(5,Number(x.m.gmlop_ball)||0)),crowd:R.on('dynamicCrowd')});
    const venue=state&&M.venue(state),window=state&&M.primetime?.(state,game);
    let out=t((window?.name||venue?.icon?.replaceAll('_',' ')||'NFL WEEK '+q.week).toUpperCase(),10,34,460,19,9,gold,'center');
    for(let i=0;i<2;i++){
      const side=i?'home':'away',club=clubs[i],left=i?246:10;
      const count=Math.max(1,U.count(club)),kit=U.kit(club,opts[side],!!i);
      const color=v=>String(v||'888888').replace(/^\$/,'').replace(/^#/,'');
      out+=b(left,57,224,110,ink)+logo(pair[i],left+8,66,43,true)+t(side.toUpperCase(),left+59,61,158,13,8,muted)+
        t(team(pair[i]),left+59,75,158,25,10,gold)+
        b(left+12,112,25,12,'#'+color(kit.helmet))+b(left+40,112,25,12,'#'+color(kit.shirt))+b(left+68,112,25,12,'#'+color(kit.pants))+
        t('KIT '+(opts[side]+1)+' / '+count,left+99,107,118,20,8,muted)+
        btn('CHANGE UNIFORM',()=>{opts[side]=(opts[side]+1)%count;H.refresh();},left+8,135,208,26);
    }
    out+=btn('CROWD: '+(opts.crowd?'DYNAMIC':'STATIC'),()=>{opts.crowd=!opts.crowd;H.refresh();},10,177,224,34)+
      btn('BALL: '+(opts.ball+1),()=>{opts.ball=(opts.ball+1)%6;H.refresh();},246,177,224,34);
    return {title:'PREGAME',extra:out,footer:btn('QUICK SIM',()=>sim(x),246,237,106,29)+btn('PLAY',()=>play(x,opts),360,237,109,29,'j-primary')};
  });
  function play(x,opts={}){
    const q=x.pro;
    if(x.preview)return sim(x);
    if(match||!q.player?.start||q.opponent<0)return;
    const state=JSON.parse(JSON.stringify(L().state()));
    state.user=q.club;state.matchLength=x.m.gmlop_matchlength;
    // My Career settings belong to the active career, not the spectator NFL league.
    const difficulty=root.RBC27Difficulty;
    if(difficulty){
      state.difficulty=difficulty.setting();
      state.realism=difficulty.realismOn();
    }
    if(q.order)state.rbDepthChart=q.order;
    const clubs=state.teams.map((_,id)=>root.RBC27Franchise.club(id));
    const fields={};
    H.save();
    for(const k of ['rb_career','skin','face_x','face_y','face_set','fname','lname','rb_depth_pos']){
      const v=C.get(x.p,k);if(v!=null)fields[k]=v;
    }
    const signature=H.signature?.(x);if(signature?.ovr>=95&&signature.options.some(v=>v[0]===signature.a.name)){fields.rbEliteAbility=signature.a.name;fields.rbEliteTier=signature.a.tier||1;}
    H.close();match=true;
    fourthGame={pos:x.pos,pending:null,entries:[]};
    const done=(score,error,lines,periods)=>{
      const fourthTrust=fourthGame?.entries||[];
      fourthGame=null;match=false;
      if(error||!score){H.home('hub');H.toast(error||'Fixture still available');return;}
      sim(x,{score,lines,ot:!!periods?.ot,id:q.player.id,year:q.year,fourthTrust});
    };
    try{root.RBC27FranchiseMatch.play(state,clubs,done,{...opts,career:{id:q.player.id,fields}});}
    catch(e){C.warn('pro kickoff',e);done(null,'Could not start this fixture');}
  }
  H.proWeekActions=x=>{
    const q=x.pro;
    if(!q?.player||(q.club<0&&q.offers?.length)||q.finished||q.retired||x.j.retired||q.offers?.length)return null;
    return {play:q.player.start&&q.opponent>=0?()=>{if(x.preview)return H.open('proPregame');const state={...L().state(),user:q.club};if(q.order)state.rbDepthChart=q.order;const opts={away:0,home:0,ball:Math.max(0,Math.min(5,Number(x.m.gmlop_ball)||0)),crowd:R.on('dynamicCrowd')};H.save();H.close();try{root.RBC27Franchise.careerPregame(state,opts,{back:()=>H.home('hub'),sim:()=>sim(x),play:o=>play(x,o)});}catch(e){H.home('hub');H.toast('Pregame unavailable');}}:null,sim:()=>sim(x)};
  };
  function renew(x,explore){
    const q=x.pro;
    try{
      if(x.preview){q.finished=false;q.week=1;q.age++;q.year++;q.years=2;
        if(explore){q.club=-1;q.offers=[{club:1,gap:1},{club:3,gap:-2}];}}
      else if(!L().careerRenew(x.m,explore))return H.toast('Contract unavailable');
      const log=x.j.proLog||(x.j.proLog=[]);
      const stat=q.player?.stats||{};
      log.push({year:x.j.proYear||1,leagueYear:q.year,playerId:q.player?.id,club:q.club,stats:{...stat},salary:q.salary,summary:'NFL '+(x.j.proYear||1)+'   '+team(q.club)+'\n'+Object.entries(stat).filter(([,v])=>typeof v==='number'&&v) .map(([k,v])=>k+' '+displayStat(k,v)).join('   ')});
      x.j.proYear=(x.j.proYear||1)+1;
      delete x.j.campDone;H.save();H.home('hub');
    }catch(e){C.warn('pro offseason',e);H.toast('Could not save next season');}
  }
  function clubPanel(x){
    const {box:b,text:t,logo,portrait}=H.ui,q=x.pro;
    return b(9,35,193,195,ink)+logo(q.club,19,45,54,true)+portrait(x,67,42,76)+
      t(team(q.club),15,119,181,18,10,gold,'center')+t(title(x),15,140,181,17,9,'#fff','center')+
      t(x.pos+'   '+(q.rating??root.RBC27CareerBuilder.grade(x.s))+' OVR   AGE '+(q.age??'--'),15,163,181,16,8,muted,'center')+
      t((q.rating>=95&&x.j.signature?.name?x.j.signature.name+' '+root.RBC27Elite.tiers[x.j.signature.tier||1]:root.RBC27Elite?.ability(q.player?.pos||x.pos,q.rating,q.player)||'').toUpperCase(),15,179,181,13,8,gold,'center')+
      t(q.retired||x.j.retired?'RETIRED':q.finished?'OFFSEASON':q.club<0?'UNSIGNED':q.player?.start?'STARTER':'RESERVE',15,193,181,22,11,mint,'center');
  }
  function freeAgency(x){
    const q=x.pro,{box:b,text:t,logo}=H.ui,frame=H.frame(),o=q.offers.find(a=>a.club===frame.offer);
    function reset(){delete frame.offer;delete frame.term;H.refresh();}
    if(o){
      const terms=o.terms||[{id:'standard',salary:o.salary??q.salary,years:o.years??q.years}];
      const picked=terms.find(a=>a.id===frame.term);
      const labels={standard:'STANDARD OFFER',prove:'PROVE-IT DEAL',security:'LONG-TERM SECURITY'};
      if(picked)return {title:'SIGN CONTRACT?',back:()=>{delete frame.term;H.refresh();},extra:b(9,35,462,139,ink)+logo(o.club,27,57,91,true)+
        t(team(o.club),139,47,314,25,14,gold)+t(term(picked)+'    '+salary(picked)+' / YEAR',139,81,310,19,10)+
        t(labels[picked.id],139,108,310,18,9,mint)+t('Accepting closes all other offers.',139,136,310,19,8,muted)+
        btn('CANCEL',()=>{delete frame.term;H.refresh();},80,187,154,38)+btn('SIGN CONTRACT',()=>sign(x,o,picked),244,187,158,38,'j-primary')};
      let extra=t(team(o.club),12,36,450,20,11,gold)+t(o.gap>=0?'Projected starter':'Compete for a roster spot',12,58,450,17,9,mint);
      terms.forEach((a,i)=>{const y=80+i*48;extra+=b(9,y,462,44,ink)+
        t(labels[a.id],17,y+3,203,20,9,gold)+t(term(a)+'  /  '+salary(a)+' PER YEAR',17,y+23,310,16,8)+
        btn('REVIEW',()=>{frame.term=a.id;H.refresh();},371,y+6,91,32,'j-tab');});
      return {title:'NEGOTIATE CONTRACT',back:reset,extra};
    }
    let out=t('ASKING PRICE',12,36,112,19,9,gold)+t(salary(q)+' / YEAR    '+term(q),129,36,198,19,9)+
      t(x.pos+'   '+(q.rating??root.RBC27CareerBuilder.grade(x.s))+' OVR',337,36,130,19,9,mint,'right')+
      t('CLUB',16,60,91,16,8,muted)+t('ROLE',155,60,76,16,8,muted)+t('OVR EDGE',236,60,66,16,8,muted)+t('THEY PAY',306,60,68,16,8,muted);
    q.offers.forEach((a,i)=>{
      const y=79+i*42;
      out+=b(9,y,462,39,ink)+logo(a.club,13,y+3,33,true)+t(team(a.club),51,y,101,39,9)+
        t(a.gap>=0?'STARTER':'COMPETE',155,y,78,39,9,a.gap>=0?mint:gold)+
        t(a.gap===99?'OPEN':(a.gap>=0?'+':'')+a.gap,236,y,50,39,9)+
        t(salary(a.salary!=null?a:q),306,y,66,39,9,gold)+
        btn('SIGN',()=>{frame.offer=a.club;H.refresh();},377,y+4,87,31,i===0?'j-primary':'j-tab');
    });
    return {title:'FREE AGENCY',extra:out+t('Your rating minus the lowest starter at '+x.pos+'.',13,207,451,20,8,muted),
      footer:btn('CONTRACT','contractInfo',155,238,102,28,'j-flat')+btn('LEGACY','legacy',263,238,99,28,'j-flat')+btn('RETIRE','retire',368,238,101,28,'j-flat')};
  }
  H.page('pros',x=>{
    const q=x.pro;
    if(!q)return notYet('PRO FOOTBALL');
    const {text:t,logo,box:b}=H.ui,year=x.j.proYear||1;
    if(x.j.retired||q.retired||!q.player)return {title:'CAREER COMPLETE',extra:clubPanel(x)+
      t('Your playing career is over.',216,92,249,32,9,gold,'center')+btn('RETIREMENT','retired',216,150,249,36,'j-primary')};
    if(!q.finished&&q.offers?.length)return freeAgency(x);
    let out=clubPanel(x);
    if(q.finished){
      out+=t('SEASON COMPLETE',214,39,253,21,11,gold)+
        t(q.years>0?term(q)+' left on your deal':'Your contract has expired.',214,70,253,19)+
        t(q.years>0?'Report for another season.':'Return or test the market.',214,93,253,20,8,muted)+
        btn('NEXT SEASON',()=>renew(x,false),213,133,256,38,'j-primary');
      if(q.years<=0)out+=btn('TEST FREE AGENCY',()=>renew(x,true),213,180,256,36);
    }else{
      // An NFL week reads like a college one: the matchup across the top,
      // the player and the deal on the left, the week's choices on the right.
      const actions=H.proWeekActions(x),playNow=!!actions?.play,pre=q.week===1&&q.club>=0,ui=H.ui;
      const opp={uid:q.opponent>=0?q.opponent:null,name:q.opponent<0?'BYE WEEK':team(q.opponent)};
      out=(opp.uid!=null&&ui.banner?ui.banner(x,10,40,460,46,{label:'NFL '+H.calendarYear(x)+'  /  WEEK '+q.week,opp}):
        b(10,34,460,46,strip)+t('WEEK '+q.week,18,37,200,13,8,gold)+t(opp.name,18,52,440,20,11))+
        b(10,92,190,139,strip)+ui.portrait(x,16,96,64)+t(q.player.name||'',84,98,112,14,9,gold)+
        t(x.pos+'   AGE '+q.age,84,113,112,12,7,muted)+t(q.player.start?'STARTER':'BACKUP',84,127,112,14,9,q.player.start?mint:gold)+
        t(q.club>=0?salary(q)+' / YEAR':'NO CONTRACT',16,166,180,14,9,'#fff')+t(q.club>=0?term(q)+' LEFT':'',16,182,180,12,7,muted)+
        t(pre?'Camp score 85 earns the start.':playNow?'Ready for kickoff.':'Simulate to advance the league.',16,200,180,24,7,mint);
      out+=(ui.tile?ui.tile('PRACTICE','cone',206,92,130,62,()=>H.open('practice'))+ui.tile(pre?'PRESEASON':'DEPTH CHART','details',340,92,130,62,()=>H.open(pre?'camp':'depth')):
        btn('PRACTICE','practice',206,92,130,62)+btn(pre?'PRESEASON':'DEPTH CHART',pre?'camp':'depth',340,92,130,62));
      if(playNow)out+=btn(x.preview?'TEST GAME':'PLAY GAME',actions.play,206,160,264,40,'j-primary');
      const report=!x.preview&&!R.online()&&root.RBSunday&&L()?.state()?.phase==='season';
      if(actions)out+=btn('SIM WEEK',actions.sim,206,playNow?204:160,report?107:264,playNow?27:71,playNow?'j-tab':'j-primary');
      if(report)out+=btn('SUNDAY REPORT',()=>{
        const state={...L().state(),user:q.club};
        if(q.order)state.rbDepthChart=q.order;
        root.RBSunday.open(state);
      },317,playNow?204:160,153,playNow?27:71,'j-tab');
    }
    const footer=btn('CONTRACT','contractInfo',153,238,78,28)+btn('STAT LINE','proStats',234,238,76,28,'j-flat')+
      btn('SCHEDULE','schedule',313,238,82,28,'j-tab')+btn('RETIRE','retire',398,238,71,28,'j-flat');
    return {title:year===1?'ROOKIE YEAR '+H.calendarYear(x):'NFL '+H.calendarYear(x),extra:out,footer};
  });
  function trade(x,o){
    try{
      if(x.preview){x.pro.club=o.club;x.pro.tradeOpen=false;x.pro.trades=[];}
      else if(!L().careerTrade(x.m,o.club))return H.toast('Trade no longer available');
      H.news(x,'TRADED',team(o.club)+' trades for '+(x.pro.player?.name||'your '+x.pos)+'.');H.home('hub');
    }catch(e){C.warn('trade',e);H.toast('Could not save that trade');}
  }
  H.page('tradeRequest',x=>{
    const q=x.pro;
    if(!q?.tradeOpen)return notYet('TRADE REQUEST');
    const {box:b,text:t,logo}=H.ui,frame=H.frame(),o=q.trades.find(a=>a.club===frame.offer);
    function reset(){delete frame.offer;H.refresh();}
    if(o)return {title:'ACCEPT TRADE?',back:reset,extra:b(9,35,462,139,ink)+logo(o.club,27,57,91,true)+
      t(team(o.club),139,47,314,25,14,gold)+t(term(q)+'    '+salary(q)+' / YEAR',139,81,310,19,10)+
      t(o.gap>=0?'Projected starter':'Compete for a roster spot',139,108,310,18,9,mint)+
      t('Your contract moves with you. One trade a season.',139,136,310,19,8,muted)+
      btn('CANCEL',reset,80,187,154,38)+btn('ACCEPT TRADE',()=>trade(x,o),244,187,158,38,'j-primary')};
    let out=t(q.trades.length?'Clubs that can make the deal work':'No club can make a deal work right now.',12,36,452,19,9,gold)+
      t('CLUB',16,60,91,16,8,muted)+t('ROLE',169,60,94,16,8,muted)+t('OVR EDGE',294,60,76,16,8,muted);
    q.trades.forEach((a,i)=>{
      const y=79+i*42;
      out+=b(9,y,462,39,ink)+logo(a.club,13,y+3,33,true)+t(team(a.club),51,y,112,39,9)+
        t(a.gap>=0?'STARTER':'COMPETE',169,y,112,39,9,a.gap>=0?mint:gold)+
        t(a.gap===99?'OPEN':(a.gap>=0?'+':'')+a.gap,294,y,66,39,9)+
        btn('SELECT',()=>{frame.offer=a.club;H.refresh();},377,y+4,87,31,i===0?'j-primary':'j-tab');
    });
    return {title:'TRADE REQUEST',extra:out+t('Open through week 9, once a season.',13,207,451,20,8,muted)};
  });
  H.page('contractInfo',x=>{
    const q=x.pro;
    if(!q)return notYet('CONTRACT');
    const {text:t,bar}=H.ui,paid=Math.min(18,Math.max(0,q.week-1)),free=q.club<0;
    let out=clubPanel(x)+t(free?'ASKING PRICE':'ANNUAL SALARY',214,36,251,17,9,gold)+
      t(salary(q),214,58,130,24,14,mint)+t(term(q)+(free?'':' LEFT'),346,58,121,24,9,'#fff','right')+
      t(fmt(pay(q))+' per regular season week',214,91,252,16)+
      t(free?q.offers?.length+' offers available':paid+' / 18 pay weeks elapsed',214,113,251,16,8,muted)+
      bar(214,133,250,7,free?0:paid,18)+
      t(free?'Compare teams before signing.':'When your deal expires you can',214,151,252,16)+
      t(free?'': 'return or test free agency.',214,168,252,16)+
      t('PRO PAY   '+fmt(x.j.proEarnings),214,198,251,19,9,gold);
    const footer=q.tradeOpen?
      btn('ENDORSEMENTS','nil',151,238,112,28)+btn('TRADE','tradeRequest',265,238,66,28,'j-flat')+
      btn('LEGACY','legacy',333,238,72,28,'j-flat')+btn('TEAM','pros',407,238,62,28,'j-tab'):
      btn('ENDORSEMENTS','nil',151,238,127,28)+btn('LEGACY','legacy',283,238,87,28,'j-flat')+
      btn(free?'OFFERS':'TEAM','pros',375,238,94,28,'j-tab');
    return {title:'CONTRACT',extra:out,footer};
  });
  function displayStat(key,value){
    if(!Number.isFinite(value))return '0';
    return /(?:pct|percent|average|avg|rating|rate|per_|ratio)/i.test(key)?String(Number(value.toFixed(2))):String(Math.round(value));
  }
  H.displayProStat=displayStat;
  H.page('proGame',x=>{
    const q=x.pro;
    if(!q)return notYet('GAME REPORT');
    const {text:t,box:b}=H.ui,college=root.RBC27CareerDevelopment?.progress(x.s).points||0,points=(q.entry?.points||0)+college,rating=q.rating??root.RBC27CareerBuilder.grade(x.s);
    const stats=Object.entries(q.player?.last||{}).filter(([k,v])=>k!=='games'&&Number.isFinite(v));
    let out=clubPanel(x)+t('LAST GAME',214,37,160,16,9,gold);
    if(!stats.length)out+=t('No stats yet.',214,94,251,36,9,muted,'center');
    stats.slice(0,9).forEach(([key,value],i)=>{
      const y=56+i*13;
      out+=b(211,y,259,13,i%2?ink:strip)+t(key.replace(/_/g,' ').toUpperCase(),216,y,170,13,8)+t(displayStat(key,value),409,y,55,13,8,mint,'right');
    });
    const {cost,wait,capped}=q.upgrade||{cost:0,capped:true};
    const locked=capped?'AT POTENTIAL':wait?'PLAY '+wait+' MORE GAME'+(wait===1?'':'S'):'';
    const label=locked||('+1 OVERALL  /  '+cost+' DP');
    out+=t('DEVELOPMENT POINTS: '+points,214,180,253,14,8,gold)+
      btn(label,()=>{
        if(x.preview)return H.toast('Not available in the test career');
        try{
          const banked=Math.min(college,cost);
          if(!L().careerUpgrade(x.m,banked))return H.toast(locked||('Need '+cost+' DP for +1 OVR'));
          if(banked){const d=root.RBC27CareerDevelopment.progress(x.s);d.points-=banked;x.s.development=d;H.save();}
          H.refresh();
        }catch(e){C.warn('pro upgrade',e);H.toast('Upgrade could not be saved. Try again.');}
      },213,196,256,30,points>=cost&&!locked?'j-primary':'j-flat');
    return {title:'GAME REPORT',extra:out,footer:btn('SEASON STATS','proStats',229,238,126,28)+btn('CONTINUE',()=>H.home('hub'),360,238,109,28,'j-primary')};
  });
  H.page('proStats',x=>{
    const q=x.pro;
    if(!q)return notYet('PRODUCTION');
    const {text:t,box:b}=H.ui,stats=Object.entries(q.player?.stats||{}).filter(([,v])=>Number.isFinite(v));
    let out=clubPanel(x)+t('SEASON',214,37,160,16,9,gold)+t('LAST',357,37,48,16,8,muted,'right')+t('TOTAL',412,37,55,16,8,gold,'right');
    if(!stats.length)out+=t('No stats recorded this season.',214,94,251,36,9,muted,'center');
    stats.forEach(([key,value],i)=>{
      const y=56+i*12;
      out+=b(211,y,259,12,i%2?ink:strip)+t(key.replace(/_/g,' ').toUpperCase(),216,y,135,12,8)+
        t(displayStat(key,q.player.last?.[key]||0),354,y,49,12,8,muted,'right')+t(displayStat(key,value),409,y,55,12,8,mint,'right');
    });
    const vals=q.player?.attributes;
    if(vals){
      const skill=({QB:'ACC',RB:'CAR',WR:'CTH',TE:'CTH',OL:'BLK',K:'ACC',P:'ACC'})[q.player.pos]||'TKL';
      out+=t([skill,'PWR','SPD','STA'].map((key,i)=>key+' '+vals[i]).join('   '),211,204,259,20,8,gold,'center');
    }
    return {title:'PRODUCTION',extra:out,footer:btn('GAME REPORT','proGame',151,238,116,28)+btn('CAREER STATS','stats',270,238,114,28)+btn('LEGACY','legacy',387,238,82,28)};
  });
  function legacy(x){ // also H.legacy for the Legacy page
    const games=(x.s.seasons||[]).concat(x.s.season||[]).reduce((n,a)=>n+(a.g||0),0);
    const pro=x.j.proLog?.length||0;
    const honors=[['VARSITY',games>=1],['FOUR YEAR LETTER',games>=40],['DRAFTED',!!x.pro?.entry?.pick],['FIRST ROUND',!!x.pro?.entry?.pick&&x.pro.entry.pick<=32],
      ['PRO STARTER',!!x.pro?.player?.start||!!x.j.started],['VETERAN',pro>=4],['DECADE',pro>=10],['ALL AROUND',root.RBC27CareerBuilder.grade(x.s)>=90]];
    const score=honors.filter(a=>a[1]).length*10+Math.min(20,pro*3);
    return {score,honors};
  }
  H.legacy=legacy;
  H.week('career.pro',x=>{if(x.pro?.player?.start)x.j.started=true;});
  function summary(x){
    const {text:t,box:b,bar,portrait,logo}=H.ui,q=x.pro,a=legacy(x);
    const games=(x.s.seasons||[]).concat(x.s.season||[]).reduce((n,r)=>n+(r.g||0),0);
    return b(10,35,460,100,ink)+portrait(x,19,45,78)+
      t(title(x),110,45,237,20,11,gold)+t(q?draftLine(q):x.pos+'   COLLEGE',110,71,242,16)+
      t(games+' COLLEGE GAMES    '+(x.j.proYear||0)+' PRO YEARS',110,93,245,16,8,muted)+
      t('NFL PAY   '+fmt(x.j.proEarnings),110,111,245,16,8,mint)+
      logo(q?q.club:x.m.gmlmyteam_id,383,46,72,!!q)+
      t('LEGACY   '+a.score,12,143,125,18,9,gold)+bar(141,148,178,9,a.score)+
      t(a.score>=75?'HALL OF FAME':'75 FOR INDUCTION',326,143,140,18,8,a.score>=75?mint:muted,'right');
  }
  function earnedProAwards(history,awards,log,current,proYear){
    const seasons=log.map((r,i)=>({year:r.leagueYear??(current.year-(proYear-(r.year||i+1))),club:r.club,playerId:r.playerId??current.player?.id}));
    if(current.club>=0)seasons.push({year:current.year,club:current.club,playerId:current.player?.id});
    const rings=[],medals=[],seen=new Set();
    seasons.forEach(r=>{
      if(r.club<0||!Number.isFinite(r.year)||seen.has(r.year))return;
      seen.add(r.year);
      const champ=history.find(h=>h.year===r.year&&h.champ===r.club);
      if(champ)rings.push({year:r.year,club:r.club,title:'SUPER BOWL CHAMPION'});
      const a=awards[r.year];
      if(!a?.final||r.playerId==null)return;
      [['MVP',a.mvp?.[0]],['OFFENSIVE PLAYER OF YEAR',a.opoy],['DEFENSIVE PLAYER OF YEAR',a.dpoy],['OFFENSIVE ROOKIE OF YEAR',a.oroy],['DEFENSIVE ROOKIE OF YEAR',a.droy],['ALL-PRO',(a.allPro||[]).find(v=>v.id===r.playerId)]].forEach(([title,w])=>{
        if(w?.id===r.playerId)medals.push({year:r.year,club:w.club??r.club,title});
      });
    });
    return {rings,medals};
  }
  H.page('proAwards',x=>{
    const q=x.pro,league=!x.preview&&root.RBC27ProLeague.state(),f=H.frame(),{text:t,box:b,logo}=H.ui;
    if(!q)return notYet('NFL AWARDS');
    const earned=earnedProAwards(league?.history||[],league?.rbAwards||{},x.j.proLog||[],q,x.j.proYear||1);
    const rows=earned.rings.concat(earned.medals).sort((a,b)=>b.year-a.year),pages=Math.max(1,Math.ceil(rows.length/5)),page=Math.max(0,Math.min(pages-1,f.awardPage||0));
    let out=b(10,35,460,49,ink)+t('SUPER BOWL RINGS',17,38,220,15,8,gold)+t(earned.rings.length,17,53,220,25,15,mint)+
      t('NFL INDIVIDUAL HONORS',248,38,214,15,8,gold)+t(earned.medals.length,248,53,214,25,15,mint);
    rows.slice(page*5,page*5+5).forEach((r,i)=>{
      const y=89+i*23;
      out+=b(10,y,460,22,i%2?ink:strip)+logo(r.club,15,y+1,20,true)+t(String(H.calendarYear(x,r.year)),42,y,70,22,8,muted)+t(r.title,116,y,347,22,8,gold);
    });
    if(!rows.length)out+=t('No recorded NFL awards yet.',18,122,444,25,9,muted,'center');
    if(pages>1)out+=btn('MORE  '+(page+1)+'/'+pages,()=>{f.awardPage=(page+1)%pages;H.refresh();},175,209,130,22,'j-tab');
    return {title:'NFL TROPHY CASE',extra:out,footer:btn('COLLEGE AWARDS','awards',153,238,157,28,'j-tab')+btn('HALL OF FAME','honors',315,238,154,28,'j-tab')};
  });
  H.page('honors',x=>{
    const {text:t,box:b,bar}=H.ui,a=legacy(x);
    let out=t('LEGACY  '+a.score+' / 100',14,36,150,20,9,gold)+bar(172,42,149,8,a.score)+
      t(a.score>=75?(x.j.retired||x.pro?.retired?'INDUCTED':'QUALIFIED'):'INDUCTION AT 75',330,36,138,20,9,mint,'right');
    const goals=['Play in college','Play 40 college games','Hear your name called','Go in the first 32','Start in the NFL','Finish 4 pro seasons','Finish 10 pro seasons','Reach 90 overall'];
    a.honors.forEach(([label,ok],i)=>{
      const l=10+232*(i%2),y=63+42*Math.floor(i/2);
      out+=b(l,y,227,39,ok?'#225046':ink)+t(label,l+8,y+3,145,16,9,ok?gold:'#fff')+
        t(ok?'EARNED':'OPEN',l+157,y+3,62,16,8,ok?mint:muted,'right')+
        t(goals[i],l+8,y+20,211,15,8,muted);
    });
    return {title:'HALL OF FAME',extra:out,footer:(x.j.retired||x.pro?.retired)&&a.score>=75?btn('WATCH INDUCTION',()=>root.RBCareer38?.induct(x),153,238,315,27):t('10 per honor, up to 20 for service.',153,238,315,27,8,muted,'right')};
  });
  H.page('retire',x=>{
    const {text:t}=H.ui;
    function retire(){
      if(x.j.retired)return H.home('retired');
      x.j.retired=true;H.news(x,'FAREWELL','Legacy score '+legacy(x).score);
      if(!x.preview)L().retireLegend?.(x.m,legacy(x).score);
      H.save();if(!x.preview)root.gml_Script_s_savegame(x.m,x.m);H.home('retired');
      root.RBCareer38?.induct(x);
    }
    return {title:'HANG IT UP?',extra:summary(x)+t('Retiring ends your playing career in this slot.',10,165,460,18,8,red,'center')+
      btn('KEEP PLAYING',H.back,47,190,185,37,'j-primary')+btn('RETIRE',retire,241,190,185,37)};
  });
  H.page('retired',x=>({title:legacy(x).score>=75?'HALL OF FAME':'RETIREMENT',extra:summary(x)+
    btn('CAREER STATS','stats',10,180,112,37)+btn('SCRAPBOOK','news',127,180,100,37)+
    btn('HONORS','honors',232,180,85,37)+btn('BECOME A COACH','coachCopy',322,180,148,37,'j-primary')}));
  function empty(kind){
    return root.RBC27Saves.list(kind).find(a=>a.empty&&!a.active&&!C.hsSaved(a.file)&&!root.RBSaveStorage.has(a.file));
  }
  async function copy(x,file){
    try{
      if(x.preview||!x.j.retired||empty('dynasty')?.file!==file)return H.toast('Choose an empty Coach slot');
      const slot=empty('dynasty').slot;
      if(root.gml_Script_s_savegame(x.m,x.m)===false)throw Error('Save pending');
      const state=JSON.parse(JSON.stringify(L().state()));
      delete state.rbPlayerCareer;delete state.rbCareerClass;
      state.rbCollegeYear=x.m.gmlyear-1;
      const raw=root.RBSaveStorage.read(root.global.gmlg_savename1);
      const ini=raw.replace(/^[ \t]*rb_player_career[ \t]*=.*$/im,'').replace(/^[ \t]*rb_nfl_state[ \t]*=.*$/im,()=> 'rb_nfl_state='+JSON.stringify(state));
      if(!ini.includes('rb_nfl_state=')||ini.includes('rb_player_career='))throw Error('Save format changed');
      const result=await root.RBC27Saves.importInto(slot,new Blob([ini]));
      if(!result.ok)throw Error(result.reason);
      H.toast('Coach copy saved in slot '+slot);H.refresh();
    }catch(e){C.warn('coach copy',e);H.toast('Could not create the coach copy');}
  }
  H.page('coachCopy',x=>{
    const slot=empty('dynasty'),ok=!x.preview&&slot&&x.j.retired,{text:t,box:b,logo}=H.ui;
    return {title:'COACH YOUR SCHOOL',extra:b(10,35,460,138,ink)+logo(x.m.gmlmyteam_id,22,58,88)+
      t(ok?'COACH MODE   SLOT '+slot.slot:x.preview?'SAVED CAREER REQUIRED':'NO UNUSED SLOTS',128,52,328,22,11,gold)+
      t('Copy this world into a new Coach Mode save.',128,87,325,18)+
      t('Your original Career save stays intact.',128,111,325,18,8,mint)+
      t('Start with the same league and school.',128,135,325,18,8,muted)+
      btn('CANCEL',H.back,61,187,174,38)+btn('CREATE COPY',ok?()=>copy(x,slot.file):null,241,187,174,38,'j-primary')};
  });
  function newSlot(x,sign){
    const slot=empty('career');
    return {title:sign?'SIGNING DAY':'HIGH SCHOOL',note:'Creates a real test career in an empty slot.   /   '+x.pos,items:[
      row('CANCEL','Return to the preview',H.back),
      {label:'CREATE TEST SAVE',detail:slot?'Career '+slot.label+'    /    Byrnes HS':'No empty career slots',disabled:!slot||!x.preview,go:()=>{
        if(empty('career')?.file!==slot.file)return H.toast('Slot unavailable');
        if(root.RBSaveStorage.unsavedWrites())return H.toast('Save in progress. Try again shortly.');
        root.sessionStorage.setItem('rbc27-career-jump',JSON.stringify({file:slot.file,pos:x.pos,sign,at:Date.now()}));
        C.prepareNew(slot.file,true);
        if(root.RBC27Saves.select(slot.slot,true)!==true){root.sessionStorage.removeItem('rbc27-career-jump');H.toast('Could not enter this slot');}
      }}]};
  }
  H.page('testSlot',x=>newSlot(x,false));H.page('testSign',x=>newSlot(x,true));
  // Only saves created by the confirmed Teleport flow can skip an actual
  // season or enter the live NFL runner early. A normal slot cannot opt in.
  H.page('liveTest',x=>{
    if(x.preview||!x.j.testSlot)return {title:'TEST TOOLS',items:[row('TELEPORT','Use the disposable athlete',H.teleport)]};
    const items=[row('TELEPORT','Open the disposable athlete',H.teleport),
      row('REFILL','7 blocks and $150,000',()=>{x.j.time=7;x.s.money+=150000;H.toast('Time and cash added');})];
    if(!x.pro&&!x.j.declaring&&x.j.phase==null){
      items.push(row('SPRING GAME','Live intrasquad scrimmage','spring'),row('FALL CAMP','Play a full camp series','camp'),
        row('SKIP TO COMBINE','Enter this save in the NFL draft',()=>{
          H.preDraft(x.m,async()=>{
            try{
              await L().ensure();
              if(!C.fullAllowed()||!C.playerSeason(x.m)||x.p!==C.player(x.m))return;
              if(!L().careerDraft(x.m,x.p))throw Error('NFL league unavailable');
              H.home('draftNight');
            }catch(e){C.warn('test draft',e);x.j.filed=false;H.home('liveTest');H.toast('Could not enter the draft. Try again.');}
          });
        }));
    }else if(x.pro&&!x.j.retired){
      if(x.pro.club>=0&&!x.pro.finished)items.push(row('WIN THE JOB','Start this NFL week',()=>{
        L().careerPractice(x.m,'battle',100,true);H.home('hub');
      }));
      items.push(row('RETIREMENT','View retirement options','retire'));
    }
    return {title:'LIVE TEST SAVE',note:'These changes affect this test slot.',items};
  });
})(typeof window!=='undefined'?window:globalThis);
