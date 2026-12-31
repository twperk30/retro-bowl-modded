/* Patch 36 — original football legend profiles and save-local Hall of Fame.
 * Historical names are fantasy recruits/rookies, not copied roster ratings.
 * Off by default; all gameplay continues through the native class engines.
 */
(function(root){
  'use strict';
  if(root?.RBC27Legends)return;
  const college=[
    ['c-tebow','Tim Tebow','QB','Florida','Power option QB',[8,8,7,8]],
    ['c-vyoung','Vince Young','QB','Texas','Dual-threat QB',[7,7,8,8]],
    ['c-barry','Barry Sanders','RB','Oklahoma State','Elusive runner',[8,5,8,8]],
    ['c-herschel','Herschel Walker','RB','Georgia','Power and speed',[7,8,8,7]],
    ['c-bush','Reggie Bush','RB','USC','Receiving back',[8,5,8,7]],
    ['c-fitz','Larry Fitzgerald','WR','Pittsburgh','Contested catches',[8,7,7,8]],
    ['c-rmoss','Randy Moss','WR','Marshall','Vertical threat',[7,6,8,7]],
    ['c-megatron','Calvin Johnson','WR','Georgia Tech','Big-play target',[8,8,8,6]],
    ['c-winslow','Kellen Winslow','TE','Missouri','Versatile tight end',[8,7,7,8]],
    ['c-munoz','Anthony Muñoz','OL','USC','Pass protection',[8,8,5,8]],
    ['c-suh','Ndamukong Suh','DL','Nebraska','Interior pressure',[7,8,7,8]],
    ['c-lattimore','Marcus Lattimore','RB','South Carolina','Physical runner',[8,7,7,7]],
    ['c-sharpe','Sterling Sharpe','WR','South Carolina','Physical receiver',[8,7,7,8]],
    ['c-derrick','Derrick Thomas','OLB','Alabama','Speed rusher',[8,7,8,7]],
    ['c-bosworth','Brian Bosworth','MLB','Oklahoma','Run stopper',[8,8,6,8]],
    ['c-woodson','Charles Woodson','DB','Michigan','Ball hawk',[8,6,8,8]],
    ['c-deion','Deion Sanders','DB','Florida State','Shutdown corner',[8,5,8,8]],
    ['c-polamalu','Troy Polamalu','S','USC','Instinctive safety',[8,7,8,7]]
  ];
  // Separate historical pools prevent the same legend from entering through
  // college AND as an independent rookie in the same universe.
  const nfl=[
    ['n-brady','Tom Brady','QB','New England','Pocket accuracy',[9,7,5,9]],
    ['n-manning','Peyton Manning','QB','Indianapolis','Field general',[9,8,5,8]],
    ['n-walter','Walter Payton','RB','Chicago','All-purpose runner',[8,8,8,9]],
    ['n-jim','Jim Brown','RB','Cleveland','Power back',[8,9,8,8]],
    ['n-rice','Jerry Rice','WR','San Francisco','Route technician',[9,7,8,9]],
    ['n-largent','Steve Largent','WR','Seattle','Reliable hands',[9,6,7,8]],
    ['n-gonzalez','Tony Gonzalez','TE','Kansas City','Reliable target',[9,8,7,9]],
    ['n-allen','Larry Allen','OL','Dallas','Power blocker',[8,9,6,9]],
    ['n-white','Reggie White','DL','Philadelphia / Green Bay','Power rush',[9,9,7,8]],
    ['n-donald','Aaron Donald','DL','Los Angeles Rams','Interior pressure',[9,9,8,8]],
    ['n-lt','Lawrence Taylor','OLB','New York Giants','Edge terror',[9,9,8,8]],
    ['n-ray','Ray Lewis','MLB','Baltimore','Field leader',[9,9,7,9]],
    ['n-lott','Ronnie Lott','S','San Francisco','Physical safety',[9,8,8,8]],
    ['n-reed','Ed Reed','S','Baltimore','Ball hawk',[9,7,8,9]],
    ['n-green','Darrell Green','DB','Washington','Recovery speed',[8,6,9,9]],
    ['n-vinatieri','Adam Vinatieri','K','New England / Indianapolis','Clutch kicker',[9,8,5,9]],
    ['n-guy','Ray Guy','P','Oakland','Field position',[9,9,5,8]]
  ];
  const data=rows=>Object.freeze(rows.map(r=>Object.freeze({id:r[0],name:r[1],pos:r[2],team:r[3],style:r[4],bars:Object.freeze(r[5])})));
  const catalogs={college:data(college),nfl:data(nfl)};
  const num=v=>Number.isFinite(Number(v))?Math.max(0,Number(v)):0;
  const hash=s=>{let h=2166136261;for(const c of String(s))h=Math.imul(h^c.charCodeAt(0),16777619);return h>>>0;};
  const catalog=level=>catalogs[level]||[];
  function settings(s,create=false){
    if(!s)return null;
    if(!s.rbLegends||typeof s.rbLegends!=='object'||Array.isArray(s.rbLegends)){
      if(!create)return null;
      s.rbLegends={enabled:false,college:[],nfl:[],hall:[]};
    }
    return s.rbLegends;
  }
  const enabled=s=>settings(s)?.enabled===true;
  function setEnabled(s,on){if(!s||typeof on!=='boolean')return false;settings(s,true).enabled=on;return true;}
  const array=(s,key)=>Array.isArray(s?.[key])?s[key]:[];
  const order=(rows,seed)=>rows.slice().sort((a,b)=>hash(seed+':'+a.id)-hash(seed+':'+b.id)||a.id.localeCompare(b.id));
  function names(s){
    const n=new Set();
    for(const r of [...(s.teams||[]),s.market||[],s.board||[]])for(const p of r||[])if(p?.name)n.add(p.name.toLowerCase());
    return n;
  }
  // Replace up to two generated, position-matched five-star recruits.
  // IDs, roster counts, suitors, visits and recruiting rules remain native.
  function seedCollege(s,pool){
    if(!enabled(s)||!pool||!Array.isArray(pool.prospects))return [];
    const rec=settings(s,true),all=array(rec,'college'),year=Number(pool.year);
    if(!Number.isInteger(year))return [];
    const used=new Set(all.filter(a=>a.year!==year).map(a=>a.id));
    let assigned=all.filter(a=>a.year===year);
    const existing=names(s),poolNames=new Set(pool.prospects.map(p=>String(p.name).toLowerCase()));
    const available=pool.prospects.filter(p=>p.kind!=='T'&&p.stars===5&&p.status===0);
    const seeded=[];
    for(const l of assigned.length?assigned.map(a=>catalogs.college.find(c=>c.id===a.id)).filter(Boolean):
      order(catalogs.college,String(pool.seed)+':'+year).filter(c=>!used.has(c.id)&&!existing.has(c.name.toLowerCase()))){
      if(seeded.length>=2)break;
      if(poolNames.has(l.name.toLowerCase())){seeded.push(l.id);continue;}
      if(existing.has(l.name.toLowerCase()))continue;
      const options=available.filter(p=>p.pos===l.pos&&!p.rbLegendId);
      options.sort((a,b)=>hash(l.id+':'+a.id)-hash(l.id+':'+b.id));
      const p=options[0];if(!p)continue;
      p.name=l.name;p.bars=l.bars.slice();p.pots=[10,10,10,10];p.rbLegendId=l.id;
      delete p.gem;available.splice(available.indexOf(p),1);poolNames.add(l.name.toLowerCase());seeded.push(l.id);
    }
    if(!assigned.length&&seeded.length)rec.college=all.concat(seeded.map(id=>({id,year})));
    return seeded;
  }
  // NFL historical players are age-appropriate rookie profiles with strong
  // but attainable bars. Draft/cap/roster rules still decide their team.
  function rookie(l){
    const bars=l.bars.concat([10,10,10,10]),ovr=Math.min(99,Math.round(45+(bars[0]+bars[1]+bars[3])/.55));
    return {name:l.name,last:l.name.slice(l.name.indexOf(' ')+1),pos:l.pos,age:22,bars,ovr,nflPotential:99,
      rbLegendId:l.id,college:{ref:'legend:'+l.id,uid:-1,school:'Historical class',stars:5,level:'',mine:false,round:0}};
  }
  function draftClass(s,prospects,limit=260){
    const src=prospects.slice();
    if(!enabled(s))return src;
    const rec=settings(s,true),used=new Set(array(rec,'nfl').map(a=>a.id)),existing=names(s);
    for(const p of src)if(p?.name)existing.add(p.name.toLowerCase());
    const add=order(catalogs.nfl,s.seed+':'+s.year).filter(l=>!used.has(l.id)&&!existing.has(l.name.toLowerCase())).slice(0,2);
    const ids=[];
    for(const l of add){
      if(src.length>=limit){
        // Never drop the user's career prospect, or an already inserted legend.
        let i=src.length-1;
        while(i>=0&&(src[i].rbCareerProspect||src[i].rbLegendId))i--;
        if(i<0)continue;src.splice(i,1);
      }
      src.push(rookie(l));ids.push(l.id);
    }
    if(ids.length)rec.nfl=array(rec,'nfl').concat(ids.map(id=>({id,year:s.year+1})));
    return src;
  }
  function trackPeak(p){
    if(p&&num(p.ovr)>=88&&num(p.careerStats?.games)>=20)p.rbLegendPeak=Math.max(num(p.rbLegendPeak),p.ovr);
  }
  function achievement(p){
    const st=p?.careerStats||{},g=num(st.games),yd=num(st.yards),td=num(st.touchdowns),rush=num(st.rush_yards),rtd=num(st.rush_touchdowns),pk=num(p?.rbLegendPeak);
    if(g<80)return null;
    const metric=(value,label,target)=>value>=target?value.toLocaleString('en-US')+' '+label:null;
    switch(p.pos){
      case 'QB':return metric(yd,'pass yds',28000)||metric(td,'pass TD',200);
      case 'RB':return metric(rush,'rush yds',7500)||metric(rtd,'rush TD',70);
      case 'WR':case 'TE':return metric(yd,'rec yds',7500)||metric(td,'rec TD',65);
      case 'DL':case 'OLB':case 'MLB':case 'DB':case 'S':return metric(num(st.sacks),'sacks',75)||metric(num(st.tackles),'tackles',675)||metric(num(st.int),'INT',32);
      case 'K':return metric(num(st.complete),'FG',220)||(num(st.attempts_XP)>=350&&num(st.complete_XP)/num(st.attempts_XP)>=.94?num(st.complete_XP)+' PATs made':null);
      case 'OL':case 'P':return g>=160&&pk>=90?g+' games / '+pk+' peak OVR':null;
      default:return null;
    }
  }
  function induct(s,p,club,personalScore){
    if(!s||!p||!Number.isSafeInteger(p.id))return false;
    const honor=achievement(p)||(num(personalScore)>=75?'Career legacy '+Math.round(personalScore)+'/100':null);
    if(!honor)return false;
    const rec=settings(s,true),hall=array(rec,'hall');
    if(hall.some(a=>a.id===p.id))return false;
    rec.hall=hall.concat([{id:p.id,name:String(p.name),pos:p.pos,club,year:s.year,games:num(p.careerStats?.games),honor}]).slice(-240);
    return true;
  }
  function collegeHall(history){
    const w=new Map();
    for(const [year,a] of Object.entries(history||{})){
      function add(p,k){if(!p||!p.n||!p.pos)return;const id=p.n+'|'+p.uid+'|'+p.pos;
        const v=w.get(id)||{name:p.n,pos:p.pos,team:p.school,heisman:0,aa:0,year:Number(year)||0};
        v[k]++;v.year=Math.max(v.year,Number(year)||0);w.set(id,v);}
      add(a?.heisman,'heisman');const seen=new Set();
      for(const p of Array.isArray(a?.allAmerica)?a.allAmerica:[]){const key=p?.n+'|'+p?.uid+'|'+p?.pos;if(!seen.has(key)){seen.add(key);add(p,'aa');}}
    }
    return [...w.values()].filter(p=>p.heisman||p.aa>=2).sort((a,b)=>b.heisman-a.heisman||b.aa-a.aa||b.year-a.year||a.name.localeCompare(b.name))
      .map(p=>({...p,honor:[p.heisman?p.heisman+' Heisman':'',p.aa?p.aa+'x All-American':''].filter(Boolean).join(' · ')}));
  }
  const hall=s=>array(settings(s),'hall').slice().reverse();
  // A single responsive panel for shared college/NFL careers and standalone
  // franchise history. Text is written as textContent, never unsanitized HTML.
  let active=null;
  function open(opts={}){
    if(!root?.document)return false;
    active?.remove();
    const doc=root.document,el=doc.createElement('div');active=el;
    el.style.cssText='position:fixed;inset:0;z-index:2147483600;background:#090d17e8;display:grid;place-items:center;color:#f7f4e9;font:600 14px system-ui,sans-serif;padding:8px;box-sizing:border-box;touch-action:manipulation';
    let tab=opts.college===false?'NFL ROOKIES':opts.startTab||'COLLEGE RECRUITS',busy=false,notice='';
    const tabs=opts.college===false?['NFL ROOKIES','NFL HALL OF FAME']:['COLLEGE RECRUITS','NFL ROOKIES','COLLEGE LEGENDS','NFL HALL OF FAME'];
    const item=(tag,text,style)=>{const n=doc.createElement(tag);if(text!=null)n.textContent=text;if(style)n.style.cssText=style;return n;};
    function btn(text,fn,selected=false){const n=item('button',text,'padding:8px 10px;min-height:34px;border-radius:6px;border:1px solid #c8a65d;color:'+(selected?'#17151a':'#f6e5b3')+';background:'+(selected?'#e4bb69':'#292331')+';font:700 12px system-ui;cursor:pointer');n.onclick=fn;return n;}
    function draw(){
      if(active!==el)return;
      el.replaceChildren();
      const s=opts.getState?.(),rec=settings(s),on=enabled(s),historical=tab==='COLLEGE RECRUITS'||tab==='NFL ROOKIES';
      const panel=item('div',null,'width:min(95vw,820px);max-height:93vh;min-height:0;display:flex;flex-direction:column;gap:9px;padding:14px;background:#171d2a;border:1px solid #a58950;border-radius:12px;box-sizing:border-box;overflow:hidden;box-shadow:0 12px 54px #000b');
      const head=item('div',null,'display:flex;justify-content:space-between;align-items:center;gap:10px');head.append(item('div','LEGENDS','font-size:20px;font-weight:850;letter-spacing:1px;color:#edc46e'),btn('CLOSE',()=>{el.remove();if(active===el)active=null;}));panel.append(head);
      const controls=item('div',null,'display:flex;flex-wrap:wrap;align-items:center;gap:6px');
      const toggle=btn('Historical players: '+(on?'ON':'OFF'),async()=>{
        if(busy||!opts.toggle||!s)return;busy=true;notice='Saving…';draw();
        try{const ok=await opts.toggle(!on);notice=ok?'Saved. Applies to future classes only.':'Could not save. No change applied.';}catch(_){notice='Could not save. No change applied.';}
        busy=false;draw();
      },on);
      toggle.disabled=busy||!opts.toggle||!s;controls.append(toggle,item('span',notice||'Optional fantasy rookies. Existing rosters stay unchanged.','font-size:11px;color:#aeb7c7'));panel.append(controls);
      const nav=item('div',null,'display:flex;flex-wrap:wrap;gap:6px');for(const t of tabs)nav.append(btn(t,()=>{tab=t;draw();},tab===t));panel.append(nav);
      const body=item('div',null,'overflow:auto;min-height:0;display:grid;grid-template-columns:repeat(auto-fit,minmax(min(215px,100%),1fr));gap:6px;align-content:start;padding-right:4px');
      let list=[];
      if(historical){const level=tab==='COLLEGE RECRUITS'?'college':'nfl',scheduled=array(rec,level);list=catalog(level).map(l=>{const old=scheduled.find(a=>a.id===l.id);return {...l,detail:l.style+(old?' · CLASS Y'+old.year:'')};});}
      else if(tab==='COLLEGE LEGENDS'){try{list=collegeHall(opts.getCollege?.());}catch(_){list=[];}}
      else list=hall(s).map(l=>({...l,team:opts.team?.(l.club)||'NFL',detail:'INDUCTED Y'+l.year+' · '+l.honor}));
      if(!list.length)body.append(item('p',tab==='COLLEGE LEGENDS'?'Heisman winners and repeat All-Americans will appear here.':'Qualified retired players will appear here.','color:#b7c1d1;font-size:12px'));
      for(const r of list){
        const card=item('div',null,'padding:7px 10px;border:1px solid #354054;border-left:3px solid #b79a54;border-radius:5px;background:#202838;min-width:0');
        card.append(item('div',r.name+'  ·  '+r.pos,'font-size:13px;font-weight:800;color:#fff;overflow-wrap:anywhere'),item('div',[r.team,r.detail||r.honor].filter(Boolean).join(' • '),'font-size:11px;color:#c7cfdb;overflow-wrap:anywhere'));
        body.append(card);
      }
      panel.append(body);el.append(panel);
    }
    doc.body.append(el);draw();return true;
  }
  function openShared(m,readonly=false){
    const world=()=>!readonly&&m&&root.RBC27?.master?.()===m?root.RBC27ProLeague?.state?.():null;
    return open({startTab:"COLLEGE LEGENDS",getState:world,getCollege:()=>readonly?{}:root.RBC27Awards?.history?.(m)||{},
      toggle:readonly?null:on=>root.RBC27ProLeague?.setLegends?.(m,on),team:id=>root.RBC27ProLeague?.team?.(id)});
  }
  const api={catalog,enabled,setEnabled,seedCollege,draftClass,trackPeak,achievement,induct,collegeHall,hall,open,openShared};
  if(typeof module!=='undefined'&&module.exports)module.exports=api;
  if(root)root.RBC27Legends=api;
})(typeof window!=='undefined'?window:null);
