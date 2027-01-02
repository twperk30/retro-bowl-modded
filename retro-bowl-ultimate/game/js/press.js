// Offline broadcast presentation. No changes to ratings, career files or the schedule.
(function(w){
'use strict';
const R=w.RBC27,doc=w.document;
const upper=v=>String(v??'').toUpperCase();
function series(game,store,slot,year){
  const {names,score,side,league,week}=game;
  if(slot==null||!year||!week||!store)return null;
  const us=names[side],them=names[1-side];
  const key='rb36.series.'+JSON.stringify([slot,league,us,them]);
  const stamp=+year*1000+Number(week);
  if(!Number.isFinite(stamp))return null;
  const all=JSON.parse(store.getItem(key)||'[]');
  const past=all.filter(row=>row.stamp<stamp);
  const margin=score[side]-score[1-side];
  const last=past.at(-1);
  const rows=past.concat({stamp,margin,points:score[side]+'–'+score[1-side]});
  store.setItem(key,JSON.stringify(rows.concat(all.filter(row=>row.stamp>stamp))));
  if(!last)return null;
  const count=n=>rows.filter(r=>Math.sign(r.margin)===n).length;
  return {revenge:last.margin<0&&margin>0,last:last.points,
    record:count(1)+'–'+count(-1)+(count(0)?'–'+count(0):'')};
}
function story(g,h){
  const {side,score,names}=g,us=names[side],them=names[1-side],delta=score[side]-score[1-side];
  const win=delta>0,close=Math.abs(delta)<=8;
  const final=score[side]+'–'+score[1-side];
  const topic=h?.revenge?'You lost the last meeting '+h.last+'. What changed against '+them+'?':
    !delta?'A tie against '+them+'. What do you take from it?':
    win?(g.ot?'Overtime against '+them+'. How did you keep your nerve?':close?'That came down to one score. What made the difference?':'You beat '+them+' by '+delta+'. What stood out?'):
    close?'One score short against '+them+'. What stays with you?':'Where do you start after a loss like this?';
  const lead=win?(h?.revenge?'Payback for '+us:us+(close?' holds on':' takes charge')):delta?us+' falls to '+them:'No winner in '+final+' draw';
  const lines=win?[
    ['TEAM','The guys next to me made it possible.',us+' shares the credit after beating '+them+' '+final+'.'],
    ['CONFIDENT','We expected to win. We prepared for it.',lead+'. The locker room says it saw this coming.'],
    ['FOCUSED','We left plays out there. I want those back.',us+' sees room to improve even after a '+final+' win.']
  ]:[
    ['OWN IT','I need to be better. That starts with me.',us+' takes responsibility after the '+final+' '+(delta?'loss':'draw')+'.'],
    ['TEAM','We stick together. Nobody gets singled out.',us+' closes ranks after facing '+them+'.'],
    ['FOCUSED','We will study the tape and fix the details.',us+' turns to the film room after a '+final+' finish.']
  ];
  return {topic,lines,lead,final,us,them};
}
const css=`
#rb-press::backdrop{background:#030b1af5}
#rb-press{--gold:#ffce61;box-sizing:border-box;width:min(94vw,900px);max-height:96dvh;padding:0;background:#091931;border:2px solid #426282;color:#f5f7ff;font:600 clamp(13px,3.8vmin,21px)/1.22 monospace;text-align:left;overflow:auto}
#rb-press header,#rb-press footer{display:flex;align-items:center;justify-content:space-between;gap:1em;padding:.65em 1em;background:#142e50}
#rb-press header{border-bottom:3px solid var(--gold);letter-spacing:.07em}
#rb-press small{color:#69e7d4;font-weight:900;letter-spacing:.08em}
#rb-press main{display:grid;grid-template-columns:32% 1fr;align-items:center}
#rb-press section{padding:1em;min-width:0;overflow-wrap:anywhere}
#rb-press aside{align-self:stretch;display:grid;align-content:center;justify-items:center;gap:.6em;text-align:center;background:repeating-linear-gradient(135deg,#112a49 0 18px,#102642 18px 36px);padding:.5em}
#rb-press canvas{width:96%;image-rendering:pixelated}
#rb-press p{margin:.5em 0 .8em;text-wrap:balance;font:700 1.16em/1.2 system-ui}
#rb-press button{font:inherit;color:white;border:1px solid #517291;background:#173556;cursor:pointer;text-align:left;padding:.52em .7em;min-height:42px;touch-action:manipulation}
#rb-press section button{width:100%;margin:.15em 0;display:flex;gap:.85em;align-items:center;font:600 .9em/1.15 system-ui}
#rb-press b{color:var(--gold);font:900 .92em monospace;min-width:6em}
#rb-press button:is(:hover,:focus-visible){background:#215176;border-color:var(--gold)}
#rb-press footer button{background:var(--gold);color:#091931;text-align:center}
@media(max-aspect-ratio:1/1){#rb-press main{display:block}#rb-press canvas{width:110px}#rb-press aside{display:flex;justify-content:center}}
`;
function podium(canvas){
  const g=canvas.getContext('2d');
  const rect=(x,y,a,b,c)=>{g.fillStyle=c;g.fillRect(x,y,a,b)};
  const navy='#081627',white='#e2edf8',gold='#ffc959';
  for(let i=0;i<3;i++){
    const x=10+i*31;
    rect(x,6,14,1,gold);rect(x+2,8,10,2,white);rect(x+4,10,6,2,white);rect(x+6,12,2,2,gold);
  }
  for(let i=0;i<3;i++){
    const x=16+i*32,y=i===1?22:31;
    rect(x-8,y,16,18,navy);rect(x-6,y-2,12,3,navy);
    rect(x-12,y+17,24,22,i===1?'#af3145':'#406387');
    rect(x-5,y+16,10,4,white);rect(x-2,y+20,4,6,navy);
    rect(x-6,y+4,12,11,['#df9d70','#a96843','#eaad7f'][i]);
    rect(x-4,y+7,2,2,navy);rect(x+2,y+7,2,2,navy);rect(x-2,y+12,4,1,white);
  }
  rect(1,57,94,13,navy);rect(1,57,94,2,gold);
  for(const x of [15,46,77]){
    rect(x,49,2,8,'#9fb6cc');rect(x-2,45,6,6,navy);rect(x-2,49,6,3,white);
  }
}
function open(g,h){
  if(doc.getElementById('rb-press'))return;
  const a=story(g,h),d=doc.createElement('dialog');
  d.id='rb-press';d.setAttribute('aria-label','Postgame press room');
  d.innerHTML='<style>'+css+'</style><header><strong>PRESS ROOM</strong><small></small></header><main><aside><canvas width="96" height="72"></canvas><small></small></aside><section></section></main><footer><small></small><button>SKIP</button></footer>';
  const q=s=>d.querySelector(s),panel=q('section');
  function add(tag,text){const el=doc.createElement(tag);el.textContent=text;panel.append(el);return el;}
  q('header small').textContent=g.league+'  /  '+(g.week?'WEEK '+g.week+'  /  ':'')+(g.ot?'FINAL OT':'FINAL');
  q('aside small').textContent=upper(a.us)+'  '+a.final;
  q('footer small').textContent=h?'SERIES '+h.record+'  /  LAST '+h.last:upper(g.title||'POSTGAME');
  q('footer button').onclick=()=>d.close();
  podium(q('canvas'));
  add('small','REPORTER');add('p',a.topic);
  const pick=i=>{
    const [label,quote,headline]=a.lines[i];
    panel.replaceChildren();q('strong').textContent='MEDIA REACTION';
    add('small',upper(g.title||a.lead));add('p',headline);
    add('small','AT THE PODIUM');add('p','“'+quote+'”');
    q('footer button').textContent='BACK TO FINAL';q('footer button').focus();
    g.answer=i;
  };
  if(g.answer!=null)pick(g.answer);
  else a.lines.forEach(([label,line],i)=>{
    const btn=add('button',''),b=doc.createElement('b');
    b.textContent=label;btn.append(b,line);btn.onclick=()=>pick(i);
  });
  d.onclose=()=>d.remove();doc.body.append(d);d.showModal();
}
function attach(dialog,g){
  let h=null;
  try{
    const m=R.master(),slot=w.ds_map_find_value(m.gmlmap_options,'saveslot');
    const year=g.league==='NFL'?w.RBC27ProLeague?.state()?.year:m.gmlyear;
    h=series(g,w.localStorage,slot,year);
  }catch(_){}
  const button=doc.createElement('button');
  button.style.cssText='background:#1b4165;color:#91f6de;font-size:.88em';
  button.textContent=(h?.revenge?'REVENGE WIN  /  ':'')+'PRESS ROOM';
  button.onclick=()=>open(g,h);dialog.append(button);
  w.RBBroadcast40?.attach(dialog,g);
  // Keep every postgame action in reach before expanding the box score.
  if(dialog.querySelectorAll){
    const actions=doc.createElement('footer');
    actions.style.cssText='display:flex;gap:8px;align-items:stretch';
    const buttons=dialog.querySelectorAll(':scope > button');
    dialog.insertBefore(actions,buttons[0]);
    for(const b of buttons){
      b.style.flex='1';b.style.minWidth='0';b.style.fontSize='clamp(11px,3.1vh,16px)';
      b.style.width='auto';b.style.padding='6px 3px';actions.append(b);
    }
  }
}
// A brief, non-interactive sideline cutaway on a live touchdown or takeaway.
function cheer(text,color,pose){
  if(!doc?.body||doc.getElementById('rb-cheer')||doc.querySelector('dialog[open]'))return;
  const el=doc.createElement('div'),cv=doc.createElement('canvas');
  el.id='rb-cheer';
  el.style.cssText='pointer-events:none;position:fixed;top:max(15%,calc(env(safe-area-inset-top,0px) + 12vmin));left:50%;transform:translateX(-50%);background:#081529ef;border-bottom:3px solid '+color+';color:white;padding:1vmin 2vmin;font:bold 3.6vmin RBCOperator8,monospace;text-align:center;z-index:8';
  cv.width=134;cv.height=24;cv.style.cssText='display:block;width:42vmin;margin:0 auto;image-rendering:pixelated';
  el.append(cv);
  // The native lower banner already announces the touchdown.
  if(!text.startsWith('TOUCHDOWN'))el.append(text);
  doc.body.append(el);
  const g=cv.getContext('2d'),t0=w.performance.now();
  const rect=(x,y,a,b,c)=>{g.fillStyle=c;g.fillRect(x,y,a,b)};
  const still=w.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  function paint(t){
    const age=t-t0;
    if(age>1700||!el.isConnected){el.remove();return;}
    g.clearRect(0,0,134,24);
    for(let i=0;i<9;i++){
      const star=i===4;
      const phase=(age+(star?0:i*83))%510/510;
      const lift=still?0:Math.round(5*4*phase*(1-phase));
      const x=7+i*15+(star&&pose==='dance'&&!still?Math.round(Math.sin(age/110)*2):0),
        y=11-lift,skin=i%2?'#bd7950':'#edb488',shirt=i===4?'#ffce61':color;
      for(const sign of [-1,1]){
        rect(x+sign*2-1,y+8,2,4,'white');
        rect(x+sign*4-1,y+3,2,3,shirt);
        const raised=star?(pose==='salute'?sign>0:pose==='dance'?(phase<.5)===(sign>0):true):lift>2;
        rect(x+sign*5-1,y+(raised?0:5),2,4,skin);
      }
      rect(x-3,y+3,6,6,shirt);rect(x-2,y,4,3,skin);rect(x-3,y-2,6,3,'#eef5ff');
      rect(x-1,y+4,2,3,'#122543');
    }
    if(!still)w.requestAnimationFrame(paint);
  }
  paint(t0);w.setTimeout(()=>el.remove(),1750);
}
// Localized messages are generated by the engine. Only adjust the English
// singular suffix on touchdowns, leaving scores and player stats untouched.
R?.hook?.('s_create_match_message','singular-yard',native=>function(inst,other,state){
  const result=native.apply(this,arguments);
  if(+state===6&&w.GetWithArray&&w.YYASSET_REF){
    const messages=w.GetWithArray(w.YYASSET_REF(0x71));
    for(const k in messages){
      const msg=messages[k];
      if(typeof msg?.gmlsub_text==='string'&&/(^|\s)1 YDS$/.test(msg.gmlsub_text))
        msg.gmlsub_text=msg.gmlsub_text.slice(0,-1);
    }
  }
  return result;
});
const last=new WeakMap();
R?.modifiers('match.step').add('sideline36',(v,c)=>{
  if(!c||R.online()||R.bothHuman?.()||R.master()?.gmlgamepractice)return v;
  const b=w.RBC27DefenseControls?.lib.currentBall(),state=+b?.gmlstate,prev=last.get(c);
  last.set(c,state);
  if(!b||prev===state||!Number.isFinite(prev)||+c.gmldown===6||+c.gmlkicking)return v;
  const offense=+c.gmlpossession===+c.gmlhuman_team;
  if(state===6&&(prev===9?!offense:offense))
    cheer(prev===9?'PICK SIX!':prev===3?'TOUCHDOWN PASS!':'TOUCHDOWN!','#58e4c6','dance');
  else if(state===9&&!offense)cheer('INTERCEPTION!','#6dc8ff','salute');
  else if(state===11&&!offense)cheer('SACK!','#ffce61','flex');
  return v;
});
w.RBPress={attach,series,story,open};
})(window);
