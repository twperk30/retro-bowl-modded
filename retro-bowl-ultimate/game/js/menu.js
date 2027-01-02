/* Main menu: the logo panel and a grid of folders. Each one presses the game's own hidden button. */
(function () {
  const UI = window.RBC27UI;
  /* name, game button, caption, full layout [x, y, w, h] */
  const rows = [
    ["CONTINUE", "#rbh-backups", "", [22, 218, 124, 28]],
    ["COACH MODE", "#rbh-play-dynasty", "HIGH SCHOOL, COLLEGE OR NFL", [164, 52, 147, 112]],
    ["MY CAREER", "#rbh-play-career", "HIGH SCHOOL TO THE PROS", [319, 52, 147, 112]],
    ["EXHIBITION", "#rbh-play-exhibition", "", [164, 172, 95, 40]],
    ["HOW TO PLAY", '#rbh-howto', "", [164, 220, 95, 34]],
    ["SETTINGS", '[data-act="options"]', "", [267, 220, 96, 34]],
    ["CREDITS", "#rbh-credits-tile", "", [371, 220, 95, 34]]
  ];
  const place = (box) => UI.at(box[0], box[1], box[2], box[3]);
  /* The desktop app already is the app, and so is a home screen icon. */
  const inApp = /Electron|RBUApp/.test(navigator.userAgent) || navigator.standalone === true ||
    window.matchMedia?.("(display-mode: standalone)").matches;

  /* GET THE APP: downloads come from the repo's "apps" release. */
  const RELEASE = "https://github.com/jaxsonbunch/retro-bowl-modded/releases/download/apps/Retro-Bowl-Ultimate-";
  const text = (y, body, cls, x, w) => '<p class="rbm-t ' + (cls || "") + '" style="' + UI.at(x, y, w || 204) + '">' + body + "</p>";
  const btn = (label, box, attrs) => UI.button("<b>" + label + "</b>", { cls: "rbm-small", attrs: Object.assign({ style: place(box) }, attrs) });
  const file = (label, name, box) => '<a class="rbc-ui-btn rbm-small" href="' + RELEASE + name + (name === "Android" ? ".apk" : ".zip") +
    '" target="_blank" rel="noopener" data-app="got-' + (name.startsWith("Mac") ? "mac" : name.toLowerCase()) + '" style="' + place(box) +
    '"><b>' + label + "</b></a>";
  const devices = {
    list: () => file("ANDROID", "Android", [256, 70, 96, 34]) + file("WINDOWS", "Windows", [360, 70, 96, 34]) +
      btn("MAC", [256, 112, 96, 34], { "data-app": "mac" }) + file("LINUX", "Linux", [360, 112, 96, 34]) +
      text(160, "THE SAME GAME AS THE SITE.<br>THE APPS PLAY OFFLINE AND<br>UPDATE THEMSELVES.", "", 254) +
      text(196, "NEED HELP? ASK IN OUR DISCORD", "rbm-gold", 254),
    mac: () => text(74, "WHICH MAC?", "rbm-gold", 254) + file("APPLE CHIP", "Mac-Apple-Silicon", [256, 90, 96, 34]) +
      file("INTEL CHIP", "Mac-Intel", [360, 90, 96, 34]) +
      text(136, "APPLE MENU > ABOUT THIS MAC<br>SHOWS WHICH ONE YOU HAVE", "", 254) +
      btn("OTHER DEVICES", [294, 178, 124, 30], { "data-app": "list" }),
    "got-android": () => got("OPEN THE FILE AND ALLOW YOUR<br>BROWSER TO INSTALL IT.<br><br>THE FIRST OPEN DOWNLOADS THE<br>GAME (ABOUT 110 MB). AFTER<br>THAT IT PLAYS OFFLINE."),
    "got-windows": () => got("UNZIP THE FILE, THEN OPEN<br>RETRO BOWL ULTIMATE.<br><br>IF WINDOWS WARNS YOU, PRESS<br>MORE INFO, THEN RUN ANYWAY."),
    "got-mac": () => got("UNZIP THE FILE, THEN OPEN<br>RETRO BOWL ULTIMATE.<br><br>IF THE MAC BLOCKS IT: SYSTEM<br>SETTINGS > PRIVACY AND SECURITY ><br>OPEN ANYWAY."),
    "got-linux": () => got("UNZIP THE FILE, THEN RUN<br>THE RETRO BOWL ULTIMATE FILE<br>INSIDE THE FOLDER.")
  };
  const got = (how) => text(74, "DOWNLOAD STARTED", "rbm-gold", 254) + text(94, how, "rbm-steps", 254) +
    btn("OTHER DEVICES", [294, 178, 124, 30], { "data-app": "list" });
  function appScreen(view) {
    const frame = (x, title) => '<div class="rbc-ui-frame" style="' + UI.at(x, 52, 220, 164) + '"><div class="rbc-ui-ft"><span>' + title + "</span></div></div>";
    return "<h1 style=\"" + UI.at(0, 10, 480) + "\">GET THE APP</h1>" + frame(14, "IPHONE AND IPAD") + frame(246, "OTHER DEVICES") +
      text(70, "ADD TO HOME SCREEN", "rbm-gold", 22) +
      text(90, "1. OPEN RBMOD.TECH/<br>RETRO-BOWL-ULTIMATE IN SAFARI<br><br>2. TAP SHARE<br><br>3. ADD TO HOME SCREEN<br><br>4. PLAY FROM THE NEW ICON", "rbm-steps", 22) +
      text(188, "FULL SCREEN, ALWAYS UP TO DATE", "", 22) +
      devices[view]() +
      btn("BACK", [14, 226, 70, 28], { "data-app": "close" }) + btn("PLAY IN BROWSER", [336, 226, 130, 28], { "data-app": "close" });
  }

  // Newest first. Each release owns a short page in the in-game log.
  const updates=[
    ['5.1.1','ROSTER BUTTON','College Rosters now sits above Updates and Mechanics, clear of Online.'],
    ['5.1.0','COLLEGE ROSTERS','Browse opening college lineups and skill-based abilities from the main menu. More schools use named players. Continue moves below Pass Chart.'],
    ['5.0.4','EXTRA POINTS','Coaches kick the extra point with a lead of 24 or more in regulation. Overtime rules stay the same.'],
    ['5.0.3','GAMEDAY BUTTON','GameDay now sits between Back and Default Crowd so the center graphic stays visible.'],
    ['5.0.2','PREGAME','Open GameDay from college pregame to watch the weekly picks. A 14-second intro gives both teams a longer entrance. Skip anytime.'],
    ['5.0.1','GAME FILM','Regulation wins no longer show OT. Film Room keeps the longest gain and a pick when available. Tap the replay to pause or restart. Trailing defenders cover cutbacks.'],
    ['5.0','FOOTBALL IQ','Opponents remember recent routes and runs in rematches on this device. Experienced quarterbacks can read disguised fronts. College replays check FBS and selected school benchmarks through 2025.'],
    ['4.9','FILM ROOM','Open Game Stats to replay up to four key plays. The booth follows pressure, repeated routes and the last meeting.'],
    ['4.8','LIVING LEAGUE','Close recruiting races draw extra hours. Contract depth affects trade interest. NFL coordinators carry last season’s results into job reviews.'],
    ['4.7', 'GAME PLAN', 'Set a scheme in Updates and Mechanics. Adaptive schemes adjust at halftime. Player careers keep individual control.'],
    ['4.6', 'CONTACT', 'Repeated work and big collisions wear players down. Recovery depends on stamina and time off the field.'],
    ['4.5', 'PLAYER IDENTITY', 'Skills shape how players run, catch, throw and tackle. Look for the scouting report in Game Stats.'],
    ['4.4', 'COVERAGE', 'Linebackers disguise their intentions. Repeated inside catches bring inside leverage. Deep threats draw more help.'],
    ['4.3', 'ROUTES', 'Releases and cuts depend on separation, strength and technique. Shielding the ball helps in traffic.'],
    ['4.2', 'THE TRENCHES', 'Free linemen help on nearby blocks. The longer the QB holds the ball, the less protection he gets.'],
    ['4.1','CONTACT','Flags on offense, defense and special teams. Receivers read traffic sooner and a second defender cannot pile on right after a catch. Game Stats tracks accepted penalties and yards.'],
    ['4.0.1','FIELD RATINGS','My Player shows college ratings from 1 to 10 and NFL attributes from 1 to 99. NFL movement, contact, stamina and passing use the pro scale. Touchdowns now have one centered celebration.'],
    ['4.0','GAME DAY','Choose a booth style in Voices. Watch for smarter coverage after big completions, pressure from closing rushers and sharper cuts. Open Game Stats after the game for key plays.'],
    ['3.9','DRAFT NIGHT','Watch your college signing after your final decision. NFL Draft Night reveals your actual pick or free agency. Skip either scene or replay the draft from the result screen.'],
    ['3.8','CAREER','Open Career on This Week for reactions, rivalries, milestones and NFL deals. Extend in your final contract year. Retire with 75 legacy points to enter the Hall.'],
    ['3.7.1','RECORDS AND AUDIO','NFL single-game replays check historical marks for all 32 teams. NFL Honors and the Heisman now have drumrolls and applause. Tap SOUND ON if needed.'],
    ['3.7','PRESS ROOM','Open PRESS ROOM on the final score to answer a question. Your answer shapes the headlines. Continue skips the interview. The Heisman and NFL Honors play after conference championships. NFL team replays use historical game records. Awards have sound and a mute button.'],
    ['3.6','PLAYER CONTROL','Game Day settings: Receiver Control lets you steer after a catch or leave it to the CPU. Player Career keeps you on your own player. Gold and red stick edges warn of pressure.'],
    ['3.5.1','QB MECHANICS','Settings > Gameplay: turn QB mechanics on or off and pick your stick side. Drag on the opposite side to snap and aim. Push the stick farther to run. Ease your aim halfway back to pump, then re-aim and release.'],
    ['3.5','PASS CHART','Check your throws after a played game. Circles are catches, crosses are misses and squares are picks. Watch for pressure as the pocket closes. Skilled receivers can secure contact catches and toe taps.'],
    ['3.4.2','FIELD GOAL PROMPTS','Call and Hot Route step aside during kick decisions on every down. Choose another offensive play to bring them back.'],
    ['3.4.1','NFL PASS RUSH','CPU defensive linemen share one swat chance per reachable pass. Extra rushers and repeated contact cannot stack attempts. College and downfield coverage are unchanged.'],
    ['3.4','SELECTION SUNDAY','College GameDay > Playoff Picture follows your 4, 8, 12 or 24-team bracket. Track title races, poll changes and the first four out. Watch Selection Sunday once the field is set.'],
    ['3.4','PLAYOFF PICTURE','From Week 2, skip or finish Sunday Report and tap Playoff Picture for both conferences. Your team is gold when in the top seven. DIV means division leader and WC means wild card.'],
    ['3.3.1','SUNDAY REPORT FIX','Both quarterbacks now show whole passing yards so touchdowns and interceptions stay readable. Saved stats are unchanged.'],
    ['3.3','SUNDAY REPORT','NFL players can watch from the weekly screen. In Franchise, open NFL > Report or GameDay > Sunday Report. Skip to see all picks, or replay the show.'],
    ['3.3','STADIUM ATMOSPHERE','College rivalry games and ranked matchups bring whiteouts, blackouts, stripes or checkerboards. The entrance follows kickoff lighting. Neutral crowds stay split.'],
    ['3.3','HOME UPSETS','Watch the field fill up after a home team beats a top-ten visitor while unranked or ranked at least 15 places lower. Continue immediately or watch the celebration.'],
    ['3.2','COLLEGE GAMEDAY','Coach: League > News > GameDay. Player: Football > League > View League. Watch the weekly host reveal and picks or skip to the results.'],
    ['3.2','HEISMAN NIGHT','Open GameDay after the award is decided to watch the latest trophy presentation. Older saves without finalists show the winner directly.'],
    ['3.1.2','BUTTONS','Menus and game controls use their original layouts and colors again. Only Skip during team entrances keeps the navy pixel design.'],
    ['3.1.1','FULL SCREEN','Team entrances now fill the field of view on wide phones and tablets. Look for navy buttons with white pixel borders and black shadows.'],
    ['3.1','TEAM ENTRANCES','Watch both teams run out before kickoff or tap Skip. Open Voices to import optional touchdown calls for late lead changes. Clips stay on this device.'],
    ['3.1','COMMENTARY','Skip the opening call, hear third-down distance and late lead changes, and listen for special NFL playoff calls. Broadcasts vary the pace of the same voice. Turn on Commentary and Sound FX.'],
    ['3.0','GAMEDAY','Open GAMEDAY before NFL kickoff to compare the last three results and key starters. Check the matchup tip before choosing your opening drive.'],
    ['3.0','DEFENSIVE READS','In Realism, CPU defenses can pick up repeating run and pass sequences in college and the NFL. Break your pattern to catch them leaning the wrong way.'],
    ['3.0','MANUAL UPDATES','Tap BUILD below to check for updates. Choose UPDATE NOW and confirm to reload. You can keep playing offline.'],
    ['3.0','FINAL SCORE','College and NFL career games show both teams and the final score. Tap Continue for your usual postgame screen.'],
    ['3.0','NFL RETIREMENT','Productive veterans and recent award winners are more likely to play another year. Age, position, rating decline and recorded injuries affect retirement.'],
    ['3.0','NFL DEVELOPMENT','Buy OVR on Game Report. Higher ratings cost more DP and take more games between upgrades. Training improves skills separately. A non-film practice score of 75+ earns 1 DP once a week.'],
    ['2.0','NFL RATINGS','Four position-weighted NFL ratings drive play. New rookies enter at 65–80 OVR. College skills stay on the 1–10 scale.'],
    ['2.0','GAME DAY','Late in the half, open CALL to kneel or spike. Watch the ball at the goal line. Hard tackles can trigger BIG HIT!'],
    ['2.0','PASSING & KICKING','Skilled receivers have more reach. Linemen bat more bullets than they intercept. Experienced kickers are more reliable on simulated extra points.'],
    ['38','OPENING ROSTERS','New NFL leagues use individual opening overalls. Saved careers keep their progression.'],
    ['36','LEGENDS','In College Coach, open the league screen, choose NFL, then LEGENDS. Historical players join future classes only.']
  ];
  const mechanics=[
    ['RULES','PENALTIES','Solo only. The game checks contact and field position. It simulates rare calls like false starts and facemasks. A long block alone is legal. Holding has an eight-snap limit per team.'],
    ['FLAGS','PASS CONTACT','DPI on a catchable pass costs up to 15 yards in school games or the spot in the NFL. Completions stand. A push-off costs 15 or 10. A late hit on the QB can add 15 to the catch.'],
    ['AUDIO','COMMENTARY','In Voices, pick Broadcast for live analysis, Recorded only for play-by-play, or Key plays for a quieter game. Analysis uses an English device voice when available.'],
    ['QB','POCKET PRESSURE','Move the stick a little to walk or push farther to run. The ring turns gold, then red as pressure builds. A free rusher closing fast is more dangerous than a blocked defender.'],
    ['FINAL','GAME STATS','After a college or NFL game, check Game Stats for third downs, sacks, long gains and the last 12 key plays. The box score counts live snaps only. Simulated drives are excluded.'],
    ['OFFENSE','CALL & HOT ROUTE','Before the snap on downs 1–3, choose a play or change one receiver’s route. The fourth-down decision stays clear.'],
    ['CLOCK','VICTORY FORMATION','Inside two minutes of halftime or the final whistle, CALL offers KNEEL outside your own seven. A spike costs a down and stops the clock.'],
    ['NFL','PLAYER DEVELOPMENT','Skill, power, speed and stamina carry different weights by position. Running backs decline earlier than quarterbacks and kickers.'],
    ['HISTORY','COLLEGE LEGENDS','Heisman winners and repeat All-Americans enter the college archive. Enable historical players in LEGENDS to add future prospects.']
  ];
  // The installed version ships with this script. Only a button press fetches
  // the published manifest. A development build precedes its stable release.
  const running='5.1.1';
  function versionParts(value){
    const m=typeof value==='string'&&/^(\d+)\.(\d+)\.(\d+)(?:-dev(\d+))?$/.exec(value);
    if(!m)throw Error('Invalid build');
    const v=[+m[1],+m[2],+m[3],m[4]===undefined?Number.MAX_SAFE_INTEGER:+m[4]];
    if(!v.every(Number.isSafeInteger))throw Error('Invalid build');
    return v;
  }
  function newer(value){
    const a=versionParts(value),b=versionParts(running);
    for(let i=0;i<a.length;i++)if(a[i]!==b[i])return a[i]>b[i];
    return false;
  }
  function buildPage(){
    return btn('BACK',[14,12,90,30],{'data-app':'guide-log-0'})+
      btn('CLOSE',[376,12,90,30],{'data-app':'close'})+
      text(68,'BUILD '+running,'rbm-gold',20,440)+
      '<div id="rbm-status" role="status" style="position:absolute;'+UI.at(34,102,412,64)+';font-size:'+UI.gp(10)+';line-height:1.6;text-align:center">Check for a newer build when online.</div>'+
      btn('CHECK FOR UPDATES',[124,180,232,42],{'data-check':'1'});
  }
  function bindBuild(app){
    const status=app.querySelector('#rbm-status'),button=app.querySelector('[data-check]');
    let latest=null,busy=false;
    function ready(){
      try{
        return button.isConnected&&button.getClientRects().length&&window.RBC27Home?.state?.ready===true&&
          !window.RBC27Journey?.current?.()&&!window.RBC27Journey?.proMatch?.()&&
          !window.RBC27FranchiseMatch?.active?.()&&!window.RBSaveStorage?.unsavedWrites?.();
      }catch(e){return false;}
    }
    button.onclick=async e=>{
      e.stopPropagation();
      if(busy)return;
      if(latest){
        if(!ready()){status.textContent='Finish saving and return to the main menu first.';return;}
        if(!window.confirm('Install build '+latest+' and reload the game?')||!ready())return;
        const target=window.frameElement?.id==='game'?window.parent.location:window.location;
        const url=new URL(target.href);
        url.searchParams.set('refresh',latest);
        target.replace(url.href);
        return;
      }
      busy=true;
      status.textContent='Checking for updates...';
      const ctl=new AbortController(),timer=setTimeout(()=>ctl.abort(),7000);
      try{
        const url=new URL('../build-version.json',window.location.href);
        url.searchParams.set('check',Date.now().toString(36));
        const res=await fetch(url.href,{cache:'no-store',signal:ctl.signal});
        if(!res.ok)throw Error('Build unavailable');
        const {version}=await res.json();
        if(newer(version)){
          latest=version;
          status.textContent='Build '+version+' is available. Save before updating.';
          button.textContent='UPDATE NOW';
        }else status.textContent='You have the latest available build.';
      }catch(e){status.textContent='Could not check for updates. Try again when online.';}
      finally{clearTimeout(timer);busy=false;}
    };
  }
  function guide(view){
    const [,kind,index]=view.split('-'), data=kind==='log'?updates:mechanics;
    const i=Number(index),[tag,title,body]=data[i];
    const link=(label,x,y,w,to)=>btn(label,[x,y,w,30],{'data-app':to,...((to==='guide-'+kind+'-0')?{'data-current':'true'}:{})});
    return link('UPDATES',12,12,94,'guide-log-0')+link('GAME MECHANICS',112,12,150,'guide-play-0')+link('VOICES',268,12,98,'voices')+
      link('CLOSE',378,12,88,'close')+
      '<div class="rbc-ui-frame" style="'+UI.at(14,54,452,155)+'"></div>'+
      text(69,(kind==='log'?(i+1)+'/'+data.length+'   PATCH ':'')+tag+'  /  '+title,'rbm-gold',26,428)+
      '<div data-copy style="position:absolute;'+UI.at(40,94,400,107)+';font-size:'+UI.gp(10)+';line-height:1.6;text-align:center;overflow:auto">'+body+'</div>'+
      (i?link('PREV',14,222,90,'guide-'+kind+'-'+(i-1)):'')+
      (kind==='log'?link('BUILD '+running,139,222,202,'build'):link('GAME PLAN',135,222,210,'plan')+text(58,(i+1)+' / '+data.length,'rbm-gold',360,84))+
      (i+1<data.length?link('NEXT',376,222,90,'guide-'+kind+'-'+(i+1)):'');
  }
  function mount() {
    const home = document.getElementById("rbc-home");
    if (!home) return requestAnimationFrame(mount);
    const menu = document.createElement("div");
    menu.id = "rbm";
    menu.innerHTML = '<h1 style="' + UI.at(0, 10, 480) + '">RETRO BOWL ULTIMATE</h1><p style="' + UI.at(0, 31, 480) + '">BY JAXSON BUNCH</p>' +
      '<div class="rbc-ui-frame" style="' + UI.at(14, 52, 140, 202) + '"><div class="rbc-ui-ft"><span>TAZ NETWORK</span></div></div>' +
      '<img id="rbm-logo" src="icons/menu-logo.png" alt="" style="' + UI.at(56, 62, 56, 56) + '">' +
      '<p class="rbm-note" style="' + UI.at(14, 118, 140) + '">ORIGINAL MOD BY TFM</p>' +
      btn('UPDATES<br>&amp; MECHANICS',[22,175,124,35],{'data-app':'guide-log-0'}) +
      btn('COLLEGE ROSTERS',[22,136,124,31],{'data-app':'rosters'}) +
      (inApp ? "" : UI.button("<b>GET THE APP</b>", { cls: "rbm-small", attrs: { "data-app": "open", style: place([371, 172, 95, 40]) } })) +
      rows.map(([name, , caption, box], i) => UI.button("<b>" + name + "</b>" + (caption ? "<small>" + caption + "</small>" : ""),
        { cls: box[3] > 60 ? "rbm-big" : "rbm-small", attrs: { "data-row": String(i), style: place(box) } })).join("");
    home.querySelector(".rbc-ui-stage").appendChild(menu);
    const app = document.createElement("div");
    app.id = "rbm-app";
    menu.appendChild(app);
    menu.addEventListener("click", (e) => {
      const a = e.target.closest("[data-app]");
      if (a) {
        e.stopPropagation();
        let to = a.dataset.app;
        if(to==='plan-next'){window.RBPlan.cycle();to='plan';}
        if(to==='rosters'){window.RBCollege51?.open();return;}
        if(to==='voices'){window.RBBooth?.open();return;}
        /* Let a download link be followed before the screen changes under it. */
        setTimeout(() => {
          menu.classList.toggle("rbm-app-open", to !== "close");
          if(to==='plan'&&window.RBPlan){
            const p=window.RBPlan,n=p.choice;
            app.innerHTML=text(22,'GAME PLAN','rbm-gold',20,440)+
              btn(p.schemes[n]+'  >',[110,50,260,37],{'data-app':'plan-next'})+
              '<div style="position:absolute;'+UI.at(40,101,400,108)+';font-size:'+UI.gp(10)+';line-height:1.55;text-align:center">'+p.descriptions[n]+'<br><br>Tap the scheme to change it. Player careers use the coach’s adaptive plan.</div>'+
              btn('BACK',[20,222,114,30],{'data-app':'guide-play-0'});
            return;
          }
          if(to==="build"){app.innerHTML=buildPage();bindBuild(app);return;}
          app.innerHTML = to === "close" ? "" : to.startsWith("guide-") ? guide(to) : appScreen(to === "open" ? "list" : to);
        });
        return;
      }
      const b = e.target.closest("[data-row]");
      if (!b) return;
      e.stopPropagation();
      press(b.dataset.row);
    });
    /* These need the engine. The game's own buttons stay disabled until it is up
       and would swallow the click, so remember it and run it when ready. */
    const needsEngine = [0, 1, 2, 3, 5];
    const ready = () => !!window.RBC27Home?.state?.ready;
    let waiting = null;
    function press(row) {
      if (needsEngine.includes(Number(row)) && !ready()) {
        waiting = row;
        menu.querySelector('[data-row="' + row + '"]').classList.add("rbm-wait");
        return;
      }
      home.querySelector(rows[row][1])?.click();
    }
    const gold = "var(--rbu-gold,#b59b5f)";
    const css = document.createElement("style");
    css.textContent = "#rbc-home #rbh-toast{z-index:9;top:" + UI.gp(50) + "!important;bottom:auto!important}#rbm{position:absolute;inset:0}" +
      "#rbm h1,#rbm p,#rbm .rbc-ui-btn,#rbm .rbc-ui-frame,#rbm-logo{position:absolute;box-sizing:border-box}" +
      "#rbc-home:not(.rbh-show-slots) .rbc-ui-stage>:not(#rbm):not(#rbh-toast){display:none!important}" +
      "#rbc-home.rbh-show-slots #rbm{pointer-events:none}#rbc-home.rbh-show-slots #rbm>:not(h1){display:none}" +
      /* the save screen wears the same header as this menu */
      "#rbc-home.rbh-show-slots :is(.rbh-band,.rbh-title){display:none}" +
      /* save cards start level with the menu panels, clear of the subtitle */
      "#rbc-home.rbh-show-slots #rbh-slots{transform:translateY(" + UI.gp(6) + ")}" +
      "#rbc-home #rbh-heading{left:0!important;top:" + UI.gp(31) + "!important;width:100%;text-align:center;color:" + gold + ";font-size:" + UI.gp(7) + "}" +
      "#rbm-logo{object-fit:contain;image-rendering:pixelated}" +
      "#rbm h1,#rbm p{margin:0;text-align:center;font-weight:400}#rbm h1{font-size:" + UI.gp(17) + "}#rbm p{color:" + gold + ";font-size:" + UI.gp(7) + "}" +
      "#rbm p.rbm-note{line-height:1.6}" +
      "#rbm .rbc-ui-btn{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:" + UI.gp(4) + ";padding:0;font-size:" + UI.gp(9) + "}" +
      "#rbm .rbm-wait{opacity:.6;cursor:progress}#rbm .rbm-wait b::after{content:' ...'}" +
      "#rbm .rbc-ui-btn b{font-weight:400}#rbm .rbc-ui-btn small{color:" + gold + ";font-size:" + UI.gp(5.5) + "}" +
      "#rbm.rbm-app-open>:not(#rbm-app){display:none!important}#rbm-app{position:absolute;inset:0;pointer-events:none}#rbm-app>*{pointer-events:auto}" +
      "#rbm a.rbc-ui-btn{text-decoration:none;color:inherit}" +
      "#rbm p.rbm-t{font-size:" + UI.gp(6) + ";line-height:1.6;color:inherit}#rbm p.rbm-gold{color:" + gold + ";font-size:" + UI.gp(7) + "}" +
      "#rbm .rbm-big{gap:" + UI.gp(9) + ";font-size:" + UI.gp(13) + "}#rbm .rbm-small{white-space:nowrap;font-size:" + UI.gp(7.5) + "}";
    css.textContent+=`
      #rbm .rbm-big small{max-width:91%;line-height:1.6;font-size:.54em;color:#f1f6ff}
      #rbm-app [data-current]{--rbc-ui-line:#ffda77;color:#ffda77}
      #rbm-app [data-copy]{color:#eef6ff;text-wrap:pretty;overscroll-behavior:contain}
    `;
    document.head.appendChild(css);
    const btns = menu.querySelectorAll("[data-row]");
    let shown;
    (function sync() {
      if (waiting !== null && ready()) {
        const row = waiting;
        waiting = null;
        menu.querySelector(".rbm-wait")?.classList.remove("rbm-wait");
        press(row);
      }
      let saved = false;
      try { const S = window.RBC27Saves; saved = ["dynasty", "career"].some((m) => S.list(m).some((r) => !r.empty)); } catch (_) {}
      if (saved !== shown) {
        shown = saved;
        btns[0].style.display = saved ? "" : "none";
      }
      setTimeout(sync, waiting === null ? 500 : 100);
    })();
  }
  mount();
})();
