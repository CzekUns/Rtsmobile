/* Ver Sacrum DEF: local geographic data + world-aligned raster painter.
   Classic worker, no DOM, no per-tree entities. */
"use strict";
const REGION=4096, GRID=512, STEP=REGION/GRID, PAD=8, SIZE=GRID+2*PAD, EXT=1e6;
const demCache=new Map(),tiffCache=new Map(),regionCache=new Map();
const WC="https://esa-worldcover.s3.eu-central-1.amazonaws.com/v200/2021/map/ESA_WorldCover_10m_2021_v200_";
let geoLib=null;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
function hash(x,y,s=0){let a=(Math.imul(x|0,374761393)+Math.imul(y|0,668265263)+Math.imul(s|0,1274126177))|0;a=Math.imul(a^(a>>>13),1274126177);return ((a^(a>>>16))>>>0)/4294967296}
function noise(x,y,k,s){let a=Math.floor(x/k),b=Math.floor(y/k),u=x/k-a,v=y/k-b;u=u*u*(3-2*u);v=v*v*(3-2*v);return (hash(a,b,s)*(1-u)+hash(a+1,b,s)*u)*(1-v)+(hash(a,b+1,s)*(1-u)+hash(a+1,b+1,s)*u)*v}
function smooth(a,b,v){let t=clamp((v-a)/(b-a),0,1);return t*t*(3-2*t)}
function inverse(x,y){const R=6371008.8,p0=42*Math.PI/180,l0=12.5*Math.PI/180,r=Math.hypot(x,y),c=r/R;if(r<1e-8)return [12.5,42];return [(l0+Math.atan2(x*Math.sin(c),r*Math.cos(p0)*Math.cos(c)-y*Math.sin(p0)*Math.sin(c)))*180/Math.PI,Math.asin(Math.cos(c)*Math.sin(p0)+y*Math.sin(c)*Math.cos(p0)/r)*180/Math.PI]}
function tag(x,y){return (y>=0?"N":"S")+String(Math.abs(y)).padStart(2,"0")+(x>=0?"E":"W")+String(Math.abs(x)).padStart(3,"0")}
function cache(map,key,loader,max){if(map.has(key)){const p=map.get(key);map.delete(key);map.set(key,p);return p}const p=Promise.resolve().then(loader);map.set(key,p);p.catch(()=>{if(map.get(key)===p)map.delete(key)});while(map.size>max)map.delete(map.keys().next().value);return p}
async function pixels(url){const resp=await fetch(url,{signal:AbortSignal.timeout(25000)});if(!resp.ok)throw Error("HTTP "+resp.status+" "+url);const bmp=await createImageBitmap(await resp.blob(),{colorSpaceConversion:"none"}),c=new OffscreenCanvas(bmp.width,bmp.height),g=c.getContext("2d",{willReadFrequently:true});g.drawImage(bmp,0,0);bmp.close();return {w:c.width,h:c.height,data:g.getImageData(0,0,c.width,c.height).data}}
function wcCode(k){return ({10:25,20:27,30:26,40:12,50:1,60:32,70:34,80:41,90:35,95:35,100:29})[k]||0}
async function demTile(x,y){return cache(demCache,x+":"+y,()=>pixels("https://s3.amazonaws.com/elevation-tiles-prod/terrarium/13/"+x+"/"+y+".png"),24)}
async function tiffTile(x,y){return cache(tiffCache,tag(x,y),async()=>{if(!geoLib){importScripts("./vendor/geotiff.js");geoLib=self.GeoTIFF;if(!geoLib?.fromUrl)throw Error("GeoTIFF unavailable")}const url=WC+tag(x,y)+"_Map.tif";const t=await geoLib.fromUrl(url,{allowFullFile:false,blockSize:65536,cacheSize:32});return t.getImage()},4)}
async function measuredRegion(i,j){
 const id=i+":"+j;
 return cache(regionCache,id,async()=>{
  // Same-origin prebuilt high-detail start areas, then optional public COG range reads.
  try{const p=await pixels("./data/local/r_"+i+"_"+j+".png");if(p.w!==SIZE||p.h!==SIZE)throw Error("Bad pack");return {pixels:p.data,source:"static"}}catch(e){}
  const n=SIZE*SIZE,lc=new Float64Array(n),lt=new Float64Array(n),cx=new Int32Array(n),cy=new Int32Array(n),groups=new Map(),dgroups=new Map(),world=256*8192;
  for(let y=0;y<SIZE;y++)for(let x=0;x<SIZE;x++){const a=y*SIZE+x,[lon,lat]=inverse(i*REGION+(x-PAD+.5)*STEP,(j+1)*REGION-(y-PAD+.5)*STEP);lc[a]=lon;lt[a]=lat;const tx=Math.floor(lon/3)*3,ty=Math.floor(lat/3)*3,k=tag(tx,ty);if(!groups.has(k))groups.set(k,{tx,ty,ids:[],xmin:Infinity,xmax:-Infinity,ymin:Infinity,ymax:-Infinity});const g=groups.get(k);g.ids.push(a);g.xmin=Math.min(g.xmin,lon);g.xmax=Math.max(g.xmax,lon);g.ymin=Math.min(g.ymin,lat);g.ymax=Math.max(g.ymax,lat);
   const px=Math.floor((lon+180)/360*world),py=Math.floor((1-Math.asinh(Math.tan(lat*Math.PI/180))/Math.PI)/2*world);cx[a]=px;cy[a]=py;const dx=Math.floor(px/256),dy=Math.floor(py/256),dk=dx+":"+dy;if(!dgroups.has(dk))dgroups.set(dk,{dx,dy,ids:[]});dgroups.get(dk).ids.push(a)}
  const out=new Uint8ClampedArray(n*4);
  await Promise.all([...groups.values()].map(async g=>{const img=await tiffTile(g.tx,g.ty),[w,s,e,n]=img.getBoundingBox(),iw=img.getWidth(),ih=img.getHeight();const px=lon=>Math.floor((lon-w)/(e-w)*iw),py=lat=>Math.floor((n-lat)/(n-s)*ih);const x0=clamp(px(g.xmin)-1,0,iw-1),y0=clamp(py(g.ymax)-1,0,ih-1),x1=clamp(px(g.xmax)+2,x0+1,iw),y1=clamp(py(g.ymin)+2,y0+1,ih);if((x1-x0)*(y1-y0)>2e6)throw Error("COG read too large");const data=await img.readRasters({window:[x0,y0,x1,y1],samples:[0],interleave:true});for(const a of g.ids){const x=clamp(px(lc[a]),x0,x1-1),y=clamp(py(lt[a]),y0,y1-1);out[a*4+2]=wcCode(data[(y-y0)*(x1-x0)+x-x0])}}));
  await Promise.all([...dgroups.values()].map(async g=>{const p=await demTile(g.dx,g.dy);if(p.w!==256||p.h!==256)throw Error("DEM invalid");for(const a of g.ids){const q=((cy[a]-g.dy*256)*256+cx[a]-g.dx*256)*4,h=clamp(Math.round(p.data[q]*256+p.data[q+1]+p.data[q+2]/256-32768+12000),0,65535);out[a*4]=h>>8;out[a*4+1]=h&255;out[a*4+3]=255}}));
  let known=0;for(let a=2;a<out.length;a+=4)if(out[a])known++;if(known<SIZE*SIZE*.75)throw Error("Local coverage insufficient");return {pixels:out,source:"remote"}
 },5)
}
const palette={grass:[135,151,82],dry:[159,153,95],scrub:[101,124,65],forest:[48,82,43],rock:[148,139,112],water:[62,105,117],wet:[100,133,91],snow:[213,218,206]};
function coarseSample(c,x,y){const fx=clamp((x-c.l)/c.step,0,c.n-1),fy=clamp((c.t-y)/c.step,0,c.n-1),i=Math.floor(fx),j=Math.floor(fy),a=(j*c.n+i)*2;return {height:c.data[a],code:c.data[a+1],forest:c.data[a+1]===25?1:0}}
function getRegionSample(p,i,j,x,y){const u=(x-i*REGION)/STEP+PAD-.5,v=((j+1)*REGION-y)/STEP+PAD-.5,ix=clamp(Math.floor(u),0,SIZE-2),iy=clamp(Math.floor(v),0,SIZE-2),fx=clamp(u-ix,0,1),fy=clamp(v-iy,0,1),data=p.pixels;let h=0,forest=0,water=0;for(let a=0;a<2;a++)for(let b=0;b<2;b++){const q=((iy+a)*SIZE+ix+b)*4,w=(a?fy:1-fy)*(b?fx:1-fx);h+=(data[q]*256+data[q+1]-12000)*w;forest+=(data[q+2]===25?w:0);water+=(data[q+2]===41?w:0)}const q=(clamp(Math.round(v),0,SIZE-1)*SIZE+clamp(Math.round(u),0,SIZE-1))*4;return {height:h,forest,water,code:data[q+2]}}
function color(x,y,s,detail,measured){let forest=s.forest;
 if(!measured){const v=noise(x,y,210,41)*.55+noise(x,y,52,42)*.3+noise(x,y,15,43)*.15;forest=s.code===25?smooth(.14,.37,v):s.code===27?smooth(.72,.86,v)*.55:0}
 else forest=smooth(.28,.65,forest+(noise(x,y,5,45)-.5)*.24);
 let base=s.code===41?palette.water:s.code===35?palette.wet:s.code===34?palette.snow:s.code===32?palette.rock:s.code===27||s.code===29?palette.scrub:palette.grass;
 const broad=(noise(x,y,44,51)-.5)*26+(noise(x,y,12,52)-.5)*13;
 const fine=detail<=2?(noise(x,y,1.8,53)-.5)*14+(hash(Math.floor(x*2),Math.floor(y*2),54)-.5)*6:0;
 const canopy=(noise(x,y,3.8,61)-.5)*32+(noise(x-1.6,y+1.6,3.8,61)-noise(x,y,3.8,61))*25+(noise(x,y,12,62)-.5)*20;
 const stone=s.code===32?(noise(x,y,3.5,65)-.5)*40:0;
 const water=s.code===41?(noise(x,y,6,66)-.5)*7:0;
 if(s.code===41)forest=0;
 return [0,1,2].map(k=>clamp(Math.round(base[k]*(1-forest)+palette.forest[k]*forest+broad*(1-forest*.6)+fine*(1-forest*.4)+canopy*forest+stone+water),0,255))
}
function render(job,p){const {l,b,span,res,i,j,coarse}=job,n=res+2,step=span/res,out=new Uint8ClampedArray(n*n*4),samples=new Int16Array(34*34*2);
 const sample=(x,y)=>{const s=p?getRegionSample(p,i,j,x,y):coarseSample(coarse,x,y);if(!s.code&&p)return coarseSample(coarse,x,y);return s};
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){const wx=l+(x-.5)*step,wy=b+span-(y-.5)*step,s=sample(wx,wy),col=color(wx,wy,s,step,!!p),a=(y*n+x)*4;const shade=s.code===41||!p?0:clamp((sample(wx,wy+16).height-sample(wx-16,wy).height)/32*29,-20,20);out[a]=col[0]+shade;out[a+1]=col[1]+shade;out[a+2]=col[2]+shade;out[a+3]=255}
 for(let y=0;y<34;y++)for(let x=0;x<34;x++){const s=sample(l+(x-.5)*span/32,b+span-(y-.5)*span/32),a=(y*34+x)*2;samples[a]=Math.round(s.height);samples[a+1]=s.code}
 return {out,samples,n};
}
let pending=[],busy=false;
async function pump(){if(busy)return;busy=true;while(pending.length){const j=pending.shift();try{const p=j.measured?await measuredRegion(j.i,j.j):null,r=render(j,p);self.postMessage({id:j.id,epoch:j.epoch,n:r.n,source:p?.source||"coarse",out:r.out,samples:r.samples},[r.out.buffer,r.samples.buffer])}catch(e){self.postMessage({id:j.id,epoch:j.epoch,error:String(e)})}}busy=false}
self.onmessage=e=>{if(e.data.type==="queue"){pending=e.data.jobs;pump()}};
