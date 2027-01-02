/* College broadcasts. Pick cards are pinned before scores are known.
   The show only reads the awards archive, never runs the award engine. */
(function(w){
'use strict';
const R=w.RBC27,key='rb_campus_picks_v1',get=(map,k)=>w.ds_map_find_value(map,k);
function eligible(m){
  return !!(m&&m.gmlteamlist&&m.gmlschedule&&(m.gmlco_mode||m.gmlqb_mode)&&
    !m.rbHS&&!w.global?.rbCareerHS&&!w.global?.gmlexhibition&&!R.online()&&
    !w.RBC27FranchiseMatch?.active?.());
}
function each(list,fn){
  for(let i=0,n=w.ds_list_size(list);i<n;i++){
    const map=w.ds_list_find_value(list,i);
    if(map!==-4&&map!=null&&w.ds_exists(map,1))fn(map);
  }
}
const rankValue=t=>t.rank?26-t.rank:0;
const rate=t=>(t.w+1)/(t.w+t.l+2);
const seed=(a,h,y,k)=>((a*157+h*271+y*83+k*199)%997+997)%997;
function choose(games,year,week){
  const cards=games.map(({away:a,home:h,rival})=>{
    const luck=seed(a.id,h.id,year,week),diff=rankValue(h)-rankValue(a),form=rate(h)-rate(a);
    const weight=(rankValue(a)+rankValue(h))*2+Math.min(rankValue(a),rankValue(h))+
      (rival?19:0)+14*(rate(a)+rate(h))-Math.abs(form)*18+luck/997;
    const picks=[diff+form*16+1,form*40+diff*.45+(luck%17-8),diff*.6+form*22+4+(luck%23-11)]
      .map(n=>n>=0?h.id:a.id);
    return {away:a,home:h,rival,picks,weight};
  }).sort((a,b)=>b.weight-a.weight||a.home.id-b.home.id);
  const used=new Set();
  return cards.filter(g=>{
    if(used.has(g.home.id)||used.has(g.away.id))return false;
    used.add(g.home.id);used.add(g.away.id);return true;
  }).slice(0,5);
}
function slate(m){
  const year=+m.gmlyear||1,week=Math.max(1,+m.gmlweek||1);
  const holder=w.ds_list_find_value(m.gmlteamlist,0);
  let archive;
  try{archive=JSON.parse(get(holder,key));}catch(_){}
  if(archive?.year!==year||!archive.weeks)archive={year,weeks:{}};
  const scores=new Map(),pending=[];
  each(m.gmlschedule,f=>{
    const k=+get(f,'week'),a=+get(f,'away_team'),h=+get(f,'home_team');
    const as=Number(get(f,'away_score')??-1),hs=Number(get(f,'home_score')??-1);
    if(as>=0&&hs>=0){
      if(k<week&&as!==hs)scores.set([k,a,h].join('/'),as>hs?a:h);
    }else if(k===week&&a!==h&&!(+get(f,'neutral_site')>0)){
      const name=get(f,'rivalry_name');
      pending.push({a,h,rival:typeof name==='string'&&!/^(conf|regional|nonconference|rotation|standard)$/i.test(name)?name:''});
    }
  });
  if(!archive.weeks[week]&&pending.length){
    const ranks=new Map(),teams=new Map(),poll=w.RBC27Rankings?.order?.(m,1)||[];
    if(poll.length&&+get(poll[0],'ranking_points'))poll.slice(0,25).forEach((t,i)=>ranks.set(+get(t,'uid'),i+1));
    each(m.gmlteamlist,t=>{
      if(Number(w.gml_Script_s_get_subdivision(m,m,t))!==1)return;
      const id=+get(t,'uid'),name=String(get(t,'name')||'').trim().toUpperCase();
      if(!name||!Number.isFinite(id))return;
      const hex=String(get(t,'colshirt')||'').replace(/^[$#]/,'');
      teams.set(id,{id,name,code:String(get(t,'tla')||name).toUpperCase().slice(0,5),
        color:/^[\da-f]{6}$/i.test(hex)?'#'+hex:'#305ab2',rank:ranks.get(id)||0,
        w:+get(t,'wins')||0,l:+get(t,'losses')||0});
    });
    const games=choose(pending.filter(g=>teams.has(g.a)&&teams.has(g.h))
      .map(g=>({away:teams.get(g.a),home:teams.get(g.h),rival:w.RBStadium?.rivalry(teams.get(g.a).name,teams.get(g.h).name,g.rival)??g.rival})),year,week);
    if(games.length){
      archive.weeks[week]=games;
      w.ds_map_set(holder,key,JSON.stringify(archive));
    }
  }
  const records=[[0,0],[0,0],[0,0]];
  for(const [k,cards] of Object.entries(archive.weeks))for(const c of cards){
    const won=scores.get([k,c.away.id,c.home.id].join('/'));
    if(won!=null)c.picks.forEach((id,i)=>records[i][id===won?0:1]++);
  }
  return {week,games:archive.weeks[week]||[],records};
}
function awards(m){
  const rows=w.RBC27Awards?.history?.(m)||{};
  const year=Object.keys(rows).map(Number).filter(y=>y<=m.gmlyear&&rows[y].heisman).sort((a,b)=>b-a)[0];
  if(!year)return null;
  const a=rows[year];
  return {year,winner:a.heisman,finalists:(a.finalists||[]).slice(0,3).sort((a,b)=>a.n.localeCompare(b.n))};
}
const gold='#ffcf61',ice='#f3fbff',night='#09132a',blue='#183864',mint='#53e7cb';
const crew=['MILES','REED','COACH'];
const pick=(g,i)=>g.picks[i]===g.home.id?g.home:g.away;
const name=t=>(t.rank?'#'+t.rank+' ':'')+t.name;
const match=g=>name(g.away)+'  AT  '+name(g.home);
const clamp=x=>Math.min(1,Math.max(0,x));
function frame(c,t,data,award=false,width=480,height=270){
  const pad=(width-480)>>1,top=(height-270)>>1;
  const {games,records,week,prize}=data,g=games[0];
  c.save();c.translate(pad,top);
  const r=(x,y,b,h,col)=>{c.fillStyle=col;c.fillRect(Math.round(x),Math.round(y),Math.round(b),Math.round(h));};
  const text=(s,x,y,size,col=ice,max=420,align='center')=>{
    c.fillStyle=col;c.font='bold '+size+'px RBCOperator8,monospace';c.textAlign=align;
    c.fillText(String(s),Math.round(x),Math.round(y),max);
  };
  const band=(y,h,col)=>r(-pad,y,width,h,col);
  const confetti=()=>{for(let i=0;i<70;i++){
    r((i*137+Math.sin(i+t*4)*12+width)%width-pad,(i*31+t*(23+i%23))%height-top,2+i%3,2,i%3?gold:ice);
  }};
  band(-top,height,night);
  function helmet(x,y,team){
    for(const [dx,dy,b,h] of [[-14,-15,25,3],[-19,-12,35,5],[-22,-7,42,13],[-19,6,26,8]])
      r(x+dx,y+dy,b,h,team.color);
    r(x-13,y-13,23,2,ice);r(x-18,y-10,4,6,ice);
    r(x+6,y+5,19,3,ice);r(x+22,y+6,3,8,ice);r(x+7,y+12,17,2,ice);
    r(x-15,y-5,24,10,night);text(team.code,x-3,y+3,7,gold,22);
  }
  function crowd(team){
    band(-top,155+top,'#498add');band(30,50,'#82c1ea');
    for(let i=-Math.ceil(pad/65);i<(480+pad)/65;i++){
      const x=i*65,y=45+(i*i%4)*6;
      r(x,y,59,65,'#264674');r(x+5,y-4,50,5,ice);
      for(let j=0;j<5;j++)r(x+5+j*11,y+6,5,14,'#86a1b8');
    }
    for(let j=0;j<8;j++)for(let i=-Math.ceil(pad/9);i<(480+pad)/9;i++){
      const x=i*9+j%2*4,k=i*31+j*13,y=79+j*10+Math.round(2*Math.sin(t*8+k));
      r(x,y,8,10,k%3?team.color:ice);r(x+1,y-6,6,6,k%2?'#dc986e':'#8d4933');
      if(k%5===0)r(x-2,y-9,2,11,ice);
    }
    for(const [x,label] of [[67,'WE WANT '+team.code],[408,'HI MOM!'],[240,'MAKE NOISE']]){
      const y=58+4*Math.sin(t*4+x);
      r(x-2,y,4,39,night);r(x-46,y-10,92,21,ice);text(label,x,y+4,9,night,84);
    }
    for(const x of [8,316]){
      r(x,5,3,80,night);
      for(let j=0;j<36;j++)r(x+3+j,10+3*Math.sin(t*5-j/6),1,18,team.color);
      text(team.code,x+21,22,7,ice,30);
    }
  }
  if(award){
    for(let j=0;j<15;j++)for(const sign of [-1,1])
      r(240+sign*(35+j*16),-top,4,186+top,j%3?'#30223b':'#805329');
    text('COLLEGE FOOTBALL   /   HONORS',240,27,10,gold);
    const reveal=t>=8.35;
    if(!reveal&&t<4.5){
      text('THE FINALISTS',240,61,18);
      prize.finalists.forEach((p,i)=>{
        const y=78+i*43;
        r(54,y,372,38,blue);r(54,y,4,38,gold);
        text(p.n.toUpperCase(),70,y+16,12,ice,183,'left');
        text(p.school,407,y+16,10,gold,135,'right');
        text(p.pos+'  /  '+p.line,70,y+31,8,mint,330,'left');
      });
    }else{
      const y=64-6*clamp(t-8);
      r(220,y,40,19,gold);r(225,y+19,30,7,gold);r(235,y+26,10,18,gold);
      for(const x of [210,260]){r(x,y+3,10,4,gold);r(x,y+3,4,17,gold);r(x,y+16,12,4,gold);}
      r(225,y+42,30,6,gold);r(216,y+48,48,9,'#b16a28');r(225,y+4,7,12,ice);
      if(reveal)confetti();
      text('HEISMAN TROPHY',240,145,17,gold);
      text(reveal?prize.winner.n.toUpperCase():'AND THE WINNER IS...',240,178,20,ice,390);
      if(reveal){
        text(prize.winner.pos+'   /   '+prize.winner.school,240,202,12,mint,375);
        text(prize.winner.line||'',240,222,9,ice,350);
      }
    }
  }else if(t<7.35){
    for(let j=-14;j<16;j++)r(20*j+Math.floor(t*25)%20,-top,2,height,'#112143');
    text('COLLEGE',240,38,14,ice);text('GAMEDAY',240,73,30,gold);
    text('WEEK '+week+'    /    HOST SELECTION',240,96,10,mint);
    const shortlist=games.slice(0,3).sort((a,b)=>a.home.name.localeCompare(b.home.name));
    shortlist.forEach((card,i)=>{
      const x=240+(i-(shortlist.length-1)/2)*143;
      const y=111+Math.round((1-clamp((t-.55-i*.32)*3))*180);
      const active=Math.floor(t*4)%shortlist.length===i;
      r(x-66,y,132,97,active?gold:blue);r(x-63,y+3,126,91,night);
      helmet(x,y+28,card.home);
      text(name(card.home),x,y+62,11,ice,118);
      text('VS '+card.away.code,x,y+81,9,active?gold:mint,113);
    });
  }else if(t<11.25){
    crowd(g.home);confetti();
    band(127,110,night);band(127,3,gold);
    text('WEEK '+week+'    /    SELECTED HOST',240,152,10,mint);
    text(g.home.name,240,185,24,gold,414);
    text(match(g),240,209,12,ice,390);
    text(g.rival||'GAME OF THE WEEK',240,227,8,ice,284);
  }else if(t>=14.5&&t<18.35){
    text('SATURDAY PICKS',240,40,19,gold);
    crew.forEach((n,i)=>text(n,270+i*77,68,9,mint,71));
    games.slice(1).forEach((card,j)=>{
      const y=78+j*36;
      r(24,y,432,32,j%2?blue:'#11274b');
      text(match(card),34,y+20,9,ice,188,'left');
      crew.forEach((_,i)=>text(pick(card,i).code,270+i*77,y+21,11,gold,66));
    });
    if(games.length===1)text(match(g),240,123,14,ice);
  }else{
    crowd(g.home);
    const reveal=t>=22.4;
    crew.forEach((n,i)=>{
      const x=115+i*125,y=105+Math.round(Math.sin(t*4+i)),skin=['#b46a4b','#ffd1a5','#dc925b'][i];
      r(x-32,y+20,64,42,night);r(x-26,y+16,52,39,['#294676','#842f43','#273044'][i]);
      r(x-9,y+15,18,35,ice);r(x-3,y+19,6,28,gold);
      r(x-14,y-15,28,32,skin);r(x-16,y-17,32,8,[night,'#653318','#d5d9db'][i]);
      for(const side of [-1,1]){r(x+side*7-2,y-4,4,4,night);r(x+side*24,y+36,10,8,skin);}
      r(x-4,y+7,8,i===0&&Math.sin(t*21)>0?5:2,night);
      // Headsets, boom microphones and desk notes.
      for(const side of [-1,1]){
        r(x+side*16-2,y-7,5,13,night);r(x+side*16-1,y-4,3,6,'#526581');
        r(x+side*11-4,y+22,8,4,night);
      }
      r(x+10,y+5,6,3,night);r(x+7,y+7,5,3,night);
      if(i===1)r(x-13,y+8,26,3,'#a35933');
      if(i===2&&t>21.95)helmet(x,y-10-170*(1-clamp((t-21.95)/.45)),pick(g,i));
    });
    band(148,83,night);band(148,4,gold);
    crew.forEach((n,i)=>{
      const x=115+i*125;
      r(x-59,157,118,55,blue);
      text(n+' '+records[i].join('-'),x,174,8,ice,105);
      const shown=t>=[18.35,19.3,22.4][i];
      text(shown?pick(g,i).code:'?',x,200,16,gold,106);
    });
    text(match(g),240,228,10,ice,318);
    r(100,9,280,26,night);r(100,35,280,2,gold);
    text(reveal?'COACH PICKS '+pick(g,2).name:'GAMEDAY   /   THE DESK',240,27,11,gold,264);
  }
  const duration=award?11.3:26.9;
  band(236,34+top,night);
  const cues=award?[[0,'Three finalists. One place in college football history.'],[4.7,"And this year's Heisman Trophy goes to..."],[8.35,prize.winner.n]]:
    [[0,"It's Saturday morning! Where's College GameDay headed this week?"],[4,'Three campuses in the running.'],[5.85,'And the winner is...'],[7.35,'Pack the bus! We’re taking the show on the road!'],[11.25,'Listen to this crowd! Let’s get to the picks.'],[14.5,'Here’s how our panel sees it around the country.'],[18.35,'Now, the big one. Coach, let’s see that helmet!'],[22.4,'There it is! We’ll see you at kickoff!']];
  text(cues.filter(a=>a[0]<=t).pop()[1],44,255,9,ice,330,'left');
  r(-pad,267+top,width*clamp(t/duration),3,gold);
  c.restore();
}
function picture(m){
  try{return w.RBSelection?.build(m);}catch(e){console.warn('Playoff picture',e);return null;}
}
let active=false;
function open(m,pro=null){
  if(active||R.online()||(!pro&&!eligible(m)))return;
  const d=w.document,dialog=d.createElement('dialog');
  let data;
  try{data=pro||{...slate(m),prize:awards(m),cfp:picture(m)};}catch(e){console.warn('College broadcast',e);return;}
  const {games,week,prize,cfp}=data;
  const prev=d.activeElement;
  dialog.style.cssText='position:fixed;inset:0;width:100%;height:100%;max-width:none;max-height:none;margin:0;border:0;padding:0;background:#09132a;color:white;font:clamp(10px,2.6vmin,16px) RBCOperator8,monospace;overflow:hidden;touch-action:manipulation';
  dialog.setAttribute('aria-label',pro?'Sunday Report':'College GameDay');
  let player,raf,epoch=0;
  function stop(){
    epoch++;w.cancelAnimationFrame(raf);player?.pause();player=null;dialog.replaceChildren();
  }
  function close(){
    if(!active)return;
    stop();active=false;dialog.remove();prev?.focus?.({preventScroll:true});
  }
  dialog.onclose=close;
  dialog.oncancel=e=>{e.preventDefault();close();};
  for(const type of ['pointerdown','pointerup','touchstart','touchend','mousedown','mouseup','keydown','click'])
    dialog.addEventListener(type,e=>e.stopPropagation());
  const el=(tag,parent,content,style='')=>{
    const node=d.createElement(tag);node.style.cssText=style;node.textContent=content;parent.append(node);return node;
  };
  function btn(parent,title,fn,extra=''){
    const b=el('button',parent,title,'padding:0 12px;min-height:42px;font:inherit;'+extra);
    b.type='button';b.className='rbc-ui-btn';b.onclick=fn;return b;
  }
  function desk(result=''){
    stop();
    if(pro)return w.RBSunday.recap(dialog,pro,el,btn,()=>play(false),close);
    const menu=el('div',dialog,'','box-sizing:border-box;height:100%;padding:3vmin max(6vw,env(safe-area-inset-left));overflow:auto;text-align:center;background:linear-gradient(155deg,#163965,#09132a 70%)');
    el('div',menu,'SATURDAY  /  WEEK '+week,'color:#53e7cb;margin:1vmin 0 2vmin');
    el('h1',menu,'COLLEGE GAMEDAY','font-size:5vmin;color:#ffcf61;margin:2vmin');
    const controls=el('div',menu,'','display:flex;gap:12px;justify-content:center;flex-wrap:wrap;margin:4vmin auto');
    if(cfp){
      el('div',menu,'CFP  /  '+w.RBSelection.format(cfp),'color:'+mint);
      if(result==='bracket'){
        if(cfp.final)btn(controls,'REPLAY',()=>play(false,true));
        btn(controls,'GAMEDAY',()=>desk()).focus();
        btn(controls,'BACK',close);
        return w.RBSelection.panel(menu,cfp,el);
      }
      if(cfp.final)btn(controls,'SELECTION SUNDAY',()=>play(false,true));
      btn(controls,'PLAYOFF PICTURE',()=>desk('bracket'));
    }
    if(games.length)btn(controls,result==='show'?'REPLAY':'WATCH PICKS',()=>play(false));
    if(prize)btn(controls,'HEISMAN',()=>play(true));
    btn(controls,'BACK',close);
    if(!games.length)el('p',menu,'No campus matchups scheduled for this week.');
    if(result==='prize'){
      el('p',menu,'HEISMAN TROPHY  /  '+prize.winner.n,'color:#ffcf61');
      el('p',menu,[prize.winner.school,prize.winner.pos,prize.winner.line].join('  ·  '));
    }else if(result==='show'){
      el('p',menu,'HOST  /  '+games[0].home.name,'color:#ffcf61');
      const table=el('div',menu,'','max-width:1000px;margin:auto;display:grid;grid-template-columns:2.4fr repeat(3,1fr);line-height:1.4;gap:1px;font-size:clamp(8px,2vmin,14px)');
      const cell=(s,col)=>el('div',table,s,'padding:1.4vmin 2px;background:#162e4f;overflow-wrap:anywhere;color:'+col);
      cell('MATCHUP',mint);crew.forEach((n,i)=>cell(n+' '+data.records[i].join('-'),mint));
      games.forEach(card=>{
        cell(match(card),ice);
        crew.forEach((_,i)=>cell(pick(card,i).code,gold));
      });
    }else{
      if(games.length)el('p',menu,'HOST REVEAL   /   PANEL PICKS   /   HELMET PICK','color:#ffcf61;line-height:1.8');
      el('p',menu,prize?'Latest Heisman ceremony available.':'The ceremony unlocks when the Heisman winner is announced.','line-height:1.8;color:#bbcee3');
    }
  }
  function play(award,selection=false){
    stop();
    const id=epoch,short=!selection&&!pro&&(award?prize.finalists.length!==3:games.length<3);
    const offset=short?(award?4.5:7.35):0,end=selection?24:pro?29.5:award?11.3:26.9;
    const screen=el('canvas',dialog,'','position:absolute;inset:0;width:100%;height:100%;image-rendering:pixelated');
    const c=screen.getContext('2d');
    const finish=()=>{if(epoch===id)desk(selection?'bracket':award?'prize':'show');};
    if(!c)return finish();
    const corner='position:absolute;top:max(6px,env(safe-area-inset-top));font-size:clamp(9px,2.1vmin,13px);';
    btn(dialog,'SKIP',finish,corner+'right:max(9px,env(safe-area-inset-right));').focus();
    let muted=false;
    try{muted=Number(get(m.gmlmap_options,'op_soundfx'))===0;}catch(_){}
    const sound=btn(dialog,muted?'UNMUTE':'MUTE',()=>{
      if(!player)return;
      muted=!muted;player.muted=muted;sound.textContent=muted?'UNMUTE':'MUTE';
    },corner+'left:max(9px,env(safe-area-inset-left));');
    let silent=false,start=w.performance.now(),last=-1,moved=start;
    function fallback(){
      if(epoch!==id||silent)return;
      silent=true;player?.pause();sound.textContent='CAPTIONS';sound.disabled=true;
      start=w.performance.now()-Math.max(0,last-offset)*1000;
    }
    try{
      player=new w.Audio(selection?'selection.mp3?v=3.4':pro?'sunday.mp3?v=3.3':(award?'trophy':'campus')+(short?'-short':'')+'.mp3?v=3.2');
      player.muted=muted;player.onended=finish;player.onerror=fallback;
      player.play()?.catch(fallback);
    }catch(_){fallback();}
    function tick(now){
      if(id!==epoch)return;
      try{
        const t=offset+(silent?(now-start)/1000:player.currentTime);
        if(t>=end)return finish();
        if(t-last>=.032){
          const fit=w.RBC27Display.fit(dialog.clientWidth,dialog.clientHeight,1,true);
          if(screen.width!==fit.guiWidth||screen.height!==fit.guiHeight){
            screen.width=fit.guiWidth;screen.height=fit.guiHeight;
          }
          if(selection)w.RBSelection.frame(c,t,cfp,screen.width,screen.height);
          else if(pro)w.RBSunday.frame(c,t,data,screen.width,screen.height);
          else frame(c,t,data,award,screen.width,screen.height);
          last=t;moved=now;
        }else if(!silent&&now-moved>2500)fallback();
        raf=w.requestAnimationFrame(tick);
      }catch(e){console.warn('College broadcast',e);finish();}
    }
    raf=w.requestAnimationFrame(tick);
  }
  d.body.append(dialog);active=true;
  try{dialog.showModal();if(pro)play(false);else desk();}catch(e){close();console.warn('College broadcast',e);}
}
// Bind to the native uniform-selection screen only. Its draw callback
// also runs for the franchise preview, which carries its own scene data.
let shortcut,expires=0;
function hidePregame(){
  if(expires)w.clearTimeout(expires);
  expires=0;shortcut?.remove();shortcut=null;
}
function allowed(m){
  return eligible(m)&&!w.RBTunnel?.active?.()&&!m.gmlgamepractice&&!m.gmlsim_action&&!R.bothHuman?.()&&
    !w.global?.rbCollegeExhibition&&!w.RBC27CareerStart?.practice?.();
}
function pregame(inst){
  const m=R.master();
  if(!inst||inst.rbScene||inst.rbMascots||!allowed(m))return hidePregame();
  const bounds=w.document.getElementById('canvas')?.getBoundingClientRect();
  if(!bounds?.width||!bounds.height)return hidePregame();
  if(!shortcut){
    const b=shortcut=w.document.createElement('button');
    b.type='button';b.className='rbc-ui-btn';b.textContent='GAMEDAY';
    b.setAttribute('aria-label','College GameDay');
    b.style.cssText='position:fixed;z-index:20;transform:translate(-50%,-50%);touch-action:manipulation;padding:0;--rbc-ui-fill:#172e51;--rbc-ui-line:#ffcf61;color:#ffcf61;font-family:RBCOperator8,monospace';
    for(const type of ['pointerdown','pointerup','touchstart','touchend','mousedown','mouseup','keydown','click'])
      b.addEventListener(type,e=>e.stopPropagation());
    b.onclick=()=>{const now=R.master();if(shortcut===b&&allowed(now))open(now);};
    w.document.body.append(b);
  }
  // Match the native 480 x 270 footer between Back and Default Crowd.
  const scale=Math.min(bounds.width/480,bounds.height/270);
  Object.assign(shortcut.style,{left:bounds.left+bounds.width/2-131*scale+'px',top:bounds.top+bounds.height/2+113*scale+'px',
    width:88*scale+'px',height:32*scale+'px',fontSize:9*scale+'px'});
  if(expires)w.clearTimeout(expires);
  expires=w.setTimeout(hidePregame,180);
}
const preview=w.JSON_game?.GMObjects?.find(o=>o?.pName==='obj_prematch');
if(typeof preview?.DrawGUI==='function'){
  const draw=preview.DrawGUI;
  preview.DrawGUI=function(inst){
    const result=draw.apply(this,arguments);
    try{pregame(inst);}catch(_){hidePregame();}
    return result;
  };
}
w.RBCampus={eligible,open,frame,choose,slate,awards,hidePregame};
R.week?.listen('campus/picks',{after:({master:m})=>{
  try{if(eligible(m)&&m.gmlweek>0){slate(m);picture(m);}}catch(e){console.warn('College picks',e);}
}});
})(window);
