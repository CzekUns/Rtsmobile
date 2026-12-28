// Early Game 0.66 browser verification (physical logistics flow on real static geography).
// Run from ver-sacrum-def/ with Playwright + three installed locally and the static site served.
// Uses only real UI orders and the read-only earlyTest diagnostics; no synthetic terrain or state mutation.
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import fs from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const here=path.dirname(fileURLToPath(import.meta.url));
const rootDir=path.resolve(here,'..');
const next=process.env.EARLY_URL||'http://127.0.0.1:8000/ver-sacrum-def/early-preview.html?earlyTest=1';
const out=process.env.BROWSER_ARTIFACTS||path.join(rootDir,'tools','evidence','0.66-browser');
const threeDir=process.env.THREE_BUILD_DIR||path.join(rootDir,'node_modules','three','build');
const schemes=process.env.EARLY_SCHEMES?process.env.EARLY_SCHEMES.split(','):['seven','legacy'];
const requestedViewports=process.env.EARLY_VIEWPORTS?process.env.EARLY_VIEWPORTS.split(','):['desktop','touch'];
const viewports=[
 {name:'desktop',width:1280,height:720,touch:false},
 {name:'touch',width:873,height:393,touch:true}
].filter(v=>requestedViewports.includes(v.name));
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
  if(Date.now()-start>timeout)throw Error(`Timeout ${timeout}ms exceeded waiting for ${String(fn).slice(0,90)}`);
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
 page.on('dialog',d=>d.accept());
 page.on('requestfailed',r=>failedRequests.push({url:r.url(),method:r.method(),failure:r.failure()?.errorText}));
 page.on('response',r=>{if(r.status()>=400)failedRequests.push({url:r.url(),status:r.status()})});
 await page.goto(next,{waitUntil:'domcontentloaded'});
 await page.locator('#status').waitFor({state:'hidden',timeout:120000});
 const tap=(x,y)=>touch?page.touchscreen.tap(x,y):page.mouse.click(x,y);
 const control=async(id,timeout=30000)=>{const l=page.locator('#'+id);if(touch)await l.tap({timeout});else await l.click({timeout})};
 const press=async locator=>{if(touch)await locator.tap();else await locator.click()};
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
async function runEarly(viewport,scheme){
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
  assert.equal((g.depots||[]).reduce((n,d)=>n+d.wood,0),0);
  check('initial',{units:g.units.length,depots:g.depots.length,buildings:g.buildings.length,seed:g.seed});
  rec.seed=g.seed;
  if(rec.gpuRenderer===undefined)rec.gpuRenderer=await p.evaluate(()=>{const c=document.createElement('canvas'),gl=c.getContext('webgl2')||c.getContext('webgl'),e=gl?.getExtension('WEBGL_debug_renderer_info');return e?gl.getParameter(e.UNMASKED_RENDERER_WEBGL):'unknown'});

  // Select one villager: contextual sheet shows real stats/skills.
  const first=g.units[0];
  await closePanel(s);await s.control('gamezoom');await p.waitForTimeout(220);
  const p0=await p.evaluate(id=>window.VerSacrumEarlyTest.projectUnit(id),first.id);
  assert(p0,'first unit not projected');
  await s.tap(...p0);
  await p.locator('#early-panel').waitFor({state:'visible'});
  const panelText=await p.locator('#early-body').textContent();
  assert.match(panelText,/Total Level/);assert.match(panelText,/Costruzione/);assert.match(panelText,/Stamina/);
  assert.match(panelText,/Designa punto di raccolta/);
  check('panel',true);

  // Designate a ground collection point through the real UI (confirm dialog accepted).
  const builder= [...g.units].filter(u=>u.skills.build>=300&&!u.inside&&!u.resting).sort((a,b)=>b.stamina-a.stamina)[0]||g.units[0];
  await closePanel(s);await selectUnit(s,builder.id,scheme);
  await s.press(p.getByRole('button',{name:'Designa punto di raccolta',exact:true}));
  await wait(p,()=>document.getElementById('early-body').textContent.includes('Tocca il terreno'),null,5000);
  let placed=false;const depotNotes=[];
  for(let i=0;i<16&&!placed;i++){
   const c=await candidate(p,'move');
   if(c&&await hitsMap(p,[c.sx,c.sy])){
    await s.tap(c.sx,c.sy);
    await p.waitForTimeout(350);
    if((await snapshot(p)).depots.length===1){placed=true;break}
    depotNotes.push((await p.locator('#early-toast').textContent().catch(()=>''))||(await p.locator('#early-body').textContent().catch(()=>'')).slice(-90));
   }else depotNotes.push('no candidate');
   await pan(s,(i%2?1:-1)*70,18);await p.waitForTimeout(220);
   if(!(await p.locator('#early-body').textContent().catch(()=>'')).includes('Tocca il terreno')){
    await closePanel(s);await selectUnit(s,builder.id,scheme);
    await s.press(p.getByRole('button',{name:'Designa punto di raccolta',exact:true}));
    await wait(p,()=>document.getElementById('early-body').textContent.includes('Tocca il terreno'),null,5000);
   }
  }
  assert(placed,'could not designate a ground depot through the UI: '+JSON.stringify(depotNotes));
  const dep=await snapshot(p);const depot=dep.depots[0];
  assert(depot && depot.wood===0);
  check('depot',{id:depot.id,x:+depot.x.toFixed(1),y:+depot.y.toFixed(1),wood:depot.wood});
  await shot('depot');

  // Gather wood on a real forest: carried personally, then deposited at the ground point.
  await closePanel(s);await selectUnit(s,builder.id,scheme);
  let gather=null;
  for(let i=0;i<4&&!gather;i++){
   gather=await candidate(p,'gather');
   if(gather&&await hitsMap(p,[gather.sx,gather.sy]))break;
   gather=null;await s.control('minus');await p.waitForTimeout(220);
  }
  assert(gather,'no reachable forest candidate visible');
  await orderAt(s,gather.sx,gather.sy,scheme);
  await wait(p,id=>window.VerSacrumEarlyTest.snapshot().units.find(u=>u.id===id)?.order?.type==='gather',builder.id,5000);
  await wait(p,()=>window.VerSacrumEarlyTest.snapshot().depots[0].wood>=5,null,240000);
  // Stop the continuous gather order through the real contextual sheet (0.44+ keeps gathering until zone exhaustion).
  if(!(await p.locator('#early-body').textContent().catch(()=>'')).includes('Ferma ordini')){await closePanel(s);await selectUnit(s,builder.id,scheme)}
  await s.press(p.getByRole('button',{name:/Ferma ordini/}));
  await wait(p,id=>{const u=window.VerSacrumEarlyTest.snapshot().units.find(u=>u.id===id);return !u.order&&!u.pausedOrder},builder.id,10000);
  g=await snapshot(p);const woodAtDepot=g.depots[0].wood,builderAfter= g.units.find(u=>u.id===builder.id),carryAtStop=builderAfter.carriedWood??0;
  assert(woodAtDepot>=5,'gather did not deposit at least 5 wood to the ground point');
  assert.equal(g.wood,0,'legacy global stock was unexpectedly credited in logistics mode');
  assert.equal(builderAfter.hp,builderAfter.maxHp,'HP changed while gathering');
  check('gather',{depotWood:woodAtDepot,globalWood:g.wood,carriedAtStop:carryAtStop,woodSkill:+builderAfter.skills.wood.toFixed(2)});
  await shot('wood');

  // Build the default neutral timber building: materials must be fetched from the depot and delivered to the site.
  await closePanel(s);await selectUnit(s,builder.id,scheme);
  await s.press(p.getByRole('button',{name:'Costruisci',exact:true}));
  await p.locator('#build-menu').waitFor({state:'visible'});
  await p.locator('#build-size').selectOption('small');
  await p.locator('#build-quality').selectOption('basic');
  await p.locator('#build-material').selectOption('timber');
  const costNote=await p.locator('#build-choice-note').textContent();
  assert.match(costNote,/legna/,'selected building is not buildable');
  await s.control('build-generic');await p.waitForTimeout(250);
  await p.locator('#build-confirm').waitFor({state:'visible'});
  let spot=null;
  for(let i=0;i<5&&!spot;i++){spot=await candidate(p,'build');if(spot&&await hitsMap(p,[spot.sx,spot.sy]))break;spot=null;await s.control('minus');await p.waitForTimeout(220)}
  assert(spot,'no reachable valid building lot');
  await s.tap(spot.sx,spot.sy);
  await wait(p,()=>{const t=document.getElementById('build-status').textContent;return t.includes('Lotto libero')&&!t.includes('NON EDIFICABILE')},null,5000);
  const siteStatus=await p.locator('#build-status').textContent();
  await s.press(p.locator('#confirm-build'));
  await wait(p,()=>window.VerSacrumEarlyTest.snapshot().buildings.some(b=>b.status==='site'),null,10000);
  g=await snapshot(p);const siteId=g.buildings[0].id;
  assert.deepEqual(g.buildings[0].builderIds,[builder.id]);
  await shot('site');
  const buildStart=Date.now();
  await wait(p,()=>window.VerSacrumEarlyTest.snapshot().buildings[0]?.status==='complete',null,240000);
  rec.buildMs=Date.now()-buildStart;
  g=await snapshot(p);const b=g.buildings[0];
  assert.equal(b.function,'none');assert.equal(b.managerId,null);
  assert.equal(g.depots[0].wood,woodAtDepot-(5-carryAtStop),'depot wood not consumed by physical construction delivery');
  assert.equal(g.units.find(u=>u.id===builder.id).carriedWood??0,0,'builder retained wood after building completed');
  check('build',{siteId,statusAtPlace:siteStatus,ms:rec.buildMs,depotWoodAfter:g.depots[0].wood});
  await shot('complete');

  // Enter the completed building, assign management, save/reload and exit.
  await closePanel(s);await selectUnit(s,builder.id,scheme);
  let bp=await p.evaluate(id=>window.VerSacrumEarlyTest.projectBuilding(id),siteId),up=await p.evaluate(id=>window.VerSacrumEarlyTest.projectUnit(id),builder.id);
  if(bp&&up&&Math.hypot(bp[0]-up[0],bp[1]-up[1])<50){
   const away=await candidate(p,'move');
   if(away){await orderAt(s,away.sx,away.sy,scheme);await wait(p,id=>window.VerSacrumEarlyTest.snapshot().units.find(u=>u.id===id)?.order===null,builder.id,60000)}
  }
  await closePanel(s);await selectUnit(s,builder.id,scheme);
  for(let i=0;i<5;i++){
   bp=await p.evaluate(id=>window.VerSacrumEarlyTest.projectBuilding(id),siteId);
   if(bp&&await hitsMap(p,bp)){await orderAt(s,bp[0],bp[1],scheme);break}
   await s.control('minus');await p.waitForTimeout(220);
  }
  await wait(p,({id,bid})=>window.VerSacrumEarlyTest.snapshot().units.find(u=>u.id===id)?.inside===bid,{id:builder.id,bid:siteId},120000);
  await closePanel(s);
  await wait(p,()=>window.VerSacrumEarlyTest.selection().units.length===0,null,3000).catch(()=>{});
  await selectBuilding(s,siteId,scheme);
  await wait(p,()=>/Occupanti: 1/.test(document.getElementById('early-body').textContent),null,5000);
  await s.press(p.getByRole('button',{name:/Assegna gestione/}));
  await wait(p,id=>window.VerSacrumEarlyTest.snapshot().buildings[0]?.managerId===id,builder.id,5000);
  check('manager',true);
  await shot('occupied');
  await p.waitForTimeout(400);
  await p.reload({waitUntil:'domcontentloaded'});
  await p.locator('#status').waitFor({state:'hidden',timeout:120000});
  await p.locator('#start-game').waitFor({state:'visible',timeout:10000});
  assert.equal(await p.locator('#resume-game').isDisabled(),false,'resume disabled after reload');
  await s.control('resume-game');
  await p.locator('#start-game').waitFor({state:'hidden',timeout:10000});
  const rl=await snapshot(p);
  assert.equal(rl.seed,g.seed);assert.equal(rl.depots.length,1);assert.equal(rl.depots[0].x,depot.x);assert.equal(rl.depots[0].y,depot.y);
  assert.equal(rl.depots[0].wood,woodAtDepot-(5-carryAtStop));assert.equal(rl.buildings.length,1);
  assert.equal(rl.buildings[0].managerId,builder.id);assert.equal(rl.buildings[0].occupants.length,1);
  assert.equal(rl.units.find(u=>u.id===builder.id).inside,siteId);
  check('reload',{seed:rl.seed,buildings:rl.buildings.length,manager:rl.buildings[0].managerId,depotWood:rl.depots[0].wood});
  await shot('reloaded');
  await closePanel(s);
  await selectBuilding(s,siteId,scheme);
  await s.press(p.getByRole('button',{name:/Fai uscire/}).first());
  await wait(p,id=>{const g=window.VerSacrumEarlyTest.snapshot();return g.buildings[0].occupants.length===0&&g.units.find(u=>u.id===id).inside===null},builder.id,5000);
  check('exit',true);
  await shot('end');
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
 for(const vp of viewports)for(const scheme of schemes)await runEarly(vp,scheme);
}finally{
 report.finishedAt=new Date().toISOString();await writeReport();await browser.close();
 console.log('Report:',path.join(out,'report.json'));
}
const failed=report.results.filter(r=>!r.pass);
if(failed.length){console.error('FAILED:',failed.map(r=>r.label).join(', '));process.exitCode=1}
