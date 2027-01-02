const assert=require('node:assert/strict'),fs=require('fs'),vm=require('vm');
const game=__dirname+'/../game/',read=f=>fs.readFileSync(game+f,'utf8');
const hooks={},window={ds_exists:()=>true,ds_map_exists:(m,k)=>k in m,ds_map_find_value:(m,k)=>m[k],
  RBC27:{master:()=>({}),online:()=>false,modifiers:k=>({add:(id,fn)=>hooks[k]=fn})}};
const ctx=vm.createContext({window,root:window,ACTIVE:24,base:read('html5game/v2/community_rosters.csv'),extra:read('html5game/v2/year1_rosters.csv')});
for(const name of ['college51','match-skills'])vm.runInContext(read('js/'+name+'.js'),ctx);
const src=read('js/'+fs.readdirSync(game+'js').find(x=>x.startsWith('pe0e54')));
vm.runInContext(src.slice(src.indexOf('var communityPath='),src.indexOf('root.RBC27CommunityRosters='))+';loadCommunityCsv(base);',ctx);
const api=window.RBCollege51,original=new Map(api.schools);
vm.runInContext('loadCommunityCsv(base,extra)',ctx);
console.log(original.size,api.schools.size,[...api.schools.values()].flat().length);
for(const [school,rows] of api.schools){
 if(original.has(school))assert.deepEqual(rows,original.get(school));
 else assert.equal(new Set(rows.map(r=>r[1]+' '+r[2])).size,rows.length);
}
const cont={gmldown:1},map={fname:'Jeremiah',lname:'Smith',rb_year1_real_roster:1,skill:10},
 player={gmlposition:4,gmloffense:true,gmlpmap:map},match={player,cont};
const setup=()=>hooks['ratings.matchSetup'](false,match);
setup();
assert.equal(player.rbMatchAbility,'Secured Catch');
assert.equal(player.rbCollegeSignature.tier,4);
const reach=hooks['catch.reach'](10,match);
map.rb_nfl_field=1;setup();
assert.equal(player.rbCollegeSignature,null);
assert(reach>hooks['catch.reach'](10,match));
map.rb_nfl_field=0;map.rb_year1_real_roster=0;map.rb_dynasty_cpu_match=1;setup();
assert.equal(player.rbCollegeSignature.tier,4);
window.RBC27.online=()=>true;setup();assert.equal(player.rbCollegeSignature,null);
assert.equal(api.schools.size,146);
