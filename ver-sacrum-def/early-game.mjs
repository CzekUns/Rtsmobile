// Pure simulation. World coordinates in metres; skills in integer hundredths.
export const CONFIG=Object.freeze({count:5,statMin:20,statMax:50,skillMax:10000,initialSkillMax:1000,builderMin:300,skillGain:25,spacing:2,speed:1.6,maxDistance:120,step:2,woodCost:5,workSeconds:15,gatherSeconds:4,zoneSize:96,zoneCapacity:20,zoneCooldown:300000,gatherAmount:5});
export const SKILLS=Object.freeze({build:'Costruzione',wood:'Raccolta legna'});
export function random(seed){let n=seed>>>0;return()=>{n=(Math.imul(n,1664525)+1013904223)>>>0;return n/4294967296}}
export const totalLevel=u=>Object.values(u.skills).reduce((a,b)=>a+b,0);
export const formatSkill=n=>(n/100).toFixed(2);
export const gain=(u,key)=>{u.skills[key]=Math.min(CONFIG.skillMax,u.skills[key]+CONFIG.skillGain)};
export const canBuild=u=>!!u&&!u.inside&&u.skills.build>=CONFIG.builderMin;
export const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
export function createGame(seed,origin,terrain,count=CONFIG.count){
 const rng=random(seed),int=(a,b)=>a+Math.floor(rng()*(b-a+1)),units=[];
 // Deterministic search, bounded to 1 km; no fabricated land.
 for(let ring=0;ring<=1000&&units.length<count;ring+=CONFIG.spacing){
  const n=ring===0?1:Math.max(8,Math.ceil(2*Math.PI*ring/CONFIG.spacing));
  for(let i=0;i<n&&units.length<count;i++){
   const angle=i*2*Math.PI/n,p={x:origin.x+Math.cos(angle)*ring,y:origin.y+Math.sin(angle)*ring};
   const t=terrain(p.x,p.y);if(!t.code||!t.walk||t.water||units.some(u=>distance(u,p)<CONFIG.spacing-.001))continue;
   const stats={STR:int(CONFIG.statMin,CONFIG.statMax),INT:int(CONFIG.statMin,CONFIG.statMax),STA:int(CONFIG.statMin,CONFIG.statMax)};
   const hp=Math.max(1,stats.STR+stats.STA);
   units.push({id:'u'+(units.length+1),name:'Giovane '+(units.length+1),...p,stats,skills:{build:int(0,CONFIG.initialSkillMax),wood:int(0,CONFIG.initialSkillMax)},hp,maxHp:hp,inside:null,order:null});
  }
 }
 if(units.length!==count)throw Error('Non è stato trovato un terreno di partenza valido');
 if(!units.some(canBuild))units[0].skills.build=CONFIG.builderMin;
 return {version:1,seed:seed>>>0,units,buildings:[],wood:0,zones:{},nextBuilding:1};
}

// P2: one selection and one order dispatcher; UI gestures do not mutate simulation.
export const emptySelection=()=>({units:[],building:null});
export function selectBox(game,project,rect){
 const [x0,y0,x1,y1]=rect;return {building:null,units:game.units.filter(u=>!u.inside).filter(u=>{const [x,y]=project(u);return x>=Math.min(x0,x1)&&x<=Math.max(x0,x1)&&y>=Math.min(y0,y1)&&y<=Math.max(y0,y1)}).map(u=>u.id)};
}
export function dispatch(game,selection,target,modified=false){
 if(modified)return {selection:emptySelection(),command:null};
 if(selection.units.length){
  const type=target.kind==='enemy'?'attack':target.kind==='building'?'enter':target.kind==='forest'?'gather':'move';
  return {selection,command:{type,units:[...selection.units],target}};
 }
 if(target.kind==='unit'&&game.units.some(u=>u.id===target.id&&!u.inside))return {selection:{units:[target.id],building:null},command:null};
 if(target.kind==='building')return {selection:{units:[],building:target.id},command:null};
 return {selection:emptySelection(),command:null};
}
