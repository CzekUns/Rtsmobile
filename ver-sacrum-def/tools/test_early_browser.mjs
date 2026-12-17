// Early Game 0.43 browser verification adapted from the historical early-game-p1-p6 test.
// Run from ver-sacrum-def/ with Playwright + three installed locally and the real static geography served.
// No test-generated terrain, no legacy baseline, no gameplay mutation from the test.
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import fs from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const here=path.dirname(fileURLToPath(import.meta.url));
const rootDir=path.resolve(here,'..');
const next=process.env.EARLY_URL||'http://127.0.0.1:8000/ver-sacrum-def/early-preview.html?earlyTest=1';
const out=process.env.BROWSER_ARTIFACTS||path.join(rootDir,'tools','evidence','0.43-m1');
const threeDir=process.env.THREE_BUILD_DIR||path.join(rootDir,'node_modules','three','build');
const schemes=process.env.EARLY_SCHEMES?process.env.EARLY_SCHEMES.split(','):['seven','legacy'];
const requestedViewports=process.env.EARLY_VIEWPORTS?process.env.EARLY_VIEWPORTS.split(','):['desktop','touch'];
const viewports=[
 {name:'desktop',width:1280,height:720,touch:false},
 {name:'touch',width:873,height:393,touch:true}
].filter(v=>requestedViewports.includes(v.name));
await fs.mkdir(out,{recursive:true});

const headless=process.env.BROWSER_HEADLESS?process.env.BROWSER_HEADLESS==='true':!!process.env.CI;
const browser=await chromium.launch({headless,args:headless?['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--no-sandbox']:['--no-sandbox','--ignore-gpu-blocklist','--enable-gpu-rasterization']});
const launchMode=headless?'headless-swiftshader':'headed-hardware-gpu';
const report={url:next,startedAt:new Date().toISOString(),schemes,viewports,results:[],browser:await browser.version(),launchMode};
const writeReport=async()=>{await fs.writeFile(path.join(out,'report.json'),JSON.stringify(report,null,2))};
// Playwright's waitForFunction is unreliable in this headless SwiftShader context; poll explicitly.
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
 // Use the same pinned Three.js distribution as production, without requiring the CDN to answer.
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
 const control=async id=>{const l=page.locator('#'+id);if(touch)await l.tap();else await l.click()};
 const press=async locator=>{if(touch)await locator.tap();else await locator.click()};
 return {context,page,errors,failedRequests,tap,control,press,label,touch,viewport};
}
const touchPoint=(x,y,id)=>({x,y,id,radiusX:2,radiusY:2});
async function drag(s,x0,y0,x1,y1,modified=false){
 if(!s.touch){
  await s.page.mouse.move(x0,y0);await s.page.mouse.down({button:modified?'right':'left'});
  await s.page.mouse.move(x1,y1,{steps:10});await s.page.mouse.up({button:modified?'right':'left'});return;
 }
 const c=await s.context.newCDPSession(s.page);
 let fixed=[];
 if(modified){const b=await s.page.locator('#mod').boundingBox();fixed=[touchPoint(b.x+b.width/2,b.y+b.height/2,1)];await c.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:fixed})}
 await c.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[...fixed,touchPoint(x0,y0,2)]});
 for(let i=1;i<=10;i++)await c.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[...fixed,touchPoint(x0+(x1-x0)*i/10,y0+(y1-y0)*i/10,2)]});
 await c.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await c.detach();
}
async function modTap(s,x,y){
 if(!s.touch){await s.page.mouse.click(x,y,{button:'right'});return}
 const c=await s.context.newCDPSession(s.page),b=await s.page.locator('#mod').boundingBox();
 const fixed=[touchPoint(b.x+b.width/2,b.y+b.height/2,1)];
 await c.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:fixed});
 await c.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[...fixed,touchPoint(x,y,2)]});
 await c.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await c.detach();
}
// Seven Kingdom: MOD/right = order, plain drag = box. Ver Sacrum: plain tap = order, MOD/right drag = box.
const orderAt=(s,x,y,scheme)=>scheme==='seven'?modTap(s,x,y):s.tap(x,y);
const boxDrag=(s,x0,y0,x1,y1,scheme)=>drag(s,x0,y0,x1,y1,scheme==='legacy');
const panDrag=(s,x0,y0,x1,y1,scheme)=>drag(s,x0,y0,x1,y1,scheme==='seven');
async function pinch(s){
 if(!s.touch)return;
 const c=await s.context.newCDPSession(s.page),v=s.page.viewportSize(),x=v.width*.58,y=v.height*.5;
 const points=d=>[touchPoint(x-d,y,1),touchPoint(x+d,y,2)];
 await c.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:points(30)});
 await c.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:points(60)});
 await c.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await c.detach();
}
const snapshot=p=>p.evaluate(()=>window.VerSacrumEarlyTest.snapshot());
const selection=p=>p.evaluate(()=>window.VerSacrumEarlyTest.selection());
const candidate=(p,kind)=>p.evaluate(kind=>window.VerSacrumEarlyTest.candidate(kind),kind);
const pointOk=(pos,v,touch,panelOpen=false)=>{
 if(!pos)return false;const [x,y]=pos;
 if(x<45||x>v.width-55||y<50||y>v.height-50)return false;
 if(panelOpen&&x<335)return false;
 if(touch&&x<70&&y>v.height-150)return false;
 return true;
};
async function bringIntoView(s,projectKind,id,scheme,panelOpen=false){
 const p=s.page,v=s.viewport,project=projectKind==='building'
  ?id=>window.VerSacrumEarlyTest.projectBuilding(id)
  :id=>window.VerSacrumEarlyTest.projectUnit(id);
 const target=[Math.min(v.width-80,v.width*.62),Math.max(70,Math.min(v.height-80,v.height*.5))];
 for(let i=0;i<7;i++){
  const pos=await p.evaluate(project,id);
  if(pointOk(pos,v,s.touch,panelOpen))return pos;
  if(i<3){await s.control('minus');await p.waitForTimeout(250);continue}
  const [cx,cy]=pos||target,dx=Math.max(-180,Math.min(180,target[0]-cx)),dy=Math.max(-120,Math.min(120,target[1]-cy));
  await panDrag(s,v.width*.52,v.height*.52,v.width*.52+dx,v.height*.52+dy,scheme);
  await p.waitForTimeout(250);
 }
 return p.evaluate(project,id);
}
async function chooseBuilder(s,scheme){
 const p=s.page,g=await snapshot(p);
 const eligible=g.units.filter(u=>u.skills.build>=300&&!u.inside&&!u.resting).sort((a,b)=>a.stats.STA-b.stats.STA);
 assert(eligible.length,'No available builder');const u=eligible[0];
 await s.control('gamezoom');await p.waitForTimeout(250);
 const pos=await bringIntoView(s,'unit',u.id,scheme,false);
 await s.tap(...pos);
 await wait(p,id=>window.VerSacrumEarlyTest.selection().units[0]===id,u.id,5000);
 return u.id;
}
async function ensureCandidate(s,kind,label,extraZoom=3){
 const p=s.page;let c=await candidate(p,kind);
 for(let i=0;!c&&i<extraZoom;i++){await s.control('minus');await p.waitForTimeout(250);c=await candidate(p,kind)}
 assert(c,label);return c;
}
async function runEarly(viewport,scheme){
 const label=`${viewport.name}-${viewport.width}x${viewport.height}-${scheme}`;
 const s=await open(viewport,viewport.touch,label),p=s.page;
 const rec={label,viewport:{width:viewport.width,height:viewport.height},touch:viewport.touch,scheme,url:next,startedAt:new Date().toISOString(),screenshots:[],checks:{}};
 const shot=async name=>{const file=path.join(out,label+'-'+name+'.png');await p.screenshot({path:file});rec.screenshots.push(file)};
 const check=(name,value)=>{rec.checks[name]=value};
 const t0=Date.now();
 try{
  // Explicitly select the requested control scheme from the start menu before starting.
  const wanted=scheme==='seven'?'Seven Kingdom':'Ver Sacrum';
  const current=await p.locator('#control-mode').textContent();
  if(!current.includes(wanted))await s.control('control-mode');
  const active=await p.locator('#control-mode').textContent();
  assert.match(active,new RegExp(wanted));check('controlSchemeLabel',active);
  await s.control('new-game');
  await p.locator('#start-game').waitFor({state:'hidden',timeout:120000});
  await p.waitForTimeout(400); // allow one rendered frame so projection uses the centered camera
  let g=await snapshot(p);
  assert.equal(g.units.length,5);assert.equal(g.wood,0);assert.equal(g.buildings.length,0);
  check('seed',g.seed);rec.seed=g.seed;check('initial',{units:g.units.length,wood:g.wood,buildings:g.buildings.length});
  for(const u of g.units){
   assert.equal(u.hp,u.maxHp);assert.equal(u.maxHp,Math.max(1,u.stats.STR+u.stats.STA));
   assert(u.stamina<=u.stats.STA);assert(u.stamina>0);
  }
  const initialStats=new Map(g.units.map(u=>[u.id,{hp:u.hp,stamina:u.stamina,STA:u.stats.STA,woodSkill:u.skills.wood,buildSkill:u.skills.build}]));
  if(rec.gpuRenderer===undefined)rec.gpuRenderer=await p.evaluate(()=>{const c=document.createElement('canvas'),gl=c.getContext('webgl2')||c.getContext('webgl'),e=gl?.getExtension('WEBGL_debug_renderer_info');return e?gl.getParameter(e.UNMASKED_RENDERER_WEBGL):'unknown'});
  // Select one villager and check the contextual sheet.
  const first=g.units[0],p0=await p.evaluate(id=>window.VerSacrumEarlyTest.projectUnit(id),first.id);
  assert(pointOk(p0,viewport,s.touch,false),'first unit not visible');
  await s.tap(...p0);await p.locator('#early-panel').waitFor({state:'visible'});
  const panelText=await p.locator('#early-body').textContent();
  assert.match(panelText,/Total Level/);assert.match(panelText,/Costruzione/);assert.match(panelText,/Stamina/);
  check('panelChecked',true);
  await s.control('early-close');
  assert.equal(await p.locator('#early-panel').isVisible(),false);
  await shot('start');

  // Navigation: scheme-appropriate pan, joystick (both schemes), minimap zoom independence, pinch on touch.
  const view0=await p.evaluate(()=>window.VerSacrumEarlyTest.view());
  await panDrag(s,viewport.width*.55,viewport.height*.48,viewport.width*.65,viewport.height*.55,scheme);
  await p.waitForTimeout(300);
  const view1=await p.evaluate(()=>window.VerSacrumEarlyTest.view());
  assert(view0.x!==view1.x||view0.y!==view1.y,'pan did not move view');
  const stick=await p.locator('#joystick').boundingBox();assert(stick);
  const js0=await p.evaluate(()=>window.VerSacrumEarlyTest.view());
  await p.mouse.move(stick.x+stick.width*.8,stick.y+stick.height*.5);await p.mouse.down();await p.waitForTimeout(300);await p.mouse.up();
  const js1=await p.evaluate(()=>window.VerSacrumEarlyTest.view());
  assert(js0.x!==js1.x||js0.y!==js1.y,'joystick did not move view');
  await p.waitForTimeout(200);const js2=await p.evaluate(()=>window.VerSacrumEarlyTest.view());
  assert.equal(js2.x,js1.x);assert.equal(js2.y,js1.y);
  await s.control('mini-toggle');
  const mz=await p.evaluate(()=>window.VerSacrumEarlyTest.view().zoom);
  await s.control('mini-plus');
  assert.match(await p.locator('#mini-level').textContent(),/^1\.5[×x]$/);
  assert.equal(await p.evaluate(()=>window.VerSacrumEarlyTest.view().zoom),mz);
  await s.control('mini-toggle');
  check('navigation',{pan:true,joystick:true,minimapIndependent:true});
  await s.control('gamezoom');await p.waitForTimeout(200);

  // Group selection, group movement, no overlap and no teleportation.
  let points=await p.evaluate(()=>window.VerSacrumEarlyTest.snapshot().units.map(u=>window.VerSacrumEarlyTest.projectUnit(u.id)));
  for(let i=0;i<2&&points.some(pt=>!pt||pt[0]<40||pt[0]>viewport.width-70||pt[1]<45||pt[1]>viewport.height-45);i++){
   await s.control('minus');await p.waitForTimeout(200);
   points=await p.evaluate(()=>window.VerSacrumEarlyTest.snapshot().units.map(u=>window.VerSacrumEarlyTest.projectUnit(u.id)));
  }
  assert(points.every(pt=>pt&&pt[0]>25&&pt[0]<viewport.width-60&&pt[1]>35&&pt[1]<viewport.height-35),'units not on screen for group box');
  const xs=points.map(a=>a[0]),ys=points.map(a=>a[1]);
  await boxDrag(s,Math.min(...xs)-14,Math.min(...ys)-14,Math.max(...xs)+14,Math.max(...ys)+14,scheme);
  await wait(p,()=>window.VerSacrumEarlyTest.selection().units.length>=2,null,5000);
  const group=(await selection(p)).units;
  const beforeMove=await snapshot(p),groupBefore=beforeMove.units.filter(u=>group.includes(u.id));
  const move=await candidate(p,'move');assert(move,'No reachable visible movement target');
  await p.evaluate(()=>{window.__moveSamples=[];window.__moveSampling=true;const tick=()=>{if(!window.__moveSampling)return;const g=window.VerSacrumEarlyTest.snapshot();window.__moveSamples.push({t:performance.now(),u:g.units.map(u=>[u.id,u.x,u.y])});requestAnimationFrame(tick)};requestAnimationFrame(tick)});
  await orderAt(s,move.sx,move.sy,scheme);
  await wait(p,ids=>window.VerSacrumEarlyTest.snapshot().units.some(u=>ids.includes(u.id)&&u.order?.type==='move'),group,5000);
  await wait(p,ids=>window.VerSacrumEarlyTest.snapshot().units.filter(u=>ids.includes(u.id)).every(u=>!u.order),group,120000);
  const samples=await p.evaluate(()=>{window.__moveSampling=false;return window.__moveSamples});
  const afterMove=await snapshot(p),groupAfter=afterMove.units.filter(u=>group.includes(u.id));
  let maxSpeed=0,maxStep=0,minSpacingDuring=Infinity;const byIdSamples=new Map();
  for(const sample of samples){
   for(const [id,x,y] of sample.u){let arr=byIdSamples.get(id);if(!arr){arr=[];byIdSamples.set(id,arr)}arr.push({t:sample.t,x,y})}
   const snapGroup=sample.u.filter(([id])=>group.includes(id));
   for(let i=0;i<snapGroup.length;i++)for(let j=i+1;j<snapGroup.length;j++)minSpacingDuring=Math.min(minSpacingDuring,Math.hypot(snapGroup[i][1]-snapGroup[j][1],snapGroup[i][2]-snapGroup[j][2]));
  }
  for(const id of group){const arr=byIdSamples.get(id)||[];
   for(let i=1;i<arr.length;i++){const d=Math.hypot(arr[i].x-arr[i-1].x,arr[i].y-arr[i-1].y);maxStep=Math.max(maxStep,d)}
   // Movement is applied in 20 Hz simulation ticks, so compare samples at least 500 ms apart.
   for(let i=0;i<arr.length;i++)for(let j=i+1;j<arr.length;j++){
    const dt=(arr[j].t-arr[i].t)/1000;if(dt<.5)continue;
    maxSpeed=Math.max(maxSpeed,Math.hypot(arr[j].x-arr[i].x,arr[j].y-arr[i].y)/dt);
   }
  }
  assert(samples.length>1,'no movement samples');assert(maxStep<=.6,`single-frame jump too large / teleport: ${maxStep}`);assert(maxSpeed<=1.6*1.35+.2,`movement speed too high / teleport: ${maxSpeed}`);
  assert(minSpacingDuring>=.95,`bodies overlapped during group movement: ${minSpacingDuring}`);
  let moved=0,minSpacing=Infinity;
  const originalIds=[...new Set(group)];
  for(let i=0;i<groupAfter.length;i++){
   const a=groupAfter[i],b0=groupBefore.find(u=>u.id===a.id);
   if(Math.hypot(a.x-b0.x,a.y-b0.y)>.1)moved++;
   for(let j=i+1;j<groupAfter.length;j++){const b=groupAfter[j];minSpacing=Math.min(minSpacing,Math.hypot(a.x-b.x,a.y-b.y))}
   const init=initialStats.get(a.id);
   assert(a.hp===init.hp,'HP changed while walking');assert(Math.abs(a.stamina-init.stamina)<.05,'stamina drained while walking');
  }
  assert(moved>0,'group did not move');
  assert(minSpacing>=.99,`group overlap after movement: ${minSpacing}`);
  check('groupMovement',{selected:group.length,moved,maxSpeed:+maxSpeed.toFixed(3),maxStep:+maxStep.toFixed(3),minSpacingDuring:+minSpacingDuring.toFixed(3),minSpacing:+minSpacing.toFixed(3),uniquePositions:new Set(groupAfter.map(u=>u.x.toFixed(2)+':'+u.y.toFixed(2))).size});
  await s.control('early-close');
  if(s.touch){
   const z=await p.evaluate(()=>window.VerSacrumEarlyTest.view().zoom);
   await pinch(s);await p.waitForTimeout(200);
   assert((await p.evaluate(()=>window.VerSacrumEarlyTest.view().zoom))>=z,'pinch did not zoom');
   assert.equal((await selection(p)).units.length,0,'pinch selected or ordered');
   check('pinch',true);
  }

  // Harvest wood once with a visible reachable forest.
  const builderId=await chooseBuilder(s,scheme),builderInit=initialStats.get(builderId);
  for(let i=0;i<3;i++){await s.control('minus');await p.waitForTimeout(200)}
  const gather=await ensureCandidate(s,'gather','No reachable forest in view',3);
  await orderAt(s,gather.sx,gather.sy,scheme);
  await wait(p,()=>window.VerSacrumEarlyTest.snapshot().wood>=5,null,120000);
  g=await snapshot(p);
  assert.equal(g.wood,5,'wood credited more than once');assert.equal(g.units.find(u=>u.id===builderId).order,null);
  await p.waitForTimeout(600);assert.equal((await snapshot(p)).wood,5,'wood changed after gather completed');
  let bu=g.units.find(u=>u.id===builderId);
  assert.equal(bu.hp,builderInit.hp,'HP changed during gather');
  assert(Math.abs((builderInit.stamina-bu.stamina)-4)<.7,`work stamina drain unexpected: ${builderInit.stamina}->${bu.stamina}`);
  assert.equal(bu.skills.wood-builderInit.woodSkill,25,'wood skill gain unexpected');
  check('gather',{wood:g.wood,staminaBefore:+builderInit.stamina.toFixed(2),staminaAfter:+bu.stamina.toFixed(2),woodSkillGain:bu.skills.wood-builderInit.woodSkill});
  await shot('wood');

  // Open build chooser, validate an invalid lot (blocked), then place on a valid lot.
  await s.control('gamezoom');for(let i=0;i<2;i++){await s.control('minus');await p.waitForTimeout(200)}
  await p.waitForTimeout(200);
  await s.press(p.getByRole('button',{name:'Costruisci',exact:true}));
  await p.locator('#build-menu').waitFor({state:'visible'});
  await p.locator('#build-size').selectOption('small');await p.locator('#build-quality').selectOption('basic');await p.locator('#build-material').selectOption('timber');
  await s.control('build-generic');await p.waitForTimeout(250);
  await p.locator('#build-confirm').waitFor({state:'visible'});
  const bad=await ensureCandidate(s,'badLot','No invalid lot candidate visible',2);
  await s.tap(bad.sx,bad.sy);
  await wait(p,()=>document.getElementById('build-status').textContent.includes('NON EDIFICABILE'),null,5000);
  const badStatus=await p.locator('#build-status').textContent();
  await shot('invalid-lot');
  await s.press(p.locator('#confirm-build'));
  await p.waitForTimeout(250);
  assert.equal((await snapshot(p)).buildings.length,0,'invalid lot created a site');assert.equal((await snapshot(p)).wood,5,'wood spent on invalid lot');
  const good=await ensureCandidate(s,'build','No reachable valid lot visible',3);
  await s.tap(good.sx,good.sy);
  await wait(p,()=>{const t=document.getElementById('build-status').textContent;return t.includes('Lotto libero')&&!t.includes('NON EDIFICABILE')},null,5000);
  const goodStatus=await p.locator('#build-status').textContent();
  await s.press(p.locator('#confirm-build'));
  await wait(p,()=>window.VerSacrumEarlyTest.snapshot().buildings[0]?.status==='site',null,10000);
  g=await snapshot(p);
  assert.equal(g.wood,0,'wood not reserved once');assert.equal(await p.locator('#build-menu').isVisible(),false);
  assert(g.buildings[0].builderIds.includes(builderId));
  check('buildPlacement',{invalidStatus:badStatus,validStatus:goodStatus,siteId:g.buildings[0].id,crew:g.buildings[0].builderIds.length});
  await shot('site');
  const buildStart=Date.now();
  await wait(p,()=>window.VerSacrumEarlyTest.snapshot().buildings[0]?.status==='complete',null,180000);
  rec.buildMs=Date.now()-buildStart;
  g=await snapshot(p);const b=g.buildings[0];bu=g.units.find(u=>u.id===builderId);
  assert.equal(b.function,'none');assert.equal(b.managerId,null);assert(b.contributors.includes(builderId));
  assert.equal(bu.hp,builderInit.hp,'HP changed during construction');
  assert(Math.abs((builderInit.stamina-bu.stamina)-19)<.9,`work stamina drain unexpected after gather+build: ${builderInit.stamina}->${bu.stamina}`);
  assert.equal(bu.skills.build-builderInit.buildSkill,25,'build skill gain unexpected');
  check('completion',{buildingId:b.id,ms:rec.buildMs,staminaBefore:+builderInit.stamina.toFixed(2),staminaAfter:+bu.stamina.toFixed(2),buildSkillGain:bu.skills.build-builderInit.buildSkill});
  await shot('complete');

  // Enter, inspect occupants/manager, save/reload, exit.
  // The builder finishes next to the building and can overlap its screen center, stealing the tap.
  // Walk it a few metres away first so the building itself is the unambiguous target.
  for(let i=0;i<3;i++){
   const bp0=await p.evaluate(id=>window.VerSacrumEarlyTest.projectBuilding(id),b.id);
   const up0=await p.evaluate(id=>window.VerSacrumEarlyTest.projectUnit(id),builderId);
   if(!bp0||!up0||Math.hypot(bp0[0]-up0[0],bp0[1]-up0[1])>48)break;
   const away=await candidate(p,'move');
   if(!away)break;
   await orderAt(s,away.sx,away.sy,scheme);
   await wait(p,ids=>window.VerSacrumEarlyTest.snapshot().units.filter(u=>ids.includes(u.id)).every(u=>!u.order),[builderId],30000);
  }
  let bp=await bringIntoView(s,'building',b.id,scheme,true);
  await orderAt(s,bp[0],bp[1],scheme);
  await wait(p,({id,bid})=>window.VerSacrumEarlyTest.snapshot().units.find(u=>u.id===id)?.inside===bid,{id:builderId,bid:b.id},120000);
  await p.waitForTimeout(400);
  if(await p.locator('#early-panel').isVisible())await s.control('early-close');
  await wait(p,()=>window.VerSacrumEarlyTest.selection().units.length===0,null,3000).catch(()=>{});
  bp=await bringIntoView(s,'building',b.id,scheme,false);
  await s.tap(...bp);
  await p.locator('#early-panel').waitFor({state:'visible'});
  await wait(p,()=>/Occupanti: 1/.test(document.getElementById('early-body').textContent),null,5000);
  assert.match(await p.locator('#early-body').textContent(),/Funzione: neutra/);
  const assign=p.getByRole('button',{name:/Assegna gestione/});
  await s.press(assign);
  await wait(p,id=>window.VerSacrumEarlyTest.snapshot().buildings[0]?.managerId===id,builderId,5000);
  assert.equal((await snapshot(p)).buildings[0].occupants.includes(builderId),true);
  check('enter',true);
  await shot('occupied');

  // Save/reload restores building, occupant, manager, wood, skill/state.
  await p.waitForTimeout(300);
  await p.reload({waitUntil:'domcontentloaded'});
  await p.locator('#status').waitFor({state:'hidden',timeout:120000});
  await p.locator('#start-game').waitFor({state:'visible',timeout:10000});
  const resumeDisabled=await p.locator('#resume-game').isDisabled();assert.equal(resumeDisabled,false,'resume disabled after reload');
  await s.control('resume-game');
  await p.locator('#start-game').waitFor({state:'hidden',timeout:10000});
  const reloaded=await snapshot(p);
  assert.equal(reloaded.seed,g.seed);assert.equal(reloaded.wood,0);
  assert.equal(reloaded.buildings.length,1);assert.equal(reloaded.buildings[0].managerId,builderId);
  assert.equal(reloaded.buildings[0].occupants.length,1);assert.equal(reloaded.units.find(u=>u.id===builderId).inside,b.id);
  assert.equal(reloaded.units.find(u=>u.id===builderId).stamina,bu.stamina);
  check('reload',{seed:reloaded.seed,buildings:reloaded.buildings.length,managerId:reloaded.buildings[0].managerId,occupants:reloaded.buildings[0].occupants.length});
  await shot('reloaded');

  // Exit the building and clear management.
  bp=await bringIntoView(s,'building',b.id,scheme,false);
  await s.tap(...bp);
  await p.locator('#early-panel').waitFor({state:'visible'});
  const exitButton=p.getByRole('button',{name:/Fai uscire/});
  await s.press(exitButton);
  await wait(p,id=>{const g=window.VerSacrumEarlyTest.snapshot();const b=g.buildings[0],u=g.units.find(u=>u.id===id);return b.occupants.length===0&&b.managerId===null&&u.inside===null},builderId,5000);
  g=await snapshot(p);
  assert.equal(g.buildings[0].occupants.length,0);assert.equal(g.buildings[0].managerId,null);assert.equal(g.units.find(u=>u.id===builderId).inside,null);
  check('exit',true);
  await shot('exited');

  // Terrain diagnostic and final render/error check (no legacy baseline).
  await s.control('early-close');
  await wait(p,()=>window.VerSacrumEarlyTest.selection().units.length===0,null,3000).catch(()=>{});
  await s.control('inspect');await p.locator('#info').waitFor({state:'visible'});
  await panDrag(s,viewport.width*.55,viewport.height*.48,viewport.width*.65,viewport.height*.55,scheme);
  await p.waitForTimeout(300);
  const terrain=await p.locator('#terrain-result').textContent(),patch=await p.locator('#patch-count').textContent();
  assert(/Percorribile|Bloccato/.test(terrain));assert(/Mappa statica 64 m|Mappa nazionale/.test(patch));
  check('terrain',{terrain,patch});
  await shot('end');
  assert.equal(s.errors.length,0,s.errors.join('\n'));
  const unknownFailures=s.failedRequests.filter(f=>!/favicon\.ico/.test(f.url||''));
  rec.failedRequests=unknownFailures;
  check('errors',s.errors.length);
  rec.pass=true;rec.ms=Date.now()-t0;rec.finishedAt=new Date().toISOString();
  console.log(label,'PASS',JSON.stringify({seed:rec.seed,checks:rec.checks,failedRequests:unknownFailures.length,ms:rec.ms}));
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
