// Keep only aggregate tendencies across games. Snap images stay in memory.
(function(w){
'use strict';
const F=w.RBField,R=w.RBC27,L=w.RBC27DefenseControls?.lib;
if(!F||!L)return;
const read=(id,key)=>id!=null&&w.ds_exists?.(id,1)&&w.ds_map_exists(id,key)?w.ds_map_find_value(id,key):null;
function open(c,g){
 const o=+c.gmlhuman_team,m=R.master(),pro=w.RBC27FranchiseMatch?.recordState?.();
 const slot=w.RBC27Saves?.active?.();
 const teams=pro?.clubs||[0,1].map(i=>read(c.gmlteam?.[i],'name')||read(c.gmlteam?.[i],'tla'));
 const f=g.film={o,clips:[],past:null};
 if(!slot||w.global?.gmlexhibition||m?.rbHS||w.global?.rbCareerHS||teams.some(v=>v==null)||teams[0]===teams[1])return f;
 f.key='rb.film50.'+JSON.stringify([slot,pro?'pro':'college',teams[o],teams[1-o]]);
 try{
  const p=JSON.parse(w.localStorage.getItem(f.key));
  if(p&&Number.isFinite(p.games)&&Number.isFinite(p.margin)&&Array.isArray(p.rows))f.past=p;
 }catch(_){}
 return f;
}
function summary(c){return F.summary(c)?.film;}
function readOffense(rows){
 const last=rows.slice(-10);
 if(last.length<4)return '';
 const count=fn=>last.filter(fn).length;
 if(count(r=>r.kind==='run')>=last.length*.7)return 'run';
 if(count(r=>r.caught&&r.yards>=18)>=3)return 'deep';
 if(count(r=>r.caught&&r.route==='outside')>=3)return 'outside';
 if(count(r=>r.caught&&r.route==='inside')>=3)return 'inside';
 if(count(r=>r.caught&&r.yards<9)>=4)return 'quick';
 return '';
}
function tendency(c){
 const h=F.history(c);
 return readOffense(h.length>=4?h:[...(summary(c)?.past?.rows||[]),...h]);
}
F.use({
 begin(s,g){
  if(!g.film)open(s.c,g);
  s.frames=[];
 },
 step(s){
  if(s.time%4!==1||!w.RBJumbotron||!Number.isFinite(s.b.x))return;
  s.frames.push(w.RBJumbotron.capture(L,s.b));
  if(s.frames.length>160)s.frames.shift();
 },
 result(s,g,r){
  const f=g.film;
  if(!s.frames.length)return;
  s.frames.push(w.RBJumbotron.capture(L,s.b));
  const rank=(r.td||r.intercept?100:r.sack?40:0)+Math.abs(r.yards);
  const title=(r.quarter>4?'OT':'Q'+r.quarter)+' / '+(r.intercept?'INT':r.sack?'SACK':r.kind.toUpperCase())+' / '+r.yards+' YD'+(r.td?' TD':'');
  const clip={frames:s.frames,rank,title,o:s.o,yards:r.yards};
  if(r.yards>0&&r.yards>(f.longest?.yards||0))f.longest=clip;
  if(r.intercept)f.pick=clip;
  const ranked=[...f.clips,clip].sort((a,b)=>b.rank-a.rank);
  f.clips=[...new Set([f.longest,f.pick,...ranked].filter(Boolean))].slice(0,4);
 },
 shell(c,look){
  const t=tendency(c);
  if(t==='run'&&c.gmlyards<=5)look.lb='mugged';
  if(t==='quick'||t==='outside')look.db='pressed';
  if(t==='deep')look.db='off';
  if(t==='inside')look.db='inside';
  const qb=F.players(108).find(p=>+p.gmlposition===1);
  if(look.disguised&&qb){
   const seasons=Math.max(0,Math.min(5,Number(read(qb.gmlpmap,'age')||21)-21));
   if(Math.random()<.03*F.metric(qb,'skill')+.05*seasons){
    look.disguised=false;look.db='standard';look.lb='dropped';
   }
  }
 },
 end(c,g){
  const f=g.film;if(!f?.key||!c.gmlteam_score||!F.solo(c))return;
  const o=f.o,h=g.sides[o];if(!h.length)return;
  const margin=c.gmlteam_score[o]-c.gmlteam_score[1-o];
  if(!Number.isFinite(margin))return;
  const rows=h.slice(-10).map(({kind,route,caught,yards})=>({kind,route,caught,yards}));
  try{w.localStorage.setItem(f.key,JSON.stringify({rows,margin,games:(f.past?.games||0)+1}));}catch(_){}
 }
});
R.modifiers('defense.blitzChance').add('film50',(v,{cont:c}={})=>{
 if(!F.learning(c)||!Number.isFinite(v)||v<=0)return v;
 const t=tendency(c);
 return F.clamp(v*(t==='run'&&c.gmlyards<=4?1.16:t==='quick'?.76:1),0,1);
});
function rematch(p){
 return 'Meeting '+(p.games+1)+'. Last time '+(p.margin===0?'it ended level.':(p.margin>0?'you won':'you lost')+' by '+Math.abs(p.margin)+'.');
}
function story(c,topics){
 const f=summary(c);if(!f)return null;
 if(f.past&&+c.gmlquarter===1&&!topics.includes('rematch'))return {tag:'rematch',line:rematch(f.past)};
 const h=F.history(c).slice(-6);
 if(h.filter(r=>r.pressure).length>=3&&!topics.includes('pocket'))return {tag:'pocket',line:'The pocket keeps collapsing. Watch for help from a second blocker.'};
 const t=readOffense(h);
 if(t&&!topics.includes(t))return {tag:t,line:{quick:'Quick throws are beating the rush.',inside:'They keep finding space inside.',outside:'Those outside breaks are getting open.',deep:'They keep hitting deep shots. Watch the safeties.',run:'They are leaning on the ground game.'}[t]};
}
function attach(panel,f,names){
 const doc=w.document;
 if(f.past){const p=doc.createElement('p');p.textContent=rematch(f.past);panel.append(p);}
 if(!f.clips.length)return;
 const heading=doc.createElement('h3'),canvas=doc.createElement('canvas');
 heading.textContent='FILM ROOM';canvas.width=584;canvas.height=270;canvas.style.width='100%';canvas.hidden=true;
 panel.append(heading,canvas);let generation=0,selected;
 canvas.style.cursor='pointer';canvas.tabIndex=0;
 canvas.setAttribute?.('role','button');
 canvas.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();canvas.onclick?.();}};
 for(const clip of f.clips){
  const button=doc.createElement('button');
  button.textContent='▶ '+names[clip.o]+' / '+clip.title;
  button.style.cssText='display:block;width:100%;margin:5px 0;padding:9px;background:#203e59;color:#90fadc;font:inherit;font-size:.8em';
  button.onclick=()=>{
   if(selected)selected.style.background='#203e59';
   selected=button;button.style.background='#176053';
   const ctx=canvas.getContext('2d');
   canvas.hidden=false;canvas.scrollIntoView?.({block:'nearest'});
   let elapsed=0,start=0,playing=false;
   function render(){
    const action=playing?'PAUSE':elapsed>=4150?'REPLAY':'RESUME';
    canvas.setAttribute?.('aria-label',action+' '+clip.title);
    w.RBJumbotron.frame(ctx,clip.frames,{film:true,action,team:names[clip.o],title:clip.title},elapsed/1000);
   }
   canvas.onclick=()=>{
    const token=++generation;
    if(playing){playing=false;render();return;}
    if(elapsed>=4150)elapsed=0;
    playing=true;start=w.performance.now()-elapsed;
    function draw(now){
     if(token!==generation||!panel.isConnected||panel.hidden)return;
     elapsed=Math.min(4150,Math.max(0,now-start));
     playing=elapsed<4150;render();
     if(playing)w.requestAnimationFrame(draw);
    }
    w.requestAnimationFrame(draw);
   };
   canvas.onclick();
  };
  panel.append(button);
 }
}
w.RBFilm={summary,story,attach,readOffense,tendency};
})(window);
