// Pure simulation. World coordinates in metres; skills in integer hundredths.
export const CONFIG=Object.freeze({count:5,statMin:20,statMax:50,skillMax:10000,initialSkillMax:1000,builderMin:300,skillGain:25,spacing:2,speed:1.6,maxDistance:120,step:2,woodCost:5,workSeconds:15,gatherSeconds:4,zoneSize:96,zoneCapacity:20,zoneCooldown:300000,gatherAmount:5,hutCost:5,hutWorkSeconds:15,hutMaxLevel:3,staminaDrain:1,staminaRest:2,staminaOutdoorRest:.5,restRetrySeconds:3,unitSpacing:1,bodyRadius:.42,sleepRadius:.9,carryWeightPerWood:1,carryStrengthDivisor:5,loadedDrain:.45,depotRadius:2,logisticsRetry:1,totemWood:10,totemWorkSeconds:30,villageTiles:20,pathBonus:1.25,pathHalfWidth:.75,microWood:3,microWorkSeconds:10,agilityDefault:35,agilityScale:.01,fullLoadSlowdown:.35,carryWeightPerStone:2,stoneGatherAmount:2,warehouseWood:8,warehouseStone:4,warehouseSeconds:30,craftMin:300,practiceGain:100,practiceSeconds:5,fiberGatherAmount:3,carryWeightPerFiber:1,craftQueueMax:20,craftStockMicro:8,craftStockMedium:16,faunaCell:384,faunaRadius:180,faunaStep:.5,faunaChance:.5,huntSeconds:6,huntFood:2,foodGatherAmount:2,hungerRate:.15,rationRelief:40,plantSeconds:10,growSeconds:90,harvestSeconds:4,fieldFood:6,fieldSeed:2,loyaltyInitial:60,loyaltyInterval:10,loyaltyStep:2,tributeCooldown:60,foodDispatchInterval:2,foodPerOccupant:2,foodTripMax:4,seaSpeed:2.4,launchRange:16,seaRange:120,seaRest:.35});
export const SKILLS=Object.freeze({build:'Costruzione',wood:'Raccolta legna',stone:'Raccolta pietra',fiber:'Raccolta fibre',craft:'Artigianato',forage:'Raccolta alimentare',hunt:'Caccia',fish:'Pesca',farm:'Agricoltura'});
export function random(seed){let n=seed>>>0;return()=>{n=(Math.imul(n,1664525)+1013904223)>>>0;return n/4294967296}}
export const totalLevel=u=>Object.values(u.skills).reduce((a,b)=>a+b,0);
export const formatSkill=n=>(n/100).toFixed(2);
export const gain=(u,key)=>{u.skills[key]=Math.min(CONFIG.skillMax,u.skills[key]+CONFIG.skillGain)};
export const canBuild=u=>!!u&&!u.voyage&&!u.inside&&!u.resting&&u.stamina>0&&u.skills.build>=CONFIG.builderMin;
export const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
export function createGame(seed,origin,terrain,count=CONFIG.count,logistics=false){
 const rng=random(seed),int=(a,b)=>a+Math.floor(rng()*(b-a+1)),units=[];
 // Deterministic search, bounded to 1 km; no fabricated land.
 for(let ring=0;ring<=1000&&units.length<count;ring+=ring<24?CONFIG.spacing:32){
  const n=ring===0?1:Math.min(96,Math.max(8,Math.ceil(2*Math.PI*ring/CONFIG.spacing)));
  for(let i=0;i<n&&units.length<count;i++){
   const angle=i*2*Math.PI/n,p={x:origin.x+Math.cos(angle)*ring,y:origin.y+Math.sin(angle)*ring};
   const t=terrain(p.x,p.y);if(!t.code||t.code===1||!t.walk||t.water||units.some(u=>distance(u,p)<CONFIG.spacing-.001))continue;
   const stats={STR:int(CONFIG.statMin,CONFIG.statMax),INT:int(CONFIG.statMin,CONFIG.statMax),STA:int(CONFIG.statMin,CONFIG.statMax)};
   const hp=Math.max(1,stats.STR+stats.STA);
   units.push({id:'u'+(units.length+1),name:'Giovane '+(units.length+1),...p,stats,skills:{build:int(0,CONFIG.initialSkillMax),wood:int(0,CONFIG.initialSkillMax)},hp,maxHp:hp,stamina:stats.STA,resting:false,pausedOrder:null,restRetry:0,inside:null,order:null,gatherStop:null});
  }
 }
 if(units.length!==count)throw Error('Non è stato trovato un terreno di partenza valido');
 if(!units.some(canBuild))units[0].skills.build=CONFIG.builderMin;
 const g={version:1,seed:seed>>>0,units,buildings:[],wood:0,zones:{},nextBuilding:1};
 if(logistics){g.logistics=true;g.depots=[];g.nextDepot=1;for(const [i,u] of units.entries()){u.carriedWood=0;u.carriedStone=0;u.carriedFiber=0;u.skills.stone=0;u.skills.fiber=0;u.skills.craft=0;u.stats.AGI=20+Math.floor(random((seed>>>0)^Math.imul(i+1,0x9e3779b9))()*31)}}return g;
}

// P2: one selection and one order dispatcher; UI gestures do not mutate simulation.
export const emptySelection=()=>({units:[],building:null});
export function selectBox(game,project,rect){
 const [x0,y0,x1,y1]=rect;return {building:null,units:game.units.filter(u=>!u.inside).filter(u=>{const [x,y]=project(u);return x>=Math.min(x0,x1)&&x<=Math.max(x0,x1)&&y>=Math.min(y0,y1)&&y<=Math.max(y0,y1)}).map(u=>u.id)};
}
export function dispatch(game,selection,target,modified=false){
 if(modified)return {selection:emptySelection(),command:null};
 if(selection.units.length){
  const type=target.kind==='enemy'?'attack':target.kind==='building'?(game.buildings.some(b=>b.id===target.id&&b.status==='site')?'assist':'enter'):target.kind==='depot'?'deposit':(['forest','stone','fiber','wild','fish','shell','seed'].includes(target.kind))?'gather':target.kind==='animal'?'hunt':target.kind==='field'?'field':'move';
  return {selection,command:{type,units:[...selection.units],target}};
 }
 if(target.kind==='unit'&&game.units.some(u=>u.id===target.id&&!u.inside))return {selection:{units:[target.id],building:null},command:null};
 if(target.kind==='field'&&game.foodEnabled)return {selection:{units:[],building:null,field:target.id},command:null};
 if(target.kind==='building')return {selection:{units:[],building:target.id},command:null};
 if(target.kind==='depot'&&game.logistics)return {selection:{units:[],building:null,depot:target.id},command:null};
 return {selection:emptySelection(),command:null};
}

// P3: bounded local A*, metric movement, no teleportation.
export function route(from,to,walk,segment,options={}){
 const limit=options.limit??CONFIG.maxDistance;
 if(!Number.isFinite(to.x)||!Number.isFinite(to.y)||distance(from,to)>limit)return null;
 if(!walk(from.x,from.y)||!walk(to.x,to.y))return null;
 if(segment(from.x,from.y,to.x,to.y))return [{x:to.x,y:to.y}];
 const step=options.step??CONFIG.step,key=(x,y)=>x+':'+y,point=(x,y)=>({x:from.x+x*step,y:from.y+y*step});
 const open=[{i:0,j:0,g:0,f:distance(from,to),prev:null}],best=new Map([['0:0',0]]),passable=new Map(),edges=new Map();
 const cellWalk=(i,j,p)=>{const k=key(i,j);if(!passable.has(k))passable.set(k,walk(p.x,p.y));return passable.get(k)};
 const edgeWalk=(a,b,p,q)=>{const k=a<b?a+'|'+b:b+'|'+a;if(!edges.has(k))edges.set(k,segment(p.x,p.y,q.x,q.y));return edges.get(k)};
 for(let count=0;open.length&&count<(options.nodes??2400);count++){
  open.sort((a,b)=>a.f-b.f);const n=open.shift(),p=point(n.i,n.j);
  if(n.g!==best.get(key(n.i,n.j)))continue;
  if(distance(p,to)<=step*2&&segment(p.x,p.y,to.x,to.y)){const out=[{x:to.x,y:to.y}];let q=n;while(q.prev){out.unshift(point(q.i,q.j));q=q.prev}return out}
  for(const [di,dj] of [[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]]){
   const i=n.i+di,j=n.j+dj,next=point(i,j);if(distance(from,next)>limit+12||!cellWalk(i,j,next)||!edgeWalk(key(n.i,n.j),key(i,j),p,next))continue;
   const g=n.g+Math.hypot(di,dj)*step,k=key(i,j);if(g>=(best.get(k)??Infinity))continue;best.set(k,g);open.push({i,j,g,f:g+distance(next,to),prev:n});
  }
 }
 return null;
}
// Derived village paths. They are regenerated from geometry, never saved as terrain mutations.
export function villageWarehouses(game){const v=game?.village;if(!v)return [];return (game.depots||[]).filter(d=>{const r=depotFootprint(d)/5;const a=(d.x+d.y)*Math.SQRT1_2/5,b=(d.y-d.x)*Math.SQRT1_2/5;return d.warehouse&&a-r>=v.minA&&a+r<=v.maxA&&b-r>=v.minB&&b+r<=v.maxB})}
export function makeVillagePaths(game,world){
 const v=game?.village;if(!v)return [];
 const toWorld=(a,b)=>({x:(a-b)*5*Math.SQRT1_2,y:(a+b)*5*Math.SQRT1_2});
 const inArea=(x,y)=>{const a=(x+y)*Math.SQRT1_2/5,b=(y-x)*Math.SQRT1_2/5;return a>=v.minA&&a<=v.maxA&&b>=v.minB&&b<=v.maxB};
 const walk=(x,y)=>inArea(x,y)&&(world.trailWalk||world.walk)(x,y);
 const segment=(ax,ay,bx,by)=>walk(ax,ay)&&walk(bx,by)&&(world.trailSegment||world.segment)(ax,ay,bx,by);
 const hub=[[0,-.75],[.75,0],[0,.75],[-.75,0]].map(([a,b])=>toWorld(v.centerA+a,v.centerB+b)).find(p=>walk(p.x,p.y));if(!hub)return [];
 const trails=[],warehouses=villageWarehouses(game);
 for(const id of [...v.buildingIds,...warehouses.map(d=>d.id)]){const d=warehouses.find(d=>d.id===id),b=game.buildings.find(b=>b.id===id);if(!d&&(!b||isTotem(b)))continue;
  const points=(d?candidatePoints(d,1):world.access(b)).filter(p=>walk(p.x,p.y)).sort((a,b)=>distance(hub,a)-distance(hub,b));
  // Try a bounded number of access positions; don't connect through obstacles.
  let path=null;for(const end of points.slice(0,8)){path=route(hub,end,walk,segment,{limit:150});if(path)break}
  if(!path)continue;const nodes=[hub];for(const end of path){const start=nodes.at(-1),n=Math.max(1,Math.ceil(distance(start,end)/2));for(let i=1;i<=n;i++)nodes.push({x:start.x+(end.x-start.x)*i/n,y:start.y+(end.y-start.y)*i/n})}
  trails.push({id,points:nodes});
 }
 return trails;
}
const pointSegmentDistance=(x,y,a,b)=>{const dx=b.x-a.x,dy=b.y-a.y,d=dx*dx+dy*dy,t=d?Math.max(0,Math.min(1,((x-a.x)*dx+(y-a.y)*dy)/d)):0;return Math.hypot(x-a.x-t*dx,y-a.y-t*dy)};
export function onVillagePath(trails,x,y){return trails.some(t=>t.points.some((p,i)=>i>0&&pointSegmentDistance(x,y,t.points[i-1],p)<=CONFIG.pathHalfWidth))}
export function segmentTravelCost(a,b,road){const d=distance(a,b);if(!road||!d)return d;const n=Math.max(1,Math.ceil(d/.5));let cost=0;for(let i=0;i<n;i++){const f=(i+.5)/n;cost+=d/n/(road(a.x+(b.x-a.x)*f,a.y+(b.y-a.y)*f)?CONFIG.pathBonus:1)}return cost}
export function travelRoute(from,to,world){
 if(!Number.isFinite(to.x)||!Number.isFinite(to.y)||distance(from,to)>CONFIG.maxDistance||!world.walk(from.x,from.y)||!world.walk(to.x,to.y))return null;
 const base=route(from,to,world.walk,world.segment);
 const trails=world.trails?.()||[];if(!trails.length)return base;
 const road=world.road;const cost=points=>{let total=0,last=from;for(const p of points){total+=segmentTravelCost(last,p,road);last=p}return total};
 let best=base,bestCost=base?cost(base):Infinity;
 // Every trail begins at the same hub. Try short visible joins to the road network.
 const joins=p=>trails.flatMap((t,ti)=>t.points.map((q,i)=>({ti,i,q,d:distance(p,q)}))).filter(n=>n.d<=18).sort((a,b)=>a.d-b.d).slice(0,12).filter(n=>world.segment(p.x,p.y,n.q.x,n.q.y)).slice(0,4);
 const starts=joins(from),ends=joins(to);
 for(const a of starts)for(const b of ends){
  const A=trails[a.ti].points,B=trails[b.ti].points;
  const middle=a.ti===b.ti?(a.i<=b.i?A.slice(a.i,b.i+1):A.slice(b.i,a.i+1).reverse()):[...A.slice(0,a.i+1).reverse(),...B.slice(1,b.i+1)];
  const candidate=[...middle,{x:to.x,y:to.y}];let last=from,ok=true;
  for(const p of candidate){if(!world.segment(last.x,last.y,p.x,p.y)){ok=false;break}last=p}
  if(!ok)continue;const c=cost(candidate);if(c<bestCost-1e-6){best=candidate;bestCost=c}
 }
 return best;
}
export function approach(unit,candidates,world){
 for(const p of [...candidates].sort((a,b)=>distance(unit,a)-distance(unit,b))){
  if(!world.walk(p.x,p.y))continue;const path=travelRoute(unit,p,world);if(path)return path;
 }
 return null;
}
export function moveOrder(u,target,world){
 const path=travelRoute(u,target,world);if(!path)return false;
 u.order={type:'move',path};u.gatherStop=null;return true;
}
// Physical separation in metres, not exclusive occupation of a 5 m tile.
const bodyRadius=u=>u.voyage?1.1:u.resting&&!u.inside&&u.order?.type!=='rest'?CONFIG.sleepRadius:CONFIG.bodyRadius;
const clearance=(u,v)=>Math.max(CONFIG.unitSpacing,bodyRadius(u)+bodyRadius(v)+.08);
function freePoint(game,u,p,extra=[],margin=0){
 return !extra.some(q=>distance(p,q)<CONFIG.unitSpacing+margin-1e-6)&&!game.units.some(v=>{
  if(v===u||v.inside)return false;
  const end=v.order?.path?.at(-1);return distance(v,p)<clearance(u,v)+margin-1e-6||end&&distance(end,p)<clearance(u,v)+margin-1e-6;
 });
}
function candidatePoints(p,rings=4){
 const out=[{x:p.x,y:p.y}];
 for(let k=1;k<=rings;k++){const r=k*CONFIG.unitSpacing,n=Math.ceil(2*Math.PI*k);for(let i=0;i<n;i++){const a=i*2*Math.PI/n;out.push({x:p.x+r*Math.cos(a),y:p.y+r*Math.sin(a)})}}
 return out;
}
function freeApproach(game,u,points,world,extra=[]){
 return approach(u,points.filter(p=>freePoint(game,u,p,extra)),world);
}
function refreshAccessPath(game,u,world){
 const o=u.order;
 if(!o||!['enter','rest'].includes(o.type))return false;
 const b=game.buildings.find(b=>b.id===o.building);
 if(!b||b.status!=='complete'||b.occupants.length>=housingCapacity(b))return false;
 if(o.path?.length&&freePoint(game,u,o.path.at(-1)))return true;
 if(!o.path?.length&&freePoint(game,u,u)&&world.access(b).some(p=>distance(u,p)<1e-6))return true;
 const path=freeApproach(game,u,world.access(b),world);
 if(!path)return false;
 o.path=path;return true;
}
function gatherPath(game,u,target,world,resource='wood'){
 const key=zoneKey(target.x,target.y,resource);
 const points=candidatePoints(target,4).filter(p=>zoneKey(p.x,p.y,resource)===key&&resourceAt(world,resource,p.x,p.y));
 return approach(u,points.filter(p=>freePoint(game,u,p,[],.35)),world)||freeApproach(game,u,points,world);
}
// Physical logistics prototype. Numbers are deliberately provisional; no global
// stock is spendable in a logistics game. Legacy games retain their old rules.
export const carryingCapacity=u=>Math.max(1,Math.floor(u.stats.STR/CONFIG.carryStrengthDivisor));
export const carriedWood=u=>u.carriedWood??0;
export const carriedStone=u=>u.carriedStone??0;
export const carriedFiber=u=>u.carriedFiber??0;
export const carriedFood=u=>u.carriedFood??0;
export const carriedSeed=u=>u.carriedSeed??0;
export const nutritionFactor=u=>1-.2*Math.max(0,((u.hunger??0)-60)/40);
// Aggregate categories; recipes and unit weights are prototype balance, not historical measurements.
export const RECIPES=Object.freeze({
 hunting:Object.freeze({name:'Armi da caccia',wood:2,stone:1,fiber:0,weight:2,seconds:8}),
 nets:Object.freeze({name:'Reti',wood:0,stone:0,fiber:3,weight:2,seconds:8}),
 boats:Object.freeze({name:'Barche (kit smontato)',wood:5,stone:0,fiber:2,weight:4,seconds:15}),
 baskets:Object.freeze({name:'Ceste',wood:0,stone:0,fiber:2,weight:1,seconds:6}),
 farming:Object.freeze({name:'Attrezzi agricoli',wood:2,stone:1,fiber:1,weight:2,seconds:10})
});
export const toolCount=(u,id)=>u.tools?.[id]??0;
const toolWeight=u=>Object.keys(RECIPES).reduce((n,k)=>n+toolCount(u,k)*RECIPES[k].weight,0);
export const carriedWeight=u=>carriedWood(u)*CONFIG.carryWeightPerWood+carriedStone(u)*CONFIG.carryWeightPerStone+carriedFiber(u)*CONFIG.carryWeightPerFiber+carriedFood(u)+carriedSeed(u)+toolWeight(u);
export const loadFraction=u=>carriedWeight(u)?Math.min(1,carriedWeight(u)/carryingCapacity(u)):0;
export const unitSpeed=u=>CONFIG.speed*(1+((u.stats?.AGI??CONFIG.agilityDefault)-CONFIG.agilityDefault)*CONFIG.agilityScale)*(1-CONFIG.fullLoadSlowdown*loadFraction(u))*nutritionFactor(u);
const weightOf=r=>r==='stone'?CONFIG.carryWeightPerStone:r==='fiber'?CONFIG.carryWeightPerFiber:CONFIG.carryWeightPerWood;
const freeLoad=(u,r='wood')=>Math.max(0,Math.floor((carryingCapacity(u)-carriedWeight(u))/weightOf(r)));
const resourceAt=(w,r,x,y)=>r==='wood'?w.forest(x,y):!!w[r]?.(x,y);
const resourceOf=o=>o.resource??'wood';
const resourceName=r=>({wood:'legna',stone:'pietra',fiber:'fibre',wild:'piante selvatiche',fish:'pesce',shell:'molluschi',food:'cibo',seed:'sementi'}[r]??r);
const MATERIALS=['wood','stone','fiber'],CARGO=[...MATERIALS,'food','seed'];
const FOOD_SOURCES=['wild','fish','shell'];
const GATHER_FOOD=[...FOOD_SOURCES,'seed'];
const gatherSkill=r=>r==='fish'?'fish':GATHER_FOOD.includes(r)?'forage':r;
const gatherAllowed=(u,r)=>r!=='fish'||toolCount(u,'nets')>0&&toolCount(u,'boats')>0;
const carryKey=r=>({wood:'carriedWood',stone:'carriedStone',fiber:'carriedFiber',food:'carriedFood',wild:'carriedFood',fish:'carriedFood',shell:'carriedFood',seed:'carriedSeed'}[r]);
const carryAmount=(u,r)=>u[carryKey(r)]??0;
function addCarry(u,r,n){u[carryKey(r)]=carryAmount(u,r)+n}
function addTool(o,id,n){o.tools??={};o.tools[id]=(o.tools[id]??0)+n;if(!o.tools[id])delete o.tools[id];if(!Object.keys(o.tools).length)delete o.tools}
// Storage counts actual mass, including protected food and construction stock.
export const DEPOT_CAPACITIES=Object.freeze([50,150,500,1500,4500]);
export const DEPOT_NAMES=Object.freeze(['Punto di raccolta','Magazzino piccolo','Magazzino medio','Magazzino grande','Magazzino epico']);
export const depotFootprint=d=>Math.max(d.footprintRadius??CONFIG.depotRadius,d.upgradeJob?.radius??0);
export const warehouseRadius=tier=>[2,2,3,4,5][tier]??2;
export const depotTier=d=>d.warehouse?(d.warehouseTier??1):0;
export const depotCapacity=d=>DEPOT_CAPACITIES[depotTier(d)];
export function depotWeight(d){return CARGO.reduce((n,r)=>n+(d[r]??0)*weightOf(r),0)+toolWeight(d)+(d.reserveFood??0)+(d.upgradeJob?.wood??0)+(d.upgradeJob?.stone??0)*weightOf('stone')}
export const depotSpace=(game,d)=>game.storageEnabled?Math.max(0,depotCapacity(d)-depotWeight(d)):Infinity;
export function enableStorage(game){if(!game?.logistics)return false;game.storageEnabled=true;return true}
const unloadWeight=(u,includeTools=true)=>carriedWeight(u)-(includeTools?0:toolWeight(u));
function canUnload(game,u,d,includeTools=true){
 const room=depotSpace(game,d);
 return CARGO.some(r=>carryAmount(u,r)>0&&weightOf(r)<=room)||includeTools&&Object.keys(u.tools??{}).some(k=>toolCount(u,k)>0&&RECIPES[k].weight<=room);
}
function unload(game,u,d,includeTools=true){
 let room=depotSpace(game,d);
 for(const r of CARGO){
  const n=Math.min(carryAmount(u,r),Math.floor(room/weightOf(r)));
  if(n||r==='wood'||r==='stone')d[r]=(d[r]??0)+n;
  if(n||!['food','seed'].includes(r)||u[carryKey(r)]!==undefined)u[carryKey(r)]=carryAmount(u,r)-n;
  room-=n*weightOf(r);
 }
 if(includeTools)for(const id of Object.keys(u.tools??{})){
  const n=Math.min(toolCount(u,id),Math.floor(room/RECIPES[id].weight));if(n){addTool(d,id,n);addTool(u,id,-n);room-=n*RECIPES[id].weight}
 }
 return unloadWeight(u,includeTools)===0;
}
export const storedWood=g=>(g.depots||[]).reduce((n,d)=>n+d.wood,0);
export function createDepot(game,units,target,world){
 if(!game.logistics||!Number.isFinite(target.x)||!Number.isFinite(target.y))return 'Punto non valido';
 if(game.fields?.some(f=>{const a=(target.x+target.y)*Math.SQRT1_2/5,b=(target.y-target.x)*Math.SQRT1_2/5,dx=a-Math.max(f.a,Math.min(f.a+1,a)),dy=b-Math.max(f.b,Math.min(f.b+1,b));return Math.hypot(dx,dy)*5<=CONFIG.depotRadius}))return 'Punto di raccolta sul campo';
 if(game.depots.some(d=>distance(d,target)<depotFootprint(d)+CONFIG.depotRadius))return 'Punto di raccolta troppo vicino a un altro';
 if(!world.walk(target.x,target.y)||world.depotAllowed&&!world.depotAllowed(target.x,target.y))return 'Terreno non disponibile';
 const leader=units.find(u=>availableWorker(u)&&route(u,target,world.walk,world.segment));
 if(!leader)return 'Serve un giovane disponibile entro la distanza operativa';
 game.depots.push({id:'d'+game.nextDepot++,x:target.x,y:target.y,wood:0,stone:0});
 return '';
}
// A warehouse is an upgrade of a real collection point, never a new stockpile.
export function warehouseUpgrade(d){const tier=depotTier(d)+1;return tier<DEPOT_CAPACITIES.length?{tier,wood:CONFIG.warehouseWood*tier,stone:CONFIG.warehouseStone*tier,seconds:CONFIG.warehouseSeconds*tier}:null}
export function warehouseReason(game,u,d,world){
 if(!game.logistics||!d||!game.depots.includes(d)||d.warehouse&&!game.storageEnabled||!warehouseUpgrade(d))return 'Punto di raccolta non evolvibile';
 if(!canBuild(u)||busyBuilder(u))return 'Serve un costruttore disponibile';
 if(d.upgradeJob?.builderId)return 'Magazzino già in costruzione';
 const radius=d.upgradeJob?.radius??warehouseRadius(warehouseUpgrade(d).tier);
 if(d.reserveFood&&game.village){const v=game.village,a=(d.x+d.y)*Math.SQRT1_2/5,b=(d.y-d.x)*Math.SQRT1_2/5,r=radius/5;if(a-r<v.minA||a+r>v.maxA||b-r<v.minB||b+r>v.maxB)return 'Libera la riserva prima di ampliare oltre il villaggio'}
 if(game.depots.some(o=>o!==d&&distance(o,d)<depotFootprint(o)+radius)||world.warehouseAllowed&&!world.warehouseAllowed(d,radius))return 'Spazio attorno al deposito non adatto al magazzino';
 const next=warehouseUpgrade(d);if(!d.upgradeJob&&(d.wood<next.wood||(d.stone??0)<next.stone))return 'Servono '+next.wood+' legna e '+next.stone+' pietra già depositate';
 return '';
}
export function startWarehouse(game,u,d,world){
 const reason=warehouseReason(game,u,d,world);if(reason)return reason;
 const path=depotPath(game,u,d,world);if(!path)return 'Deposito non raggiungibile';
 stopOrder(game,u);
 if(!d.upgradeJob){const next=warehouseUpgrade(d);d.wood-=next.wood;d.stone-=next.stone;d.upgradeJob={builderId:null,progress:0,wood:next.wood,stone:next.stone,contributors:[]};if(game.storageEnabled){d.upgradeJob.targetTier=next.tier;d.upgradeJob.radius=warehouseRadius(next.tier)}}
 d.upgradeJob.builderId=u.id;u.order={type:'warehouse',depot:d.id,path};return '';
}
export function cancelWarehouse(game,d){
 const j=d?.upgradeJob;if(!j||!game.depots.includes(d))return false;
 for(const u of game.units){if(u.order?.type==='warehouse'&&u.order.depot===d.id)u.order=null;if(u.pausedOrder?.type==='warehouse'&&u.pausedOrder.depot===d.id)u.pausedOrder=null}
 d.wood+=j.wood;d.stone=(d.stone??0)+j.stone;delete d.upgradeJob;return true;
}
function depotPath(game,u,d,world){return freeApproach(game,u,candidatePoints(d,1).filter(p=>distance(p,d)<=CONFIG.depotRadius),world)}
function findDepot(game,u,world,stock=false,preferred=null,accept=()=>true){
 const depots=[...game.depots].filter(d=>(!stock||d.wood>0)&&accept(d)).sort((a,b)=>(a.id===preferred?-1:b.id===preferred?1:distance(a,u)-distance(b,u)));
 for(const d of depots){const path=depotPath(game,u,d,world);if(path)return {d,path}}
 return null;
}
function findDeposit(game,u,world,preferred=null,includeTools=true){return findDepot(game,u,world,false,preferred,d=>!game.storageEnabled||canUnload(game,u,d,includeTools))}
export const isArtisan=u=>(u?.skills?.craft??0)>=CONFIG.craftMin;
export function practiceCraft(game,u,d,world){
 if(!game.logistics||!availableWorker(u)||busyBuilder(u)||isArtisan(u)||!game.depots.includes(d)||d.wood<1)return 'Serve un giovane inesperto disponibile e legna depositata';
 const path=depotPath(game,u,d,world);if(!path)return 'Deposito non raggiungibile';
 stopOrder(game,u);u.order={type:'practice',depot:d.id,path,remaining:CONFIG.practiceSeconds};return '';
}
// Pending orders, current materials, and finished stock are separate local inventories.
export const craftStockWeight=b=>toolWeight(b);
export const craftStockCapacity=b=>prestigeStats(b?.catalogId)?.stock??CONFIG.craftStockMedium;
const newCraftJob=item=>({item,wood:0,stone:0,fiber:0,progress:0});
function promoteCraft(b){if(!b.craftJob&&b.craftQueue?.length){b.craftJob=newCraftJob(b.craftQueue.shift());if(!b.craftQueue.length)delete b.craftQueue;return true}return false}
export function startCraft(game,b,item){
 if(!game.logistics||!game.buildings.includes(b)||b.status!=='complete'||b.function!=='craft'||!isArtisan(game.units.find(u=>u.id===b.managerId&&u.inside===b.id))||!Object.hasOwn(RECIPES,item))return 'Serve un laboratorio gestito da un artigiano';
 if((b.craftQueue?.length??0)+(b.craftJob?1:0)>=CONFIG.craftQueueMax)return 'Coda piena';
 if(!b.craftJob)b.craftJob=newCraftJob(item);else (b.craftQueue??=[]).push(item);return '';
}
export function removeCraftOrder(b,index){if(!Number.isInteger(index)||index<0||index>=(b.craftQueue?.length??0))return false;b.craftQueue.splice(index,1);if(!b.craftQueue.length)delete b.craftQueue;return true}
const craftReady=j=>MATERIALS.every(r=>j[r]===RECIPES[j.item][r]);
function craftSource(game,u,world,resource){
 for(const d of [...game.depots].filter(d=>(d[resource]??0)>0).sort((a,b)=>distance(a,u)-distance(b,u))){const path=depotPath(game,u,d,world);if(path)return {d,path}}
 return null;
}
function releaseCraftHauler(b,u){if(b?.craftHaulerId===u.id)delete b.craftHaulerId}
function craftPlan(game,u,o,world){
 const b=game.buildings.find(b=>b.id===o.building),j=b?.craftJob;
 if(!b||b.craftHaulerId!==u.id){stopOrder(game,u);return false}
 const go=(phase,path,extra={})=>{Object.assign(o,{phase,path,...extra});return true};
 const access=()=>freeApproach(game,u,world.access(b),world);
 const unloadFirst=()=>{const found=findDeposit(game,u,world);return found?go('unload',found.path,{depot:found.d.id}):false};
 const hasStock=o.mode!=='inputs'&&Object.keys(b.tools??{}).length>0;
 if(o.delivering){const found=findDeposit(game,u,world);if(found)return go('external',found.path,{depot:found.d.id});return go('waiting',[],{retry:CONFIG.logisticsRetry})}
 if(hasStock){
  const free=carryingCapacity(u)-carriedWeight(u),fit=Object.keys(b.tools).some(k=>RECIPES[k].weight<=free);
  if(fit){const path=access();if(path)return go('output',path)}
  else if(carriedWeight(u)&&unloadFirst())return true;
 }
 if(o.selfReturn&&!hasStock){
  releaseCraftHauler(b,u);const path=access();u.order=path?{type:'craft-return',building:b.id,path}:null;return !!path;
 }
 if(j&&!o.selfReturn&&o.mode!=='outputs'&&!craftReady(j)){
  const recipe=RECIPES[j.item];
  if(MATERIALS.some(r=>j[r]<recipe[r]&&carryAmount(u,r)>0)){const path=access();if(path)return go('delivery',path)}
  else{for(const r of MATERIALS){if(j[r]>=recipe[r]||!freeLoad(u,r))continue;const found=craftSource(game,u,world,r);if(found)return go('pickup',found.path,{depot:found.d.id,resource:r})}
   if(carriedWeight(u)&&unloadFirst())return true}
 }
 if(!j&&!hasStock&&!o.delivering){releaseCraftHauler(b,u);u.order=null;return false}
 if(o.delivering){const found=findDeposit(game,u,world);if(found)return go('external',found.path,{depot:found.d.id})}
 return go('waiting',[],{retry:CONFIG.logisticsRetry});
}
export function assignCraftHauler(game,b,u,world,mode='both'){
 if(!game.logistics||!['both','inputs','outputs'].includes(mode)||!b||!game.buildings.includes(b)||(!b.craftJob&&!Object.keys(b.tools??{}).length)||b.craftHaulerId||!availableWorker(u)||busyBuilder(u))return 'Serve un trasportatore libero';
 const weights=Object.keys(b.tools??{}).map(k=>RECIPES[k].weight);if(b.craftJob)weights.push(RECIPES[b.craftJob.item].weight);
 if(mode!=='inputs'&&weights.length&&Math.min(...weights)>carryingCapacity(u))return 'Capacità insufficiente';
 stopOrder(game,u);b.craftHaulerId=u.id;u.order={type:'craft-haul',building:b.id,path:[],phase:'waiting',mode};craftPlan(game,u,u.order,world);return '';
}
export function selfDeliverCraft(game,b,u,world){
 if(!game.logistics||!b||!u||b.craftHaulerId||!Object.keys(b.tools??{}).some(k=>RECIPES[k].weight<=carryingCapacity(u))||b.managerId!==u?.id||u.inside!==b.id||!isArtisan(u))return 'Nessun prodotto ritirabile o gestore non disponibile';
 if(!findDepot(game,{...u,...world.access(b)[0]},world,false))return 'Nessun deposito raggiungibile';
 if(!exitBuilding(game,u,b,world))return 'Nessuna uscita libera';
 b.craftHaulerId=u.id;u.order={type:'craft-haul',building:b.id,path:[],phase:'waiting',selfReturn:true,mode:'outputs'};craftPlan(game,u,u.order,world);return '';
}
function craftHaulTick(game,u,o,seconds,world,events){
 const b=game.buildings.find(b=>b.id===o.building),j=b?.craftJob;
 if(!b||b.craftHaulerId!==u.id){stopOrder(game,u);return}
 const recipe=j&&RECIPES[j.item],d=game.depots.find(d=>d.id===o.depot);
 if(o.phase==='waiting'){o.retry=Math.max(0,(o.retry??0)-seconds);if(o.retry>0)return}
 else if(o.phase==='pickup'&&j&&d&&distance(u,d)<=CONFIG.depotRadius+1e-6){
  const r=o.resource,n=Math.max(0,Math.min(d[r]??0,freeLoad(u,r),recipe[r]-j[r]));d[r]=(d[r]??0)-n;addCarry(u,r,n);
 }else if(['unload','external'].includes(o.phase)&&d&&distance(u,d)<=CONFIG.depotRadius+1e-6){const done=unload(game,u,d);if(o.delivering)o.delivering=!done}
 else if(['delivery','output'].includes(o.phase)&&world.access(b).some(p=>distance(u,p)<.01)){
  if(o.phase==='delivery'&&j){for(const r of MATERIALS){const n=Math.max(0,Math.min(carryAmount(u,r),recipe[r]-j[r]));addCarry(u,r,-n);j[r]+=n}j.returnPoint={x:u.x,y:u.y}}
  if(o.phase==='output'){
   for(const id of Object.keys(b.tools??{})){const n=Math.min(toolCount(b,id),Math.floor((carryingCapacity(u)-carriedWeight(u))/RECIPES[id].weight));if(n>0){addTool(b,id,-n);addTool(u,id,n);o.delivering=true;events.push(u.name+': ritira '+n+' '+RECIPES[id].name)}}
   if(o.delivering){const found=findDeposit(game,u,world);if(found){Object.assign(o,{phase:'external',depot:found.d.id,path:found.path});return}}
  }
 }
 if(o.delivering){const found=findDeposit(game,u,world);if(found){Object.assign(o,{phase:'external',depot:found.d.id,path:found.path});return}}
 craftPlan(game,u,o,world);
}
export function cancelCraft(game,b){
 const j=b?.craftJob;if(!j||!game.buildings.includes(b))return false;
 if(MATERIALS.some(r=>j[r]>0)){const p=j.returnPoint;if(!p)return false;let d=game.depots.find(d=>distance(d,p)<1e-6);if(!d){d={id:'d'+game.nextDepot++,x:p.x,y:p.y,wood:0,stone:0};game.depots.push(d)}for(const r of MATERIALS)d[r]=(d[r]??0)+j[r]}
 // Stop a stale input trip, but retain stock and queued orders.
 const u=game.units.find(u=>u.id===b.craftHaulerId);if(u){stopOrder(game,u)}
 delete b.craftJob;promoteCraft(b);return true;
}
export function requestTool(game,u,d,item,world){
 if(!game.logistics||!availableWorker(u)||busyBuilder(u)||!game.depots.includes(d)||!Object.hasOwn(RECIPES,item)||!toolCount(d,item)||carryingCapacity(u)-carriedWeight(u)<RECIPES[item].weight)return 'Utensile o capacità non disponibile';
 const path=depotPath(game,u,d,world);if(!path)return 'Deposito non raggiungibile';
 stopOrder(game,u);u.order={type:'tool-pickup',depot:d.id,item,path};return '';
}
function craftManagerTick(game,u,b,seconds,world,events){
 const j=b?.craftJob;if(b?.function!=='craft'||b.managerId!==u.id||!isArtisan(u))return false;
 const rest=()=>{if(!exitBuilding(game,u,b,world))return false;u.order={type:'craft-return',building:b.id,path:[]};beginRest(u);events.push(u.name+': riposo, rientro automatico al laboratorio');return true};
 if(u.stamina<=1e-8)return rest();
 if(!j||!craftReady(j))return false;
 const recipe=RECIPES[j.item];if(craftStockWeight(b)+recipe.weight>craftStockCapacity(b))return false;
 const worked=Math.min(seconds*nutritionFactor(u),u.stamina/CONFIG.staminaDrain,(1-j.progress)*recipe.seconds);
 if(worked>0){j.progress=Math.min(1,j.progress+worked/recipe.seconds);u.stamina=Math.max(0,u.stamina-worked*CONFIG.staminaDrain)}
 if(j.progress>=1-1e-8){addTool(b,j.item,1);delete b.craftJob;promoteCraft(b);gain(u,'craft');events.push(recipe.name+' nel deposito interno del laboratorio')}
 // A manager must actually be inside: leave and revoke role before rest, preserving the job.
 if(u.stamina<=1e-8&&rest())return true;
 return worked>0;
}
// Food and fauna are enabled additively in the logistics preview. Counts and
// timings are game prototype parameters, not reconstructed historical densities.
export function enableFood(game){
 if(!game.logistics)return false;
 game.foodEnabled=true;game.fauna??=[];game.faunaCells??={};game.faunaClock??=0;game.fields??=[];game.nextField??=1;
 for(const u of game.units){u.carriedFood??=0;u.carriedSeed??=0;u.skills.farm??=0;u.hunger??=0;u.skills.forage??=0;u.skills.hunt??=0;u.skills.fish??=0}
 return true;
}
export function updateFauna(game,seconds,world){
 if(!game.foodEnabled||!world.faunaHabitat)return false;
 game.faunaClock+=seconds;if(game.faunaClock<CONFIG.faunaStep-1e-8)return false;const dt=Math.min(1,game.faunaClock);game.faunaClock=0;
 const size=CONFIG.faunaCell,cells=new Set(),active=game.units.filter(u=>!u.inside);
 for(const u of active){const a=Math.floor(u.x/size),b=Math.floor(u.y/size);for(let dx=-1;dx<=1;dx++)for(let dy=-1;dy<=1;dy++)cells.add((a+dx)+':'+(b+dy))}
 let changed=false;
 // A bounded number of deterministic candidate points per visited cell.
 for(const key of cells){if(Object.hasOwn(game.faunaCells,key))continue;const [a,b]=key.split(':').map(Number),rng=random(game.seed^Math.imul(a,73856093)^Math.imul(b,19349663));
  if(rng()>CONFIG.faunaChance){game.faunaCells[key]=true;changed=true;continue}
  let unknown=false,found=null;
  for(let n=0;n<12;n++){const x=(a+.15+.7*rng())*size,y=(b+.15+.7*rng())*size,kind=world.faunaHabitat(x,y);if(kind===undefined){unknown=true;continue}if(['deer','boar'].includes(kind)&&world.walk(x,y)){found={id:'f:'+key,kind,x,y,homeX:x,homeY:y,count:2+Math.floor(rng()*3),angle:rng()*Math.PI*2,turn:5+rng()*5,turns:0};break}}
  if(found){game.fauna.push(found);game.faunaCells[key]=true;changed=true}else if(!unknown){game.faunaCells[key]=true;changed=true}
 }
 for(const a of game.fauna){if(!a.count||!active.some(u=>distance(u,a)<=CONFIG.faunaRadius))continue;
  a.turn-=dt;if(a.turn<=0){a.turns++;const r=random(game.seed^Math.imul(a.turns,1664525)^Math.floor(a.homeX)^Math.floor(a.homeY));a.angle+=(r()-.5)*Math.PI*1.5;a.turn=4+r()*6}
  const x=a.x+Math.cos(a.angle)*.45*dt,y=a.y+Math.sin(a.angle)*.45*dt;
  if(Math.hypot(x-a.homeX,y-a.homeY)>35||world.faunaHabitat(x,y)!==a.kind||!world.segment(a.x,a.y,x,y)){a.angle+=Math.PI;a.turn=2}else{a.x=x;a.y=y}
  changed=true;
 }
 return changed;
}
function huntPlan(game,u,o,world){
 const a=game.fauna.find(a=>a.id===o.animal);
 if(!a?.count||freeLoad(u,'food')<CONFIG.huntFood){
  if(CARGO.some(r=>carryAmount(u,r)>0)&&sendDeposit(game,u,o,world))return true;
  u.order=null;return false;
 }
 const points=candidatePoints(a,2.2).filter(p=>distance(p,a)<=3),path=freeApproach(game,u,points,world);
 if(!path){u.order=null;return false}o.phase='hunt';o.path=path;return true;
}
export function huntOrder(game,u,target,world){
 if(!game.foodEnabled||!availableWorker(u)||!toolCount(u,'hunting')||carryingCapacity(u)-toolWeight(u)<CONFIG.huntFood)return false;
 const a=game.fauna.find(a=>a.id===target.id&&a.count);if(!a||!findDepot(game,{...u,x:a.x,y:a.y},world,false))return false;
 const path=freeApproach(game,u,candidatePoints(a,2.2).filter(p=>distance(p,a)<=3),world);if(!path)return false;
 stopOrder(game,u);u.order={type:'hunt',animal:a.id,remaining:CONFIG.huntSeconds,phase:'hunt',path};
 if(freeLoad(u,'food')<CONFIG.huntFood&&!sendDeposit(game,u,u.order,world)){u.order=null;return false}return true;
}
// Optional recurring food duties use the same physical orders as manual supply.
// No active task is preempted; roles persist, the scheduler clock is transient.
export function enableFoodDistribution(game){
 if(!game?.logistics||!game.foodEnabled)return false;game.foodDistributionEnabled=true;return true;
}
export function setFoodCourier(game,u,enabled){
 if(!game?.foodDistributionEnabled||!game.units.includes(u)||typeof enabled!=='boolean')return false;
 if(enabled)u.foodCourier=true;else{delete u.foodCourier;for(const k of ['order','pausedOrder'])if(u[k]?.autoSupply&&u[k].type==='food-delivery')u[k]=null}
 return true;
}
export function setAutoRations(game,u,enabled){
 if(!game?.foodDistributionEnabled||!game.units.includes(u)||typeof enabled!=='boolean')return false;
 if(enabled)delete u.autoRations;else{u.autoRations=false;for(const k of ['order','pausedOrder'])if(u[k]?.autoSupply&&u[k].type==='ration')u[k]=null}
 return true;
}
const idleForFood=u=>availableWorker(u)&&!u.order&&!u.pausedOrder;
function foodResidents(game,b){
 return b?.status==='complete'&&!isTotem(b)?game.units.filter(u=>u.inside===b.id):[];
}
export function foodDemand(game,b){
 const residents=foodResidents(game,b),target=residents.length*CONFIG.foodPerOccupant;
 const need=Math.max(0,target-(b?.food??0)),hunger=residents.length?Math.floor(Math.max(...residents.map(u=>u.hunger??0))):0;
 return {residents:residents.length,target,need,hunger};
}
const assignedFood=(game,b)=>game.units.some(u=>[u.order,u.pausedOrder].some(o=>o?.type==='food-delivery'&&o.building===b.id));
function foodSource(game,u,world,b=null){
 // The outward leg and onward access must both be reachable. Fiscal reserves
 // are never part of ordinary food, including when the building is in a village.
 for(const d of [...game.depots].filter(d=>(d.food??0)>0).sort((a,b)=>distance(a,u)-distance(b,u))){
  const path=depotPath(game,u,d,world);if(!path)continue;
  if(b&&!approach(path.at(-1),world.access(b),world))continue;
  return {d,path};
 }
 return null;
}
export function distributionSummary(game){
 if(!game?.foodDistributionEnabled)return null;
 const buildings=game.buildings.filter(b=>foodResidents(game,b).length>0).map(b=>({id:b.id,...foodDemand(game,b),food:b.food??0,assigned:assignedFood(game,b)}));
 return {couriers:game.units.filter(u=>u.foodCourier).map(u=>({id:u.id,name:u.name,activity:activity(u)})),buildings,need:buildings.reduce((n,b)=>n+b.need,0),stock:game.depots.reduce((n,d)=>n+(d.food??0),0)};
}
const foodDispatchClock=new WeakMap();
export function dispatchFood(game,seconds,world){
 if(!game?.foodDistributionEnabled||!Number.isFinite(seconds)||seconds<=0)return false;
 const clock=(foodDispatchClock.get(game)??0)+seconds;
 if(clock<CONFIG.foodDispatchInterval){foodDispatchClock.set(game,clock);return false}
 foodDispatchClock.set(game,clock%CONFIG.foodDispatchInterval);
 let changed=false;
 // Idle outdoor villagers may fetch a personal ration; explicit jobs always win.
 for(const u of game.units){
  if(!idleForFood(u)||u.autoRations===false||u.hunger<CONFIG.rationRelief||carriedFood(u)>0||freeLoad(u,'food')<1)continue;
  const source=foodSource(game,u,world);if(!source)continue;
  u.order={type:'ration',depot:source.d.id,path:source.path,autoSupply:true};changed=true;
 }
 // Only explicitly appointed couriers receive recurring delivery duties.
 for(const u of game.units){
  if(!u.foodCourier||!idleForFood(u)||carryingCapacity(u)-toolWeight(u)<1)continue;
  const targets=game.buildings.map(b=>({b,...foodDemand(game,b)})).filter(t=>t.need>0&&!assignedFood(game,t.b))
   .sort((a,b)=>b.hunger-a.hunger||b.need-a.need||a.b.id.localeCompare(b.b.id));
  for(const {b} of targets){
   const path=carriedFood(u)>0?freeApproach(game,u,world.access(b),world):null;
   if(carriedFood(u)>0?!path:(!freeLoad(u,'food')||!foodSource(game,u,world,b)))continue;
   u.order={type:'food-delivery',building:b.id,path:[],phase:'waiting',autoSupply:true};
   foodDeliveryPlan(game,u,u.order,world);changed=true;break;
  }
 }
 return changed;
}
export function requestRation(game,u,d,world){
 if(!game.foodEnabled||!availableWorker(u)||busyBuilder(u)||!game.depots.includes(d)||(d.food??0)<1||freeLoad(u,'food')<1)return 'Serve cibo depositato e spazio nel carico';
 const path=depotPath(game,u,d,world);if(!path)return 'Deposito non raggiungibile';
 stopOrder(game,u);u.order={type:'ration',depot:d.id,path};return '';
}
export function deliverRations(game,u,b,world){
 if(!game.foodEnabled||!availableWorker(u)||busyBuilder(u)||!game.buildings.includes(b)||b.status!=='complete'||isTotem(b)||carryingCapacity(u)-toolWeight(u)<1)return 'Serve un giovane disponibile e un edificio abitabile';
 stopOrder(game,u);u.order={type:'food-delivery',building:b.id,path:[],phase:'waiting'};foodDeliveryPlan(game,u,u.order,world);return '';
}
function foodDeliveryPlan(game,u,o,world){
 const b=game.buildings.find(b=>b.id===o.building);
 if(!b||o.autoSupply&&!foodDemand(game,b).need){u.order=null;return}
 if(carriedFood(u)>0){const path=freeApproach(game,u,world.access(b),world);if(path){Object.assign(o,{phase:'delivery',path});return}}
 else if(!freeLoad(u,'food')){const found=findDeposit(game,u,world,null,false);if(found){Object.assign(o,{phase:'unload',depot:found.d.id,path:found.path});return}}
 else {const source=foodSource(game,u,world,o.autoSupply?b:null);if(source){Object.assign(o,{phase:'pickup',depot:source.d.id,path:source.path});return}}
 Object.assign(o,{phase:'waiting',path:[],retry:1});
}
function foodDeliveryTick(game,u,o,seconds,world,events){
 const target=game.buildings.find(b=>b.id===o.building);if(o.autoSupply&&(!u.foodCourier||!foodDemand(game,target).need)){u.order=null;return}
 if(o.phase==='waiting'){o.retry=Math.max(0,(o.retry??0)-seconds);if(o.retry>0)return}
 if(o.phase==='unload'){const d=game.depots.find(d=>d.id===o.depot);if(d&&distance(u,d)<=CONFIG.depotRadius+1e-6)unload(game,u,d,false)}
 if(o.phase==='pickup'){const d=game.depots.find(d=>d.id===o.depot);if(d&&distance(u,d)<=CONFIG.depotRadius+1e-6){const n=Math.min(d.food??0,freeLoad(u,'food'),CONFIG.foodTripMax,o.autoSupply?foodDemand(game,target).need:Infinity);d.food=(d.food??0)-n;u.carriedFood+=n}}
 if(o.phase==='delivery'){const b=game.buildings.find(b=>b.id===o.building);if(b&&world.access(b).some(p=>distance(p,u)<.01)&&carriedFood(u)){const n=Math.min(carriedFood(u),o.autoSupply?foodDemand(game,b).need:Infinity);b.food=(b.food??0)+n;u.carriedFood-=n;u.order=null;if(n)events.push(u.name+': '+n+' razioni consegnate');return}}
 foodDeliveryPlan(game,u,o,world);
}
function nutritionTick(game,u,seconds,events){
 const old=u.hunger;u.hunger=Math.min(100,u.hunger+seconds*CONFIG.hungerRate);
 if(u.hunger>=CONFIG.rationRelief){
  const b=u.inside?game.buildings.find(b=>b.id===u.inside):null;
  // Consumption is local: personal cargo or actual stock in the occupied building.
  if(carriedFood(u)>0){u.carriedFood--;u.hunger=Math.max(0,u.hunger-CONFIG.rationRelief);events.push(u.name+': consuma una razione')}
  else if((b?.food??0)>0){b.food--;u.hunger=Math.max(0,u.hunger-CONFIG.rationRelief);events.push(u.name+': consuma una razione nell’edificio')}
 }
 return Math.floor(old)!==Math.floor(u.hunger);
}
// Cultivation is a separate, walkable plot, not a neutral building. Seeds
// are physically gathered, planted, and recovered from harvest.
export const fieldCenter=(a,b)=>({x:(a-b)*5*Math.SQRT1_2+0,y:(a+b+1)*5*Math.SQRT1_2});
export function fieldAt(game,a,b){return game.fields?.find(f=>f.a===a&&f.b===b)}
function fieldPath(game,u,f,world){return freeApproach(game,u,candidatePoints(f,1.4).filter(p=>distance(p,f)<=2),world)}
function fieldPlan(game,u,o,world){
 const f=game.fields.find(f=>f.id===o.field);if(!f||f.workerId!==u.id){u.order=null;return false}
 if(o.type==='plant'){
  if(f.sown||carriedSeed(u)>0){const path=fieldPath(game,u,f,world);if(path){Object.assign(o,{phase:'plant',path});return true}}
  else if(freeLoad(u,'seed')>0){for(const d of [...game.depots].filter(d=>(d.seed??0)>0).sort((a,b)=>distance(a,u)-distance(b,u))){const path=depotPath(game,u,d,world);if(path){Object.assign(o,{phase:'pickup',depot:d.id,path});return true}}}
  else {const found=findDeposit(game,u,world,null,false);if(found){Object.assign(o,{phase:'unload',depot:found.d.id,path:found.path});return true}}
 }else{
  if(f.food+f.seeds===0||freeLoad(u,'food')<1){
   if(CARGO.some(r=>carryAmount(u,r)>0)){const found=findDeposit(game,u,world,null,false);if(found){Object.assign(o,{phase:'deposit',depot:found.d.id,path:found.path});return true}if(game.storageEnabled){Object.assign(o,{phase:'waiting',path:[],retry:1});return true}}
   if(f.food+f.seeds===0){f.stage='empty';f.workerId=null;u.order=null;return false}
  }else{const path=fieldPath(game,u,f,world);if(path){Object.assign(o,{phase:'harvest',path});return true}}
 }
 Object.assign(o,{phase:'waiting',path:[],retry:1});return true;
}
export function plantField(game,u,a,b,world){
 if(!game.foodEnabled||!availableWorker(u)||busyBuilder(u)||!toolCount(u,'farming')||carryingCapacity(u)-toolWeight(u)<1||!Number.isSafeInteger(a)||!Number.isSafeInteger(b))return 'Serve un giovane con attrezzi agricoli e spazio per sementi';
 let f=fieldAt(game,a,b);if(f&&(f.workerId||!['empty','planting'].includes(f.stage)))return 'Campo occupato o non pronto';
 if(!f&&(!world.fieldAllowed?.(a,b)||game.buildings.some(d=>{const size=genericProperties(d.catalogId)??{w:isTotem(d)?2:1,h:isTotem(d)?2:1};return a<d.a+size.w&&a+1>d.a&&b<d.b+size.h&&b+1>d.b})))return 'Lotto agricolo non disponibile';
 const center=fieldCenter(a,b);if(!fieldPath(game,u,{...center},world))return 'Campo non raggiungibile';
 if(!f){f={id:'p'+game.nextField++,a,b,...center,stage:'empty',sown:false,progress:0,growth:0,food:0,seeds:0,workerId:null};game.fields.push(f)}
 stopOrder(game,u);if(f.stage==='empty')f.growth=0;f.stage='planting';f.workerId=u.id;u.order={type:'plant',field:f.id,path:[],phase:'waiting'};fieldPlan(game,u,u.order,world);return '';
}
export function harvestField(game,u,f,world){
 if(!game.foodEnabled||!game.fields.includes(f)||f.stage!=='ripe'||f.workerId||!availableWorker(u)||busyBuilder(u)||!toolCount(u,'baskets')||carryingCapacity(u)-toolWeight(u)<1||!game.depots.length)return 'Serve un campo maturo e un giovane con cesta, spazio e deposito';
 if(!fieldPath(game,u,f,world))return 'Campo non raggiungibile';
 stopOrder(game,u);f.workerId=u.id;u.order={type:'harvest',field:f.id,path:[],phase:'waiting',remaining:CONFIG.harvestSeconds};fieldPlan(game,u,u.order,world);return '';
}
function fieldWork(game,u,o,seconds,available,wasMoving,world,events){
 const f=game.fields.find(f=>f.id===o.field);if(!f||f.workerId!==u.id){u.order=null;return 0}
 const tool=o.type==='plant'?'farming':'baskets';if(!toolCount(u,tool)){stopOrder(game,u);return 0}
 if(o.phase==='waiting'){o.retry=Math.max(0,(o.retry??0)-seconds);if(o.retry<=0)fieldPlan(game,u,o,world);return 0}
 if(['pickup','unload','deposit'].includes(o.phase)){const d=game.depots.find(d=>d.id===o.depot);
  if(d&&distance(u,d)<=CONFIG.depotRadius+1e-6){
   if(o.phase==='pickup'){const n=Math.min(d.seed??0,freeLoad(u,'seed'),1);d.seed=(d.seed??0)-n;u.carriedSeed+=n}else unload(game,u,d,false)
  }fieldPlan(game,u,o,world);return 0;
 }
 if(distance(u,f)>2.01){fieldPlan(game,u,o,world);return 0}if(wasMoving)return 0;
 if(o.type==='plant'){
  if(!f.sown){if(!carriedSeed(u)){fieldPlan(game,u,o,world);return 0}u.carriedSeed--;f.sown=true}
  const worked=Math.min(available,(1-f.progress)*CONFIG.plantSeconds);f.progress=Math.min(1,f.progress+worked/CONFIG.plantSeconds);
  if(f.progress>=1-1e-8){f.progress=1;f.stage='growing';f.growth=0;f.workerId=null;u.order=null;gain(u,'farm');events.push('Campo seminato · '+f.id)}return worked;
 }
 if(!f.food&&!f.seeds||freeLoad(u,'food')<1){fieldPlan(game,u,o,world);return 0}
 const worked=Math.min(available,o.remaining);o.remaining-=worked;
 if(o.remaining<=1e-8){
  // Harvest seeds first, then edible crop; neither can exceed carried capacity.
  let room=freeLoad(u,'food'),n=Math.min(f.seeds,room,2);f.seeds-=n;u.carriedSeed+=n;room-=n;
  const food=Math.min(f.food,room,2);f.food-=food;u.carriedFood+=food;gain(u,'farm');o.remaining=CONFIG.harvestSeconds;
  if(!f.food&&!f.seeds||!freeLoad(u,'food'))fieldPlan(game,u,o,world);
 }return worked;
}
function growFields(game,seconds,events){
 let changed=false;
 for(const f of game.fields??[])if(f.stage==='growing'){
  const old=Math.floor(f.growth);f.growth=Math.min(CONFIG.growSeconds,f.growth+seconds);changed||=old!==Math.floor(f.growth);
  if(f.growth>=CONFIG.growSeconds){f.stage='ripe';f.food=CONFIG.fieldFood;f.seeds=CONFIG.fieldSeed;f.sown=false;f.progress=0;changed=true;events.push('Campo maturo · '+f.id)}
 }return changed;
}
function returnMaterials(game,job){
 if(!job.materials)return;
 // The delivery position is also the recovery point on cancellation.
 const p=job.returnPoint;
 if(!p)throw Error('Missing material delivery point');
 let d=game.depots.find(d=>distance(d,p)<1e-6);
 if(!d){d={id:'d'+game.nextDepot++,x:p.x,y:p.y,wood:0,stone:0};game.depots.push(d)}
 d.wood+=job.materials;job.materials=0;
}
function stopGather(u,reason,events){u.order=null;u.gatherStop=reason;events.push(u.name+': '+reason+', raccolta interrotta')}
function sendDeposit(game,u,o,world){
 const found=findDeposit(game,u,world,o.depot,o.type==='deposit');
 if(!found){
  if(!game.storageEnabled||!game.depots.length)return false;
  o.phase='deposit';o.depot=game.depots.find(d=>d.id===o.depot)?.id??game.depots[0].id;o.path=[];o.storageWait=CONFIG.logisticsRetry;return true;
 }
 delete o.storageWait;o.phase='deposit';o.depot=found.d.id;o.path=found.path;return true;
}
function retryDeposit(game,u,o,seconds,world){
 if(o.storageWait===undefined)return false;
 o.storageWait=Math.max(0,o.storageWait-seconds);if(o.storageWait<=1e-8)sendDeposit(game,u,o,world);return true;
}
function gatherLeg(game,u,o,world,now,events){
 const resource=resourceOf(o);
 if(zoneLeft(game,zoneKey(o.target.x,o.target.y,resource),now)<=0){
  if(CARGO.some(r=>carryAmount(u,r)>0)&&sendDeposit(game,u,o,world)){o.finishAfterDeposit=true;return true}
  stopGather(u,'zona esaurita',events);return false;
 }
 if(!freeLoad(u,resource)){if(carryingCapacity(u)-toolWeight(u)>=weightOf(resource)&&sendDeposit(game,u,o,world))return true;stopGather(u,'carico pieno, deposito non raggiungibile',events);return false}
 const path=gatherPath(game,u,o.target,world,resource);
 if(!path){stopGather(u,'risorsa non raggiungibile',events);return false}
 o.phase='forest';o.path=path;o.target={...path.at(-1)};return true;
}
function orderJob(game,o){
 const b=game.buildings.find(b=>b.id===o.building);
 return b?{b,j:o.type==='housing'?b.housingJob:b.status==='site'?b:null}:null;
}
function supplyPlan(game,u,o,world){
 const pair=orderJob(game,o);if(!pair?.j)return false;const {b,j}=pair;
 if(j.materials>=j.cost||carriedWood(u)>0){
  const path=freeApproach(game,u,world.access(b),world);
  if(path){o.phase=j.materials>=j.cost?'work':'delivery';o.path=path;return true}
 }else{
  if(carriedWeight(u)&&!freeLoad(u)){const found=findDeposit(game,u,world);if(found){o.phase='unload';o.depot=found.d.id;o.path=found.path;return true}}
  const found=freeLoad(u)>0?findDepot(game,u,world,true):null;
  if(found){o.phase='pickup';o.depot=found.d.id;o.path=found.path;return true}
 }
 o.phase='waiting';o.path=[];o.retry=CONFIG.logisticsRetry;return false;
}
function supplyTick(game,u,o,seconds,world,events){
 const pair=orderJob(game,o);if(!pair?.j){stopOrder(game,u);return false}
 const {b,j}=pair;
 if(o.phase==='waiting'){o.retry=Math.max(0,(o.retry??0)-seconds);if(o.retry<=0)supplyPlan(game,u,o,world);return false}
 if(o.phase==='unload'){
  const d=game.depots.find(d=>d.id===o.depot);if(d&&distance(u,d)<=CONFIG.depotRadius+1e-6)unload(game,u,d);supplyPlan(game,u,o,world);return false;
 }
 if(o.phase==='pickup'){
  const d=game.depots.find(d=>d.id===o.depot);
  if(d&&distance(u,d)<=CONFIG.depotRadius+1e-6){
   const amount=Math.max(0,Math.min(d.wood,freeLoad(u),j.cost-j.materials));
   d.wood-=amount;u.carriedWood+=amount;if(amount)events.push(u.name+': preleva '+amount+' legna');
  }
  supplyPlan(game,u,o,world);return false;
 }
 if(o.phase==='delivery'){
  if(!world.access(b).some(p=>distance(p,u)<.01)){supplyPlan(game,u,o,world);return false}
  const amount=Math.max(0,Math.min(carriedWood(u),j.cost-j.materials));
  u.carriedWood-=amount;j.materials+=amount;
  if(amount){j.returnPoint={x:u.x,y:u.y};events.push(u.name+': consegna '+amount+' legna')}
  supplyPlan(game,u,o,world);return false;
 }
 if(o.phase==='work'&&j.materials>=j.cost)return true;
 supplyPlan(game,u,o,world);return false;
}
function collisionFree(game,u,x,y,from=u){
 if(!game)return true;
 const dx=x-from.x,dy=y-from.y,len=dx*dx+dy*dy;
 for(const v of game.units){
  if(v===u||v.inside)continue;
  const min=clearance(u,v),before=distance(from,v),after=Math.hypot(x-v.x,y-v.y);
  if(before<min-1e-6){if(after<=before+1e-7)return false;continue}
  const t=len?Math.max(0,Math.min(1,((v.x-from.x)*dx+(v.y-from.y)*dy)/len)):0;
  if(Math.hypot(from.x+dx*t-v.x,from.y+dy*t-v.y)<min-1e-6)return false;
 }
 return true;
}
// Old saves and a change to the larger lying footprint can contain overlapping bodies.
// Separate locally on legal terrain; never push a person through a wall or off land.
export function separateUnits(game,world){
 let changed=false;
 for(const u of game.units){
  if(u.inside||u.voyage)continue;
  if(!game.units.some(v=>v!==u&&!v.inside&&distance(u,v)<clearance(u,v)-1e-6))continue;
  const points=candidatePoints(u,3).slice(1);
  const p=points.find(p=>world.walk(p.x,p.y)&&world.segment(u.x,u.y,p.x,p.y)&&game.units.every(v=>v===u||v.inside||distance(p,v)>=clearance(u,v)-1e-6));
  if(p){u.x=p.x;u.y=p.y;changed=true}
 }
 return changed;
}
// A bounded, fine-grid detour around bodies avoids oscillating at a blocked waypoint.
// Cooldowns are transient and measured in simulation seconds, not frame count.
const detourCooldown=new WeakMap();
function detourAroundUnits(game,u,next,world){
 const d=distance(u,next);
 if(d<1e-6)return null;
 const goal=d<=9?next:{x:u.x+(next.x-u.x)*9/d,y:u.y+(next.y-u.y)*9/d};
 const walk=(x,y)=>world.walk(x,y)&&collisionFree(game,u,x,y,{x,y});
 const segment=(ax,ay,bx,by)=>collisionFree(game,u,bx,by,{x:ax,y:ay})&&world.segment(ax,ay,bx,by);
 const path=route(u,goal,walk,segment,{step:.5,limit:10,nodes:600});
 return path?{path,replace:d<=9}:null;
}
export function advance(u,seconds,world,game=null){
 if(!u.order)return 'idle';
 const path=u.order.path;let budget=unitSpeed(u)*seconds;
 if(game)detourCooldown.set(u,Math.max(0,(detourCooldown.get(u)||0)-seconds));
 while(path?.length){
  const next=path[0],d=distance(u,next);
  if(d<1e-6){path.shift();continue}
  // Use time-equivalent distance; sample the actual portion traversed.
  let f=Math.min(1,budget/d);
  if(world.road){const costAt=t=>segmentTravelCost(u,{x:u.x+(next.x-u.x)*t,y:u.y+(next.y-u.y)*t},world.road);let lo=f,hi=Math.min(1,budget*CONFIG.pathBonus/d);if(costAt(hi)<=budget+1e-10)f=hi;else{for(let i=0;i<10;i++){const m=(lo+hi)/2;if(costAt(m)<=budget)lo=m;else hi=m}f=lo;}}
  const x=u.x+(next.x-u.x)*f,y=u.y+(next.y-u.y)*f,spent=segmentTravelCost(u,{x,y},world.road);
  if(!world.segment(u.x,u.y,x,y))return 'blocked';
  if(!collisionFree(game,u,x,y)){
   // Prefer a planned detour; if a narrow passage is temporarily blocked, wait.
   if(!(detourCooldown.get(u)>0)){
    detourCooldown.set(u,.5);
    // A settled body may occupy a route waypoint; skip to a later free one before detouring.
    let target=next,skip=0;
    if(!collisionFree(game,u,next.x,next.y,next))for(let k=1;k<path.length;k++){
     const p=path[k];if(collisionFree(game,u,p.x,p.y,p)){target=p;skip=k;break}
    }
    const detour=detourAroundUnits(game,u,target,world);
    if(detour){if(skip)path.splice(0,skip);if(detour.replace)path.shift();path.unshift(...detour.path);return 'moving'}
   }
   const angle=Math.atan2(next.y-u.y,next.x-u.x),step=Math.min(budget,d,.25);
   for(const turn of [Math.PI/4,-Math.PI/4,Math.PI/2,-Math.PI/2,Math.PI*2/3,-Math.PI*2/3]){
    const X=u.x+Math.cos(angle+turn)*step,Y=u.y+Math.sin(angle+turn)*step;
    if(world.segment(u.x,u.y,X,Y)&&collisionFree(game,u,X,Y)){u.x=X;u.y=Y;return 'moving'}
   }
   return 'waiting';
  }
  u.x=x;u.y=y;budget-=spent;if(f<1)return 'moving';path.shift();if(budget<=1e-8&&path.length)return 'moving';
 }
 return 'arrived';
}
export function groupTargets(game,ids,target,world){
 const chosen=[];return ids.map((id,i)=>{
  const u=game.units.find(v=>v.id===id&&!v.inside);if(!u)return null;
  if(distance(u,target)>CONFIG.maxDistance+10)return null;
  for(let n=0;n<8;n++){
   const k=i+n,angle=k*2.39996323,r=k===0?0:CONFIG.spacing*Math.sqrt(k),p={x:target.x+Math.cos(angle)*r,y:target.y+Math.sin(angle)*r};
   if(!freePoint(game,u,p,chosen))continue;
   const path=travelRoute(u,p,world);if(path){chosen.push(p);return {u,path}}
  }
  return null;
 });
}
export function enterOrder(u,b,world,game=null){
 if(!b||b.status!=='complete'||u.voyage||u.inside||u.resting||b.occupants.length>=housingCapacity(b))return false;
 const path=game?freeApproach(game,u,world.access(b),world):approach(u,world.access(b),world);if(!path)return false;u.order={type:'enter',building:b.id,path};u.gatherStop=null;return true;
}
export function finishEnter(u,b){if(!b||b.status!=='complete'||u.voyage||u.inside||b.occupants.includes(u.id)||b.occupants.length>=housingCapacity(b))return false;u.inside=b.id;b.occupants.push(u.id);u.order=null;return true}
export function exitBuilding(game,u,b,world){
 if(u.inside!==b.id||u.resting)return false;
 const p=world.access(b).find(p=>world.walk(p.x,p.y)&&freePoint(game,u,p));
 if(!p)return false;u.x=p.x;u.y=p.y;u.inside=null;u.order=null;b.occupants=b.occupants.filter(id=>id!==u.id);if(b.managerId===u.id){b.managerId=null;b.function='none'}return true;
}

// P4: one resource, one buildable neutral prototype. All other catalog entries remain visible but locked.
export const HOUSING_ID='housing-lot';
export const isHousing=b=>b?.catalogId===HOUSING_ID;
export const TOTEM_ID='neutral-totem';
export const isTotem=b=>b?.catalogId===TOTEM_ID;
export const MICRO_ID='generic-hut-basic-timber';
export const isMicro=b=>b?.catalogId?.startsWith('generic-hut-')??false;
export const lotAligned=(def,a,b)=>Number.isSafeInteger(a*(def.micro?2:1))&&Number.isSafeInteger(b*(def.micro?2:1));
export const hasTotem=g=>g.buildings.some(isTotem);
export const villageBounds=totem=>({minA:totem.a+1-CONFIG.villageTiles/2,minB:totem.b+1-CONFIG.villageTiles/2,maxA:totem.a+1+CONFIG.villageTiles/2,maxB:totem.b+1+CONFIG.villageTiles/2});
// All currently buildable non-totem structures are 1×1. Membership includes later completed buildings.
const insideVillage=(b,v,def=genericProperties(b.catalogId)??{w:isTotem(b)?2:1,h:isTotem(b)?2:1})=>b.a>=v.minA&&b.b>=v.minB&&b.a+def.w<=v.maxA&&b.b+def.h<=v.maxB;
export function syncVillage(game){const v=game.village;if(!v)return false;const ids=game.buildings.filter(b=>b.status==='complete'&&insideVillage(b,v)).map(b=>b.id);if(ids.join('|')===v.buildingIds.join('|'))return false;v.buildingIds=ids;return true}
// First civic-management prototype: no currency, private incomes, factions,
// combat, or punishment. Reserve is physically kept in the same depot.
export const TRIBUTE_RATES=Object.freeze([0,10,20]);
export function villageDepots(game){
 const v=game?.village;if(!v)return [];
 return (game.depots??[]).filter(d=>{const r=depotFootprint(d)/5;const a=(d.x+d.y)*Math.SQRT1_2/5,b=(d.y-d.x)*Math.SQRT1_2/5;return a-r>=v.minA-1e-8&&a+r<=v.maxA+1e-8&&b-r>=v.minB-1e-8&&b+r<=v.maxB+1e-8});
}
function civicPresence(game,u){
 const v=game.village;if(!v)return false;
 if(u.inside)return v.buildingIds.includes(u.inside);
 const a=(u.x+u.y)*Math.SQRT1_2/5,b=(u.y-u.x)*Math.SQRT1_2/5;
 return a>=v.minA&&a<v.maxA&&b>=v.minB&&b<v.maxB;
}
function syncCivic(game){
 const v=game.village;if(!game.governanceEnabled||!v)return false;
 let changed=false;
 if(!v.civic){v.civic={rate:0,cooldown:0,clock:0,lastRate:0,members:[]};changed=true}
 const members=v.civic.members;
 for(const u of game.units)if(civicPresence(game,u)&&!members.some(m=>m.id===u.id)){members.push({id:u.id,loyalty:CONFIG.loyaltyInitial});changed=true}
 return changed;
}
export function enableGovernance(game){
 if(!game?.logistics||!game.foodEnabled)return false;
 game.governanceEnabled=true;syncCivic(game);return true;
}
export function civicSummary(game){
 const civic=game?.village?.civic;if(!civic)return null;
 const depots=villageDepots(game);
 const members=civic.members.map(m=>({...m,name:game.units.find(u=>u.id===m.id)?.name??m.id}));
 return {rate:civic.rate,cooldown:civic.cooldown,members,loyalty:members.length?Math.round(members.reduce((n,m)=>n+m.loyalty,0)/members.length):null,available:depots.reduce((n,d)=>n+(d.food??0),0),reserve:depots.reduce((n,d)=>n+(d.reserveFood??0),0),nextTribute:depots.reduce((n,d)=>n+Math.floor((d.food??0)*civic.rate/100),0)};
}
export function setTributeRate(game,rate){
 const c=game?.village?.civic;if(!game?.governanceEnabled||!c||!TRIBUTE_RATES.includes(rate))return false;
 c.rate=rate;return true;
}
export function collectTribute(game){
 const c=game?.village?.civic;
 if(!game?.governanceEnabled||!c)return {amount:0,reason:'Villaggio non amministrabile'};
 if(!c.rate)return {amount:0,reason:'Tributo disattivato'};
 if(c.cooldown>1e-8)return {amount:0,reason:'Riscossione in attesa'};
 const plan=villageDepots(game).map(d=>({d,n:Math.floor((d.food??0)*c.rate/100)}));
 const amount=plan.reduce((n,x)=>n+x.n,0);if(!amount)return {amount:0,reason:'Razioni insufficienti per il tributo'};
 for(const {d,n} of plan)if(n){d.food-=n;d.reserveFood=(d.reserveFood??0)+n}
 c.lastRate=c.rate;c.cooldown=CONFIG.tributeCooldown;return {amount,reason:''};
}
export function releaseTribute(game,d){
 if(!game?.governanceEnabled||!game.village?.civic||!villageDepots(game).includes(d)||!d.reserveFood)return 0;
 const n=d.reserveFood;d.food=(d.food??0)+n;delete d.reserveFood;return n;
}
export function civicTick(game,seconds){
 if(!game?.governanceEnabled||!game.village||!Number.isFinite(seconds)||seconds<=0)return false;
 let changed=syncCivic(game);const c=game.village.civic;
 // Loyalty is a slowly changing indicator of welfare and recent levy pressure.
 // Membership survives excursions beyond the village. No automatic penalties.
 const pressure=c.cooldown>0?c.lastRate:0;
 c.cooldown=Math.max(0,c.cooldown-seconds);
 if(c.cooldown<=1e-8){c.cooldown=0;c.lastRate=0}
 c.clock+=seconds;const steps=Math.floor((c.clock+1e-9)/CONFIG.loyaltyInterval);
 if(steps){c.clock=Math.max(0,c.clock-steps*CONFIG.loyaltyInterval);for(const m of c.members){
  const u=game.units.find(u=>u.id===m.id);if(!u)continue;
  const target=Math.max(0,Math.min(100,Math.round(75-(u.hunger??0)*.6-pressure)));
  const delta=Math.max(-CONFIG.loyaltyStep*steps,Math.min(CONFIG.loyaltyStep*steps,target-m.loyalty));
  m.loyalty+=delta;
 }}
 return true; // clock/cooldown are persisted simulation state; no offline time.
}
const validVillageName=name=>typeof name==='string'&&name.trim()===name&&name.length>0&&name.length<=48&&!/[\x00-\x1f\x7f]/.test(name);
export function renameVillage(g,name){if(!g.village||typeof name!=='string')return false;name=name.trim();if(!validVillageName(name))return false;g.village.name=name;return true}
function foundVillage(g,b){if(g.village||!isTotem(b)||b.status!=='complete')return false;const bounds=villageBounds(b);g.village={id:'v1',name:'Nuovo villaggio',totemId:b.id,centerA:b.a+1,centerB:b.b+1,...bounds,buildingIds:g.buildings.filter(x=>x.status==='complete'&&insideVillage(x,bounds)).map(x=>x.id)};return true}
export const housingCapacity=b=>isTotem(b)?0:isHousing(b)?b.huts.filter(n=>n>0).length:isMicro(b)?1:Infinity;
// Connected finished residential tiles form one logical complex, without
// moving residents, merging IDs, or creating population.
export function housingComplex(game,lot){
 if(!isHousing(lot)||lot.status!=='complete'||!game.buildings.includes(lot))return null;
 const byCell=new Map(game.buildings.filter(b=>isHousing(b)&&b.status==='complete').map(b=>[b.a+':'+b.b,b]));
 const seen=new Set([lot.id]),tiles=[lot];
 for(let i=0;i<tiles.length;i++){const b=tiles[i];for(const [da,db] of [[1,0],[-1,0],[0,1],[0,-1]]){const n=byCell.get((b.a+da)+':'+(b.b+db));if(n&&!seen.has(n.id)){seen.add(n.id);tiles.push(n)}}}
 tiles.sort((a,b)=>Number(a.id.slice(1))-Number(b.id.slice(1)));
 const inhabitants=game.units.filter(u=>seen.has(u.inside)),available=inhabitants.filter(u=>!u.resting&&!u.pausedOrder&&!u.order);
 return {id:tiles[0].id,tiles,capacity:tiles.reduce((n,b)=>n+housingCapacity(b),0),inhabitants,available,resting:inhabitants.filter(u=>u.resting)};
}
export function assignHome(game,u,b){
 if(!game.logistics||!game.units.includes(u))return false;
 if(b===null){delete u.home;return true}
 if(!game.buildings.includes(b)||!isHousing(b)||b.status!=='complete'||game.units.filter(v=>v!==u&&v.home===b.id).length>=housingCapacity(b))return false;
 u.home=b.id;return true;
}
export function homeResidents(game,b){return game.units.filter(u=>u.home===b.id)}
export function activateResident(game,u,world){
 const b=game.buildings.find(b=>b.id===u?.inside&&isHousing(b)&&b.status==='complete');
 return !!b&&!u.resting&&!u.pausedOrder&&!u.order&&exitBuilding(game,u,b,world);
}
// Provisional derived attributes, not damage or a new saved HP pool.
// Prestige remains independent; special and residential structures have their own pending rules.
export const MATERIAL_SOLIDITY=Object.freeze({clay:30,timber:45,stone:75});
export function structuralStats(def){
 const solidity=MATERIAL_SOLIDITY[def?.wall];
 if(!def?.generic||!solidity||!Number.isFinite(def.w)||!Number.isFinite(def.h))return null;
 return {solidity,defense:Math.round(solidity/5),maxHp:Math.round(solidity*def.w*def.h*4)};
}
export const constructionCrew=b=>b?.builderIds??(b?.builderId?[b.builderId]:[]);
function setCrew(b,ids){b.builderIds=[...new Set(ids)];b.builderId=b.builderIds[0]??null}
export const availableWorker=u=>!!u&&!u.voyage&&!u.inside&&!u.resting&&u.stamina>0;
export const busyBuilder=u=>[u?.order?.type,u?.pausedOrder?.type].some(type=>type==='build'||type==='housing'||type==='warehouse'||type==='craft-haul'||type==='practice'||type==='plant'||type==='harvest');
const BUILD_SIZES=Object.freeze({hut:{w:.5,h:.5,wood:3,seconds:10,stock:8},small:{w:1,h:1,wood:5,seconds:15,stock:16},medium:{w:2,h:1,wood:10,seconds:30,stock:32},large:{w:2,h:2,wood:20,seconds:60,stock:64}});
const QUALITY_FACTOR=Object.freeze({basic:1,standard:1.5,rich:2});
function genericProperties(id){const m=/^generic-(hut|small|medium|large)-(basic|standard|rich)-(clay|timber|stone)$/.exec(id??'');return m?{...BUILD_SIZES[m[1]],quality:m[2],wall:m[3]}:null}
export function buildCost(def){if(def?.id===TOTEM_ID)return CONFIG.totemWood;if(def?.id===HOUSING_ID)return CONFIG.hutCost;const p=genericProperties(def?.id);return p?.wall==='timber'&&def.w===p.w&&def.h===p.h?Math.ceil(p.wood*QUALITY_FACTOR[p.quality]):null}
export function buildSeconds(id){if(id===TOTEM_ID)return CONFIG.totemWorkSeconds;const p=genericProperties(id);return p?Math.ceil(p.seconds*QUALITY_FACTOR[p.quality]):CONFIG.workSeconds}
export function prestigeStats(id){const p=genericProperties(id);return p?{quality:p.quality,stock:Math.ceil(p.stock*QUALITY_FACTOR[p.quality])}:null}
export const hutCost=level=>CONFIG.hutCost*level;
export const hutSeconds=level=>CONFIG.hutWorkSeconds*level;
export function housingReason(game,u,b,slot){
 if(!isHousing(b)||b.status!=='complete'||!Number.isInteger(slot)||slot<0||slot>=4)return 'Lotto o spazio non valido';
 if(b.housingJob)return 'Lavori già in corso';
 if(!canBuild(u)||busyBuilder(u))return 'Serve un costruttore disponibile';
 const level=b.huts[slot]+1;if(level>CONFIG.hutMaxLevel)return 'Livello massimo';
 if(!game.logistics&&game.wood<hutCost(level))return 'Legna insufficiente: '+game.wood+'/'+hutCost(level);
 return '';
}
// Housing improvements share the construction crew model, while occupants and
// finished huts remain usable. Assigning a helper does not reserve materials again.
function housingPlans(game,b,units,world){
 const crew=constructionCrew(b.housingJob),used=game.units.filter(u=>crew.includes(u.id)&&!u.inside).map(u=>u.order?.path?.at(-1)??u),plans=[];
 for(const u of [...new Map(units.filter(u=>availableWorker(u)&&!busyBuilder(u)).map(u=>[u.id,u])).values()]){
  const path=freeApproach(game,u,world.access(b),world,used);if(!path)continue;used.push(path.at(-1));plans.push({u,path});
 }
 return plans;
}
function assignHousingPlans(game,b,plans,world){
 const j=b.housingJob;if(!j)return 0;
 for(const {u,path} of plans){stopOrder(game,u);setCrew(j,[...constructionCrew(j),u.id]);u.order={type:'housing',building:b.id,path};if(game.logistics)supplyPlan(game,u,u.order,world)}
 return plans.length;
}
export function startHousingGroup(game,units,b,slot,world){
 const candidates=units.filter(u=>availableWorker(u)&&!busyBuilder(u)),lead=candidates.find(canBuild);
 const reason=housingReason(game,lead,b,slot);if(reason)return reason;
 const plans=housingPlans(game,b,candidates,world);if(!plans.some(p=>canBuild(p.u)))return 'Lotto non raggiungibile da un costruttore qualificato';
 const level=b.huts[slot]+1,cost=hutCost(level);if(!game.logistics)game.wood-=cost;
 b.housingJob={slot,level,cost,progress:0,builderId:null,builderIds:[],contributors:[]};
 if(game.logistics){b.housingJob.materials=0;b.housingJob.returnPoint={...plans[0].path.at(-1)}}
 assignHousingPlans(game,b,plans,world);return '';
}
export function startHousing(game,u,b,slot,world){return startHousingGroup(game,[u],b,slot,world)}
export function assistHousing(game,b,units,world){
 if(!isHousing(b)||b.status!=='complete'||!b.housingJob)return 0;
 return assignHousingPlans(game,b,housingPlans(game,b,units,world),world);
}
export function cancelHousing(game,b){
 const j=b?.housingJob;if(!j||!isHousing(b)||!game.buildings.includes(b))return false;
 for(const u of game.units){if(u.order?.type==='housing'&&u.order.building===b.id)u.order=null;if(u.pausedOrder?.type==='housing'&&u.pausedOrder.building===b.id)u.pausedOrder=null}
 if(game.logistics)returnMaterials(game,j);else game.wood+=j.cost;b.housingJob=null;return true;
}
export function zoneKey(x,y,resource='wood'){return (resource==='wood'?'':resource+':')+Math.floor(x/CONFIG.zoneSize)+':'+Math.floor(y/CONFIG.zoneSize)}
export function zoneLeft(game,key,now){const z=game.zones[key];return z&&z.until>now?z.left:CONFIG.zoneCapacity}
export function gatherOrder(game,u,target,world,now){
 const resource=['stone','fiber',...GATHER_FOOD].includes(target.kind)?target.kind:'wood';
 if(GATHER_FOOD.includes(resource)&&(!game.foodEnabled||!gatherAllowed(u,resource)))return false;
 if(resource!=='wood'&&!game.logistics||game.logistics&&carryingCapacity(u)-toolWeight(u)<weightOf(resource))return false;
 if(u.inside||u.resting||u.stamina<=0||!resourceAt(world,resource,target.x,target.y)||zoneLeft(game,zoneKey(target.x,target.y,resource),now)<=0)return false;
 const path=gatherPath(game,u,target,world,resource);if(!path)return false;
 const found=game.logistics?findDepot(game,{...u,...path.at(-1)},world):null;
 if(game.logistics&&!found)return false;
 stopOrder(game,u);u.order={type:'gather',path,target:{...path.at(-1)},remaining:CONFIG.gatherSeconds,cycles:0};
 if(game.logistics){if(resource!=='wood')u.order.resource=resource;u.order.phase='forest';u.order.depot=found.d.id;if(!freeLoad(u,resource)&&!sendDeposit(game,u,u.order,world)){u.order=null;return false}}return true;
}
// Leaving a site and demolishing a site are distinct operations.
export function cancelSite(game,b){
 if(!b||b.status!=='site'||!game.buildings.includes(b))return false;
 for(const u of game.units){
  if(u.order?.type==='build'&&u.order.building===b.id)u.order=null;
  if(u.pausedOrder?.type==='build'&&u.pausedOrder.building===b.id)u.pausedOrder=null;
 }
 if(game.logistics)returnMaterials(game,b);else game.wood+=b.cost;game.buildings=game.buildings.filter(v=>v!==b);return true;
}
export function cancelOrder(game,u,{keepSite=false}={}){
 for(const order of [u.order,u.pausedOrder]){
  if(order?.type==='build'){
   const b=game.buildings.find(b=>b.id===order.building&&b.status==='site'&&constructionCrew(b).includes(u.id));
   if(b){setCrew(b,constructionCrew(b).filter(id=>id!==u.id));if(!b.builderIds.length&&!keepSite)cancelSite(game,b)}
  }
  if(['plant','harvest'].includes(order?.type)){const f=game.fields?.find(f=>f.id===order.field&&f.workerId===u.id);if(f){f.workerId=null;if(f.stage==='ripe'&&!f.food&&!f.seeds)f.stage='empty'}}
  if(order?.type==='craft-haul'){const b=game.buildings.find(b=>b.id===order.building&&b.craftHaulerId===u.id);releaseCraftHauler(b,u)}
  if(order?.type==='warehouse'){const d=game.depots?.find(d=>d.id===order.depot&&d.upgradeJob?.builderId===u.id);if(d){d.upgradeJob.builderId=null;if(!keepSite)cancelWarehouse(game,d)}}
  if(order?.type==='housing'){const b=game.buildings.find(b=>b.id===order.building&&constructionCrew(b.housingJob).includes(u.id));if(b){setCrew(b.housingJob,constructionCrew(b.housingJob).filter(id=>id!==u.id));if(!constructionCrew(b.housingJob).length&&!keepSite)cancelHousing(game,b)}}
 }
 if(u.voyage?.phase==='sea'){u.voyage.path=[];u.voyage.fishing=false;u.voyage.returning=false}
 u.order=null;u.pausedOrder=null;u.restRetry=0;u.gatherStop=null;
}
export const stopOrder=(game,u)=>cancelOrder(game,u,{keepSite:true});
export function constructionReason(game,u,def,a,b,world){
 if(!canBuild(u))return 'Serve un costruttore selezionato e disponibile';
 if(busyBuilder(u))return 'Costruttore già impegnato: annulla il cantiere prima';
 const cost=buildCost(def);if(!game.logistics&&def?.generic&&![MICRO_ID,'generic-small-basic-timber'].includes(def.id))return 'Variante disponibile nelle partite logistiche';if(cost===null)return 'Materiali o tecniche non ancora disponibili nell’early game';
 if(!lotAligned(def,a,b))return 'Allineamento del lotto non valido';
 if(def.id===MICRO_ID&&(!def.micro||def.w!==.5||def.h!==.5))return 'Dimensioni capannina non valide';
 if(def.id===TOTEM_ID){
  if(!game.logistics)return 'La fondazione richiede una nuova partita logistica';
  if(hasTotem(game)||game.village)return 'Esiste già un totem o un cantiere di fondazione';
  if(def.w!==2||def.h!==2||!Number.isSafeInteger(a)||!Number.isSafeInteger(b))return 'Lotto totem non valido (2×2)';
  if(storedWood(game)<=0)return 'Deposita prima della legna in un punto di raccolta';
 }
 if(!game.logistics&&game.wood<cost)return 'Legna insufficiente: '+game.wood+'/'+cost;
 if(game.logistics&&!game.depots.length)return 'Designa prima un punto di raccolta';
 if(game.fields?.some(f=>a<f.a+1&&a+def.w>f.a&&b<f.b+1&&b+def.h>f.b))return 'Campo agricolo sul lotto';
 const reason=world.validate(def,a,b);if(reason)return reason;
 if(game.logistics&&world.depotOnLot?.(game,def,a,b))return 'Punto di raccolta sul lotto';
 if(world.unitOnLot(game,def,a,b))return 'Sposta i giovani fuori dal lotto';
 return '';
}
function crewPlans(game,units,site,world){
 const used=game.units.filter(u=>constructionCrew(site).includes(u.id)).map(u=>u.order?.path?.at(-1)??u).filter(Boolean);
 const plans=[];
 for(const u of [...new Map(units.filter(availableWorker).map(u=>[u.id,u])).values()]){
  if(constructionCrew(site).includes(u.id))continue;
  const points=world.access(site);
  const path=freeApproach(game,u,points,world,used);if(!path)continue;
  used.push(path.at(-1));plans.push({u,path});
 }
 return plans;
}
function assignPlans(game,site,plans,world){
 for(const {u,path} of plans){
  stopOrder(game,u);setCrew(site,[...constructionCrew(site),u.id]);u.order={type:'build',building:site.id,path};if(game.logistics)supplyPlan(game,u,u.order,world);
 }
 return plans.length;
}
export function assistConstruction(game,site,units,world){
 if(!site||site.status!=='site')return 0;
 return assignPlans(game,site,crewPlans(game,units,site,world),world);
}
export function startBuildGroup(game,units,def,a,b,world){
 const crew=units.filter(u=>availableWorker(u)&&!busyBuilder(u)),lead=crew.find(canBuild);
 const reason=constructionReason(game,lead,def,a,b,world);if(reason)return reason;
 const site={id:'b'+game.nextBuilding,catalogId:def.id,a,b,status:'site',cost:buildCost(def),progress:0,builderId:null,builderIds:[],contributors:[],occupants:[],managerId:null,function:'none'};
 if(def.id===HOUSING_ID){site.huts=[1,0,0,0];site.housingJob=null}
 const plans=crewPlans(game,crew,site,world.withLot?world.withLot(def,a,b):world);
 if(!plans.some(p=>canBuild(p.u)))return 'Nessun costruttore qualificato può raggiungere il lotto (max '+CONFIG.maxDistance+' m)';
 // Reserve once for the site, not once per worker. All workers contribute only upon arrival.
 game.nextBuilding++;if(game.logistics){site.materials=0;site.returnPoint={...plans[0].path.at(-1)}}else game.wood-=site.cost;game.buildings.push(site);assignPlans(game,site,plans,world.withLot?world.withLot(def,a,b):world);
 return '';
}
export function startBuild(game,u,def,a,b,world){return startBuildGroup(game,[u],def,a,b,world)}
// Navigation prototype: a carried kit represents a single-person boat while afloat.
// A voyage owns its path, so no land order, automatic courier or shelter entry can run at sea.
const seaPoint=(w,p)=>!!w.sea?.(p.x,p.y);
const finitePoint=p=>!!p&&Number.isFinite(p.x)&&Number.isFinite(p.y);
function seaSegment(w,a,b){const n=Math.max(1,Math.ceil(distance(a,b)/.5));for(let i=0;i<=n;i++)if(!seaPoint(w,{x:a.x+(b.x-a.x)*i/n,y:a.y+(b.y-a.y)*i/n}))return false;return true}
function shoreCrossing(w,land,sea){
 if(distance(land,sea)>CONFIG.launchRange||!w.shore?.(land.x,land.y)||!seaPoint(w,sea))return false;
 let afloat=false;const n=Math.max(1,Math.ceil(distance(land,sea)/.5));
 for(let i=0;i<=n;i++){const p={x:land.x+(sea.x-land.x)*i/n,y:land.y+(sea.y-land.y)*i/n};if(seaPoint(w,p))afloat=true;else if(afloat||!w.shore(p.x,p.y))return false}
 return afloat;
}
function seaRoute(w,from,to){return route(from,to,(x,y)=>seaPoint(w,{x,y}),(ax,ay,bx,by)=>seaSegment(w,{x:ax,y:ay},{x:bx,y:by}),{limit:CONFIG.seaRange,step:4,nodes:1200})}
export function launchBoat(game,u,target,world){
 if(!game.foodEnabled||!availableWorker(u)||busyBuilder(u)||!toolCount(u,'boats')||!finitePoint(target))return 'Serve un giovane libero con kit di barca';
 const shore={x:u.x,y:u.y},sea={x:target.x,y:target.y};
 if(!shoreCrossing(world,shore,sea))return 'Avvicinati a una spiaggia e scegli acqua marina entro '+CONFIG.launchRange+' m';
 if(!freePoint(game,u,sea))return 'Punto di varo occupato';
 stopOrder(game,u);u.voyage={shore,sea,phase:'launch',path:[sea],fishing:false,remaining:CONFIG.gatherSeconds};return '';
}
export function sailBoat(game,u,target,world,fishing=false){
 const v=u?.voyage;if(!v||v.phase!=='sea'||!finitePoint(target))return 'Barca non ancora in acqua';
 if(fishing&&(!toolCount(u,'nets')||!freeLoad(u,'fish')||u.stamina<=0))return 'Servono rete, spazio nel carico e stamina';
 const dest={x:target.x,y:target.y},path=seaRoute(world,u,dest);
 if(!path||!freePoint(game,u,dest))return 'Rotta marina non raggiungibile (max '+CONFIG.seaRange+' m)';
 Object.assign(v,{path,fishing,remaining:CONFIG.gatherSeconds,returning:false});return '';
}
export function returnBoat(game,u,world){
 const v=u?.voyage;if(!v||v.phase!=='sea')return 'Barca non ancora in acqua';
 const path=seaRoute(world,u,v.sea);if(!path||!shoreCrossing(world,v.shore,v.sea))return 'Riva di partenza non raggiungibile';
 Object.assign(v,{path,fishing:false,returning:true});return '';
}
function voyageTick(game,u,seconds,world,now,events){
 const v=u.voyage;
 if(v.phase!=='sea'&&!shoreCrossing(world,v.shore,v.sea))return;
 let budget=CONFIG.seaSpeed*seconds*nutritionFactor(u);
 while(v.path.length){
  const next=v.path[0],d=distance(u,next);if(d<1e-8){v.path.shift();continue}
  const f=Math.min(1,budget/d),p={x:u.x+(next.x-u.x)*f,y:u.y+(next.y-u.y)*f};
  if(v.phase==='sea'&&!seaSegment(world,u,p)){v.path=[];v.fishing=false;v.returning=false;events.push(u.name+': rotta bloccata');return}
  if(!collisionFree(game,u,p.x,p.y))return;
  u.x=p.x;u.y=p.y;budget-=d*f;if(f<1)return;v.path.shift();
  if(budget<=1e-8&&v.path.length)return;
 }
 if(v.phase==='launch'){v.phase='sea';events.push(u.name+': barca varata');return}
 if(v.phase==='landing'){delete u.voyage;events.push(u.name+': sbarcato, kit e pescato nel carico');return}
 if(v.returning){if(!freePoint(game,u,v.shore))return;v.phase='landing';v.path=[v.shore];v.returning=false;return}
 if(v.fishing){
  if(!seaPoint(world,u)||!toolCount(u,'nets')||!freeLoad(u,'fish')||u.stamina<=0){v.fishing=false;return}
  const key=zoneKey(u.x,u.y,'fish'),left=zoneLeft(game,key,now);
  if(!left){v.fishing=false;events.push(u.name+': zona di pesca esaurita');return}
  const work=Math.min(seconds,u.stamina,v.remaining);u.stamina-=work;v.remaining-=work;
  if(v.remaining<=1e-8){const n=Math.min(left,CONFIG.foodGatherAmount,freeLoad(u,'fish'));addCarry(u,'fish',n);game.zones[key]={left:left-n,until:game.zones[key]?.until>now?game.zones[key].until:now+CONFIG.zoneCooldown};gain(u,'fish');v.remaining=CONFIG.gatherSeconds;events.push(u.name+': pesca '+n+' razioni')}
  if(u.stamina<=1e-8||!freeLoad(u,'fish'))v.fishing=false;
 }else u.stamina=Math.min(u.stats.STA,u.stamina+seconds*CONFIG.seaRest);
}
export function execute(game,command,world,now=Date.now()){
 if(!command)return '';
 if(command.type==='attack')return 'Ordine attacco previsto, combattimento non implementato';
 const selected=command.units.map(id=>game.units.find(u=>u.id===id&&!u.inside&&!u.resting)).filter(Boolean);
 const boats=selected.filter(u=>u.voyage);
 if(boats.length){if(selected.length!==1)return 'Seleziona una sola barca';return command.type==='move'?sailBoat(game,boats[0],command.target,world)||'Rotta assegnata':'In mare usa navigazione, pesca o ritorno alla riva'}
 const units=selected;
 let count=0;
 if(command.type==='assist'){
  count=assistConstruction(game,game.buildings.find(b=>b.id===command.target.id),units,world);
 }else if(command.type==='move'){
  for(const item of groupTargets(game,units.map(u=>u.id),command.target,world)){
   if(!item)continue;stopOrder(game,item.u);item.u.order=game.logistics&&carriedWeight(item.u)>0?{type:'loaded-move',path:item.path,target:{...item.path.at(-1)}}:{type:'move',path:item.path};count++;
  }
 }else for(const u of units){
  if(command.type==='gather'){if(gatherOrder(game,u,command.target,world,now))count++}
  else if(command.type==='hunt'){if(huntOrder(game,u,command.target,world))count++}
  else if(command.type==='field'){const f=game.fields?.find(f=>f.id===command.target.id);if(f&&(f.stage==='ripe'?!harvestField(game,u,f,world):!plantField(game,u,f.a,f.b,world)))count++}
  else if(command.type==='deposit'&&game.logistics&&carriedWeight(u)>0){const d=game.depots.find(d=>d.id===command.target.id),path=d&&depotPath(game,u,d,world);if(path){stopOrder(game,u);u.order={type:'deposit',depot:d.id,path};count++}}
  else if(command.type==='enter'){
   const b=game.buildings.find(v=>v.id===command.target.id);
   if(!b||b.status!=='complete'||b.occupants.length>=housingCapacity(b))continue;
   const path=freeApproach(game,u,world.access(b),world);if(!path)continue;
   stopOrder(game,u);u.order={type:'enter',building:b.id,path};count++;
  }
 }
 return count?count+' ordine/i assegnato/i':'Bersaglio non disponibile o non raggiungibile (max '+CONFIG.maxDistance+' m)';
}
// Work-cycle stamina is independent of HP. STA remains the permanent integer capacity.
const workType=o=>['gather','build','housing','deposit','loaded-move','warehouse','practice','craft-haul','tool-pickup','craft-return','hunt','ration','food-delivery','plant','harvest'].includes(o?.type);
const activeWork=(u,type,id)=>[u.order,u.pausedOrder].some(o=>o?.type===type&&o.building===id);
export function beginRest(u){
 if(u.resting)return;
 u.stamina=0;u.resting=true;u.pausedOrder=workType(u.order)?u.order:null;
 u.order=null;u.restRetry=0;
}
function restPlan(game,u,world){
 const candidates=game.buildings.filter(b=>isHousing(b)&&b.status==='complete'&&b.occupants.length+game.units.filter(v=>v!==u&&['rest','enter'].includes(v.order?.type)&&v.order.building===b.id).length<housingCapacity(b))
 .map(b=>({b,points:world.access(b)})).filter(c=>c.points.length)
 .sort((a,b)=>(b.b.id===u.home)-(a.b.id===u.home)||Math.min(...a.points.map(p=>distance(u,p)))-Math.min(...b.points.map(p=>distance(u,p))));
 for(const {b,points} of candidates){if(points.every(p=>distance(u,p)>CONFIG.maxDistance))continue;const path=freeApproach(game,u,points,world);if(path){u.order={type:'rest',building:b.id,path};return true}}
 return false;
}
function resumeWork(game,u,world,events){
 const old=u.pausedOrder;
 if(!old){u.resting=false;u.order=null;u.restRetry=0;return;}
 if(u.inside){
  const b=game.buildings.find(b=>b.id===u.inside);
  u.resting=false;
  if(!b||!exitBuilding(game,u,b,world)){u.resting=true;return}
 }
 let path=null;
 if(game.foodEnabled&&['plant','harvest'].includes(old.type)){u.resting=false;u.restRetry=0;u.order=old;u.pausedOrder=null;fieldPlan(game,u,old,world);return}
 if(game.foodEnabled&&old.type==='hunt'){u.resting=false;u.restRetry=0;u.order=old;u.pausedOrder=null;if(old.phase==='deposit'){if(!sendDeposit(game,u,old,world))u.order=null}else huntPlan(game,u,old,world);return}
 if(game.foodEnabled&&old.type==='food-delivery'){u.resting=false;u.restRetry=0;u.order=old;u.pausedOrder=null;foodDeliveryPlan(game,u,old,world);return}
 if(game.logistics&&old.type==='craft-haul'){u.resting=false;u.restRetry=0;u.order=old;u.pausedOrder=null;craftPlan(game,u,old,world);return}
 if(game.logistics&&['build','housing'].includes(old.type)){u.resting=false;u.restRetry=0;u.order=old;u.pausedOrder=null;supplyPlan(game,u,old,world);return}
 if(game.storageEnabled&&(old.type==='deposit'||old.type==='gather'&&old.phase==='deposit')){u.resting=false;u.restRetry=0;u.order=old;u.pausedOrder=null;if(!sendDeposit(game,u,old,world))u.order=null;return}
 if(game.logistics&&old.type==='gather'&&old.phase==='deposit'){const found=findDepot(game,u,world,false,old.depot);if(found){old.depot=found.d.id;path=found.path}}
 else if(game.logistics&&['deposit','warehouse','practice','tool-pickup','ration'].includes(old.type)){const d=game.depots.find(d=>d.id===old.depot);if(d)path=depotPath(game,u,d,world)}
 else if(old.type==='loaded-move'){path=travelRoute(u,old.target,world)}
 else if(old.type==='gather'){if(resourceAt(world,resourceOf(old),old.target.x,old.target.y)){path=gatherPath(game,u,old.target,world,resourceOf(old));if(path)old.target={...path.at(-1)}}}
 else{const b=game.buildings.find(b=>b.id===old.building);if(b)path=freeApproach(game,u,world.access(b),world)}
 u.resting=false;u.restRetry=0;
 if(path){u.order={...old,path};u.pausedOrder=null;events.push(u.name+': riprende il lavoro')}
 else{stopOrder(game,u);events.push(u.name+': lavoro non più raggiungibile, interrotto')}
}
function restTick(game,u,seconds,world,events){
 if(u.stamina>=u.stats.STA-1e-8){u.stamina=u.stats.STA;resumeWork(game,u,world,events);return}
 if(u.inside){
  const b=game.buildings.find(b=>b.id===u.inside);
  if(isHousing(b)){u.stamina=Math.min(u.stats.STA,u.stamina+seconds*CONFIG.staminaRest);return}
  return;
 }
 if(u.order?.type==='rest'){
  const b=game.buildings.find(b=>b.id===u.order.building);
  if(!b||b.status!=='complete'||b.occupants.length>=housingCapacity(b)){u.order=null;u.restRetry=0;return}
  // A shelter can become inaccessible after its reservation. Do not stay
  // indefinitely at zero stamina; release the approach and recover outside,
  // then retry the normal shelter search. Keep the paused work untouched.
  if(refreshAccessPath(game,u,world)){
   const result=advance(u,seconds,world,game);
   if(result==='arrived'){if(finishEnter(u,b))events.push(u.name+': riposa nella capanna');else u.order=null}
   else if(result==='blocked'){u.order=null;u.restRetry=CONFIG.restRetrySeconds}
   return;
  }
  u.order=null;u.restRetry=CONFIG.restRetrySeconds;
 }
 u.restRetry=Math.max(0,(u.restRetry||0)-seconds);
 if(u.restRetry<=0){
  if(restPlan(game,u,world)){events.push(u.name+': rientra per riposare');return}
  u.restRetry=CONFIG.restRetrySeconds;
 }
 // Bootstrap fallback: without a reachable free hut, slow rest outdoors avoids a deadlock.
 u.stamina=Math.min(u.stats.STA,u.stamina+seconds*CONFIG.staminaOutdoorRest);
}
export function tick(game,seconds,world,now=Date.now()){
 if(!Number.isFinite(seconds)||seconds<=0)return {changed:false,events:[]};
 let changed=separateUnits(game,world),events=[];
 if(game.foodEnabled){changed=updateFauna(game,seconds,world)||changed;changed=growFields(game,seconds,events)||changed}
 for(const u of game.units){
  if(game.foodEnabled)changed=nutritionTick(game,u,seconds,events)||changed;
  if(u.voyage){voyageTick(game,u,seconds,world,now,events);changed=true;continue}
  // A shared zone can be depleted by someone else while this worker is
  // walking, gathering or resting. Release only the gather intent, not rest.
  const gather=u.order?.type==='gather'?u.order:u.pausedOrder?.type==='gather'?u.pausedOrder:null;
  if(!game.logistics&&gather&&zoneLeft(game,zoneKey(gather.target.x,gather.target.y),now)<=0){
   if(u.order===gather)u.order=null;
   if(u.pausedOrder===gather)u.pausedOrder=null;
   u.gatherStop='zona esaurita';events.push(u.name+': zona esaurita, raccolta interrotta');changed=true;
  }
  if(u.resting){changed=true;restTick(game,u,seconds,world,events);continue}
  if(u.inside){
   const b=game.buildings.find(b=>b.id===u.inside);
   if(isHousing(b)&&u.stamina<u.stats.STA){u.stamina=Math.min(u.stats.STA,u.stamina+seconds*CONFIG.staminaRest);changed=true}
   if(game.logistics)changed=craftManagerTick(game,u,b,seconds,world,events)||changed;
   continue;
  }
  if(u.stamina<=1e-8){beginRest(u);changed=true;restTick(game,u,seconds,world,events);continue}
  if(!u.order)continue;changed=true;
  if(u.order.type==='enter')refreshAccessPath(game,u,world);
  const order=u.order,wasMoving=!!order.path?.length;
  const loadRate=game.logistics?CONFIG.loadedDrain*loadFraction(u):0;
  const travelSeconds=loadRate?Math.min(seconds,u.stamina/loadRate):seconds,px=u.x,py=u.y;
  const result=advance(u,travelSeconds,world,game);
  if(loadRate&&wasMoving)u.stamina=Math.max(0,u.stamina-Math.min(travelSeconds,segmentTravelCost({x:px,y:py},u,world.road)/unitSpeed(u))*loadRate);
  if(u.stamina<=1e-8){beginRest(u);continue}
  if(result==='blocked'){stopOrder(game,u);events.push(u.name+': percorso bloccato');continue}
  if(result!=='arrived')continue;
  if(wasMoving&&workType(order)&&(!game.logistics||order.type==='gather'&&order.phase==='forest'||['build','housing'].includes(order.type)&&order.phase==='work'||order.type==='warehouse'))continue;
  if(game.foodEnabled&&order.type==='food-delivery'){foodDeliveryTick(game,u,order,seconds,world,events);continue}
  if(game.foodEnabled&&order.type==='ration'){const d=game.depots.find(d=>d.id===order.depot);if(d&&distance(u,d)<=CONFIG.depotRadius+1e-6){const n=Math.min(d.food??0,freeLoad(u,'food'),order.autoSupply?Math.max(1,Math.min(CONFIG.foodTripMax,Math.floor(u.hunger/CONFIG.rationRelief))):CONFIG.foodTripMax);d.food=(d.food??0)-n;u.carriedFood+=n}u.order=null;continue}
  if(game.logistics&&order.type==='craft-return'){const b=game.buildings.find(b=>b.id===order.building);if(b&&!b.managerId&&isArtisan(u)&&finishEnter(u,b)){setManager(game,b,u.id);events.push(u.name+': riprende la gestione del laboratorio')}else u.order=null;continue}
  if(game.logistics&&order.type==='craft-haul'){craftHaulTick(game,u,order,seconds,world,events);continue}
  if(game.logistics&&order.type==='tool-pickup'){const d=game.depots.find(d=>d.id===order.depot);if(d&&distance(u,d)<=CONFIG.depotRadius+1e-6&&toolCount(d,order.item)>0&&carryingCapacity(u)-carriedWeight(u)>=RECIPES[order.item].weight){addTool(d,order.item,-1);addTool(u,order.item,1);events.push(u.name+': preleva '+RECIPES[order.item].name)}u.order=null;continue}
  if(order.type==='move'||order.type==='loaded-move'){u.order=null;continue}
  if(game.logistics&&order.type==='deposit'){if(game.storageEnabled&&unloadWeight(u)===0){u.order=null;continue}if(retryDeposit(game,u,order,seconds,world))continue;const d=game.depots.find(d=>d.id===order.depot);let done=false;if(d&&distance(u,d)<=CONFIG.depotRadius+1e-6){done=unload(game,u,d);if(done)events.push(u.name+': deposito completato')}if(!done&&game.storageEnabled&&sendDeposit(game,u,order,world))continue;u.order=null;continue}
  if(game.logistics&&['build','housing'].includes(order.type)&&!supplyTick(game,u,order,seconds,world,events))continue;
  if(order.type==='enter'){const b=game.buildings.find(v=>v.id===order.building);if(!finishEnter(u,b))u.order=null;continue}
  // Only actual productive work drains stamina; walking, standing and HP are unaffected.
  const available=Math.min(seconds*nutritionFactor(u),u.stamina/CONFIG.staminaDrain);
  let worked=0;
  if(['plant','harvest'].includes(order.type)){worked=fieldWork(game,u,order,seconds,available,wasMoving,world,events)
  }else if(order.type==='hunt'){
   if(!toolCount(u,'hunting')){u.order=null;continue}
   if(order.phase==='deposit'){if(game.storageEnabled&&!unloadWeight(u,false)){delete order.storageWait;huntPlan(game,u,order,world);continue}if(retryDeposit(game,u,order,seconds,world))continue;const d=game.depots.find(d=>d.id===order.depot);if(d&&distance(u,d)<=CONFIG.depotRadius+1e-6){if(unload(game,u,d,false))huntPlan(game,u,order,world);else if(!sendDeposit(game,u,order,world))u.order=null}else if(!sendDeposit(game,u,order,world))u.order=null;continue}
   const a=game.fauna.find(a=>a.id===order.animal);
   if(!a?.count||freeLoad(u,'food')<CONFIG.huntFood){if(carriedFood(u)>0&&sendDeposit(game,u,order,world))continue;u.order=null;continue}
   if(distance(u,a)>3.2){huntPlan(game,u,order,world);continue}if(wasMoving)continue;
   worked=Math.min(available,order.remaining);order.remaining-=worked;
   if(order.remaining<=1e-8){a.count--;u.carriedFood+=CONFIG.huntFood;gain(u,'hunt');order.remaining=CONFIG.huntSeconds;events.push(u.name+': caccia riuscita');if(!a.count||freeLoad(u,'food')<CONFIG.huntFood){if(!sendDeposit(game,u,order,world))u.order=null}}
  }else if(order.type==='gather'){
   const resource=resourceOf(order);
   if(!gatherAllowed(u,resource)){u.order=null;continue}
   if(game.logistics&&order.phase==='deposit'){
    if(game.storageEnabled&&!unloadWeight(u,false)){delete order.storageWait;if(order.finishAfterDeposit)stopGather(u,'zona esaurita',events);else gatherLeg(game,u,order,world,now,events);continue}
    if(retryDeposit(game,u,order,seconds,world))continue;
    const d=game.depots.find(d=>d.id===order.depot);
    if(!d||distance(u,d)>CONFIG.depotRadius+1e-6){if(!sendDeposit(game,u,order,world))stopGather(u,'deposito non raggiungibile',events)}
    else{if(!unload(game,u,d,false)){sendDeposit(game,u,order,world);continue}events.push(u.name+': risorse depositate');if(order.finishAfterDeposit)stopGather(u,'zona esaurita',events);else gatherLeg(game,u,order,world,now,events)}
    continue;
   }
   if(game.logistics&&(zoneLeft(game,zoneKey(order.target.x,order.target.y,resource),now)<=0||!freeLoad(u,resource))){gatherLeg(game,u,order,world,now,events);continue}
   if(!resourceAt(world,resource,order.target.x,order.target.y)){
    u.order=null;u.gatherStop='risorsa non disponibile';events.push(u.name+': raccolta interrotta, risorsa non disponibile');
   }else{
    // Continuous gathering: repeat 4 s cycles until the shared zone is exhausted.
    // A single tick can span several cycles at low frame rates without losing time or double-crediting.
    let budget=available;
    while(budget>1e-12&&u.order&&order.remaining>1e-12){
     const step=Math.min(budget,order.remaining);
     order.remaining-=step;budget-=step;worked+=step;
     if(order.remaining<=1e-8){
      const key=zoneKey(order.target.x,order.target.y,resource),left=zoneLeft(game,key,now),amount=Math.min(left,resource==='stone'?CONFIG.stoneGatherAmount:resource==='fiber'?CONFIG.fiberGatherAmount:GATHER_FOOD.includes(resource)?CONFIG.foodGatherAmount:CONFIG.gatherAmount,game.logistics?freeLoad(u,resource):Infinity);
      if(amount>0){
       const rest=left-amount;
       if(game.logistics){addCarry(u,resource,amount)}else game.wood+=amount;game.zones[key]={left:rest,until:now+CONFIG.zoneCooldown};gain(u,gatherSkill(resource));
       order.cycles=(order.cycles||0)+1;
       events.push(u.name+': +'+amount+' '+resourceName(resource));
       if(game.logistics&&(rest<=0||!freeLoad(u,resource))){order.remaining=CONFIG.gatherSeconds;order.finishAfterDeposit=rest<=0;if(!sendDeposit(game,u,order,world))stopGather(u,'deposito non raggiungibile',events);break}
       if(rest<=0){
        u.order=null;u.gatherStop='zona esaurita';events.push(u.name+': zona esaurita, raccolta interrotta');
       }else order.remaining=CONFIG.gatherSeconds;
      }else{
       u.order=null;u.gatherStop='zona esaurita';events.push(u.name+': zona esaurita, raccolta interrotta');
      }
     }
    }
   }
  }else if(order.type==='practice'){
   const d=game.depots.find(d=>d.id===order.depot);if(!d||d.wood<1||isArtisan(u)){u.order=null;continue}
   if(distance(u,d)>CONFIG.depotRadius+1e-6){const path=depotPath(game,u,d,world);if(path)order.path=path;else u.order=null;continue}
   if(wasMoving)continue;worked=Math.min(available,order.remaining);order.remaining-=worked;
   if(order.remaining<=1e-8){d.wood--;u.skills.craft=Math.min(CONFIG.skillMax,(u.skills.craft??0)+CONFIG.practiceGain);events.push(u.name+': pratica artigianale '+formatSkill(u.skills.craft));if(isArtisan(u)||d.wood<1)u.order=null;else order.remaining=CONFIG.practiceSeconds}
  }else if(order.type==='warehouse'){
   const d=game.depots.find(d=>d.id===order.depot&&d.upgradeJob?.builderId===u.id);if(!d){u.order=null;continue}
   if(distance(u,d)>CONFIG.depotRadius+1e-6){const path=depotPath(game,u,d,world);if(path)order.path=path;else stopOrder(game,u);continue}
   const j=d.upgradeJob,duration=CONFIG.warehouseSeconds*(j.targetTier??1);worked=Math.min(available,Math.max(0,(1-j.progress)*duration));j.progress=Math.min(1,j.progress+worked/duration);
   if(worked>0&&!j.contributors.includes(u.id))j.contributors.push(u.id);
   if(j.progress>=1-1e-8){d.warehouse=true;if(j.targetTier)d.warehouseTier=j.targetTier;if(j.radius)d.footprintRadius=j.radius;delete d.upgradeJob;for(const worker of game.units)if(j.contributors.includes(worker.id))gain(worker,'build');u.order=null;events.push('Magazzino completato · '+d.id)}
  }else if(order.type==='housing'){
   const b=game.buildings.find(v=>v.id===order.building&&constructionCrew(v.housingJob).includes(u.id));if(!b){u.order=null;continue}
   const job=b.housingJob,duration=hutSeconds(job.level);worked=Math.min(available,Math.max(0,(1-job.progress)*duration));job.progress=Math.min(1,job.progress+worked/duration);
   if(worked>0&&!job.contributors.includes(u.id))job.contributors.push(u.id);
   if(job.progress>=1-1e-8){b.huts[job.slot]=job.level;b.housingJob=null;for(const worker of game.units){if(job.contributors.includes(worker.id))gain(worker,'build');if(worker.order?.type==='housing'&&worker.order.building===b.id)worker.order=null;if(worker.pausedOrder?.type==='housing'&&worker.pausedOrder.building===b.id)worker.pausedOrder=null}events.push('Capanna completata · livello '+job.level)}
  }else if(order.type==='build'){
   const b=game.buildings.find(v=>v.id===order.building&&v.status==='site'&&constructionCrew(v).includes(u.id));if(!b){u.order=null;continue}
   const duration=buildSeconds(b.catalogId);
   worked=Math.min(available,Math.max(0,(1-b.progress)*duration));b.progress=Math.min(1,b.progress+worked/duration);
   if(worked>0){b.contributors??=[];if(!b.contributors.includes(u.id))b.contributors.push(u.id)}
   if(b.progress>=1-1e-8){b.progress=1;b.status='complete';setCrew(b,[]);for(const worker of game.units){if(b.contributors.includes(worker.id))gain(worker,'build');if(worker.order?.type==='build'&&worker.order.building===b.id)worker.order=null;if(worker.pausedOrder?.type==='build'&&worker.pausedOrder.building===b.id)worker.pausedOrder=null}if(isTotem(b)){foundVillage(game,b);events.push('Villaggio fondato! Seleziona il totem per assegnare il nome.')}else events.push(isHousing(b)?'Lotto residenziale completato':'Edificio neutro completato')}
  }
  u.stamina=Math.max(0,u.stamina-worked*CONFIG.staminaDrain);
  if(u.stamina<=1e-8){beginRest(u);restTick(game,u,0,world,events)}
 }
 changed=dispatchFood(game,seconds,world)||changed;
 changed=syncVillage(game)||changed;
 changed=civicTick(game,seconds)||changed;
 changed=separateUnits(game,world)||changed;
 return {changed,events};
}

// P5: no freely chosen function; a manager must actually be inside.
export function setManager(game,b,id){
 if(b.status!=='complete'||isHousing(b)||isTotem(b))return false;
 if(id===null){b.managerId=null;b.function='none';return true}
 const u=game.units.find(u=>u.id===id&&u.inside===b.id);
 if(!u||!b.occupants.includes(id))return false;
 b.managerId=id;b.function=game.logistics&&isArtisan(u)?'craft':'none';return true;
}
export function activity(u){
 if(u.voyage)return ({launch:'Varo',landing:'Sbarco',sea:u.voyage.returning?'Rientro alla riva':u.voyage.path.length?'Navigazione':u.voyage.fishing?'Pesca in mare':'Barca ferma'})[u.voyage.phase];
 if(u.resting){
  const base=u.inside?'Riposo in capanna':u.order?.type==='rest'?'Rientro alla capanna':'Riposo all’aperto / in attesa di posto';
  return u.pausedOrder?.type==='gather'?base+' · raccolta sospesa':base;
 }
 if(u.inside)return 'All’interno';
 if(u.order?.storageWait!==undefined)return 'Attesa: spazio nel deposito';
 if(u.order?.type==='craft-return')return 'Rientro al laboratorio';
 if(u.order?.type==='plant')return 'Semina · '+u.order.phase;
 if(u.order?.type==='harvest')return 'Raccolta coltura · '+u.order.phase;
 if(u.order?.type==='hunt')return u.order.phase==='deposit'?'Consegna cibo della caccia':'Caccia';
 if(u.order?.type==='ration')return u.order.autoSupply?'Rifornimento personale automatico':'Prelievo razioni';
 if(u.order?.type==='food-delivery')return (u.order.autoSupply?'Distribuzione automatica':'Distribuzione razioni')+' · '+({pickup:'prelievo',delivery:'consegna',waiting:'attesa scorte',unload:'scarico'}[u.order.phase]||'');
 if(u.order?.type==='gather'&&GATHER_FOOD.includes(resourceOf(u.order))&&u.order.phase!=='deposit')return 'Raccolta '+resourceName(resourceOf(u.order));
 if(u.order?.type==='practice')return 'Pratica artigianale';
 if(u.order?.type==='craft-haul')return 'Logistica laboratorio · '+({pickup:'prelievo',delivery:'consegna',output:'ritiro prodotto',external:'consegna prodotto',unload:'scarico',waiting:'attesa'}[u.order.phase]||'');
 if(u.order?.type==='tool-pickup')return 'Ritiro attrezzatura';
 if(u.order?.type==='gather'&&u.order.phase!=='deposit'&&resourceOf(u.order)==='fiber')return 'Raccolta fibre in corso';
 if(u.order?.phase==='unload')return 'Scarica materiali non richiesti';
 if(u.order?.type==='gather'&&u.order.phase!=='deposit'&&resourceOf(u.order)==='stone')return 'Raccolta pietra in corso';
 if(u.order?.phase==='pickup')return 'Verso il punto di raccolta';
 if(u.order?.phase==='delivery')return 'Trasporto al cantiere';
 if(u.order?.phase==='deposit')return 'Trasporto al deposito';
 if(u.order?.phase==='waiting')return 'In attesa di materiali o accesso';
 if(u.order?.type)return ({deposit:'Verso il deposito', 'loaded-move':'In movimento con carico',move:'In movimento',enter:'Verso edificio',gather:'Raccolta legna in corso',build:'Costruzione',housing:'Lavori residenziali',warehouse:'Costruzione magazzino'}[u.order.type]||'Disponibile');
 if(u.gatherStop)return 'Raccolta interrotta: '+u.gatherStop;
 return 'Disponibile';
}

// P6: dedicated save namespace; old geography sandbox saves remain untouched.
export const SAVE_KEY='ver-sacrum-def:early-game:v1';
export function encode(game){return JSON.stringify(game)}
export function decode(raw,catalog){
 const g=JSON.parse(raw);
 if(g?.version!==1||!Number.isInteger(g.seed)||!Array.isArray(g.units)||!g.units.length||!Array.isArray(g.buildings)||!Number.isInteger(g.wood)||g.wood<0||!Number.isInteger(g.nextBuilding)||g.nextBuilding<1||!g.zones||typeof g.zones!=='object')throw Error('Salvataggio early game non valido');
 const ids=new Set(),lots=new Set(),buildingIds=new Set(),defs=new Map(catalog.map(d=>[d.id,d]));
 if(g.logistics===true){if(g.wood!==0||!Array.isArray(g.depots)||!Number.isInteger(g.nextDepot)||g.nextDepot<1||new Set(g.depots.map(d=>d.id)).size!==g.depots.length||g.depots.some(d=>!/^d[1-9][0-9]*$/.test(d.id)||Number(d.id.slice(1))>=g.nextDepot||!Number.isFinite(d.x)||!Number.isFinite(d.y)||!Number.isSafeInteger(d.wood)||d.wood<0||(d.stone!==undefined&&(!Number.isSafeInteger(d.stone)||d.stone<0))))throw Error('Depositi non validi');for(const d of g.depots)d.stone??=0}
 else if(g.logistics!==undefined&&g.logistics!==false)throw Error('Modalità logistica non valida');
 const range=(n,min,max)=>Number.isInteger(n)&&n>=min&&n<=max;
 const validTools=t=>t===undefined||(t&&typeof t==='object'&&!Array.isArray(t)&&Object.entries(t).every(([k,n])=>Object.hasOwn(RECIPES,k)&&Number.isSafeInteger(n)&&n>0));
 if(g.foodEnabled!==undefined&&g.foodEnabled!==true)throw Error('Modalità alimentare non valida');
 if(g.foodDistributionEnabled!==undefined&&(g.foodDistributionEnabled!==true||!g.logistics||!g.foodEnabled))throw Error('Modalità distribuzione non valida');
 if(g.storageEnabled!==undefined&&(g.storageEnabled!==true||!g.logistics))throw Error('Modalità stoccaggio non valida');
 if(g.governanceEnabled!==undefined&&(g.governanceEnabled!==true||!g.logistics||!g.foodEnabled))throw Error('Modalità amministrativa non valida');
 if(g.foodEnabled){g.fields??=[];g.nextField??=1;if(!g.logistics||!Array.isArray(g.fauna)||!g.faunaCells||typeof g.faunaCells!=='object'||Array.isArray(g.faunaCells)||!Number.isFinite(g.faunaClock)||g.faunaClock<0||g.faunaClock>CONFIG.faunaStep+1e-6||Object.entries(g.faunaCells).some(([k,v])=>! /^-?[0-9]+:-?[0-9]+$/.test(k)||v!==true)||new Set(g.fauna.map(a=>a.id)).size!==g.fauna.length||g.fauna.some(a=>!['deer','boar'].includes(a.kind)||!/^f:-?[0-9]+:-?[0-9]+$/.test(a.id)||!g.faunaCells[a.id.slice(2)]||!['x','y','homeX','homeY','angle','turn'].every(k=>Number.isFinite(a[k]))||!range(a.count,0,4)||!Number.isSafeInteger(a.turns)||a.turns<0))throw Error('Fauna non valida')}
 if(g.logistics&&g.depots.some(d=>d.footprintRadius!==undefined&&(!d.warehouse||d.footprintRadius!==warehouseRadius(depotTier(d)))||d.upgradeJob?.radius!==undefined&&d.upgradeJob.radius!==warehouseRadius(d.upgradeJob.targetTier)))throw Error('Ingombro magazzino non valido');
 if(g.logistics&&g.depots.some(d=>!validTools(d.tools)||(d.food!==undefined&&(!Number.isSafeInteger(d.food)||d.food<0))||(d.seed!==undefined&&(!Number.isSafeInteger(d.seed)||d.seed<0))||(d.fiber!==undefined&&(!Number.isSafeInteger(d.fiber)||d.fiber<0))))throw Error('Inventario deposito non valido');
 for(const u of g.units){
  if(typeof u.id!=='string'||ids.has(u.id)||!Number.isFinite(u.x)||!Number.isFinite(u.y)||typeof u.name!=='string'||!['STR','INT','STA'].every(k=>range(u.stats?.[k],0,100))||!['build','wood'].every(k=>range(u.skills?.[k],0,CONFIG.skillMax))||u.maxHp!==Math.max(1,u.stats.STR+u.stats.STA)||!range(u.hp,0,u.maxHp))throw Error('Unità non valida');
  if(u.stamina===undefined){u.stamina=u.stats.STA;u.resting=false;u.pausedOrder=null;u.restRetry=0}
  if(u.gatherStop===undefined)u.gatherStop=null;
  if(!Number.isFinite(u.stamina)||u.stamina<0||u.stamina>u.stats.STA||typeof u.resting!=='boolean'||!Number.isFinite(u.restRetry)||u.restRetry<0||u.restRetry>CONFIG.restRetrySeconds||(!u.resting&&u.pausedOrder)||(u.gatherStop!==null&&typeof u.gatherStop!=='string'))throw Error('Stamina non valida');
  if(g.logistics){u.stats.AGI??=CONFIG.agilityDefault;u.skills.stone??=0;u.carriedStone??=0;u.skills.craft??=0;u.skills.fiber??=0;u.carriedFiber??=0;if(!range(u.skills.craft,0,CONFIG.skillMax)||!range(u.skills.fiber,0,CONFIG.skillMax)||!Number.isSafeInteger(u.carriedFiber)||u.carriedFiber<0||!validTools(u.tools))throw Error('Artigianato o inventario non valido');if(!range(u.stats.AGI,0,100)||!range(u.skills.stone,0,CONFIG.skillMax)||!Number.isSafeInteger(u.carriedWood)||u.carriedWood<0||!Number.isSafeInteger(u.carriedStone)||u.carriedStone<0||carriedWeight(u)>carryingCapacity(u))throw Error('Carico o abilità non validi')}
  if(g.foodEnabled){u.carriedSeed??=0;u.skills.farm??=0;if(!Number.isSafeInteger(u.carriedSeed)||u.carriedSeed<0||carriedWeight(u)>carryingCapacity(u)||!range(u.skills.farm,0,CONFIG.skillMax))throw Error('Agricoltura non valida')}
  if(u.foodCourier!==undefined&&(!g.foodDistributionEnabled||u.foodCourier!==true)||u.autoRations!==undefined&&(!g.foodDistributionEnabled||u.autoRations!==false))throw Error('Preferenze alimentari non valide');
  if(g.foodEnabled&&(!Number.isFinite(u.hunger)||u.hunger<0||u.hunger>100||!Number.isSafeInteger(u.carriedFood)||u.carriedFood<0||!['forage','hunt','fish'].every(k=>range(u.skills[k],0,CONFIG.skillMax))))throw Error('Nutrizione non valida');
  if(u.voyage){const v=u.voyage;if(!g.foodEnabled||!toolCount(u,'boats')||u.inside||u.resting||u.order||u.pausedOrder||!['launch','sea','landing'].includes(v.phase)||!finitePoint(v.shore)||!finitePoint(v.sea)||distance(v.shore,v.sea)>CONFIG.launchRange||!Array.isArray(v.path)||v.path.length>1201||!v.path.every(finitePoint)||typeof v.fishing!=='boolean'||v.returning!==undefined&&typeof v.returning!=='boolean'||v.phase!=='sea'&&(v.path.length!==1||distance(v.path[0],v.phase==='launch'?v.sea:v.shore)>1e-8)||v.fishing&&(v.phase!=='sea'||!toolCount(u,'nets'))||!Number.isFinite(v.remaining)||v.remaining<=0||v.remaining>CONFIG.gatherSeconds)throw Error('Navigazione non valida')}
  ids.add(u.id);
 }
 for(const b of g.buildings){
  const d=defs.get(b.catalogId);
  if(!d||typeof b.id!=='string'||!/^b[1-9][0-9]*$/.test(b.id)||Number(b.id.slice(1))>=g.nextBuilding||buildingIds.has(b.id)||!lotAligned(d,b.a,b.b)||!['site','complete'].includes(b.status)||!Array.isArray(b.occupants)||!Number.isFinite(b.progress)||b.progress<0||b.progress>1||!['none','craft'].includes(b.function)||b.cost!==buildCost(d)||b.cost===null)throw Error('Edificio non valido');
  if(b.builderIds===undefined)setCrew(b,b.builderId?[b.builderId]:[]);
  if(b.contributors===undefined)b.contributors=b.status==='site'&&b.progress>0?[...constructionCrew(b)]:[];
  if(!Array.isArray(b.builderIds)||new Set(b.builderIds).size!==b.builderIds.length||b.builderId!==(b.builderIds[0]??null)||!Array.isArray(b.contributors)||new Set(b.contributors).size!==b.contributors.length||b.contributors.some(id=>!ids.has(id)))throw Error('Squadra cantiere non valida');
  if(g.logistics)for(const j of [b.status==='site'?b:null,b.housingJob].filter(Boolean)){if(!Number.isInteger(j.materials)||j.materials<0||j.materials>j.cost||j.progress>0&&j.materials!==j.cost||!Number.isFinite(j.returnPoint?.x)||!Number.isFinite(j.returnPoint?.y))throw Error('Materiali cantiere non validi')}
  if(b.food!==undefined&&(!g.foodEnabled||!Number.isSafeInteger(b.food)||b.food<0||isTotem(b)))throw Error('Razioni edificio non valide');
  if(b.function==='craft'&&(!g.logistics||b.status!=='complete'||isHousing(b)||isTotem(b)||!isArtisan(g.units.find(u=>u.id===b.managerId&&u.inside===b.id))))throw Error('Gestore artigiano non valido');
  if(b.tools!==undefined||b.craftJob||b.craftQueue||b.craftHaulerId){
   if(!g.logistics||b.status!=='complete'||isHousing(b)||isTotem(b)||!validTools(b.tools)||craftStockWeight(b)>craftStockCapacity(b)||b.craftQueue!==undefined&&(!Array.isArray(b.craftQueue)||!b.craftQueue.length||b.craftQueue.length+(b.craftJob?1:0)>CONFIG.craftQueueMax||b.craftQueue.some(k=>!Object.hasOwn(RECIPES,k)))||b.craftQueue&&!b.craftJob||b.craftHaulerId!==undefined&&!g.units.some(u=>u.id===b.craftHaulerId&&activeWork(u,'craft-haul',b.id)))throw Error('Inventario/coda laboratorio non valida');
   if(b.craftJob){const j=b.craftJob,r=RECIPES[j.item];if(!Object.hasOwn(RECIPES,j.item)||!MATERIALS.every(k=>range(j[k],0,r[k]))||!Number.isFinite(j.progress)||j.progress<0||j.progress>=1||j.progress>0&&!craftReady(j)||MATERIALS.some(k=>j[k]>0)&&(!Number.isFinite(j.returnPoint?.x)||!Number.isFinite(j.returnPoint?.y)))throw Error('Produzione non valida')}
  }
  buildingIds.add(b.id);
  for(let i=0;i<d.w;i+=.5)for(let j=0;j<d.h;j+=.5){const k=(b.a+i)+':'+(b.b+j);if(lots.has(k))throw Error('Lotti sovrapposti');lots.add(k)}
  if(new Set(b.occupants).size!==b.occupants.length||b.occupants.some(id=>!g.units.some(u=>u.id===id&&u.inside===b.id))||(b.managerId!==null&&!b.occupants.includes(b.managerId)))throw Error('Occupanti non validi');
  if(isHousing(b)){
   if(!Array.isArray(b.huts)||b.huts.length!==4||!b.huts.every(n=>range(n,0,CONFIG.hutMaxLevel))||!b.huts.some(n=>n>0)||b.occupants.length>housingCapacity(b)||b.managerId!==null)throw Error('Lotto residenziale non valido');
   const j=b.housingJob;if(j!=null){if(j.builderIds===undefined)setCrew(j,j.builderId?[j.builderId]:[]);if(j.contributors===undefined)j.contributors=j.progress>0?[...constructionCrew(j)]:[];if(!Array.isArray(j.builderIds)||new Set(j.builderIds).size!==j.builderIds.length||j.builderId!==(j.builderIds[0]??null)||!Array.isArray(j.contributors)||new Set(j.contributors).size!==j.contributors.length||j.contributors.some(id=>!ids.has(id)))throw Error('Squadra residenziale non valida')}
   if(j!=null&&(!range(j.slot,0,3)||j.level!==b.huts[j.slot]+1||!range(j.level,1,CONFIG.hutMaxLevel)||j.cost!==hutCost(j.level)||!Number.isFinite(j.progress)||j.progress<0||j.progress>=1||b.status!=='complete'||!j.builderIds.every(id=>g.units.some(u=>u.id===id&&activeWork(u,'housing',b.id)))))throw Error('Lavori residenziali non validi');
  }else if(b.huts||b.housingJob)throw Error('Metadati residenziali non validi');
  if(isMicro(b)&&(d.w!==.5||d.h!==.5||b.occupants.length>1))throw Error('Capannina non valida');
  if(isTotem(b)&&(!g.logistics||d.w!==2||d.h!==2||b.occupants.length||b.managerId!==null||(b.status==='complete'&&b.materials!==b.cost)))throw Error('Totem non valido');
  if(b.status==='complete'&&(b.progress!==1||b.builderIds.length))throw Error('Edificio completo non valido');
  if(b.status==='site'&&(b.occupants.length||b.managerId!==null||b.progress>=1||!b.builderIds.every(id=>g.units.some(u=>u.id===id&&activeWork(u,'build',b.id)))))throw Error('Cantiere non valido');
 }
 const totems=g.buildings.filter(isTotem),completed=totems.find(b=>b.status==='complete');
 if(totems.length>1)throw Error('Più totem non supportati');
 if(completed){const v=g.village,bounds=villageBounds(completed);
  if(!v||v.id!=='v1'||!validVillageName(v.name)||v.totemId!==completed.id||v.centerA!==completed.a+1||v.centerB!==completed.b+1||Object.keys(bounds).some(k=>v[k]!==bounds[k])||!Array.isArray(v.buildingIds)||new Set(v.buildingIds).size!==v.buildingIds.length||!v.buildingIds.includes(completed.id)||v.buildingIds.some(id=>!g.buildings.some(b=>b.id===id&&b.status==='complete'&&insideVillage(b,bounds,defs.get(b.catalogId)))))throw Error('Villaggio non valido');
  syncVillage(g); // additive migration: previously omitted completed structures
  const c=v.civic;if(c!==undefined){if(!g.governanceEnabled||!c||!TRIBUTE_RATES.includes(c.rate)||!TRIBUTE_RATES.includes(c.lastRate)||!Number.isFinite(c.cooldown)||c.cooldown<0||c.cooldown>CONFIG.tributeCooldown||((c.cooldown===0)!==(c.lastRate===0))||!Number.isFinite(c.clock)||c.clock<0||c.clock>=CONFIG.loyaltyInterval||!Array.isArray(c.members)||new Set(c.members.map(m=>m?.id)).size!==c.members.length||c.members.some(m=>!m||!ids.has(m.id)||!range(m.loyalty,0,100)))throw Error('Amministrazione villaggio non valida')}
  if(g.governanceEnabled&&!c)syncCivic(g);
 }else if(g.village!=null)throw Error('Villaggio senza totem completato');
 for(const u of g.units)if(u.home!==undefined&&(!g.logistics||!g.buildings.some(b=>b.id===u.home&&isHousing(b)&&b.status==='complete')))throw Error('Residenza assegnata non valida');
 for(const b of g.buildings)if(isHousing(b)&&homeResidents(g,b).length>housingCapacity(b))throw Error('Residenza sovraffollata');
 if(g.logistics){const eligible=new Set(villageDepots(g));for(const d of g.depots)if(d.reserveFood!==undefined&&(!g.governanceEnabled||!g.village?.civic||!eligible.has(d)||!Number.isSafeInteger(d.reserveFood)||d.reserveFood<=0))throw Error('Riserva alimentare non valida')}
 for(const u of g.units){
  if(u.inside!==null&&!g.buildings.some(b=>b.status==='complete'&&b.id===u.inside&&b.occupants.includes(u.id)))throw Error('Posizione interna non valida');
  if(u.pausedOrder&&!workType(u.pausedOrder))throw Error('Lavoro sospeso non valido');
  if(u.resting&&u.order&&u.order.type!=='rest')throw Error('Ordine durante riposo non valido');
  for(const [o,paused] of [[u.order,false],[u.pausedOrder,true]]){
   if(!o)continue;
   if(!['move','enter','gather','build','housing','rest','deposit','loaded-move','warehouse','practice','craft-haul','tool-pickup','craft-return','hunt','ration','food-delivery','plant','harvest'].includes(o.type)||(!paused&&u.inside)||!Array.isArray(o.path)||o.path.length>2401||o.path.some(p=>!Number.isFinite(p.x)||!Number.isFinite(p.y)))throw Error('Ordine non valido');
   if(o.storageWait!==undefined&&(!g.storageEnabled||!['deposit','gather','hunt'].includes(o.type)||o.phase!=='deposit'||o.path.length||!Number.isFinite(o.storageWait)||o.storageWait<0||o.storageWait>CONFIG.logisticsRetry))throw Error('Attesa deposito non valida');
   if(o.type==='build'&&!g.buildings.some(b=>b.id===o.building&&b.status==='site'&&constructionCrew(b).includes(u.id)))throw Error('Ordine cantiere non valido');
   if(o.type==='housing'&&!g.buildings.some(b=>isHousing(b)&&b.id===o.building&&constructionCrew(b.housingJob).includes(u.id)))throw Error('Ordine residenziale non valido');
   if(['plant','harvest'].includes(o.type)&&(!g.foodEnabled||!g.fields.some(f=>f.id===o.field&&f.workerId===u.id&&(o.type==='plant'?f.stage==='planting':f.stage==='ripe'))||!['waiting','pickup','unload','plant','harvest','deposit'].includes(o.phase)||['pickup','unload','deposit'].includes(o.phase)&&!g.depots.some(d=>d.id===o.depot)||o.type==='harvest'&&(!Number.isFinite(o.remaining)||o.remaining<=0||o.remaining>CONFIG.harvestSeconds)))throw Error('Ordine agricolo non valido');
   if(o.type==='hunt'&&(!g.foodEnabled||!toolCount(u,'hunting')||!g.fauna.some(a=>a.id===o.animal)||!['hunt','deposit'].includes(o.phase)||!Number.isFinite(o.remaining)||o.remaining<=0||o.remaining>CONFIG.huntSeconds||o.phase==='deposit'&&!g.depots.some(d=>d.id===o.depot)))throw Error('Caccia non valida');
   if(o.autoSupply!==undefined&&(!g.foodDistributionEnabled||o.autoSupply!==true||!['ration','food-delivery'].includes(o.type)||o.type==='ration'&&u.autoRations===false||o.type==='food-delivery'&&!u.foodCourier))throw Error('Incarico automatico non valido');
   if(o.type==='ration'&&(!g.foodEnabled||!g.depots.some(d=>d.id===o.depot)))throw Error('Razione non valida');
   if(o.type==='food-delivery'&&(!g.foodEnabled||!g.buildings.some(b=>b.id===o.building&&b.status==='complete'&&!isTotem(b))||!['waiting','pickup','delivery','unload'].includes(o.phase)||['pickup','unload'].includes(o.phase)&&!g.depots.some(d=>d.id===o.depot)))throw Error('Consegna razioni non valida');
   if(o.type==='craft-return'&&(!g.logistics||!isArtisan(u)||!g.buildings.some(b=>b.id===o.building&&b.status==='complete'&&!isHousing(b)&&!isTotem(b))))throw Error('Rientro artigiano non valido');
   if(o.type==='craft-haul'&&(!g.logistics||!g.buildings.some(b=>b.id===o.building&&b.craftHaulerId===u.id)||!['waiting','pickup','delivery','unload','output','external'].includes(o.phase)||!['both','inputs','outputs'].includes(o.mode)||o.phase==='pickup'&&!MATERIALS.includes(o.resource)||['pickup','unload','external'].includes(o.phase)&&!g.depots.some(d=>d.id===o.depot)))throw Error('Trasporto artigianale non valido');
   if(['practice','tool-pickup'].includes(o.type)&&(!g.logistics||!g.depots.some(d=>d.id===o.depot)||(o.type==='practice'&&(!Number.isFinite(o.remaining)||o.remaining<=0||o.remaining>CONFIG.practiceSeconds))||(o.type==='tool-pickup'&&!Object.hasOwn(RECIPES,o.item))))throw Error('Ordine artigianale non valido');
   if(o.type==='warehouse'&&(!g.logistics||!g.depots.some(d=>d.id===o.depot&&d.upgradeJob?.builderId===u.id)))throw Error('Ordine magazzino non valido');
   if(o.type==='enter'&&!g.buildings.some(b=>b.id===o.building&&b.status==='complete'&&!isTotem(b)))throw Error('Ingresso non valido');
   if(o.type==='rest'&&(!u.resting||!g.buildings.some(b=>isHousing(b)&&b.id===o.building&&b.status==='complete')))throw Error('Rientro non valido');
   if(g.logistics){if(['deposit','gather'].includes(o.type)&&!g.depots.some(d=>d.id===o.depot))throw Error('Destinazione deposito non valida');if(o.type==='gather'&&!['forest','deposit'].includes(o.phase))throw Error('Fase raccolta non valida');if(['build','housing'].includes(o.type)&&!['pickup','delivery','waiting','work','unload'].includes(o.phase))throw Error('Fase approvvigionamento non valida');if(o.type==='loaded-move'&&(!Number.isFinite(o.target?.x)||!Number.isFinite(o.target?.y)))throw Error('Destinazione carico non valida')}
   else if(['deposit','loaded-move'].includes(o.type))throw Error('Ordine logistica in partita legacy');
   if(o.type==='gather'){
    if(o.resource!==undefined&&(!g.logistics||![...MATERIALS,...(g.foodEnabled?GATHER_FOOD:[])].includes(o.resource)))throw Error('Risorsa non valida');
    if(!Number.isFinite(o.target?.x)||!Number.isFinite(o.target?.y)||!Number.isFinite(o.remaining)||o.remaining<0||o.remaining>CONFIG.gatherSeconds+1e-9)throw Error('Raccolta non valida');
    // Zero-length legacy cycles cannot establish an unpaid completed cycle.
    // Restart that cycle, preserving previous credits rather than issuing a duplicate.
    if(o.remaining<=1e-12)o.remaining=CONFIG.gatherSeconds;
    if(o.cycles===undefined)o.cycles=0;
    if(!Number.isInteger(o.cycles)||o.cycles<0)throw Error('Raccolta non valida');
   }
  }
 }
 if(g.logistics)for(const d of g.depots){const j=d.upgradeJob;if(d.warehouse!==undefined&&typeof d.warehouse!=='boolean'||d.warehouseTier!==undefined&&(!g.storageEnabled||!d.warehouse||!range(d.warehouseTier,1,4)))throw Error('Tipo deposito non valido');const tier=j?.targetTier??1;if(j&&(!range(tier,1,4)||tier!==depotTier(d)+1||j.targetTier!==undefined&&!g.storageEnabled||j.wood!==CONFIG.warehouseWood*tier||j.stone!==CONFIG.warehouseStone*tier||!Number.isFinite(j.progress)||j.progress<0||j.progress>=1||!Array.isArray(j.contributors)||new Set(j.contributors).size!==j.contributors.length||j.contributors.some(id=>!ids.has(id))||(j.builderId!==null&&!g.units.some(u=>u.id===j.builderId&&[u.order,u.pausedOrder].some(o=>o?.type==='warehouse'&&o.depot===d.id)))))throw Error('Cantiere magazzino non valido')}
 if(g.foodEnabled){if(!Array.isArray(g.fields)||!Number.isSafeInteger(g.nextField)||g.nextField<1||new Set(g.fields.map(f=>f.id)).size!==g.fields.length||new Set(g.fields.map(f=>f.a+':'+f.b)).size!==g.fields.length)throw Error('Campi non validi');for(const f of g.fields){const c=fieldCenter(f.a,f.b);if(!/^p[1-9][0-9]*$/.test(f.id)||Number(f.id.slice(1))>=g.nextField||!Number.isSafeInteger(f.a)||!Number.isSafeInteger(f.b)||f.x!==c.x||f.y!==c.y||!['empty','planting','growing','ripe'].includes(f.stage)||typeof f.sown!=='boolean'||!Number.isFinite(f.progress)||f.progress<0||f.progress>1||!Number.isFinite(f.growth)||f.growth<0||f.growth>CONFIG.growSeconds||!range(f.food,0,CONFIG.fieldFood)||!range(f.seeds,0,CONFIG.fieldSeed)||f.stage!=='ripe'&&(f.food||f.seeds)||f.stage==='growing'&&(!f.sown||f.progress!==1)||f.stage==='planting'&&f.progress>0&&!f.sown||f.workerId!==null&&!g.units.some(u=>u.id===f.workerId&&[u.order,u.pausedOrder].some(o=>['plant','harvest'].includes(o?.type)&&o.field===f.id))||[0,.5].some(da=>[0,.5].some(db=>lots.has((f.a+da)+':'+(f.b+db)))))throw Error('Campo non valido')}}
 for(const [key,z] of Object.entries(g.zones))if(! /^(?:(?:stone|fiber|wild|fish|shell|seed):)?-?[0-9]+:-?[0-9]+$/.test(key)||!range(z?.left,0,CONFIG.zoneCapacity)||!Number.isFinite(z.until))throw Error('Zona non valida');
 return g;
}


