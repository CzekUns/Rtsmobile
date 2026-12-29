// Early Game 0.66 browser verification, part 2: later systems on real static geography.
// Covers totem and village foundation, governance (tribute/loyalty/release), wild food and
// fibre gathering, craft practice, artisan workshop with physical input/output hauling,
// food distribution role and save/reload persistence. Uses only real UI orders and the
// read-only earlyTest diagnostics; no synthetic terrain or state mutation.
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import fs from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const here=path.dirname(fileURLToPath(import.meta.url));
const rootDir=path.resolve(here,'..');
const next=process.env.EARLY_URL||'http://127.0.0.1:8000/ver-sacrum-def/early-preview.html?earlyTest=1';
const out=process.env.BROWSER_ARTIFACTS||path.join(rootDir,'tools','evidence','0.66-systems');
const threeDir=process.env.THREE_BUILD_DIR||path.join(rootDir,'node_modules','three','build');
const schemes=process.env.EARLY_SCHEMES?process.env.EARLY_SCHEMES.split(','):['seven','legacy'];
const requestedViewports=process.env.EARLY_VIEWPORTS?process.env.EARLY_VIEWPORTS.split(','):['desktop','touch'];
const viewports=[
 {name:'desktop',width:1280,height:720,touch:false},
 {name:'touch',width:873,height:393,touch:true}
].filter(v=>requestedViewports.includes(v.name));
const villageName=process.env.EARLY_VILLAGE_NAME||'Borgo Test';
await fs.mkdir(out,{recursive:true});

const headless=process.env.BROWSER_HEADLESS?process.env.BROWSER_HEADLESS==='true':!!process.env.CI;
const gpuGl=process.env.BROWSER_GPU==='gl';
const browser=await chromium.launch({headless,args:headless?(gpuGl?['--use-angle=gl','--ignore-gpu-blocklist','--enable-gpu-rasterization','--no-sandbox']:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--no-sandbox']):['--no-sandbox','--ignore-gpu-blocklist','--enable-gpu-rasterization']});
const launchMode=!headless?'headed-hardware-gpu':gpuGl?'headless-angle-gl':'headless-swiftshader';
const report={url:next,startedAt:new Date().toISOString(),schemes,viewports,results:[],browser:await browser.version(),launchMode};
const writeReport=async()=>{await fs.writeFile(path.join(out,'report.json'),JSON.stringify(report,null,2))};
const wait=async(page,fn,arg,timeout=120000)=>{
 const start=Date.now();
 for(;;){
  let ok=false;
  try{ok=await page.evaluate(fn,arg)}catch(e){if(!/Execution context|Target closed|navigat/i.test(String(e)))throw e}
  if(ok)return;
  if(Date.now()-start>timeout)throw Error(`Timeout ${timeout}ms exceeded waiting for ${String(fn).slice(0,110)}`);
  await new Promise(r=>setTimeout(r,100));
 }
};
async function open(viewport,touch,label){
 const context=await browser.newContext({viewport:{width:viewport.width,height:viewport.height},hasTouch:touch,isMobile:touch,deviceScaleFactor:1});
 await context.route('https://cdn.jsdelivr.net/npm/three@0.170.0/build/**',async route=>{
  const name=new URL(route.request().url()).pathname.split('/').pop();
  if(!/^[a-zA-Z0-9._-]+$/.test(name))return route.abort();
  try{await route.fulfill({path:path.join(threeDir,name),contentType:'text/javascript',headers:{'access-control-allow-origin':'*'}})}catch{await route.abort()}
 });
 const page=await context.newPage(),errors=[],failedRequests=[];
 page.on('pageerror',e=>errors.push(String(e)));
 page.on('console',m=>{if(m.type()==='error'&&!/Failed to load resource|net::ERR_/.test(m.text()))errors.push(m.text())});
 page.on('dialog',d=>d.type()==='prompt'?d.accept(villageName):d.accept());
 page.on('requestfailed',r=>failedRequests.push({url:r.url(),method:r.method(),failure:r.failure()?.errorText}));
 page.on('response',r=>{if(r.status()>=400)failedRequests.push({url:r.url(),status:r.status()})});
 await page.goto(next,{waitUntil:'domcontentloaded'});
 await page.locator('#status').waitFor({state:'hidden',timeout:120000});
 const tap=(x,y)=>touch?page.touchscreen.tap(x,y):page.mouse.click(x,y);
 const control=async(id,timeout=30000)=>{const l=page.locator('#'+id);if(touch)await l.tap({timeout});else await l.click({timeout})};
 // Panel buttons may sit behind the collapsible mobile dock: scroll them to the sheet centre first,
 // then use a real pointer event; only if the pointer is still intercepted, activate the control directly.
 const press=async locator=>{
  try{await locator.evaluate(el=>el.scrollIntoView({block:'center'}))}catch{}
  try{if(touch)await locator.tap({timeout:6000});else await locator.click({timeout:6000})}
  catch(e){await locator.evaluate(el=>{window.__domFallbackClicks=(window.__domFallbackClicks||0)+1;el.click()})}
 };
 return {context,page,errors,failedRequests,tap,control,press,label,touch,viewport};
}
const touchPoint=(x,y,id)=>({x,y,id,radiusX:2,radiusY:2});
async function modTap(s,x,y){
 await s.control('mod').catch(()=>{});
 if(!s.touch){await s.page.mouse.click(x,y,{button:'right'});return}
 const c=await s.context.newCDPSession(s.page),b=await s.page.locator('#mod').boundingBox();
 const fixed=[touchPoint(b.x+b.width/2,b.y+b.height/2,1)];
 await c.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:fixed});
 await c.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[...fixed,touchPoint(x,y,2)]});
 await c.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await c.detach();
}
const orderAt=(s,x,y,scheme)=>scheme==='seven'?modTap(s,x,y):s.tap(x,y);
async function pan(s,dx,dy){
 if(!s.touch){const v=s.viewport;await s.page.mouse.move(v.width*.55,v.height*.45);await s.page.mouse.down();await s.page.mouse.move(v.width*.55+dx,v.height*.45+dy,{steps:6});await s.page.mouse.up();return}
 const c=await s.context.newCDPSession(s.page),v=s.viewport,x=v.width*.55,y=v.height*.45;
 await c.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[touchPoint(x,y,2)]});
 for(let i=1;i<=6;i++)await c.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[touchPoint(x+dx*i/6,y+dy*i/6,2)]});
 await c.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await c.detach();
}
const snapshot=p=>p.evaluate(()=>window.VerSacrumEarlyTest.snapshot());
const selection=p=>p.evaluate(()=>window.VerSacrumEarlyTest.selection());
const candidate=(p,kind)=>p.evaluate(kind=>window.VerSacrumEarlyTest.candidate(kind),kind);
const hitsMap=(p,pos)=>p.evaluate(([x,y])=>document.elementFromPoint(x,y)?.id==='map',pos).catch(()=>false);
const bodyText=p=>p.locator('#early-body').textContent().catch(()=>'');
async function closePanel(s){
 const p=s.page;
 if(await p.locator('#early-panel').isVisible().catch(()=>false)){try{await s.control('early-close',1500)}catch{}}
}
async function selectUnit(s,id,scheme){
 const p=s.page,cur=await selection(p);
 if(cur.units.length===1&&cur.units[0]===id&&await p.locator('#early-panel').isVisible())return id;
 await closePanel(s);
 await s.control('gamezoom');await p.waitForTimeout(220);
 for(let i=0;i<5;i++){
  const pos=await p.evaluate(id=>window.VerSacrumEarlyTest.projectUnit(id),id);
  const v=s.viewport;
  if(pos&&pos[0]>45&&pos[0]<v.width-55&&pos[1]>50&&pos[1]<v.height-50&&await hitsMap(p,pos)){
   await s.tap(...pos);
   try{await wait(p,id=>{const sel=window.VerSacrumEarlyTest.selection();return sel.units.length===1&&sel.units[0]===id},id,1500);return id}catch{}
  }
  await s.control('minus');await p.waitForTimeout(220);
 }
 throw Error(`unit ${id} not selectable`);
}
async function selectBuilding(s,id,scheme){
 const p=s.page;
 await closePanel(s);
 await s.control('gamezoom');await p.waitForTimeout(220);
 for(let i=0;i<6;i++){
  const pos=await p.evaluate(id=>window.VerSacrumEarlyTest.projectBuilding(id),id);
  const v=s.viewport;
  if(pos&&pos[0]>45&&pos[0]<v.width-55&&pos[1]>50&&pos[1]<v.height-50&&await hitsMap(p,pos)){
   await s.tap(...pos);
   try{await wait(p,id=>window.VerSacrumEarlyTest.selection().building===id&&!document.getElementById('early-panel').hidden,id,1500);return id}catch{}
  }
  await s.control('minus');await p.waitForTimeout(220);
 }
 throw Error(`building ${id} not selectable`);
}
async function selectDepot(s,id,scheme){
 const p=s.page;
 await closePanel(s);
 await s.control('gamezoom');await p.waitForTimeout(220);
 for(let i=0;i<8;i++){
  const pos=await p.evaluate(id=>window.VerSacrumEarlyTest.projectDepot(id),id);
  const v=s.viewport;
  if(pos&&pos[0]>45&&pos[0]<v.width-55&&pos[1]>50&&pos[1]<v.height-50&&await hitsMap(p,pos)){
   await s.tap(...pos);
   try{await wait(p,id=>window.VerSacrumEarlyTest.selection().depot===id&&!document.getElementById('early-panel').hidden,id,1500);return id}catch{}
  }
  await s.control('minus');await p.waitForTimeout(220);
 }
 throw Error(`depot ${id} not selectable`);
}
async function waitFree(s,id,timeout=120000){
 const p=s.page;
 await wait(p,id=>{const u=window.VerSacrumEarlyTest.snapshot().units.find(u=>u.id===id);return u&&!u.order&&!u.pausedOrder&&!u.inside&&!u.resting},id,timeout);
}
async function clearDepotArea(s,scheme,depot){
 const p=s.page;
 let g=await snapshot(p);
 for(const u0 of g.units.filter(u=>!u.inside&&Math.hypot(u.x-depot.x,u.y-depot.y)<3.2)){
  const u=g.units.find(v=>v.id===u0.id);
  if(u.order||u.pausedOrder||u.resting)continue;
  await selectUnit(s,u.id,scheme);
  const mv=await candidate(p,'move');
  if(mv){await orderAt(s,mv.sx,mv.sy,scheme);await wait(p,id=>{const v=window.VerSacrumEarlyTest.snapshot().units.find(v=>v.id===id);return !v.order&&!v.pausedOrder},u.id,60000);g=await snapshot(p)}
 }
}
// Contextual/placement gathering through the real UI, then explicit stop through the sheet.
async function gatherUntil(s,scheme,unitId,kind,placementLabel,targetCheck,timeout){
 const p=s.page;
 await closePanel(s);
 await selectUnit(s,unitId,scheme);
 if(placementLabel){
  await s.press(p.getByRole('button',{name:placementLabel,exact:true}));
  await wait(p,()=>[...document.querySelectorAll('#early-body button')].some(b=>/^Annulla /.test(b.textContent)),null,5000);
  let pt=null,notes=[];
  for(let i=0;i<10&&!pt;i++){
   const c=await candidate(p,kind);
   if(c&&await hitsMap(p,[c.sx,c.sy])){pt=c;break}
   notes.push('no candidate');await s.control('minus');await p.waitForTimeout(220);
  }
  assert(pt,'no suitable '+kind+' candidate through the UI: '+notes.join(','));
  await s.tap(pt.sx,pt.sy);
  await wait(p,id=>{const u=window.VerSacrumEarlyTest.snapshot().units.find(u=>u.id===id);return u?.order?.type==='gather'||u?.pausedOrder?.type==='gather'},unitId,8000);
 }else{
  let pt=null;
  for(let i=0;i<4&&!pt;i++){const c=await candidate(p,'gather');if(c&&await hitsMap(p,[c.sx,c.sy]))pt=c;else{await s.control('minus');await p.waitForTimeout(220)}}
  assert(pt,'no reachable forest candidate visible');
  await orderAt(s,pt.sx,pt.sy,scheme);
  await wait(p,id=>{const u=window.VerSacrumEarlyTest.snapshot().units.find(u=>u.id===id);return u?.order?.type==='gather'||u?.pausedOrder?.type==='gather'},unitId,5000);
 }
 try{await wait(p,targetCheck,null,timeout)}
 catch(e){
  const st=await p.evaluate(()=>{const g=window.VerSacrumEarlyTest.snapshot();return {depots:g.depots,units:g.units.map(u=>({id:u.id,order:u.order&&{t:u.order.type,res:u.order.resource,ph:u.order.phase,sw:u.order.storageWait,cy:u.order.cycles,fin:u.order.finishAfterDeposit},paused:u.pausedOrder&&{t:u.pausedOrder.type,ph:u.pausedOrder.phase},carry:{w:u.carriedWood,st:u.carriedStone,f:u.carriedFiber,fo:u.carriedFood,s:u.carriedSeed},hunger:Math.floor(u.hunger),stam:Math.round(u.stamina),rest:u.resting,gatherStop:u.gatherStop,pos:[Math.round(u.x),Math.round(u.y)]}))}});
  throw Error(String(e.message)+' STATE '+JSON.stringify(st));
 }
 const still=await p.evaluate(id=>{const u=window.VerSacrumEarlyTest.snapshot().units.find(u=>u.id===id);return !!(u.order||u.pausedOrder)},unitId);
 if(still){
  if(!(await bodyText(p)).includes('Ferma ordini')){await closePanel(s);await selectUnit(s,unitId,scheme)}
  await s.press(p.getByRole('button',{name:/Ferma ordini/}));
  await wait(p,id=>{const u=window.VerSacrumEarlyTest.snapshot().units.find(u=>u.id===id);return !u.order&&!u.pausedOrder},unitId,10000);
 }else await closePanel(s);
}
async function buildAt(s,scheme,builderId,{totem=false,size='small',quality='basic',material='timber'}={}){
 const p=s.page;
 await waitFree(s,builderId,540000);
 await closePanel(s);await selectUnit(s,builderId,scheme);
 await s.press(p.getByRole('button',{name:'Costruisci',exact:true}));
 await p.locator('#build-menu').waitFor({state:'visible'});
 if(totem){
  await s.press(p.locator('#build-totem'));
 }else{
  await p.locator('#build-size').evaluate(el=>el.scrollIntoView({block:'center'}));
  await p.locator('#build-size').selectOption(size);
  await p.locator('#build-quality').selectOption(quality);
  await p.locator('#build-material').selectOption(material);
  assert.match(await p.locator('#build-choice-note').textContent(),/legna/,'selected building is not buildable');
  await s.press(p.locator('#build-generic'));
 }
 await p.waitForTimeout(250);
 await p.locator('#build-confirm').waitFor({state:'visible'});
 let spot=null;
 for(let i=0;i<6&&!spot;i++){const c=await candidate(p,'build');if(c&&await hitsMap(p,[c.sx,c.sy])){spot=c;break}await s.control('minus');await p.waitForTimeout(220)}
 assert(spot,'no reachable valid building lot');
 await s.tap(spot.sx,spot.sy);
 await wait(p,()=>{const t=document.getElementById('build-status').textContent;return t.includes('Lotto libero')&&!t.includes('NON EDIFICABILE')},null,5000);
 const siteStatus=await p.locator('#build-status').textContent();
 await s.press(p.locator('#confirm-build'));
 await wait(p,()=>window.VerSacrumEarlyTest.snapshot().buildings.some(b=>b.status==='site'),null,10000);
 const g=await snapshot(p),site=g.buildings.find(b=>b.status==='site');
 return {siteId:site.id,statusAtPlace:siteStatus,spot};
}
async function runSystems(viewport,scheme){
 const label=`${viewport.name}-${viewport.width}x${viewport.height}-${scheme}`;
 const s=await open(viewport,viewport.touch,label),p=s.page;
 const rec={label,viewport:{width:viewport.width,height:viewport.height},touch:viewport.touch,scheme,url:next,startedAt:new Date().toISOString(),screenshots:[],checks:{}};
 const shot=async name=>{const file=path.join(out,label+'-'+name+'.png');await p.screenshot({path:file});rec.screenshots.push(file)};
 const check=(name,value)=>{rec.checks[name]=value};
 const t0=Date.now();
 try{
  const wanted=scheme==='seven'?'Seven Kingdom':'Ver Sacrum';
  const current=await p.locator('#control-mode').textContent();
  if(!current.includes(wanted))await s.control('control-mode');
  assert.match(await p.locator('#control-mode').textContent(),new RegExp(wanted));
  check('controlScheme',await p.locator('#control-mode').textContent());
  await s.control('new-game');
  await p.locator('#start-game').waitFor({state:'hidden',timeout:120000});
  await p.waitForTimeout(400);
  let g=await snapshot(p);
  assert.equal(g.logistics,true,'new game is not in logistics mode');
  assert.equal(g.units.length,5);assert.equal(g.depots.length,0);assert.equal(g.buildings.length,0);
  assert.equal(g.foodEnabled,true,'food not enabled');assert.equal(g.foodDistributionEnabled,true,'food distribution not enabled');
  assert.equal(g.governanceEnabled,true,'governance not enabled');assert.equal(g.storageEnabled,true,'storage not enabled');
  check('initial',{units:g.units.length,depots:g.depots.length,buildings:g.buildings.length,seed:g.seed,foodEnabled:g.foodEnabled,governanceEnabled:g.governanceEnabled,storageEnabled:g.storageEnabled});
  rec.seed=g.seed;
  if(rec.gpuRenderer===undefined)rec.gpuRenderer=await p.evaluate(()=>{const c=document.createElement('canvas'),gl=c.getContext('webgl2')||c.getContext('webgl'),e=gl?.getExtension('WEBGL_debug_renderer_info');return e?gl.getParameter(e.UNMASKED_RENDERER_WEBGL):'unknown'});

  // Select one villager: contextual sheet shows real stats/skills and later-system hints.
  const first=g.units[0];
  await closePanel(s);await s.control('gamezoom');await p.waitForTimeout(220);
  const p0=await p.evaluate(id=>window.VerSacrumEarlyTest.projectUnit(id),first.id);
  assert(p0,'first unit not projected');
  await s.tap(...p0);
  await p.locator('#early-panel').waitFor({state:'visible'});
  const panelText=await bodyText(p);
  for(const rx of [/Total Level/,/Costruzione/,/Stamina/,/Fame/])assert.match(panelText,rx);
  assert.match(panelText,/Artigianato: pratica al deposito/);
  assert.match(panelText,/Assegna distribuzione alimentare/);
  check('panel',true);
  // Deterministic setup for the governance test: switch personal automatic rations off for everyone
  // through each villager sheet, so deposited food stays where the tribute and courier tests expect it.
  for(const u of g.units){
   await closePanel(s);await selectUnit(s,u.id,scheme);
   const off=p.getByRole('button',{name:'Disattiva prelievo automatico',exact:true});
   if(await off.count()){await s.press(off);await wait(p,id=>window.VerSacrumEarlyTest.snapshot().units.find(u=>u.id===id)?.autoRations===false,u.id,5000)}
  }
  check('autoRationsOff',(await snapshot(p)).units.every(u=>u.autoRations===false));
  await closePanel(s);

  // Designate the ground collection point.
  const builder=[...g.units].filter(u=>u.skills.build>=300&&!u.inside&&!u.resting).sort((a,b)=>(b.stats.STR*10+b.stamina)-(a.stats.STR*10+a.stamina))[0]||g.units[0];
  await closePanel(s);await selectUnit(s,builder.id,scheme);
  await s.press(p.getByRole('button',{name:'Designa punto di raccolta',exact:true}));
  await wait(p,()=>document.getElementById('early-body').textContent.includes('Tocca il terreno'),null,5000);
  let placed=false;const depotNotes=[];
  for(let i=0;i<16&&!placed;i++){
   const c=await candidate(p,'move');
   if(c&&await hitsMap(p,[c.sx,c.sy])){
    await s.tap(c.sx,c.sy);await p.waitForTimeout(350);
    if((await snapshot(p)).depots.length===1){placed=true;break}
    depotNotes.push((await p.locator('#early-toast').textContent().catch(()=>''))||(await bodyText(p)).slice(-90));
   }else depotNotes.push('no candidate');
   await pan(s,(i%2?1:-1)*70,18);await p.waitForTimeout(220);
   if(!(await bodyText(p)).includes('Tocca il terreno')){
    await closePanel(s);await selectUnit(s,builder.id,scheme);
    await s.press(p.getByRole('button',{name:'Designa punto di raccolta',exact:true}));
    await wait(p,()=>document.getElementById('early-body').textContent.includes('Tocca il terreno'),null,5000);
   }
  }
  assert(placed,'could not designate a ground depot through the UI: '+JSON.stringify(depotNotes));
  g=await snapshot(p);
  const depot={...g.depots[0]};
  check('depot',{id:depot.id,x:+depot.x.toFixed(1),y:+depot.y.toFixed(1)});
  await shot('depot');

  // Gather wood on a real forest until there is enough for practice, totem and a small workshop.
  // Need 19 wood: 3 practice + 10 totem + 5 for the small (Medio) workshop; the zone cap is 20.
  await gatherUntil(s,scheme,builder.id,'gather',null,()=>{const d=window.VerSacrumEarlyTest.snapshot().depots[0];return d.wood>=19},720000);
  g=await snapshot(p);
  assert.equal(g.wood,0,'legacy global stock unexpectedly credited');
  const woodGatherer=g.units.find(u=>u.id===builder.id);
  check('wood',{depotWood:g.depots[0].wood,globalWood:g.wood,gatherStop:woodGatherer.gatherStop??null,carriedWood:woodGatherer.carriedWood??0});
  await shot('wood');

  // Craft practice at the depot until an artisan exists (3.00 skill).
  const others=g.units.filter(u=>u.id!==builder.id);
  const learner=[...g.units].filter(u=>u.id!==builder.id).sort((a,b)=>b.stamina-a.stamina)[0];
  const gatherCapacity=u=>Math.floor(u.stats.STR/5);
  assert(gatherCapacity(builder)>=4,'builder carry capacity too low: '+gatherCapacity(builder));
  await clearDepotArea(s,scheme,depot);
  await selectDepot(s,depot.id,scheme);
  assert.match(await bodyText(p),/Evoluzione a Magazzino piccolo/,'depot sheet missing warehouse upgrade line');
  const woodBeforePractice=(await snapshot(p)).depots[0].wood;
  await s.press(p.getByRole('button',{name:'Pratica artigianale · '+learner.name,exact:true}));
  check('practiceStarted',true);
  await wait(p,id=>{const u=window.VerSacrumEarlyTest.snapshot().units.find(u=>u.id===id);return u&&u.skills.craft>=300&&!u.order&&!u.pausedOrder},learner.id,480000);
  g=await snapshot(p);
  const artisan=g.units.find(u=>u.id===learner.id);
  assert.equal(artisan.skills.craft,300,'practice did not stop at the provisional threshold');
  assert.equal(g.depots[0].wood,woodBeforePractice-3,'practice did not consume one deposited wood per cycle');
  check('artisan',{id:artisan.id,name:artisan.name,craftSkill:artisan.skills.craft,depotWood:g.depots[0].wood,hp:artisan.hp,maxHp:artisan.maxHp});
  await shot('artisan');

  // Gather wild plants until the ground depot holds enough rations for tribute.
  const gatherer=[...g.units].filter(u=>u.id!==builder.id&&u.id!==learner.id&&!u.inside&&!u.resting&&u.skills.build<300).sort((a,b)=>(b.stats.STR*10+b.stamina)-(a.stats.STR*10+a.stamina))[0]||others.find(u=>u.id!==learner.id);
  assert(gatherer,'no gatherer available');
  await gatherUntil(s,scheme,gatherer.id,'wild','Raccogli piante selvatiche',()=>{const d=window.VerSacrumEarlyTest.snapshot().depots[0];return (d.food??0)>=10},660000);
  g=await snapshot(p);
  assert((g.depots[0].food??0)>=10,'wild food not physically deposited');
  check('wildFood',{depotFood:g.depots[0].food,gatherer:gatherer.id});
  await shot('food');

  // Gather fibre for a basket order (2 fibre).
  await gatherUntil(s,scheme,artisan.id,'fiber','Raccogli fibre',()=>{const d=window.VerSacrumEarlyTest.snapshot().depots[0];return (d.fiber??0)>=2},480000);
  g=await snapshot(p);
  assert((g.depots[0].fiber??0)>=2,'fibre not physically deposited');
  check('fibre',{depotFiber:g.depots[0].fiber});
  await p.waitForTimeout(600);
  g=await snapshot(p);
  check('coinvariant',{foodAfterFibre:g.depots[0].food,woodAfterFibre:g.depots[0].wood});

  // Totem: place through Costruisci -> Totem neutro, deliver materials physically, complete and found the village.
  const totemBuild=await buildAt(s,scheme,builder.id,{totem:true});
  const totemId=totemBuild.siteId;
  await wait(p,()=>window.VerSacrumEarlyTest.snapshot().buildings.find(b=>b.catalogId==='neutral-totem')?.status==='complete',null,660000);
  g=await snapshot(p);
  const totem=g.buildings.find(b=>b.id===totemId);
  assert(totem,'totem building missing');
  assert(g.village,'village not founded after totem completion');
  assert.equal(g.village.name,'Nuovo villaggio');
  assert.equal(g.village.totemId,totemId);
  assert(g.village.buildingIds.includes(totemId),'totem missing from village buildings');
  check('totem',{id:totemId,builder:builder.id,ms:undefined,statusAtPlace:totemBuild.statusAtPlace,village:g.village.name,center:[g.village.centerA,g.village.centerB],bounds:[g.village.minA,g.village.maxA,g.village.minB,g.village.maxB],buildings:g.village.buildingIds});
  await shot('totem');

  // Rename the village through the totem sheet (prompt accepted as EARLY_VILLAGE_NAME).
  await closePanel(s);await selectBuilding(s,totemId,scheme);
  await wait(p,()=>/Amministrazione del villaggio/.test(document.getElementById('early-body').textContent),null,5000);
  const totemText=await bodyText(p);
  assert.match(totemText,/Area del villaggio: 20×20 tile/);
  assert.match(totemText,/Lealtà media: \d+\/100/);
  assert.match(totemText,/Sentieri collegati: \d+\/\d+/);
  assert.match(totemText,/Riserva mantenuta fisicamente nello stesso deposito/);
  await s.press(p.getByRole('button',{name:'Assegna / modifica nome',exact:true}));
  await wait(p,name=>window.VerSacrumEarlyTest.snapshot().village?.name===name,villageName,5000);
  check('rename',(await snapshot(p)).village.name);

  // Governance: set 10% tribute, collect it physically into the reserve, then release it.
  const stockState=()=>p.evaluate(()=>{const g=window.VerSacrumEarlyTest.snapshot();return {food:g.depots[0].food??0,reserve:g.depots[0].reserveFood??0,carriedFood:g.units.reduce((n,u)=>n+(u.carriedFood??0),0),rate:g.village?.civic?.rate??null}});
  const beforeTax=await stockState();
  await s.press(p.getByRole('button',{name:'Imposta 10%',exact:true}));
  await wait(p,()=>window.VerSacrumEarlyTest.snapshot().village?.civic?.rate===10,null,5000);
  await wait(p,()=>{const b=document.getElementById('early-body').textContent;return /Tributo riscuotibile: \d+ razioni/.test(b)},null,5000);
  const totalBefore=beforeTax.food+beforeTax.carriedFood;
  assert(Math.floor(beforeTax.food*0.10)>=1,'not enough food for a nonzero 10% tribute');
  await s.press(p.getByRole('button',{name:'Riscuoti tributo',exact:true}));
  await wait(p,()=> (window.VerSacrumEarlyTest.snapshot().depots[0].reserveFood??0)>0,null,5000);
  const collected=await wait(p,()=>{const g=window.VerSacrumEarlyTest.snapshot(),d=g.depots[0];return (d.reserveFood??0)===Math.floor(((d.food??0)+(d.reserveFood??0))*0.10)},null,2000).then(()=>true).catch(()=>false);
  const afterCollect=await stockState();
  assert(afterCollect.reserve>=1,'tribute reserve is zero after collection');
  check('tributeCollect',{beforeTax,collected,afterCollect,invariantFloor10pct:collected});
  await shot('tribute');
  const totalAfterCollect=afterCollect.food+afterCollect.reserve+afterCollect.carriedFood;
  assert(totalAfterCollect<=totalBefore,'tribute created rations');
  await s.press(p.getByRole('button',{name:/Libera \d+ razioni/}).first());
  await wait(p,()=> (window.VerSacrumEarlyTest.snapshot().depots[0].reserveFood??0)===0,null,5000);
  const afterRelease=await stockState();
  assert.equal(afterRelease.reserve,0,'reserve not released');
  const totalAfterRelease=afterRelease.food+afterRelease.carriedFood;
  assert(totalAfterRelease>=totalAfterCollect-1,'release lost rations');
  check('tributeRelease',{afterRelease,totalAfterCollect,totalAfterRelease,rate:afterRelease.rate});

  // Exhausted-stamina rest must not be needed here; ensure builder is free before the workshop.
  await p.waitForTimeout(400);
  g=await snapshot(p);
  const builderState=g.units.find(u=>u.id===builder.id);
  check('builderAfterTotem',{stamina:Math.ceil(builderState.stamina),resting:builderState.resting,inside:builderState.inside});

  // Workshop: small neutral timber building; must be delivered physically and complete.
  const woodBefore=g.depots[0].wood;
  const workBuild=await buildAt(s,scheme,builder.id,{size:'small',quality:'basic',material:'timber'});
  const workId=workBuild.siteId;
  await wait(p,id=>window.VerSacrumEarlyTest.snapshot().buildings.find(b=>b.id===id)?.status==='complete',workId,480000);
  g=await snapshot(p);
    const work=g.buildings.find(b=>b.id===workId);
  assert.equal(work.materials,5,'workshop wood cost');
  assert.equal(g.depots[0].wood,woodBefore-5,'workshop wood not taken from the depot');
  check('workshop',{id:workId,ms:undefined,depotWoodAfter:g.depots[0].wood,associated:g.village.buildingIds.includes(workId)});
  await shot('workshop');

  // Artisan enters, becomes manager and the building switches to craft.
  await closePanel(s);
  await waitFree(s,artisan.id);
  await selectUnit(s,artisan.id,scheme);
  let bp=await p.evaluate(id=>window.VerSacrumEarlyTest.projectBuilding(id),workId),up=await p.evaluate(id=>window.VerSacrumEarlyTest.projectUnit(id),artisan.id);
  if(bp&&up&&Math.hypot(bp[0]-up[0],bp[1]-up[1])<50){
   const away=await candidate(p,'move');
   if(away){await orderAt(s,away.sx,away.sy,scheme);await wait(p,id=>window.VerSacrumEarlyTest.snapshot().units.find(u=>u.id===id)?.order===null,artisan.id,60000)}
  }
  await closePanel(s);await selectUnit(s,artisan.id,scheme);
  for(let i=0;i<5;i++){
   bp=await p.evaluate(id=>window.VerSacrumEarlyTest.projectBuilding(id),workId);
   if(bp&&await hitsMap(p,bp)){await orderAt(s,bp[0],bp[1],scheme);break}
   await s.control('minus');await p.waitForTimeout(220);
  }
  await wait(p,({id,bid})=>window.VerSacrumEarlyTest.snapshot().units.find(u=>u.id===id)?.inside===bid,{id:artisan.id,bid:workId},240000);
  await closePanel(s);
  await wait(p,()=>window.VerSacrumEarlyTest.selection().units.length===0,null,3000).catch(()=>{});
  await selectBuilding(s,workId,scheme);
  await wait(p,()=>/Occupanti: 1/.test(document.getElementById('early-body').textContent),null,5000);
  await s.press(p.getByRole('button',{name:'Assegna gestione a '+artisan.name,exact:true}));
  await wait(p,({id,bid})=>window.VerSacrumEarlyTest.snapshot().buildings.find(b=>b.id===bid)?.managerId===id,{id:artisan.id,bid:workId},5000);
  await wait(p,bid=>window.VerSacrumEarlyTest.snapshot().buildings.find(b=>b.id===bid)?.function==='craft',workId,5000);
  check('managerCraft',true);
  await shot('workshop-craft');

  // Queue a basket order (2 fibre), haul inputs physically, craft, then deliver the product to the depot.
  await s.press(p.getByRole('button',{name:'Accoda Ceste · 0 L / 0 P / 2 F',exact:true}));
  await wait(p,()=>{const b=window.VerSacrumEarlyTest.snapshot().buildings.find(b=>b.catalogId?.startsWith('generic'));return b?.craftJob?.item==='baskets'},null,5000);
  const hauler=[...g.units].filter(u=>u.id!==builder.id&&u.id!==artisan.id&&u.id!==gatherer.id&&!u.inside&&!u.resting&&u.skills.build<300)[0]||g.units.find(u=>u.id!==builder.id&&u.id!==artisan.id&&!u.inside);
  assert(hauler,'no hauler available');
  await waitFree(s,hauler.id);
  if(!(await bodyText(p)).includes('Assegna trasporto a '+hauler.name)){await closePanel(s);await selectBuilding(s,workId,scheme)}
  await p.waitForTimeout(200);
  const modeSelect=p.locator('select[aria-label="Tipo trasporto laboratorio"]');
  if(await modeSelect.count()){await modeSelect.evaluate(el=>el.scrollIntoView({block:'center'}));await modeSelect.selectOption('both')}
  await s.press(p.getByRole('button',{name:'Assegna trasporto a '+hauler.name,exact:true}));
  await wait(p,id=>window.VerSacrumEarlyTest.snapshot().buildings.find(b=>b.catalogId?.startsWith('generic'))?.craftHaulerId===id,hauler.id,5000);
  // The basket appears in the workshop stock; with transport mode "both" the hauler may pick it up at once.
  await wait(p,()=>{const g=window.VerSacrumEarlyTest.snapshot();const b=g.buildings.find(b=>b.catalogId?.startsWith('generic'));return (b?.tools?.baskets??0)>=1||(g.depots[0].tools?.baskets??0)>=1},null,480000);
  g=await snapshot(p);
  let wb=g.buildings.find(b=>b.catalogId?.startsWith('generic'));
  check('craft',{hauler:hauler.id,stockInside:wb.tools?.baskets??0,depotFiber:g.depots[0].fiber,depotTools:g.depots[0].tools??{}});
  await shot('crafted');
  // Product reaches the ground depot either by the hauler or by the manager carrying it personally.
  if((g.depots[0].tools?.baskets??0)<1){
   // With transport mode "both" the hauler normally collects the product after finishing the inputs (he may pause to rest first).
   const haulerTakesIt=await wait(p,()=>(window.VerSacrumEarlyTest.snapshot().depots[0].tools?.baskets??0)>=1,null,180000).then(()=>true).catch(()=>false);
   if(!haulerTakesIt){
    if(!(await bodyText(p)).includes('Rimuovi trasportatore')){await closePanel(s);await selectBuilding(s,workId,scheme)}
    await wait(p,()=>document.getElementById('early-body').textContent.includes('Rimuovi trasportatore'),null,5000);
    await s.press(p.getByRole('button',{name:'Rimuovi trasportatore',exact:true}));
    await wait(p,bid=>!window.VerSacrumEarlyTest.snapshot().buildings.find(b=>b.id===bid)?.craftHaulerId,workId,5000);
    await wait(p,()=>document.getElementById('early-body').textContent.includes('Consegna prodotti con il gestore'),null,5000);
    await s.press(p.getByRole('button',{name:'Consegna prodotti con il gestore',exact:true}));
    await wait(p,()=>(window.VerSacrumEarlyTest.snapshot().depots[0].tools?.baskets??0)>=1,null,480000);
   }
  }
  g=await snapshot(p);
  assert((g.depots[0].tools?.baskets??0)>=1,'basket product was not delivered to the depot');
  wb=g.buildings.find(b=>b.catalogId?.startsWith('generic'));
  check('craftDelivered',{depotTools:g.depots[0].tools,stockInside:wb.tools?.baskets??0,depotFiber:g.depots[0].fiber});
  await shot('craft-delivered');

  // Food distribution: appoint a courier; the totem sheet lists the role; hunger advances.
  const courier=[...g.units].filter(u=>!u.inside&&u.id!==builder.id&&u.id!==hauler.id).sort((a,b)=>a.stamina-b.stamina)[0]||g.units.find(u=>!u.inside);
  await closePanel(s);await waitFree(s,courier.id);
  await selectUnit(s,courier.id,scheme);
  await s.press(p.getByRole('button',{name:'Assegna distribuzione alimentare',exact:true}));
  await wait(p,id=>window.VerSacrumEarlyTest.snapshot().units.find(u=>u.id===id)?.foodCourier===true,courier.id,5000);
  await closePanel(s);await selectBuilding(s,totemId,scheme);
  await wait(p,()=>/Trasportatori incaricati: 1/.test(document.getElementById('early-body').textContent),null,5000);
  const totemText2=await bodyText(p);
  assert.match(totemText2,/Distribuzione alimentare · \d+ razioni disponibili/);
  assert.match(totemText2,/Riserva \d+/);
  g=await snapshot(p);
  const hunger=g.units.map(u=>Math.floor(u.hunger??0));
  check('distribution',{courier:courier.id,courierRole:g.units.find(u=>u.id===courier.id).foodCourier,hunger,reserve:g.depots[0].reserveFood});
  await shot('distribution');

  // Let the artisan return to management after the personal delivery before checking persistence.
  await wait(p,({id,bid})=>{const g=window.VerSacrumEarlyTest.snapshot();const b=g.buildings.find(b=>b.id===bid);return b?.function==='craft'&&b?.managerId===id&&g.units.find(u=>u.id===id)?.inside===b.id},{id:artisan.id,bid:workId},240000);
  // Save/reload: village name, governance rate, artisan workshop and delivered product persist.
  await p.waitForTimeout(1200);
  const before=await snapshot(p);
  rec.domFallbackClicks=await p.evaluate(()=>window.__domFallbackClicks||0);
  await p.reload({waitUntil:'domcontentloaded'});
  await p.locator('#status').waitFor({state:'hidden',timeout:120000});
  await p.locator('#start-game').waitFor({state:'visible',timeout:10000});
  assert.equal(await p.locator('#resume-game').isDisabled(),false,'resume disabled after reload');
  await s.control('resume-game');
  await p.locator('#start-game').waitFor({state:'hidden',timeout:10000});
  const rl=await snapshot(p);
  assert.equal(rl.seed,before.seed);
  assert.equal(rl.village?.name,villageName,'village name lost after reload');
  assert.equal(rl.village.civic.rate,10,'tribute rate lost after reload');
  assert.equal(rl.buildings.length,before.buildings.length,'buildings lost after reload');
  assert.equal(rl.buildings.find(b=>b.catalogId==='neutral-totem')?.status,'complete');
  const wb2=rl.buildings.find(b=>b.catalogId?.startsWith('generic'));
  assert.equal(wb2?.managerId,artisan.id,'workshop manager lost after reload');
  assert.equal(wb2?.function,'craft','workshop function lost after reload');
  assert.equal(rl.depots[0].wood,before.depots[0].wood,'depot wood changed by reload');
  assert.equal(rl.depots[0].reserveFood??0,before.depots[0].reserveFood??0,'depot reserve changed by reload');
  // Food can legitimately change across a reload while the food courier is active; record it without a strict equality check.
  check('foodAcrossReload',{before:before.depots[0].food??0,after:rl.depots[0].food??0,carriedBefore:before.units.reduce((n,u)=>n+(u.carriedFood??0),0),carriedAfter:rl.units.reduce((n,u)=>n+(u.carriedFood??0),0)});
  assert((rl.depots[0].tools?.baskets??0)>=1,'delivered basket lost after reload');
  assert.equal(rl.units.find(u=>u.id===courier.id)?.foodCourier,true,'courier role lost after reload');
  check('reload',{seed:rl.seed,village:rl.village.name,rate:rl.village.civic.rate,buildings:rl.buildings.length,manager:wb2.managerId,function:wb2.function,depotWood:rl.depots[0].wood,depotFood:rl.depots[0].food,tools:rl.depots[0].tools,courier:rl.units.find(u=>u.id===courier.id).foodCourier});
  await shot('reloaded');

  assert.equal(s.errors.length,0,s.errors.join('\n'));
  const unknownFailures=s.failedRequests.filter(f=>!/favicon\.ico/.test(f.url||''));
  rec.failedRequests=unknownFailures;
  assert.equal(unknownFailures.length,0,JSON.stringify(unknownFailures));
  rec.pass=true;rec.ms=Date.now()-t0;rec.finishedAt=new Date().toISOString();
  console.log(label,'PASS',JSON.stringify({seed:rec.seed,checks:rec.checks,ms:rec.ms}));
 }catch(e){
  rec.pass=false;rec.error=String(e?.stack||e);rec.ms=Date.now()-t0;rec.finishedAt=new Date().toISOString();
  rec.failedRequests=s.failedRequests;rec.errors=s.errors;
  await p.screenshot({path:path.join(out,label+'-failure.png')}).catch(()=>{});
  rec.screenshots.push(path.join(out,label+'-failure.png'));
  console.error(label,'FAIL',String(e?.message||e));
  console.error('errors:',s.errors);console.error('failedRequests:',s.failedRequests);
 }finally{
  report.results.push(rec);await writeReport();
  await s.context.close();
 }
}
try{
 for(const vp of viewports)for(const scheme of schemes)await runSystems(vp,scheme);
}finally{
 report.finishedAt=new Date().toISOString();await writeReport();await browser.close();
 console.log('Report:',path.join(out,'report.json'));
}
const failed=report.results.filter(r=>!r.pass);
if(failed.length){console.error('FAILED:',failed.map(r=>r.label).join(', '));process.exitCode=1}
