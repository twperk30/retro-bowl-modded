// The recruiting and draft engines have already resolved the choice.
// Both shows take scalar snapshots and share the awards player and audio controls.
(function(w){
'use strict';
const clamp=n=>Math.max(0,Math.min(1,n));
const clean=v=>String(v??'').trim();
function play(card){
  try{return !!w.RBHonors?.play([{...card,scene,finalists:[]}]);}
  catch(e){console.warn('Career presentation unavailable',e);return false;}
}
function draft(q,n,pos,team){
  if(!Number.isInteger(q?.entry?.pick)||q.entry.pick<0)return false;
  const {pick,draftClub}=q.entry;
  if(pick&&(!Number.isInteger(draftClub)||draftClub<0||draftClub>=32))return false;
  const club=pick?clean(team(draftClub)):'Free agency';
  if(!club)return false;
  const primary=pick&&w.RBC27Franchise?.club?.(draftClub)?.primary;
  return play({title:'NFL Draft Night',pick,pos,jersey:/^[0-9a-f]{6}$/i.test(primary)?'#'+primary:null,round:Math.ceil(pick/32),
    winner:{n:clean(n),team:club},intro:pick?'The pick is in. Here comes the announcement.':'The final pick has been announced.',
    reveal:pick?'With pick '+pick+', '+club+' selects '+n+'.':n+' goes undrafted. Free agency begins now.'});
}
function sign(h,row,rows){
  if(!row?.name||!h||row.uid!==h.commit)return false;
  const n=[h.fname,h.lname].filter(Boolean).join(' ')||'Senior';
  const options=[row];
  for(const other of rows||[]){
    if(options.length===3)break;
    if(other.offer&&other.name&&!options.some(r=>r.uid===other.uid))options.push(other);
  }
  options.sort((a,b)=>a.name.localeCompare(b.name));
  return play({title:'Signing Day',college:true,pos:h.position||'QB',winner:{n,team:row.name},
    colors:options.map(r=>{
      const rgb=w.RBC27TeamMenus?.colorFor?.(r.uid);
      return Array.isArray(rgb)&&rgb.length===3?'rgb('+rgb.join(',')+')':null;
    }),options:options.map(r=>r.name),chosen:options.indexOf(row),school:h.school?.name,walkOn:!!row.walkOn,
    intro:'The wait is over. Where will '+n+' play college football?',
    reveal:n+' is heading to '+row.name+'!'});
}
function scene(g,c,time,width,still){
  const t=time-c.start,age=time-c.announce,shown=age>=0,clock=still?0:t;
  const blue='#0a142d',white='#f4f5fe',gold='#ffd365',mint='#69edde',ink='#040a19';
  const mid=width/2,accent=c.college?'#842749':'#1b4e9b',sign=c.college;
  const step=shown?(still?1:clamp(age/2)):0;
  const rect=(x,y,a,b,k)=>{g.fillStyle=k;g.fillRect(Math.round(x),Math.round(y),Math.round(a),Math.round(b));};
  const text=(s,x,y,size,k,max=410)=>{
    g.fillStyle=k;g.textAlign='center';g.font=size+'px RBCOperator8,monospace';
    g.fillText(clean(s).toUpperCase(),Math.round(x),Math.round(y),max);
  };
  const colors=['#a93742','#2753b2','#166054','#6a3375','#c16b0c','#00828c'];
  function shade(name){return colors[Array.from(name).reduce((v,l)=>v+l.charCodeAt(0),0)%colors.length];}
  function hat(x,y,k){
    rect(x-13,y-7,26,9,ink);rect(x-10,y-12,20,6,ink);
    rect(x-11,y-6,22,7,k);rect(x-9,y-10,18,6,k);rect(x-14,y,32,3,white);
    rect(x-2,y-8,4,6,gold);rect(x-4,y-6,8,2,gold);
  }
  function person(x,y,jacket,skin,walk=0){
    const swing=Math.round(4*walk);
    rect(x-18,y-2,36,3,ink);
    for(const d of [-1,1]){
      rect(x+d*7-5,y-25,10,21,blue);rect(x+d*(7+swing)-6,y-6,12,6,ink);
      rect(x+d*17-4,y-44,8,21,jacket);rect(x+d*17-4,y-24+walk*d*3,8,7,skin);
    }
    rect(x-15,y-48,30,26,jacket);rect(x-5,y-48,10,14,white);
    rect(x-2,y-46,4,16,gold);rect(x-6,y-52,12,6,skin);
    rect(x-12,y-72,24,20,skin);rect(x-9,y-54,18,5,skin);
    rect(x-12,y-75,24,7,ink);rect(x-9,y-78,18,4,ink);
    for(const d of [-1,1])rect(x+d*6-2,y-63,3,4,ink);
    rect(x-4,y-55,8,2,white);
  }
  rect(0,0,width,270,ink);
  for(let i=0;i<width;i+=32){
    rect(i,33,28,159,i%64?'#172a50':blue);
    rect(i,34,28,4,(i/32+Math.floor(clock*5))%4?white:gold);
    rect(i+4,47,2,139,accent);
  }
  rect(0,184,width,25,'#22365d');rect(0,187,width,2,mint);
  rect(mid-210,43,420,65,ink);rect(mid-208,45,416,61,accent);
  rect(mid-203,48,406,55,blue);rect(mid-87,48,174,3,gold);
  text(c.title,mid,22,13,gold,width-205);
  const banner=sign?'NATIONAL SIGNING DAY':c.pick?'ROUND '+c.round+'   /   PICK '+c.pick:'END OF ROUND SEVEN';
  text(banner,mid,66,10,mint);
  text(shown?c.winner.team:sign?'THE DECISION':c.pick?'THE PICK IS IN':'DRAFT COMPLETE',mid,92,18,white,384);
  if(sign){
    const idx=c.chosen,move=still?1:clamp((age-.6)/1.3);
    person(mid-143,193,'#76455b','#be8053');person(mid+143,193,'#334973','#d99b6d');
    person(mid,191,'#375374','#b87951');
    rect(mid-200,168,400,37,ink);rect(mid-197,170,394,33,accent);
    rect(mid-197,170,394,4,gold);
    c.options.forEach((school,i)=>{
      const x=mid+(i-(c.options.length-1)/2)*128,chosen=shown&&idx===i;
      const dx=chosen?x+(mid-x)*move:x,dy=chosen?166-47*move-13*Math.sin(Math.PI*move):166;
      if(chosen&&move>0&&move<1)rect(dx+8,dy-3,8,7,'#b87951');
      if(!shown||chosen||move<.5)hat(dx,dy,c.colors[i]||shade(school));
      text(school,x,192,9,chosen?gold:white,116);
    });
    if(shown&&move===1){
      rect(mid-28,158,55,13,white);
      for(let i=0;i<Math.round(32*clamp((age-2)/1.2));i++)rect(mid-21+i,164+Math.sin(i)*2,2,2,blue);
    }
  }else if(c.pick){
    const px=mid+164-123*step;
    person(mid-46,188,'#384766','#d99b6d');
    rect(mid-72,144,52,45,ink);rect(mid-74,143,56,5,gold);rect(mid-51,136,3,9,ink);
    text('DRAFT',mid-46,169,8,white,44);
    if(shown){
      person(px,188,'#335889','#b87951',step<1?Math.sin(clock*14):0);
      const lift=still?1:clamp((age-2)/.7);
      if(lift){
        const y=161-lift*20,k=c.jersey||shade(c.winner.team);
        rect(px-29,y,58,12,white);rect(px-18,y,36,30,k);rect(px-6,y,12,4,white);
        rect(px-28,y-3,8,7,'#b87951');rect(px+20,y-3,8,7,'#b87951');
        text(c.winner.n.split(' ').at(-1),px,y+14,7,white,33);
        text(c.pos,px,y+26,9,gold,28);
      }
    }else{
      rect(mid+18,136,116,40,ink);text('ON THE CLOCK',mid+76,151,8,mint,108);
      text('0:0'+Math.ceil(-age),mid+76,169,13,white);
    }
  }else{
    person(mid,194,'#395081','#b87951');
    rect(mid-139,164,278,34,ink);rect(mid-139,164,278,3,gold);
    rect(mid+15,shown?129:156,9,16,ink);rect(mid+17,shown?131:158,5,10,mint);
    text(shown?'NEXT STEP   /   FIND A TEAM':'WAITING FOR THE CALL',mid,187,10,white);
  }
  if(shown&&!still&&(sign||c.pick))for(let i=0;i<64;i++){
    const x=(i*79+16*Math.sin(clock+i))%width,y=35+(i*47+age*47)%166;
    if(Math.abs(x-mid)>211||y>108&&Math.abs(x-mid)>164)rect(x,y,3,5,i%2?gold:mint);
  }
  rect(0,207,width,63,ink);rect(0,207,width,2,gold);
  text(c.winner.n,mid,232,16,white);
  text(c.pos+'   /   '+(sign?(shown?(c.walkOn?'WALK-ON':'SIGNED'):c.school||'HIGH SCHOOL'):shown?(c.pick?'SELECTED':'UNDRAFTED'):'NFL PROSPECT'),mid,253,10,mint);
  rect(0,267,width*clamp(t/(c.end-c.start)),3,gold);
}
w.RBDecisions={sign,draft,scene};
})(window);
