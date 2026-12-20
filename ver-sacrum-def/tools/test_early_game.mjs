import {gestureAction,stickVector,miniPoint} from '../mobile-input.mjs';
import {motionPose} from '../gaia-mannequin.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../early-game.mjs';
import {catalog,earlySizes,earlyGenericCatalog,footprint,totemDefinition,validateTotem,cells,toGrid,toWorld,validate,validateLevelled,foundationProfile,foundationLayout,FOUNDATION_RULES,buildingMaterial} from '../gaia-buildings.mjs';
const def=catalog.find(d=>d.id==='generic-small-basic-timber');
const land=()=>({code:26,walk:true,build:true,forest:false,water:false});
const origin={x:0,y:0};
function fixture(count=5){
 const g=E.createGame(42,origin,land,count);
 const lots=()=>new Set(g.buildings.flatMap(b=>cells(catalog.find(d=>d.id===b.catalogId),b.a,b.b).map(([a,b])=>a+':'+b)));
 const inside=(d,a,b,x,y)=>{const [i,j]=toGrid(x,y);return i>=a&&i<a+d.w&&j>=b&&j<b+d.h};
 const blocked=(x,y)=>x>=8&&x<=10&&Math.abs(y)<4;
 const walk=(x,y,extra)=>{const [a,b]=toGrid(x,y);return !blocked(x,y)&&!lots().has(Math.floor(a)+':'+Math.floor(b))&&(!extra||!inside(extra.d,extra.a,extra.b,x,y))};
 const segment=(ax,ay,bx,by,extra)=>{const n=Math.max(1,Math.ceil(Math.hypot(bx-ax,by-ay)/.25));for(let i=0;i<=n;i++)if(!walk(ax+(bx-ax)*i/n,ay+(by-ay)*i/n,extra))return false;return true};
 const access=b=>{const d=catalog.find(d=>d.id===b.catalogId);return [[b.a+d.w/2,b.b-.22],[b.a-.22,b.b+d.h/2]].map(p=>{const [x,y]=toWorld(...p);return {x,y}})};
 const w={walk:(x,y)=>walk(x,y),segment:(a,b,c,d)=>segment(a,b,c,d),forest:(x,y)=>x>=2&&x<=7&&y>=5&&y<=9,access,validate:(d,a,b)=>validate(d,a,b,lots(),land),unitOnLot:(game,d,a,b)=>game.units.some(u=>!u.inside&&inside(d,a,b,u.x,u.y)),withLot:(d,a,b)=>({...w,walk:(x,y)=>walk(x,y,{d,a,b}),segment:(x,y,X,Y)=>segment(x,y,X,Y,{d,a,b})})};
 return {g,w,u:g.units.find(E.canBuild)};
}
function until(g,w,condition,max=120,hz=20,onTick=()=>{}){
 for(let i=0;i<max*hz;i++){E.tick(g,1/hz,w,i*1000/hz);onTick();if(condition())return i/hz}
 throw Error('timeout simulation');
}
// Mirrors the main preview adapter: full perimeter access slots every 1.25 m.
function perimeterFixture(count=5){
 const g=E.createGame(42,origin,land,count);
 const lots=()=>new Set(g.buildings.flatMap(b=>cells(catalog.find(d=>d.id===b.catalogId),b.a,b.b).map(([a,b])=>a+':'+b)));
 const inside=(d,a,b,x,y)=>{const [i,j]=toGrid(x,y);return i>=a&&i<a+d.w&&j>=b&&j<b+d.h};
 const blocked=(x,y)=>x>=8&&x<=10&&Math.abs(y)<4;
 const walk=(x,y,extra)=>{const [a,b]=toGrid(x,y);return !blocked(x,y)&&!lots().has(Math.floor(a)+':'+Math.floor(b))&&(!extra||!inside(extra.d,extra.a,extra.b,x,y))};
 const segment=(ax,ay,bx,by,extra)=>{const n=Math.max(1,Math.ceil(Math.hypot(bx-ax,by-ay)/.25));for(let i=0;i<=n;i++)if(!walk(ax+(bx-ax)*i/n,ay+(by-ay)*i/n,extra))return false;return true};
 const access=b=>{
  const d=catalog.find(d=>d.id===b.catalogId),a=b.a,c=b.b,slots=n=>Array.from({length:Math.max(1,Math.floor(n*4))},(_,i)=>(i+.5)/4);
  const front=slots(d.w).map(i=>[a+i,c-.25]);
  const sides=[...slots(d.h).flatMap(j=>[[a-.25,c+j],[a+d.w+.25,c+j]]),...slots(d.w).map(i=>[a+i,c+d.h+.25])];
  return [...front,...(b.status==='site'||E.isHousing(b)?sides:[])].map(([i,j])=>{const [x,y]=toWorld(i,j);return {x,y}});
 };
 const w={walk:(x,y)=>walk(x,y),segment:(a,b,c,d)=>segment(a,b,c,d),forest:(x,y)=>x>=2&&x<=7&&y>=5&&y<=9,access,validate:(d,a,b)=>validate(d,a,b,lots(),land),unitOnLot:(game,d,a,b)=>game.units.some(u=>!u.inside&&inside(d,a,b,u.x,u.y)),withLot:(d,a,b)=>({...w,walk:(x,y)=>walk(x,y,{d,a,b}),segment:(x,y,X,Y)=>segment(x,y,X,Y,{d,a,b})})};
 return {g,w,u:g.units.find(E.canBuild)};
}
function completedHousing(count=3){
 const ctx=perimeterFixture(count),home=catalog.find(d=>d.id===E.HOUSING_ID);
 ctx.g.wood=5;const err=E.startBuildGroup(ctx.g,[ctx.u],home,4,0,ctx.w);assert.equal(err,'');
 until(ctx.g,ctx.w,()=>ctx.g.buildings[0].status==='complete');
 return {...ctx,b:ctx.g.buildings[0]};
}
test('P1 deterministic IDs, no inherited resources, stat/skill ranges and exact Total Level',()=>{
 const a=E.createGame(42,origin,land),b=E.createGame(42,origin,land);
 assert.deepEqual(a,b);assert.equal(a.units.length,5);assert.equal(new Set(a.units.map(u=>u.id)).size,5);assert.equal(a.wood,0);assert.equal(a.buildings.length,0);assert(a.units.some(E.canBuild));
 for(const u of a.units){assert(Object.values(u.stats).every(v=>Number.isInteger(v)&&v>=20&&v<=50));assert(Object.values(u.skills).every(v=>Number.isInteger(v)&&v>=0&&v<=1000));assert.equal(u.maxHp,u.stats.STR+u.stats.STA);assert.equal(E.totalLevel(u),u.skills.build+u.skills.wood)}
 for(const u of a.units)for(const v of a.units)if(u!==v)assert(E.distance(u,v)>=1.999);
 const u=a.units[0];u.skills.build=9999;E.gain(u,'build');assert.equal(u.skills.build,10000);u.skills.wood=10000;assert.equal(E.totalLevel(u),20000);assert.equal(E.formatSkill(20000),'200.00');
 assert.throws(()=>E.createGame(1,origin,()=>({code:0,walk:false})));
});
test('P2 singleton, MOD clear, group fixture and attack placeholder',()=>{
 const {g,w}=fixture(10),s=E.selectBox(g,u=>[u.x,u.y],[-20,-20,20,20]);assert.equal(s.units.length,10);
 assert.equal(E.dispatch(g,E.emptySelection(),{kind:'unit',id:'u1'}).selection.units[0],'u1');
 assert.equal(E.dispatch(g,s,{kind:'ground',x:1,y:2}).command.type,'move');
 assert.equal(E.dispatch(g,s,{kind:'building',id:'b1'}).command.type,'enter');
 assert.equal(E.dispatch(g,s,{kind:'forest',x:4,y:6}).command.type,'gather');
 const a=E.dispatch(g,s,{kind:'enemy',id:'fixture'}).command;assert.equal(a.type,'attack');assert.match(E.execute(g,a,w),/non implementato/);assert(g.units.every(u=>u.order===null));
 assert.deepEqual(E.dispatch(g,s,{kind:'ground'},true).selection,E.emptySelection());
});
test('P3 obstacle detour, 15/30/60 Hz and local distance limit',()=>{
 const {w}=fixture(),from={x:0,y:0},to={x:15,y:0};assert.equal(w.segment(0,0,15,0),false);
 assert(E.route(from,to,w.walk,w.segment).length>1);assert.equal(E.route(from,{x:200,y:0},w.walk,w.segment),null);
 for(const hz of [15,30,60]){const u={...from};assert(E.moveOrder(u,to,w));for(let i=0;i<30*hz;i++){const result=E.advance(u,1/hz,w);assert.notEqual(result,'blocked');if(result==='arrived')break}assert(E.distance(u,to)<.00001)}
});
test('P3 group destinations distinct and movement completes',()=>{
 const {g,w}=fixture();const t={x:15,y:10},ids=g.units.map(u=>u.id),plans=E.groupTargets(g,ids,t,w);assert(plans.every(Boolean));assert.equal(new Set(plans.map(p=>JSON.stringify(p.path.at(-1)))).size,ids.length);
 E.execute(g,{type:'move',units:ids,target:t},w);until(g,w,()=>g.units.every(u=>!u.order));
});
test('P4–P6 from zero: gather, validate, reserve, cancel, reload mid-site, complete, enter, manage, exit',()=>{
 const {g,w,u}=fixture();assert.match(E.startBuild(g,u,def,4,0,w),/Legna insufficiente/);
 assert.equal(E.buildCost(catalog.find(d=>d.id==='generic-small-basic-stone')),null);
 const initialSkill=u.skills.wood;assert(E.gatherOrder(g,u,{x:4,y:6},w,0));until(g,w,()=>g.wood>=5);assert.equal(g.wood,5);assert.equal(u.order?.type,'gather');E.stopOrder(g,u);assert.equal(u.order,null);assert.equal(u.skills.wood,Math.min(10000,initialSkill+E.CONFIG.skillGain));
 assert.equal(E.startBuild(g,u,def,4,0,w),'');assert.equal(g.wood,0);assert.equal(g.buildings[0].status,'site');assert.match(w.validate(def,4,0),/occupato/);
 E.cancelOrder(g,u);assert.equal(g.wood,5);assert.equal(g.buildings.length,0);
 assert.equal(E.startBuild(g,u,def,4,0,w),'');const builderSkill=u.skills.build;
 until(g,w,()=>g.buildings[0].progress>.15);const copy=E.decode(E.encode(g),catalog);assert.deepEqual(copy,g);
 // Replace original object state, preserving fixture's live occupancy closure.
 Object.assign(g,copy);const restored=g.units.find(v=>v.id===u.id);
 until(g,w,()=>g.buildings[0].status==='complete');assert.equal(g.wood,0);assert.equal(restored.skills.build,Math.min(10000,builderSkill+E.CONFIG.skillGain));
 const b=g.buildings[0];assert.equal(b.function,'none');assert.equal(E.setManager(g,b,restored.id),false);
 assert(E.enterOrder(restored,b,w));until(g,w,()=>restored.inside===b.id);assert.deepEqual(b.occupants,[restored.id]);assert(E.setManager(g,b,restored.id));assert.equal(b.function,'none');
 assert.deepEqual(E.decode(E.encode(g),catalog),g);assert(E.exitBuilding(g,restored,b,w));assert.equal(restored.inside,null);assert.equal(b.managerId,null);assert.equal(b.occupants.length,0);
 assert.throws(()=>E.decode('{"version":1}',catalog));
});
test('P4 no resource duplication when multiple units exhaust a zone',()=>{
 const {g,w}=fixture();for(const u of g.units)assert(E.gatherOrder(g,u,{x:4,y:6},w,0));until(g,w,()=>g.units.every(u=>!u.order));assert.equal(g.wood,E.CONFIG.zoneCapacity);assert.equal(E.zoneLeft(g,E.zoneKey(4,6),10000),0);
});

test('Levelled stone foundations: moderate slopes, burial, maximum relief and existing hazards',()=>{
 const terrain=()=>({code:26,walk:true,height:200,water:false,forest:false,slope:18,build:false});
 const height=(x,y)=>200+x*.18,profile=foundationProfile(def,0,0,height);
 assert(Math.abs(profile.relief-1.272792206)<1e-6);
 assert.equal(validateLevelled(def,0,0,new Set(),terrain,height),'');
 const layout=foundationLayout(profile,1.35);
 assert(layout.center-layout.depth/2+FOUNDATION_RULES.clearance < -profile.relief*1.35);
 assert(Math.abs(layout.center+layout.depth/2+FOUNDATION_RULES.cap)<1e-9);
 assert.match(validateLevelled(def,0,0,new Set(),terrain,(x,y)=>200+x*.4),/Dislivello/);
 assert.match(validateLevelled(def,0,0,new Set(),()=>({...terrain(),slope:26}),()=>200),/Pendenza/);
 assert.match(validateLevelled(def,0,0,new Set(),()=>({...terrain(),water:true}),()=>200),/Acqua/);
 assert.match(validateLevelled(def,0,0,new Set(['0:0']),terrain,height),/occupato/);
 assert.equal(validateLevelled(def,0,0,new Set(),terrain,()=>200),'');
 assert.match(validateLevelled(def,0,0,new Set(),terrain,()=>NaN),/Quote/);
});

test('Residential lot: one initial hut, timed expansion and upgrade, refund, capacity, resume',()=>{
 const {g,w,u}=fixture(),home=catalog.find(d=>d.id===E.HOUSING_ID);
 g.wood=30;assert.equal(E.startBuild(g,u,home,4,0,w),'');
 until(g,w,()=>g.buildings[0].status==='complete');
 const b=g.buildings[0];assert.deepEqual(b.huts,[1,0,0,0]);assert.equal(g.wood,25);assert.equal(E.housingCapacity(b),1);
 assert.equal(E.startHousing(g,u,b,1,w),'');assert.equal(g.wood,20);
 E.cancelOrder(g,u);assert.equal(g.wood,25);assert.equal(b.housingJob,null);
 assert.equal(E.startHousing(g,u,b,1,w),'');until(g,w,()=>b.housingJob?.progress>.2);
 Object.assign(g,E.decode(E.encode(g),catalog));const restored=g.buildings[0],builder=g.units.find(v=>v.id===u.id);
 until(g,w,()=>!restored.housingJob);assert.deepEqual(restored.huts,[1,1,0,0]);assert.equal(g.wood,20);
 assert.equal(E.startHousing(g,builder,restored,0,w),'');until(g,w,()=>!restored.housingJob);
 assert.deepEqual(restored.huts,[2,1,0,0]);assert.equal(g.wood,10);assert.equal(E.housingCapacity(restored),2);
 assert(E.finishEnter(g.units[0],restored));assert(E.finishEnter(g.units[1],restored));assert.equal(E.finishEnter(g.units[2],restored),false);assert.equal(E.setManager(g,restored,g.units[0].id),false);
 assert.deepEqual(E.decode(E.encode(g),catalog),g);
});

test('Stamina work cycle: no HP loss, auto rest in hut, persisted interrupted work and resume',()=>{
 const {g,w,u}=fixture(),home=catalog.find(d=>d.id===E.HOUSING_ID);g.wood=30;
 assert.equal(E.startBuild(g,u,home,4,0,w),'');until(g,w,()=>g.buildings[0].status==='complete');
 const b=g.buildings[0],hp=u.hp;u.stamina=2;
 assert.equal(E.startHousing(g,u,b,1,w),'');
 until(g,w,()=>u.inside===b.id&&u.resting);
 assert.equal(u.stamina,0);assert.equal(u.hp,hp);assert.equal(u.pausedOrder.type,'housing');assert(b.housingJob.progress>0);assert.equal(g.wood,20);
 assert.equal(E.exitBuilding(g,u,b,w),false);
 Object.assign(g,E.decode(E.encode(g),catalog));const restored=g.units.find(v=>v.id===u.id),lot=g.buildings[0];
 until(g,w,()=>!lot.housingJob);assert.deepEqual(lot.huts,[1,1,0,0]);assert.equal(restored.hp,hp);assert.equal(restored.inside,null);assert.equal(restored.pausedOrder,null);assert.equal(g.wood,20);
});
test('Stamina: walking free, outdoor fallback before first shelter, cancellation refunds once, legacy saves migrate',()=>{
 const {g,w,u}=fixture(),home=catalog.find(d=>d.id===E.HOUSING_ID);g.wood=5;
 const energy=u.stamina;assert(E.moveOrder(u,{x:2,y:4},w));until(g,w,()=>!u.order);assert.equal(u.stamina,energy);
 u.stamina=1;assert.equal(E.startBuild(g,u,home,4,0,w),'');
 until(g,w,()=>u.resting);assert.equal(u.pausedOrder.type,'build');assert.equal(g.wood,0);
 E.cancelOrder(g,u);E.cancelOrder(g,u);assert.equal(g.wood,5);assert.equal(g.buildings.length,0);
 until(g,w,()=>!u.resting);assert.equal(u.stamina,u.stats.STA);
 const old=JSON.parse(E.encode(g));for(const unit of old.units){delete unit.stamina;delete unit.resting;delete unit.pausedOrder;delete unit.restRetry}
 const migrated=E.decode(JSON.stringify(old),catalog);assert(migrated.units.every(v=>v.stamina===v.stats.STA&&!v.resting));
});

test('Mannequin animation: opposing strides, idle reset, work gestures and lying rest',()=>{
 const a=motionPose('walk',Math.PI/2),b=motionPose('walk',Math.PI*1.5);
 assert.equal(a.legs[0],-a.legs[1]);assert(a.legs[0]*b.legs[0]<0);assert(a.legs[0]*a.arms[0]<0);
 const idle=motionPose('idle'),sleep=motionPose('sleep');assert(idle.legs.every(x=>x===0));assert.equal(sleep.tilt,-Math.PI/2);assert(sleep.height<idle.height);
 assert.notEqual(motionPose('work',0).elbows[0],motionPose('work',Math.PI).elbows[0]);
});

test('Seven Kingdoms gestures: select, issue order, box select, pan, pinch and safe placement',()=>{
 const g=(v={})=>gestureAction(v);
 assert.equal(g(),'select');assert.equal(g({modified:true}),'order');
 assert.equal(g({drag:true}),'box');assert.equal(g({modified:true,drag:true}),'pan');
 assert.equal(g({pinch:true,drag:true}),'none');assert.equal(g({draft:true,drag:true}),'place-drag');assert.equal(g({draft:true}),'place-tap');
 assert.equal(g({legacy:true,modified:true}),'clear');assert.equal(g({legacy:true,modified:true,drag:true}),'box');
 assert.equal(g({legacy:true,drag:true}),'pan');assert.equal(g({legacy:true}),'context-tap');
 assert.deepEqual(stickVector(1,1,40),{x:0,y:0});assert.deepEqual(stickVector(80,0,40),{x:1,y:0});
 assert.deepEqual(miniPoint(.5,.5,{x:100,y:200},2000,4),{x:100,y:200});
 assert.deepEqual(miniPoint(1,0,{x:100,y:200},2000,4),{x:350,y:450});
});

test('Construction crew: one site and one material debit, contextual assist, independent stop and reassign, persistent paused site',()=>{
 const {g,w,u}=fixture(),v=g.units.find(x=>x!==u);g.wood=5;
 assert.equal(E.startBuildGroup(g,[u,v],def,4,0,w),'');const b=g.buildings[0];assert.equal(g.wood,0);assert.deepEqual(E.constructionCrew(b),[u.id,v.id]);
 until(g,w,()=>b.progress>.10&&b.progress<.75);
 const progress=b.progress;
 const select={units:[v.id],building:null};
 const command=E.dispatch(g,select,{kind:'building',id:b.id}).command;
 assert.equal(command.type,'assist');
 E.stopOrder(g,v);assert.deepEqual(E.constructionCrew(b),[u.id]);
 E.execute(g,{type:'move',units:[u.id],target:{x:1,y:5}},w);
 assert.equal(g.buildings.length,1);assert.equal(g.wood,0);assert.equal(b.progress,progress);assert.equal(E.constructionCrew(b).length,0);
 assert.deepEqual(E.decode(E.encode(g),catalog),g);
 E.execute(g,command,w);assert.deepEqual(E.constructionCrew(b),[v.id]);assert.equal(g.wood,0);
 E.assistConstruction(g,b,[u],w);assert.equal(E.constructionCrew(b).length,2);
 until(g,w,()=>b.status==='complete');assert.equal(b.progress,1);assert.equal(g.wood,0);assert.equal(b.builderIds.length,0);assert(g.units.every(x=>x.order?.building!==b.id&&x.pausedOrder?.building!==b.id));assert.deepEqual(E.decode(E.encode(g),catalog),g);
});
test('Parallel builders accelerate actual progress; explicit site cancellation refunds once',()=>{
 const a=fixture(),b=fixture();a.g.wood=b.g.wood=5;
 assert.equal(E.startBuild(a.g,a.u,def,4,0,a.w),'');
 assert.equal(E.startBuildGroup(b.g,b.g.units,def,4,0,b.w),'');
 const sa=a.g.buildings[0],sb=b.g.buildings[0];assert(sb.builderIds.length>=2);
 // Put workers at their already validated destinations, testing only labour rate.
 for(const g of [a.g,b.g])for(const u of g.units)if(u.order?.type==='build'){Object.assign(u,u.order.path.at(-1));u.order.path=[]}
 E.tick(a.g,1,a.w);E.tick(b.g,1,b.w);assert(sb.progress>sa.progress);
 assert(E.cancelSite(b.g,sb));assert.equal(b.g.wood,5);assert.equal(E.cancelSite(b.g,sb),false);assert.equal(b.g.wood,5);assert(b.g.units.every(u=>!u.order));
});
test('Multiple builders retain reservations during exhaustion; completed site clears paused work',()=>{
 const {g,w,u}=fixture(),v=g.units.find(x=>x!==u);g.wood=5;
 assert.equal(E.startBuildGroup(g,[u,v],def,4,0,w),'');const b=g.buildings[0];
 for(const worker of [u,v]){Object.assign(worker,worker.order.path.at(-1));worker.order.path=[]}
 u.stamina=1;v.stamina=v.stats.STA;
 E.tick(g,1,w);assert(u.resting);assert.equal(u.pausedOrder.type,'build');assert.equal(E.constructionCrew(b).length,2);
 const restored=E.decode(E.encode(g),catalog);assert.deepEqual(restored,g);
 until(g,w,()=>b.status==='complete');assert.equal(u.pausedOrder,null);assert.equal(E.constructionCrew(b).length,0);assert.equal(g.wood,0);
});

function assertSpacing(g){
 const outside=g.units.filter(u=>!u.inside);
 for(let i=0;i<outside.length;i++)for(let j=i+1;j<outside.length;j++){
  const a=outside[i],b=outside[j],r=u=>u.resting&&u.order?.type!=='rest'?E.CONFIG.sleepRadius:E.CONFIG.bodyRadius;
  assert(E.distance(a,b)>=Math.max(E.CONFIG.unitSpacing,r(a)+r(b)+.08)-1e-5,'Bodies overlap: '+a.id+' '+b.id);
 }
}
test('Villager spacing: five gatherers use independent destinations and never overlap',()=>{
 const {g,w}=fixture();
 for(const u of g.units)assert(E.gatherOrder(g,u,{x:4,y:6},w,0));
 const targets=g.units.map(u=>u.order.target);
 for(let i=0;i<targets.length;i++)for(let j=i+1;j<targets.length;j++)assert(E.distance(targets[i],targets[j])>=E.CONFIG.unitSpacing-1e-6);
 until(g,w,()=>{assertSpacing(g);return g.units.every(u=>!u.order)});
 assert.equal(g.wood,E.CONFIG.zoneCapacity);
});
test('Villager spacing: crossing movements and standing obstacle',()=>{
 const g=E.createGame(5,origin,land,3),[a,b,c]=g.units;
 Object.assign(a,{x:-3,y:0});Object.assign(b,{x:3,y:0});Object.assign(c,{x:0,y:0});
 const w={walk:()=>true,segment:()=>true,forest:()=>true,access:()=>[]};
 assert(E.moveOrder(a,{x:3,y:1},w));assert(E.moveOrder(b,{x:-3,y:-1},w));
 until(g,w,()=>{assertSpacing(g);return g.units.every(u=>!u.order)},60);
 assert(E.distance(a,{x:3,y:1})<1e-5);assert(E.distance(b,{x:-3,y:-1})<1e-5);
});
test('Villager spacing: repair legacy overlaps and allow larger sleeping footprint',()=>{
 const g=E.createGame(8,origin,land,3),[a,b,c]=g.units;
 Object.assign(a,{x:0,y:0});Object.assign(b,{x:0,y:0});Object.assign(c,{x:0,y:0});
 E.beginRest(a);E.beginRest(b);
 const w={walk:()=>true,segment:()=>true,forest:()=>true,access:()=>[]};
 assert(E.separateUnits(g,w));assertSpacing(g);
 assert(a.resting&&b.resting);
});

// --- 0.42 audit regressions: stamina, housing access, cooperative build, collisions ---
test('Stamina regression: exact work drain, indoor +2/s and outdoor +0.5/s recovery without HP loss',()=>{
 const {g,w,u}=perimeterFixture(1),hp=u.hp;
 assert(E.gatherOrder(g,u,{x:4,y:6},w,0));
 until(g,w,()=>u.order&&!u.order.path.length);
 const before=u.order.remaining;u.stamina=10;
 E.tick(g,2,w,0);
 assert.equal(u.stamina,8);assert.equal(u.hp,hp);assert(Math.abs(u.order.remaining-(before-2))<1e-9);
 const outdoor=perimeterFixture(1),ou=outdoor.g.units[0];
 ou.stamina=0;E.beginRest(ou);
 E.tick(outdoor.g,2,outdoor.w,0);
 assert.equal(ou.stamina,1);assert(ou.resting);
 const inside=completedHousing(1),iu=inside.g.units[0];
 iu.stamina=10;iu.resting=true;assert(E.finishEnter(iu,inside.b));
 E.tick(inside.g,2,inside.w,0);
 assert.equal(iu.stamina,14);assert.equal(iu.hp,iu.maxHp);
});
test('Stamina regression: interrupted gather preserves remaining work and pays wood/skill once after full recovery',()=>{
 const {g,w,u}=perimeterFixture(1),initial=u.skills.wood;
 assert(E.gatherOrder(g,u,{x:4,y:6},w,0));
 until(g,w,()=>u.order&&!u.order.path.length);
 const before=u.order.remaining;u.stamina=.2;
 E.tick(g,.5,w,0);
 assert(u.resting);assert.equal(u.stamina,0);assert.equal(g.wood,0);
 assert.equal(u.pausedOrder?.type,'gather');assert(Math.abs(u.pausedOrder.remaining-(before-.2))<1e-9);
 until(g,w,()=>g.wood>=5,120);
 assert(!u.resting);assert.equal(u.order?.type,'gather');E.stopOrder(g,u);
 assert.equal(g.wood,5);assert.equal(u.skills.wood,Math.min(10000,initial+E.CONFIG.skillGain));assert.equal(u.hp,u.maxHp);
});
test('Stamina regression: outdoor rest retries and moves into a hut completed later',()=>{
 const {g,w}=perimeterFixture(2),home=catalog.find(d=>d.id===E.HOUSING_ID);
 const builder=g.units.find(E.canBuild),resting=g.units.find(x=>x!==builder);
 g.wood=5;assert.equal(E.startBuild(g,builder,home,4,0,w),'');
 Object.assign(resting,{x:-4,y:-4,stamina:0});E.beginRest(resting);
 until(g,w,()=>g.buildings[0].status==='complete');
 const b=g.buildings[0];
 until(g,w,()=>resting.inside===b.id,30);
 assert(b.occupants.includes(resting.id));
});
test('Housing access regression: capacity blocks simultaneous entries and reserves a hut for rest',()=>{
 const {g,w,b}=completedHousing(2);
 assert.equal(b.huts[0],1);
 for(const cmd of g.units.map(u=>E.dispatch(g,{units:[u.id],building:null},{kind:'building',id:b.id}).command))E.execute(g,cmd,w,0);
 until(g,w,()=>g.units.every(u=>!u.order&&!u.resting));
 assert.equal(b.occupants.length,1);assert.equal(g.units.filter(u=>u.inside===b.id).length,1);
 const occupant=g.units.find(u=>u.inside===b.id);assert(E.exitBuilding(g,occupant,b,w));
 assert.equal(b.occupants.length,0);
 const [p,q]=g.units;Object.assign(p,{x:-6,y:-6,stamina:0});Object.assign(q,{x:-6,y:-4,stamina:0});
 E.beginRest(p);E.beginRest(q);
 let maxOccupants=0;
 until(g,w,()=>g.units.every(u=>!u.resting),120,20,()=>{maxOccupants=Math.max(maxOccupants,b.occupants.length);assertSpacing(g)});
 assert.equal(maxOccupants,1);assert.equal(b.occupants.length,1);
});
test('Housing access regression: invalid or unreachable hut work never charges wood or leaves a job',()=>{
 const {g,w,b}=completedHousing(1);
 g.wood=5;
 assert.match(E.startHousing(g,g.units[0],b,4,w),/spazio/i);
 assert.match(E.startHousing(g,g.units[0],b,-1,w),/spazio/i);
 g.wood=4;assert.match(E.startHousing(g,g.units[0],b,1,w),/Legna/);
 assert.equal(g.wood,4);assert.equal(b.housingJob,null);
 g.wood=5;const noAccess={...w,access:()=>[]};
 assert.match(E.startHousing(g,g.units[0],b,1,noAccess),/raggiungibile/i);
 assert.equal(g.wood,5);assert.equal(b.housingJob,null);
 assert.equal(E.startHousing(g,g.units[0],b,1,w),'');assert.equal(g.wood,0);assert(b.housingJob);
 E.cancelOrder(g,g.units[0]);assert.equal(g.wood,5);assert.equal(b.housingJob,null);
 E.cancelOrder(g,g.units[0]);assert.equal(g.wood,5);
});
test('Housing access regression: execute enter picks a free access slot beside an occupied one',()=>{
 const {g,w,b}=completedHousing(3),builder=g.units.find(E.canBuild);
 const [mover,blocker]=g.units.filter(u=>u!==builder);
 Object.assign(builder,{x:-20,y:-20,order:null,inside:null,resting:false});
 Object.assign(mover,{x:0,y:0,stamina:mover.stats.STA,order:null,inside:null,resting:false});
 const nearest=[...w.access(b)].sort((p,q)=>E.distance(mover,p)-E.distance(mover,q))[0];
 Object.assign(blocker,{...nearest,resting:false,order:null,inside:null});
 const result=E.execute(g,E.dispatch(g,{units:[mover.id],building:null},{kind:'building',id:b.id}).command,w,0);
 assert.match(result,/1 ordine/);
 until(g,w,()=>{assertSpacing(g);return mover.inside===b.id},30);
});
test('BUG housing access: enterOrder must not select a blocked nearest access point and stall forever',()=>{
 const {g,w,b}=completedHousing(3),builder=g.units.find(E.canBuild);
 const [mover,blocker]=g.units.filter(u=>u!==builder);
 Object.assign(builder,{x:-20,y:-20,order:null,inside:null,resting:false});
 Object.assign(mover,{x:0,y:0,stamina:mover.stats.STA,order:null,inside:null,resting:false});
 const nearest=[...w.access(b)].sort((p,q)=>E.distance(mover,p)-E.distance(mover,q))[0];
 Object.assign(blocker,{...nearest,resting:false,order:null,inside:null});
 assert(E.enterOrder(mover,b,w));
 let entered=false;
 for(let i=0;i<20*30;i++){E.tick(g,1/20,w,(i+1)*50);assertSpacing(g);if(mover.inside===b.id){entered=true;break}}
 assert(entered,'enterOrder targeted the occupied nearest slot although 15 free perimeter slots existed');
});
test('BUG housing access: enterOrder accepts a resting unit and creates a save rejected by decode',()=>{
 const {g,w,b}=completedHousing(2),resting=g.units.find(u=>!E.canBuild(u));
 Object.assign(resting,{x:-5,y:-5,stamina:0,resting:true,order:null,pausedOrder:null,inside:null});
 assert.equal(E.enterOrder(resting,b,w),false,'enterOrder accepted a resting unit (order enter + resting, decode rejects the save)');
 assert.doesNotThrow(()=>E.decode(E.encode(g),catalog));
});
test('BUG stamina/housing access/collisions: automatic rest deadlocks when its planned access point is occupied',()=>{
 const {g,w,b}=completedHousing(2),builder=g.units.find(E.canBuild);
 for(const u of g.units){u.order=null;u.pausedOrder=null;u.inside=null;u.resting=false}b.occupants=[];
 const target=g.units.find(u=>u!==builder);
 Object.assign(target,{x:0,y:0,stamina:0,order:null,pausedOrder:null,inside:null,resting:false});
 Object.assign(builder,{x:-20,y:-20,stamina:builder.stats.STA,order:null,pausedOrder:null,inside:null,resting:false});
 E.beginRest(target);
 E.tick(g,.05,w,0);
 assert.equal(target.order?.type,'rest');
 const end=target.order.path.at(-1);
 Object.assign(builder,{x:end.x,y:end.y});
 let recovered=false;
 for(let i=0;i<20*30;i++){
  E.tick(g,1/20,w,(i+1)*50);assertSpacing(g);
  if(target.inside===b.id||target.stamina>0){recovered=true;break}
 }
 assert(recovered,'resting unit stayed at 0 stamina with order rest while another free access slot existed');
});
test('Cooperative build regression: five builders use distinct perimeter slots, work in parallel and all gain skill once',()=>{
 const {g,w}=perimeterFixture(5),before=g.units.map(u=>u.skills.build);g.wood=5;
 assert.equal(E.startBuildGroup(g,g.units,def,4,0,w),'');
 const b=g.buildings[0];assert.equal(g.wood,0);assert.equal(E.constructionCrew(b).length,5);
 const ends=g.units.map(u=>u.order.path.at(-1));
 for(let i=0;i<ends.length;i++)for(let j=i+1;j<ends.length;j++)assert(E.distance(ends[i],ends[j])>=E.CONFIG.unitSpacing-1e-6);
 for(const u of g.units){Object.assign(u,u.order.path.at(-1));u.order.path=[]}
 for(let i=0;i<100&&b.status!=='complete';i++){E.tick(g,1/20,w,i*50);assertSpacing(g)}
 assert.equal(b.status,'complete');assert.equal(b.progress,1);assert.equal(g.wood,0);
 g.units.forEach((u,i)=>{assert.equal(u.skills.build,Math.min(10000,before[i]+E.CONFIG.skillGain));assert.equal(u.order,null)});
 assert.deepEqual(E.decode(E.encode(g),catalog),g);
});
test('Cooperative build regression: unreachable qualified builders fail cleanly without site or wood debit',()=>{
 const {g,w}=perimeterFixture(5),qualified=g.units.filter(E.canBuild),helpers=g.units.filter(u=>!E.canBuild(u));g.wood=5;
 assert(qualified.length>0&&helpers.length>0);
 for(const u of qualified)Object.assign(u,{x:200,y:200});
 assert.match(E.startBuildGroup(g,g.units,def,4,0,w),/Nessun costruttore/);
 assert.equal(g.wood,5);assert.equal(g.buildings.length,0);assert.equal(g.nextBuilding,1);assert(g.units.every(u=>!u.order));
 assert.match(E.startBuildGroup(g,helpers,def,4,0,w),/costruttore/i);
 assert.equal(g.wood,5);assert.equal(g.buildings.length,0);
});
test('Cooperative build regression: removing one builder keeps the site; removing the last refunds once',()=>{
 const {g,w,u}=perimeterFixture(2),v=g.units.find(x=>x!==u);g.wood=5;
 assert.equal(E.startBuildGroup(g,[u,v],def,4,0,w),'');
 const b=g.buildings[0];
 E.cancelOrder(g,u);assert.equal(g.wood,0);assert.equal(g.buildings.length,1);assert.deepEqual(E.constructionCrew(b),[v.id]);assert.equal(b.status,'site');
 E.cancelOrder(g,v);assert.equal(g.wood,5);assert.equal(g.buildings.length,0);assert(g.units.every(x=>!x.order&&!x.pausedOrder));
 E.cancelOrder(g,v);assert.equal(g.wood,5);
});
test('Cooperative build regression: legacy single-builder saves migrate to crew and contributors',()=>{
 const {g,w,u}=perimeterFixture(1);g.wood=5;
 assert.equal(E.startBuild(g,u,def,4,0,w),'');
 until(g,w,()=>g.buildings[0].progress>.1);
 const old=JSON.parse(E.encode(g)),site=old.buildings[0];
 delete site.builderIds;delete site.contributors;site.builderId=u.id;
 const migrated=E.decode(JSON.stringify(old),catalog),restored=migrated.buildings[0];
 assert.deepEqual(E.constructionCrew(restored),[u.id]);assert.deepEqual(restored.contributors,[u.id]);
 until(migrated,w,()=>migrated.buildings[0].status==='complete');
 assert.deepEqual(E.decode(E.encode(migrated),catalog),migrated);
});
test('Collision regression: walker detours around a sleeping body with larger footprint',()=>{
 const g=E.createGame(5,origin,land,3),[a,b,c]=g.units;
 Object.assign(a,{x:-3,y:0});Object.assign(b,{x:0,y:0,resting:true,stamina:0,order:null});Object.assign(c,{x:-6,y:4});
 const w={walk:()=>true,segment:()=>true,forest:()=>true,access:()=>[]};
 assert(E.moveOrder(a,{x:3,y:0},w));
 until(g,w,()=>{assertSpacing(g);return !a.order},60);
 assert(E.distance(a,{x:3,y:0})<1e-5);assert.equal(b.x,0);assert.equal(b.y,0);assert(b.resting);
});
test('Collision regression: overlap repair stays on walkable side of a barrier and preserves spacing',()=>{
 const g=E.createGame(8,origin,land,3),[a,b,c]=g.units;
 for(const u of [a,b,c])Object.assign(u,{x:-.5,y:0});
 E.beginRest(a);E.beginRest(b);
 const walk=(x,y)=>x<.2,segment=(ax,ay,bx,by)=>{const n=Math.max(1,Math.ceil(Math.hypot(bx-ax,by-ay)/.05));for(let i=0;i<=n;i++)if(!walk(ax+(bx-ax)*i/n,ay+(by-ay)*i/n))return false;return true};
 const w={walk:x=>walk(x,0),segment,forest:()=>false,access:()=>[]};
 for(let i=0;i<5;i++)if(E.separateUnits(g,w))break;
 assertSpacing(g);assert([a,b,c].every(u=>u.x<.2));assert(a.resting&&b.resting);
});
test('BUG collisions: ten-unit group move stalls when a settled unit blocks another route waypoint',()=>{
 const {g,w}=perimeterFixture(10),ids=g.units.map(u=>u.id),target={x:12,y:-8};
 const plans=E.groupTargets(g,ids,target,w);assert.equal(plans.filter(Boolean).length,10);
 assert.equal(new Set(plans.map(p=>JSON.stringify(p.path.at(-1)))).size,10);
 E.execute(g,{type:'move',units:ids,target},w);
 until(g,w,()=>{assertSpacing(g);return g.units.every(u=>!u.order)},120);
 for(const u of g.units)assert(E.distance(u,target)<10);
});


test('Cloud review: blocked final shelter access releases rest route and recovers outside, then retries',()=>{
 const {g,w,b}=completedHousing(2),[u,v]=g.units;
 for(const x of g.units){x.order=null;x.pausedOrder=null;x.inside=null;x.resting=false}
 b.occupants=[];
 const access=w.access(b)[0],limited={...w,access:()=>[access]};
 Object.assign(u,{x:0,y:0,stamina:0});
 Object.assign(v,{x:-20,y:-20,stamina:v.stats.STA});
 E.beginRest(u);E.tick(g,.05,limited,0);assert.equal(u.order?.type,'rest');
 Object.assign(v,access);
 E.tick(g,.05,limited,50);
 assert.equal(u.order,null);assert(u.resting);assert(u.stamina>0);assert.equal(u.hp,u.maxHp);
 assert.equal(b.occupants.length,0);assert.doesNotThrow(()=>E.decode(E.encode(g),catalog));
 until(g,limited,()=>u.stamina>=1,10);
 Object.assign(v,{x:-20,y:-20});
 until(g,limited,()=>u.inside===b.id,30);
 assert.equal(b.occupants.length,1);
});

// --- 0.44 continuous gathering: autonomous cycles, exhaustion, stop, rest, reload, fps ---
test('Continuous gather 0.44: two automatic cycles, stop and reassignment interrupt, deselection does not',()=>{
 const {g,w,u}=perimeterFixture(1),initial=u.skills.wood;
 const selection={units:[u.id],building:null};
 assert.equal(E.execute(g,{type:'gather',units:[u.id],target:{x:4,y:6}},w,0),'1 ordine/i assegnato/i');
 assert.equal(u.order?.type,'gather');
 // MOD clear / selection change in the dispatcher must not interrupt the job.
 assert.deepEqual(E.dispatch(g,selection,{kind:'ground'},true).selection,E.emptySelection());
 E.tick(g,1,w,0);assert.equal(u.order?.type,'gather');
 until(g,w,()=>g.wood>=10,60);
 assert.equal(g.wood,10);assert.equal(u.skills.wood,Math.min(10000,initial+2*E.CONFIG.skillGain));
 assert.equal(u.order?.type,'gather');assert(u.order.cycles>=2);assert.equal(u.hp,u.maxHp);
 E.stopOrder(g,u);assert.equal(u.order,null);assert.equal(u.pausedOrder,null);
 const wood=g.wood,skill=u.skills.wood;E.tick(g,8,w,16000);
 assert.equal(g.wood,wood);assert.equal(u.skills.wood,skill);
 assert(E.gatherOrder(g,u,{x:4,y:6},w,16000));
 until(g,w,()=>u.order&&!u.order.path.length&&g.wood>wood,30);
 E.execute(g,{type:'move',units:[u.id],target:{x:1,y:5}},w,16000);
 assert.equal(u.order?.type,'move');
 const after=g.wood;until(g,w,()=>!u.order,30);assert.equal(g.wood,after);
});
test('Continuous gather 0.44: shared zone cap, explicit exhaustion cause and no double credit',()=>{
 const {g,w}=perimeterFixture(5),initial=g.units.map(u=>u.skills.wood);
 for(const u of g.units)assert(E.gatherOrder(g,u,{x:4,y:6},w,0));
 until(g,w,()=>g.units.every(u=>!u.order),120,20,()=>assertSpacing(g));
 assert.equal(g.wood,E.CONFIG.zoneCapacity);
 assert.equal(E.zoneLeft(g,E.zoneKey(4,6),10000),0);
 const gains=g.units.reduce((sum,u,i)=>sum+u.skills.wood-initial[i],0);
 assert.equal(gains,E.CONFIG.skillGain*(E.CONFIG.zoneCapacity/E.CONFIG.gatherAmount));
 assert(g.units.some(u=>u.gatherStop==='zona esaurita'));
 assert(g.units.every(u=>u.order===null&&!u.resting&&u.hp===u.maxHp));
 for(const u of g.units)assert(E.activity(u)==='Raccolta interrotta: zona esaurita'||E.activity(u)==='Disponibile');
});
test('Continuous gather 0.44: explicit stop during rest clears paused gather and never resumes',()=>{
 const {g,w,u}=perimeterFixture(1),initial=u.skills.wood;
 assert(E.gatherOrder(g,u,{x:4,y:6},w,0));
 until(g,w,()=>u.order&&!u.order.path.length,60);
 u.stamina=.3;E.tick(g,.5,w,0);
 assert(u.resting);assert.equal(u.pausedOrder?.type,'gather');
 E.stopOrder(g,u);assert.equal(u.pausedOrder,null);assert.equal(u.order,null);
 until(g,w,()=>!u.resting&&u.stamina>=u.stats.STA,120);
 E.tick(g,20,w,100000);
 assert.equal(g.wood,0);assert.equal(u.skills.wood,initial);assert.equal(u.order,null);
});
test('Continuous gather 0.44: indoor rest pauses with exact partial cycle and resumes once',()=>{
 const {g,w,b,u}=completedHousing(1),initial=u.skills.wood;
 Object.assign(u,{stamina:1.5,resting:false,order:null,pausedOrder:null,inside:null,gatherStop:null});
 assert(E.gatherOrder(g,u,{x:4,y:6},w,0));
 until(g,w,()=>u.resting,60);
 assert.equal(u.stamina,0);assert.equal(u.pausedOrder?.type,'gather');
 const partial=u.pausedOrder.remaining;assert(partial>0&&partial<E.CONFIG.gatherSeconds);
 assert.equal(g.wood,0);assert.equal(u.skills.wood,initial);
 assert(E.activity(u).includes('raccolta sospesa'));
 let sawInside=false;
 until(g,w,()=>{if(u.inside===b.id&&u.resting)sawInside=true;return g.wood>=5},120);
 assert(sawInside,'rest inside hut');
 assert.equal(g.wood,5);assert.equal(u.skills.wood,Math.min(10000,initial+E.CONFIG.skillGain));
 assert.equal(u.inside,null);assert.equal(u.resting,false);assert.equal(u.pausedOrder,null);
 E.stopOrder(g,u);assert.equal(g.wood,5);
});
test('Continuous gather 0.44: reload mid-cycle and during rest keeps progress without double credit; 0.43 save migrates',()=>{
 const {g,w,u}=perimeterFixture(1),initial=u.skills.wood;
 assert(E.gatherOrder(g,u,{x:4,y:6},w,0));
 until(g,w,()=>g.wood>=5,60);
 assert.equal(g.wood,5);
 until(g,w,()=>u.order&&u.order.remaining<2.5,60);
 const remaining=u.order.remaining,skill=u.skills.wood;
 const copy=E.decode(E.encode(g),catalog);assert.deepEqual(copy,g);
 const r=copy.units.find(v=>v.id===u.id);
 assert.equal(r.order.remaining,remaining);assert.equal(r.order.cycles,1);
 // Simulate a 0.43 save: old gather orders have no cycles and units no gatherStop.
 const legacy=JSON.parse(E.encode(g));
 for(const unit of legacy.units){delete unit.gatherStop;if(unit.order?.type==='gather')delete unit.order.cycles}
 const migrated=E.decode(JSON.stringify(legacy),catalog),mu=migrated.units.find(v=>v.id===u.id);
 assert.equal(mu.gatherStop,null);assert.equal(mu.order.cycles,0);assert.equal(mu.order.remaining,remaining);
 Object.assign(g,copy);
 const restored=g.units.find(v=>v.id===u.id);
 until(g,w,()=>g.wood>=10,60);
 assert.equal(g.wood,10);assert.equal(restored.skills.wood,Math.min(10000,initial+2*E.CONFIG.skillGain));
 assert.equal(restored.skills.wood,skill+E.CONFIG.skillGain);
 E.stopOrder(g,restored);
 const rest=perimeterFixture(1),ru=rest.g.units[0],rSkill=ru.skills.wood;
 assert(E.gatherOrder(rest.g,ru,{x:4,y:6},rest.w,0));
 until(rest.g,rest.w,()=>ru.order&&!ru.order.path.length,60);
 ru.stamina=.5;E.tick(rest.g,.75,rest.w,6000);
 assert(ru.resting);assert.equal(ru.pausedOrder?.type,'gather');
 const partial=ru.pausedOrder.remaining,saved=E.decode(E.encode(rest.g),catalog);
 assert.equal(saved.units[0].pausedOrder.remaining,partial);
 Object.assign(rest.g,saved);
 const rr=rest.g.units[0],woodBefore=rest.g.wood;
 until(rest.g,rest.w,()=>rest.g.wood>woodBefore,120);
 const woodAfter=rest.g.wood;assert.equal(woodAfter,woodBefore+E.CONFIG.gatherAmount);
 assert.equal(rr.skills.wood,Math.min(10000,rSkill+E.CONFIG.skillGain));
 E.stopOrder(rest.g,rr);E.tick(rest.g,8,rest.w,20000);assert.equal(rest.g.wood,woodAfter);
});
test('Continuous gather 0.44: 15/30/60/120 Hz reach the same cycles and stop on an exhausted zone',()=>{
 for(const hz of [15,30,60,120]){
  const {g,w,u}=perimeterFixture(1),initial=u.skills.wood;
  assert(E.gatherOrder(g,u,{x:4,y:6},w,0));
  until(g,w,()=>!u.order&&u.gatherStop==='zona esaurita',120,hz,()=>{assert(u.stamina>=0);assert.equal(u.hp,u.maxHp)});
  assert.equal(g.wood,E.CONFIG.zoneCapacity);
  assert.equal(u.skills.wood,Math.min(10000,initial+(E.CONFIG.zoneCapacity/E.CONFIG.gatherAmount)*E.CONFIG.skillGain));
  assert.equal(u.gatherStop,'zona esaurita');assert.equal(u.order,null);
  assert.deepEqual(E.decode(E.encode(g),catalog),g);
 }
});
test('Continuous gather 0.44: one large tick spans several cycles without losing time or double credit',()=>{
 const {g,w,u}=perimeterFixture(1);
 assert(E.gatherOrder(g,u,{x:4,y:6},w,0));
 until(g,w,()=>u.order&&!u.order.path.length,60);
 g.wood=0;u.skills.wood=0;
 E.tick(g,10,w,0);
 assert.equal(g.wood,10);assert.equal(u.order.remaining,E.CONFIG.gatherSeconds-2);assert.equal(u.order.cycles,2);
});
test('BUG material shader: procedural patterns avoid the GLSL reserved word patch',()=>{
 class Material{constructor(){this.fragmentShader='';this.vertexShader=''}}
 for(const kind of ['clay','wood','board','straw','cone','leaves','hide','stone','earth']){
  const mat=buildingMaterial({MeshLambertMaterial:Material},0xffffff,kind,false,0);
  const shader={uniforms:{},vertexShader:'#include <begin_vertex>',fragmentShader:'#include <color_fragment>'};
  mat.onBeforeCompile(shader);
  assert(!/\bpatch\b/.test(shader.fragmentShader),`${kind} shader uses reserved word patch`);
  assert.match(shader.fragmentShader,/float tone=/);
 }
});

test('Cloud 0.44: exhausted zone immediately releases walking, working and paused gather intents',()=>{
 const {g,w}=perimeterFixture(3),[a,b,c]=g.units;
 for(const u of g.units)assert(E.gatherOrder(g,u,{x:4,y:6},w,0));
 Object.assign(b,b.order.path.at(-1));b.order.path=[];b.order.remaining=2;
 c.stamina=0;E.beginRest(c);assert.equal(c.pausedOrder.type,'gather');
 const key=E.zoneKey(a.order.target.x,a.order.target.y);
 g.zones[key]={left:0,until:E.CONFIG.zoneCooldown};
 const before=g.units.map(u=>u.stamina),skills=g.units.map(u=>u.skills.wood);
 E.tick(g,.1,w,100);
 assert.equal(a.order,null);assert.equal(b.order,null);assert.equal(c.pausedOrder,null);
 assert.equal(a.stamina,before[0]);assert.equal(b.stamina,before[1]);
 assert(c.resting);assert(c.stamina>0);assert.equal(g.wood,0);
 assert.deepEqual(g.units.map(u=>u.skills.wood),skills);
 assert(g.units.every(u=>u.gatherStop==='zona esaurita'));
 until(g,w,()=>!c.resting,120);assert.equal(c.order,null);assert.equal(g.wood,0);
});
test('Cloud 0.44: zero-residual legacy gather cycle reloads without a stall or free credit',()=>{
 const {g,w,u}=perimeterFixture(1);
 assert(E.gatherOrder(g,u,{x:4,y:6},w,0));until(g,w,()=>u.order&&!u.order.path.length,60);
 u.order.remaining=0;g.wood=5;const skill=u.skills.wood;
 Object.assign(g,E.decode(E.encode(g),catalog));const restored=g.units[0];
 assert.equal(restored.order.remaining,E.CONFIG.gatherSeconds);
 E.tick(g,1,w,1000);assert.equal(g.wood,5);assert.equal(restored.skills.wood,skill);
 E.tick(g,3,w,4000);assert.equal(g.wood,10);assert.equal(restored.skills.wood,Math.min(10000,skill+E.CONFIG.skillGain));
});

test('0.47: totem requires logistics and deposited wood; four cells are free and walkable',()=>{
 const d=totemDefinition,g=E.createGame(5,origin,land,1,true),u=g.units[0];
 u.skills.build=500;
 const w={walk:()=>true,segment:()=>true,forest:()=>true,access:()=>[{x:12,y:10}],validate:(d,a,b)=>validateTotem(d,a,b,new Set(),land),unitOnLot:()=>false,depotOnLot:()=>false};
 assert(E.constructionReason(g,u,d,2,2,w));assert(!g.village);
 assert.equal(E.createDepot(g,[u],{x:12,y:10},w),'');g.depots[0].wood=10;
 assert.equal(E.constructionReason(g,u,d,2,2,w),'');
 assert(validateTotem(d,2,2,new Set(['3:3']),land));
 assert(validateTotem(d,2,2,new Set(),()=>({...land(),walk:false})));
 assert(validateTotem(d,2,2,new Set(),()=>({...land(),forest:true})));
 assert(validateTotem(d,2,2,new Set(),()=>({...land(),water:true})));
 assert(validateTotem(d,2,2,new Set(),()=>({...land(),local:false})));
 assert(E.constructionReason(E.createGame(5,origin,land,1),u,d,2,2,w));
});
test('0.47: physical multi-trip totem supply precedes construction, unique foundation and persistent name',()=>{
 const d=totemDefinition,defs=[...catalog,d],g=E.createGame(5,{x:10,y:10},land,1,true),u=g.units[0];
 Object.assign(u.stats,{STR:20,STA:50});Object.assign(u,{stamina:50,maxHp:70,hp:70});u.skills.build=500;
 const w={walk:()=>true,segment:()=>true,forest:()=>true,access:b=>{const [x,y]=toWorld(b.a-.25,b.b+.5);return [{x,y}]},validate:(d,a,b)=>validateTotem(d,a,b,new Set(),land),unitOnLot:()=>false,depotOnLot:()=>false};
 const completed=(id,a,b)=>({id,catalogId:def.id,a,b,status:'complete',cost:5,progress:1,builderId:null,builderIds:[],contributors:[],occupants:[],managerId:null,function:'none'});
 g.buildings.push(completed('b1',4,4),completed('b2',20,20));g.nextBuilding=3;
 assert.equal(E.createDepot(g,[u],{x:12,y:10},w),'');g.depots[0].wood=10;
 assert.equal(E.startBuildGroup(g,[u],d,2,2,w),'');const b=g.buildings.at(-1);
 assert(!g.village);assert(E.constructionReason(g,u,d,8,8,w));
 until(g,w,()=>!!g.village,500,20,()=>{if(b.materials<b.cost)assert.equal(b.progress,0)});
 assert.equal(b.status,'complete');assert.equal(b.materials,10);assert.equal(g.depots[0].wood+u.carriedWood,0);assert.equal(g.wood,0);
 assert.equal(g.village.maxA-g.village.minA,20);assert.equal(g.village.maxB-g.village.minB,20);
 assert.deepEqual(g.village.buildingIds,['b1','b3']);assert(E.renameVillage(g,'  Alba  '));assert(!E.renameVillage(g,''));
 assert.equal(E.decode(E.encode(g),defs).village.name,'Alba');assert(!E.finishEnter(u,b));assert(!E.setManager(g,b,u.id));assert(E.constructionReason(g,u,d,8,8,w));
 const corrupt=JSON.parse(E.encode(g));corrupt.village.buildingIds.push('b2');assert.throws(()=>E.decode(JSON.stringify(corrupt),defs));
});

test('0.48: village trails use legal access positions, route around obstacles and stay within the village',()=>{
 const g={village:{centerA:1,centerB:1,minA:-9,minB:-9,maxA:11,maxB:11,totemId:'b1',buildingIds:['b1','b2','b3']},buildings:[{id:'b1',catalogId:E.TOTEM_ID,a:0,b:0,status:'complete'},{id:'b2',catalogId:def.id,a:5,b:1,status:'complete'},{id:'b3',catalogId:def.id,a:15,b:15,status:'complete'}]};
 const hub=toWorld(1,.25),end=toWorld(5,.75),mx=(hub[0]+end[0])/2,my=(hub[1]+end[1])/2;
 const walk=(x,y)=>Math.hypot(x-mx,y-my)>2;
 const segment=(ax,ay,bx,by)=>{const n=Math.max(1,Math.ceil(Math.hypot(bx-ax,by-ay)/.25));for(let i=0;i<=n;i++)if(!walk(ax+(bx-ax)*i/n,ay+(by-ay)*i/n))return false;return true};
 const w={walk,segment,access:b=>{const [x,y]=toWorld(b.a,b.b-.25);return [{x,y}]}};
 const trails=E.makeVillagePaths(g,w);assert.equal(trails.length,1);assert.equal(trails[0].id,'b2');assert(trails[0].points.length>2);
 for(const t of trails)for(let i=1;i<t.points.length;i++){const a=t.points[i-1],b=t.points[i];assert(segment(a.x,a.y,b.x,b.y));const [u,v]=toGrid(b.x,b.y);assert(u>=-9&&u<=11&&v>=-9&&v<=11)}
 assert(!segment(...hub,...end));assert(E.onVillagePath(trails,...hub));assert(!E.onVillagePath(trails,mx,my));
});
test('0.48: road preference minimizes estimated time, never exceeds order radius; road speed actually increases',()=>{
 const from={x:0,y:0},to={x:20,y:0},trails=[{id:'b2',points:[from,{x:10,y:2},to]}],road=(x,y)=>E.onVillagePath(trails,x,y);
 const w={walk:()=>true,segment:()=>true,road,trails:()=>trails};
 const path=E.travelRoute(from,to,w);assert(path.some(p=>p.y>0));
 let last=from,cost=0;for(const p of path){cost+=E.segmentTravelCost(last,p,road);last=p}assert(cost<E.segmentTravelCost(from,to,road));
 assert.deepEqual(E.travelRoute({x:0,y:30},{x:20,y:30},w),[{x:20,y:30}]);assert.equal(E.travelRoute(from,{x:121,y:0},w),null);
 const u={x:0,y:0,order:{path:[{x:10,y:0}]}},v={x:0,y:0,order:{path:[{x:10,y:0}]}};
 E.advance(u,1,{walk:()=>true,segment:()=>true,road:()=>true});E.advance(v,1,{walk:()=>true,segment:()=>true});
 assert(Math.abs(u.x-E.CONFIG.speed*E.CONFIG.pathBonus)<1e-6);assert(Math.abs(v.x-E.CONFIG.speed)<1e-6);
});
test('0.48: existing saves gain membership for later buildings, and new completions join automatically',()=>{
 const g=E.createGame(5,origin,land,1,true),d=totemDefinition,defs=[...catalog,d],u=g.units[0];
 const completed=(id,catalogId,a,b,cost)=>({id,catalogId,a,b,status:'complete',cost,materials:cost,progress:1,builderId:null,builderIds:[],contributors:[],occupants:[],managerId:null,function:'none'});
 const totem=completed('b1',d.id,0,0,E.CONFIG.totemWood);
 g.buildings.push(totem,completed('b2',def.id,5,5,5),completed('b3',def.id,20,20,5));g.nextBuilding=4;
 g.village={id:'v1',name:'Alba',totemId:'b1',centerA:1,centerB:1,...E.villageBounds(totem),buildingIds:['b1']};
 const restored=E.decode(E.encode(g),defs);assert.deepEqual(restored.village.buildingIds,['b1','b2']);
 g.buildings.push(completed('b4',def.id,9,9,5));g.nextBuilding=5;
 assert(E.syncVillage(g));assert.deepEqual(g.village.buildingIds,['b1','b2','b4']);assert(!E.syncVillage(g));
});

test('0.49: four visible dimensions preserve every legacy generic ID and real footprint',()=>{
 assert.deepEqual(earlySizes.map(s=>[s.name,s.w,s.h]),[['Piccolo',.5,.5],['Medio',1,1],['Grande',2,1],['Epico',2,2]]);
 assert.equal(earlyGenericCatalog.length,36);
 for(const d of catalog.filter(d=>d.generic)){const next=earlyGenericCatalog.find(x=>x.id===d.id);assert(next);assert.equal(next.w,d.w);assert.equal(next.h,d.h)}
 const micro=earlyGenericCatalog.find(d=>d.id===E.MICRO_ID);
 assert.equal(micro.w,.5);assert.equal(micro.h,.5);assert.equal(micro.housing,undefined);
 assert.deepEqual(footprint(micro,...toWorld(4.75,.25)),{a:4.5,b:0});
 assert.deepEqual(footprint(def,...toWorld(4.5,.5)),{a:4,b:0});
 assert.equal(E.buildCost(micro),3);
 assert.equal(E.buildCost(earlyGenericCatalog.find(d=>d.id==='generic-hut-basic-stone')),null);
});
test('0.49: quarter-tile reservations never overlap legacy lots or totem, including mixed saves',()=>{
 const micro=earlyGenericCatalog.find(d=>d.id===E.MICRO_ID),defs=[...catalog,...earlyGenericCatalog.filter(d=>d.micro),totemDefinition];
 const occupied=new Set(cells(def,4,0,.5).map(([a,b])=>a+':'+b));
 assert.equal(occupied.size,4);assert.match(validate(micro,4.5,.5,occupied,land,.5),/occupato/);
 const small=new Set(cells(micro,6.5,.5,.5).map(([a,b])=>a+':'+b));
 assert.equal(validate(micro,6,.5,small,land,.5),'');assert.match(validate(def,6,0,small,land,.5),/occupato/);
 assert.match(validateTotem(totemDefinition,6,0,small,land,.5),/occupato/);
 assert(!E.lotAligned(micro,6.25,0));assert(!E.lotAligned(def,6.5,0));
 const g=E.createGame(5,origin,land,1,true);
 const completed=(id,d,a,b)=>({id,catalogId:d.id,a,b,status:'complete',cost:E.buildCost(d),materials:E.buildCost(d),progress:1,builderId:null,builderIds:[],contributors:[],occupants:[],managerId:null,function:'none'});
 g.buildings.push(completed('b1',def,4,0),completed('b2',micro,6,.5),completed('b3',micro,6.5,.5));g.nextBuilding=4;
 assert.deepEqual(E.decode(E.encode(g),defs),g);
 g.buildings[2].a=4.5;g.buildings[2].b=.5;assert.throws(()=>E.decode(E.encode(g),defs));
});
test('0.49: small neutral hut is supplied physically, completed, enterable and not a residential lot',()=>{
 const micro=earlyGenericCatalog.find(d=>d.id===E.MICRO_ID),defs=[...catalog,micro,totemDefinition];
 const g=E.createGame(5,{x:10,y:10},land,1,true),u=g.units[0];
 Object.assign(u.stats,{STR:20,STA:50});Object.assign(u,{stamina:50,maxHp:70,hp:70});u.skills.build=500;
 const w={walk:()=>true,segment:()=>true,forest:()=>true,access:b=>{const [x,y]=toWorld(b.a-.25,b.b+.25);return [{x,y}]},validate:(d,a,b)=>validate(d,a,b,new Set(),land,.5),unitOnLot:()=>false,depotOnLot:()=>false};
 assert.equal(E.createDepot(g,[u],{x:12,y:10},w),'');g.depots[0].wood=5;
 assert(E.startBuildGroup(g,[u],micro,4.25,0,w));assert.equal(E.startBuildGroup(g,[u],micro,4.5,0,w),'');const b=g.buildings[0];
 until(g,w,()=>b.status==='complete',200,20,()=>{if(b.materials<b.cost)assert.equal(b.progress,0)});
 assert.equal(b.materials,3);assert.equal(g.depots[0].wood+u.carriedWood,2);assert.equal(g.wood,0);
 assert.equal(E.housingCapacity(b),1);assert(!E.isHousing(b));assert.equal(b.function,'none');
 assert(E.finishEnter(u,b));assert(E.setManager(g,b,u.id));assert.deepEqual(E.decode(E.encode(g),defs),g);
 assert(E.exitBuilding(g,u,b,w));assert.equal(u.inside,null);
});

test('0.50: agility, mixed load, road bonus and actual walking speed',()=>{
 const make=(a,wood,stone)=>({x:0,y:0,stats:{AGI:a,STR:30},carriedWood:wood,carriedStone:stone,order:{path:[{x:30,y:0}]}});
 const slow=make(20,0,0),fast=make(50,0,0),loaded=make(50,2,2),road=make(50,2,2);
 const w={walk:()=>true,segment:()=>true};
 assert(E.unitSpeed(fast)>E.unitSpeed(slow));assert.equal(E.carriedWeight(loaded),6);assert.equal(E.loadFraction(loaded),1);
 for(const u of [slow,fast,loaded])E.advance(u,1,w);
 E.advance(road,1,{...w,road:()=>true});
 assert(fast.x>slow.x);assert(loaded.x<fast.x);assert(Math.abs(road.x-loaded.x*E.CONFIG.pathBonus)<1e-6);
});
test('0.51: stone trips use a shared weight limit and a separate resource zone, including rest and save',()=>{
 const g=E.createGame(5,{x:10,y:10},land,1,true),u=g.units[0];
 Object.assign(u.stats,{STR:20,STA:20,AGI:35});Object.assign(u,{stamina:20,maxHp:40,hp:40});u.skills.build=500;
 const w={walk:()=>true,segment:()=>true,forest:()=>true,stone:()=>true,access:()=>[{x:20,y:10}],validate:()=>'',unitOnLot:()=>false};
 assert.equal(E.createDepot(g,[u],{x:12,y:10},w),'');const d=g.depots[0];
 const target={kind:'stone',x:12,y:15};assert(E.gatherOrder(g,u,target,w,0));
 let rest=false,loaded=false;
 for(let i=0;i<20000&&(u.order||u.resting);i++){E.tick(g,.05,w,i*50);assert(E.carriedWeight(u)<=E.carryingCapacity(u));rest||=u.resting;loaded||=u.carriedStone>0;if(i%100===0)assert.deepEqual(E.decode(E.encode(g),catalog),g)}
 assert(loaded);assert(rest);assert.equal(d.stone,20);assert.equal(d.wood,0);assert.equal(u.carriedStone,0);assert(u.skills.stone>0);
 assert.equal(g.zones[E.zoneKey(12,15,'stone')].left,0);assert.equal(E.zoneLeft(g,E.zoneKey(12,15),0),20);
});
test('0.51: builder carrying only stone unloads it before fetching required wood, old saves migrate',()=>{
 const g=E.createGame(6,{x:10,y:10},land,1,true),u=g.units[0];
 Object.assign(u.stats,{STR:20,STA:50,AGI:35});Object.assign(u,{stamina:50,maxHp:70,hp:70,carriedStone:2});u.skills.build=500;
 const w={walk:()=>true,segment:()=>true,forest:()=>true,stone:()=>true,access:()=>[{x:20,y:10}],validate:()=>'',unitOnLot:()=>false};
 assert.equal(E.createDepot(g,[u],{x:12,y:10},w),'');g.depots[0].wood=5;
 assert.equal(E.startBuildGroup(g,[u],def,5,0,w),'');const b=g.buildings[0];assert.equal(u.order.phase,'unload');
 until(g,w,()=>b.status==='complete',400,20,()=>{assert(E.carriedWeight(u)<=E.carryingCapacity(u));if(b.materials<b.cost)assert.equal(b.progress,0)});
 assert.equal(g.depots[0].stone,2);assert.equal(g.depots[0].wood+u.carriedWood,0);assert.equal(b.materials,5);
 const old=JSON.parse(E.encode(g));delete old.units[0].stats.AGI;delete old.units[0].skills.stone;delete old.units[0].carriedStone;delete old.depots[0].stone;
 const restored=E.decode(JSON.stringify(old),catalog);assert.equal(restored.units[0].stats.AGI,35);assert.equal(restored.units[0].carriedStone,0);assert.equal(restored.depots[0].stone,0);
 restored.units[0].carriedStone=3;assert.throws(()=>E.decode(E.encode(restored),catalog));
});

test('0.45 recovered: hut crew shares one cost, preserves paused progress, resumes and gains skills once',()=>{
 const {g,w,b}=completedHousing(3);g.wood=15;
 const lead=g.units.find(E.canBuild),helper=g.units.find(u=>u!==lead);Object.assign(lead,{stamina:lead.stats.STA});Object.assign(helper,{stamina:helper.stats.STA});
 const skill=[lead.skills.build,helper.skills.build];assert.equal(E.startHousingGroup(g,[lead,helper],b,1,w),'');assert.equal(g.wood,10);
 assert.equal(E.constructionCrew(b.housingJob).length,2);
 until(g,w,()=>b.housingJob?.contributors.length===2,120);
 const progress=b.housingJob.progress;E.stopOrder(g,lead);E.stopOrder(g,helper);
 assert.equal(E.constructionCrew(b.housingJob).length,0);assert.equal(b.housingJob.progress,progress);assert.equal(g.wood,10);
 assert.deepEqual(E.decode(E.encode(g),catalog),g);
 assert.equal(E.assistHousing(g,b,[lead,helper],w),2);until(g,w,()=>!b.housingJob,120);
 assert.equal(b.huts[1],1);assert.equal(g.wood,10);
 assert.equal(lead.skills.build,Math.min(E.CONFIG.skillMax,skill[0]+E.CONFIG.skillGain));assert.equal(helper.skills.build,Math.min(E.CONFIG.skillMax,skill[1]+E.CONFIG.skillGain));
 assert.equal(E.startHousing(g,lead,b,2,w),'');E.stopOrder(g,lead);assert(E.cancelHousing(g,b));assert(!E.cancelHousing(g,b));assert.equal(g.wood,10);
});
test('0.45 recovered: a legacy single-worker housing job migrates without changing progress',()=>{
 const {g,w,b}=completedHousing(2);g.wood=5;const u=g.units.find(E.canBuild);assert.equal(E.startHousing(g,u,b,1,w),'');
 until(g,w,()=>b.housingJob?.progress>.1);const old=JSON.parse(E.encode(g)),j=old.buildings[0].housingJob;delete j.builderIds;delete j.contributors;
 const restored=E.decode(JSON.stringify(old),catalog);assert.equal(restored.buildings[0].housingJob.progress,j.progress);
 assert.deepEqual(E.constructionCrew(restored.buildings[0].housingJob),[u.id]);assert.deepEqual(restored.buildings[0].housingJob.contributors,[u.id]);
});

test('0.52: warehouse keeps depot identity and stocks, consumes only reserved materials, pauses and resumes',()=>{
 const g=E.createGame(5,{x:10,y:10},land,1,true),u=g.units[0];
 Object.assign(u.stats,{STR:20,STA:20,AGI:35});Object.assign(u,{stamina:20,maxHp:40,hp:40});u.skills.build=500;
 const w={walk:()=>true,segment:()=>true,forest:()=>true,stone:()=>true,warehouseAllowed:()=>true,access:()=>[{x:20,y:10}],validate:()=>'',unitOnLot:()=>false};
 assert.equal(E.createDepot(g,[u],{x:12,y:10},w),'');const d=g.depots[0],id=d.id,x=d.x,y=d.y;d.wood=12;d.stone=7;
 assert(E.startWarehouse(g,u,d,{...w,warehouseAllowed:()=>false}));assert.equal(d.wood,12);
 assert.equal(E.startWarehouse(g,u,d,w),'');assert.equal(d.wood,4);assert.equal(d.stone,3);
 until(g,w,()=>d.upgradeJob.progress>.1,120);const progress=d.upgradeJob.progress;
 E.stopOrder(g,u);assert.equal(d.upgradeJob.builderId,null);assert.equal(d.upgradeJob.progress,progress);
 assert.deepEqual(E.decode(E.encode(g),catalog),g);assert.equal(E.startWarehouse(g,u,d,w),'');
 let rest=false;until(g,w,()=>d.warehouse,200,20,()=>{rest||=u.resting});assert(rest);
 assert.equal(d.id,id);assert.equal(d.x,x);assert.equal(d.y,y);assert.equal(d.wood,4);assert.equal(d.stone,3);assert.equal(g.depots.length,1);assert.equal(d.upgradeJob,undefined);
 assert(E.startWarehouse(g,u,d,w));assert.deepEqual(E.decode(E.encode(g),catalog),g);
});
test('0.52: cancellation refunds depot upgrade exactly once; warehouse connects only inside village',()=>{
 const g=E.createGame(5,{x:10,y:10},land,1,true),u=g.units[0];u.skills.build=500;
 const w={walk:()=>true,segment:()=>true,forest:()=>true,stone:()=>true,warehouseAllowed:()=>true,access:()=>[{x:20,y:10}],validate:()=>'',unitOnLot:()=>false};
 assert.equal(E.createDepot(g,[u],{x:12,y:10},w),'');const d=g.depots[0];d.wood=8;d.stone=4;
 assert.equal(E.startWarehouse(g,u,d,w),'');assert(E.cancelWarehouse(g,d));assert(!E.cancelWarehouse(g,d));assert.equal(d.wood,8);assert.equal(d.stone,4);assert.equal(u.order,null);
 const v={centerA:1,centerB:1,minA:-9,minB:-9,maxA:11,maxB:11,totemId:'b1',buildingIds:['b1']};
 const t={id:'b1',catalogId:E.TOTEM_ID,a:0,b:0,status:'complete'};
 const h={village:v,buildings:[t],depots:[{id:'d1',x:12,y:10,warehouse:true},{id:'d2',x:500,y:500,warehouse:true},{id:'d3',x:14,y:14}]};
 assert.deepEqual(E.villageWarehouses(h).map(d=>d.id),['d1']);assert.deepEqual(E.makeVillagePaths(h,w).map(t=>t.id),['d1']);
});
test('0.45 recovered: cooperative housing with physical mixed inventory, one delivery cost and one completion',()=>{
 const g=E.createGame(42,origin,land,2,true),home=catalog.find(d=>d.id===E.HOUSING_ID),[a,b]=g.units;
 for(const u of g.units){Object.assign(u.stats,{STR:30,STA:50,AGI:35});Object.assign(u,{stamina:50,maxHp:80,hp:80});u.skills.build=500}
 const w={walk:()=>true,segment:()=>true,forest:()=>true,stone:()=>true,access:()=>[{x:20,y:10},{x:20,y:12},{x:20,y:14},{x:22,y:12}],validate:()=>'',unitOnLot:()=>false};
 assert.equal(E.createDepot(g,[a,b],{x:8,y:4},w),'');const d=g.depots[0];d.wood=20;d.stone=3;
 assert.equal(E.startBuildGroup(g,[a,b],home,5,0,w),'');const lot=g.buildings[0];until(g,w,()=>lot.status==='complete',200);
 const wood=()=>d.wood+g.units.reduce((n,u)=>n+u.carriedWood,0);assert.equal(wood(),15);
 assert.equal(E.startHousingGroup(g,[a,b],lot,1,w),'');
 until(g,w,()=>!lot.housingJob,300,20,()=>{if(lot.housingJob&&lot.housingJob.materials<lot.housingJob.cost)assert.equal(lot.housingJob.progress,0);assert.equal(d.stone+g.units.reduce((n,u)=>n+u.carriedStone,0),3)});
 assert.equal(wood(),10);assert.equal(lot.huts[1],1);assert.deepEqual(E.decode(E.encode(g),catalog),g);
});

test('R4: completed side-adjacent housing tiles aggregate capacity, not diagonal or unfinished lots',()=>{
 const {g,w,b}=completedHousing(3);
 const lot=(id,a,c,status='complete')=>({...JSON.parse(JSON.stringify(b)),id,a,b:c,status,huts:[1,1,0,0],occupants:[],housingJob:null});
 const adjacent=lot('b2',b.a+1,b.b),diagonal=lot('b3',b.a+2,b.b+1),site=lot('b4',b.a+2,b.b,'site');g.buildings.push(adjacent,diagonal,site);g.nextBuilding=5;
 const [u,v]=g.units;assert(E.finishEnter(u,b));assert(E.finishEnter(v,adjacent));v.resting=true;v.stamina=0;
 const complex=E.housingComplex(g,adjacent);assert.deepEqual(complex.tiles.map(t=>t.id),['b1','b2']);assert.equal(complex.capacity,3);assert.equal(complex.inhabitants.length,2);assert.deepEqual(complex.available.map(u=>u.id),[u.id]);assert.equal(complex.resting.length,1);
 assert(!E.activateResident(g,v,w));assert(E.activateResident(g,u,w));assert.equal(u.inside,null);assert.equal(g.units.length,3);assert.equal(E.housingComplex(g,b).inhabitants.length,1);
 assert.equal(E.housingComplex(g,diagonal).tiles.length,1);site.status='complete';assert.equal(E.housingComplex(g,b).tiles.length,4);
});
test('V4: provisional structure values depend on material and area, not prestige',()=>{
 const pick=(size,q,m)=>earlyGenericCatalog.find(d=>d.id==='generic-'+size+'-'+q+'-'+m);
 const micro=E.structuralStats(pick('hut','basic','timber')),medium=E.structuralStats(pick('small','basic','timber')),epic=E.structuralStats(pick('large','basic','timber')),stone=E.structuralStats(pick('small','basic','stone'));
 assert.equal(micro.solidity,medium.solidity);assert.equal(micro.defense,medium.defense);assert.equal(medium.maxHp,4*micro.maxHp);assert.equal(epic.maxHp,4*medium.maxHp);
 assert(stone.solidity>medium.solidity);assert(stone.defense>medium.defense);assert(stone.maxHp>medium.maxHp);
 assert.deepEqual(E.structuralStats(pick('small','rich','timber')),medium);assert.equal(E.structuralStats(totemDefinition),null);
});

test('0.55: practice, qualified manager, five recipes, rest/automatic return, physical supply and output',()=>{
 const g=E.createGame(5,{x:10,y:10},land,2,true),[u,v]=g.units;
 for(const x of g.units){Object.assign(x.stats,{STR:30,STA:50,AGI:35});Object.assign(x,{stamina:50,maxHp:80,hp:80});x.skills.build=500}
 const w={walk:()=>true,segment:()=>true,forest:()=>true,stone:()=>true,fiber:()=>true,access:()=>[{x:20,y:10},{x:20,y:12},{x:20,y:14},{x:22,y:12}],validate:()=>'',unitOnLot:()=>false};
 assert(!E.isArtisan(u));assert.equal(E.createDepot(g,[u,v],{x:12,y:10},w),'');const d=g.depots[0];Object.assign(d,{wood:30,stone:10,fiber:20});
 assert.equal(E.practiceCraft(g,u,d,w),'');assert.equal(E.startBuildGroup(g,[v],def,5,0,w),'');const b=g.buildings[0];
 until(g,w,()=>E.isArtisan(u)&&b.status==='complete',300);assert.equal(d.wood,22);assert.equal(u.skills.craft,E.CONFIG.craftMin);
 assert(E.startCraft(g,b,'hunting'));assert.match(E.execute(g,{type:'enter',units:[u.id],target:{kind:'building',id:b.id}},w),/1 ordine/);
 until(g,w,()=>u.inside===b.id,120);assert(E.setManager(g,b,u.id));assert.equal(b.function,'craft');
 let rest=false,returned=false;let consumed={wood:8,stone:0,fiber:0};
 for(const [id,r] of Object.entries(E.RECIPES)){
  assert.equal(E.startCraft(g,b,id),'');assert.equal(b.craftJob.progress,0);assert.equal(E.assignCraftHauler(g,b,v,w),'');assert(E.assignCraftHauler(g,b,v,w));
  until(g,w,()=>E.toolCount(d,id)===1,500,20,()=>{
   rest||=u.resting;if(rest&&u.inside===b.id&&b.managerId===u.id)returned=true;
   if(b.craftJob&&['wood','stone','fiber'].some(k=>b.craftJob[k]<r[k]))assert.equal(b.craftJob.progress,0);
   assert(E.carriedWeight(v)<=E.carryingCapacity(v));E.decode(E.encode(g),catalog);
  });
  assert.equal(b.craftJob,undefined);assert.equal(E.toolCount(v,id),0);
  for(const k of ['wood','stone','fiber'])consumed[k]+=r[k];
  assert.equal(d.wood,30-consumed.wood);assert.equal(d.stone,10-consumed.stone);assert.equal(d.fiber,20-consumed.fiber);
 }
 assert(rest&&returned);assert.equal(u.skills.craft,E.CONFIG.craftMin+Object.keys(E.RECIPES).length*E.CONFIG.skillGain);assert.equal(g.wood,0);
 assert.equal(E.requestTool(g,v,d,'hunting',w),'');until(g,w,()=>E.toolCount(v,'hunting')===1,120);assert.equal(E.toolCount(d,'hunting'),0);
 assert.deepEqual(E.decode(E.encode(g),catalog),g);
});
test('0.55: fibers collected physically, automatic material unloading retains tools, explicit deposit returns tools',()=>{
 const g=E.createGame(7,{x:10,y:10},land,1,true),u=g.units[0];
 Object.assign(u.stats,{STR:30,STA:30,AGI:35});Object.assign(u,{stamina:30,maxHp:60,hp:60,tools:{baskets:1}});
 const w={walk:()=>true,segment:()=>true,forest:()=>true,stone:()=>true,fiber:()=>true,access:()=>[],validate:()=>'',unitOnLot:()=>false};
 assert.equal(E.createDepot(g,[u],{x:12,y:10},w),'');const d=g.depots[0];
 assert(E.gatherOrder(g,u,{kind:'fiber',x:12,y:15},w,0));until(g,w,()=>!u.order&&!u.resting,300,20,()=>{assert.equal(E.toolCount(u,'baskets'),1);assert(E.carriedWeight(u)<=E.carryingCapacity(u))});
 assert.equal(d.fiber,20);assert.equal(d.wood,0);assert.equal(d.stone,0);assert.equal(E.toolCount(d,'baskets'),0);
 assert.equal(E.zoneLeft(g,E.zoneKey(12,15),0),20);assert.equal(E.zoneLeft(g,E.zoneKey(12,15,'stone'),0),20);assert(u.skills.fiber>0);
 E.execute(g,{type:'deposit',units:[u.id],target:{kind:'depot',id:d.id}},w);until(g,w,()=>E.toolCount(d,'baskets')===1,120);assert.equal(E.toolCount(u,'baskets'),0);
 const old=JSON.parse(E.encode(g));delete old.units[0].skills.craft;delete old.units[0].skills.fiber;delete old.units[0].carriedFiber;const restored=E.decode(JSON.stringify(old),catalog);
 assert.equal(restored.units[0].skills.craft,0);assert.equal(restored.units[0].skills.fiber,0);assert.equal(restored.units[0].carriedFiber,0);
 restored.units[0].tools={boats:2};assert.throws(()=>E.decode(E.encode(restored),catalog));
});
test('0.55: cancellation returns delivered inputs once, unqualified manager remains neutral',()=>{
 const g=E.createGame(8,{x:10,y:10},land,2,true),[u,v]=g.units;
 for(const x of g.units){Object.assign(x.stats,{STR:30,STA:50,AGI:35});Object.assign(x,{stamina:50,maxHp:80,hp:80});x.skills.build=500}
 const w={walk:()=>true,segment:()=>true,forest:()=>true,stone:()=>true,fiber:()=>true,access:()=>[{x:20,y:10},{x:20,y:12},{x:20,y:14}],validate:()=>'',unitOnLot:()=>false};
 assert.equal(E.createDepot(g,[u,v],{x:12,y:10},w),'');const d=g.depots[0];Object.assign(d,{wood:15,stone:5,fiber:8});
 assert.equal(E.startBuildGroup(g,[v],def,5,0,w),'');const b=g.buildings[0];until(g,w,()=>b.status==='complete',300);
 assert(E.finishEnter(u,b));assert(E.setManager(g,b,u.id));assert.equal(b.function,'none');assert(E.startCraft(g,b,'hunting'));
 u.skills.craft=E.CONFIG.craftMin;assert(E.setManager(g,b,u.id));assert.equal(E.startCraft(g,b,'hunting'),'');assert.equal(E.assignCraftHauler(g,b,v,w),'');
 until(g,w,()=>b.craftJob?.wood>0,200);assert(E.cancelCraft(g,b));assert(!E.cancelCraft(g,b));assert.equal(b.craftJob,undefined);
 assert.equal(g.depots.reduce((n,p)=>n+p.wood,0)+g.units.reduce((n,x)=>n+E.carriedWood(x),0),10);
 assert.equal(g.depots.reduce((n,p)=>n+p.stone,0)+g.units.reduce((n,x)=>n+E.carriedStone(x),0),5);
 assert.equal(E.toolCount(d,'hunting'),0);E.decode(E.encode(g),catalog);
});

test('0.55 C1-C4: queued crafting accumulates in internal storage, pauses at capacity, artisan delivers and resumes',()=>{
 const g=E.createGame(5,{x:10,y:10},land,2,true),[u,v]=g.units;
 for(const x of g.units){Object.assign(x.stats,{STR:30,STA:50,AGI:35});Object.assign(x,{stamina:50,maxHp:80,hp:80});x.skills.build=500}
 const w={walk:()=>true,segment:()=>true,forest:()=>true,stone:()=>true,fiber:()=>true,access:()=>[{x:20,y:10},{x:20,y:12},{x:20,y:14},{x:22,y:12}],validate:()=>'',unitOnLot:()=>false};
 assert.equal(E.createDepot(g,[u,v],{x:12,y:10},w),'');const d=g.depots[0];Object.assign(d,{wood:50,stone:5,fiber:20});
 assert.equal(E.startBuildGroup(g,[v],def,5,0,w),'');const b=g.buildings[0];until(g,w,()=>b.status==='complete',300);
 u.skills.craft=E.CONFIG.craftMin;assert(E.finishEnter(u,b));assert(E.setManager(g,b,u.id));
 for(let i=0;i<5;i++)assert.equal(E.startCraft(g,b,'boats'),'');
 assert.equal(b.craftQueue.length,4);assert.equal(E.startCraft(g,b,'nets'),'');assert(E.removeCraftOrder(b,4));assert.equal(b.craftQueue.length,4);
 assert.equal(E.assignCraftHauler(g,b,v,w,'inputs'),'');
 until(g,w,()=>E.toolCount(b,'boats')===4&&b.craftJob?.wood===5&&b.craftJob.fiber===2&&u.inside===b.id,800,20,()=>E.decode(E.encode(g),catalog));
 assert.equal(E.craftStockWeight(b),E.craftStockCapacity(b));assert.equal(E.toolCount(d,'boats'),0);assert.equal(b.craftJob.progress,0);
 for(let i=0;i<200;i++)E.tick(g,.05,w,i*50);assert.equal(b.craftJob.progress,0);assert.equal(E.toolCount(b,'boats'),4);assert.deepEqual(E.decode(E.encode(g),catalog),g);
 E.stopOrder(g,v);assert.equal(E.selfDeliverCraft(g,b,u,w),'');
 until(g,w,()=>E.toolCount(d,'boats')===4&&u.inside===b.id&&b.managerId===u.id,600,20,()=>E.decode(E.encode(g),catalog));
 assert.equal(E.toolCount(b,'boats'),0);assert.equal(E.toolCount(u,'boats'),0);
 assert.equal(E.assignCraftHauler(g,b,v,w,'outputs'),'');until(g,w,()=>E.toolCount(d,'boats')===5,300,20,()=>E.decode(E.encode(g),catalog));
 assert.equal(d.wood,20);assert.equal(d.fiber,10);assert.equal(b.craftJob,undefined);assert.equal(E.toolCount(b,'boats'),0);assert.deepEqual(E.decode(E.encode(g),catalog),g);
});

test('0.56: local habitat fauna is deterministic, moves, persists and never spawns in unsuitable terrain',()=>{
 const make=()=>{const g=E.createGame(5,{x:10,y:10},land,1,true);E.enableFood(g);return g};
 const a=make(),b=make(),w={walk:()=>true,segment:()=>true,faunaHabitat:()=> 'deer'};
 E.updateFauna(a,.5,w);E.updateFauna(b,.5,w);assert.deepEqual(a.fauna,b.fauna);assert(a.fauna.length>0);
 const group=a.fauna[0];Object.assign(a.units[0],{x:group.x,y:group.y});const p={x:group.x,y:group.y};
 E.updateFauna(a,.5,w);assert(E.distance(group,p)>0);assert(a.fauna.every(x=>x.kind==='deer'&&x.count>=2&&x.count<=4));
 group.count=0;const len=a.fauna.length;for(let i=0;i<20;i++)E.updateFauna(a,.5,w);assert.equal(group.count,0);assert.equal(a.fauna.filter(x=>x.id===group.id).length,1);assert(a.fauna.length>=len);
 assert.deepEqual(E.decode(E.encode(a),catalog),a);
 const c=make();E.updateFauna(c,.5,{...w,faunaHabitat:()=>null});assert.equal(c.fauna.length,0);
});
test('0.57: actual wild-food, shellfish and fishing deposits, hunting requires weapons, preserves tools',()=>{
 const g=E.createGame(5,{x:10,y:10},land,2,true),[u,v]=g.units;E.enableFood(g);
 for(const x of g.units){Object.assign(x.stats,{STR:40,STA:50,AGI:35});Object.assign(x,{stamina:50,maxHp:90,hp:90});x.skills.build=500}
 const w={walk:()=>true,segment:()=>true,forest:()=>true,stone:()=>true,fiber:()=>true,wild:()=>true,fish:()=>true,shell:()=>true,access:()=>[{x:20,y:10},{x:20,y:12}],validate:()=>'',unitOnLot:()=>false};
 assert.equal(E.createDepot(g,[u,v],{x:12,y:10},w),'');const d=g.depots[0];
 assert(!E.gatherOrder(g,u,{kind:'fish',x:12,y:15},w,0));assert(E.gatherOrder(g,u,{kind:'wild',x:12,y:15},w,0));
 until(g,w,()=>!u.order&&!u.resting,300);assert.equal(d.food,20);assert(u.skills.forage>0);
 const a={id:'f:0:0',kind:'boar',x:16,y:15,homeX:16,homeY:15,count:3,angle:0,turn:5,turns:0};g.fauna=[a];g.faunaCells={'0:0':true};
 assert(!E.huntOrder(g,u,{id:a.id},w));u.tools={hunting:1};assert(E.huntOrder(g,u,{id:a.id},w));
 until(g,w,()=>!u.order&&!u.resting,300,20,()=>{assert(E.carriedWeight(u)<=E.carryingCapacity(u));E.decode(E.encode(g),catalog)});
 assert.equal(a.count,0);assert.equal(d.food,26);assert.equal(E.toolCount(u,'hunting'),1);assert(u.skills.hunt>0);
 v.tools={nets:1};assert(!E.gatherOrder(g,v,{kind:'fish',x:12,y:15},w,0));v.tools.boats=1;
 assert(E.gatherOrder(g,v,{kind:'fish',x:12,y:15},w,0));until(g,w,()=>!v.order&&!v.resting,400);
 assert.equal(d.food,46);assert(v.skills.fish>0);assert.equal(E.toolCount(v,'nets'),1);assert.equal(E.toolCount(v,'boats'),1);
 // Use a fresh unit's hunger for the shellfish check; independent depletion.
 u.hunger=0;assert(E.gatherOrder(g,u,{kind:'shell',x:12,y:15},w,0));until(g,w,()=>!u.order&&!u.resting,300);
 assert.equal(d.food,66);assert.equal(g.zones[E.zoneKey(12,15,'shell')].left,0);assert.equal(g.wood,0);assert.deepEqual(E.decode(E.encode(g),catalog),g);
});
test('0.58: ration transport to residents and personal consumption are local; hunger is nonlethal',()=>{
 const g=E.createGame(5,{x:10,y:10},land,2,true),[u,v]=g.units;E.enableFood(g);
 for(const x of g.units){Object.assign(x.stats,{STR:40,STA:50,AGI:35});Object.assign(x,{stamina:50,maxHp:90,hp:90});x.skills.build=500}
 const w={walk:()=>true,segment:()=>true,forest:()=>true,stone:()=>true,fiber:()=>true,access:()=>[{x:20,y:10},{x:20,y:12}],validate:()=>'',unitOnLot:()=>false};
 assert.equal(E.createDepot(g,[u,v],{x:12,y:10},w),'');const d=g.depots[0];d.wood=5;d.food=8;
 const home=catalog.find(d=>d.id===E.HOUSING_ID);assert.equal(E.startBuildGroup(g,[v],home,5,0,w),'');const b=g.buildings[0];until(g,w,()=>b.status==='complete',300);
 assert(E.finishEnter(u,b));u.hunger=80;v.hunger=0;
 assert.equal(E.deliverRations(g,v,b,w),'');until(g,w,()=>!v.order,200);assert.equal(d.food,4);assert.equal(b.food,4);
 until(g,w,()=>u.hunger<40,10);assert.equal(b.food,2);assert.equal(u.carriedFood,0);
 v.hunger=80;assert.equal(E.requestRation(g,v,d,w),'');until(g,w,()=>!v.order,120);until(g,w,()=>v.hunger<40,10);assert.equal(d.food,0);assert.equal(v.carriedFood,2);
 assert.equal(E.nutritionFactor({hunger:100}),.8);const hp=u.hp;u.hunger=100;b.food=0;E.tick(g,20,w,100000);assert.equal(u.hp,hp);
 assert.deepEqual(E.decode(E.encode(g),catalog),g);
});

test('0.59: wild seeds, physical sowing, growth, basket harvest and reseeding the same field',()=>{
 const g=E.createGame(5,{x:10,y:10},land,2,true),[u,v]=g.units;E.enableFood(g);
 for(const x of g.units){Object.assign(x.stats,{STR:40,STA:50,AGI:35});Object.assign(x,{stamina:50,maxHp:90,hp:90});x.skills.build=500}
 const w={walk:()=>true,segment:()=>true,forest:()=>true,stone:()=>true,fiber:()=>true,seed:()=>true,fieldAllowed:()=>true,access:()=>[{x:20,y:10},{x:20,y:12}],validate:()=>'',unitOnLot:()=>false};
 assert.equal(E.createDepot(g,[u,v],{x:12,y:10},w),'');const d=g.depots[0];
 assert(E.gatherOrder(g,u,{kind:'seed',x:12,y:15},w,0));until(g,w,()=>!u.order&&!u.resting,300);
 assert.equal(d.seed,20);assert(E.plantField(g,u,4,0,w));assert.equal(g.fields.length,0);
 u.tools={farming:1};v.tools={baskets:1};
 assert(E.plantField(g,u,4,0,{...w,fieldAllowed:()=>false}));assert.equal(E.plantField(g,u,4,0,w),'');const plot=g.fields[0];
 until(g,w,()=>plot.progress>.1,120);assert.equal(d.seed,19);assert(plot.sown);const progress=plot.progress;E.stopOrder(g,u);assert.equal(plot.workerId,null);assert.equal(plot.progress,progress);
 assert.deepEqual(E.decode(E.encode(g),catalog),g);assert.equal(E.plantField(g,u,4,0,w),'');until(g,w,()=>plot.stage==='growing',300);assert.equal(d.seed,19);
 assert(E.constructionReason(g,v,def,4,0,w));assert(E.createDepot(g,[u,v],{x:plot.x,y:plot.y},w));assert(E.harvestField(g,v,plot,w));
 until(g,w,()=>plot.stage==='ripe',150);assert.equal(plot.food,6);assert.equal(plot.seeds,2);assert(E.harvestField(g,u,plot,w));
 // Start below the hunger threshold to check conservation independent of eating.
 v.hunger=0;assert.equal(E.harvestField(g,v,plot,w),'');assert(E.harvestField(g,v,plot,w));
 until(g,w,()=>plot.stage==='empty',300,20,()=>{assert(E.carriedWeight(v)<=E.carryingCapacity(v));E.decode(E.encode(g),catalog)});
 assert.equal(d.food,6);assert.equal(d.seed,21);assert.equal(E.toolCount(v,'baskets'),1);assert.equal(plot.food,0);assert.equal(plot.seeds,0);
 assert.equal(E.plantField(g,u,4,0,w),'');until(g,w,()=>plot.stage==='growing',300);assert.equal(g.fields.length,1);assert.equal(d.seed,20);assert.deepEqual(E.decode(E.encode(g),catalog),g);
});
test('0.59: old food saves migrate, field overlap and fake harvest stock are rejected',()=>{
 const g=E.createGame(5,{x:10,y:10},land,1,true),u=g.units[0];E.enableFood(g);
 const old=JSON.parse(E.encode(g));delete old.fields;delete old.nextField;delete old.units[0].skills.farm;delete old.units[0].carriedSeed;
 const restored=E.decode(JSON.stringify(old),catalog);assert.deepEqual(restored.fields,[]);assert.equal(restored.nextField,1);assert.equal(restored.units[0].carriedSeed,0);assert.equal(restored.units[0].skills.farm,0);
 const c=E.fieldCenter(4,0),p={id:'p1',a:4,b:0,...c,stage:'growing',sown:true,progress:1,growth:5,food:0,seeds:0,workerId:null};
 restored.fields=[p];restored.nextField=2;assert.deepEqual(E.decode(E.encode(restored),catalog),restored);
 p.food=6;assert.throws(()=>E.decode(E.encode(restored),catalog));p.food=0;
 restored.buildings.push({id:'b1',catalogId:def.id,a:4,b:0,status:'complete',cost:5,materials:5,progress:1,builderId:null,builderIds:[],contributors:[],occupants:[],managerId:null,function:'none'});restored.nextBuilding=2;
 assert.throws(()=>E.decode(E.encode(restored),catalog));
});

function civicFixture(){
 const d=totemDefinition,defs=[...catalog,d],g=E.createGame(5,{x:10,y:10},land,2,true),[u,v]=g.units;
 E.enableFood(g);
 for(const x of g.units){Object.assign(x.stats,{STR:30,STA:50,AGI:35});Object.assign(x,{stamina:50,maxHp:80,hp:80});x.skills.build=500}
 const w={walk:()=>true,segment:()=>true,forest:()=>true,access:b=>{const [x,y]=toWorld(b.a-.25,b.b+.5);return [{x,y},{x,y:y+2}]},validate:()=>'',unitOnLot:()=>false,depotOnLot:()=>false};
 assert.equal(E.createDepot(g,[u],{x:12,y:10},w),'');const depot=g.depots[0];depot.wood=10;
 assert.equal(E.startBuildGroup(g,[u],d,2,2,w),'');until(g,w,()=>!!g.village,500);
 return {g,u,v,w,depot,defs};
}
test('0.60: in-kind tribute is a local reservation, obeys scope, cooldown and conservation',()=>{
 const {g,u,w,depot:d,defs}=civicFixture();
 const outside={id:'d2',x:500,y:500,wood:0,stone:0,food:40};
 const [x,y]=toWorld(g.village.maxA-.2,g.village.centerB);
 const edge={id:'d3',x,y,wood:0,stone:0,food:40};
 g.depots.push(outside,edge);g.nextDepot=4;d.food=15;
 assert(!g.village.civic);assert(E.enableGovernance(g));assert.equal(E.civicSummary(g).rate,0);
 assert.deepEqual(E.villageDepots(g).map(d=>d.id),['d1']);assert.equal(E.collectTribute(g).amount,0);
 assert(!E.setTributeRate(g,99));assert(E.setTributeRate(g,20));
 const sum=()=>g.depots.reduce((n,d)=>n+(d.food??0)+(d.reserveFood??0),0);
 const total=sum();assert.equal(E.collectTribute(g).amount,3);assert.equal(d.food,12);assert.equal(d.reserveFood,3);assert.equal(outside.food,40);assert.equal(edge.food,40);assert.equal(sum(),total);
 assert.equal(E.civicSummary(g).reserve,3);assert.equal(E.civicSummary(g).available,12);
 assert.equal(E.collectTribute(g).amount,0);assert(E.setTributeRate(g,10));assert.equal(E.collectTribute(g).amount,0);
 assert.deepEqual(E.decode(E.encode(g),defs),g);
 assert.equal(E.releaseTribute(g,d),3);assert.equal(E.releaseTribute(g,d),0);assert.equal(sum(),total);
 assert.equal(E.collectTribute(g).amount,0);E.tick(g,60,w,60000);
 assert.equal(g.village.civic.cooldown,0);assert.equal(E.collectTribute(g).amount,1);assert.equal(sum(),total);
 // A reserved ration is not ordinary stock and cannot be picked up.
 d.food=0;assert(E.requestRation(g,u,d,w));assert.equal(E.releaseTribute(g,d),1);assert.equal(d.food,1);
});
test('0.60: founding enables membership, loyalty is bounded and persistent, travel does not erase it',()=>{
 const {g,u,v,w,defs}=civicFixture();assert(E.enableGovernance(g));
 assert.equal(E.civicSummary(g).members.length,2);
 u.hunger=0;v.hunger=100;
 const c=g.village.civic,old=c.members.map(m=>m.loyalty);
 E.civicTick(g,10);assert(c.members[0].loyalty>old[0]);assert(c.members[1].loyalty<old[1]);
 const before=c.members.length;v.x=500;v.y=500;E.civicTick(g,10);assert.equal(c.members.length,before);
 for(let i=0;i<100;i++)E.civicTick(g,10);
 assert(c.members.every(m=>m.loyalty>=0&&m.loyalty<=100));assert.deepEqual(E.decode(E.encode(g),defs),g);
 const oldSave=JSON.parse(E.encode(g));delete oldSave.governanceEnabled;delete oldSave.village.civic;
 const migrated=E.decode(JSON.stringify(oldSave),defs);assert(!migrated.village.civic);assert(E.enableGovernance(migrated));assert.equal(migrated.village.civic.rate,0);assert.equal(migrated.village.civic.members.length,1);
 const broken=JSON.parse(E.encode(g));broken.village.civic.members[0].loyalty=101;assert.throws(()=>E.decode(JSON.stringify(broken),defs));
 const forged=JSON.parse(E.encode(g));forged.depots[0].reserveFood=-1;assert.throws(()=>E.decode(JSON.stringify(forged),defs));
 const duplicate=JSON.parse(E.encode(g));duplicate.village.civic.members.push(duplicate.village.civic.members[0]);assert.throws(()=>E.decode(JSON.stringify(duplicate),defs));
 assert(!E.enableGovernance(E.createGame(5,origin,land,1,false)));
});
test('0.60: a new village receives civic state only at physical completion',()=>{
 const g=E.createGame(5,{x:10,y:10},land,1,true),u=g.units[0];E.enableFood(g);assert(E.enableGovernance(g));
 assert(!g.village);assert.equal(E.civicSummary(g),null);assert(!E.setTributeRate(g,20));
 Object.assign(u.stats,{STR:30,STA:50,AGI:35});Object.assign(u,{stamina:50,maxHp:80,hp:80});u.skills.build=500;
 const w={walk:()=>true,segment:()=>true,forest:()=>true,access:()=>[{x:12,y:10}],validate:()=>'',unitOnLot:()=>false};
 assert.equal(E.createDepot(g,[u],{x:12,y:10},w),'');g.depots[0].wood=10;
 assert.equal(E.startBuildGroup(g,[u],totemDefinition,2,2,w),'');
 until(g,w,()=>!!g.village,500,20,()=>{if(!g.village)assert.equal(E.civicSummary(g),null)});
 assert.equal(E.civicSummary(g).rate,0);assert.equal(E.civicSummary(g).members.length,1);
 assert.deepEqual(E.decode(E.encode(g),[...catalog,totemDefinition]),g);
});

function storageFixture(count=1){
 const g=E.createGame(5,{x:10,y:10},land,count,true);E.enableStorage(g);
 for(const u of g.units){Object.assign(u.stats,{STR:40,STA:50,AGI:35});Object.assign(u,{stamina:50,maxHp:90,hp:90});u.skills.build=500}
 const w={walk:()=>true,segment:()=>true,forest:()=>true,stone:()=>true,fiber:()=>true,warehouseAllowed:()=>true,access:()=>[{x:20,y:10},{x:20,y:12}],validate:()=>'',unitOnLot:()=>false};
 assert.equal(E.createDepot(g,g.units,{x:12,y:10},w),'');return {g,w,d:g.depots[0]};
}
test('0.61: mixed-weight partial unloading reroutes to a second depot without losing cargo',()=>{
 const {g,w,d}=storageFixture(),u=g.units[0];d.wood=47;u.carriedWood=2;u.carriedStone=1;u.tools={baskets:1};
 assert.equal(E.createDepot(g,[u],{x:21,y:10},w),'');const other=g.depots[1];
 assert.equal(E.depotWeight(d),47);assert.equal(E.depotCapacity(d),50);
 E.execute(g,{type:'deposit',units:[u.id],target:{kind:'depot',id:d.id}},w);
 until(g,w,()=>!u.order&&!u.resting,180,20,()=>{assert(E.depotWeight(d)<=50);assert(E.depotWeight(other)<=50);assert.equal(E.depotWeight(d)+E.depotWeight(other)+E.carriedWeight(u),52);E.decode(E.encode(g),catalog)});
 assert.equal(d.wood,49);assert.equal(E.toolCount(d,'baskets'),1);assert.equal(other.stone,1);assert.equal(E.carriedWeight(u),0);
});
test('0.61: two deliveries compete safely for remaining space, wait and resume after stock withdrawal',()=>{
 const {g,w,d}=storageFixture(2),[u,v]=g.units;d.wood=48;u.carriedWood=4;v.carriedStone=2;
 E.execute(g,{type:'deposit',units:[u.id,v.id],target:{kind:'depot',id:d.id}},w);
 until(g,w,()=>g.units.every(x=>x.order?.storageWait!==undefined),180,20,()=>{assert(E.depotWeight(d)<=50);assert.equal(E.depotWeight(d)+g.units.reduce((n,x)=>n+E.carriedWeight(x),0),56)});
 assert.equal(E.depotWeight(d),50);assert.deepEqual(E.decode(E.encode(g),catalog),g);
 d.wood-=8;until(g,w,()=>g.units.every(x=>!x.order&&!x.resting),180);
 assert.equal(E.depotWeight(d),48);assert(g.units.every(x=>E.carriedWeight(x)===0));
});
test('0.61: gatherer pauses at a full depot, resumes and retains its basket',()=>{
 const {g,w,d}=storageFixture(),u=g.units[0];d.wood=50;u.tools={baskets:1};
 assert(E.gatherOrder(g,u,{kind:'fiber',x:12,y:15},w,0));
 until(g,w,()=>u.order?.storageWait!==undefined,180);
 assert(E.carriedFiber(u)>0);assert.equal(E.depotWeight(d),50);assert.equal(E.toolCount(u,'baskets'),1);
 assert.deepEqual(E.decode(E.encode(g),catalog),g);
 assert.equal(E.createDepot(g,[u],{x:22,y:10},w),'');const other=g.depots[1];
 until(g,w,()=>!u.order&&!u.resting,400,20,()=>{assert(E.depotWeight(d)<=50);assert(E.depotWeight(other)<=50);assert.equal(E.toolCount(u,'baskets'),1)});
 assert.equal(other.fiber,20);assert.equal(E.carriedFiber(u),0);assert.equal(d.wood,50);
});
test('0.61: migrated surplus persists; upgrade tiers reserve physical material and cancel safely',()=>{
 const {g,w,d}=storageFixture(),u=g.units[0];delete g.storageEnabled;d.wood=80;d.stone=10;
 const old=E.decode(E.encode(g),catalog);assert.equal(E.depotWeight(old.depots[0]),100);assert(E.enableStorage(old));assert.equal(E.depotSpace(old,old.depots[0]),0);
 assert.equal(E.startWarehouse(old,old.units[0],old.depots[0],w),'');const p=old.depots[0];assert.equal(E.depotWeight(p),100);
 assert(E.cancelWarehouse(old,p));assert.equal(E.depotWeight(p),100);assert.equal(E.startWarehouse(old,old.units[0],p,w),'');
 until(old,w,()=>p.warehouse,200);assert.equal(E.depotTier(p),1);assert.equal(E.depotCapacity(p),150);assert.equal(E.depotWeight(p),84);
 p.wood=100;p.stone=20;assert.equal(E.startWarehouse(old,old.units[0],p,w),'');assert.equal(p.upgradeJob.targetTier,2);assert.equal(E.depotWeight(p),140);
 until(old,w,()=>p.upgradeJob.progress>.1,120);E.stopOrder(old,old.units[0]);assert.deepEqual(E.decode(E.encode(old),catalog),old);
 assert.equal(E.startWarehouse(old,old.units[0],p,w),'');until(old,w,()=>E.depotTier(p)===2,300);assert.equal(E.depotCapacity(p),500);assert.equal(E.depotWeight(p),108);
 assert.deepEqual(E.decode(E.encode(old),catalog),old);
 p.warehouseTier=5;assert.throws(()=>E.decode(E.encode(old),catalog));
});
test('0.61: output waiting for external storage is not duplicated and resumes when space is freed',()=>{
 const {g,w,d}=storageFixture(2),[u,v]=g.units;d.wood=10;
 assert.equal(E.startBuildGroup(g,[v],def,5,0,w),'');const b=g.buildings[0];until(g,w,()=>b.status==='complete',200);
 u.skills.craft=E.CONFIG.craftMin;assert(E.finishEnter(u,b));assert(E.setManager(g,b,u.id));b.tools={boats:1};
 d.wood=50;assert.equal(E.assignCraftHauler(g,b,v,w,'outputs'),'');
 until(g,w,()=>v.order?.phase==='waiting'&&E.toolCount(v,'boats')===1,150);
 assert.equal(E.toolCount(b,'boats'),0);assert.equal(E.toolCount(d,'boats'),0);assert.deepEqual(E.decode(E.encode(g),catalog),g);
 d.wood-=4;until(g,w,()=>E.toolCount(d,'boats')===1,150);assert.equal(E.toolCount(v,'boats'),0);assert.equal(E.depotWeight(d),50);
});

test('0.61: field harvest waits when full and finishes after another depot becomes available',()=>{
 const {g,w,d}=storageFixture(),u=g.units[0];E.enableFood(g);u.tools={baskets:1};
 const center=E.fieldCenter(4,0),f={id:'p1',a:4,b:0,...center,stage:'ripe',sown:false,progress:0,growth:90,food:6,seeds:2,workerId:null};
 g.fields=[f];g.nextField=2;d.wood=50;
 assert.equal(E.harvestField(g,u,f,w),'');
 until(g,w,()=>u.order?.phase==='waiting',180,20,()=>{assert(E.depotWeight(d)<=50);E.decode(E.encode(g),catalog)});
 assert(E.carriedFood(u)+E.carriedSeed(u)>0);assert.equal(f.workerId,u.id);
 assert.equal(E.createDepot(g,[u],{x:22,y:10},w),'');const other=g.depots[1];
 until(g,w,()=>f.stage==='empty',240,20,()=>{assert(E.depotWeight(other)<=50);E.decode(E.encode(g),catalog)});
 assert.equal(other.seed,2);assert.equal(other.food,6);assert.equal(E.toolCount(u,'baskets'),1);
});
test('0.61: tribute reserves occupy capacity and release does not create free space',()=>{
 const {g,u,w,depot:d,defs}=civicFixture();E.enableGovernance(g);E.enableStorage(g);
 d.food=50;assert(E.setTributeRate(g,20));assert.equal(E.collectTribute(g).amount,10);
 assert.equal(E.depotWeight(d),50);assert.equal(E.depotSpace(g,d),0);assert.equal(d.reserveFood,10);
 u.carriedWood=1;E.execute(g,{type:'deposit',units:[u.id],target:{kind:'depot',id:d.id}},w);
 until(g,w,()=>u.order?.storageWait!==undefined,180);
 assert.equal(E.releaseTribute(g,d),10);assert.equal(E.depotSpace(g,d),0);assert.equal(E.depotWeight(d),50);
 d.food--;until(g,w,()=>!u.order&&!u.resting,120);assert.equal(E.depotWeight(d),50);assert.equal(d.wood,1);assert.deepEqual(E.decode(E.encode(g),defs),g);
});

function distributionFixture(count=3){
 const {g,w,d}=storageFixture(count);E.enableFood(g);
 const home=catalog.find(d=>d.id===E.HOUSING_ID),u=g.units.at(-1);d.wood=10;
 assert.equal(E.startBuildGroup(g,[u],home,5,0,w),'');const b=g.buildings[0];until(g,w,()=>b.status==='complete',200);
 E.enableFoodDistribution(g);for(const v of g.units){v.hunger=0;E.setAutoRations(g,v,false)}
 return {g,w,d,b};
}
test('0.62: assigned courier repeatedly replenishes occupied buildings, preserves capacity and physical stock',()=>{
 const {g,w,d,b}=distributionFixture(),[resident,courier,worker]=g.units;
 assert(E.finishEnter(resident,b));assert(E.setFoodCourier(g,courier,true));d.food=12;
 assert(E.gatherOrder(g,worker,{kind:'wood',x:10,y:15},w,0));assert(E.setFoodCourier(g,worker,true));const manual=worker.order;
 let consumed=0,delivered=false;
 const run=(limit,done)=>{for(let i=0;i<limit;i++){const r=E.tick(g,.05,w,i*50);consumed+=r.events.filter(e=>e.includes('consuma una razione')).length;assert.equal(d.food+(b.food??0)+g.units.reduce((n,v)=>n+E.carriedFood(v),0)+consumed,12);if(b.food===2)delivered=true;assert((b.food??0)<=2);assert(E.carriedWeight(courier)<=E.carryingCapacity(courier));if(i%50===0)assert.deepEqual(E.decode(E.encode(g),catalog),g);if(done())return}throw Error('delivery timed out')};
 run(3000,()=>delivered);assert.equal(d.food,10);assert.equal(worker.order,manual);
 resident.hunger=80;run(3000,()=>consumed>=2&&b.food===2);
 assert.equal(E.distributionSummary(g).need,0);assert(E.setFoodCourier(g,courier,false));assert(!courier.foodCourier);
});
test('0.62: two couriers avoid duplicate targets, prioritize hunger, and retain cargo on cancellation',()=>{
 const {g,w,d,b}=distributionFixture(4),[a,c,u,v]=g.units;d.food=10;
 const second={...JSON.parse(JSON.stringify(b)),id:'b2',a:b.a+1,huts:[1,0,0,0],occupants:[],housingJob:null};g.buildings.push(second);g.nextBuilding=3;
 assert(E.finishEnter(a,b));assert(E.finishEnter(c,second));a.hunger=15;c.hunger=95;assert(E.setFoodCourier(g,u,true));assert(E.setFoodCourier(g,v,true));
 E.dispatchFood(g,2,w);assert.equal(u.order.building,second.id);assert.equal(v.order.building,b.id);
 assert.deepEqual(E.decode(E.encode(g),catalog),g);
 until(g,w,()=>E.carriedFood(u)>0,80,20,()=>{assert.equal(E.carriedFood(a),0)});
 const cargo=E.carriedFood(u);assert(E.setFoodCourier(g,u,false));assert.equal(u.order,null);assert.equal(E.carriedFood(u),cargo);
});
test('0.62: idle personal ration pickup is optional and does not interrupt an explicit job',()=>{
 const {g,w,d}=storageFixture(2),[u,v]=g.units;E.enableFood(g);E.enableFoodDistribution(g);d.food=6;u.hunger=80;v.hunger=80;
 assert(E.gatherOrder(g,v,{kind:'wood',x:12,y:15},w,0));const explicit=v.order;
 E.dispatchFood(g,2,w);assert.equal(u.order.type,'ration');assert.equal(v.order,explicit);
 until(g,w,()=>!u.order&&u.hunger<40,100,20,()=>E.decode(E.encode(g),catalog));
 assert.equal(d.food,4);assert(E.setAutoRations(g,u,false));u.hunger=100;E.dispatchFood(g,2,w);assert.equal(u.order,null);
 const old=JSON.parse(E.encode(g));delete old.foodDistributionEnabled;delete old.units[0].autoRations;
 const migrated=E.decode(JSON.stringify(old),catalog);assert(!migrated.foodDistributionEnabled);assert(E.enableFoodDistribution(migrated));assert.equal(migrated.depots[0].food,d.food);
 const invalid=JSON.parse(E.encode(g));invalid.units[0].foodCourier='yes';assert.throws(()=>E.decode(JSON.stringify(invalid),catalog));
});
test('0.62: reserved tribute is never used for automatic rations or building deliveries',()=>{
 const {g,u,v,w,depot:d,defs}=civicFixture();E.enableGovernance(g);E.enableStorage(g);E.enableFoodDistribution(g);
 d.food=10;assert(E.setTributeRate(g,20));assert.equal(E.collectTribute(g).amount,2);d.food=0;u.hunger=80;v.hunger=80;
 E.dispatchFood(g,2,w);assert.equal(u.order,null);assert.equal(v.order,null);assert.equal(d.reserveFood,2);
 assert.equal(E.releaseTribute(g,d),2);E.dispatchFood(g,2,w);assert.equal(u.order.type,'ration');assert.equal(v.order.type,'ration');
 assert.deepEqual(E.decode(E.encode(g),defs),g);
});


test('0.63: boat is physically launched, sails, fishes, reloads and lands with conserved gear and food',()=>{
 const {g,d}=storageFixture(),u=g.units[0];E.enableFood(g);E.enableFoodDistribution(g);
 Object.assign(u.stats,{STR:65,STA:50});Object.assign(u,{maxHp:115,hp:115,stamina:50,x:-2,y:0,tools:{boats:1,nets:1}});
 Object.assign(d,{x:-5,y:0});
 const w={walk:(x,y)=>x<=0,shore:(x,y)=>x<=0&&x>=-8,sea:(x,y)=>x>0&&x<120,segment:(a,b,c,e)=>a<=0&&c<=0};
 assert.notEqual(E.launchBoat(g,u,{x:30,y:0},w),'');
 assert.equal(E.launchBoat(g,u,{x:5,y:0},w),'');assert.equal(u.x,-2);assert(!E.availableWorker(u));
 until(g,w,()=>u.voyage.phase==='sea',15,20,()=>E.decode(E.encode(g),catalog));
 assert.equal(u.x,5);assert.equal(E.sailBoat(g,u,{x:-5,y:0},w),'Rotta marina non raggiungibile (max 120 m)');
 assert.equal(E.sailBoat(g,u,{x:25,y:0},w,true),'');
 until(g,w,()=>E.carriedFood(u)>=2,30,20,()=>E.decode(E.encode(g),catalog));assert(u.x>0);
 E.stopOrder(g,u);assert.equal(E.toolCount(u,'boats'),1);assert(u.voyage);
 const restored=E.decode(E.encode(g),catalog),v=restored.units[0];assert.equal(E.returnBoat(restored,v,w),'');
 until(restored,w,()=>!v.voyage,40,20,()=>E.decode(E.encode(restored),catalog));assert.equal(v.x,-2);assert.equal(E.toolCount(v,'nets'),1);assert.equal(E.carriedFood(v),2);
 assert.equal(E.execute(restored,{type:'deposit',units:[v.id],target:{kind:'depot',id:d.id}},w),'1 ordine/i assegnato/i');
 until(restored,w,()=>!v.order,30);assert.equal(restored.depots[0].food,2);assert.equal(E.toolCount(restored.depots[0],'boats'),1);assert.equal(E.toolCount(v,'boats'),0);
});
test('0.63: uncharted sea and discontinuous shoreline are rejected; boat never crosses a land barrier',()=>{
 const {g}=storageFixture();E.enableFood(g);const u=g.units[0];u.x=-2;u.y=0;u.tools={boats:1};u.stats.STR=40;
 const w={walk:x=>x<=0,shore:x=>x<=0,sea:(x,y)=>x>0&&x<60&&!(x>=12&&x<=14)};
 assert.equal(E.launchBoat(g,u,{x:5,y:0},w),'');until(g,w,()=>u.voyage.phase==='sea',15);
 assert.notEqual(E.sailBoat(g,u,{x:20,y:0},w),'');assert.equal(u.x,5);
 assert.notEqual(E.sailBoat(g,u,{x:61,y:0},w),'');
 const corrupt=JSON.parse(E.encode(g));corrupt.units[0].tools={nets:1};assert.throws(()=>E.decode(JSON.stringify(corrupt),catalog));
});
test('0.64: housing assignment is limited, persistent and preferred during real rest',()=>{
 const {g,w}=storageFixture(2),[u,v]=g.units;
 const home=catalog.find(d=>d.id===E.HOUSING_ID),completed=(id,a)=>({id,catalogId:home.id,a,b:7,status:'complete',cost:E.buildCost(home),progress:1,materials:E.buildCost(home),builderId:null,builderIds:[],contributors:[],occupants:[],managerId:null,function:'none',huts:[1,0,0,0],housingJob:null});
 const near=completed('b1',4),far=completed('b2',5);g.buildings.push(near,far);g.nextBuilding=3;
 const world={...w,access:b=>[{x:b===near?12:19,y:10}]};assert(E.assignHome(g,u,far));assert(!E.assignHome(g,v,far));assert.equal(u.inside,null);
 assert.deepEqual(E.decode(E.encode(g),catalog),g);
 E.beginRest(u);E.tick(g,.1,world);assert.equal(u.order.building,far.id);
 until(g,world,()=>u.inside===far.id,30);assert(E.assignHome(g,u,null));assert.equal(u.inside,far.id);
});
test('0.65: larger prestige timber building uses full physical wood cost and expanded craft capacity',()=>{
 const {g,w,d}=storageFixture(2);d.wood=48;
 const rich=earlyGenericCatalog.find(d=>d.id==='generic-medium-rich-timber');assert.equal(E.buildCost(rich),20);assert.equal(E.buildSeconds(rich.id),60);
 assert.equal(E.prestigeStats(rich.id).stock,64);assert.equal(E.startBuildGroup(g,g.units,rich,6,6,w),'');
 const b=g.buildings[0];until(g,w,()=>b.status==='complete',450,20,()=>{assert.equal(b.materials<20?b.progress:0,0)});
 assert.equal(d.wood+g.units.reduce((n,u)=>n+u.carriedWood,0),28);assert.equal(E.craftStockCapacity(b),64);
 assert.deepEqual(E.decode(E.encode(g),[...catalog.filter(d=>!d.generic),...earlyGenericCatalog]),g);
});
test('0.65: warehouse expansion reserves the actual wider footprint, id and stock conserved',()=>{
 const {g,w,d}=storageFixture();d.warehouse=true;d.warehouseTier=1;d.wood=45;d.stone=10;
 assert.equal(E.depotFootprint(d),2);assert.equal(E.startWarehouse(g,g.units[0],d,{...w,warehouseAllowed:(d,r)=>r===3}),'');
 assert.equal(E.depotFootprint(d),3);assert.notEqual(E.createDepot(g,g.units,{x:d.x+4.5,y:d.y},w),'');
 E.cancelWarehouse(g,d);assert.equal(E.depotFootprint(d),2);assert.equal(d.wood,45);
 assert.equal(E.startWarehouse(g,g.units[0],d,w),'');until(g,w,()=>E.depotTier(d)===2,300);
 assert.equal(E.depotFootprint(d),3);assert.equal(d.id,'d1');assert.equal(d.wood,29);assert.equal(d.stone,2);assert.deepEqual(E.decode(E.encode(g),catalog),g);
});
test('0.66: interior rest executes model logic, corrupt crafting metadata is rejected during loading',()=>{
 const {g,w}=storageFixture(),u=g.units[0],home=catalog.find(d=>d.id===E.HOUSING_ID);
 const b={id:'b1',catalogId:home.id,a:2,b:2,status:'complete',cost:E.buildCost(home),progress:1,materials:5,builderId:null,builderIds:[],contributors:[],occupants:[],managerId:null,function:'none',huts:[1,0,0,0],housingJob:null};g.buildings.push(b);g.nextBuilding=2;
 assert(E.finishEnter(u,b));u.resting=true;u.stamina=0;E.tick(g,1,w);assert.equal(u.stamina,2);
 b.tools={invalid:1};assert.throws(()=>E.decode(E.encode(g),catalog));
});
