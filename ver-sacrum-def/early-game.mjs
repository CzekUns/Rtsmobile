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

// P3: bounded local A*, metric movement, no teleportation.
export function route(from,to,walk,segment){
 if(!Number.isFinite(to.x)||!Number.isFinite(to.y)||distance(from,to)>CONFIG.maxDistance)return null;
 if(!walk(to.x,to.y))return null;
 if(segment(from.x,from.y,to.x,to.y))return [{x:to.x,y:to.y}];
 const step=CONFIG.step,key=(x,y)=>x+':'+y,point=(x,y)=>({x:from.x+x*step,y:from.y+y*step});
 const open=[{i:0,j:0,g:0,f:distance(from,to),prev:null}],best=new Map([['0:0',0]]);
 for(let count=0;open.length&&count<2400;count++){
  open.sort((a,b)=>a.f-b.f);const n=open.shift(),p=point(n.i,n.j);
  if(n.g!==best.get(key(n.i,n.j)))continue;
  if(distance(p,to)<=step*2&&segment(p.x,p.y,to.x,to.y)){const out=[{x:to.x,y:to.y}];let q=n;while(q.prev){out.unshift(point(q.i,q.j));q=q.prev}return out}
  for(const [di,dj] of [[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]]){
   const i=n.i+di,j=n.j+dj,next=point(i,j);if(distance(from,next)>CONFIG.maxDistance+12||!walk(next.x,next.y)||!segment(p.x,p.y,next.x,next.y))continue;
   const g=n.g+Math.hypot(di,dj)*step,k=key(i,j);if(g>=(best.get(k)??Infinity))continue;best.set(k,g);open.push({i,j,g,f:g+distance(next,to),prev:n});
  }
 }
 return null;
}
export function approach(unit,candidates,world){
 for(const p of [...candidates].sort((a,b)=>distance(unit,a)-distance(unit,b))){
  if(!world.walk(p.x,p.y))continue;const path=route(unit,p,world.walk,world.segment);if(path)return path;
 }
 return null;
}
export function moveOrder(u,target,world){
 const path=route(u,target,world.walk,world.segment);if(!path)return false;
 u.order={type:'move',path};return true;
}
export function advance(u,seconds,world){
 if(!u.order)return 'idle';
 const path=u.order.path;let budget=CONFIG.speed*seconds;
 while(path?.length){
  const next=path[0],d=distance(u,next);
  if(d<1e-6){path.shift();continue}
  const f=Math.min(1,budget/d),x=u.x+(next.x-u.x)*f,y=u.y+(next.y-u.y)*f;
  if(!world.segment(u.x,u.y,x,y))return 'blocked';
  u.x=x;u.y=y;budget-=d*f;if(f<1)return 'moving';path.shift();if(budget<=1e-8&&path.length)return 'moving';
 }
 return 'arrived';
}
export function groupTargets(game,ids,target,world){
 const chosen=[];return ids.map((id,i)=>{
  const u=game.units.find(v=>v.id===id&&!v.inside);if(!u)return null;
  for(let n=0;n<64;n++){
   const k=i+n,angle=k*2.39996323,r=k===0?0:CONFIG.spacing*Math.sqrt(k),p={x:target.x+Math.cos(angle)*r,y:target.y+Math.sin(angle)*r};
   if(chosen.some(q=>distance(p,q)<1.2))continue;
   const path=route(u,p,world.walk,world.segment);if(path){chosen.push(p);return {u,path}}
  }
  return null;
 });
}
export function enterOrder(u,b,world){
 if(!b||b.status!=='complete'||u.inside)return false;
 const path=approach(u,world.access(b),world);if(!path)return false;u.order={type:'enter',building:b.id,path};return true;
}
export function finishEnter(u,b){if(!b||b.status!=='complete'||u.inside)return false;u.inside=b.id;b.occupants.push(u.id);u.order=null;return true}
export function exitBuilding(game,u,b,world){
 if(u.inside!==b.id)return false;
 const p=world.access(b).find(p=>world.walk(p.x,p.y)&&!game.units.some(v=>!v.inside&&distance(v,p)<1));
 if(!p)return false;u.x=p.x;u.y=p.y;u.inside=null;u.order=null;b.occupants=b.occupants.filter(id=>id!==u.id);if(b.managerId===u.id)b.managerId=null;return true;
}
