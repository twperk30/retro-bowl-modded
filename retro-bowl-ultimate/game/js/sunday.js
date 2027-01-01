/* Sunday Report. Only read completed weeks and the current slate. No
   simulations, writes to player records or draws from the league RNG. */
(function(w){
'use strict';
const R=w.RBC27;
const stage=k=>['WILD CARD','DIVISIONAL ROUND','CONFERENCE FINALS','CHAMPIONSHIP'][k-19]||'WEEK '+k;
const complete=g=>Number.isInteger(g.a)&&Number.isInteger(g.h)&&g.a>=0&&g.h>=0;
const pair=g=>g.away.code+' @ '+g.home.code;
const analysts=['MILES','REED','COACH'];
function playoffPicture(s,C,rows,club){
  if(s.week===1)return null;
  const projected=s.week<=18;
  const seeds=projected?C.seeds(rows):s.seeds;
  if(seeds?.length!==2||seeds.some(ids=>ids.length!==7))return null;
  const alive=new Set(s.weeks[s.week-1].flatMap(g=>[g.home,g.away]));
  return seeds.map((ids,i)=>{
    const teams=ids.map((id,index)=>{
      const r=rows[id],seed=index+1;
      const out=!projected&&!alive.has(id)&&!(s.week===19&&seed===1);
      const role=out?'OUT':s.week>19?'ACTIVE':seed===1?'BYE':seed<=4?'DIV':'WC';
      return {id,seed,code:club(id).code,mine:id===s.user,role,
        record:r.w+'-'+r.l+(r.t?'-'+r.t:'')};
    });
    const games=s.weeks[s.week-1];
    const matchups=projected?[6,5,4].map(j=>teams[j].code+' @ '+teams[7-j].code):
      games.filter(g=>(g.away>>4)===i||s.week===22).map(g=>club(g.away).code+(s.week===22?' VS ':' @ ')+club(g.home).code);
    return {name:i?'NFC':'AFC',teams,matchups};
  });
}
function build(s){
  if(!s||s.phase!=='season'||R.online())return null;
  const C=w.RBC27FranchiseCore,club=w.RBC27Franchise.club,week=s.week;
  const games=s.weeks[week-1]?.filter(g=>!complete(g))||[];
  if(!games.length)return null;
  const rows=C.table(s),previous=(s.weeks[week-2]||[]).filter(complete);
  const windows=C.primetimeGames(s),records=new Map();
  function side(id){
    if(records.has(id))return records.get(id);
    const team=club(id),r=rows[id],lineup=C.lineup(s,id);
    const qb=lineup.find(p=>p.pos==='QB'),stats=qb?.seasonStats||{};
    const form=[];
    for(let j=week-2;j>=0&&form.length<3;j--){
      const g=s.weeks[j]?.find(g=>complete(g)&&(g.home===id||g.away===id));
      if(g)form.push((g.home===id?1:-1)*(g.h-g.a));
    }
    const strength=lineup.reduce((total,p)=>total+(+p.ovr||0),0)/(lineup.length||1);
    const teamCard={id,code:team.code,name:team.mascot.toUpperCase(),color:'#'+team.primary,
      qb:qb?.name||'QB UNAVAILABLE',ovr:qb?.ovr||0,yards:stats.yards||0,td:stats.touchdowns||0,int:stats.int||0,
      record:r.w+'-'+r.l+(r.t?'-'+r.t:''),wins:r.w,strength,form:form.reduce((n,k)=>n+k,0),
      diff:r.diff,losses:r.l};
    records.set(id,teamCard);return teamCard;
  }
  const slate=games.map(game=>{
    const away=side(game.away),home=side(game.home);
    const prime=windows.find(p=>p.game===game||p.game.away===away.id&&p.game.home===home.id);
    const division=(home.id>>2)===(away.id>>2),edge=home.strength-away.strength;
    const form=home.form-away.form,offset=week===22?0:1;
    const calls=[edge+offset+form/18,home.ovr-away.ovr+(away.int-home.int)*.8,(home.diff-away.diff)/14+edge*.6+offset];
    const picks=calls.map(val=>val>=0?home:away);
    const pick=picks.filter(p=>p===home).length>=2?home:away;
    const weight=(away.wins+home.wins)*2-3*Math.abs(away.wins-home.wins)+
      (division?5:0)+(prime?.code==='SNF'?7:prime?3:0)+Math.min(home.strength,away.strength);
    return {away,home,pick,picks,weight,prime:prime?.code,category:week>18?stage(week):prime?.name||(division?'DIVISION GAME':'NFL MATCHUP')};
  }).sort((a,b)=>b.weight-a.weight||a.home.id-b.home.id);
  const featured=slate[0],mine=slate.find(g=>[g.home.id,g.away.id].includes(s.user));
  const others=slate.filter(g=>g!==featured&&g!==mine);
  if(mine&&mine!==featured)others.unshift(mine);
  const score=g=>club(g.away).code+' '+g.a+' - '+g.h+' '+club(g.home).code;
  const stories=[];
  const sorted=[...previous].sort((a,b)=>Math.abs(b.a-b.h)-Math.abs(a.a-a.h));
  if(sorted.length)stories.push([stage(week-1)+' FINAL',score(sorted[0])]);
  const tie=sorted.at(-1);
  if(sorted.length>1&&Math.abs(tie.a-tie.h)<=3)stories.push([tie.a===tie.h?'TIED AT THE FINAL WHISTLE':'DOWN TO THE WIRE',score(tie)]);
  if(mine)stories.push(['YOUR MATCHUP',pair(mine)]);
  else if(week<=18&&s.user>=0)stories.push(['BYE WEEK',club(s.user).mascot.toUpperCase()]);
  for(const slot of windows)stories.push([slot.name,club(slot.game.away).code+' @ '+club(slot.game.home).code]);
  if(!stories.length)stories.push([stage(week),pair(featured)]);
  const ticker=[...previous.map(g=>'FINAL  '+score(g)),...slate.map(g=>(g.prime||stage(week))+'  '+pair(g))];
  const picture=playoffPicture(s,C,rows,club);
  if(picture){
    const conf=picture[s.user>>4],team=conf?.teams.find(t=>t.mine);
    if(conf&&week<=18)ticker.unshift('PLAYOFF RACE  '+club(s.user).code+'  '+(team?conf.name+' #'+team.seed:'OUTSIDE TOP 7'));
  }
  return {picture,week,title:stage(week),featured,slate,others:others.slice(0,4),stories:stories.slice(0,3),ticker};
}
const ink='#061327',blue='#12325b',white='#f5fbff',teal='#54ecd8',red='#fa4555',gold='#ffce65';
const cues=[[0,"Welcome to the Sunday Report! Let's get you caught up around the NFL."],
 [4.1,"First, the headlines. Here's what we're watching this week."],
 [8.1,'Now, to our featured matchup. Take a look at these two quarterbacks.'],
 [12.2,'Keep an eye on that turnover battle. One mistake could swing this thing.'],
 [16.3,"Time for our picks! Here's how the desk sees it."],
 [20.2,"And our call for the game of the week? We're going with..."],
 [24.9,"There's the pick! Let's see how it plays out on the field."]];
function frame(c,t,data,width=480,height=270){
  const {featured:g,week,others,ticker}=data;
  const left=(width-480)>>1,top=(height-270)>>1;
  c.save();c.translate(left,top);
  const box=(x,y,b,h,col)=>{c.fillStyle=col;c.fillRect(Math.round(x),Math.round(y),Math.round(b),Math.round(h));};
  function label(str,x,y,size,col=white,max=404,align='center'){
    c.fillStyle=col;c.font='bold '+size+'px RBCOperator8,monospace';c.textAlign=align;
    c.fillText(String(str),Math.round(x),Math.round(y),max);
  }
  const clamp=x=>Math.min(1,Math.max(0,x));
  box(-left,-top,width,height,ink);
  for(let j=-left-54;j<480+left;j+=54){
    const x=j+(t*10)%54;
    for(let k=0;k<height;k+=6)box(x-k*.25,k-top,12,6,'#0b1e39');
  }
  box(107,8,266,22,blue);box(107,8,5,22,red);
  label('NFL   /   '+data.title,240,23,10,teal,246);
  if(t<4.1){
    const dx=220*(1-clamp(t*1.9))**2;
    for(let i=0;i<6;i++)box(68-i*4-dx,63+i*9,344,9,red);
    label('SUNDAY',230-dx,105,40,white,316);
    label('REPORT',244+dx,167,46,white,352);
    box(54,178,372*clamp(t/1.2),3,teal);
    label('SCORES    /    MATCHUPS    /    PICKS',240,202,10,teal);
  }else if(t<8.1){
    label('AROUND THE LEAGUE',240,60,17);
    data.stories.forEach(([tag,value],i)=>{
      const y=74+i*46,x=24-480*(1-clamp((t-4.1-i*.13)*4))**2;
      box(x,y,432,40,blue);box(x,y,5,40,i===0?red:teal);
      label(tag,x+16,y+24,9,teal,172,'left');label(value,x+419,y+27,14,white,222,'right');
    });
  }else if(t<16.3){
    label(g.category,240,56,14,white,306);
    [g.away,g.home].forEach((team,i)=>{
      const x=24+i*220;
      box(x,68,212,142,blue);box(x,68,212,43,team.color);box(x,68,212,2,white);
      box(x+6,75,200,29,ink);
      label(team.code+'  '+team.record,x+106,95,14);
      label(team.qb.toUpperCase(),x+106,135,13,white,194);
      label('QB   /   '+team.ovr+' OVR',x+106,154,9,teal);
      label('SEASON PASSING',x+106,177,8);
      label(Math.round(team.yards)+' YDS   '+team.td+' TD   '+team.int+' INT',x+106,197,10,t>=12.2?gold:white,196);
    });
  }else if(t<20.2&&!others.length){
    label('DESK PICKS',240,58,17);
    analysts.forEach((name,i)=>{
      const y=76+44*i;
      box(52,y,376,37,blue);label(name,77,y+24,13,white,150,'left');
      label(i===0&&t>16.6?g.picks[i].code:'?',346,y+24,15,gold);
    });
  }else if(t<20.2){
    label('DESK PICKS',240,58,17);

    analysts.forEach((n,i)=>label(n,226+i*88,80,9,teal,78));
    others.forEach((card,i)=>{
      const y=88+30*i;
      box(24,y,432,27,blue);label(pair(card),36,y+18,10,white,130,'left');
      card.picks.forEach((p,j)=>label(t>16.4+i*.2?p.code:'...',226+j*88,y+18,11,gold));
    });
  }else{
    const shown=t>=24.85;
    label('GAME OF THE WEEK',240,61,16,teal);
    label(pair(g),240,95,22);
    box(55,111,370,74,shown?g.pick.color:blue);
    box(61,117,358,62,ink);
    label(shown?'THE PICK':'THE DESK IS IN',240,136,9,gold);
    label(shown?g.pick.name:'?',240,167,23,white,336);
    label(shown?g.picks.filter(p=>p===g.pick).length+' OF 3 VOTES':g.category,240,205,10,teal);
  }
  box(-left,218,width,22,'#132945');
  const n=Math.floor(t/2.7),span=width/3;
  for(let i=0;i<3;i++)label(ticker[(n*3+i)%ticker.length],(i+.5)*span-left,233,9,white,span-14);
  box(-left,240,width,30+top,ink);
  label(cues.filter(a=>t>=a[0]).pop()[1],240,259,9,white,449);
  box(-left,267+top,width*clamp(t/29.5),3,red);
  c.restore();
}
function recap(parent,show,el,btn,replay,back,playoffs=false){
  const menu=el('div',parent,'','height:100%;overflow:auto;box-sizing:border-box;padding:4vmin 6vw;text-align:center');
  el('div',menu,'SUNDAY REPORT   /   '+show.title,'color:'+teal+';font-size:1.3em');
  const controls=el('div',menu,'','display:flex;gap:14px;justify-content:center;margin:3vmin auto');
  controls.style.flexWrap='wrap';
  btn(controls,'REPLAY',replay);
  const toggle=show.picture&&btn(controls,playoffs?'DESK PICKS':'PLAYOFF PICTURE',()=>{
    menu.remove();
    recap(parent,show,el,btn,replay,back,!playoffs);
  });
  const close=btn(controls,'BACK',back);
  (playoffs?toggle:close).focus();
  if(playoffs){
    const projected=show.week<=18;
    el('div',menu,projected?'IF THE SEASON ENDED TODAY':'PLAYOFF SEEDS','color:'+gold);
    const grid=el('div',menu,'','display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,255px),1fr));gap:3vmin;margin:2vmin auto;max-width:960px');
    for(const conf of show.picture){
      const panel=el('div',grid,'','background:'+ink+';padding:2vmin');
      el('div',panel,conf.name,'color:'+teal+';margin-bottom:1vmin');
      for(const t of conf.teams){
        const row=el('div',panel,'','display:grid;grid-template-columns:1fr 2fr 3fr 2fr;padding:1vmin 0;font-size:.85em;background:'+(t.mine?gold:blue)+';color:'+(t.mine?ink:t.role==='OUT'?'#a3b6ca':white)+';margin-bottom:2px');
        for(const value of ['#'+t.seed,t.code,t.record,t.role])el('span',row,value);
      }
      el('div',panel,projected?'PROJECTED WILD CARD':show.title,'color:'+teal+';margin:2vmin 0;font-size:.85em');
      for(const pair of conf.matchups)el('div',panel,pair,'line-height:1.6');
    }
    return;
  }
  for(const [label,value] of show.stories)el('p',menu,label+'   /   '+value,'font-size:.85em');
  const table=el('div',menu,'','display:grid;grid-template-columns:2fr repeat(3,1fr) 1.2fr;max-width:960px;margin:auto;gap:2px');
  const cell=(s,col)=>el('div',table,s,'padding:1.7vmin 0;background:'+blue+';color:'+col+';font-size:.9em');
  for(const name of ['MATCHUP',...analysts,'PICK'])cell(name,teal);
  for(const game of show.slate){
    cell(pair(game),white);game.picks.forEach(p=>cell(p.code,white));cell(game.pick.code,gold);
  }
}
function open(state){
  const data=build(state);
  if(data)w.RBCampus.open(R.master(),data);
}
w.RBSunday={build,open,frame,recap};
})(window);
