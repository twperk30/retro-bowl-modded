// Opening college lineups. Keep the save's player maps untouched.
(function(w){
  'use strict';
  const positions={QB:1,RB:2,TE:3,WR:4,OL:5,DL:6,OLB:7,MLB:7,LB:7,DB:8,S:9,K:10,P:10};
  const tiers=['','Bronze','Silver','Gold','Platinum'];
  const schools=new Map(),players=new Map();
  const key=(pos,first,last)=>(pos+' '+first+' '+last).trim().replace(/\s+/g,' ').toLowerCase();
  function profile(row){
    const [,first,last,,position,skill,power,speed]=row;
    const choices={
      QB:['Pocket General',skill],RB:+speed>+power?['Ankle Breaker',speed]:['Freight Train',power],
      TE:['Secure Hands',skill],WR:+speed>+skill?['Deep Threat',speed]:['Secured Catch',skill],
      OL:['Iron Wall',power],DL:['Enforcer',power],OLB:['Secure Tackler',skill],
      MLB:['Secure Tackler',skill],DB:['Ball Hawk',skill],S:['Ball Hawk',skill],
      K:['Long Range',power],P:['Long Range',power]
    };
    const [name,value]=choices[position]||[];
    if(!(value>=8))return null;
    const smith=row[0]==='Ohio State'&&first==='Jeremiah'&&last==='Smith'&&position==='WR';
    const tier=smith||(+value===10&&row.slice(5,9).filter(v=>+v===10).length>=2)?4:value-7;
    return {name,tier};
  }
  function index(map,extra){
    schools.clear();players.clear();
    const empty=new Map();
    for(const rows of Object.values(map)){
      if(!rows.some(r=>r[1]||r[2]||r.slice(5,13).some(Boolean)))empty.set(rows[0][0],rows);
    }
    // Match the shorter year-one depth charts by position, never by row offset.
    for(const r of extra){
      const rows=empty.get(r[0]);
      if(!rows||r.length!==14||!r[1]||!r[2]||rows.some(s=>s[1]===r[1]&&s[2]===r[2]))continue;
      const slot=rows.find(s=>!s[1]&&(positions[s[4]]===positions[r[4]]||r[4]==='DB'&&s[4]==='S'));
      if(slot)slot.splice(1,13,...r.slice(1,4),slot[4],...r.slice(5));
    }
    for(const rows of Object.values(map)){
      const named=rows.filter(r=>r[1]&&r[2]);
      if(!named.length)continue;
      schools.set(rows[0][0],named);
      for(const r of named){
        const id=key(positions[r[4]],r[1],r[2]);
        players.set(id,players.has(id)?null:profile(r));
      }
    }
  }
  function lookup(p){
    const map=p.gmlpmap;
    if(p.rbProRatings||w.global?.rbCareerHS||w.RBC27.master()?.rbHS||!map||map===-4||!w.ds_exists(map,1))return null;
    const read=k=>w.ds_map_exists(map,k)?w.ds_map_find_value(map,k):null;
    if(+read('rb_nfl_field')||+read('rb_h2h_even_roster')||+read('rb_career')||
      !(+read('rb_year1_real_roster')||+read('rb_dynasty_cpu_match')))return null;
    return players.get(key(+p.gmlposition,read('fname'),read('lname')))||null;
  }
  async function open(){
    await w.RBC27CommunityRosterPreload;
    if(document.getElementById('college51'))return;
    const d=document.createElement('dialog');
    d.id='college51';
    d.innerHTML=`<style>
    #college51{box-sizing:border-box;width:min(96vw,850px);max-height:94dvh;padding:12px;background:#0b1b32;color:white;border:2px solid #ffc957;font:bold clamp(12px,1.65vw,15px) monospace}
    #college51::backdrop{background:#040c19ed}
    #college51 header{display:flex;align-items:center;justify-content:space-between;color:#ffc957;gap:8px}
    #college51 :is(select,button){font:inherit;border:none;padding:8px;min-height:40px;background:#ffc957;color:#091834}
    #college51 select{flex:1;min-width:0;color:white;background:#214365}
    #college51 p{color:#bdd1e3;margin:8px 0;font-size:.9em}
    #college51 section{overflow:auto;max-height:calc(90dvh - 108px);touch-action:pan-y pan-x;overscroll-behavior:contain}
    #college51 table{width:100%;color:white;text-align:left;font:inherit;border-collapse:collapse}
    #college51 :is(th,td){padding:7px 5px;white-space:nowrap}
    #college51 th{position:sticky;top:0;background:#213958;color:#bdd1e3}
    #college51 tr:nth-child(even){background:#122a44}
    #college51 td:last-child{color:#7fe7da}
    </style><header>COLLEGE ROSTERS<select aria-label="School"></select><button>BACK</button></header>
    <p>Opening ratings • Skill / Strength / Speed / Stamina • Unlisted slots are generated.</p>
    <section><table><thead><tr><th>POS</th><th>PLAYER</th><th>YR</th><th>SKL</th><th>STR</th><th>SPD</th><th>STA</th><th>ABILITY</th></tr></thead><tbody></tbody></table></section>`;
    const select=d.querySelector('select'),body=d.querySelector('tbody');
    for(const school of [...schools.keys()].sort())select.add(new Option(school,school));
    if(schools.has('Ohio State'))select.value='Ohio State';
    if(!schools.size)d.querySelector('p').textContent='Roster files unavailable. Reconnect and reopen the game.';
    select.onchange=()=>{
      body.replaceChildren();
      for(const r of schools.get(select.value)||[]){
        const tr=body.insertRow(),a=players.get(key(positions[r[4]],r[1],r[2]));
        for(const v of [r[4],r[1]+' '+r[2],r[3],...r.slice(5,9),a?tiers[a.tier]+' '+a.name:'—'])tr.insertCell().textContent=v||'—';
      }
      d.querySelector('section').scrollTop=0;
    };
    select.onchange();
    d.querySelector('button').onclick=()=>d.close();
    d.onclose=()=>d.remove();
    document.body.append(d);d.showModal();
  }
  w.RBCollege51={index,lookup,open,schools};
})(window);
