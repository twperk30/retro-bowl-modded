// Only observed snaps are counted. Keep stats off disk and independent of voice settings.
(function(w){
'use strict';
const R=w.RBC27,lib=w.RBC27DefenseControls?.lib,games=new WeakMap();
let final=null;
const side=()=>({flags:0,penaltyYards:0,plays:0,pass:0,comp:0,sacks:0,third:0,made:0,chunk:0,best:0,streak:0,picks:0,fourth:0,converted:0,history:[]});
function book(c){
  if(!games.has(c))games.set(c,{teams:[side(),side()],seq:0,highlights:[],snap:null,story:null,topics:[],last:-3});
  return games.get(c);
}
const eligible=c=>c&&!R.online()&&!R.bothHuman?.()&&!R.master()?.gmlgamepractice;
function penalty(c,against,q,kind,yards){
  const s=book(c),a=s.teams[against];
  a.flags++;a.penaltyYards+=yards;s.story=null;
  s.highlights.push({o:against,q,label:kind+' / '+Math.round(yards)+' YD'});
  if(s.highlights.length>12)s.highlights.shift();
}
function snap(c,b){
  if(!eligible(c)||+c.gmlstate!==2||!b)return;
  const s=book(c),st=+b.gmlstate;
  if(st===0||st===18){s.snap=null;return;}
  if(+c.gmlkicking||c.rbLivePunt||!(+c.gmldown>=1&&+c.gmldown<=4)||![0,1].includes(+c.gmlpossession))return;
  if(s.snap&&!s.snap.done&&[4,6,7,8,9,10,11,12].includes(st)){
    const holder=+b.gmlholder>0?w.GetWithArray?.(b.gmlholder)?.[0]:null;
    resolve(c,b,st,holder);return;
  }
  if(!s.snap&&[1,2,3,5,19].includes(st)&&!b.gmlis_dead){
    s.story=null;
    s.snap={o:+c.gmlpossession,down:+c.gmldown,need:+c.gmlyards,line:+c.gmlx_scrim,
      quarter:+c.gmlquarter,dir:+c.gmldrivedir,pass:false,caught:false};
  }
  const p=s.snap;if(!p)return;
  if(st===3)p.pass=true;
  if(st===5&&p.pass)p.caught=true;
  if(st===9)p.int=true;
  if(st===13)p.fumble=true;
}
function resolve(c,b,state,holder){
  const s=games.get(c),p=s?.snap;
  if(!p||!b||p.done||!eligible(c)||+c.gmlstate===3)return;
  if(![4,6,7,8,9,10,11,12,13].includes(state)||Math.abs(p.dir)!==1)return;
  p.done=true;
  if(w.RBContact41?.waived(c,b,state))return;
  const td=state===6&&!p.int,intercept=p.int||state===9,sack=state===11;
  const caught=p.pass&&!intercept&&(p.caught||!!holder?.gmloffense&&state!==7);
  const spot=Number.isFinite(b.gmlxdead)?b.gmlxdead:+b.x;
  const distance=intercept||p.pass&&!caught||p.fumble?0:(spot-p.line)*p.dir/20;
  const yards=Number.isFinite(distance)&&Math.abs(distance)<=100?Math.round(distance):0;
  const a=s.teams[p.o],kind=sack?'sack':p.pass||intercept||state===7?'pass':'run';
  w.RBField?.result(c,{b,kind,yards,caught,td,intercept,sack});
  ++s.seq;a.plays++;
  if(kind==='pass'){a.pass++;a.comp+=+caught;a.streak=caught?a.streak+1:0;}
  if(intercept)a.picks++;
  if(sack)a.sacks++;
  const moved=td||(!intercept&&!p.fumble&&p.need>0&&distance>=p.need);
  if(p.down===3){a.third++;if(moved)a.made++;}
  if(p.down===4){a.fourth++;if(moved)a.converted++;}
  if(yards>=20)a.chunk++;
  a.best=Math.max(a.best,yards);
  a.history.push({kind,yards});if(a.history.length>6)a.history.shift();
  const event=intercept?'INTERCEPTION':td?'TOUCHDOWN':sack?'SACK':p.down===4&&!p.fumble?(moved?'4TH DOWN CONVERSION':'STOP ON 4TH'):yards>=20?'BIG PLAY':'';
  if(event){
    const label=event+(!intercept&&!sack&&yards>0?' / '+yards+' YD '+kind.toUpperCase():'');
    s.highlights.push({o:p.o,q:p.quarter,label});
    if(s.highlights.length>12)s.highlights.shift();
  }
  const options=[];
  function add(tag,...lines){if(!s.topics.includes(tag))options.push({tag,line:lines[s.seq%lines.length]});}
  if(sack&&a.sacks>1)add('sack','That makes '+a.sacks+' sacks allowed. They need a quicker release.');
  if(p.down===4&&moved&&!td)add('fourth','They gambled on fourth down and kept the drive alive.');
  if(p.down===3&&a.third>1)add('third','That offense is '+a.made+' for '+a.third+' on third down.');
  if(caught&&a.streak>=3)add('streak',a.streak+' completions in a row.','That makes '+a.streak+' straight completions.');
  if(caught&&!td&&a.pass>=6&&a.pass%3===0)add('accuracy',a.comp+' completions on '+a.pass+' attempts.');
  if(kind==='run'&&yards>=10&&!td)add('rush','A '+yards+' yard run. That will bring the safeties up.','They just ran for '+yards+' yards.');
  if(yards>=20&&a.chunk>1&&!td)add('chunk',a.chunk+' plays of twenty yards or more for this offense.');
  if(yards>=20&&!td)add('gain','A gain of '+yards+' yards on that '+kind+'.','They just picked up '+yards+' yards.');
  if(a.history.length>=4&&a.history.slice(-4).every(h=>h.kind==='run'))
    add('runs','Four straight runs. Watch for play action.');
  if(a.history.length>=4&&a.history.slice(-4).every(h=>h.kind==='pass'))
    add('passes','Four straight throws. They are leaning on the passing game.');
  if(p.down===3&&p.need>=7&&moved&&!td)add('long','They needed '+Math.ceil(p.need)+' and got it on third down.');
  if(p.down<=2&&yards>0&&distance<p.need&&p.need-distance<1&&!td)add('short','Just shy of the sticks. Less than a yard to go.');
  // A simulated possession may intervene before the next playable snap.
  s.story=td||intercept||p.down===4&&!moved||p.fumble?null:options[0]||null;
}
function next(c){
  const s=games.get(c);
  if(!s||+c.gmlstate!==2||!eligible(c)||s.seq-s.last<3)return null;
  const o=+c.gmlpossession,sc=c.gmlteam_score;
  if(![0,1].includes(o)||!sc)return null;
  const behind=sc[1-o]-sc[o],left=Math.ceil(60*(+c.gmlminutes)+Number(c.gmlseconds));
  let entry=s.story||w.RBFilm?.story(c,s.topics);
  const a=s.teams[o],need=Math.ceil(+c.gmlyards);
  if(!entry&&+c.gmldown===4&&need>=1&&!s.topics.includes('decision'))
    entry={tag:'decision',line:'Fourth down. They need '+need+(need===1?' yard.':' yards.')};
  if(!entry&&a.picks&&!s.topics.includes('takeaway'))
    entry={tag:'takeaway',line:a.picks===1?'This defense already has an interception today.':'This defense has '+a.picks+' interceptions today.'};
  if(!entry&&+c.gmldown===3&&a.third>=2&&!s.topics.includes('third'))
    entry={tag:'third',line:'Third down again. They have converted '+a.made+' of '+a.third+'.'};
  if(+c.gmlquarter===4&&left>0&&left<=60&&behind>=1&&behind<=8&&!s.topics.includes('clock'))
    entry={tag:'clock',line:left+(left===1?' second left. ':' seconds left. ')+(behind===8?'They need a touchdown and two to tie.':behind>3?'They need a touchdown.':behind===3?'A field goal would tie it.':'A field goal would put them ahead.')};
  if(!entry)return null;
  s.last=s.seq;s.topics.push(entry.tag);if(s.topics.length>4)s.topics.shift();
  s.story=null;return entry.line;
}
function finish(c){
  final=null;
  const s=games.get(c);
  if(!eligible(c)||(!s?.seq&&!s?.teams.some(a=>a.flags))||!c.gmlteam_score)return;
  final={at:Date.now(),score:[+c.gmlteam_score[0],+c.gmlteam_score[1]],reports:w.RBPlan?.report(w.RBField.summary(c)),film:w.RBFilm?.summary(c),teams:s.teams,highlights:s.highlights};
  games.delete(c);
}
function attach(dialog,g){
  const f=final;final=null;
  if(!f||Date.now()-f.at>15000||f.score.some((n,i)=>n!==Number(g.score[i])))return;
  const doc=w.document,btn=doc.createElement('button'),panel=doc.createElement('section');
  btn.textContent='GAME STATS';btn.style.cssText='background:#203e59;color:#90fadc';
  btn.onclick=()=>{
    panel.hidden=!panel.hidden;btn.textContent=panel.hidden?'GAME STATS':'HIDE STATS';
    btn.setAttribute('aria-expanded',String(!panel.hidden));
    if(!panel.hidden)dialog.scrollTop=btn.offsetTop-8;
  };
  panel.hidden=true;btn.setAttribute('aria-expanded','false');
  const table=doc.createElement('table');table.style.cssText='width:100%;font-size:.81em;table-layout:fixed;color:white;line-height:1.65';
  for(const [label,metric] of [['LIVE SNAPS',(a,i)=>g.names[i]],['Plays',a=>a.plays],['Flags / Yds',a=>a.flags+' / '+Math.round(a.penaltyYards)],['Comp / Att',a=>a.comp+'/'+a.pass],
    ['3rd down',a=>a.made+'/'+a.third],['4th down',a=>a.converted+'/'+a.fourth],['INT thrown',a=>a.picks],['Sacks taken',a=>a.sacks],['20+ yards',a=>a.chunk],['Long gain',a=>a.best+' YD']]){
    const display=i=>label==='LIVE SNAPS'||label==='Flags / Yds'||f.teams[i].plays?
      metric(f.teams[i],i):label==='Plays'?'NO SNAPS':'—';
    const tr=table.insertRow();for(const str of [display(0),label,display(1)]){
      const cell=tr.insertCell();cell.textContent=str;cell.style.cssText='overflow:hidden;text-overflow:ellipsis;white-space:nowrap;border-bottom:1px solid #395270';
    }
    tr.cells[1].style.color='#ffda77';
  }
  panel.append(table);
  if(f.film)w.RBFilm.attach(panel,f.film,g.names);
  for(const [side,line] of f.reports||[]){
    const item=doc.createElement('p');
    item.style.cssText='font-size:.8em;text-align:left;color:#9de8e0;line-height:1.4';
    item.textContent=g.names[side]+'  /  '+line;panel.append(item);
  }
  if(f.highlights.length){
    const title=doc.createElement('h3');
    title.textContent='KEY PLAYS';title.style.cssText='color:#79ece4;font-size:.85em;letter-spacing:.12em';
    panel.append(title);
    for(const h of f.highlights){
      const row=doc.createElement('p');
      row.style.cssText='display:grid;grid-template-columns:1fr 2fr;gap:8px;text-align:left;font-size:.8em;padding:8px;margin:0;border-top:1px solid #395270';
      const team=doc.createElement('span'),play=doc.createElement('strong');
      team.textContent=(h.q>4?'OT':'Q'+h.q)+'  '+g.names[h.o];team.style.color='#ffda77';
      play.textContent=h.label;row.append(team,play);panel.append(row);
    }
  }
  dialog.append(btn,panel);
  dialog.style.overflowY='auto';
}
// When a team keeps giving up deep completions, leave more help in coverage.
// Only use completed snaps. Never inspect the upcoming play call.
function adjustBlitz(chance,c){
  const a=games.get(c)?.teams[+c?.gmlpossession];
  if(!a||!Number.isFinite(chance)||chance<=0||!eligible(c)||+c.gmlpossession!==+c.gmlhuman_team||
    !R.on?.('cpuLearnsYou')||!R.on?.('cpuCoverage')||+c.gmlyards<5||+c.gmlkicking)return chance;
  const deep=a.history.filter(h=>h.kind==='pass'&&h.yards>=20).length;
  return deep>=2?chance*Math.max(.7,1-.1*deep):chance;
}
if(R&&lib){
  R.modifiers('defense.blitzChance').add('broadcast40',(v,x)=>adjustBlitz(v,x?.cont));
  R.modifiers('match.step').add('broadcast40',(v,c)=>{if(c)snap(c,lib.currentBall());return v;});
  R.modifiers('play.resolved').add('broadcast40',(v,x)=>{if(x)resolve(x.cont,x.ball,+x.state,x.holder);return v;});
  R.matchEnd.listen('broadcast40',{before(x){finish(x.inst?.gmlteam_score?x.inst:R.controller());}});
}
w.RBBroadcast40={penalty,next,attach,book,snap,resolve,finish,adjustBlitz};
})(window);
