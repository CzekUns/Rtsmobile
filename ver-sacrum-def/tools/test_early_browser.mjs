// Run with Playwright and the real static geography. No test-generated terrain.
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import fs from 'node:fs/promises';
import path from 'node:path';
const base=process.env.BASELINE_URL||'http://127.0.0.1:8001/ver-sacrum-def/gaia.html';
const next=process.env.EARLY_URL||'http://127.0.0.1:8000/ver-sacrum-def/gaia.html?earlyTest=1';
const out=process.env.BROWSER_ARTIFACTS||'/tmp/ver-sacrum-browser';
await fs.mkdir(out,{recursive:true});
const browser=await chromium.launch({headless:true,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--no-sandbox']});
const metrics=[];
const wait=(page,fn,arg,timeout=120000)=>page.waitForFunction(fn,arg,{timeout});
async function open(url,viewport,touch,label){
 const context=await browser.newContext({viewport,hasTouch:touch,isMobile:touch,deviceScaleFactor:1});
 // Use the same pinned Three.js distribution as production, without requiring the CDN to answer.
 await context.route('https://cdn.jsdelivr.net/npm/three@0.170.0/build/**',async route=>{
  const name=new URL(route.request().url()).pathname.split('/').pop();
  if(!/^[a-zA-Z0-9._-]+$/.test(name))return route.abort();
  try{await route.fulfill({path:path.resolve('node_modules/three/build',name),contentType:'text/javascript',headers:{'access-control-allow-origin':'*'}})}catch{await route.abort()}
 });
 const page=await context.newPage(),errors=[];
 page.on('pageerror',e=>errors.push(String(e)));
 page.on('console',m=>{if(m.type()==='error'&&!/Failed to load resource|net::ERR_/.test(m.text()))errors.push(m.text())});
 page.on('dialog',d=>d.accept());
 await page.goto(url,{waitUntil:'domcontentloaded'});await page.locator('#status').waitFor({state:'hidden',timeout:120000});
 const tap=(x,y)=>touch?page.touchscreen.tap(x,y):page.mouse.click(x,y);
 const control=async id=>{const l=page.locator('#'+id);if(touch)await l.tap();else await l.click()};
 return {context,page,errors,tap,control,label,touch};
}
async function drag(s,x0,y0,x1,y1,modified=false){
 if(!s.touch){
  await s.page.mouse.move(x0,y0);await s.page.mouse.down({button:modified?'right':'left'});
  await s.page.mouse.move(x1,y1,{steps:10});await s.page.mouse.up({button:modified?'right':'left'});return;
 }
 const c=await s.context.newCDPSession(s.page),touch=(x,y,id)=>({x,y,id,radiusX:2,radiusY:2});
 let fixed=[];
 if(modified){const b=await s.page.locator('#mod').boundingBox();fixed=[touch(b.x+b.width/2,b.y+b.height/2,1)];await c.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:fixed})}
 await c.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[...fixed,touch(x0,y0,2)]});
 for(let i=1;i<=10;i++)await c.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[...fixed,touch(x0+(x1-x0)*i/10,y0+(y1-y0)*i/10,2)]});
 await c.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await c.detach();
}
async function pinch(s){
 if(!s.touch)return;
 const c=await s.context.newCDPSession(s.page),v=s.page.viewportSize(),x=v.width*.58,y=v.height*.50;
 const points=d=>[{x:x-d,y,id:1},{x:x+d,y,id:2}];
 await c.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:points(30)});
 await c.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:points(60)});
 await c.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await c.detach();
}
async function baseline(viewport,touch){
 const s=await open(base,viewport,touch,'baseline-'+viewport.width),p=s.page;
 try{
  await s.control('reset');await p.waitForTimeout(400);await s.control('forest');await s.control('gamezoom');
  await p.waitForTimeout(1500);
  await s.control('inspect');await drag(s,viewport.width*.55,viewport.height*.48,viewport.width*.65,viewport.height*.55);
  await p.waitForTimeout(250);metrics.push({label:s.label,observed:await p.locator('#patch-count').textContent()});
  await s.control('grid');await p.locator('#build-size').selectOption('small');await p.locator('#build-quality').selectOption('basic');await p.locator('#build-material').selectOption('timber');await s.control('build-generic');
  let status='',placed=false;
  for(let y=viewport.height*.3;y<viewport.height*.8&&!placed;y+=24)for(let x=viewport.width*.5;x<viewport.width*.8&&!placed;x+=24){
   await s.tap(x,y);await p.waitForTimeout(100);status=await p.locator('#build-status').textContent();
   if(status.includes('Lotto libero')){await s.control('confirm-build');placed=(await p.locator('#build-status').textContent()).includes('completata')}
  }
  assert(status.includes('NON EDIFICABILE')||status.includes('Lotto libero')||placed,'baseline ghost/validation not observed');
  console.log(s.label,JSON.stringify({ghost:true,placement:placed?'complete':'no valid visible lot',status,errors:s.errors}));
  await p.screenshot({path:path.join(out,s.label+'.png')});
  assert.equal(s.errors.length,0,s.errors.join('\n'));
 }finally{await s.context.close()}
}
const snapshot=p=>p.evaluate(()=>window.VerSacrumEarlyTest.snapshot());
const selection=p=>p.evaluate(()=>window.VerSacrumEarlyTest.selection());
const candidate=(p,kind)=>p.evaluate(kind=>window.VerSacrumEarlyTest.candidate(kind),kind);
async function chooseBuilder(s){
 const p=s.page;let g=await snapshot(p);const u=g.units.find(u=>u.skills.build>=300&&!u.inside);assert(u);
 await s.control('gamezoom');await p.waitForTimeout(200);
 let pos=await p.evaluate(id=>window.VerSacrumEarlyTest.projectUnit(id),u.id);
 const v=p.viewportSize();
 if(!pos||pos[0]<20||pos[0]>v.width-60||pos[1]<20||pos[1]>v.height-20){await s.control('minus');await s.control('minus');await p.waitForTimeout(200);pos=await p.evaluate(id=>window.VerSacrumEarlyTest.projectUnit(id),u.id)}
 assert(pos,'builder projection');
 await s.tap(...pos);
 await wait(p,id=>window.VerSacrumEarlyTest.selection().units[0]===id,u.id,5000);
 return u.id;
}
async function early(viewport,touch){
 const s=await open(next,viewport,touch,'early-'+viewport.width),p=s.page;
 try{
  await s.control('new-game');await p.locator('#start-game').waitFor({state:'hidden',timeout:120000});
  let g=await snapshot(p);assert.equal(g.units.length,5);assert.equal(g.wood,0);assert.equal(g.buildings.length,0);
  const first=g.units[0],pos=await p.evaluate(id=>window.VerSacrumEarlyTest.projectUnit(id),first.id);
  await s.tap(...pos);await p.locator('#early-panel').waitFor({state:'visible'});assert.match(await p.locator('#early-body').textContent(),/Total Level.*Costruzione/);
  await s.control('early-close');assert.equal(await p.locator('#early-panel').isVisible(),false);
  // New default navigation before legacy regression: right drag pans, joystick stops on release, minimap zoom independent.
  const initialView=await p.evaluate(()=>window.VerSacrumEarlyTest.view());
  await drag(s,viewport.width*.55,viewport.height*.48,viewport.width*.65,viewport.height*.55,true);
  await p.waitForTimeout(300);const movedView=await p.evaluate(()=>window.VerSacrumEarlyTest.view());assert(initialView.x!==movedView.x||initialView.y!==movedView.y);
  const stick=await p.locator('#joystick').boundingBox();assert(stick);const joystickStart=await p.evaluate(()=>window.VerSacrumEarlyTest.view());
  await p.mouse.move(stick.x+stick.width*.8,stick.y+stick.height*.5);await p.mouse.down();await p.waitForTimeout(300);await p.mouse.up();
  const joystickEnd=await p.evaluate(()=>window.VerSacrumEarlyTest.view());assert(joystickStart.x!==joystickEnd.x||joystickStart.y!==joystickEnd.y);
  await p.waitForTimeout(200);const stopped=await p.evaluate(()=>window.VerSacrumEarlyTest.view());assert.equal(stopped.x,joystickEnd.x);assert.equal(stopped.y,joystickEnd.y);
  await s.control('mini-toggle');const z=await p.evaluate(()=>window.VerSacrumEarlyTest.view().zoom);await s.control('mini-plus');assert.equal(await p.locator('#mini-level').textContent(),'1.5×');assert.equal(await p.evaluate(()=>window.VerSacrumEarlyTest.view().zoom),z);await s.control('mini-toggle');
  await s.control('gamezoom');await p.waitForTimeout(150);
  // Keep the existing gameplay regression using its original gestures.
  await s.control('game-menu');await s.control('control-mode');await s.control('resume-game');
  let points=await p.evaluate(()=>window.VerSacrumEarlyTest.snapshot().units.map(u=>window.VerSacrumEarlyTest.projectUnit(u.id)));
  if(points.some(([x,y])=>x<25||x>viewport.width-75||y<30||y>viewport.height-30)){await s.control('minus');await p.waitForTimeout(200);points=await p.evaluate(()=>window.VerSacrumEarlyTest.snapshot().units.map(u=>window.VerSacrumEarlyTest.projectUnit(u.id)))}
  const xs=points.map(a=>a[0]),ys=points.map(a=>a[1]);
  await drag(s,Math.min(...xs)-12,Math.min(...ys)-12,Math.max(...xs)+12,Math.max(...ys)+12,true);
  await wait(p,()=>window.VerSacrumEarlyTest.selection().units.length>=2,null,5000);
  const group=(await selection(p)).units;const move=await candidate(p,'move');assert(move,'No reachable visible movement target');
  await s.tap(move.sx,move.sy);await wait(p,()=>window.VerSacrumEarlyTest.snapshot().units.some(u=>u.order?.type==='move'),null,5000);
  await wait(p,()=>window.VerSacrumEarlyTest.snapshot().units.every(u=>!u.order),null,120000);
  g=await snapshot(p);assert(new Set(g.units.filter(u=>group.includes(u.id)).map(u=>u.x.toFixed(2)+':'+u.y.toFixed(2))).size===group.length);
  await s.control('early-close');
  if(touch){const z=await p.evaluate(()=>window.VerSacrumEarlyTest.view().zoom);await pinch(s);await p.waitForTimeout(200);assert((await p.evaluate(()=>window.VerSacrumEarlyTest.view().zoom))>=z);assert.equal((await selection(p)).units.length,0)}
  const builderId=await chooseBuilder(s);
  await s.control('minus');await s.control('minus');await s.control('minus');await p.waitForTimeout(250);
  const gather=await candidate(p,'gather');assert(gather,'No reachable forest in view');
  await s.tap(gather.sx,gather.sy);await wait(p,()=>window.VerSacrumEarlyTest.snapshot().wood>=5,null,120000);
  await s.control('gamezoom');await s.control('minus');await s.control('minus');await p.waitForTimeout(250);
  await p.getByRole('button',{name:'Costruisci',exact:true}).click();
  await p.locator('#build-size').selectOption('small');await p.locator('#build-quality').selectOption('basic');await p.locator('#build-material').selectOption('timber');
  await s.control('build-generic');await p.waitForTimeout(250);
  const bad=await candidate(p,'badLot');assert(bad,'No invalid lot visible');await s.tap(bad.sx,bad.sy);
  await wait(p,()=>document.getElementById('build-status').textContent.includes('NON EDIFICABILE'),null,3000);await s.control('confirm-build');assert.equal((await snapshot(p)).buildings.length,0);
  const good=await candidate(p,'build');assert(good,'No reachable valid lot visible');await s.tap(good.sx,good.sy);await s.control('confirm-build');
  await wait(p,()=>window.VerSacrumEarlyTest.snapshot().buildings[0]?.status==='site',null,5000);
  assert.equal((await snapshot(p)).wood,0);assert.equal(await p.locator('#build-menu').isVisible(),false);
  await p.screenshot({path:path.join(out,s.label+'-site.png')});
  await wait(p,()=>window.VerSacrumEarlyTest.snapshot().buildings[0]?.status==='complete',null,120000);
  g=await snapshot(p);const b=g.buildings[0];assert.equal(b.function,'none');
  await s.control('gamezoom');await p.waitForTimeout(200);
  let bp=await p.evaluate(id=>window.VerSacrumEarlyTest.projectBuilding(id),b.id);await s.tap(...bp);
  await wait(p,({id,bid})=>window.VerSacrumEarlyTest.snapshot().units.find(u=>u.id===id).inside===bid,{id:builderId,bid:b.id},120000);
  await p.waitForTimeout(400);await s.tap(...bp);await p.locator('#early-panel').waitFor({state:'visible'});assert.match(await p.locator('#early-body').textContent(),/Occupanti: 1/);
  await p.getByRole('button',{name:/Assegna gestione/}).click();assert.equal((await snapshot(p)).buildings[0].managerId,builderId);
  await p.screenshot({path:path.join(out,s.label+'-occupied.png')});
  await p.reload({waitUntil:'domcontentloaded'});await p.locator('#status').waitFor({state:'hidden',timeout:120000});
  await s.control('resume-game');await p.locator('#start-game').waitFor({state:'hidden'});g=await snapshot(p);
  assert.equal(g.wood,0);assert.equal(g.buildings.length,1);assert.equal(g.buildings[0].managerId,builderId);
  await s.control('minus');await s.control('minus');await p.waitForTimeout(200);
  bp=await p.evaluate(id=>window.VerSacrumEarlyTest.projectBuilding(id),b.id);
  for(let n=0;n<5&&(bp[0]<viewport.width*.4||bp[0]>viewport.width*.8||bp[1]<40||bp[1]>viewport.height-40);n++){
   const x=viewport.width*.55,y=viewport.height*.5;await drag(s,x,y,x+Math.max(-120,Math.min(120,x-bp[0])),y+Math.max(-70,Math.min(70,y-bp[1])));await p.waitForTimeout(200);bp=await p.evaluate(id=>window.VerSacrumEarlyTest.projectBuilding(id),b.id);
  }
  await s.tap(...bp);await p.getByRole('button',{name:/Fai uscire/}).click();g=await snapshot(p);assert.equal(g.buildings[0].occupants.length,0);assert.equal(g.buildings[0].managerId,null);assert.equal(g.units.find(u=>u.id===builderId).inside,null);
  await s.control('early-close');await s.control('inspect');await drag(s,viewport.width*.55,viewport.height*.48,viewport.width*.65,viewport.height*.55);await p.waitForTimeout(250);
  metrics.push({label:s.label,observed:await p.locator('#patch-count').textContent()});
  await p.screenshot({path:path.join(out,s.label+'-end.png')});assert.equal(s.errors.length,0,s.errors.join('\n'));
  console.log(s.label,'PASS UI end-to-end');
 }catch(e){await p.screenshot({path:path.join(out,s.label+'-failure.png')}).catch(()=>{});console.error(s.label,s.errors);throw e}
 finally{await s.context.close()}
}
try{
 for(const [viewport,touch] of [[{width:1280,height:720},false],[{width:873,height:393},true]]){
  await baseline(viewport,touch);await early(viewport,touch);
 }
}finally{console.log('Observed render metrics:',JSON.stringify(metrics));await browser.close()}
