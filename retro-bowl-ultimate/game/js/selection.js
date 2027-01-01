// FBS desk. Read the published field, never invoke the seed picker (it reserves bowl slots).
(function(w){
'use strict';
const get=(t,k)=>w.ds_map_find_value(t,k),key='rb_selection_v1';
const titles=[['AAC',3],['ACC',14,2],['BIG TEN',16,5],['BIG 12',4],['CUSA',6],['MAC',15,8],['MWC',13,9],['PAC-12',10],['SEC',17,11],['SUN BELT',12]];
function title(m,i,teams){
  const [name,...ids]=titles[i],pool=teams.filter(t=>ids.includes(t.cnf));
  let pair=pool.slice().sort((a,b)=>b.margin-a.margin||a.rank-b.rank).slice(0,2),winner,scheduled=false;
  const f=w.gml_Script_s_get_fix_by_competition_id?.(m,m,6000+i,m.gmlschedule);
  if(f!=null&&f!==-4&&w.gml_Script_s_is_fix_filled(m,m,f)){
    const actual=['away_team','home_team'].map(k=>pool.find(t=>t.uid===+get(f,k)));
    if(actual.every(Boolean)){
      pair=actual;scheduled=true;
      if(w.gml_Script_s_is_fix_played(m,m,f))winner=pair.find(t=>t.uid===+w.gml_Script_s_get_fix_winner_id(m,m,f));
    }
  }
  return {name,pair,scheduled,winner,favorite:winner||pair.slice().sort((a,b)=>a.rank-b.rank)[0]};
}
function build(m){
  const core=w.RBC27PlayoffCore,format=w.RBC27Playoffs;
  if(!core||!format)return null;
  const size=format.built(),selected=format.size(),week=+m.gmlweek,year=+m.gmlyear;
  const info={size,selected,week,year,ready:false};
  const holder=w.ds_list_find_value(m.gmlteamlist,0);
  let log;
  try{log=JSON.parse(get(holder,key));}catch(_){}
  if(log?.year!==year||!log.polls)log={year,polls:{}};
  const poll=w.RBC27Rankings.order(m,1);
  if(!poll.length||!+get(poll[0],'ranking_points'))return info;
  const last=log.polls[week-1];
  const teams=poll.map((t,i)=>{
    const uid=+get(t,'uid'),name=String(get(t,'name')||'').toUpperCase();
    const old=last?.indexOf(uid);
    return {uid,name,code:String(get(t,'tla')||name).toUpperCase().slice(0,6),rank:i+1,
      move:old>=0?old-i:null,mine:uid===+m.gmlmyteam_id,cnf:+get(t,'conference'),
      margin:(+get(t,'wins_cnf')||0)-(+get(t,'losses_cnf')||0),
      wins:+get(t,'wins')||0,losses:+get(t,'losses')||0,ties:+get(t,'ties')||0};
  });
  const ids=teams.map(t=>t.uid);
  if(!log.polls[week]){
    log.polls[week]=ids;
    for(const k of Object.keys(log.polls))if(+k<week-1)delete log.polls[k];
  }
  const save=()=>{const value=JSON.stringify(log);if(get(holder,key)!==value)w.ds_map_set(holder,key,value);};
  const ranked=teams.filter(t=>t.wins+t.losses+t.ties>0);
  if(ranked.length<size+4){save();return info;}
  const conferences=titles.map((_,i)=>title(m,i,ranked));
  const champs=core.POWER_TITLES.map(([cid])=>conferences[cid-6000].favorite?.uid??-1);
  if(size===12){
    const nd=teams.slice(0,12).find(t=>/\bNOTRE\s+DAME\b/.test(t.name));
    if(nd)champs.push(nd.uid);
  }
  const cache=m.gmlcfp12_seed_year===m.gmlyear&&m.gmlcfp12_seed_schedule===m.gmlschedule&&m.gmlcfp12_seed_uids;
  const valid=a=>Array.isArray(a)&&a.length===size&&new Set(a).size===size&&a.every(id=>ids.includes(id));
  const actual=Array.isArray(cache)&&cache.length===(size===4?12:size)?cache.slice(0,size).map(Number):null;
  if(week>=17&&valid(actual)&&(!valid(log.field)||actual.some((id,i)=>id!==log.field[i]))){
    log.field=actual;
    log.out=ranked.filter(t=>!actual.includes(t.uid)).slice(0,4).map(t=>t.uid);
  }
  save();
  const final=week>=17&&valid(log.field);
  const field=final?log.field:core.field(size,ranked,champs).seeds;
  const lookup=id=>teams.find(t=>t.uid===id);
  const seeds=field.map(lookup),out=final?log.out.map(lookup):ranked.filter(t=>!field.includes(t.uid)).slice(0,4);
  const byes=size===24?8:size===12?4:0;
  const pairs=Array.from({length:(size-byes)/2},(_,i)=>[byes+i+1,size-i]);
  // Change one title result at a time and hold the current poll fixed.
  const swings=[];
  if(!final&&size!==4)core.POWER_TITLES.forEach(([cid],index)=>{
    const c=conferences[cid-6000];
    if(c.winner||c.pair.length!==2)return;
    const underdog=c.pair.find(t=>t!==c.favorite);
    const alternate=champs.slice();alternate[index]=underdog.uid;
    const revised=core.field(size,ranked,alternate).seeds;
    const lost=seeds.find(t=>!revised.includes(t.uid));
    if(lost)swings.push(c.name+' / '+underdog.code+' WIN: '+underdog.code+' IN, '+lost.code+' OUT');
  });
  const auto=new Set(size===4?[]:[...champs,ranked.find(t=>core.GROUP_OF_6.includes(t.cnf))?.uid]);
  return {...info,ready:true,final,swings,seeds,out,byes,pairs,conferences,top:teams.slice(0,25),
    bubble:seeds.filter(t=>!auto.has(t.uid)).slice(-3)};
}
const gold='#ffcf61',mint='#53e7cb',ice='#f3fbff',blue='#142f53';
const movement=t=>t.move==null?'':t.move===0?'  -':t.move>0?'  UP '+t.move:'  DOWN '+(-t.move);
const format=p=>p.size+' TEAMS'+(p.selected!==p.size?'  /  NEXT YEAR '+p.selected:'');
function panel(parent,p,el){
  const box=el('div',parent,'','max-width:900px;margin:auto;font-size:clamp(10px,2.5vmin,16px);line-height:1.5;overflow-wrap:anywhere');
  const head=s=>el('h2',box,s,'font-size:1.1em;color:'+mint+';margin:2em 0 .7em');
  const row=(s,mine=false)=>el('div',box,s,'padding:1.6vmin 2%;margin:2px 0;background:'+blue+';color:'+(mine?gold:ice));
  const team=(t,i)=>row((i?'#'+i+'  ':'')+t.name+'  '+t.wins+'-'+t.losses+(t.ties?'-'+t.ties:'')+movement(t),t.mine);
  head((p.final?'OFFICIAL FIELD':'PROJECTION')+'  /  '+format(p));
  if(!p.ready){row('Waiting for the first poll and enough teams with games played.');return;}
  const seed=n=>'#'+n+' '+p.seeds[n-1].code;
  if(p.byes)row('FIRST ROUND BYES  /  '+p.seeds.slice(0,p.byes).map((_,i)=>seed(i+1)).join('  •  '));
  head(p.size===4?'SEMIFINALS':p.size===8?'QUARTERFINALS':'OPENING ROUND');
  for(const [a,b] of p.pairs)row(seed(b)+(p.byes?' AT ':' VS ')+seed(a)+(p.byes?'  /  WINNER VS '+seed(2*p.byes+1-a):''),p.seeds[a-1].mine||p.seeds[b-1].mine);
  if(p.size===24)row('QUARTERFINALS  /  Second-round winners from the 1-8, 4-5, 2-7 and 3-6 sides meet.');
  if(p.size>4)row('SEMIFINALS  /  1-8 vs 4-5  •  2-7 vs 3-6');
  row('NATIONAL TITLE  /  Semifinal winners');
  head('PLAYOFF SEEDS');p.seeds.forEach((t,i)=>team(t,i+1));
  if(!p.final){
    head('ON THE BUBBLE  /  LAST IN');
    p.bubble.forEach(t=>team(t,t.rank));
    if(p.swings.length){
      head('IF THE POLL HOLDS  /  ONE UPSET AT A TIME');
      p.swings.forEach(s=>row(s));
    }
    row(p.size===4?'Four-team format uses rankings only.':'A lower-ranked Power champion can push an at-large team out.');
  }
  head('FIRST FOUR OUT');p.out.forEach(t=>team(t));
  head('CONFERENCE CHAMPIONSHIPS');
  for(const c of p.conferences)if(c.pair.length===2)row(c.name+'  /  '+c.pair.map(t=>t.code).join(' VS ')+(c.winner?'  /  WON: ':c.scheduled?'  /  PICK: ':'  /  PROJECTED: ')+c.favorite.code,c.pair.some(t=>t.mine));
  head('TOP 25  /  POLL MOVEMENT');
  if(p.top[0].move==null)row('Changes appear after consecutive weekly polls.');
  p.top.forEach(t=>team(t,t.rank));
}
const cues=[[0,'Welcome to Selection Sunday! The wait is over.'],[4,'Here are the highest seeds in the field.'],[9,'Take a look at these matchups.'],[14,'These four teams just missed the cut.'],[19,'Who’s bringing home the national championship?']];
function frame(c,t,p,width,height){
  const left=(width-480)>>1,top=(height-270)>>1;
  c.save();c.translate(left,top);
  const box=(x,y,b,h,color)=>{c.fillStyle=color;c.fillRect(x,y,b,h);};
  function label(s,x,y,size,color=ice,max=410){
    c.font='bold '+size+'px RBCOperator8,monospace';c.textAlign='center';c.fillStyle=color;c.fillText(s,x,y,max);
  }
  box(-left,-top,width,height,'#07172e');
  for(let i=0;i<width+90;i+=32)box(i-left-Math.floor(t*14)%32,-top,5,height,'#0b203a');
  label('CFP  /  '+p.size+' TEAMS',240,26,11,mint,230);
  if(t<4||t>=19){
    for(let i=0;i<60;i++)box((i*113)%width-left,Math.floor((i*37+t*(25+i%16))%height)-top,3,4,i%2?gold:mint);
    box(35,78,410,109,blue);box(35,78,410,4,gold);
    label(t<4?'SELECTION':'THE FIELD',240,127,27);
    label(t<4?'SUNDAY':'IS SET',240,165,25,gold);
    label(t<4?'COLLEGE GAMEDAY':'ROAD TO THE NATIONAL TITLE',240,214,10,mint);
  }else if(t>=9&&t<14){
    label(p.size===4?'SEMIFINALS':p.size===8?'QUARTERFINALS':'OPENING ROUND',240,62,15,gold);
    p.pairs.forEach(([a,b],i)=>{
      const x=p.size===24?130+220*Math.floor(i/4):240,y=83+(i%4)*36;
      const side=n=>'#'+n+' '+p.seeds[n-1].code;
      box(x-106,y,212,30,blue);label(side(b)+(p.byes?' @ ':' VS ')+side(a),x,y+20,11,ice,200);
    });
  }else{
    const outside=t>=14;
    label(outside?'FIRST FOUR OUT':p.byes?'TOP SEEDS  /  BYES':'TOP SEEDS',240,58,14,gold);
    const list=outside?p.out:p.seeds.slice(0,p.byes||Math.min(4,p.size/2));
    list.forEach((s,i)=>{
      const wide=list.length<=4,x=wide?240:130+220*Math.floor(i/4),y=77+(i%4)*37;
      const shift=Math.floor(490*Math.max(0,1-(t-(outside?14:4)-i*.29)*4));
      box(x-(wide?194:105)-shift,y,wide?388:210,31,blue);
      label((outside?'':'#'+(i+1)+'  ')+s.name,x-shift,y+21,12,s.mine?gold:ice,wide?370:198);
    });
  }
  box(-left,235,width,35+top,'#061123');label(cues.filter(a=>a[0]<=t).pop()[1],240,256,9,ice,452);
  box(-left,267+top,Math.round(width*t/24),3,gold);c.restore();
}
w.RBSelection={build,format,panel,frame};
})(window);
