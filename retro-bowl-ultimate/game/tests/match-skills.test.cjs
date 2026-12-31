const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const src=fs.readFileSync(__dirname+'/../js/match-skills.js','utf8');
for(const level of ['college','NFL']){
 const mods={}, maps={1:{skill:10},2:{skill:5},3:{strength:9},4:{speed:9},5:{skill:9}};
 const c={gmldown:1,gmlkicking:0,gmlpossession:0}, master={gmlco_mode:level==='college',gmlgamepractice:0};
 const qb={id:101,gmlpmap:1,gmlposition:1,gmloffense:true,x:900,y:300};
 const defender={id:102,gmlpmap:5,gmlposition:8,gmloffense:false,x:920,y:300,gmlanim:0};
 const env={online:false,type:'clear'};
 let w={RBC27:{online:()=>env.online,master:()=>master,controller:()=>c,modifiers:n=>({add:(_,fn)=>mods[n]=fn})},
 RBC27Weather:{enabled:()=>true,type:()=>env.type,level:()=> 'pouring'},
 YYASSET_REF:n=>n,GetWithArray:n=>n===0x6d?[defender]:n===101?[qb]:[],
 ds_exists:m=>!!maps[m],ds_map_exists:(m,k)=>k in maps[m],ds_map_find_value:(m,k)=>maps[m][k]};
 vm.runInNewContext(src,{window:w});
 let api=w.RBC27MatchSkills;
 assert.equal(api.ability(qb),'POCKET COMPOSURE');
 let pressure=api.pressure(qb,c);assert.ok(pressure>0&&pressure<1);
 qb.gmlpmap=2;assert.ok(api.pressure(qb,c)>pressure);
 defender.x=1000;assert.equal(api.pressure(qb,c),0);
 defender.x=920;defender.gmlanim=4;assert.equal(api.pressure(qb,c),0);defender.gmlanim=0;
 let ball={gmlholder:101,gmlstate:2,gmldirec:0,gmlvelocity:10,gmlzvel:3.5};
 mods['pass.prepare'](null,{ball});ball.gmlstate=3;mods['pass.released'](null,{ball});
 assert.ok(ball.gmlvelocity<10&&ball.gmlvelocity>=9.3);
 let speed=ball.gmlvelocity;mods['pass.released'](null,{ball});assert.equal(ball.gmlvelocity,speed);
 assert.equal(api.wind(c),0);env.type='rain';let wind=api.wind(c);assert.ok(Math.abs(wind)>=0.45);assert.equal(api.wind(c),wind);
 assert.notEqual(mods['kick.direction'](0,{ball}),0);
 let back={gmlpmap:3,gmlposition:2,gmloffense:true,gmlstrength:10,gmlmy_tackle_limit:10};
 mods['ratings.matchSetup'](false,{player:back,cont:c});assert.equal(back.rbMatchAbility,'POWER BACK');assert.ok(back.gmlstrength>10);
 let wr={gmlpmap:4,gmlposition:4,gmloffense:true,gmlmy_accel:1};
 mods['ratings.matchSetup'](false,{player:wr,cont:c});assert.equal(wr.rbMatchAbility,'DEEP THREAT');assert.ok(wr.gmlmy_accel>1);
 assert.ok(mods['catch.reach'](0,{player:defender,cont:c})>0);
 env.online=true;assert.equal(api.pressure(qb,c),0);assert.equal(api.wind(c),0);assert.equal(mods['catch.reach'](0,{player:defender,cont:c}),0);
 env.online=false;master.gmlgamepractice=1;assert.equal(api.pressure(qb,c),0);assert.equal(api.wind(c),0);
 console.log(level+': pressure, positional ability, crosswind, one-pass effects and mode isolation passed');
}
