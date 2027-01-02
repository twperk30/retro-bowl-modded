/* Replay only the last live play. The season engine remains the sole writer of stats. */
(function(w){
'use strict';
const R=w.RBC27, games=new WeakMap();
const read=(map,k)=>map!=null&&map!==-4&&w.ds_exists(map,1)&&w.ds_map_exists(map,k)?w.ds_map_find_value(map,k):undefined;
// Regular-season individual game highs in franchise-core order, including former cities.
// NFL 2026 Record & Fact Book, club pages 47–235 (through 2025 season):
// https://static.www.nfl.com/image/upload/league/apps/league-site/media-guides/2026/2026-Record-and-Fact-Book.pdf
// All columns cross-checked with StatMuse per club (2027-01-01), e.g.
// https://www.statmuse.com/nfl/ask/philadelphia-eagles-most-receiving-touchdowns-in-a-game-by-a-player
// Cleveland passing correction: https://www.clevelandbrowns.com/news/jameis-winston-sets-franchise-record-in-passing-yards
const categories=['rush_yards','pass_yards','pass_touchdowns','receptions','rec_yards','int','sacks','rec_touchdowns','rush_touchdowns','completions'];
const clubHighs=[
  [273,463,6,15,265,3,4.5,4,5,42], // Buffalo Bills
  [228,521,6,15,253,4,4.5,4,4,39], // Miami Dolphins
  [212,517,6,16,217,3,4.0,4,4,45], // New England Patriots
  [219,496,6,17,228,3,4.0,4,3,42], // New York Jets
  [251,499,7,21,226,4,4.0,4,5,39], // Denver Broncos
  [259,504,6,14,309,4,7.0,4,4,43], // Kansas City Chiefs
  [243,503,6,18,260,3,6.0,5,4,43], // Los Angeles Chargers
  [229,513,6,14,247,3,5.0,4,3,43], // Las Vegas Raiders
  [295,442,5,13,258,2,4.0,4,4,37], // Baltimore Ravens
  [278,525,6,16,266,3,5.0,4,4,40], // Cincinnati Bengals
  [286,497,5,14,265,3,5.0,3,5,40], // Cleveland Browns
  [236,522,6,17,284,4,4.5,4,3,44], // Pittsburgh Steelers
  [231,527,6,14,273,3,4.0,3,3,43], // Houston Texans
  [253,472,6,15,224,3,4.5,3,4,42], // Indianapolis Colts
  [234,432,5,16,291,2,4.0,3,5,37], // Jacksonville Jaguars
  [250,527,7,13,272,3,4.0,3,4,41], // Tennessee Titans
  [253,506,5,18,250,3,5,4,4,42], // Dallas Cowboys
  [234,513,7,14,269,3,6.0,4,4,41], // New York Giants
  [255,471,7,15,237,4,4.5,4,3,37], // Philadelphia Eagles
  [221,471,6,14,255,4,4.0,3,3,41], // Washington Commanders
  [228,522,6,16,256,4,5.0,5,4,47], // Arizona Cardinals
  [247,554,5,18,336,3,5.0,4,4,45], // Los Angeles Rams
  [212,476,6,20,289,4,6.0,5,4,38], // San Francisco 49ers
  [266,452,5,15,261,3,4.0,4,4,39], // Seattle Seahawks
  [275,468,7,14,249,3,4.5,4,4,36], // Chicago Bears
  [237,520,5,14,329,4,5.5,4,4,38], // Detroit Lions
  [218,480,6,14,257,4,5.0,4,4,39], // Green Bay Packers
  [296,490,7,15,223,3,5.0,4,3,40], // Minnesota Vikings
  [220,509,5,15,300,2,6.0,3,4,42], // Atlanta Falcons
  [210,448,5,15,201,3,4.0,3,4,36], // Carolina Panthers
  [206,510,7,16,211,3,4.0,4,6,39], // New Orleans Saints
  [251,486,5,15,216,3,4.0,4,4,41], // Tampa Bay Buccaneers
];

// Save history may raise a real mark. A missing baseline cannot certify a record.
function teamHigh(s,club,label){
  const floor=clubHighs[club]?.[categories.indexOf(label)];
  if(!floor)return null;
  const prior=s.rbRecordBook?.['game:'+label],local=s.rbTeamRecords?.[club+':'+label];
  return {value:Math.max(floor,Number(local?.value)||0,prior?.club===club?Number(prior.value)||0:0)};
}
const normalize=(key,n)=>key==='sacks'?Math.round(n*2)/2:Math.round(n);
const fields=[
 ['yards','pass_yards','BestPass','PASS YDS','q'],['touchdowns','pass_touchdowns','MostTDPasses','PASS TD','q'],
 ['yards','rec_yards','BestRec','REC YDS','r'],['touchdowns','rec_touchdowns','MostTDRec','REC TD','r'],
 ['complete','completions',null,'COMPLETIONS','q'],['complete','receptions',null,'RECEPTIONS','r'],
 ['rush_yards','rush_yards','BestRush','RUSH YDS'],['rush_touchdowns','rush_touchdowns','MostTDRush','RUSH TD'],
 ['tackles','tackles','MostTackles','TACKLES','d'],['sacks','sacks','MostSacks','SACKS','d'],['int','int','MostInt','INTERCEPTIONS','d']
];
function targets(c,m,pro){
  const rows=[],marks=new Map(),scopes=['game','season','career'];
  const books=pro&&scopes.map(s=>w.rbLeagueBook(pro.league,s));
  for(const side of pro?[0,1]:[+c.gmlhuman_team]){
    const club=pro?.clubs[side],list=c.gmlteam_roster?.[side]??m.gmlroster;
    if(list==null||list===-4||!w.ds_exists(list,2))continue;
    const team=read(c.gmlteam?.[side],'tla')||'';
    for(let i=0;i<w.ds_list_size(list);i++){
      const map=w.ds_list_find_value(list,i),id=read(map,'rb_franchise_id');
      const p=pro?.league.teams[club]?.find(x=>x.id===id);
      if(pro&&!p)continue;
      const pos=p?.pos??+read(map,'position');
      const group=[1,'QB'].includes(pos)?'q':[2,3,4,'RB','TE','WR'].includes(pos)?'r':
        [6,7,8,9,'DL','MLB','OLB','S','DB'].includes(pos)?'d':'';
      if(!group)continue;
      const name=p?.name||[read(map,'fname'),read(map,'lname')].filter(Boolean).join(' ');
      if(!name)continue;
      for(const [key,label,tag,title,role] of fields){
        if(role&&role!==group)continue;
        const row={map,name,team,key,title,limits:[],last:+read(map,'stat_'+key)||0};
        scopes.forEach((scope,j)=>{
          const stat=j===0?0:pro?Number(p[scope+'Stats']?.[key]??p[scope+'Stats']?.[label]??0):Number(read(map,scope+'_'+key)||0);
          function add(code,type,old){
            if(!(normalize(key,old?.value)>0))return;
            if(!marks.has(code))marks.set(code,{value:normalize(key,old.value),owner:null});
            const mark=marks.get(code);
            // A standing career leader extending their total isn't a new winner every week.
            if(j&&p&&old.id===p.id&&normalize(key,stat)>=mark.value)mark.owner=map;
            if(j&&!p&&normalize(key,stat)>=mark.value&&mark.holder&&
              mark.holder===w.gml_Script_s_get_player_name_for_record?.(m,m,map))mark.owner=map;
            row.limits.push({scope,type,stat,mark});
          }
          if(pro){
            const code=scope+':'+label,old=books[j][code];
            if(label!=='tackles')add(code,'NFL',old); // No verified historical tackle baseline.
            if(!j)add(club+code,'TEAM',teamHigh(pro.league,club,label));
          }else{
            const name=read(c.gmlteam?.[side],'name')||team;
            const marks50=w.RBCollege50?.lookup(name,label,j);
            if(!marks50)return;
            const code='ui_'+tag+scope[0].toUpperCase()+scope.slice(1);
            const rec=tag?w.gml_Script_s_get_record(m,m,code):-4;
            const high=Number(read(rec,'stat'))||0;
            for(const [type,base] of [['FBS',marks50.national],['SCHOOL',marks50.school]]){
              if(!base)continue;
              const id=type+scope+label;
              add(id,type,{value:Math.max(base,high)});
              if(high>=base&&marks.has(id)){
                const mark=marks.get(id);
                mark.holder=read(rec,'qbname')||read(rec,'playername');
                if(j&&mark.holder&&stat>=high&&mark.holder===w.gml_Script_s_get_player_name_for_record?.(m,m,map))mark.owner=map;
              }
            }
          }
        });
        if(row.limits.length)rows.push(row);
      }
    }
  }
  return rows;
}
function scan(rows){
  const hits=[];
  for(const row of rows){
    const n=Number(read(row.map,'stat_'+row.key)||0),last=row.last;
    row.last=n;
    if(!(n>last))continue;
    for(const {scope,type,stat,mark} of row.limits){
      const value=normalize(row.key,stat+n),old=mark.value;
      if(!(value>old))continue;
      if(normalize(row.key,stat+last)<=old&&mark.owner!==row.map){
        const match=hits.find(h=>h.map===row.map&&h.scope===scope&&h.title===row.title);
        if(match){match.type=type==='SCHOOL'?'SCHOOL + FBS':'TEAM + NFL';match.teamOld=old;}
        else hits.push({type,scope,old,value,map:row.map,name:row.name,team:row.team,title:row.title});
      }
      mark.owner=row.map;mark.value=value;
    }
  }
  return hits.sort((a,b)=>Number(b.type.includes('NFL'))-Number(a.type.includes('NFL')));
}
function capture(lib,b){
  const players=[];
  for(const asset of [lib.ASSET_OFFENSE,lib.ASSET_DEFENSE]){
    for(const p of lib.list(asset)){
      if(p&&!p.gmldead&&Number.isFinite(+p.x)&&Number.isFinite(+p.y))
        players.push([+p.x,+p.y,!!p.gmloffense,p.gmlpmap,p.id??p.gmlinum,p===b.gmlholder||(p.id!=null&&p.id===b.gmlholder)]);
    }
  }
  return {x:+b.x,y:+b.y,z:+b.gmlheight||0,players};
}
function frame(g,play,h,t){
  const rect=(x,y,a,b,color)=>{g.fillStyle=color;g.fillRect(Math.round(x),Math.round(y),a,b);};
  const gold='#ffcf57',white='#f6f7ef',night='#060d1b';
  function text(str,x,y,size,color,max=525){
    g.font=size+'px RBCOperator8, monospace';g.textAlign='center';g.fillStyle=color;
    g.fillText(String(str).toUpperCase(),x,y,max);
  }
  rect(0,0,584,270,night);
  for(let i=0;i<100;i++){
    const x=(i*97)%584,y=45+(i*37)%216;
    rect(x,y,7,6,'#26334a');rect(x-2,y+6,11,10,i%2?'#122040':'#182a4a');
    if((i+Math.floor(t*6))%29===0)rect(x,y,4,4,white);
  }
  rect(26,27,532,227,'#293950');rect(30,31,524,219,night);
  for(let i=0;i<64;i++)for(const y of [30,249])rect(35+i*8,y,4,3,(i+Math.floor(t*9))%4?gold:white);
  text('STADIUM  /  INSTANT REPLAY',292,19,11,white,370);
  rect(36,36,512,26,'#7f233a');
  text(h.film?(t>=4.15?'END OF PLAY  /  TAP TO REPLAY':h.action==='RESUME'?'PAUSED  /  TAP TO RESUME':'GAME FILM  /  TAP TO PAUSE'):'NEW '+h.type+' RECORD',292,55,15,gold,490);
  const pos=Math.min(1,Math.max(0,t/4.15))*(play.length-1);
  const i=Math.floor(pos),a0=play[i],a1=play[i+1]||a0;
  const mix=(a,b)=>a+(b-a)*(pos-i);
  const f={x:mix(a0.x,a1.x),y:mix(a0.y,a1.y),z:mix(a0.z,a1.z)};
  g.save();g.beginPath();g.rect(36,62,512,119);g.clip();
  rect(36,62,512,119,'#145840');
  const cx=f.x+Math.max(-220,Math.min(220,(play[0].x-f.x)*.35)),cy=f.y;
  const X=x=>292+(x-cx)*.45,Y=y=>122+(y-cy)*.45;
  for(let i=-10;i<=35;i++){
    const x=X(i*100);
    if(i%2)rect(x,62,45,120,'#196247');
    rect(x,62,1,120,'#8bbca3');
    for(let k=1;k<5;k++)for(const y of [95,151])rect(x+k*9,y,1,4,'#81ad92');
  }
  for(const [x0,y0,off,map,id,holder] of a0.players){
    const next=a1.players.find(p=>p[2]===off&&(id!=null?p[4]===id:map!=null&&p[3]===map));
    const x=next?mix(x0,next[0]):x0,y=next?mix(y0,next[1]):y0;
    const stride=next&&Math.hypot(next[0]-x0,next[1]-y0)>1?Math.round(2*Math.sin(pos*1.8)):0;
    const a=X(x),b=Y(y),color=off?'#43e3d2':'#fd635c';
    rect(a-6,b,13,3,'#10332e');rect(a-4-stride,b-5,3,5,night);rect(a+2+stride,b-5,3,5,night);
    rect(a-6,b-10,12,6,color);rect(a-4,b-16,9,7,off?white:night);rect(a-1,b-16,2,6,color);
    rect(a-1,b-9,2,4,white);
    if(h.film?holder:h.map===map)for(let k=0;k<4;k++)rect(a-4+k,b-24+k,9-2*k,1,gold);
  }
  const x=X(f.x),y=Y(f.y)-10-Math.min(30,f.z*.45);
  rect(x-6,y-4,13,9,gold);rect(x-5,y-3,11,7,night);rect(x-3,y-1,7,3,'#cb7637');rect(x-1,y-1,3,1,white);
  g.restore();
  rect(38,65,71,15,night);text(h.action||'REPLAY',74,76,9,white);
  text([h.team,h.name].filter(Boolean).join('  /  '),292,202,17,white,490);
  const prior=h.type==='SCHOOL + FBS'?'SCHOOL '+h.teamOld+' / FBS '+h.old:h.teamOld!=null&&h.teamOld!==h.old?'TEAM '+h.teamOld+' / NFL '+h.old:'OLD '+h.old;
  text(h.film?h.title:h.scope+'  '+h.title+'   '+prior+'   NEW '+h.value,292,228,15,gold,490);
  rect(39,240,506,3,'#243453');rect(39,240,Math.round(506*Math.min(1,t/(h.film?4.15:5))),3,'#54e4d1');
}
function show(c,play,hits){
  if(!play.length||!hits.length||+c.gmlstate!==2||!w.gml_Script_s_pause_is_available(c,c))return false;
  let el,done=false,timer;
  function key(e){if(e.key==='Escape'){e.stopPropagation();close();}}
  function close(){
    if(done)return;
    done=true;
    w.clearTimeout(timer);w.removeEventListener('keydown',key,true);el?.remove();
    if(R.controller()===c&&+c.gmlstate===10){
      c.gmldraw_pause_ui=true;
      w.gml_Script_s_pause_toggle(c,c,true);
    }
  }
  try{
    w.gml_Script_s_pause_toggle(c,c,false);
    if(+c.gmlstate!==10)return false;
    el=document.createElement('div');el.id='rb-record-replay';
    el.style.cssText='position:fixed;inset:0;background:#060d1b;display:grid;place-items:center;z-index:2147483646;touch-action:none';
    const cv=document.createElement('canvas'),skip=document.createElement('button');
    cv.width=584;cv.height=270;
    cv.style.cssText='position:static;width:min(100%,216.29vh);height:auto;max-height:100%;object-fit:contain;image-rendering:pixelated';
    skip.textContent='SKIP';
    skip.style.cssText='position:absolute;right:max(3%,env(safe-area-inset-right));top:max(1%,env(safe-area-inset-top));background:#192c48;color:white;border:2px solid white;padding:7px 11px;font:13px RBCOperator8,monospace;touch-action:manipulation';
    skip.onclick=close;el.append(cv,skip);document.body.append(el);
    w.addEventListener('keydown',key,true);
    const g=cv.getContext('2d'),start=performance.now(),duration=Math.max(5,2.5*hits.length);
    function tick(){
      if(done)return;
      try{
        const t=(performance.now()-start)/(duration*1000);
        if(t>=1||!el.isConnected||R.controller()!==c||+c.gmlstate!==10)return close();
        frame(g,play,hits[Math.floor(t*hits.length)],5*t);
        w.requestAnimationFrame(tick);
      }catch(e){close();console.warn('Record replay',e);}
    }
    timer=w.setTimeout(close,duration*1000+300);tick();return true;
  }catch(e){close();throw e;}
}
function step(c){
  if(!c||+c.gmlstate!==2||R.online()||R.bothHuman?.()||w.global?.gmlexhibition)return;
  const m=R.master(),lib=w.RBC27DefenseControls?.lib,b=lib?.currentBall();
  if(!m||!b||m.gmlgamepractice||m.rbHS||w.global?.rbCareerHS)return;
  let s=games.get(c);
  if(s?.disabled)return;
  const state=+b.gmlstate,live=!b.gmlis_dead&&[1,2,3,5,9,19].includes(state);
  if(!s){
    if(!c.gmlteam_roster||!live||+c.gmlkicking)return;
    const pro=w.RBC27FranchiseMatch?.recordState();
    if(!pro&&!m.gmlco_mode&&!m.gmlqb_mode)return;
    s={rows:targets(c,m,pro),frames:[],ticks:0};
    s.disabled=!s.rows.length;games.set(c,s);
  }
  if(live){
    if(!s.active){s.frames=[];s.active=true;s.ticks=0;s.pending=null;}
    if(s.ticks++%3===0){
      s.frames.push(capture(lib,b));
      if(s.frames.length>240)s.frames.shift();
    }
  }else if(b.gmlis_dead||[0,4,6,7,11,18].includes(state)){
    if(s.active){
      s.active=false;s.checks=0;
      if(s.frames.length&&state!==0&&state!==18)s.frames.push(capture(lib,b));
    }
    if(s.frames.length&&[0,3,8].includes(s.checks++)){
      const hits=scan(s.rows);
      if(hits.length)s.pending=(s.pending||[]).concat(hits);
    }
    if(s.pending&&s.checks>3&&show(c,s.frames,s.pending))s.pending=null;
  }
}
w.RBJumbotron={frame,scan,targets,show,capture,teamHigh};
R?.modifiers('match.step').add('records37',(v,c)=>{
  try{step(c);}catch(e){if(c)games.set(c,{disabled:true});console.warn('Record tracker',e);}
  return v;
});
})(window);
