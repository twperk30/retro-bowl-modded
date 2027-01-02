/* Optional device-local sound pack. No calls are written to career slots. */
(function(w){
'use strict';
const networks={nflespn:'NFL ESPN',nflnbc:'NFL NBC',nflfox:'NFL FOX',cbs:'CBS',nfltnf:'NFL TNF',nflnetflix:'NFL Netflix',espn:'ESPN',abc:'ABC',fox:'FOX',nbc:'NBC',cfp:'CFP'};
const key='rbu-local-calls-v1';
let bank={},revision=0;
const modes=['Broadcast','Recorded only','Key plays'];
let mode='Broadcast';
try{
  const saved=w.localStorage.getItem('rbu.boothMode');
  if(modes.includes(saved))mode=saved;
}catch(_){}
function validate(pack){
  if(pack?.format!=='rbu-calls-v1'||!pack.clips||!Object.keys(pack.clips).length)throw Error('Select a Gameday calls pack.');
  const next={};
  for(const [id,value] of Object.entries(pack.clips)){
    if(!Object.hasOwn(networks,id)||typeof value!=='string'||!value.length||value.length>160000||
       !/^[A-Za-z0-9+/]+={0,2}$/.test(value))throw Error('Invalid sound pack.');
    next[id]=value;
  }
  return next;
}
try{bank=validate(JSON.parse(w.localStorage.getItem(key)));}catch(_){}
function bytes(data){return Uint8Array.from(w.atob(data),x=>x.charCodeAt(0)).buffer;}
function save(clips){
  const next={...bank,...clips};
  w.localStorage.setItem(key,JSON.stringify({format:'rbu-calls-v1',clips:next}));
  bank=next;revision++;
}
function open(){
  const d=w.document,dialog=d.createElement('dialog');
  dialog.style.cssText='width:min(430px,90vw);max-height:85dvh;overflow:auto;box-sizing:border-box;background:#142137;color:white;border:2px solid #ffce60;font:15px system-ui;padding:14px';
  dialog.innerHTML='<style>#voice-desk button,#voice-desk select,#voice-desk input{font:inherit;padding:8px;min-height:42px;box-sizing:border-box;max-width:100%;margin:3px;background:#253e5b;color:white;border:1px solid #8196ac}#voice-desk button{touch-action:manipulation}</style>'+
    '<button style="float:right">Close</button><b style="color:#ffce60">BROADCAST CALLS</b><p role="status"></p>'+
    '<label>Import calls pack <input type="file" accept=".json,application/json"></label><hr>'+
    '<label>Network <select></select></label><button>Listen</button><button>Remove</button><br>'+
    '<label>Custom touchdown clip <input type="file" accept="audio/*"></label><br>'+
    '<label>Start (sec) <input type="number" min="0" step=".1" value="0" style="width:68px"></label>'+
    '<label>Length <input type="number" min=".3" max="5" step=".1" value="3" style="width:64px"></label>'+
    '<button>Preview</button><button>Save clip</button>';
  dialog.id='voice-desk';
  const [close,listen,remove,preview,store]=dialog.querySelectorAll('button');
  const [pack,file,offset,length]=dialog.querySelectorAll('input');
  const select=dialog.querySelector('select'),status=dialog.querySelector('p');
  const field=d.createElement('label'),choice=d.createElement('select'),hint=d.createElement('p');
  choice.setAttribute('aria-label','Commentary style');
  modes.forEach(name=>choice.add(new w.Option(name,name)));
  choice.value=mode;
  field.style.cssText='display:flex;align-items:center;justify-content:space-between;clear:both;padding-top:8px;border-top:1px solid #38526f';
  field.append('Commentary ',choice);
  status.before(field,hint);
  function explain(){
    hint.style.cssText='color:#a7e6ef;margin:5px 0 12px;font-size:14px';
    hint.textContent=mode==='Key plays'?'Scores, takeaways and major calls. Less chatter between plays.':
      mode==='Recorded only'?'Play-by-play without spoken stat updates.':'Recorded calls plus live analysis when an English device voice is available.';
  }
  explain();
  choice.onchange=()=>{
    mode=choice.value;explain();
    try{w.localStorage.setItem('rbu.boothMode',mode);}catch(_){hint.textContent+=' Saved for this session only.';}
  };
  Object.entries(networks).forEach(([id,name])=>select.add(new w.Option(name,id)));
  let audio,source;
  function stop(){if(source){source.stop();source=null;}}
  function report(){
    const names=Object.keys(bank).map(id=>networks[id]).join(', ');
    status.textContent=names?'Saved on this device • '+names:'Add an optional call for late go-ahead touchdowns.';
  }
  function action(fn){
    return async()=>{
      try{
        stop();
        audio??=new (w.AudioContext||w.webkitAudioContext)();
        await audio.resume();
        await fn();
      }catch(e){status.textContent=e.message||'Could not read this clip.';}
    };
  }
  function play(buffer,start,duration){
    source=audio.createBufferSource();source.buffer=buffer;source.connect(audio.destination);
    source.start(0,start,duration);
  }
  pack.onchange=action(async()=>{
    const f=pack.files[0];if(!f)return;
    if(f.size>1600000)throw Error('Pack is too large.');
    const clips=validate(JSON.parse(await f.text()));
    for(const data of Object.values(clips)){
      const b=await audio.decodeAudioData(bytes(data));
      if(b.duration>5.1)throw Error('A call exceeds five seconds.');
    }
    if(!dialog.open)return;
    save(clips);select.value=Object.keys(clips)[0];report();
  });
  listen.onclick=action(async()=>{
    const data=bank[select.value];if(!data)throw Error('No clip for this network.');
    const b=await audio.decodeAudioData(bytes(data));play(b,0,b.duration);
  });
  remove.onclick=()=>{
    const next={...bank};delete next[select.value];
    try{w.localStorage.setItem(key,JSON.stringify({format:'rbu-calls-v1',clips:next}));
      bank=next;revision++;stop();report();}catch(_){status.textContent='Storage unavailable.';}
  };
  async function trim(write){
    const f=file.files[0],id=select.value;
    if(!f||f.size>5000000)throw Error('Choose an audio file under 5 MB.');
    const b=await audio.decodeAudioData(await f.arrayBuffer());
    const start=Number(offset.value),len=Math.min(Number(length.value),b.duration-start);
    if(!(start>=0&&len>=.3&&len<=5))throw Error('Select 0.3 to 5 seconds inside the recording.');
    if(!write)return play(b,start,len);
    const rate=11025,n=Math.floor(len*rate),buffer=new ArrayBuffer(44+n*2),v=new DataView(buffer);
    const word=(i,s)=>[...s].forEach((a,j)=>v.setUint8(i+j,a.charCodeAt(0)));
    const int=(i,num)=>v.setUint32(i,num,true),short=(i,num)=>v.setInt16(i,num,true);
    word(0,'RIFF');int(4,36+2*n);word(8,'WAVEfmt ');int(16,16);short(20,1);short(22,1);
    int(24,rate);int(28,rate*2);short(32,2);short(34,16);word(36,'data');int(40,2*n);
    const samples=b.getChannelData(0);
    for(let i=0;i<n;i++){
      const x=samples[Math.floor((start+i/rate)*b.sampleRate)];
      short(44+i*2,Math.max(-1,Math.min(1,x))*32767*Math.min(1,i/140,(n-i)/210));
    }
    if(!dialog.open)return;
    let binary='';
    for(const byte of new Uint8Array(buffer))binary+=String.fromCharCode(byte);
    save({[id]:w.btoa(binary)});report();
  }
  preview.onclick=action(()=>trim(false));store.onclick=action(()=>trim(true));
  close.onclick=()=>dialog.close();
  dialog.onclose=()=>{stop();audio?.close();dialog.remove();};
  report();d.body.append(dialog);dialog.showModal();
}
w.RBBooth={open,get mode(){return mode;},get revision(){return revision;},has:id=>!!bank[id],read:id=>bytes(bank[id])};
})(window);
