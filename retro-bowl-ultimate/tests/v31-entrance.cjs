const fs=require('fs'),vm=require('vm'),assert=require('assert/strict');
const js=name=>fs.readFileSync(require.resolve('../game/js/'+name+'.js'),'utf8');
let action,skip,raf,watchdog,kicks=0,online=false,scene=0,removed=0;
const m={gmlteam:[{name:'Philadelphia',tla:'PHI'},{name:'Detroit',tla:'DET'}],gmlco_mode:1,
 gmlstage:3,gmlcol_shirt_away:[0,0,1],gmlweek:7};
const w={RBC27:{master:()=>m,online:()=>online,hook:(k,owner,fn)=>action=fn(()=>kicks++)},
 ds_map_find_value:(team,k)=>team?.[k],performance:{now:()=>0},
 requestAnimationFrame:f=>{raf=f;return 1;},cancelAnimationFrame(){},
 document:{body:{appendChild(){scene++}},createElement:type=>({
 style:{},append(screen,b){skip=b;},remove(){removed++;},addEventListener(){},
 getContext:()=>({fillText(){},fillRect(){},translate(){},save(){},restore(){},scale(){}})
 })}};
vm.runInNewContext(js('entrance'),{window:w,setTimeout:f=>watchdog=f,clearTimeout(){}});
assert.equal(w.RBTunnel.kit(m,0).shirt,'#ff0000');
action(m,m,1);action(m,m,1);assert.equal(scene,1);assert.equal(kicks,0);
raf(1);raf(3300);skip.onclick();watchdog();raf(7100);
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
