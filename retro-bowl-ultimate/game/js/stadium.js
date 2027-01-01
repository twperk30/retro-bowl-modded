/* College-only presentation, shared by GameDay, the tunnel and both crowd renderers. */
(function(w){
'use strict';
const titles={
  'clemson|south carolina':'PALMETTO BOWL','alabama|auburn':'IRON BOWL',
  'michigan|ohio state':'THE GAME','oklahoma|texas':'RED RIVER RIVALRY',
  'army|navy':'ARMY–NAVY','florida|florida state':'SUNSHINE SHOWDOWN',
  'georgia|georgia tech':'CLEAN OLD-FASHIONED HATE',
  'mississippi state|ole miss':'EGG BOWL','mississippi|mississippi state':'EGG BOWL',
  'iowa|iowa state':'CY-HAWK','notre dame|usc':'JEWELED SHILLELAGH',
  'florida|georgia':'FLORIDA–GEORGIA','california|stanford':'BIG GAME',
  'minnesota|wisconsin':"PAUL BUNYAN’S AXE",'kentucky|louisville':"GOVERNOR’S CUP"
};
const norm=s=>String(s||'').trim().toLowerCase();
const pair=(a,h)=>[norm(a),norm(h)].sort().join('|');
const get=(id,k)=>w.ds_map_find_value(id,k);
function rivalry(a,h,tag,linked){
  const title=titles[pair(a,h)];
  if(title)return title;
  // The scheduler also puts administrative labels like "FCS guarantee" here.
  const s=typeof tag==='string'?tag.trim():'';
  if(/\b(vs\.?|rivalry|rivals)\b/i.test(s)||linked)return 'RIVALRY WEEK';
  return /\b(bowl|cup|trophy|battle|showdown|classic)\b/i.test(s)?s.toUpperCase():'';
}
function plan(a,h,tag,linked,neutral,slot,ar,hr,primary){
  const title=rivalry(a,h,tag,linked);
  const ranked=ar>0&&hr>0,night=slot==='night',school=norm(h);
  const big=!!title||ranked||night&&ar>0&&ar<=10;
  let theme=null,label='';
  if(!neutral&&big){
    const white=['penn state','texas a&m','marshall'].includes(school);
    const black=['south carolina','louisville','ohio state'].includes(school);
    if(white||black){
      theme={mode:'solid',primary:white?0xffffff:0x121420,secondary:primary};
      label=white?'WHITEOUT':'BLACKOUT';
    }else if(primary!=null){
      const second=primary===0xffffff?0x101830:0xffffff;
      const checker=['tennessee','kentucky'].includes(school);
      theme={mode:checker?'checker':'stripe',primary,secondary:second};
      label=checker?'CHECKERBOARD':'STRIPES';
    }
  }
  if(neutral)label='SPLIT CROWD';
  const sky=({day:[205,72,52],afternoon:[209,64,43],evening:[276,38,28],night:[228,60,8]})[slot];
  const colors=theme?[theme.primary,theme.secondary].map(n=>'#'+Number(n).toString(16).padStart(6,'0')):null;
  return {title,theme,colors,label,sky,night,neutral,big,ar,hr,primary,
    banner:[label,night?'NIGHT GAME':slot==='evening'?'DUSK':'',ranked?'TOP 25 MATCHUP':''].filter(Boolean).join('  /  ')};
}
function describe(m,teams,context,primary){
  try{
    if(!m||!teams||!w.RBCampus?.eligible(m)||m.gmlgamepractice||w.global?.rbCollegeExhibition||
        w.RBC27CareerStart?.practice?.()||w.RBC27FranchiseMatch?.active?.())return null;
    const a=teams[0],h=teams[1],aid=+get(a,'uid'),hid=+get(h,'uid');
    if(!(aid>=0&&hid>=0&&aid<900000&&hid<900000&&aid!==hid))return null;
    const ctx=context||w.rb_crowd_match_context(m,m,m,h,a);
    if(!ctx?.fixture||ctx.fixture<0)return null;
    const away=get(a,'name'),home=get(h,'name');
    const linked=Number(get(a,'rival'))===hid||Number(get(h,'rival'))===aid;
    const neutral=!!ctx.neutral||ctx.cid===8000||!!get(ctx.fixture,'neutral_site')||
      ['61:64','141:142','50:96'].includes([aid,hid].sort((x,y)=>x-y).join(':'));
    const rgb=String(get(h,'colshirt')||'').replace(/^[$#]/,'');
    const color=w.rb_crowd_palette?.[hid]?.[0]??primary??(/^[a-f\d]{6}$/i.test(rgb)?parseInt(rgb,16):0x30578e);
    return plan(away,home,get(ctx.fixture,'rivalry_name'),linked,neutral,
      w.RBC27Night?.upcoming?.(m,a,h),w.rb_crowd_rank(a),w.rb_crowd_rank(h),color);
  }catch(_){return null;}
}
function shirt(p,teams,x,base){
  if(!p)return base;
  if(p.neutral)return x<240?teams[0].primary:teams[1].primary;
  if(!p.theme)return base;
  const {mode}=p.theme;
  const idx=Math.abs(Math.floor((x-240)/34));
  const span=mode==='checker'?1:2;
  return p.colors[mode==='solid'?0:Math.floor(idx/span)%2];
}
function upset(p,scores){
  return !!(p&&!p.neutral&&p.ar>0&&p.ar<=10&&(!p.hr||p.hr-p.ar>=15)&&scores[1]>scores[0]);
}
// Inline celebration keeps Continue live and the final score visible.
function storm(dialog,p){
  if(w.matchMedia?.('(prefers-reduced-motion: reduce)').matches||!w.requestAnimationFrame)return;
  const screen=w.document.createElement('canvas'),c=screen.getContext('2d');
  if(!c)return;
  screen.width=360;screen.height=68;screen.setAttribute('aria-hidden','true');
  screen.style.cssText='display:block;width:100%;height:min(16vh,78px);image-rendering:pixelated;margin-top:5px';
  dialog.insertBefore(screen,dialog.querySelector('button'));
  const color='#'+p.primary.toString(16).padStart(6,'0'),start=w.performance.now();
  let last=-1;
  function tick(now){
    if(!dialog.open||!screen.isConnected)return;
    const t=(now-start)/1000;
    if(t-last>=.04){
      last=t;
      const rect=(x,y,b,h,col)=>{c.fillStyle=col;c.fillRect(Math.round(x),Math.round(y),b,h);};
      rect(0,0,360,68,'#206348');
      for(let x=0;x<361;x+=36){
        rect(x,0,1,68,'#8cb69c');
        for(let k=1;k<5;k++)for(let y of [22,45])rect(x+k*7,y,1,3,'#aecfb4');
      }
      for(let i=0;i<210;i++){
        const d=Math.min(1,Math.max(0,(t-i%17*.063)/(1.2+i%9*.19)));
        const x=(i*97%360)*(1-d)+(65+i*53%230)*d;
        const y=34+(i%2?1:-1)*(38*(1-d)+(i*37%58-29)*d)+Math.sin(i+t*16)*1.6;
        rect(x-2,y-2,5,5,'#101a29');rect(x-2,y-4,5,5,i%4?color:'#eff7ff');
        rect(x-1,y-6,3,3,i%3?'#b86b49':'#ffcb8e');
        for(let s of [-3,3])rect(x+s,y-5+Math.sin(i+t*11)*2,1,4,'#e8a777');
      }
    }
    if(t<5)w.requestAnimationFrame(tick);
  }
  w.requestAnimationFrame(tick);
}
w.RBStadium={plan,describe,shirt,upset,storm,rivalry};
})(window);
