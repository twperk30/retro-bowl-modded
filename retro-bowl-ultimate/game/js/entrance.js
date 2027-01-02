/* Offline tunnel broadcast. The native kickoff runs only after the cut. */
(function(w){
'use strict';
const R=w.RBC27;
if(!R||w.RBTunnel)return;
const ink='#091628',ice='#ebf6ff',gold='#ffcc5b';
const clamp=v=>Math.min(1,Math.max(0,v));
function kit(m,i){
  const side=i?'home':'away',map=m.gmlteam[i];
  const field=k=>w.ds_map_find_value(map,k);
  function color(part,otherwise){
    const a=m['gmlcol_'+part+'_'+side];
    if(a?.length===3&&[0,1,2].every(j=>Number.isFinite(a[j])))
      return '#'+[2,1,0].map(j=>Math.round(255*clamp(a[j])).toString(16).padStart(2,'0')).join('');
    const hex=String(field('col'+part)||'').replace(/^[$#]/,'');
    return /^[0-9a-f]{6}$/i.test(hex)?'#'+hex:otherwise;
  }
  const primary=String(field('colshirt')||'').replace(/^[$#]/,'');
  const shirt=color('shirt',i?'#265e94':ice),helmet=color('helmet',ink);
  return {name:String(field('name')||side).toUpperCase(),code:String(field('tla')||side).toUpperCase().slice(0,5),
    primary:/^[0-9a-f]{6}$/i.test(primary)?'#'+primary:shirt,shirt,helmet,
    pants:color('pants',ice),stripe:color('stripe',gold),sleeve:color('sleeve',helmet)};
}
function contrast(hex){
  const rgb=parseInt(hex.slice(1),16);
  return (rgb>>16)*.3+((rgb>>8)&255)*.59+(rgb&255)*.11>150?ink:ice;
}
function frame(c,t,teams,title,width=480,height=270,stadium=null){
  // Keep the original camera center and reveal more stadium around it.
  const pad=Math.floor((width-480)/2),sky=Math.floor((height-270)/2);
  const start=-pad,end=width-pad,bottom=height-sky;
  c.save();c.translate(pad,sky);
  const home=t>=7.5,k=teams[+home],u=home?t-7.5:t-3;
  const rect=(x,y,b,h,col)=>{c.fillStyle=col;c.fillRect(Math.round(x),Math.round(y),Math.round(b),Math.round(h));};
  function label(s,x,y,size,col=ice,align='center',max=470){
    c.font='900 '+size+'px monospace';c.textAlign=align;c.fillStyle=col;
    c.fillText(s,Math.round(x),Math.round(y),max);
  }
  const color=k.primary;
  rect(start,-sky,width,height,ink);
  const [hue,saturation,light]=stadium?.sky||[219,48,11];
  for(let y=-sky;y<62;y+=3)rect(start,y,width,3,'hsl('+hue+','+saturation+'%,'+(light+Math.max(y,0)*.41)+'%)');
  for(const x of [39,105,334,400]){
    rect(x+17,23,4,38,ink);rect(x-3,13,42,18,ink);
    c.shadowColor='#b2eaff';c.shadowBlur=stadium?.night?14:9;
    for(let n=0;n<16;n++)rect(x+n%8*5,16+Math.floor(n/8)*7,4,5,ice);
    c.shadowBlur=0;
  }
  rect(start,44,width,105,'#111c31');
  for(let row=0;row<13;row++){
    const y=49+row*7;
    rect(start,y+4,width,2,'#24354b');
    for(let i=Math.floor(start/5);i<end/5+1;i++){
      const h=((i*133+row*71+i*row*3)%97+97)%97,x=i*5+(row%2)*2;
      const j=y-(Math.sin(9*t+h)>.58?2:0);
      const base=[color,'#64839c','#acbdcb',color,'#4a596d'][h%5];
      rect(x,j,3,4,stadium?w.RBStadium.shirt(stadium,teams,x,base):base);
      rect(x+1,j-2,2,2,h%2?'#cf9877':'#795044');
      if((h+i*row+Math.floor(t*6))%353===0){rect(x-2,j,6,1,ice);rect(x,j-2,1,5,ice);}
    }
  }
  rect(start,71,width,14,ink);rect(start,73,width,10,color);
  for(let x=-75-88*Math.ceil(pad/88)-(t*22)%88;x<end+20;x+=88)label(k.code+'  > > >',x,81,8,contrast(color));
  rect(start,132,width,24,'#24334a');rect(start,152,width,4,ice);
  for(let y=156;y<bottom;y++)rect(start,y,width,1,(y>>3)%2?'#21614c':'#246950');
  for(let y=160;y<bottom;y++){
    for(const sign of [-1,1])rect(239+sign*(52+(y-160)*1.67),y,3,1,'#cadfd5');
    if(y%13===0)for(let n=-Math.ceil(width/46);n<=Math.ceil(width/46);n++)rect(238+n*(23+(y-160)*.39),y,5,1,'#a5d0c0');
  }
  rect(165,88,150,68,ink);rect(170,92,140,64,color);
  rect(180,107,120,49,'#070e1c');
  label(k.name,240,103,11,contrast(color),'center',128);
  for(let j=0;j<4;j++){
    const x=184+j*9;
    rect(x,112+j*6,2,44-j*6,'#334357');rect(478-x,112+j*6,2,44-j*6,'#334357');
    rect(x+6,111+j*6,468-2*x,2,'#658296');
  }
  // Perspective follows the runner's distance from the tunnel mouth.
  function runner(x,y,z,n,a){
    c.save();c.translate(Math.round(x),Math.round(y));c.scale(z,z);
    const skin=['#a56442','#7c4632','#e0a27b','#5b382c'][n%4];
    const stride=Math.sin(a),lift=Math.abs(Math.cos(a));
    c.globalAlpha=.42;rect(-12,-1,24,3,'#081720');c.globalAlpha=1;
    for(const sign of [-1,1]){
      const knee=Math.max(0,sign*stride)*5,foot=Math.max(0,-sign*stride)*5;
      const dx=sign*4;
      rect(dx-2,-16,5,8-knee*.45,k.pants);rect(dx+(sign>0?2:-2),-15,1,5,k.stripe);
      rect(dx-1,-9-knee*.45,3,8-foot-lift,ice);
      rect(dx-2,-3-foot-lift-knee*.45,5,3,ink);
      rect(dx-2,-1-foot-lift-knee*.45,5,1,ice);
    }
    c.translate(Math.round(Math.cos(a)*1.3),-Math.round(lift*1.6));
    rect(-7,-27,14,13,ink);rect(-7,-27,14,11,k.shirt);
    rect(-6,-16,12,2,'#0004');rect(-7,-15,14,1,k.pants);
    for(const sign of [-1,1]){
      const pump=sign*stride;
      rect(sign*8-2,-27,5,6,k.shirt);rect(sign*8-2,-24,5,2,k.sleeve);
      rect(sign*9-1,-21,3,6,skin);
      rect(sign*8-1,-18-pump*3,3,4,skin);
      rect(sign*(7-pump*2)-1,-20-pump*5,4,4,ice);
    }
    label(String([12,24,81,55,7,68,33,88,42,90,17][n%11]),0,-17,8,contrast(k.shirt));
    rect(-6,-37,12,11,ink);rect(-5,-39,10,2,k.helmet);
    rect(-7,-36,14,7,k.helmet);rect(-6,-38,12,4,k.helmet);
    rect(-1,-39,2,6,k.stripe);rect(-5,-37,3,1,'#ffffff80');
    rect(-5,-33,10,6,ink);rect(-4,-31,8,3,skin);
    rect(-4,-32,8,2,'#152535');rect(-5,-29,10,1,'#afbecb');
    rect(-2,-27,4,2,ice);c.restore();
  }
  for(let i=0;i<38;i++){
    const age=u-(i%19)*.092;
    if(age<0)continue;
    const sign=i<19?-1:1;
    c.globalAlpha=.58*clamp(1-age/1.85);
    const r=4+age*11;
    rect(240+sign*(78+age*19+Math.sin(i)*8)-r,144-age*61+Math.sin(i*11)*11-r,2*r,1.7*r,i%2?ice:'#91a5b9');
  }
  c.globalAlpha=1;
  for(let n=21;n>=0;n--){
    const time=u-.08-Math.floor((n+1)/2)*.232;
    if(time<0)continue;
    const progress=time/2.45;
    const lane=n===0?0:(n%2?1:-1)*(1+(Math.floor((n-1)/2)%3));
    const depth=progress*.28+progress*progress*.72;
    const x=240+lane*(13+depth*96)+(home?-1:1)*depth*38;
    const y=155+depth*134;
    if(y<420)runner(x,y,.53+depth*2.9,n,time*15+n*2);
  }
  rect(154,7,172,23,ink);rect(154,29,172,2,gold);
  label(stadium?.title||title,240,22,11,gold,'center',158);
  if(stadium?.banner){
    rect(141,32,198,12,ink);
    label(stadium.banner,240,41,8,ice,'center',188);
  }
  if(t<3){
    // Bring both uniforms and school names in before the tunnel opens.
    const slide=Math.round(262*(1-clamp(t/.65))**3);
    for(let i=0;i<2;i++){
      const team=teams[i],x=i?251+slide:15-slide;
      rect(x,89,214,94,ink);rect(x,89,214,5,team.primary);
      rect(x+8,102,56,54,team.shirt);
      rect(x+8,103,56,4,team.stripe);
      label(team.code,x+36,136,17,contrast(team.shirt),'center',49);
      label(i?'HOME':'AWAY',x+76,118,10,gold,'left');
      label(team.name,x+76,142,16,ice,'left',130);
      rect(x+8,166,198*clamp((t-.45)/1.8),3,gold);
    }
    rect(224,122,32,24,ink);label('VS',240,139,14,gold);
    label(stadium?.title?title:'MATCHUP',240,212,13,ice,'center',320);
  }else if(t<12){
  const left=-Math.round(330*(1-clamp((u-.22)*4))**2);
  rect(left+12,208,245,45,ink);rect(left+12,208,5,45,gold);
  rect(left+17,208,60,45,color);
  label(k.code,left+47,236,18,contrast(color),'center',52);
  label(home?'HOME  /  TAKING THE FIELD':'AWAY  /  TAKING THE FIELD',left+86,222,8,gold,'left',164);
  label(k.name,left+86,243,17,ice,'left',160);
  }else{
    rect(start,202,width,bottom-202,ink);rect(start,202,width,2,gold);
    label(stadium?.title?title+'   /   KICKOFF':'KICKOFF',240,224,11,gold);
    label(teams[0].code+'   AT   '+teams[1].code,240,250,22);
  }
  const wipe=(t-(t<5?2.82:7.32))/.36;
  if(wipe>=0&&wipe<1){
    const left=start+wipe*(width*2+160)-width-120;
    rect(left,-sky,width+120,height,ink);rect(left+width+100,-sky,20,height,gold);
  }
  c.globalAlpha=clamp(Math.max(1-t*5,(t-13.65)/.35));rect(start,-sky,width,height,ink);c.globalAlpha=1;c.restore();
}
let playing=false;
function show(m,week,go){
  if(playing)return true;
  if(!m?.gmlteam||R.online()||R.bothHuman?.()||m.gmlgamepractice||m.gmlsim_action||
     w.RBC27CareerStart?.practice?.()||w.matchMedia?.('(prefers-reduced-motion: reduce)').matches||
     !w.document?.body||!w.requestAnimationFrame)return false;
  let box,raf,timer,sound,ended=false;
  const finish=()=>{
    if(ended)return;
    ended=true;playing=false;
    clearTimeout(timer);w.cancelAnimationFrame(raf);
    box?.remove();
    if(sound)sound.pause();
    if(R.master()===m&&!R.online()&&Number(m.gmlstage)===3)go();
  };
  try{
    const teams=[kit(m,0),kit(m,1)];
    const stadium=week?null:w.RBStadium?.describe(m,m.gmlteam);
    const title=week>=19?['WILD CARD','DIVISIONAL ROUND','CONFERENCE FINAL','CHAMPIONSHIP'][week-19]:
      (week?'NFL':'COLLEGE')+'  /  WEEK '+(week||m.gmlweek||1);
    const d=w.document;
    box=d.createElement('div');
    box.style.cssText='position:fixed;inset:0;z-index:2147483646;background:#091628;display:grid;place-items:center;touch-action:none';
    const screen=d.createElement('canvas');
    screen.width=480;screen.height=270;
    screen.style.cssText='width:100%;height:100%;position:absolute;inset:0;image-rendering:pixelated';
    const c=screen.getContext('2d',{alpha:false});
    if(!c)return false;
    c.imageSmoothingEnabled=false;
    const button=d.createElement('button');
    button.className='rbc-ui-btn';
    button.textContent='SKIP >';
    // Keep this treatment local to the tunnel. The UI kit supplies the
    // stepped frame and pressed state without changing other screens.
    button.style.cssText='--rbc-ui-fill:#182c63;--rbc-ui-line:#fff;--rbc-ui-shadow:#05060a;--rbc-ui-shadow-dark:#000;'+
      '--rbc-gp:clamp(1.25px,0.56vmin,2px);position:absolute;right:max(14px,env(safe-area-inset-right));'+
      'bottom:max(12px,env(safe-area-inset-bottom));font:clamp(11px,3.4vmin,16px) RBCOperator8,monospace;'+
      'padding:0 12px;min-height:44px;touch-action:manipulation';
    button.onclick=finish;
    for(const type of ['click','pointerdown','pointerup','touchstart','touchend','mousedown','mouseup','keydown'])
      box.addEventListener(type,e=>{e.stopPropagation();if(e.key==='Escape')finish();});
    box.append(screen,button);d.body.appendChild(box);
    playing=true;
    button.focus?.({preventScroll:true});
    try{
      if(w.ds_map_find_value(m.gmlmap_options,'op_soundfx')>0){
        sound=new w.Audio('entrance.mp3?v=1');sound.volume=.62;sound.play()?.catch(()=>{});
      }
    }catch(_){}
    const start=w.performance.now();
    let previous=-1;
    function tick(now){
      if(ended)return;
      const t=(now-start)/1000;
      if(t>=14)return finish();
      try{
        if(t-previous>=.032){
          const vw=box.clientWidth||480,vh=box.clientHeight||270;
          const fit=w.RBC27Display?.fit(vw,vh,1,true);
          const width=fit?.guiWidth||480,height=fit?.guiHeight||270;
          if(screen.width!==width||screen.height!==height){
            screen.width=width;screen.height=height;c.imageSmoothingEnabled=false;
          }
          frame(c,t,teams,title,width,height,stadium);previous=t;
        }
        raf=w.requestAnimationFrame(tick);
      }catch(_){finish();}
    }
    timer=setTimeout(finish,14500);
    raf=w.requestAnimationFrame(tick);
    return true;
  }catch(e){
    playing=false;box?.remove();sound?.pause();clearTimeout(timer);return false;
  }
}
w.RBTunnel={show,frame,kit,active:()=>playing};
if(R.hook)R.hook('s_play','broadcast/entrance',native=>function(inst,other,advance){
  const m=R.master();
  if(advance&&Number(m?.gmlstage)===3&&(m.gmlco_mode||m.gmlqb_mode)&&!m.rbHS&&!w.RBC27FranchiseMatch?.active?.()&&
    !w.global?.rbCareerHS&&!w.global?.gmlexhibition){
    w.RBCampus?.hidePregame?.();
    if(show(m,0,()=>native.call(this,inst,other,advance)))return;
  }
  return native.apply(this,arguments);
});
})(window);
