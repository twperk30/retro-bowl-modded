/* Patch 30: match-local form, morale and workload for every offline level.
 * Use the same live player setup and resolved-play hooks for both teams.
 * No roster or save writes; online and practice are deliberately unchanged. */
(function(root) {
  'use strict';
  var R = root && root.RBC27;
  if (!R || root.RBC27MatchForm) return;
  var OWNER = 'matchForm30', matches = new WeakMap();
  function clamp(n, lo, hi) { return Math.max(lo, Math.min(hi, n)); }
  function number(v, fallback) {
    return v == null || v === '' || !Number.isFinite(Number(v)) ? fallback : Number(v);
  }
  function enabled(c) {
    if (!c || R.online()) return false;
    var m = R.master(), pos = number(c.gmlpossession, -1), down = number(c.gmldown, -1);
    return !(m && m.gmlgamepractice) && (pos === 0 || pos === 1) &&
      down >= 1 && down <= 4 && !Number(c.gmlkicking);
  }
  function side(p, c) { return p.gmloffense ? Number(c.gmlpossession) : 1 - Number(c.gmlpossession); }
  function validMap(p) {
    var map = p && p.gmlpmap;
    try { return map != null && map !== -4 && map !== 0 && root.ds_exists(map, 1); }
    catch (_) { return false; }
  }
  function read(p, k, fallback) {
    if (!validMap(p)) return fallback;
    try {
      if (typeof root.ds_map_exists === 'function' && !root.ds_map_exists(p.gmlpmap, k)) return fallback;
      return number(root.ds_map_find_value(p.gmlpmap, k), fallback);
    } catch (_) { return fallback; }
  }
  function key(p, c) {
    var prefix = side(p, c) + ':';
    return validMap(p) ? prefix + 'player:' + p.gmlpmap :
      prefix + 'unit:' + (p.gmloffense ? 'O' : 'D') + ':' + number(p.gmlinum, number(p.gmlposition, 0));
  }
  function match(c) {
    var s = matches.get(c), q = number(c.gmlquarter, 1);
    if (!s || q < s.quarter) {
      s = {momentum: [0, 0], load: new Map(), lastBall: null, lastStamp: null, turnoverBall: null, turnoverStamp: null, quarter: q};
      matches.set(c, s);
    } else if (q >= 3 && s.quarter < 3) {
      // Halftime recovery and a fresh mental start.
      s.load.forEach(function(v,k){ s.load.set(k, v * 0.45); });
      s.momentum = [s.momentum[0] * 0.35, s.momentum[1] * 0.35];
    }
    s.quarter = q;
    return s;
  }
  function factors(p, c) {
    var s = match(c), load = clamp(s.load.get(key(p, c)) || 0, 0, 32);
    var attitude = clamp(read(p, 'attitude', 75), 1, 100);
    var condition = clamp(read(p, 'condition', 100), 0, 100);
    var morale = clamp((attitude - 75) / 75, -1, 0.34);
    // Native stamina already affects play. Keep additional penalties modest.
    var tired = load / 32, poorCondition = (100 - condition) / 100;
    var confidence = clamp(s.momentum[side(p,c)] / 6, -1, 1);
    return {
      load: load, momentum: s.momentum[side(p,c)], attitude: attitude,
      speed: clamp(1 - 0.10*tired - 0.025*poorCondition, 0.875, 1),
      skill: clamp(1 + 0.055*confidence + 0.035*morale - 0.07*tired, 0.84, 1.07),
      contact: clamp(1 + 0.025*confidence - 0.065*tired - 0.02*poorCondition, 0.89, 1.025)
    };
  }
  function scale(p, prop, factor) {
    if (typeof p[prop] === 'number' && Number.isFinite(p[prop])) p[prop] *= factor;
  }
  R.modifiers('ratings.matchSetup').add(OWNER, function(value,ctx) {
    var p = ctx && ctx.player, c = ctx && ctx.cont;
    if (!p || !enabled(c)) return value;
    var pos = Number(p.gmlposition);
    if (!(pos >= 1 && pos <= 10)) return value;
    var f = factors(p,c);
    // Applied once per native rating setup, after the standard physics and
    // career-build modifiers. Never compound per frame or mutate a roster.
    scale(p,'gmlmy_accel',f.speed);
    scale(p,'rbOffenseSpeedCap',f.speed);
    scale(p,'rbGameplaySpeedBuff',f.speed);
    scale(p,'gmlskill',f.skill);
    scale(p,'gmlstrength',f.contact);
    scale(p,'gmlmy_tackle_limit',f.contact);
    scale(p,'rbOLBaseStrength',f.contact);
    scale(p,'rbOLBaseTackleLimit',f.contact);
    p.rbMatchForm = f;
    return value;
  });
  function fieldPlayers() {
    try { return Object.values(root.GetWithArray(root.YYASSET_REF(0x6b)) || {}); }
    catch (_) { return []; }
  }
  function swing(s,pos,delta) {
    for (var i=0;i<2;i++) s.momentum[i] *= 0.83;
    s.momentum[pos] = clamp(s.momentum[pos] + delta, -6, 6);
    s.momentum[1-pos] = -s.momentum[pos];
  }
  // Interceptions need their own confirmed catch hook: a pick-six can skip
  // the native offensive yard-credit path. Do not count punts or handoffs.
  R.hook('s_receive_ball',OWNER,function(native) {
    return function(p,other) {
      var c=null,b=null;
      try { c=R.controller(); b=root.RBDefense && root.RBDefense.ball(); } catch (_) {}
      var pick=enabled(c)&&p&&!p.gmloffense&&b&&Number(b.gmlstate)===3;
      var result=native.apply(this,arguments);
      if(pick&&Number(b.gmlstate)===5&&b.gmlholder==p.id) {
        var s=match(c), stamp=number(c.gmlplay_start,-1);
        if(s.turnoverBall!==b||s.turnoverStamp!==stamp) {
          s.turnoverBall=b; s.turnoverStamp=stamp;
          swing(s,Number(c.gmlpossession),-3);
        }
      }
      return result;
    };
  });
  function snapOutcome(ctx) {
    var c = ctx.cont, b = ctx.ball, holder = ctx.holder, state = Number(ctx.state);
    if (!enabled(c) || !b || !holder || (state !== 4 && state !== 6 && state !== 8)) return;
    var s = match(c), stamp = number(c.gmlplay_start, -1);
    if (s.lastBall === b && s.lastStamp === stamp) return;
    s.lastBall = b; s.lastStamp = stamp;
    var pos = Number(c.gmlpossession), dir = Number(c.gmldrivedir);
    var yards = (clamp(number(b.gmlxdead, NaN),300,2300)-number(c.gmlx_scrim,NaN))*dir/20;
    var turnover = !holder.gmloffense;
    var delta = turnover ? -3 : state === 6 ? 2.5 :
      (Number.isFinite(yards) && Math.abs(dir) === 1 ? (yards >= 20 ? 1.7 : yards >= 10 ? 0.9 : yards <= 0 ? -0.9 : 0.15) : 0);
    // Zero-sum, decaying momentum: a mistake never permanently snowballs.
    if(!(turnover && s.turnoverBall===b && s.turnoverStamp===stamp)) swing(s,pos,delta);
    var active = new Map();
    fieldPlayers().concat([holder]).forEach(function(p) {
      if (!p) return;
      var position = Number(p.gmlposition);
      if (!(position >= 1 && position <= 10)) return;
      var id = key(p,c), endurance = clamp(read(p,'stamina',5),1,10);
      var cost = 0.8 + (10-endurance)*0.10 + (p === holder ? 2.3 : 0);
      active.set(id, Math.max(active.get(id)||0,cost));
    });
    // Subs / units that are off the field recover. High stamina reduces cost.
    s.load.forEach(function(v,k){ if (!active.has(k)) s.load.set(k, Math.max(0,v-1.5)); });
    active.forEach(function(cost,k){ s.load.set(k, clamp((s.load.get(k)||0)+cost,0,32)); });
  }
  R.modifiers('play.resolved').add(OWNER,function(value,ctx) {
    if (ctx) snapOutcome(ctx);
    return value;
  });
  root.RBC27MatchForm = {
    read: function(p,c){ return enabled(c) && p ? factors(p,c) : null; },
    // Match state is weakly keyed by the native controller, not a save ID.
    snapshot: function(c) {
      var s=c&&matches.get(c);
      return s ? {momentum:s.momentum.slice(), workloads:s.load.size} : null;
    }
  };
})(typeof window !== 'undefined' ? window : null);
