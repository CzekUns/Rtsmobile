// Pure simulation. World coordinates in metres; skills in integer hundredths.
export const CONFIG=Object.freeze({count:5,statMin:20,statMax:50,skillMax:10000,initialSkillMax:1000,builderMin:300,skillGain:25,spacing:2,speed:1.6,maxDistance:120,step:2,woodCost:5,workSeconds:15,gatherSeconds:4,zoneSize:96,zoneCapacity:20,zoneCooldown:300000,gatherAmount:5,hutCost:5,hutWorkSeconds:15,hutMaxLevel:3});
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
 for(let ring=0;ring<=1000&&units.length<count;ring+=ring<24?CONFIG.spacing:32){
  const n=ring===0?1:Math.min(96,Math.max(8,Math.ceil(2*Math.PI*ring/CONFIG.spacing)));
  for(let i=0;i<n&&units.length<count;i++){
   const angle=i*2*Math.PI/n,p={x:origin.x+Math.cos(angle)*ring,y:origin.y+Math.sin(angle)*ring};
   const t=terrain(p.x,p.y);if(!t.code||t.code===1||!t.walk||t.water||units.some(u=>distance(u,p)<CONFIG.spacing-.001))continue;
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
 if(!walk(from.x,from.y)||!walk(to.x,to.y))return null;
 if(segment(from.x,from.y,to.x,to.y))return [{x:to.x,y:to.y}];
 const step=CONFIG.step,key=(x,y)=>x+':'+y,point=(x,y)=>({x:from.x+x*step,y:from.y+y*step});
 const open=[{i:0,j:0,g:0,f:distance(from,to),prev:null}],best=new Map([['0:0',0]]),passable=new Map(),edges=new Map();
 const cellWalk=(i,j,p)=>{const k=key(i,j);if(!passable.has(k))passable.set(k,walk(p.x,p.y));return passable.get(k)};
 const edgeWalk=(a,b,p,q)=>{const k=a<b?a+'|'+b:b+'|'+a;if(!edges.has(k))edges.set(k,segment(p.x,p.y,q.x,q.y));return edges.get(k)};
 for(let count=0;open.length&&count<2400;count++){
  open.sort((a,b)=>a.f-b.f);const n=open.shift(),p=point(n.i,n.j);
  if(n.g!==best.get(key(n.i,n.j)))continue;
  if(distance(p,to)<=step*2&&segment(p.x,p.y,to.x,to.y)){const out=[{x:to.x,y:to.y}];let q=n;while(q.prev){out.unshift(point(q.i,q.j));q=q.prev}return out}
  for(const [di,dj] of [[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]]){
   const i=n.i+di,j=n.j+dj,next=point(i,j);if(distance(from,next)>CONFIG.maxDistance+12||!cellWalk(i,j,next)||!edgeWalk(key(n.i,n.j),key(i,j),p,next))continue;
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
  if(distance(u,target)>CONFIG.maxDistance+10)return null;
  for(let n=0;n<8;n++){
   const k=i+n,angle=k*2.39996323,r=k===0?0:CONFIG.spacing*Math.sqrt(k),p={x:target.x+Math.cos(angle)*r,y:target.y+Math.sin(angle)*r};
   if(chosen.some(q=>distance(p,q)<1.2))continue;
   const path=route(u,p,world.walk,world.segment);if(path){chosen.push(p);return {u,path}}
  }
  return null;
 });
}
export function enterOrder(u,b,world){
 if(!b||b.status!=='complete'||u.inside||b.occupants.length>=housingCapacity(b))return false;
 const path=approach(u,world.access(b),world);if(!path)return false;u.order={type:'enter',building:b.id,path};return true;
}
export function finishEnter(u,b){if(!b||b.status!=='complete'||u.inside||b.occupants.includes(u.id)||b.occupants.length>=housingCapacity(b))return false;u.inside=b.id;b.occupants.push(u.id);u.order=null;return true}
export function exitBuilding(game,u,b,world){
 if(u.inside!==b.id)return false;
 const p=world.access(b).find(p=>world.walk(p.x,p.y)&&!game.units.some(v=>!v.inside&&distance(v,p)<1));
 if(!p)return false;u.x=p.x;u.y=p.y;u.inside=null;u.order=null;b.occupants=b.occupants.filter(id=>id!==u.id);if(b.managerId===u.id)b.managerId=null;return true;
}

// P4: one resource, one buildable neutral prototype. All other catalog entries remain visible but locked.
export const HOUSING_ID='housing-lot';
export const isHousing=b=>b?.catalogId===HOUSING_ID;
export const housingCapacity=b=>isHousing(b)?b.huts.filter(n=>n>0).length:Infinity;
export const busyBuilder=u=>u?.order?.type==='build'||u?.order?.type==='housing';
export function buildCost(def){return def?.id===HOUSING_ID?CONFIG.hutCost:def?.id==='generic-small-basic-timber'?CONFIG.woodCost:null}
export const hutCost=level=>CONFIG.hutCost*level;
export const hutSeconds=level=>CONFIG.hutWorkSeconds*level;
export function housingReason(game,u,b,slot){
 if(!isHousing(b)||b.status!=='complete'||!Number.isInteger(slot)||slot<0||slot>=4)return 'Lotto o spazio non valido';
 if(b.housingJob)return 'Lavori già in corso';
 if(!canBuild(u)||busyBuilder(u))return 'Serve un costruttore disponibile';
 const level=b.huts[slot]+1;if(level>CONFIG.hutMaxLevel)return 'Livello massimo';
 if(game.wood<hutCost(level))return 'Legna insufficiente: '+game.wood+'/'+hutCost(level);
 return '';
}
export function startHousing(game,u,b,slot,world){
 const reason=housingReason(game,u,b,slot);if(reason)return reason;
 const path=approach(u,world.access(b),world);if(!path)return 'Lotto non raggiungibile';
 const level=b.huts[slot]+1,cost=hutCost(level);
 cancelOrder(game,u);game.wood-=cost;
 b.housingJob={slot,level,cost,progress:0,builderId:u.id};
 u.order={type:'housing',building:b.id,path};return '';
}
export function zoneKey(x,y){return Math.floor(x/CONFIG.zoneSize)+':'+Math.floor(y/CONFIG.zoneSize)}
export function zoneLeft(game,key,now){const z=game.zones[key];return z&&z.until>now?z.left:CONFIG.zoneCapacity}
export function gatherOrder(game,u,target,world,now){
 if(u.inside||!world.forest(target.x,target.y)||zoneLeft(game,zoneKey(target.x,target.y),now)<=0)return false;
 const path=route(u,target,world.walk,world.segment);if(!path)return false;
 cancelOrder(game,u);u.order={type:'gather',path,target:{x:target.x,y:target.y},remaining:CONFIG.gatherSeconds};return true;
}
export function cancelOrder(game,u){
 if(u.order?.type==='build'){
  const b=game.buildings.find(b=>b.id===u.order.building&&b.status==='site');
  if(b){game.wood+=b.cost;game.buildings=game.buildings.filter(v=>v!==b)}
 }
 if(u.order?.type==='housing'){const b=game.buildings.find(b=>b.id===u.order.building&&b.housingJob?.builderId===u.id);if(b){game.wood+=b.housingJob.cost;b.housingJob=null}}
 u.order=null;
}
export function constructionReason(game,u,def,a,b,world){
 if(!canBuild(u))return 'Serve un costruttore selezionato e disponibile';
 if(busyBuilder(u))return 'Costruttore già impegnato: annulla il cantiere prima';
 const cost=buildCost(def);if(cost===null)return 'Materiali o tecniche non ancora disponibili nell’early game';
 if(game.wood<cost)return 'Legna insufficiente: '+game.wood+'/'+cost;
 const reason=world.validate(def,a,b);if(reason)return reason;
 if(world.unitOnLot(game,def,a,b))return 'Sposta i giovani fuori dal lotto';
 return '';
}
export function startBuild(game,u,def,a,b,world){
 const reason=constructionReason(game,u,def,a,b,world);if(reason)return reason;
 const site={id:'b'+game.nextBuilding,catalogId:def.id,a,b,status:'site',cost:buildCost(def),progress:0,builderId:u.id,occupants:[],managerId:null,function:'none'};
 if(def.id===HOUSING_ID){site.huts=[1,0,0,0];site.housingJob=null}
 const path=approach(u,world.access(site),world.withLot?world.withLot(def,a,b):world);if(!path)return 'Lotto non raggiungibile (limite percorso locale '+CONFIG.maxDistance+' m)';
 // Reserve synchronously before any future orders.
 cancelOrder(game,u);game.nextBuilding++;game.wood-=site.cost;game.buildings.push(site);u.order={type:'build',building:site.id,path};
 return '';
}
export function execute(game,command,world,now=Date.now()){
 if(!command)return '';
 if(command.type==='attack')return 'Ordine attacco previsto, combattimento non implementato';
 const units=command.units.map(id=>game.units.find(u=>u.id===id&&!u.inside)).filter(Boolean);
 let count=0;
 if(command.type==='move'){
  for(const item of groupTargets(game,units.map(u=>u.id),command.target,world)){
   if(!item)continue;cancelOrder(game,item.u);item.u.order={type:'move',path:item.path};count++;
  }
 }else for(const u of units){
  if(command.type==='gather'){if(gatherOrder(game,u,command.target,world,now))count++}
  else if(command.type==='enter'){
   const b=game.buildings.find(v=>v.id===command.target.id);
   if(busyBuilder(u))continue;
   if(enterOrder(u,b,world))count++;
  }
 }
 return count?count+' ordine/i assegnato/i':'Bersaglio non disponibile o non raggiungibile (max '+CONFIG.maxDistance+' m)';
}
export function tick(game,seconds,world,now=Date.now()){
 if(!Number.isFinite(seconds)||seconds<=0)return {changed:false,events:[]};
 let changed=false,events=[];
 for(const u of game.units){
  if(!u.order||u.inside)continue;changed=true;
  const order=u.order,wasMoving=!!order.path?.length,result=advance(u,seconds,world);
  if(result==='blocked'){cancelOrder(game,u);events.push(u.name+': percorso bloccato');continue}
  if(result!=='arrived')continue;
  if(wasMoving&&(order.type==='gather'||order.type==='build'||order.type==='housing'))continue;
  if(order.type==='move'){u.order=null;continue}
  if(order.type==='enter'){const b=game.buildings.find(v=>v.id===order.building);if(!finishEnter(u,b))u.order=null;continue}
  if(order.type==='gather'){
   if(!world.forest(order.target.x,order.target.y)){u.order=null;continue}
   order.remaining-=seconds;if(order.remaining>0)continue;
   const key=zoneKey(order.target.x,order.target.y),left=zoneLeft(game,key,now),amount=Math.min(left,CONFIG.gatherAmount);
   if(amount){game.wood+=amount;game.zones[key]={left:left-amount,until:now+CONFIG.zoneCooldown};gain(u,'wood');events.push('+'+amount+' legna')}
   else events.push('Zona esaurita');
   u.order=null;continue;
  }
  if(order.type==='housing'){
   const b=game.buildings.find(v=>v.id===order.building&&v.housingJob?.builderId===u.id);if(!b){u.order=null;continue}
   const job=b.housingJob;job.progress=Math.min(1,job.progress+seconds/hutSeconds(job.level));
   if(job.progress>=1){b.huts[job.slot]=job.level;b.housingJob=null;gain(u,'build');u.order=null;events.push('Capanna completata · livello '+job.level)}
   continue;
  }
  if(order.type==='build'){
   const b=game.buildings.find(v=>v.id===order.building&&v.status==='site');if(!b){u.order=null;continue}
   b.progress=Math.min(1,b.progress+seconds/CONFIG.workSeconds);
   if(b.progress>=1){b.status='complete';b.builderId=null;gain(u,'build');u.order=null;events.push(isHousing(b)?'Lotto residenziale completato':'Edificio neutro completato')}
  }
 }
 return {changed,events};
}

// P5: no freely chosen function; a manager must actually be inside.
export function setManager(game,b,id){
 if(b.status!=='complete'||isHousing(b))return false;
 if(id===null){b.managerId=null;b.function='none';return true}
 const u=game.units.find(u=>u.id===id&&u.inside===b.id);
 if(!u||!b.occupants.includes(id))return false;
 b.managerId=id;b.function='none';return true;
}
export function activity(u){return u.inside?'All’interno':({move:'In movimento',enter:'Verso edificio',gather:'Raccolta legna',build:'Costruzione',housing:'Lavori residenziali'}[u.order?.type]||'Disponibile')}

// P6: dedicated save namespace; old geography sandbox saves remain untouched.
export const SAVE_KEY='ver-sacrum-def:early-game:v1';
export function encode(game){return JSON.stringify(game)}
export function decode(raw,catalog){
 const g=JSON.parse(raw);
 if(g?.version!==1||!Number.isInteger(g.seed)||!Array.isArray(g.units)||!g.units.length||!Array.isArray(g.buildings)||!Number.isInteger(g.wood)||g.wood<0||!Number.isInteger(g.nextBuilding)||g.nextBuilding<1||!g.zones||typeof g.zones!=='object')throw Error('Salvataggio early game non valido');
 const ids=new Set(),lots=new Set(),buildingIds=new Set(),defs=new Map(catalog.map(d=>[d.id,d]));
 const range=(n,min,max)=>Number.isInteger(n)&&n>=min&&n<=max;
 for(const u of g.units){
  if(typeof u.id!=='string'||ids.has(u.id)||!Number.isFinite(u.x)||!Number.isFinite(u.y)||typeof u.name!=='string'||!['STR','INT','STA'].every(k=>range(u.stats?.[k],0,100))||!Object.keys(SKILLS).every(k=>range(u.skills?.[k],0,CONFIG.skillMax))||u.maxHp!==Math.max(1,u.stats.STR+u.stats.STA)||!range(u.hp,0,u.maxHp))throw Error('Unità non valida');
  ids.add(u.id);
 }
 for(const b of g.buildings){
  const d=defs.get(b.catalogId);
  if(!d||typeof b.id!=='string'||!/^b[1-9][0-9]*$/.test(b.id)||Number(b.id.slice(1))>=g.nextBuilding||buildingIds.has(b.id)||!Number.isSafeInteger(b.a)||!Number.isSafeInteger(b.b)||!['site','complete'].includes(b.status)||!Array.isArray(b.occupants)||!Number.isFinite(b.progress)||b.progress<0||b.progress>1||b.function!=='none'||b.cost!==buildCost(d)||b.cost===null)throw Error('Edificio non valido');
  buildingIds.add(b.id);
  for(let i=0;i<d.w;i++)for(let j=0;j<d.h;j++){const k=(b.a+i)+':'+(b.b+j);if(lots.has(k))throw Error('Lotti sovrapposti');lots.add(k)}
  if(new Set(b.occupants).size!==b.occupants.length||b.occupants.some(id=>!g.units.some(u=>u.id===id&&u.inside===b.id))||(b.managerId!==null&&!b.occupants.includes(b.managerId)))throw Error('Occupanti non validi');
  if(isHousing(b)){
   if(!Array.isArray(b.huts)||b.huts.length!==4||!b.huts.every(n=>range(n,0,CONFIG.hutMaxLevel))||!b.huts.some(n=>n>0)||b.occupants.length>housingCapacity(b)||b.managerId!==null)throw Error('Lotto residenziale non valido');
   const j=b.housingJob;if(j!=null&&(!range(j.slot,0,3)||j.level!==b.huts[j.slot]+1||!range(j.level,1,CONFIG.hutMaxLevel)||j.cost!==hutCost(j.level)||!Number.isFinite(j.progress)||j.progress<0||j.progress>=1||b.status!=='complete'||!g.units.some(u=>u.id===j.builderId&&!u.inside&&u.order?.type==='housing'&&u.order.building===b.id)))throw Error('Lavori residenziali non validi');
  }else if(b.huts||b.housingJob)throw Error('Metadati residenziali non validi');
  if(b.status==='complete'&&(b.progress!==1||b.builderId!==null))throw Error('Edificio completo non valido');
  if(b.status==='site'&&(b.occupants.length||b.managerId!==null||!g.units.some(u=>u.id===b.builderId&&!u.inside&&u.order?.type==='build'&&u.order.building===b.id)))throw Error('Cantiere non valido');
 }
 for(const u of g.units){
  if(u.inside!==null&&!g.buildings.some(b=>b.status==='complete'&&b.id===u.inside&&b.occupants.includes(u.id)))throw Error('Posizione interna non valida');
  const o=u.order;if(o&&(!['move','enter','gather','build','housing'].includes(o.type)||u.inside||!Array.isArray(o.path)||o.path.length>2401||o.path.some(p=>!Number.isFinite(p.x)||!Number.isFinite(p.y))))throw Error('Ordine non valido');
  if(o?.type==='build'&&!g.buildings.some(b=>b.id===o.building&&b.status==='site'&&b.builderId===u.id))throw Error('Ordine cantiere non valido');
  if(o?.type==='housing'&&!g.buildings.some(b=>isHousing(b)&&b.id===o.building&&b.housingJob?.builderId===u.id))throw Error('Ordine residenziale non valido');
  if(o?.type==='enter'&&!g.buildings.some(b=>b.id===o.building&&b.status==='complete'))throw Error('Ingresso non valido');
  if(o?.type==='gather'&&(!Number.isFinite(o.target?.x)||!Number.isFinite(o.target?.y)||!Number.isFinite(o.remaining)))throw Error('Raccolta non valida');
 }
 for(const [key,z] of Object.entries(g.zones))if(!/^-?[0-9]+:-?[0-9]+$/.test(key)||!range(z?.left,0,CONFIG.zoneCapacity)||!Number.isFinite(z.until))throw Error('Zona non valida');
 return g;
}
