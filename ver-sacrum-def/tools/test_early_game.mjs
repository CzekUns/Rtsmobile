import {gestureAction,stickVector,miniPoint} from '../mobile-input.mjs';
import {motionPose} from '../gaia-mannequin.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../early-game.mjs';
import {catalog,cells,toGrid,toWorld,validate,validateLevelled,foundationProfile,foundationLayout,FOUNDATION_RULES} from '../gaia-buildings.mjs';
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
function until(g,w,condition,max=120,hz=20){
 for(let i=0;i<max*hz;i++){E.tick(g,1/hz,w,i*1000/hz);if(condition())return i/hz}
 throw Error('timeout simulation');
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
 const initialSkill=u.skills.wood;assert(E.gatherOrder(g,u,{x:4,y:6},w,0));until(g,w,()=>!u.order);assert.equal(g.wood,5);assert.equal(u.skills.wood,Math.min(10000,initialSkill+E.CONFIG.skillGain));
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
