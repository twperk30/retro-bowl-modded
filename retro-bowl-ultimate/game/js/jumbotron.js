/* Replay only the last live play. The season engine remains the sole writer of stats. */
(function(w){
'use strict';
const R=w.RBC27, games=new WeakMap();
const read=(map,k)=>map!=null&&map!==-4&&w.ds_exists(map,1)&&w.ds_map_exists(map,k)?w.ds_map_find_value(map,k):undefined;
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
        if(role&&role!==group||!pro&&!tag)continue;
        const row={map,name,team,key,title,limits:[],last:+read(map,'stat_'+key)||0};
        scopes.forEach((scope,j)=>{
          const stat=j===0?0:pro?Number(p[scope+'Stats']?.[key]??p[scope+'Stats']?.[label]??0):Number(read(map,scope+'_'+key)||0);
          function add(code,type,old){
            if(!(Math.round(old?.value)>0))return;
            if(!marks.has(code))marks.set(code,{value:Math.round(old.value),owner:null});
            const mark=marks.get(code);
            // A standing career leader extending their total isn't a new winner every week.
            if(j&&p&&old.id===p.id&&Math.round(stat)>=mark.value)mark.owner=map;
            if(j&&!p&&Math.round(stat)>=mark.value&&mark.holder&&
              mark.holder===w.gml_Script_s_get_player_name_for_record?.(m,m,map))mark.owner=map;
            row.limits.push({scope,type,stat,mark});
          }
          if(pro){
            const code=scope+':'+label,old=books[j][code];
            add(code,'NFL',old);
            if(!j)add(club+code,'TEAM',pro.league.rbTeamRecords?.[club+':'+label]??(pro.league.rbRecordBook?.[code]?.club===club?pro.league.rbRecordBook[code]:null));
          }else{
            const code='ui_'+tag+scope[0].toUpperCase()+scope.slice(1);
            if(!marks.has(code)){
              const rec=w.gml_Script_s_get_record(m,m,code);
              marks.set(code,{value:Math.round(read(rec,'stat')||0),holder:read(rec,'qbname')||read(rec,'playername'),owner:null});
            }
            add(code,'TEAM',marks.get(code));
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
      const value=Math.round(stat+n),old=mark.value;
      if(!(value>old))continue;
      if(Math.round(stat+last)<=old&&mark.owner!==row.map){
        const match=hits.find(h=>h.map===row.map&&h.scope===scope&&h.title===row.title);
        if(match)match.type='TEAM + NFL';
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
        players.push([+p.x,+p.y,!!p.gmloffense,p.gmlpmap]);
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
  text('NEW '+h.type+' RECORD',292,55,15,gold,490);
  const f=play[Math.min(play.length-1,Math.floor(t/4.15*play.length))];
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
  for(const [x,y,off,map] of f.players){
    const a=X(x),b=Y(y),color=off?'#43e3d2':'#fd635c';
    rect(a-6,b,13,3,'#10332e');rect(a-4,b-5,3,5,night);rect(a+2,b-5,3,5,night);
    rect(a-6,b-10,12,6,color);rect(a-4,b-16,9,7,off?white:night);rect(a-1,b-16,2,6,color);
    rect(a-1,b-9,2,4,white);
    if(h.map===map)for(let k=0;k<4;k++)rect(a-4+k,b-24+k,9-2*k,1,gold);
  }
  const x=X(f.x),y=Y(f.y)-10-Math.min(30,f.z*.45);
  rect(x-4,y-2,9,5,night);rect(x-3,y-1,7,3,'#cb7637');rect(x-1,y-1,3,1,white);
  g.restore();
  rect(38,65,71,15,night);text('REPLAY',74,76,9,white);
  text([h.team,h.name].filter(Boolean).join('  /  '),292,202,17,white,490);
  text(h.scope+'  '+h.title+'   OLD '+h.old+'   NEW '+h.value,292,228,15,gold,490);
  rect(39,240,506,3,'#243453');rect(39,240,Math.round(506*Math.min(1,t/5)),3,'#54e4d1');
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
w.RBJumbotron={frame,scan,targets,show,capture};
R?.modifiers('match.step').add('records37',(v,c)=>{
  try{step(c);}catch(e){if(c)games.set(c,{disabled:true});console.warn('Record tracker',e);}
  return v;
});
})(window);
