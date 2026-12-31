// Run with node game/tests/play-control.test.cjs (mocked native engine).
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const js=path.join(__dirname,'../js');
const read=n=>fs.readFileSync(path.join(js,n),'utf8');
const offenseCode=read('p62e4dfed611113d59c712400cd3511cadb549b48b0ad0228bf39ee8303b9ba54.js');
const callerCode=read('peb1e43517bf461a65bfdd47d23f0a7e7ef9996f2788558fdbaf73c477b413d47.js');
const careerCode=read('p6a43e3911f8509d1fd90433c1816063df6e14acbfa738ae958f5acc4163b00b7.js');
function fixture(level,dir){
 const c={gmldown:2,gmlpossession:0,gmlhuman_team:0,gmlkicking:0,gmlquarter:1,gmlscrimmage:25,
 gmlyards:8,gmlstate:2,gmldrivedir:dir,gmlx_scrim:1300,gmlteam_score:[0,0],
 rbOffensePlan:{serial:1,call:'auto',routes:{8:'route_hitch',9:'route_out1',10:'route_dig1',11:'route_post'}}};
 const ball={gmlstate:0,gmlis_dead:false};
 const wrs=[8,9,10,11].map((slot,i)=>({id:100+slot,gmlposition:slot===8?3:4,gmlinum:slot,
 gmloffense:true,rbOffenseFormationSerial:1,x:1300-dir*20,y:175+i*75,gmlmy_route:100+i,gmlmy_route_name:c.rbOffensePlan.routes[slot]}));
 const paths=new Map(wrs.map(p=>[p.gmlmy_route,[[0,0,100],[100,0,100]]]));
 const mods=new Map(),hooks={},frames=[],buttons=new Map(),layers=new Set(),deleted=[];
 let next=200,layer=700,button=900,mouse={x:0,y:0},allowed=true,online=false,both=false,failed=false,clears=0,audibles=0;
 const master={gmlco_mode:level==='college',gmlgamepractice:0};
 function modifier(name){if(!mods.has(name)){const f=new Map();mods.set(name,{add:(id,fn)=>f.set(id,fn),apply:(v,ctx)=>{for(const fn of f.values()){const a=fn(v,ctx);if(a!==undefined)v=a;}return v;}});}return mods.get(name);}
 modifier('control.audible').add('guard',v=>v&&allowed);
 const R={knobs(){},feature(){},online:()=>online,bothHuman:()=>both,on:()=>true,master:()=>master,controller:()=>c,modifiers:modifier,
 hook:(n,id,wrapper)=>{const old=hooks[n]||(()=>true);hooks[n]=wrapper(old);}};
 const list=n=>n===0x69?[c]:n===0x6c?wrs:[];
 const w={RBC27:R,RBDefense:{ball:()=>ball,hideRouteAndUpdateDirection(){}},
 RBC27DefenseControls:{onFrame:f=>frames.push(f),lib:{gml:n=>typeof w[n]==='function'?w[n]:null,list,ASSET_CONTROLLER:0x69,ASSET_OFFENSE:0x6c,
 OBJ_BUTTON:0x14,currentBall:()=>ball,cornerX:()=>24,cornerY:h=>216-h}},
 YYASSET_REF:n=>n,GetWithArray:n=>buttons.has(n)?[buttons.get(n)]:list(n),
 path_add:()=>{paths.set(next,[]);return next++;},path_exists:id=>paths.has(id),path_add_point:(id,x,y,s)=>{if(failed)throw Error('allocation failed');paths.get(id).push([x,y,s]);},
 path_delete:id=>{deleted.push(id);paths.delete(id);},path_get_number:id=>paths.get(id)?.length||0,
 path_get_point_x:(id,i)=>paths.get(id)[i][0],path_get_point_y:(id,i)=>paths.get(id)[i][1],path_get_point_speed:(id,i)=>paths.get(id)[i][2],path_change_point:(id,i,x,y,s)=>{paths.get(id)[i]=[x,y,s];},path_set_kind(){},path_set_closed(){},
 gml_Script_s_count_audibles:()=>audibles,gml_Script_s_update_audibles:(c,o,n)=>{audibles+=n;},
 gml_Script_s_set_up_play:()=>{const call=modifier('offense.call').apply('auto',{cont:c});c.rbOffensePlan={...c.rbOffensePlan,serial:c.rbOffensePlan.serial+1,call};wrs.forEach(p=>p.rbOffenseFormationSerial=c.rbOffensePlan.serial);},
 mouse_clear:()=>{clears++;},global:{gmlc_background:0x442222},
 display_get_gui_width:()=>480,layer_create:()=>{layers.add(layer);return layer++;},layer_exists:l=>layers.has(l),
 layer_destroy:l=>{layers.delete(l);for(const [id,b] of buttons)if(b.layer===l)buttons.delete(id);},
 instance_create_layer:(x,y,l)=>{buttons.set(button,{x,y,layer:l,sprite_width:50,sprite_height:25});return button++;},
 device_mouse_x_to_gui:()=>mouse.x,device_mouse_y_to_gui:()=>mouse.y};
 const ctx={window:w,console:{info(){},warn(){}}};
 vm.runInNewContext(offenseCode,ctx);vm.runInNewContext(callerCode,ctx);
 return {w,c,ball,wrs,paths,deleted,buttons,frames,hooks,master,mouse,
 api:w.RBC27PlayCall,engine:w.RBOffenseRework,
 setOnline:v=>online=v,setAllowed:v=>allowed=v,setBoth:v=>both=v,setFailed:v=>failed=v,
 audibles:()=>audibles,clears:()=>clears,frame:()=>frames.forEach(f=>f(c))};
}
for(const level of ['college','NFL'])for(const dir of [1,-1]){
 const x=fixture(level,dir),{c,ball,wrs,api,engine,paths,deleted}=x;
 assert.ok(api.canCall());
 x.frame();const callButton=[...x.buttons.values()].find(b=>b.gmltext.startsWith('CALL'));
 assert.ok(callButton);assert.equal(callButton.gmlgoto_room,0);
 x.mouse.x=callButton.x+5;x.mouse.y=callButton.y+5;
 assert.equal(x.hooks.s_is_touch_allowed(ball,{}),false);
 assert.equal(x.hooks.s_is_touch_allowed(callButton,{}),true);
 callButton.gmlonClickAction();x.frame();
 const short=[...x.buttons.values()].find(b=>b.gmltext==='SHORT');
 assert.ok(short);short.gmlonClickAction();x.frame();
 assert.equal(c.rbOffensePlan.call,'short');assert.equal(x.audibles(),0);assert.equal(api.locked(),true);
 assert.equal(api.pick('long'),false);
 const p=wrs[1],otherPath=wrs[2].gmlmy_route,old=p.gmlmy_route,serial=c.rbOffensePlan.serial;
 x.setFailed(true);assert.equal(api.hotRoute(p.gmlinum,'route_post'),false);assert.equal(p.gmlmy_route,old);assert.ok(paths.has(old));assert.equal(x.audibles(),0);
 x.setFailed(false);const hot=[...x.buttons.values()].find(b=>b.gmltext.startsWith('HOT'));
 assert.ok(hot);hot.gmlonClickAction();x.frame();
 const wr=[...x.buttons.values()].find(b=>b.gmltext==='WR TOP');assert.ok(wr);wr.gmlonClickAction();x.frame();
 const post=[...x.buttons.values()].find(b=>b.gmltext==='POST');assert.ok(post);post.gmlonClickAction();x.frame();
 assert.equal(p.gmlmy_route_name,'route_post');assert.equal(c.rbOffensePlan.routes[p.gmlinum],'route_post');
 assert.equal(c.rbOffensePlan.serial,serial);assert.equal(wrs[2].gmlmy_route,otherPath);
 assert.ok(deleted.includes(old));assert.equal(paths.has(old),false);assert.equal(x.audibles(),0);
 const pts=paths.get(p.gmlmy_route);assert.ok(pts.length>=2);
 assert.ok(pts.slice(1).every(([dx,dy])=>dx*dir>0&&p.y+(p.y>300?-dy:dy)>=152&&p.y+(p.y>300?-dy:dy)<=448));
 assert.equal(api.hotRoute(wrs[2].gmlinum,'route_streak'),false);
 ball.gmlstate=2;x.frame();assert.equal(x.buttons.size,0);assert.equal(api.canCall(),false);
 ball.gmlstate=0;c.gmldown=3;c.gmlscrimmage=30;x.frame();assert.equal(api.locked(),false);
 x.setAllowed(false);assert.equal(api.canCall(),false);assert.equal(engine.hotRoute(p,'route_hitch',c),false);
 x.setAllowed(true);x.setOnline(true);assert.equal(api.canCall(),false);assert.equal(engine.hotRoute(p,'route_hitch',c),false);
 x.setOnline(false);x.setBoth(true);assert.equal(api.canCall(),false);x.setBoth(false);
 c.gmlpossession=1;assert.equal(api.canCall(),false);c.gmlpossession=0;
 x.master.gmlgamepractice=1;assert.equal(api.canCall(),false);x.master.gmlgamepractice=0;
 c.rbOffensePlan.call='run';assert.equal(engine.hotRoute(p,'route_hitch',c),false);
 assert.ok(api.pick('run'));assert.equal(x.audibles(),0);assert.equal(api.canCall(),true);assert.equal(api.pick('short'),false);
 c.gmldown=4;x.frame();assert.equal(x.buttons.size,0);assert.equal(api.canCall(),false);assert.equal(api.pick('short'),false);
 c.gmldown=1;c.gmlscrimmage=35;c.gmlquarter=2;x.frame();assert.ok(api.canCall());assert.ok(x.buttons.size>0);assert.ok(api.pick('short'));
 console.log(level+' '+dir+': play call, per-snap allowance, fourth-down priority, native button, private hot path, rollback, phase/side/online guards passed');
}
// Run the exact career permission function against live lineup stubs, not
// a separately reimplemented rule.
const start=careerCode.indexOf('  function canAudible(){'),end=careerCode.indexOf('\n  RBC27.modifiers(\'control.audible\')',start);
assert.ok(start>=0&&end>start);
let role='QB',career=true,pro=false,practice=false,hs=false,owned=true,position=1,side=0,tagged=false;
const c={gmlpossession:0,gmlhuman_team:0};
const sandbox={root:{RBC27Journey:{proMatch:()=>pro},YYASSET_REF:n=>n,GetWithArray:()=>[{gmloffense:true,gmlposition:position,gmlpmap:1}]},
 RBC27:{controller:()=>c},C:{exists:()=>true,get:()=>tagged?1:null},careerMatch:()=>career,practice:()=>practice,hsGame:()=>hs,position:()=>role,mine:()=>owned};
vm.runInNewContext(careerCode.slice(start,end)+'\nthis.allowed=canAudible;',sandbox);
assert.equal(sandbox.allowed(),true);role='WR';assert.equal(sandbox.allowed(),false);role='QB';owned=false;assert.equal(sandbox.allowed(),false);
career=false;pro=true;tagged=true;role=null;assert.equal(sandbox.allowed(),true);position=4;assert.equal(sandbox.allowed(),false);
position=1;practice=true;assert.equal(sandbox.allowed(),false);practice=false;hs=true;assert.equal(sandbox.allowed(),false);
hs=false;c.gmlpossession=1;assert.equal(sandbox.allowed(),false);pro=false;assert.equal(sandbox.allowed(),true);
console.log('QB career permission: active college/pro QB, reserves, other positions and defense passed');
