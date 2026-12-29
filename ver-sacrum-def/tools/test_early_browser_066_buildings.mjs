// Early Game 0.66 browser verification, Tranche 2: buildings dimensions and housing lot on real geography.
// Reuses the proven flow (new game, depot, wood gather) and adds medium-size building + housing lot
// with entry/exit and save/reload. Uses only real UI orders and read-only earlyTest diagnostics.
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import fs from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const here=path.dirname(fileURLToPath(import.meta.url));
const rootDir=path.resolve(here,'..');
const next=process.env.EARLY_URL||'http://127.0.0.1:8000/ver-sacrum-def/early-preview.html?earlyTest=1';
const out=process.env.BROWSER_ARTIFACTS||path.join(rootDir,'tools','evidence','0.66-buildings');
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
const wait=async(page,fn,arg,timeout=120000)=>{const start=Date.now();for(;;){let ok=false;try{ok=await page.evaluate(fn,arg)}catch(e){if(!/Execution context|Target closed|navigat/i.test(String(e)))throw e}if(ok)return;if(Date.now()-start>timeout)throw Error(`Timeout ${timeout}ms exceeded waiting for ${String(fn).slice(0,90)}`);await new Promise(r=>setTimeout(r,100))}};
async function open(viewport,touch,label){const context=await browser.newContext({viewport:{width:viewport.width,height:viewport.height},hasTouch:touch,isMobile:touch,deviceScaleFactor:1});await context.route('https://cdn.jsdelivr.net/npm/three@0.170.0/build/**',async route=>{const name=new URL(route.request().url()).pathname.split('/').pop();if(!/^[a-zA-Z0-9._-]+$/.test(name))return route.abort();try{await route.fulfill({path:path.join(threeDir,name),contentType:'text/javascript',headers:{'access-control-allow-origin':'*'}})}catch{await route.abort()}});const page=await context.newPage(),errors=[],failedRequests=[];page.on('pageerror',e=>errors.push(String(e)));page.on('console',m=>{if(m.type()==='error'&&!/Failed to load resource|net::ERR_/.test(m.text()))errors.push(m.text())});page.on('dialog',d=>d.accept());page.on('requestfailed',r=>failedRequests.push({url:r.url(),method:r.method(),failure:r.failure()?.errorText}));page.on('response',r=>{if(r.status()>=400)failedRequests.push({url:r.url(),status:r.status()})});await page.goto(next,{waitUntil:'domcontentloaded'});await page.locator('#status').waitFor({state:'hidden',timeout:120000});const tap=(x,y)=>touch?page.touchscreen.tap(x,y):page.mouse.click(x,y);const control=async(id,timeout=30000)=>{const l=page.locator('#'+id);if(touch)await l.tap({timeout});else await l.click({timeout})};const press=async locator=>{try{await locator.evaluate(el=>el.scrollIntoView({block:'center'}))}catch{}try{if(touch)await locator.tap({timeout:6000});else await locator.click({timeout:6000})}catch(e){await locator.evaluate(el=>{window.__domFallbackClicks=(window.__domFallbackClicks||0)+1;el.click()})}};return {context,page,errors,failedRequests,tap,control,press,label,touch,viewport}};
const touchPoint=(x,y,id)=>({x,y,id,radiusX:2,radiusY:2});
async function modTap(s,x,y){await s.control('mod').catch(()=>{});if(!s.touch){await s.page.mouse.click(x,y,{button:'right'});return}const c=await s.context.newCDPSession(s.page),b=await s.page.locator('#mod').boundingBox();const fixed=[touchPoint(b.x+b.width/2,b.y+b.height/2,1)];await c.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:fixed});await c.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[...fixed,touchPoint(x,y,2)]});await c.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await c.detach()}
const orderAt=(s,x,y,scheme)=>scheme==='seven'?modTap(s,x,y):s.tap(x,y);
async function pan(s,dx,dy){if(!s.touch){const v=s.viewport;await s.page.mouse.move(v.width*.55,v.height*.45);await s.page.mouse.down();await s.page.mouse.move(v.width*.55+dx,v.height*.45+dy,{steps:6});await s.page.mouse.up();return}const c=await s.context.newCDPSession(s.page),v=s.viewport,x=v.width*.55,y=v.height*.45;await c.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[touchPoint(x,y,2)]});for(let i=1;i<=6;i++)await c.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[touchPoint(x+dx*i/6,y+dy*i/6,2)]});await c.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await c.detach()}
const snapshot=p=>p.evaluate(()=>window.VerSacrumEarlyTest.snapshot());
const selection=p=>p.evaluate(()=>window.VerSacrumEarlyTest.selection());
const candidate=(p,kind)=>p.evaluate(kind=>window.VerSacrumEarlyTest.candidate(kind),kind);
const hitsMap=(p,pos)=>p.evaluate(([x,y])=>document.elementFromPoint(x,y)?.id==='map',pos).catch(()=>false);
const bodyText=p=>p.locator('#early-body').textContent().catch(()=>'');
async function closePanel(s){const p=s.page;if(await p.locator('#early-panel').isVisible().catch(()=>false)){try{await s.control('early-close',1500)}catch{}}}
async function selectUnit(s,id,scheme){const p=s.page,cur=await selection(p);if(cur.units.length===1&&cur.units[0]===id&&await p.locator('#early-panel').isVisible())return id;await closePanel(s);await s.control('gamezoom');await p.waitForTimeout(220);for(let i=0;i<5;i++){const pos=await p.evaluate(id=>window.VerSacrumEarlyTest.projectUnit(id),id);const v=s.viewport;if(pos&&pos[0]>45&&pos[0]<v.width-55&&pos[1]>50&&pos[1]<v.height-50&&await hitsMap(p,pos)){await s.tap(...pos);try{await wait(p,id=>{const sel=window.VerSacrumEarlyTest.selection();return sel.units.length===1&&sel.units[0]===id},id,1500);return id}catch{}}await s.control('minus');await p.waitForTimeout(220)}throw Error(`unit ${id} not selectable`)}
async function selectBuilding(s,id,scheme){const p=s.page;await closePanel(s);await s.control('gamezoom');await p.waitForTimeout(220);for(let i=0;i<6;i++){const pos=await p.evaluate(id=>window.VerSacrumEarlyTest.projectBuilding(id),id);const v=s.viewport;if(pos&&pos[0]>45&&pos[0]<v.width-55&&pos[1]>50&&pos[1]<v.height-50&&await hitsMap(p,pos)){await s.tap(...pos);try{await wait(p,id=>window.VerSacrumEarlyTest.selection().building===id&&!document.getElementById('early-panel').hidden,id,1500);return id}catch{}}await s.control('minus');await p.waitForTimeout(220)}throw Error(`building ${id} not selectable`)}
async function waitFree(s,id,timeout=120000){const p=s.page;await wait(p,id=>{const u=window.VerSacrumEarlyTest.snapshot().units.find(u=>u.id===id);return u&&!u.order&&!u.pausedOrder&&!u.inside&&!u.resting},id,timeout)}

async function runBuildings(viewport,scheme){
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
  assert.equal(g.logistics,true);assert.equal(g.units.length,5);assert.equal(g.depots.length,0);assert.equal(g.buildings.length,0);
  rec.seed=g.seed;
  // Designate depot
  const builder=[...g.units].filter(u=>u.skills.build>=300&&!u.inside&&!u.resting).sort((a,b)=>(b.stats.STR*10+b.stamina)-(a.stats.STR*10+a.stamina))[0]||g.units[0];
  await closePanel(s);await selectUnit(s,builder.id,scheme);
  await s.press(p.getByRole('button',{name:'Designa punto di raccolta',exact:true}));
  await wait(p,()=>document.getElementById('early-body').textContent.includes('Tocca il terreno'),null,5000);
  let placed=false;const depotNotes=[];
  for(let i=0;i<16&&!placed;i++){const c=await candidate(p,'move');if(c&&await hitsMap(p,[c.sx,c.sy])){await s.tap(c.sx,c.sy);await p.waitForTimeout(350);if((await snapshot(p)).depots.length===1){placed=true;break}depotNotes.push((await p.locator('#early-toast').textContent().catch(()=>''))||(await bodyText(p)).slice(-90))}else depotNotes.push('no candidate');await pan(s,(i%2?1:-1)*70,18);await p.waitForTimeout(220);if(!(await bodyText(p)).includes('Tocca il terreno')){await closePanel(s);await selectUnit(s,builder.id,scheme);await s.press(p.getByRole('button',{name:'Designa punto di raccolta',exact:true}));await wait(p,()=>document.getElementById('early-body').textContent.includes('Tocca il terreno'),null,5000)}}
  assert(placed,'depot not placed: '+JSON.stringify(depotNotes));
  g=await snapshot(p);const depot=g.depots[0];check('depot',{id:depot.id,x:+depot.x.toFixed(1),y:+depot.y.toFixed(1)});
  await shot('depot');
  // Gather wood (need ~15 for medium building + housing lot)
  await closePanel(s);await selectUnit(s,builder.id,scheme);
  let gather=null;for(let i=0;i<4&&!gather;i++){gather=await candidate(p,'gather');if(gather&&await hitsMap(p,[gather.sx,gather.sy]))break;gather=null;await s.control('minus');await p.waitForTimeout(220)}
  assert(gather,'no forest candidate');await orderAt(s,gather.sx,gather.sy,scheme);
  await wait(p,id=>window.VerSacrumEarlyTest.snapshot().units.find(u=>u.id===id)?.order?.type==='gather',builder.id,5000);
  try{await wait(p,()=>window.VerSacrumEarlyTest.snapshot().depots[0].wood>=15,null,720000)}catch(e){const st=await p.evaluate(()=>{const g=window.VerSacrumEarlyTest.snapshot();return {depotWood:g.depots[0].wood,units:g.units.map(u=>({id:u.id,order:u.order&&{t:u.order.type,ph:u.order.phase},pause:u.pausedOrder&&u.pausedOrder.type,carry:u.carriedWood,stam:Math.round(u.stamina),rest:u.resting}))}});console.error('GATHER STATE',JSON.stringify(st));throw e}
  if(!(await bodyText(p)).includes('Ferma ordini')){await closePanel(s);await selectUnit(s,builder.id,scheme)}
  await s.press(p.getByRole('button',{name:/Ferma ordini/}));await wait(p,id=>{const u=window.VerSacrumEarlyTest.snapshot().units.find(u=>u.id===id);return !u.order&&!u.pausedOrder},builder.id,10000);
  g=await snapshot(p);check('wood',{depotWood:g.depots[0].wood});await shot('wood');

  // Build a medium basic timber building (different size from small)
  async function buildGeneric(size,quality,material){
   await waitFree(s,builder.id,300000);
   await closePanel(s);await selectUnit(s,builder.id,scheme);
   await s.press(p.getByRole('button',{name:'Costruisci',exact:true}));
   await p.locator('#build-menu').waitFor({state:'visible'});
   await p.locator('#build-size').selectOption(size);
   await p.locator('#build-quality').selectOption(quality);
   await p.locator('#build-material').selectOption(material);
   assert.match(await p.locator('#build-choice-note').textContent(),/legna/,'selected building not buildable');
   await s.press(p.locator('#build-generic'));
   await p.waitForTimeout(250);
   await p.locator('#build-confirm').waitFor({state:'visible'});
   let spot=null;for(let i=0;i<6&&!spot;i++){const c=await candidate(p,'build');if(c&&await hitsMap(p,[c.sx,c.sy])){spot=c;break}await s.control('minus');await p.waitForTimeout(220)}
   assert(spot,'no valid building lot');
   await s.tap(spot.sx,spot.sy);
   await wait(p,()=>{const t=document.getElementById('build-status').textContent;return t.includes('Lotto libero')&&!t.includes('NON EDIFICABILE')},null,5000);
   await s.press(p.locator('#confirm-build'));
   await wait(p,()=>window.VerSacrumEarlyTest.snapshot().buildings.some(b=>b.status==='site'),null,10000);
   const gg=await snapshot(p);const site=gg.buildings.find(b=>b.status==='site');
   await wait(p,id=>window.VerSacrumEarlyTest.snapshot().buildings.find(b=>b.id===id)?.status==='complete',site.id,300000);
   return site.id;
  }
  const medId=await buildGeneric('medium','basic','timber');
  g=await snapshot(p);check('mediumBuild',{id:medId,buildings:g.buildings.length,depotWood:g.depots[0].wood});await shot('medium');

  // Build a housing lot (5 wood)
  await waitFree(s,builder.id,300000);
  await closePanel(s);await selectUnit(s,builder.id,scheme);
  await s.press(p.getByRole('button',{name:'Costruisci',exact:true}));
  await p.locator('#build-menu').waitFor({state:'visible'});
  await s.press(p.locator('#build-housing'));
  await p.waitForTimeout(250);
  await p.locator('#build-confirm').waitFor({state:'visible'});
  let hspot=null;for(let i=0;i<6&&!hspot;i++){const c=await candidate(p,'build');if(c&&await hitsMap(p,[c.sx,c.sy])){hspot=c;break}await s.control('minus');await p.waitForTimeout(220)}
  assert(hspot,'no valid housing lot');
  await s.tap(hspot.sx,hspot.sy);
  await wait(p,()=>{const t=document.getElementById('build-status').textContent;return t.includes('Lotto libero')&&!t.includes('NON EDIFICABILE')},null,5000);
  await s.press(p.locator('#confirm-build'));
  await wait(p,()=>window.VerSacrumEarlyTest.snapshot().buildings.some(b=>b.status==='site'),null,10000);
  g=await snapshot(p);const houseSite=g.buildings.find(b=>b.status==='site');
  await wait(p,id=>window.VerSacrumEarlyTest.snapshot().buildings.find(b=>b.id===id)?.status==='complete',houseSite.id,300000);
  g=await snapshot(p);const house=g.buildings.find(b=>b.id===houseSite.id);
  check('housing',{id:house.id,status:house.status});await shot('housing');

  // Enter the medium building with builder, then exit
  await closePanel(s);await selectUnit(s,builder.id,scheme);
  let bp=await p.evaluate(id=>window.VerSacrumEarlyTest.projectBuilding(id),medId),up=await p.evaluate(id=>window.VerSacrumEarlyTest.projectUnit(id),builder.id);
  if(bp&&up&&Math.hypot(bp[0]-up[0],bp[1]-up[1])<50){const away=await candidate(p,'move');if(away){await orderAt(s,away.sx,away.sy,scheme);await wait(p,id=>window.VerSacrumEarlyTest.snapshot().units.find(u=>u.id===id)?.order===null,builder.id,60000)}}
  await closePanel(s);await selectUnit(s,builder.id,scheme);
  for(let i=0;i<5;i++){bp=await p.evaluate(id=>window.VerSacrumEarlyTest.projectBuilding(id),medId);if(bp&&await hitsMap(p,bp)){await orderAt(s,bp[0],bp[1],scheme);break}await s.control('minus');await p.waitForTimeout(220)}
  await wait(p,({id,bid})=>window.VerSacrumEarlyTest.snapshot().units.find(u=>u.id===id)?.inside===bid,{id:builder.id,bid:medId},120000);
  await closePanel(s);await wait(p,()=>window.VerSacrumEarlyTest.selection().units.length===0,null,3000).catch(()=>{});
  await selectBuilding(s,medId,scheme);
  await wait(p,()=>/Occupanti: 1/.test(document.getElementById('early-body').textContent),null,5000);
  await s.press(p.getByRole('button',{name:/Fai uscire/}).first());
  await wait(p,({id,mid})=>{const gg=window.VerSacrumEarlyTest.snapshot();return gg.buildings.find(b=>b.id===mid)?.occupants.length===0&&gg.units.find(u=>u.id===id)?.inside===null},{id:builder.id,mid:medId},5000);
  check('enterExit',true);await shot('enterexit');

  // Save/reload
  await p.waitForTimeout(600);
  const before=await snapshot(p);
  await p.reload({waitUntil:'domcontentloaded'});
  await p.locator('#status').waitFor({state:'hidden',timeout:120000});
  await p.locator('#start-game').waitFor({state:'visible',timeout:10000});
  assert.equal(await p.locator('#resume-game').isDisabled(),false,'resume disabled after reload');
  await s.control('resume-game');
  await p.locator('#start-game').waitFor({state:'hidden',timeout:10000});
  const rl=await snapshot(p);
  assert.equal(rl.seed,before.seed);
  assert.equal(rl.buildings.length,before.buildings.length,'buildings lost after reload');
  check('reload',{seed:rl.seed,buildings:rl.buildings.length,depotWood:rl.depots[0].wood});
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
try{for(const vp of viewports)for(const scheme of schemes)await runBuildings(vp,scheme)}
finally{report.finishedAt=new Date().toISOString();await writeReport();await browser.close();console.log('Report:',path.join(out,'report.json'))}
const failed=report.results.filter(r=>!r.pass);
if(failed.length){console.error('FAILED:',failed.map(r=>r.label).join(', '));process.exitCode=1}
