/* The awards engines choose winners. This show consumes their saved results. */
(function(w){
'use strict';
const R=w.RBC27;
const clamp=x=>Math.max(0,Math.min(1,x));
const clean=x=>String(x??'').trim();
const name=p=>clean(p?.n);
const team=p=>clean(p?.team||p?.school);
const upper=x=>clean(x).toUpperCase();
const item=(title,winner,list=[])=>({title,winner,
  finalists:list.filter(p=>name(p)).slice(0,3).sort((a,b)=>name(a).localeCompare(name(b)))});
function nfl(a){
  if(!a?.final)return [];
  return [item('Offensive Rookie of the Year',a.oroy),item('Defensive Rookie of the Year',a.droy),
    item('Coach of the Year',a.coy?.[0],a.coy),item('Offensive Player of the Year',a.opoy),
    item('Defensive Player of the Year',a.dpoy),item('Most Valuable Player',a.mvp?.[0],a.mvp)]
    .filter(x=>name(x.winner));
}
function college(a){
  return name(a?.heisman)?[item('Heisman Trophy',a.heisman,a.finalists||[])]:[];
}
function timeline(cards){
  let end=0;
  return cards.map(card=>{
    const start=end,announce=start+(card.scene?4.6:card.finalists.length>1?5:2.6);
    end=announce+5.4;
    return {...card,start,announce,end};
  });
}
function frame(g,show,t,width=560,height=270,still=false){
  const card=show.find(x=>x.end>t)||show.at(-1);
  if(!card)return;
  const {title,winner,finalists}=card,heisman=title==='Heisman Trophy';
  const age=t-card.start,win=t-card.announce,clock=still?0:t;
  const gold='#ffd579',white='#fff7e3',dark='#080e20',accent=heisman?'#982645':'#215dba';
  const W=width,H=height,s=Math.min(W/480,H/270),mid=W/(2*s),side=mid-240;
  g.save();g.fillStyle=dark;g.fillRect(0,0,W,H);g.translate(W/2-240*s,H/2-135*s);g.scale(s,s);
  function r(x,y,w,h,c){g.fillStyle=c;g.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h));}
  function text(v,x,y,size,c,max=430){
    g.fillStyle=c;g.font='bold '+size+'px RBCOperator8,monospace';g.textAlign='center';
    g.fillText(upper(v),x,y,max);
  }
  function beam(x,y,ex,width,color){
    g.fillStyle=color;g.beginPath();g.moveTo(x,y);g.lineTo(ex-width,187);g.lineTo(ex+width,187);g.closePath();g.fill();
  }
  r(-side,0,2*mid,270,dark);
  for(let j=0;j<18;j++)r(-side,34+j*8,2*mid,8,'hsl('+(heisman?337:222)+',55%,'+(11+j*.85)+'%)');
  for(let i=0;i<2;i++){
    g.save();if(i){g.translate(480,0);g.scale(-1,1);}
    for(let j=0;j<9;j++){
      const x=84-j*13;
      r(x,24,10,158,j%2?dark:accent);r(x,32,1,144,gold);
      r(x,169-j*3,12,2,gold);
    }
    for(let j=0;j<4;j++){
      const x=38+j*37;
      beam(x,30,130+j*44+Math.sin(clock*1.3+j)*60,28,'#ffe09013');
      r(x-5,28,10,3,white);
    }
    g.restore();
  }
  r(96,32,288,104,gold);r(98,34,284,100,dark);
  r(101,37,278,94,'#111c36');r(104,40,272,88,dark);
  for(let i=0;i<6;i++){r(85-i*12,170+i*6,310+i*24,6,'#1b2844');r(85-i*12,170+i*6,310+i*24,1,gold);}
  r(98,165,284,5,accent);
  text(card.induction?'Hall of Fame':heisman?'College Football':'NFL Honors',240,18,11,gold,275);
  text(title,240,58,14,white,258);
  r(134,65,212,1,gold);
  if(win<0){
    if(finalists.length>1){
      text('Finalists',240,78,8,gold);
      finalists.forEach((p,i)=>text(name(p)+'   /   '+team(p),240,90+12*i,9,age>.65+i*.72?white:'#8494ae',242));
    }else text(card.induction?'Welcome to the Hall':'And the award goes to...',240,98,11,gold,246);
  }else{
    text(card.induction?'Inductee':'Winner',240,79,8,gold);
    text(name(winner),240,101,17,white,244);
    text([winner.pos,team(winner)].filter(Boolean).join('   /   '),240,115,9,gold,240);
  }
  function person(x,y,k,skin,suit,stride,raise,flip){
    g.save();g.translate(Math.round(x),Math.round(y));g.scale(flip?-k:k,k);
    const leg=Math.round(3*stride);
    for(const sign of [-1,1]){
      const px=sign*3+sign*leg;
      r(sign*3-2,-11,4,6,suit);r(px-2,-6,4,5,suit);r(px-2,-2,6,2,'#030917');
    }
    r(-6,-23,13,13,suit);r(-4,-23,9,2,white);r(-2,-21,5,3,white);
    r(-1,-22,3,2,accent);r(0,-20,1,6,gold);r(-5,-17,3,1,white);
    r(-5,-32,11,9,skin);r(-6,-34,11,4,'#211b2b');r(-5,-30,2,3,'#211b2b');
    r(-1,-29,1,2,dark);r(4,-29,1,2,dark);r(1,-25,3,1,white);
    r(-8,-21,3,9,suit);r(-8,-12,3,3,skin);
    r(6,-21,4,5,suit);r(9,-18-raise,3,4+raise,suit);r(9,-20-raise,3,3,skin);
    g.restore();
  }
  const entering=still?1:clamp(win/2.1),progress=entering*entering*(3-2*entering);
  const x=378-116*progress,raised=win>=2.35?Math.round(9*(still?1:clamp((win-2.35)*2))):0;
  person(185,176,1.4,'#d89668','#38496c',0,1,false);
  r(164,148,34,29,'#162441');r(162,146,38,3,gold);r(180,138,2,8,'#b7c2d5');r(178,137,6,3,dark);
  r(172,154,18,1,gold);r(176,157,10,2,gold);
  if(win>=0){
    const walk=entering<1?Math.sin(win*14):0;
    person(x,178-Math.abs(walk)*2,1.45,'#b77850',heisman?'#4c2842':'#30466b',walk,raised,true);
  }
  // The winner collects the trophy from the plinth and raises it.
  const taken=win>=2.1,tx=taken?247:233,ty=taken?152-raised*1.45:150;
  r(219,151,28,27,'#273652');r(217,150,32,2,gold);
  r(tx-7,ty-3,14,4,'#ad692c');r(tx-6,ty-4,12,2,gold);r(tx-2,ty-10,4,7,gold);
  if(card.induction){
    r(tx-10,ty-3,20,4,gold);r(tx-8,ty-10,16,7,'#ad6533');r(tx-5,ty-20,10,13,'#dd9350');
    r(tx-5,ty-21,10,4,'#804422');r(tx-3,ty-16,2,2,dark);r(tx+2,ty-16,2,2,dark);
  }else if(heisman){
    r(tx-4,ty-15,7,7,gold);r(tx-4,ty-20,5,5,gold);r(tx-11,ty-14,9,2,gold);
    r(tx+2,ty-13,5,4,'#d49d50');r(tx+1,ty-9,6,2,gold);
  }else{
    for(let j=0;j<9;j++)r(tx-6+j,ty-12-j,3+Math.min(j,8-j),3,'#e4eaff');
    r(tx-2,ty-15,5,1,white);
  }
  for(let i=0;i<30;i++){
    const xx=i*22-70,yy=204+(i%3)*2-(win>0&&!still?Math.round(3*Math.sin(clock*7+i)):0);
    r(xx-7,yy-10,14,13,'#080d1d');r(xx-4,yy-16,8,8,'#080d1d');
    if(win>0&&i%3===1){r(xx+6,yy-20,3,13,dark);r(xx+5,yy-22,5,4,white);}
  }
  if(win>=0&&!still)for(let j=0;j<89;j++){
    const px=(j*97+20*Math.sin(clock*3+j))%550-35,py=(j*61+win*58)%192;
    if((px<102||px>378||py>131)&&py>30)r(px,py,3,2,j%2?gold:white);
  }
  r(-side,209,mid*2,60,'#0e1930');r(-side,209,mid*2,2,gold);
  text(win<0?(card.induction?'Class of '+card.year:'The envelope, please'):name(winner),240,232,15,gold,406);
  const detail=clean(winner.line).replace(/(-?\d+\.\d{3,})/g,n=>String(Math.round(+n)))||(winner.w!=null?winner.w+'–'+winner.l+'  /  '+team(winner):team(winner));
  text(win<0?'Award '+(show.indexOf(card)+1)+' of '+show.length:detail,240,251,10,white,423);
  r(-side,267,mid*2*clamp(t/show.at(-1).end),3,gold);
  g.restore();
}
// Use the game's unlocked audio context. Don't depend on OS narration for the show.
let playing=false,context,buffer,loading;
function prepare(){
  try{
    context=context||w.g_WebAudioContext||new (w.AudioContext||w.webkitAudioContext)();
    if(context.state!=='running')context.resume().catch(()=>{});
    if(!buffer&&!loading){
      loading=w.fetch('honors.mp3?v=3.7.1').then(r=>{
        if(!r.ok)throw Error('Missing ceremony audio');
        return r.arrayBuffer();
      }).then(bytes=>context.decodeAudioData(bytes)).then(b=>{buffer=b;})
        .catch(()=>{loading=null;});
    }
  }catch(_){}
}
// Continue is a user gesture. The dialog's later close event isn't one on iOS.
w.document?.addEventListener?.('click',e=>{
  if(e.target?.closest?.('#rb-final'))prepare();
},true);
function play(cards){
  const doc=w.document;
  if(!cards.length||playing||!doc?.body||R?.online())return false;
  const show=timeline(cards),d=doc.createElement('dialog'),cv=doc.createElement('canvas');
  d.id='rb-honors';d.setAttribute('aria-label',cards[0].scene?cards[0].title:cards[0].induction?'Hall of Fame induction':cards[0].title==='Heisman Trophy'?'Heisman ceremony':'NFL Honors');
  d.style.cssText='position:fixed;inset:0;background:#080e20;width:100%;height:100%;max-width:none;max-height:none;padding:0;margin:0;border:0;overflow:hidden;color:white';
  cv.style.cssText='width:100%;height:100%;object-fit:contain;image-rendering:pixelated';
  const g=cv.getContext('2d');if(!g)return false;
  const still=w.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const speech=w.speechSynthesis;
  let mute=false,own=false,id,prev='',last=0,time=0,source,played,waiting=0;
  try{if(Number(w.ds_map_find_value(R.master().gmlmap_options,'op_soundfx'))===0)mute=true;}catch(_){}
  function stopVoice(){if(own){speech?.cancel();own=false;}}
  function silence(){
    stopVoice();
    if(source){try{source.stop();}catch(_){}source.disconnect();source=null;}
    played=null;
  }
  function cue(card){
    if(mute||played===card||!buffer||context?.state!=='running')return;
    const offset=time-card.announce+2.5;
    if(offset<0||offset>=buffer.duration)return;
    source?.disconnect();
    source=context.createBufferSource();
    source.buffer=buffer;
    const level=context.createGain();level.gain.value=.58;
    source.connect(level);level.connect(context.destination);
    source.start(0,offset);played=card;
  }
  function say(line){
    if(mute||!speech||!w.SpeechSynthesisUtterance)return;
    try{
      stopVoice();
      if(speech.paused)speech.resume();
      const u=new w.SpeechSynthesisUtterance(line);
      u.lang='en-US';u.rate=1;u.onend=u.onerror=()=>{if(own===u)own=false;};
      own=u;speech.speak(u);
    }catch(_){own=false;}
  }
  function close(){
    if(!playing||!d.isConnected)return;
    playing=false;w.cancelAnimationFrame(id);silence();d.remove();
  }
  function button(label,side,click){
    const b=doc.createElement('button');b.textContent=label;
    b.style.cssText='position:absolute;top:max(4px,env(safe-area-inset-top));'+side+':max(10px,env(safe-area-inset-'+side+'));min-height:42px;min-width:62px;background:#111d35;border:2px solid #ffd579;color:white;font:bold clamp(11px,3vmin,18px) monospace;touch-action:manipulation';
    b.onclick=click;d.append(b);return b;
  }
  d.append(cv);
  button('SKIP','right',close);
  if(!mute)prepare();
  const toggle=button(mute?'SOUND ON':'MUTE','left',()=>{
    mute=!mute;
    if(mute)silence();
    else{
      prepare();prev='';waiting=0;
      const card=show.find(x=>x.end>time);
      if(card){time=card.start;last=0;}
    }
    toggle.textContent=mute?'SOUND ON':'MUTE';
  });
  d.oncancel=e=>{e.preventDefault();close();};d.onclose=close;
  function tick(ts){
    if(!playing||!d.isConnected){silence();playing=false;return;}
    try{
      if(doc.hidden){silence();last=0;id=w.requestAnimationFrame(tick);return;}
      if(!mute&&context?.state!=='running'){
        waiting+=last?ts-last:0;
        if(waiting>450){mute=true;silence();toggle.textContent='SOUND ON';}
      }
      if(last)time+=Math.min(.15,(ts-last)/1000);
      last=ts;
      const card=show.find(x=>x.end>time);
      if(!card)return close();
      cue(card);
      const announced=time>=card.announce,key=card.title+announced;
      if(prev!==key){
        prev=key;
        say(announced?(card.reveal||name(card.winner)+'. '+team(card.winner)):(card.intro||card.title+'.'));
      }
      const width=Math.max(480,Math.min(760,Math.round(270*d.clientWidth/Math.max(d.clientHeight,1))));
      if(cv.width!==width){cv.width=width;cv.height=270;}
      if(card.scene)card.scene(g,card,time,width,still);
      else frame(g,show,time,width,270,still);
      id=w.requestAnimationFrame(tick);
    }catch(_){close();}
  }
  doc.body.append(d);
  try{d.showModal();playing=true;id=w.requestAnimationFrame(tick);return true;}
  catch(_){playing=false;d.remove();return false;}
}
// A native rollover can precede the final-score dialog in the same tick.
function queue(cards){
  if(!cards.length||!w.document||R?.online())return;
  w.setTimeout(()=>{
    const final=w.document.getElementById('rb-final');
    if(final?.open)final.addEventListener('close',()=>play(cards),{once:true});
    else play(cards);
  },0);
}
function pro(s,previousWeek){
  if(previousWeek!==21||s?.phase!=='season'||s.week!==22||R?.online())return;
  queue(nfl(s.rbAwards?.[s.year]));
}
function titleWeek(m){
  return Number(m.gmlfirst_week_postseason)+Math.max(1,Number(m.gmlextra_weeks_endofseason)||1)-1;
}
R?.week?.listen('honors37',{after({master:m,week,year}){
  if(!m?.gmlco_mode||m.rbHS||m.gmlgamepractice||w.global?.gmlexhibition||R.online()||
     w.RBC27ProLeague?.state()?.rbPlayerCareer||w.RBC27ProLeague?.coaching?.()>=0||
     week!==titleWeek(m)||+m.gmlweek===week)return;
  queue(college(w.RBC27Awards?.history(m)?.[year]));
}});
w.RBHonors={frame,timeline,nfl,college,play,pro,titleWeek};
})(window);
