const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const source=fs.readFileSync(require.resolve('../game/js/commentary.js'),'utf8');
function game({week=0,network='abc',online=false,down=3,yards=8,q=1,sc=[0,0],sound=true,x=800}={}){
  let tick,listener,skip,now=5000;
  const m={gmlteam_score:sc,gmlquarter:q,gmlminutes:1,gmlseconds:30,gmlstate:2,
    gmlhuman_team:0,gmlpossession:0,gmldown:down,gmlyards:yards,gmlx_scrim:x,gmldrivedir:1,gmlscrimmage:-25};
  const b={gmlstate:0,x};
  const w={global:{gmlmaster_ball:1},GetWithArray:()=>[b],ds_map_find_value:()=>+sound,
    RBC27:{feature(){},hook(){},matchEnd:{listen:(id,h)=>listener=h},controller:()=>m,master:()=>({}),on:()=>true,online:()=>online},
    RBCScorebug:{active:true,inspect:()=>({autoScorebug:network})},
    RBC27FranchiseMatch:{active:()=>week>0,broadcastWeek:()=>week},
    document:{body:{appendChild(el){skip=el}},createElement:()=>({style:{},addEventListener(){},remove(){skip=null}})}};
  vm.runInNewContext(source,{window:w,navigator:{userAgent:'iPhone'},performance:{now:()=>now},
    setInterval:f=>tick=f,fetch:()=>new Promise(()=>{}),g_WebAudioContext:{state:'running',currentTime:1}});
  const s=w.rbuCommentary;
  function poll(){tick();assert.equal(s.err,null);}
  poll();
  return {w,s,b,m,poll,advance:ms=>now+=ms,skip:()=>skip,finish:()=>listener.before({inst:m})};
}
for(const [down,yards,x,call] of [[3,10,800,'long3'],[3,2,800,'short3'],[3,5,800,'third'],
 [3,2,2260,'third+bigone'],[4,.4,800,'inches'],[2,4,2220,'knocking']]){
  const g=game({down,yards,x});g.poll();assert.deepEqual([...g.s.log],[call]);
  g.b.gmlstate=2;g.poll();if(down===4)assert.equal(g.s.log.at(-1),'fourth');else assert.equal(g.s.cur,null);
}
const intro=game({week:22,network:'nflnbc',down:99});
assert.equal(intro.s.log[0],'welcome+champline+setkick');
assert.equal(intro.s.style,'prime');
intro.skip().onclick({stopPropagation(){}});assert(!intro.skip());assert(!intro.s.cur);
intro.b.gmlstate=3;intro.poll();assert.equal(intro.s.log.at(-1),'underway');
assert.equal(game({week:20,network:'cbs',down:1}).s.log[0],'welcome+wingohome+herewego');
assert.equal(game({down:99,online:true}).skip(),undefined);
assert.equal(game({down:99,sound:false}).s.log.length,0);
assert.equal(game({network:'nflfox'}).s.style,'fast');
assert.equal(game({network:'cbs'}).s.style,'measured');
const comeback=game({q:4,sc:[14,17]});
comeback.b.gmlstate=6;comeback.m.gmlteam_score=[20,17];comeback.poll();
assert.match(comeback.s.log.at(-1),/td[123]|t_/);
assert.equal(comeback.s.next.keys.join('+'),'lead+whatagame');
for(const [week,sc,call] of [[22,[21,20],'champions'],[19,[14,7],'movingon'],[21,[10,17],'seasonends']]){
  const g=game({week,q:4,sc});g.s.finish(g.m);g.finish();g.poll();
  assert.equal(g.s.log.at(-1),'ballgame+'+call+'+goodnight');
  assert.equal(g.s.log.filter(line=>line.startsWith('ballgame')).length,1);
  g.m.gmlteam_score=[0,0];g.m.gmlquarter=1;g.poll();assert(g.s.final);
}
console.log('Situational calls, timing, network pacing, intro, mute and playoff checks passed');
for(const [network,q,score,online,expected] of [
  ['nflespn',4,[20,24],false,true],['nflnbc',5,[10,10],false,true],
  ['cbs',4,[7,10],false,false],['nflespn',3,[20,24],false,false],
  ['nflespn',4,[14,20],false,false],['nflespn',4,[13,10],false,false],
  ['nflespn',4,[14,17],true,false]]){
  const g=game({network,q,sc:score,online});
  g.w.RBBooth={has:n=>['nflespn','nflnbc'].includes(n),read:()=>new ArrayBuffer(1)};
  g.b.gmlstate=6;g.m.gmlteam_score=[score[0]+6,score[1]];g.poll();
  assert.equal(g.s.log.at(-1)==='localTD',expected);
}
console.log('Network calls, ordinary touchdowns, ties and online fallback passed');
{
 const g=game({down:2});
 const calls=[];
 for(let i=0;i<20;i++){
   g.b.gmlstate=0;g.poll();g.s.cur=g.s.next=null;
   g.b.gmlstate=7;g.poll();calls.push(g.s.log.at(-1));
   const count=g.s.log.length;
   g.m.gmlstate=3;g.b.gmlstate=6;g.poll();assert.equal(g.s.log.length,count);g.m.gmlstate=2;
 }
 for(let n=0;n<20;n+=4)assert.equal(new Set(calls.slice(n,n+4)).size,4);
 assert(calls.every((x,i)=>x!==calls[i-1]));
}
{
 const g=game({down:2});
 g.s.cur=g.s.next=null;g.w.RBBooth={mode:'Key plays'};
 const count=g.s.log.length;
 g.s.say('handsoff',1);assert.equal(g.s.log.length,count);
 g.s.say('tie',3);assert.equal(g.s.log.at(-1),'tie');
}
for(const mode of ['Broadcast','Recorded only','Key plays']){
 const g=game({down:2});let spoken='',stops=0;
 g.w.RBBooth={mode};g.s.cur=g.s.next=null;
 g.w.RBBroadcast40={next:()=>'Third down again.'};
 g.w.SpeechSynthesisUtterance=class{constructor(text){this.text=text;}};
 g.w.speechSynthesis={getVoices:()=>[{lang:'en-US'}],speak:u=>spoken=u.text,cancel:()=>stops++};
 g.advance(550);g.poll();g.poll();
 assert.equal(spoken,mode==='Broadcast'?'Third down again.':'');
 g.b.gmlstate=2;g.poll();assert.equal(stops,mode==='Broadcast'?1:0);
}
