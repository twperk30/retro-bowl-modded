// Player Career only. All history lives on the athlete's existing journey.
(function(w){
'use strict';
const H=w.RBC27Journey,C=w.RBC27Career,L=()=>w.RBC27ProLeague;
const num=n=>Number.isFinite(+n)?Math.round(+n):0;
const stamp=x=>H.calendarYear(x)+' / W'+(x.pro?.week??x.m.gmlweek);
const data=x=>x.j.career38??={rep:50,feed:[],milestones:[],series:{},seen:[]};
const full=x=>x.pro?.player?.name||[x.s.fname,x.s.lname].filter(Boolean).join(' ')||'Your player';
function push(d,by,line,date){
  d.feed.unshift({by,line,date});d.feed.length=Math.min(48,d.feed.length);
}
const total=(x)=>{
  const list=(x.s.seasons||[]).concat(x.s.season||[]);
  const sum=k=>list.reduce((n,s)=>n+num(s[k]),0);
  const stats=['DL','LB','MLB','OLB','DB','S'].includes(x.pos)?
    {TACKLES:sum('tackles'),SACKS:sum('sacks'),INT:sum('int')}:
    x.pos==='QB'?{'PASS YDS':sum('yds'),'RUSH YDS':sum('rushYds'),TD:sum('td')+sum('rushTd')}:
    {YDS:sum('yds'),TD:sum('td')};
  return {g:sum('g'),stats};
};
function lines(pos,s){
  if(['DL','LB','OLB','MLB','DB','S'].includes(pos))return {TACKLES:num(s.tackles),SACKS:num(s.sacks),INT:num(s.int)};
  if(!['QB','WR','TE','RB'].includes(pos))return {};
  return {[pos==='QB'?'PASS YDS':'REC YDS']:num(s.yards),'RUSH YDS':num(s.rush_yards),TD:num(s.touchdowns)+num(s.rush_touchdowns)};
}
function record(d,g){
  if(d.seen.includes(g.id)||!Number.isFinite(g.us)||!Number.isFinite(g.them)||Math.min(g.us,g.them)<0)return;
  d.seen.unshift(g.id);if(d.seen.length>48)d.seen.pop();
  const delta=g.us-g.them,verdict=delta>0?'W':delta<0?'L':'T',score=g.us+'-'+g.them;
  const rival=d.series[g.key]??={w:0,l:0,t:0};
  rival[verdict.toLowerCase()]++;
  const previous=rival.last,heat=Math.min(100,(rival.heat||0)+10+(Math.abs(delta)<=7?15:0));
  Object.assign(rival,{last:score,heat,name:g.opp,coach:g.coach,star:g.star,date:g.date});
  const impact=g.played?(g.stats.TD||0)*2+(g.stats.SACKS||0)*2+(g.stats.INT||0)*3:0;
  const promised=d.call?.key===g.key&&g.played?d.call.target:null;
  delete d.call;
  if(promised){
    const challenges=d.challenges??=[];
    let person=challenges.find(p=>p.name===promised);
    if(!person)person={name:promised,w:0,l:0,t:0};
    person[verdict.toLowerCase()]++;
    d.challenges=[person,...challenges.filter(p=>p!==person)].slice(0,24);
    rival.duel=promised+' '+person.w+'-'+person.l+'-'+person.t;
  }
  const shift=g.played?Math.sign(delta)*(promised?7:3)+Math.min(5,impact):0;
  d.rep=Math.max(0,Math.min(100,d.rep+shift));
  const label=g.league+' / '+g.date;
  const marks=[];
  for(const [k,v] of Object.entries(g.totals)){
    if(!g.played||!g.stats[k])continue;
    const steps=k.endsWith('YDS')?[1000,2500,5000,10000,15000,20000,30000,40000,50000,60000,70000,80000]:
      k==='TACKLES'?[1,50,100,250,500,1000]:[1,10,25,50,100,200,300,400,500,600];
    for(const n of steps)if(v>=n&&v-g.stats[k]<n)marks.push((n===1?'FIRST ':n.toLocaleString('en-US')+' ')+k);
  }
  for(const record of g.records||[])marks.push(record);
  for(const line of marks)d.milestones.unshift({line,date:label,opp:g.opp});
  d.milestones.length=Math.min(80,d.milestones.length);
  const stats=Object.entries(g.stats).filter(([,v])=>v).map(([k,v])=>v+' '+k).join(' / ');
  const recap=verdict+' '+score+' vs '+g.opp;
  const fan=promised?('You called out '+promised+'. '+(delta>0?'You backed it up.':delta<0?'They got the last word.':'Still unfinished.')):
    previous?'Last time it was '+previous+'. '+(delta>0?'This one is ours!':'Circle the rematch.'):
    delta===0?'A tie. We need another shot at them.':Math.abs(delta)<=7?(delta>0?'I held my breath until the last snap.':'One possession. That one hurts.'):
    delta>0?'Give that whole locker room some credit.':'We have to be sharper next week.';
  push(d,'FAN / HOME SECTION',fan,label);
  if(g.played)push(d,'TEAMMATE',marks.length?'Keep that game ball. You earned it.':delta>0?'Same work next week. See you in the film room.':'We own this one together. Back to work.',label);
  push(d,'ANALYST / '+recap,stats?g.name+'  /  '+stats:'Series now '+rival.w+'-'+rival.l+'-'+rival.t+'.',label);
  if(marks.length)push(d,'MILESTONE',marks.join('  /  '),label);
  d.last={recap,league:g.league,opp:g.opp,score,mark:marks[0],shift};
}
function peers(s,id,pos){
  const offense=['QB','TE','RB','WR','OL'].includes(pos);
  const pick=(s.teams[id]||[]).filter(p=>!p.retired&&(offense?['DB','S','MLB','DL','OLB']:['QB','WR','RB','TE']).includes(p.pos))
    .sort((a,b)=>b.ovr-a.ovr)[0];
  return {star:pick?.name,coach:s.rbCoaches?.[id]?.n};
}
function proResult(x,q,s){
  if(q.club<0||q.opponent<0||!q.player)return;
  const game=s.weeks[q.week-1]?.find(g=>g.home===q.club||g.away===q.club);
  if(!game)return;
  const home=game.home===q.club,p=s.teams[q.club].find(p=>p.id===q.player.id);
  const played=!!p?.lastGame&&p.lastGameWeek===q.year*100+q.week;
  const d=data(x),records=[];
  if(played&&d.before?.ref===q.year+':'+q.week+':'+q.club){
    for(const [label,old] of Object.entries(d.before.marks)){
      const best=s.rbTeamRecords?.[q.club+':'+label];
      if(best?.id===p.id&&best.year===q.year&&best.week===q.week&&num(best.value)>old)
        records.push('TEAM RECORD / '+num(best.value)+' '+label.replaceAll('_',' ').toUpperCase());
    }
  }
  record(d,{id:'n'+q.year+':'+q.week,key:'n'+q.opponent,league:'NFL',name:q.player.name,
    date:H.calendarYear(x,q.year)+' / W'+q.week,opp:L().team(q.opponent),...peers(s,q.opponent,x.pos),
    us:home?game.h:game.a,them:home?game.a:game.h,played,records,
    stats:played?lines(p.pos,p.lastGame):{},totals:played?lines(p.pos,p.careerStats||{}):{}});
}
function college(x){
  const d=x.j.career38,b=d?.college;
  if(!b||x.pro||x.preview||x.j.retired||b.year!==x.m.gmlyear||+x.m.gmlweek!==b.week+1)return;
  const opp=H.ui.matchup(x,b.week);
  if(opp.uid!==b.uid||opp.fixture==null)return;
  const current=total(x),stats={};
  for(const [k,n] of Object.entries(current.stats))stats[k]=n-(b.stats?.[k]??n);
  record(d,{id:'c'+b.year+':'+b.week,key:'c'+opp.uid,league:'COLLEGE',opp:opp.name,name:full(x),date:b.date,
    us:C.get(opp.fixture,opp.at?'away_score':'home_score'),them:C.get(opp.fixture,opp.at?'home_score':'away_score'),
    played:current.g>b.g,stats,totals:current.stats});
}
let mic,prepared;
function preview(x,opp){
  const d=data(x),q=x.pro,r=d.series[(q?'n':'c')+opp.uid];
  const notes=[];
  if(q?.week>=19)notes.push('Win or go home against '+opp.name+'.');
  else if(!q&&x.m.gmlfirst_week_postseason>0&&x.m.gmlweek>=x.m.gmlfirst_week_postseason)
    notes.push('Postseason football against '+opp.name+'.');
  if(q?.week>=15&&q.week<=18&&!x.preview&&q.club>=0){
    const F=w.RBC27FranchiseCore,s=L().state();
    const rank=F.seeds(F.table(s)).flatMap(group=>[group.indexOf(q.club)+1]).find(Boolean);
    notes.push(rank?'They hold the number '+rank+' seed in the playoff race.':'They are chasing a playoff spot from outside the top seven.');
  }
  if(d.call?.key===(q?'n':'c')+opp.uid)notes.push('A challenge to '+d.call.target+' has raised the stakes.');
  else if(r)notes.push('Their last meeting with '+opp.name+' ended '+r.last.replace('-',' to ')+'.');
  if(d.last?.mark)notes.push('Last time out, '+full(x)+' made history. '+d.last.mark.replace('PASS YDS','passing yards').replace('RUSH YDS','rushing yards').replace('REC YDS','receiving yards').replace(/\bTD\b/,'touchdowns')+'.');
  else if(!notes.length&&d.last)notes.push('Last time out against '+d.last.opp+', the score was '+d.last.score.replace('-',' to ')+'.');
  return notes.slice(0,2).join(' ');
}
function prepare(x,opp){
  prepared=null;
  if(x.setup||x.preview||x.j.retired||x.pro?.retired||opp.uid==null)return;
  const d=data(x),q=x.pro;
  if(d.call&&d.call.key!==(q?'n':'c')+opp.uid)delete d.call;
  if(!q)d.college={year:x.m.gmlyear,week:+x.m.gmlweek,uid:opp.uid,date:stamp(x),...total(x)};
  else{
    const marks={},s=L().state();
    for(const k of ['pass_yards','pass_touchdowns','rec_yards','rec_touchdowns','rush_yards','rush_touchdowns','int','receptions','completions','sacks']){
      const old=w.RBJumbotron?.teamHigh(s,q.club,k);
      if(old)marks[k]=old.value;
    }
    d.before={marks,ref:q.year+':'+q.week+':'+q.club};
  }
  prepared={m:x.m,pro:!!q,line:preview(x,opp)};
}
function quiet(){
  if(mic){mic=null;w.speechSynthesis?.cancel();}
}
function announce(c){
  const a=prepared;
  if(!a?.line||a.m!==w.RBC27.master()||a.m.gmlgamepractice||w.global?.gmlexhibition||w.RBC27.online()||
     !(a.pro?H.proMatch?.():w.RBC27CareerMatchday?.careerMatch())||!w.speechSynthesis||!w.SpeechSynthesisUtterance)return false;
  try{
    const voice=w.speechSynthesis;
    if(voice.speaking||voice.pending||!voice.getVoices().length)return false;
    const u=mic=new w.SpeechSynthesisUtterance(a.line);
    u.lang='en-US';u.onend=u.onerror=()=>{if(mic===u)mic=null;};
    voice.speak(u);prepared=null;return true;
  }catch(_){mic=null;return false;}
}
function induct(x){
  const score=H.legacy(x).score;
  if(!(x.j.retired||x.pro?.retired)||score<75)return false;
  return w.RBHonors?.play([{induction:true,title:'Career Induction',year:H.calendarYear(x),finalists:[],
    winner:{n:full(x),team:H.ui.team(x).name,line:x.pos+'   /   LEGACY '+score+'   /   '+(x.j.proLog?.length||0)+' PRO SEASONS'}}]);
}
function page(x){
  const d=data(x),f=H.frame(),q=x.pro,{text:t,box,para,gold,muted,green}=H.ui;
  const btn=(label,go,l,y,width,height=28,cls='j-tab')=>H.button(label,l,y,width,height,go,cls);
  const tab=f.tab38||'FEED',tabs=['FEED','RIVALS','MILESTONES',q?'AGENT':'LEGACY'];
  let out='',footer='';
  tabs.forEach((k,i)=>{out+=btn(k,()=>{f.tab38=k;f.offset38=0;delete f.offer38;},10+115*i,34,113,28,k===tab?'j-primary':'j-tab');});
  function list(items,empty){
    const start=Math.max(0,Math.min(f.offset38||0,Math.max(0,items.length-1)));
    if(!items.length)out+=para(empty,24,144,420,4,10,muted,16);
    items.slice(start,start+3).forEach((entry,i)=>{
      const y=100+44*i;
      out+=box(10,y,460,42,i%2?'#242044':'#151f39')+box(10,y,3,42,i?gold:green)+
        t(entry.by,20,y+2,277,13,8,i?gold:green)+t(entry.date,299,y+2,161,13,7,muted,'right')+
        para(entry.line,20,y+16,434,2,8,'#fff',12);
    });
    if(items.length>3)footer=btn('NEWER',start?()=>{f.offset38=start-3;}:null,154,238,95)+
      t((1+Math.floor(start/3))+' / '+Math.ceil(items.length/3),251,238,115,27,9,muted,'center')+
      btn('OLDER',start+3<items.length?()=>{f.offset38=start+3;}:null,368,238,101);
  }
  if(tab==='FEED'){
    const tier=d.rep>=80?'ICON':d.rep>=60?'FAN FAVORITE':d.rep>=40?'ESTABLISHED':'UNDER PRESSURE';
    out+=box(10,66,460,30)+t('REP '+d.rep+'  /  '+tier,18,66,244,30,9,gold)+
      t('COACH TRUST '+H.trust(x).hc,263,66,192,30,8,muted,'right');
    list(d.feed,'Play or simulate your next game to see fan reactions and analysis here.');
  }else if(tab==='MILESTONES'){
    out+=t('YOUR CAREER   /   '+d.milestones.length+' MOMENTS',14,66,450,30,10,gold);
    list(d.milestones.map(a=>({by:a.opp,date:a.date,line:a.line})),'New milestones appear here as you cross them. College and NFL totals are tracked separately.');
  }else if(tab==='RIVALS'){
    const opp=H.ui.matchup(x),key=(q?'n':'c')+opp.uid;
    const can=opp.uid!=null&&!x.j.retired&&!x.preview&&!d.call;
    const targets=can&&q?peers(L().state(),opp.uid,x.pos):{};
    const choices=[targets.star,targets.coach].filter(Boolean);
    if(can&&!choices.length)choices.push(opp.name);
    if(f.target38>=choices.length)f.target38=0;
    const target=choices[f.target38||0],duel=d.challenges?.find(v=>v.name===target);
    const history=duel?' '+duel.w+'-'+duel.l+'-'+duel.t:'';
    if(!can)out+=t(d.call?'CHALLENGED  /  '+d.call.target:'NO UPCOMING MATCHUP',14,66,450,30,9,gold);
    else{
      out+=btn((choices.length>1?'SWITCH / ':'')+target+history,choices.length>1?()=>{f.target38=((f.target38||0)+1)%choices.length;}:null,10,66,261,30);
      out+=btn('CALL OUT  /  +/- 7 REP',()=>{
        if(d.call)return;
        d.call={target,key};push(d,'YOU','See you on game day, '+target+'.',stamp(x));
      },275,66,195,30,'j-primary');
    }
    list(Object.values(d.series).sort((a,b)=>b.heat-a.heat).map(r=>({
      by:r.name+'  /  '+r.w+'-'+r.l+'-'+r.t,date:'HEAT '+r.heat+' / 100',
      line:['Last game '+r.last,r.duel?'Challenge '+r.duel:r.star,!r.duel&&r.coach&&'HC '+r.coach].filter(Boolean).join('  /  ')
    })),'Close games and repeat matchups build rivalries. A callout raises the reputation stakes if you play.');
  }else if(tab==='AGENT'){
    const terms=x.preview||x.j.retired||q.retired?[]:L().careerExtensions(x.m);
    const selected=f.offer38;
    const label=q.club<0?'FREE AGENT':H.ui.team(x).name+'  /  $'+q.salary+'M PER YEAR  /  '+q.years+' YR LEFT';
    out+=t(label,14,66,452,27,10,gold);
    if(selected){
      out+=box(10,98,460,128)+t('REPLACE CURRENT CONTRACT?',19,102,440,24,10,gold)+
        t(selected.years+' YEARS   /   $'+selected.salary+'M ANNUALLY',19,127,440,20,10,green)+
        t('Starts now and includes this season.',19,149,440,19,8,'#fff')+
        btn('BACK',()=>{delete f.offer38;},21,181,185,34)+btn('SIGN EXTENSION',()=>{
          delete f.offer38;
          try{
            if(H.context()?.s!==x.s||x.j.retired||!L().careerExtend(x.m,selected))return H.toast('Offer expired. Review the current terms.');
            push(d,'AGENT','Signed for '+selected.years+' years at $'+selected.salary+'M a year.',stamp(x));
            H.home('hub');
          }catch(_){H.toast('Extension could not be saved.');}
        },211,181,243,34,'j-primary');
    }else if(terms.length){
      out+=t('EXTENSION OFFERS   /   INCLUDES THIS YEAR',14,93,450,15,8,green);
      terms.forEach((v,i)=>{out+=btn(v.years+' YEARS     $'+v.salary+'M / YR     REVIEW',()=>{f.offer38=v;},10,112+i*39,460,36);});
    }else out+=para(x.j.retired?'Retired':q.club<0?'Compare offers and negotiate terms in Free Agency.':q.finished?'Review your offseason choices on the Team screen.':q.years===1?'No extension fits the current roster and cap.':'Extension talks open in your final regular season.',18,125,436,4,10,muted,16);
    if(!x.j.retired)footer=btn('CONTRACT',()=>H.open('contractInfo'),153,238,97)+
      btn('TRADE',q.tradeOpen?()=>H.open('tradeRequest'):null,254,238,78)+btn(q.club<0?'FREE AGENCY':'TEAM',()=>H.open('pros'),336,238,133);
  }else{
    out+=t('LEGACY  /  '+H.legacy(x).score+' POINTS',16,70,445,24,10,gold)+
      btn('CAREER HISTORY',()=>H.open('legacy'),10,105,460,36)+
      btn('COLLEGE AWARDS',()=>H.open('awards'),10,147,460,36)+
      btn('HALL OF FAME',()=>H.open('honors'),10,189,460,36);
  }
  return {title:'MY CAREER',extra:out,footer};
}
H?.page('career38',page);
H?.week('career38',college);
w.RBCareer38={prepare,proResult,induct,announce,quiet,record,preview};
})(window);
