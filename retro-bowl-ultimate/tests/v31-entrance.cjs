const fs=require('fs'),vm=require('vm'),assert=require('assert/strict');
const js=name=>fs.readFileSync(require.resolve('../game/js/'+name+'.js'),'utf8');
let box,canvas,action,skip,raf,watchdog,kicks=0,online=false,scene=0,removed=0;
const m={gmlteam:[{name:'Philadelphia',tla:'PHI'},{name:'Detroit',tla:'DET'}],gmlco_mode:1,
 gmlstage:3,gmlcol_shirt_away:[0,0,1],gmlweek:7};
const w={RBC27:{master:()=>m,online:()=>online,hook:(k,owner,fn)=>action=fn(()=>kicks++)},
 ds_map_find_value:(team,k)=>team?.[k],performance:{now:()=>0},
 requestAnimationFrame:f=>{raf=f;return 1;},cancelAnimationFrame(){},
 document:{body:{appendChild(){scene++}},createElement:type=>({
 style:{},append(screen,b){box=this;canvas=screen;skip=b;},remove(){removed++;},addEventListener(){},
 getContext:()=>({fillText(){},fillRect(){},translate(){},save(){},restore(){},scale(){}})
 })}};
vm.runInNewContext(js('entrance'),{window:w,setTimeout:f=>watchdog=f,clearTimeout(){}});
assert.equal(w.RBTunnel.kit(m,0).shirt,'#ff0000');
action(m,m,1);action(m,m,1);assert.equal(scene,1);assert.equal(kicks,0);
const html=fs.readFileSync(require.resolve('../game/index.html'),'utf8');
w.RBC27Display=vm.runInNewContext('var W=480,H=270;'+html.slice(html.indexOf('function fit(vw'),html.indexOf('function backdrop()'))+';({fit})');
for(const [time,vw,vh,width,height] of [[1,844,390,584,270],[500,1024,768,480,360],[3300,1280,720,480,270]]){
 box.clientWidth=vw;box.clientHeight=vh;raf(time);
 assert.deepEqual([canvas.width,canvas.height],[width,height]);
 assert.equal(kicks,0);
}
assert.equal(skip.className,'rbc-ui-btn');
skip.onclick();watchdog();raf(7100);
assert.equal(kicks,1);assert.equal(removed,1);
assert(w.RBTunnel.show(m,7,()=>kicks++));raf(7100);watchdog();assert.equal(kicks,2);
online=true;action(m,m,1);assert.equal(scene,2);assert.equal(kicks,3);
online=false;m.gmlgamepractice=1;assert(!w.RBTunnel.show(m,1,()=>kicks++));
m.gmlgamepractice=0;m.gmlsim_action=true;assert(!w.RBTunnel.show(m,1,()=>kicks++));
m.gmlsim_action=false;w.matchMedia=()=>({matches:true});assert(!w.RBTunnel.show(m,1,()=>kicks++));
w.localStorage={getItem:()=>JSON.stringify({format:'rbu-calls-v1',clips:{nflespn:'YWJj'}})};
w.atob=atob;
vm.runInNewContext(js('booth'),{window:w});
assert(w.RBBooth.has('nflespn'));assert(!w.RBBooth.has('nflnbc'));
assert.equal(Buffer.from(w.RBBooth.read('nflespn')).toString(),'abc');
console.log('College/NFL tunnel, uniforms, skip, timeout, isolation and device-local pack passed');

const g=w.global={gmlc_background:123,gmlc_shadow:456,gmlc_buttons:789};
const normal={gmlactive:1,gmlcolour:123,gmlcolour_text:0};
const draw=b=>[b.gmlcolour,b.gmlcolour_text,g.gmlc_shadow];
const obj={pName:'obj_button',DrawGUI:draw},swatch={pName:'obj_button_color',DrawGUI:draw};
const bad={pName:'obj_button_9s',DrawGUI(){throw Error('draw failed')}};
w.JSON_game={GMObjects:[obj,swatch,bad]};
vm.runInNewContext(js('button-theme'),{window:w});
assert.deepEqual(obj.DrawGUI(normal),[0x632c18,0xffffff,0]);
assert.deepEqual(obj.DrawGUI({...normal,gmlcolour:99}),[99,0,0]);
assert.deepEqual(obj.DrawGUI({...normal,gmlactive:0}),[123,0,456]);
assert.throws(()=>bad.DrawGUI(normal),/draw failed/);
assert.deepEqual(swatch.DrawGUI(normal),[123,0,456]);
console.log('Responsive entrance and native button tint isolation passed');
