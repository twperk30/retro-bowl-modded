/* RBC27 touch stick for YOUR ball carrier: run any direction, like a
 * controller's left stick and like the touch defense controls.
 *
 * Owner of how a touch (or mouse) player steers the ball carrier on offense,
 * offline and online. Player setting: DRAG TO RUN on the GAMEPLAY options
 * page (menus/settings.js, key rb_set_touch_stick, off until switched on).
 *
 * Why: on a controller the left stick points the carrier anywhere (native
 * s_get_destination, ball states 5/9). On touch the engine resets the
 * carrier's heading to straight downfield every frame (obj_player Step:
 * jdir = 0/180 by facing) and only reads released swipes
 * (s_update_manual_gestures): up/down juke, forward dive (or truck), back
 * stutter step. So touch players can't cut, cut back or head for the
 * sideline.
 *
 * Control (same model as defense-touch.js):
 *  - Drag: he runs the way you drag, from the first few pixels, at full
 *    speed. Invisible floating stick: the centre trails the finger at
 *    FLOAT_RADIUS, so a cut back is a short drag the other way.
 *  - Lift: he keeps running the last way you pointed. A new carry starts on
 *    today's straight auto-run until you drag.
 *  - Quick flick (lifted within FLICK_MS): the native move still fires
 *    (juke / dive or truck / stutter) and his heading is left as it was.
 *  - Double tap: dive (a truck when a defender is right in front,
 *    trucking.js), the same as defense's double-tap dive.
 *  - Lifting after a longer drag fires no move (the native release swipe is
 *    swallowed).
 *
 * Online (Head to Head), each player's own setting decides how THEIR touch
 * works (feature online 'both'):
 *  - Host on offense: the host's own finger, read here as offline.
 *  - Guest on offense: the guest's device runs the same stick on its own
 *    pointer (guestPointer, called by online/head2head-gameplay.js) and sends
 *    the result: 'runner-steer' (heading), 'runner-flick' only for quick
 *    flicks, 'runner-dive' for a double tap. The host applies them to the
 *    guest's carrier here (remoteSteer / remoteDive). The rules stay in this
 *    file; the online file only carries the messages.
 *
 * Offline the pointer is read the way RBDefense does (GameMaker mouse +
 * screenPointer: GUI position in room-sized pixels, so the moving camera
 * can't bend a drag). Not with a gamepad.
 *
 * Returns and IJKL (on; debug switch runControls kept as an off-switch; offline only):
 *  - Kick and punt returns: once YOUR returner has the ball, a live return
 *    is the same carry as a scrimmage run (ball held, state 2, kicking 0,
 *    your possession) except that down stays 99, so s_is_kickoff(.., true)
 *    still says kickoff, and a punt has cont.rbLivePunt. With the toggle on
 *    those two no longer stop the steering, so DRAG TO RUN works on returns.
 *    Before the catch (kicking 3, ball in the air) nothing changes.
 *  - IJKL: hold to point the carrier that way (two keys = diagonal), on any
 *    carry including returns. Let go and the native auto-run takes over
 *    again. Works without the DRAG TO RUN setting and alongside the native
 *    arrows/WASD (juke, dive, stutter; punt.js steers punt returns with
 *    them). J also jumps on defense (defense-touch.js). On offense the
 *    same keys can start and steer a player-controlled route.
 */
(function (root) {
  'use strict';
  if (!root || !root.RBC27 || root.__rbc27OffenseTouch) return;
  root.__rbc27OffenseTouch = true;

  var OWNER = 'gameplay/offense-touch';
  var SHIPPED = {steerMax: 1};
  root.RBC27.knobs('Your offense', [
    {key: 'steerMax', label: 'Drag to run: speed (1 = same as a controller stick)', min: 0.5, max: 1, step: 0.05, base: SHIPPED.steerMax, plain: true, fixed: true}
  ]);
  root.RBC27.feature({id: 'touchStick', area: 'gameplay', name: 'Drag to run (touch steering for the ball carrier)',
    online: 'both', setting: 'touchStick', tuning: SHIPPED});
  root.RBC27.knobs('Your offense', [
    {key: 'runControls', label: 'Drag to run on kick/punt returns + IJKL keys', toggle: true, on: true, fixed: true}
  ]);
  root.RBC27.feature({id: 'runControls', area: 'gameplay', name: 'Drag to run on returns + IJKL steering',
    default: true, online: 'off'});
  var KEY = {I: 73, J: 74, K: 75, L: 76};

  // Room-sized screen pixels, as on defense.
  var DEAD = 6;           // defense's swipeMinPixels
  var FLOAT_RADIUS = 36;  // defense's floating stick
  var FLICK_MS = 160;     // lifted sooner than this: a native swipe
  var TAP_PX = 12;        // moved less than this: a tap
  var DOUBLE_TAP_MS = 320;
  var SWALLOW_MS = 120;

  var stats = {keySteers: 0, steers: 0, flicks: 0, swallowed: 0, dives: 0, remoteSteers: 0, remoteDives: 0};

  function value(k) { var v = Number(root.RBC27.value('touchStick', k)); return Number.isFinite(v) ? v : SHIPPED[k]; }
  function now() {
    try { return root.g_pBuiltIn.get_current_time(); } catch (_) { return Date.now(); }
  }

  // ---- The stick: one finger in, a heading and moves out. Used for the
  // local finger (offline and online host) and on the online guest's device.
  // feed(down, x, y, t) returns null, or on the lift {kind: 'tap' | 'dive' |
  // 'flick' | 'drag'}. heading: degrees, 'stop', or null (straight run).
  function makeStick() {
    var s = {press: null, heading: null, lastTapUp: 0};
    s.newCarry = function () {
      s.heading = null;
      if (s.press) s.press.carry = false; // a finger already down doesn't steer the new carrier
    };
    s.feed = function (isDown, x, y, t) {
      if (isDown && !s.press)
        s.press = {t0: t, ax: x, ay: y, sx: x, sy: y, moved: 0, heading: s.heading, steered: false, carry: true};
      var p = s.press;
      if (!p) return null;
      if (isDown) {
        p.moved = Math.max(p.moved, Math.hypot(x - p.sx, y - p.sy));
        var dx = x - p.ax, dy = y - p.ay, d = Math.hypot(dx, dy);
        if (d > FLOAT_RADIUS) { p.ax = x - dx / d * FLOAT_RADIUS; p.ay = y - dy / d * FLOAT_RADIUS; }
        if (d >= DEAD && p.carry) {
          if (!p.steered) stats.steers++;
          p.steered = true;
          s.heading = root.point_direction(0, 0, dx, dy); // screen y is down, as in the room
        }
        return null;
      }
      s.press = null;
      if (!p.carry) return null;
      var quick = t - p.t0 < FLICK_MS;
      if (p.moved < TAP_PX && quick) {
        if (t - s.lastTapUp < DOUBLE_TAP_MS) { s.lastTapUp = 0; stats.dives++; return {kind: 'dive'}; }
        s.lastTapUp = t;
        return {kind: 'tap'};
      }
      if (quick) {
        s.heading = p.heading; // a flick is a move, not a new direction
        stats.flicks++;
        return {kind: 'flick', dx: x - p.sx, dy: y - p.sy};
      }
      return {kind: 'drag'};
    };
    return s;
  }

  function ball() {
    try { var id = root.global && root.global.gmlmaster_ball; return id != null && id !== -4 ? root.GetWithArray(id)[0] : null; }
    catch (_) { return null; }
  }
  function gamepad() { try { return !!(root.global && root.global.gmlgamepad); } catch (_) { return false; } }
  // DRAG TO RUN is a setting, but a career RB, WR or TE already moves by
  // dragging before the catch, so his carry always steers that way too. With
  // the native swipes, letting go of a forward drag made him dive.
  function enabled(p, c) {
    return !gamepad() && (root.RBC27.on('touchStick') || !!(p && c && receiver(p, c)));
  }
  function onlineHost() { return root.RBC27.onlineHost(); }
  function pointer() {
    var mx = root.g_pBuiltIn.get_mouse_x(), my = root.g_pBuiltIn.get_mouse_y();
    var d = root.RBDefense;
    return d && typeof d.screenPointer === 'function' ? d.screenPointer(mx, my) : {x: mx, y: my};
  }
  function down() { try { return !!root.mouse_check_button(1); } catch (_) { return false; } }

  // Whose finger steers this carrier, on a live scrimmage play: 'local' (you
  // offline, or the host online), 'remote' (the online guest), or null.
  // Tag only a completed pass, never a handoff, kick or turnover.
  var catches = new WeakMap();
  root.RBC27.modifiers('catch.completed').add(OWNER,function(value,ctx){
    var c=ctx.cont,b=ctx.ball,p=ctx.player;
    if(c&&b&&p?.gmloffense&&b.gmlholder==p.id&&!root.RBC27.online()&&!root.RBC27.bothHuman()&&
       !root.RBC27.master()?.gmlgamepractice&&!root.RBC27CareerMatchday?.careerMatch()&&
       +c.gmlpossession===+c.gmlhuman_team&&+c.gmlkicking===0&&!c.rbLivePunt)
      catches.set(c,{b,p,serial:c.rbDefensePlanSerial});
    return value;
  });
  root.RBC27.modifiers('match.step').add(OWNER,function(value,c){
    var tag=catches.get(c);
    if(tag&&(tag.b.gmlis_dead||![4,5,8].includes(+tag.b.gmlstate)||+c.gmlstate!==2))catches.delete(c);
    return value;
  });
  function cpuCatch(p,c,b){
    var tag=catches.get(c);
    return !!(tag&&tag.b===b&&tag.p===p&&tag.serial===c.rbDefensePlanSerial&&b.gmlholder==p.id&&
      !root.RBC27.online()&&!root.RBC27.bothHuman()&&!root.RBC27CareerMatchday?.careerMatch()&&
      root.RBC27Settings?.get('afterCatch')===false);
  }
  function allowed(p,c){
    return root.RBC27.modifiers('control.localPlayer').apply(true,{player:p,cont:c})&&!cpuCatch(p,c,ball());
  }
  function receiver(p,c){return root.RBC27.modifiers('control.receiver').apply(false,{player:p,cont:c});}
  function steerer(p) {
    var cont = root.RBC27.controller(), b = ball();
    if (!p || !p.gmloffense || p.gmldead || !cont || !b || !allowed(p,cont)) return null;
    var returns = root.RBC27.on('runControls');
    if (Number(cont.gmlstate) !== 2 || Number(cont.gmlkicking) !== 0 || (cont.rbLivePunt && !returns)) return null;
    var s = Number(b.gmlstate);
    if ((s !== 5 && s !== 9) || b.gmlis_dead || b.gmlholder != p.id) return null;
    if (!returns) try { if (root.gml_Script_s_is_kickoff(p, p, true)) return null; } catch (_) {}
    var poss = Number(cont.gmlpossession);
    if (root.RBC27.online()) {
      if (!onlineHost()) return null;        // the host runs the match
      return poss === 1 ? 'local' : 'remote'; // native slot 1 is the host
    }
    return poss === Number(cont.gmlhuman_team) ? 'local' : null;
  }
  function carryKey(p) {
    return (Number(root.RBC27.controller().rbDefensePlanSerial) || 0) + ':' + p.id;
  }

  // ---- Local finger (offline, or the online host's own carrier).
  var local = makeStick(), localKey = null, swallowUntil = 0;
  function readLocal(p) {
    var key = carryKey(p);
    if (key !== localKey) {
      localKey = key; local.newCarry();
      // A career receiver's finger is often still down from running his
      // route: let it keep steering after the catch or handoff.
      if (receiver(p, root.RBC27.controller())) {
        if (down() && receiverStick.press && receiverStick.press.steered) local.heading = receiverStick.heading;
        local.press = null;
      }
    }
    var q = pointer(), t = now();
    var ev = local.feed(down(), q.x, q.y, t);
    if (!ev) return;
    if (ev.kind === 'dive') { try { root.gml_Script_s_do_dive(p, p); } catch (_) {} }
    else if (ev.kind === 'flick') swallowUntil = 0;   // this swipe is meant
    else if (ev.kind === 'drag') swallowUntil = t + SWALLOW_MS;
  }

  // ---- The online guest's carrier, as the guest's device reports it.
  var remote = {heading: null, holder: null, key: null, dive: false};
  function remoteFor(p) {
    var key = carryKey(p);
    if (remote.key !== key) { remote.key = key; remote.heading = null; remote.dive = false; }
    return remote.holder === p.id ? remote : null;
  }

  root.RBC27.hook('s_check_human_control', OWNER, function (native) {
    return function (p) {
      var c=root.RBC27.controller(),b=ball();
      if(c&&b&&b.gmlholder==p.id&&!allowed(p,c)){
        root.global.gmlflickVelX=0;root.global.gmlflickVelY=0;return;
      }
      var who = steerer(p);
      if (who === 'local' && enabled(p, c)) {
        try { readLocal(p); } catch (_) { local.press = null; }
        var g = root.global;
        if (swallowUntil && now() < swallowUntil && (g.gmlflickVelX || g.gmlflickVelY)) {
          g.gmlflickVelX = 0; g.gmlflickVelY = 0;
          swallowUntil = 0;
          stats.swallowed++;
        }
      } else if (who === 'remote') {
        var r = remoteFor(p);
        if (r && r.dive) { r.dive = false; stats.remoteDives++; try { root.gml_Script_s_do_dive(p, p); } catch (_) {} }
      }
      return native.apply(this, arguments);
    };
  });

  // After the native destination (straight downfield on touch), point him
  // where you steered.
  function apply(p, heading) {
    if (heading == null) return;
    if (heading === 'stop') { p.gmljforce = 0; return; }
    p.gmljdir = heading;
    p.gmljforce = Math.max(0, Math.min(1, value('steerMax')));
    try { if (p.gmlmy_route != null && root.path_exists(p.gmlmy_route)) root.path_delete(p.gmlmy_route); } catch (_) {}
  }
  // Career receivers steer in a fixed screen space for the entire drag.
  // RBDefense.screenPointer scales by the *current* camera view width. A
  // pass changes that zoom, moving the floating stick's apparent pointer
  // even when the user's finger has not moved (often reversing the route).
  // Keep the normal 960-wide room-pixel sensitivity, independent of zoom.
  function receiverPointer(){
    try{
      var w=Number(root.display_get_gui_width());
      var x=Number(root.device_mouse_x_to_gui(0)),y=Number(root.device_mouse_y_to_gui(0));
      if(w>0&&Number.isFinite(w)&&Number.isFinite(x)&&Number.isFinite(y))
        return {x:x*960/w,y:y*960/w};
    }catch(_){}
    return null;
  }
  var receiverStick=makeStick(),receiverKey=null;
  function carrying(p,b){
    var s=Number(b.gmlstate);
    return (s===5||s===9)&&!b.gmlis_dead&&b.gmlholder==p.id;
  }
  function steerRoute(p,c,b){
    if(!receiver(p,c)||carrying(p,b)||!p.gmloffense||p.gmldead||Number(c.gmlstate)!==2||Number(c.gmlkicking)!==0||c.rbLivePunt||![2,3,5,9,13,19].includes(Number(b.gmlstate)))return false;
    var key=carryKey(p);
    if(receiverKey!==key){receiverKey=key;receiverStick=makeStick();}
    var keys=keyHeading(),held=down();
    if(keys!=null){p.gmljdir=keys;p.gmljforce=1;return true;}
    if(!held&&gamepad()){
      receiverStick.press=null;
      var gp=root.GetWithArray(root.global.gmlgp)[0];
      if(gp){var x=Number(gp.gmlaxisl_h)||0,y=Number(gp.gmlaxisl_v)||0;
        if(Math.hypot(x,y)>.2){p.gmljdir=root.point_direction(0,0,x,y);p.gmljforce=Math.min(1,Math.hypot(x,y));}
        else p.gmljforce=0;return true;}
    }
    var q=receiverPointer();
    if(q)receiverStick.feed(held,q.x,q.y,now());
    else if(!held)receiverStick.press=null;
    if(held&&receiverStick.press&&receiverStick.press.steered&&Number.isFinite(receiverStick.heading)){
      p.gmljdir=receiverStick.heading;p.gmljforce=1;
    }else p.gmljforce=0;
    return true;
  }
  function visionLane(angle,prior,dir,y,defenders,blockers,level,hurry,protect,need){
    var a=angle*Math.PI/180,dx=dir*Math.cos(a),dy=Math.sin(a);
    var score=35*Math.cos(a)-Math.abs(angle-prior)*.16;
    var edge=Math.min(y-132,468-y),out=y<300?-1:1;
    var horizon=85+45*level,margin=Math.min(y+dy*55-132,468-y-dy*55);
    if(!hurry)score-=Math.max(0,12-margin)*(protect?9:5);
    else if(edge<85&&dy*out>0)score+=25*dy*out*level;
    if(need>=0&&need<=60)score+=12*Math.cos(a)*level;
    defenders.forEach(function(d){
      var x=d.x+d.vx*8*level,y=d.y+d.vy*8*level,along=x*dx+y*dy;
      if(along< -8||along>horizon)return;
      var side=Math.abs(x*dy-y*dx);
      score-=Math.max(0,34-side)*Math.max(0,1-along/(horizon+15))*d.risk*(d.blocked?.35:1)*1.9;
    });
    blockers.forEach(function(b){
      var along=b.x*dx+b.y*dy,side=Math.abs(b.x*dy-b.y*dx);
      if(along>18&&along<95&&side<28&&b.engaged)score+=(1-side/28)*7*level;
    });
    return score;
  }
  // Offline AI carrier vision: choose a forward lane only after possession.
  function cpuCarry(p,c,b) {
    var career=root.RBC27CareerMatchday;
    var enemy=Number(c.gmlpossession)!==Number(c.gmlhuman_team);
    var teammate=!enemy&&((career?.careerMatch()&&!career.mine(p,c))||cpuCatch(p,c,b));
    if(root.RBC27.online()||root.RBC27.bothHuman()||(!teammate&&(!enemy||!root.RBC27Realism?.active(c)))||
       !p.gmloffense||p.gmldead||!carrying(p,b)||
       root.RBC27.modifiers('control.manualMovement').apply(false,{player:p,cont:c})||
       Number(c.gmlstate)!==2||Number(c.gmlkicking)!==0||c.rbLivePunt||
       (p.gmltackling&&p.gmltackling!==-4)||p.rbTruckUntil>now())return;
    var dir=Number(c.gmldrivedir)||Number(p.gmlfacing)||1;
    if(Math.abs(dir)!==1)return;
    // Native live sidelines are y=132 and y=468; retain a safety margin.
    var q=Number(c.gmlquarter),sec=Number(c.gmlminutes)*60+Number(c.gmlseconds);
    var pos=Number(c.gmlpossession),sc=c.gmlteam_score||[];
    var own=Number(sc[pos]),opp=Number(sc[1-pos]);
    var hurry=Number.isFinite(own)&&Number.isFinite(opp)&&sec>0&&
      ((q===2&&sec<=30)||(q===4&&sec<=120&&own<opp));
    var edge=Math.min(p.y-132,468-p.y),out=p.y<300?-1:1;
    var protect=q===4&&sec>0&&sec<=120&&own>opp;
    var level=.75;try{level=Math.max(.25,Math.min(1,(Number(root.RBC27Difficulty.brain(c))||3)/4));}catch(_){}
    if(teammate)level=Math.max(.65,level);
    var need=(Number(c.gmlx_scrim)-p.x)*dir+Math.max(1,Number(c.gmlyards)||10)*20;
    var key=carryKey(p),t=now();
    if(p.rbVisionKey!==key){p.rbVisionKey=key;p.rbVisionNext=0;p.rbVisionAngle=0;p.rbJukeNext=0;p.rbJukeUntil=0;p.rbJukeCount=0;}
    if(t>=p.rbVisionNext){
      function attr(q,k){try{var v=Number(root.gml_Script_s_get_attribute(q,c,q.gmlpmap,k));return Number.isFinite(v)?Math.max(1,Math.min(10,v)):5;}catch(_){return 5;}}
      var speed=attr(p,'speed'),power=attr(p,'strength');
      var ds=(root.GetWithArray(root.YYASSET_REF(0x6d))||[]).filter(function(d){
        return d&&!d.gmldead&&Number(d.gmlanim)!==4&&Math.hypot(d.x-p.x,d.y-p.y)<150;
      });
      var blockers=(root.GetWithArray(root.YYASSET_REF(0x6c))||[]).filter(function(b){return b&&b!==p&&!b.gmldead&&Math.hypot(b.x-p.x,b.y-p.y)<120;});
      var byId=new Set(blockers.map(function(b){return b.id;}));
      var reads=ds.map(function(d){return {x:d.x-p.x,y:d.y-p.y,vx:Number(d.hspeed)||0,vy:Number(d.vspeed)||0,risk:1+(attr(d,'speed')-speed)*.045+(attr(d,'strength')-power)*.035,blocked:byId.has(d.gmltackling)};});
      var blocks=blockers.map(function(b){return {x:b.x-p.x,y:b.y-p.y,engaged:ds.some(function(d){return d.gmltackling===b.id;})};});
      var settling=teammate&&root.RBContact41?.settling(c,p,b);
      var best=-Infinity,angle=0;
      [0,-15,15,-30,30,-48,48,-65,65].forEach(function(a){
        var score=visionLane(a,p.rbVisionAngle,dir,p.y,reads,blocks,level,hurry,protect,need);
        if(settling){
          var radians=a*Math.PI/180,x=dir*8*Math.cos(radians),y=8*Math.sin(radians);
          for(var d of reads)if(!d.blocked)score-=Math.max(0,16-Math.hypot(d.x+d.vx*2-x,d.y+d.vy*2-y))*2;
        }
        if(score>best){best=score;angle=a;}
      });
      // Read approaching defenders and choose a bounded evasive move.
      var threat=ds.filter(function(d){
        if(d.gmltackling&&d.gmltackling!==-4)return false;
        var x=d.x-p.x,y=d.y-p.y,dist=Math.hypot(x,y);
        if(x*dir< -5||dist>36)return false;
        var vx=(Number(d.hspeed)||0)-(Number(p.hspeed)||0);
        var vy=(Number(d.vspeed)||0)-(Number(p.vspeed)||0);
        var v2=vx*vx+vy*vy,closing=x*vx+y*vy;
        if(dist<=15)return true;
        if(closing>=0||v2<.01)return false;
        var eta=Math.min(8,-closing/v2);
        return Math.hypot(x+vx*eta,y+vy*eta)<=19;
      })
        .sort(function(a,b){return Math.hypot(a.x-p.x,a.y-p.y)-Math.hypot(b.x-p.x,b.y-p.y);})[0];
      if(teammate&&threat&&t>=p.rbJukeNext&&p.rbJukeCount<4&&t>=p.rbJukeUntil){
        var side=threat.y-p.y,vy=Number(threat.vspeed)||0;
        var projected=side+vy*7;
        var sign=Math.abs(angle)>=22?Math.sign(angle):(projected>=0?-1:1);
        // Speed and strength are verified engine attributes; use derived
        // elusiveness until dedicated move ratings are available.
        var elusive=speed*.85+power*.15;
        var tracking=attr(threat,'speed')*.85+attr(threat,'strength')*.15;
        var chance=Math.max(.30,Math.min(.97,.82+(elusive-tracking)*.07+(root.RBC27Elite?.live(p)==='Ankle Breaker' ? .025*(root.RBC27Elite.tier(p)||1) : 0)));
        p.rbJukeNext=t+620;
        if(Math.random()<chance){
          var cross=Math.abs(vy)>0.7&&Math.sign(vy)===sign;
          var headOn=Math.abs(projected)<9&&Math.abs(angle)<22;
          var move=headOn&&Math.random()<(.12+elusive*.025)?'STEPBACK!':cross?'JIVE!':'JUKE!';
          if(cross)sign=-sign;
          p.rbJukeCount++;p.rbJukeUntil=t+(move==='STEPBACK!'?110:190);
          p.rbJukeAngle=move==='STEPBACK!'?sign*115:sign*(move==='JIVE!'?58:76);
          // A won move beats this defender only. Use the same native stagger
          // as a broken tackle; other defenders remain fully able to tackle.
          threat.gmltackling=-4;
          try{root.gml_Script_s_set_anim(threat,p,4);}catch(_){}
          threat.gmltackle_time=t;
          threat.hspeed=(Number(threat.hspeed)||0)*0.35;
          threat.vspeed=-sign*1.3;
          try{root.gml_Script_s_fieldtxt(p,p,move);}catch(_){}
        }
      }
      p.rbVisionAngle=angle;p.rbVisionNext=t+(settling?65:Math.max(105,290-speed*9-level*85));
    }
    var a=(t<p.rbJukeUntil?p.rbJukeAngle:p.rbVisionAngle)*Math.PI/180;
    // Apply every frame, including during a juke, without changing the move roll.
    // Let runners hug the boundary; account for outward momentum rather
    // than forcing a wide cut. Contact and native physics remain authoritative.
    var drift=Math.max(0,(Number(p.vspeed)||0)*out);
    var cushion=5+Math.min(9,drift*3);
    if(!hurry&&edge<cushion&&Math.sin(a)*out>0)a=0;
    if(!hurry&&edge<3+Math.min(5,drift*2))a=-out*Math.PI/9;
    p.gmljdir=root.point_direction(0,0,dir*Math.cos(a),Math.sin(a));
    p.gmljforce=1;
  }
  // IJKL held: a heading, or null when none (or opposite keys only) is held.
  function keyHeading(pressed) {
    var check = pressed ? root.keyboard_check_pressed : root.keyboard_check;
    if (!root.RBC27.on('runControls') || typeof check !== 'function') return null;
    var dx = 0, dy = 0;
    try {
      if (check(KEY.J)) dx--;
      if (check(KEY.L)) dx++;
      if (check(KEY.I)) dy--;
      if (check(KEY.K)) dy++;
    } catch (_) { return null; }
    if (!dx && !dy) return null;
    if (!pressed) stats.keySteers++;
    return root.point_direction(0, 0, dx, dy);
  }
  root.RBC27.modifiers('control.receiverSnap').add(OWNER,function(pressed){
    return pressed || keyHeading(true)!=null;
  });
  root.RBC27.hook('s_get_destination', OWNER, function (native) {
    return function (p) {
      var c=root.RBC27.controller(),b=ball(),g=root.global;
      // Do not run native route-following/received AI at all for the career
      // player. The defense stick is applied later in the native player step.
      if(c&&b&&root.RBC27.modifiers('control.manualMovement').apply(false,{player:p,cont:c})){
        if(!steerRoute(p,c,b))p.gmljforce=0;
        return;
      }
      // Native destination has a controller-stick shortcut for ANY carrier.
      // Give an uncontrolled teammate the ordinary received-ball AI instead.
      var deny=c&&b&&b.gmlholder==p.id&&!allowed(p,c)&&g&&g.gmlgamepad;
      var pad=deny?g.gmlgamepad:null,result;
      if(deny)g.gmlgamepad=false;
      try{result=native.apply(this,arguments);}finally{if(deny)g.gmlgamepad=pad;}
      if(c&&b&&steerRoute(p,c,b))return result;
      if(c&&b)root.RBC27.modifiers('control.cpuReceiverOffense').apply(null,{player:p,cont:c,ball:b});
      try { if(c&&b)cpuCarry(p,c,b); } catch (_) {}
      var who = steerer(p);
      if (who === 'local') {
        var keys = keyHeading();
        if (keys != null) apply(p, keys);
        else if (enabled(p, c) && carryKey(p) === localKey) apply(p, local.heading);
      } else if (who === 'remote') { var r = remoteFor(p); if (r) apply(p, r.heading); }
      if(c&&b&&p.gmloffense&&(+p.gmlposition===1||p.gmlqb_rushing))
        root.RBC27.modifiers('control.qbStick').apply(null,{player:p,cont:c,ball:b});
      return result;
    };
  });

  // ---- Guest device (online). head2head-gameplay.js calls guestPointer from
  // its pointer handler while the guest's runner has the ball, with the
  // play id and the screen position scaled to room-sized pixels. Returns the
  // messages to send ({action: 'runner-steer', heading},
  // {action: 'runner-flick', dx, dy}, {action: 'runner-dive'}), or null when
  // the guest's DRAG TO RUN setting is off (the online file then keeps native swipes).
  var guest = makeStick(), guestPlay = null, guestSent = null, guestSentAt = 0;
  function guestPointer(type, x, y, play) {
    if (!root.RBC27.on('touchStick')) return null;
    if (play !== guestPlay) { guestPlay = play; guest.newCarry(); guestSent = null; }
    if (type === 'pointermove' && !guest.press) return [];
    if (type === 'pointerdown') guest.press = null; // a lift we never saw
    var t = Date.now(), isDown = type === 'pointerdown' || type === 'pointermove';
    var ev = guest.feed(isDown, x, y, t), out = [];
    if (ev && ev.kind === 'dive') out.push({action: 'runner-dive'});
    if (ev && ev.kind === 'flick' && Math.hypot(ev.dx, ev.dy) > 20) out.push({action: 'runner-flick', dx: ev.dx, dy: ev.dy});
    var h = guest.heading;
    // Send a new heading when it turns 4 degrees or more (or at most every
    // 250ms for smaller turns), and always on the lift.
    var small = typeof h === 'number' && typeof guestSent === 'number' &&
      Math.abs(((h - guestSent + 540) % 360) - 180) < 4 && t - guestSentAt < 250;
    if ((h !== guestSent && !small) || (ev && h != null)) {
      out.unshift({action: 'runner-steer', heading: h});
      guestSent = h; guestSentAt = t;
    }
    return out;
  }
  // Host side: what the guest's device sent, for the carrier holding the ball.
  function remoteSteer(heading, holder) {
    if (heading !== null && heading !== 'stop' && !Number.isFinite(Number(heading))) return;
    remote.holder = holder;
    remote.heading = heading === null || heading === 'stop' ? heading : ((Number(heading) % 360) + 360) % 360;
    stats.remoteSteers++;
  }
  function remoteDive(holder) { remote.holder = holder; remote.dive = true; }

  root.RBC27OffenseTouch = {
    on: enabled, stats: stats, guestPointer: guestPointer, remoteSteer: remoteSteer, remoteDive: remoteDive,
    state: function () { return {heading: local.heading, pressed: !!local.press, remote: remote.heading}; }
  };
})(typeof window !== 'undefined' ? window : null);
