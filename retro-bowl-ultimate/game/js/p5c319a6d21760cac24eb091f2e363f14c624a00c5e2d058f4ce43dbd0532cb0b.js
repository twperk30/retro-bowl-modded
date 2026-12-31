/* RBC27 goal-line spot.
 *
 * A carried ball that is downed (tackle, state 4) or pushed out (state 8)
 * on a normal down is spotted at the carrier's forward-progress mark. That
 * mark is read from the ball's x, and a held ball is drawn up to ~9px ahead
 * of the carrier, while the native touchdown check needs the ball strictly
 * past the goal line AND the carrier facing forward on that frame. So a
 * runner stopped at the plane can be spotted at or beyond the goal line
 * (scrimmage >= 49.95) without a touchdown.
 *
 * RBDefense.repairInvalidCpuSnap treats a human spot like that as corrupt
 * and moves the next snap to the team's own 25, which looks like a
 * touchback after being tackled at the 1. Spot those plays at the 1 instead.
 * Real touchdowns, kicks, returns and turnovers are not touched.
 */
(function (root) {
  'use strict';
  if (!root || root.__rbc27GoalLineSpot) return;
  root.__rbc27GoalLineSpot = true;

  var GOAL_RIGHT = 2300, GOAL_LEFT = 300;
  var ONE_YARD = 20;          // px per yard
  var EDGE = 1;               // 0.05 yd: repairInvalidCpuSnap's threshold

  function controller() {
    try {
      var list = root.GetWithArray(root.YYASSET_REF(0x69));
      return list && list[0];
    } catch (_) { return null; }
  }
  function first(id) {
    if (!id || id === -4) return null;
    try {
      var list = root.GetWithArray(id);
      return list && list[0];
    } catch (_) { return null; }
  }

  function clampGoalLineSpot(ball) {
    var cont = controller();
    if (!ball || !cont) return;
    var state = Number(ball.gmlstate);
    if (state !== 4 && state !== 8) return;
    var down = Number(cont.gmldown);
    if (!(down >= 1 && down <= 4) || Number(cont.gmlkicking) !== 0) return;
    var game = first(root.YYASSET_REF(0x62));
    if (game && game.gmlgamepractice) return;
    var carrier = first(ball.gmlholder);
    if (!carrier || !carrier.gmloffense) return;
    var x = Number(ball.gmlxdead);
    if (!Number.isFinite(x)) return;
    var dir = Number(cont.gmldrivedir) === -1 ? -1 : 1;
    if (dir === 1 && x >= GOAL_RIGHT - EDGE) {
      ball.gmlxdead = GOAL_RIGHT - ONE_YARD;
    } else if (dir === -1 && x <= GOAL_LEFT + EDGE) {
      ball.gmlxdead = GOAL_LEFT + ONE_YARD;
    } else {
      return;
    }
    console.info('[RBC27 goal line] Down at the goal line without a TD: spot at the 1',
      'from x', x);
  }

  // Evaluate at the sideline crossing, never at a later out-of-bounds spot.
  // Let the native TD branch own the scorer, replay, stats and clock.
  const trace=new WeakMap();
  function plane(ball,c,runner){
    const dir=Number(c.gmldrivedir);
    if(Math.abs(dir)!==1)return false;
    const x=Number(ball.x),y=Number(runner.y),rx=Number(runner.x);
    const prev=trace.get(ball);
    trace.set(ball,{runner,x,y,rx,dir});
    if(![x,y,rx].every(Number.isFinite))return false;
    const goal=dir===1?GOAL_RIGHT:GOAL_LEFT,edge=y<300?132:468;
    let t=1;
    if(y<132||y>468){
      if(!prev||prev.runner!==runner||prev.dir!==dir||prev.y<132||prev.y>468)return false;
      t=(edge-prev.y)/(y-prev.y);
    }
    const spot=t===1?x:prev.x+(x-prev.x)*t;
    const body=t===1?rx:prev.rx+(rx-prev.rx)*t;
    const corner=Math.abs((t===1?y:edge)-edge)<=3;
    return dir*(spot-goal)>=0||corner&&Math.min(Math.abs(spot-goal),Math.abs(body-goal))<=3;
  }
  const R=root.RBC27,D=root.RBDefense;
  if(R&&D){
    const prior=D.crossedGoalLine;
    if(typeof prior==='function')D.crossedGoalLine=function(c,b,r){
      if(!b||!r||!c||R.online()||Number(c.gmlkicking)||Number(b.gmlstate)!==5||R.master()?.gmlgamepractice)
        return prior.apply(this,arguments);
      return !!r.gmloffense&&!r.gmldead&&plane(b,c,r);
    };
    R.hook('s_check_ball_position','goal-line-v2',function(native){
      return function(b,other){
        const c=controller(),r=b&&Number(b.gmlstate)===5&&first(b.gmlholder);
        if(!r&&b)trace.delete(b);
        if(!c||!r||!r.gmloffense||r.gmldead||b.gmlis_dead||R.online()||R.master()?.gmlgamepractice||
           Number(c.gmlkicking)||!(c.gmldown>=1&&c.gmldown<=4)||D.playing?.(c)||!plane(b,c,r))
          return native.apply(this,arguments);
        const x=b.x,y=r.y,f=r.gmlfacing,dir=Number(c.gmldrivedir);
        try{
          b.x=dir===1?Math.max(x,GOAL_RIGHT+.01):Math.min(x,GOAL_LEFT-.01);
          r.y=Math.max(132,Math.min(468,y));r.gmlfacing=dir;
          return native.apply(this,arguments);
        }finally{b.x=x;r.y=y;r.gmlfacing=f;}
      };
    });
  }

  var originalUpdateXdead = root.gml_Script_s_update_xdead;
  if (typeof originalUpdateXdead !== 'function') return;
  root.gml_Script_s_update_xdead = function (ball, other) {
    var result = originalUpdateXdead.apply(this, arguments);
    try { clampGoalLineSpot(ball); }
    catch (error) { console.warn('[RBC27 goal line] spot check failed', error); }
    return result;
  };
  var scripts = root.JSON_game && root.JSON_game.Scripts;
  if (Array.isArray(scripts))
    for (var i = 0; i < scripts.length; i++)
      if (scripts[i] === originalUpdateXdead)
        scripts[i] = root.gml_Script_s_update_xdead;
})(typeof window !== 'undefined' ? window : this);
