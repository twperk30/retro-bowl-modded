'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const C=require('../js/pb7bd4e3a3472db13b75d214aa17f53f420e711eb70e6bb3d8d9df99cff424289.js');
const csv=fs.readFileSync(path.join(__dirname,'../html5game/v2/nfl_rosters.csv'),'utf8');
C.loadRosterCsv(csv);
const state=C.create(C.SPECTATOR,'Roster test',1234);
assert.equal(state.teams.length,32);assert.ok(state.teams.every(t=>t.length===24));
const players=state.teams.flat();assert.equal(players.length,768);
assert.equal(new Set(players.map(p=>p.id)).size,768);assert.ok(players.every(p=>C.validBars(p.bars)));
const expected=[
  [
    "A.J. Brown",
    85
  ],
  [
    "Derrick Henry",
    92
  ],
  [
    "Trey Hendrickson",
    87
  ],
  [
    "Gunnar Helm",
    74
  ],
  [
    "Terry McLaurin",
    87
  ],
  [
    "Sonny Styles",
    83
  ],
  [
    "Reggie Virgil",
    72
  ],
  [
    "Kyren Williams",
    85
  ],
  [
    "D.J. Reed",
    83
  ],
  [
    "Kerby Joseph",
    87
  ],
  [
    "Keisean Nixon",
    78
  ],
  [
    "Will Fries",
    76
  ],
  [
    "Brett Thorson",
    78
  ],
  [
    "Chuba Hubbard",
    94
  ],
  [
    "Chase Young",
    92
  ],
  [
    "Graham Barton",
    83
  ]
];
for(const [name,ovr] of expected){const matches=players.filter(p=>p.name===name);assert.equal(matches.length,1,name);assert.equal(matches[0].ovr,ovr,name);}
assert.ok(state.teams.every(t=>t.map(p=>p.pos).join(',')===C.slots.join(',')));
C.validate(JSON.parse(JSON.stringify(state)));
console.log('Patch 37: 32 teams, 768 valid players, 16 calibrated game-native ratings and save validation PASS');
