/* Patch 32: pre-snap play control. Uses the existing shareable formation
 * chooser and private receiver paths. One directed call and one hot route
 * per snap, independent
 * of the native Change Play game's limited allowance.
 * Offline only. Native Change Play continues to work. */
(function(root){
  'use strict';
  if(!root||!root.RBC27||root.RBC27PlayCall)return;
  var R=root.RBC27,DC=root.RBC27DefenseControls;
  if(!DC||!DC.lib)return;
  var lib=DC.lib,gml=lib.gml,list=lib.list;
  R.knobs('Gameplay', [{key:'playCaller',label:'Pre-snap directed plays and hot routes',toggle:true,on:true}]);
  R.feature({id:'playCaller',area:'gameplay',name:'Play control',default:true,online:'off'});
  var CALLS=['short','medium','long','run'];
  var LABELS={auto:'AUTO',short:'SHORT',medium:'MEDIUM',long:'DEEP',run:'RUN'};
  var ROUTES=[['route_streak','GO'],['route_quick_slant','SLANT'],['route_out2','OUT'],
    ['route_dig2','DIG'],['route_post','POST'],['route_hitch','HITCH']];
  var state={cont:null,key:'',call:'auto',locked:false,hotUsed:false,hotLabel:''};
  var menu='closed',selected=null,native=null;
  function controller(){return list(lib.ASSET_CONTROLLER)[0]||null;}
  function playKey(c){return [c.gmlquarter,c.gmlpossession,c.gmldown,c.gmlscrimmage,c.gmlyards,
    c.gmlteam_score&&Array.prototype.join.call(c.gmlteam_score,'-')].join('|');}
  function reset(c,key){
    state={cont:c,key:key||'',call:'auto',locked:false,hotUsed:false,hotLabel:''};
    menu='closed';selected=null;
  }
  function current(c){
    if(!c)return 'auto';
    var key=playKey(c);
    if(state.cont!==c||state.key!==key)reset(c,key);
    return state.call;
  }
  function offense(c){
    if(!c||R.online()||(R.bothHuman&&R.bothHuman()))return false;
    var down=Number(c.gmldown),m=R.master();
    return !(m&&m.gmlgamepractice)&&Number(c.gmlpossession)===Number(c.gmlhuman_team)&&
      (Number(c.gmlpossession)===0||Number(c.gmlpossession)===1)&&!Number(c.gmlkicking)&&down>=1&&down<=3;
  }
  function permitted(c){return offense(c)&&R.modifiers('control.audible').apply(true,{cont:c});}
  function preSnap(c){
    var b=lib.currentBall();
    return !!(c&&b&&!b.gmlis_dead&&[0,18].indexOf(Number(b.gmlstate))>=0&&
      Number(c.gmlstate)===2&&!c.gmlrunning_play);
  }
  // The native message backdrop also owns late-half kick choices on downs 1-3.
  function popupOpen(){return !!root.instance_exists(root.YYASSET_REF(0x4f));}
  // The kick dialog puts the wind arrow over the player nameplate.
  // Leave the scoreboard and wind visible. Resume the nameplate on dismissal.
  var drawPlayer=root.rb_hud_draw_player;
  if(typeof drawPlayer==='function')root.rb_hud_draw_player=function(){
    if(!R.online()&&popupOpen())return;
    return drawPlayer.apply(this,arguments);
  };
  function dismissControls(){
    menu='closed';selected=null;destroy();
  }
  // Remove the layer before the popup's first draw, without answering it.
  R.modifiers('message.choiceHandled').add('playCaller',function(handled){
    if(native&&!handled)dismissControls();
    return handled;
  });
  // A fresh scrimmage snap gets one directed call and one route adjustment.
  function canCall(c){return R.on('playCaller')&&permitted(c)&&preSnap(c)&&!popupOpen();}
  function clearInput(){try{if(typeof root.mouse_clear==='function')root.mouse_clear(1);}catch(_){}}
  R.modifiers('offense.call').add('playCaller',function(call,ctx){
    var c=ctx&&ctx.cont;
    if(!R.on('playCaller')||!offense(c))return call; // selection was authorized before native re-plan
    var mine=current(c);
    return mine==='auto'?call:mine;
  });
  function clockChoices(c){
    const left=60*Number(c.gmlminutes)+Number(c.gmlseconds);
    if(![2,4].includes(Number(c.gmlquarter))||!(left>0&&left<=120)||c.gmlcollege_overtime)return [];
    const choices=[{clock:'spike',label:'SPIKE'}];
    if(Number(c.gmlscrimmage)>-43)choices.unshift({clock:'knee',label:'KNEEL'});
    return choices;
  }
  function clockPlay(c,action){
    if(state.locked||!canCall(c)||!clockChoices(c).some(o=>o.clock===action))return false;
    const b=lib.currentBall(),men=list(lib.ASSET_OFFENSE);
    const qb=men.find(p=>p&&Number(p.gmlposition)===1&&p.gmloffense&&!p.gmldead);
    if(!qb||!b||![0,18].includes(Number(b.gmlstate))||!Number.isFinite(qb.x)||!Number.isFinite(qb.y))return false;
    if(action==='knee'&&(!root.RBC27Kneel||!root.gml_Script_s_receive_ball))return false;
    if(action==='spike'&&!root.gml_Script_s_throw_ball)return false;
    clearInput();menu='closed';
    b.gmlholder=qb.id;b.x=qb.x;b.y=qb.y;
    c.gmlplay_start=root.g_pBuiltIn.get_current_time();
    if(action==='spike'){
      // Native throw assigns the attempt. A dead incompletion cannot be picked up.
      root.gml_Script_s_throw_ball(b,c);
      b.gmlholder=-4;b.gmlstate=7;b.gmlxdead=c.gmlx_scrim??b.x;b.gmlvelocity=0;b.gmlheight=0;b.gmlzvel=0;
    }else{
      // Pull the backs tight behind the center before taking the knee.
      const dir=Number(c.gmldrivedir)===-1?-1:1;
      const backs=men.filter(p=>p&&p.gmloffense&&[2,3].includes(Number(p.gmlposition)));
      backs.slice(0,3).forEach((p,i)=>{
        p.x=qb.x-dir*(i===2?30:12);p.y=qb.y+[18,-18,0][i];
        p.speed=0;p.hspeed=0;p.vspeed=0;
      });
      c.gmlrunning_play=true;
      root.gml_Script_s_receive_ball(qb,c);
      root.RBC27Kneel.take(qb,c);
      root.RBC27Timeouts?.runoff(c,7);
    }
    const left=Math.max(1,c.gmlminutes*60+Number(c.gmlseconds)-(action==='knee'?2:1));
    c.gmlminutes=Math.floor(left/60);c.gmlseconds=left%60;
    destroy();return true;
  }
  function pick(c,call){
    current(c);
    if(!canCall(c)||state.locked||CALLS.indexOf(call)<0)return false;
    var before=c.rbOffensePlan,previous=state.call;
    var move=root.RBQuarterback?.choice(c);
    state.call=call;
    clearInput();
    try{
      root.gml_Script_s_set_up_play(c,c,true);
      if(!c.rbOffensePlan||c.rbOffensePlan===before||c.rbOffensePlan.call!==call){
        state.call=previous;return false;
      }
      if(move&&call!=='run')root.RBQuarterback.choose(c,move);
      state.cont=c;state.key=playKey(c);state.call=call;state.locked=true;
      menu='closed';selected=null;return true;
    }catch(e){state.call=previous;console.warn('[Play control] call failed',e);return false;}
  }
  function players(c){
    var plan=c&&c.rbOffensePlan;
    if(!plan||plan.call==='run')return [];
    return list(lib.ASSET_OFFENSE).filter(function(p){
      return p&&p.gmloffense&&!p.gmldead&&!p.gmlte_blocking&&!p.rbOffenseLeadBlock&&
        [3,4].indexOf(Number(p.gmlposition))>=0&&Number(p.rbOffenseFormationSerial)===Number(plan.serial)&&
        plan.routes&&plan.routes[Number(p.gmlinum)];
    }).sort(function(a,b){return Number(a.y)-Number(b.y);});
  }
  function targets(c){
    var n=0;
    return players(c).map(function(p){
      return {p:p,slot:Number(p.gmlinum),label:Number(p.gmlposition)===3?'TE':'WR '+(['TOP','MID','LOW'][n++]||n)};
    });
  }
  function hot(c,slot,route){
    current(c);
    if(!canCall(c)||state.hotUsed||ROUTES.every(function(r){return r[0]!==route;}))return false;
    var target=targets(c).find(function(t){return t.slot===Number(slot);});
    var engine=root.RBOffenseRework;
    if(!target||!engine||typeof engine.hotRoute!=='function')return false;
    clearInput();
    try{
      if(!engine.hotRoute(target.p,route,c))return false;
      state.hotUsed=true;
      state.hotLabel=target.label+' '+ROUTES.find(function(r){return r[0]===route;})[1];
      menu='closed';selected=null;return true;
    }catch(e){console.warn('[Play control] route failed',e);return false;}
  }
  function canHot(c){return !state.hotUsed&&players(c).length>0;}
  function destroy(){
    if(!native)return;
    try{if(gml('layer_exists')&&root.layer_exists(native.layer))root.layer_destroy(native.layer);}catch(_){}
    native=null;
  }
  function makeButton(layer,x,y,w,h,text,click){
    var id=root.instance_create_layer(x,y,layer,root.YYASSET_REF(lib.OBJ_BUTTON));
    if(id&&typeof id==='object'&&'value' in id)id=id.value;
    var b=root.GetWithArray(id)[0];
    if(!b)return null;
    b.image_xscale=w/Number(b.sprite_width||w);b.image_yscale=h/Number(b.sprite_height||h);
    b.gmltext=text;b.gmlgoto_room=0;b.gmlactive=true;
    b.gmlonClickAction=function(){var c=controller();if(canCall(c))click(c);};
    return b;
  }
  var GOLD=0x00D7FF,GRAY=0x808080;
  function colour(){return root.global&&root.global.gmlc_background||0x3b2850;}
  function build(c,key){
    var guiW=Number(root.display_get_gui_width());
    if(!(guiW>0)||!gml('instance_create_layer')||!gml('layer_create'))return;
    var layer=root.layer_create(-950,'RBC27PlayCall'),h=26,gap=4;
    var x0=lib.cornerX(),y=lib.cornerY(h),w=Math.min(92,Math.floor((guiW-x0-12-gap)/2));
    if(w<50){try{root.layer_destroy(layer);}catch(_){}return;}
    native={layer:layer,key:key,rects:[],buttons:[]};
    function add(x,by,width,height,label,action,kind){
      var b=makeButton(layer,x,by,width,height,label,action);
      if(!b)return;
      native.buttons.push({b:b,kind:kind});
      native.rects.push([x-6,by-7,x+width+6,by+height+7]);
    }
    if(menu==='closed'){
      add(x0,y,w,h,'CALL',function(){if(!state.locked)menu='calls';else if(root.RBQuarterback&&state.call!=='run')menu='qb';},'call');
      add(x0+w+gap,y,w,h,'HOT ROUTE',function(z){if(canHot(z))menu='targets';},'hot');
      return;
    }
    function grid(items,action){
      var rows=Math.ceil(items.length/2),rh=25;
      items.forEach(function(item,i){
        add(x0+(i%2)*(w+gap),y+h-rows*(rh+gap)+gap+Math.floor(i/2)*(rh+gap),
          w,rh,item.label,function(z){action(z,item);},'option');
      });
    }
    var back={label:'BACK',back:true};
    if(menu==='qb'){
      grid(['PUMP','POCKET','ROLL UP','ROLL DOWN'].map(label=>({label})).concat(back),function(z,item){
        if(!item.back)root.RBQuarterback.choose(z,item.label);
        menu='closed';clearInput();
      });
    }else if(menu==='calls'){
      const moves=root.RBQuarterback&&c.rbOffensePlan&&c.rbOffensePlan.call!=='run'?[{label:'QB MOVES',qb:true}]:[];
      grid(CALLS.map(function(a){return {label:LABELS[a],call:a};}).concat(moves,clockChoices(c),[back]),function(z,item){
        if(item.qb)menu='qb';else if(item.back)menu='closed';else if(item.clock)clockPlay(z,item.clock);else pick(z,item.call);
      });
    }else if(menu==='targets'){
      grid(targets(c).concat([back]),function(z,item){
        if(item.back){menu='closed';return;}
        selected=item.slot;menu='routes';
      });
    }else if(menu==='routes'){
      grid(ROUTES.map(function(r){return {label:r[1],route:r[0]};}).concat([back]),function(z,item){
        if(item.back){menu='targets';selected=null;}else hot(z,selected,item.route);
      });
    }
  }
  function sync(c){
    if(!offense(c)||!preSnap(c)){
      reset(c,'');destroy();return;
    }
    current(c);
    if(!canCall(c)){dismissControls();return;}
    if((menu==='calls'&&state.locked)||((menu==='targets'||menu==='routes')&&!canHot(c))){
      menu='closed';selected=null;
    }
    var plan=c.rbOffensePlan,key=[menu,selected,clockChoices(c).length,root.display_get_gui_width(),plan&&plan.serial,targets(c).map(function(t){return t.slot;}).join(',')].join('|');
    // Room changes can destroy the buttons but retain the named layer.
    if(native&&((menu==='closed'&&native.buttons.length!==2)||!native.buttons.length||native.buttons.some(e=>!e.b||e.b.visible===false||
      (e.b.id!=null&&typeof root.instance_exists==='function'&&!root.instance_exists(e.b.id)))))destroy();
    if(native&&(!gml('layer_exists')||!root.layer_exists(native.layer)||native.key!==key))destroy();
    if(!native){build(c,key);if(!native)return;}
    native.buttons.forEach(function(e){
      if(e.kind==='call'){
        e.b.gmltext=state.locked?LABELS[state.call]+'\r\nLOCKED':'CALL\r\n1 / SNAP';
        const move=root.RBQuarterback?.choice(c);
        if(move&&move!=='POCKET')e.b.gmltext=move+'\r\nARMED';
        e.b.gmlcolour=state.locked?GRAY:colour();
      }else if(e.kind==='hot'){
        e.b.gmltext=state.hotUsed?state.hotLabel:'HOT\r\nROUTE';
        e.b.gmlcolour=state.hotUsed?GOLD:canHot(c)?colour():GRAY;
      }else e.b.gmlcolour=colour();
    });
  }
  function pointerOnButtons(){
    if(!native||!gml('device_mouse_x_to_gui')||!gml('device_mouse_y_to_gui'))return false;
    var x=Number(root.device_mouse_x_to_gui(0)),y=Number(root.device_mouse_y_to_gui(0));
    return native.rects.some(function(r){return x>=r[0]&&x<=r[2]&&y>=r[1]&&y<=r[3];});
  }
  // Block only the football's snap/aim touch when the pointer is on our
  // native buttons; the menu button itself still receives the same tap.
  R.hook('s_is_touch_allowed','playCaller',function(old){
    return function(inst,other){
      if(native&&!popupOpen()&&inst===lib.currentBall()&&preSnap(controller())&&pointerOnButtons())return false;
      return old.apply(this,arguments);
    };
  });
  DC.onFrame(function(c){try{sync(c);}catch(e){destroy();menu='closed';}});
  root.RBC27PlayCall={
    calls:CALLS.slice(),current:function(){return current(controller());},
    locked:function(){return state.locked;},pick:function(call){return pick(controller(),call);},
    canCall:function(){return canCall(controller());},targets:function(){return targets(controller()).map(function(t){return {label:t.label,slot:t.slot};});},
    hotRoute:function(slot,route){return hot(controller(),slot,route);},
    pointerOnButtons:pointerOnButtons
  };
})(typeof window!=='undefined'?window:null);
