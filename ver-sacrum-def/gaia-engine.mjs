import {mannequin} from './gaia-mannequin.mjs?v=030';
import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js';
import {makeHydro,habitat,resources} from './gaia-ecology.mjs?v=018';
import {historicalRivers,historyNote} from './gaia-history.mjs?v=020';
import {catalog,genericCatalog,specialCatalog,sizes,qualities,wallMaterials,uses,toGrid,toWorld,footprint,cells,validate,model,buildingMaterial} from './gaia-buildings.mjs?v=033';
const $=id=>document.getElementById(id),EXT=1e6,REG=4096,PACK=528,PAD=8,AT=PACK*3,STEP=8;
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),R=6371008.8;
function forward(lon,lat){const p=lat*Math.PI/180,l=(lon-12.5)*Math.PI/180,p0=42*Math.PI/180,c=Math.acos(clamp(Math.sin(p0)*Math.sin(p)+Math.cos(p0)*Math.cos(p)*Math.cos(l),-1,1)),k=c<1e-8?1:c/Math.sin(c);return [R*k*Math.cos(p)*Math.sin(l),R*k*(Math.cos(p0)*Math.sin(p)-Math.sin(p0)*Math.cos(p)*Math.cos(l))]}
function inverse(x,y){const r=Math.hypot(x,y),c=r/R,p0=42*Math.PI/180;if(r<1)return [12.5,42];return [12.5+Math.atan2(x*Math.sin(c),r*Math.cos(p0)*Math.cos(c)-y*Math.sin(p0)*Math.sin(c))*180/Math.PI,Math.asin(Math.cos(c)*Math.sin(p0)+y*Math.sin(c)*Math.cos(p0)/r)*180/Math.PI]}
const canvas=$('map'),renderer=new THREE.WebGLRenderer({canvas,antialias:false,powerPreference:'high-performance'});
renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.5));renderer.setClearColor(0x426d78);
const scene=new THREE.Scene(),camera=new THREE.OrthographicCamera(),ray=new THREE.Raycaster(),ptr=new THREE.Vector2();
const VILLAGE_ZOOM=16,MAX_ZOOM=32;
const start=forward(13.45,42.25),view={x:start[0],y:start[1],zoom:VILLAGE_ZOOM,tilt:true,iso:true};
let W=1,H=1,dirty=true,lastFrame=0,fps=0,lastHUD=0,lastRender=0,grid=false,inspect=false,woodMode=false,wood=0,selected=null;
let states={};try{const s=JSON.parse(localStorage.getItem('ver-sacrum-def:nature:v3')||'{}');wood=Number(s.wood)||0;states=Object.fromEntries((s.zones||[]).filter(([k,v])=>v.until>Date.now()))}catch{}
const coast=await loadCoast(),national=await loadNational(),atlasData=new Uint8Array(AT*AT*4),atlas=new THREE.DataTexture(atlasData,AT,AT);
let ancient=true,hydro=makeHydro(historicalRivers(coast.rivers,forward,inverse));
atlas.minFilter=atlas.magFilter=THREE.NearestFilter;atlas.generateMipmaps=false;atlas.colorSpace=THREE.NoColorSpace;atlas.needsUpdate=true;
const local=new Map(),failed=new Map(),pending=new Map();let ai=0,aj=0,atlasDirty=true,workerBusy=false;
const worker=new Worker('./gaia-data-worker.js?v=029');
worker.onmessage=e=>{workerBusy=false;const p=e.data;pending.delete(p.id);if(p.error){failed.set(p.id,Date.now()+60000);while(failed.size>64)failed.delete(failed.keys().next().value)}else{local.set(p.id,p);while(local.size>18)local.delete(local.keys().next().value);atlasDirty=true;treeKey=''}dirty=true;stream()};
worker.onerror=()=>{workerBusy=false;worker.terminate();streamDisabled=true;dirty=true};let streamDisabled=false;
async function loadCoast(){
 const data=await fetch('./data/italia-physical.json').then(r=>{if(!r.ok)throw Error('Costa non disponibile');return r.json()});
 const canvas=document.createElement('canvas'),size=Math.min(4096,renderer.capabilities.maxTextureSize);canvas.width=canvas.height=size;
 const g=canvas.getContext('2d',{willReadFrequently:true});g.fillStyle='black';g.fillRect(0,0,size,size);
 const path=polys=>{g.beginPath();for(const poly of polys)for(const ring of poly){if(!ring.length)continue;g.moveTo((ring[0][0]+EXT)/(2*EXT)*size,(EXT-ring[0][1])/(2*EXT)*size);for(let i=1;i<ring.length;i++)g.lineTo((ring[i][0]+EXT)/(2*EXT)*size,(EXT-ring[i][1])/(2*EXT)*size);g.closePath()}};
 g.fillStyle='white';for(const poly of data.land){path([poly]);g.fill('evenodd')}g.fillStyle='black';for(const poly of data.lakes){path([poly]);g.fill('evenodd')}
 const rgba=g.getImageData(0,0,size,size).data,bytes=new Uint8Array(size*size);for(let i=0;i<bytes.length;i++)bytes[i]=rgba[4*i];
 const t=new THREE.DataTexture(bytes,size,size,THREE.RedFormat);t.minFilter=t.magFilter=THREE.LinearFilter;t.needsUpdate=true;return {bytes,size,t,rivers:data.rivers};
}
function coastLand(x,y){const n=coast.size,u=clamp(Math.floor((x+EXT)/2e6*n),0,n-1),v=clamp(Math.floor((EXT-y)/2e6*n),0,n-1);return coast.bytes[v*n+u]>=128}
function waterAt(x,y){const s=read(x,y);return s.local&&s.code?s.code===41:!coastLand(x,y)}
function coastType(x,y,s=read(x,y)){if(waterAt(x,y))return 'Acqua';const d=s.local?32:976.5625;let near=false,drop=0;for(const [a,b] of [[d,0],[-d,0],[0,d],[0,-d]]){if(waterAt(x+a,y+b)){near=true;drop=Math.max(drop,s.height)}}const dx=(read(x+d,y).height-read(x-d,y).height)/(2*d),dy=(read(x,y+d).height-read(x,y-d).height)/(2*d),slope=Math.hypot(dx,dy);if(near&&s.local&&drop>=9&&slope>.28)return 'Scogliera';if(near)return s.height<8&&slope<.12?'Spiaggia / sponda':'Costa rocciosa';if(slope>.65)return 'Dirupo';if(s.code===35)return 'Zona umida';return ''}
async function loadNational(){const meta=await fetch('./data/geography-meta.json').then(r=>{if(!r.ok)throw Error('Dati geografici non disponibili');return r.json()});const img=new Image();img.src='./data/geography-data.png';await img.decode();if(img.width!==2048||img.height!==2048||meta.height_offset!==12000)throw Error('Raster geografico incompatibile');const c=document.createElement('canvas');c.width=c.height=2048;const g=c.getContext('2d',{willReadFrequently:true});g.drawImage(img,0,0);const bytes=g.getImageData(0,0,2048,2048).data,t=new THREE.DataTexture(bytes,2048,2048);t.minFilter=t.magFilter=THREE.NearestFilter;t.generateMipmaps=false;t.colorSpace=THREE.NoColorSpace;t.needsUpdate=true;return {bytes,t}}
function rebuildAtlas(){atlasData.fill(0);for(let j=0;j<3;j++)for(let i=0;i<3;i++){const p=local.get((ai+i)+':'+(aj+j));if(!p)continue;for(let row=0;row<PACK;row++)atlasData.set(p.data.subarray(row*PACK*4,(row+1)*PACK*4),((j*PACK+row)*AT+i*PACK)*4)}atlas.needsUpdate=true;atlasDirty=false}
function stream(){if(view.zoom<.045||streamDisabled||workerBusy)return;const i=Math.floor(view.x/REG),j=Math.floor(view.y/REG),jobs=[];for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){const a=i+dx,b=j+dy,id=a+':'+b;if(!local.has(id)&&!pending.has(id)&&(failed.get(id)||0)<Date.now())jobs.push({i:a,j:b,id,d:dx*dx+dy*dy})}jobs.sort((a,b)=>a.d-b.d);if(jobs.length){const p=jobs[0];pending.set(p.id,p);workerBusy=true;worker.postMessage(p)}}
function read(x,y){const i=Math.floor(x/REG),j=Math.floor(y/REG),p=local.get(i+':'+j);let data,u,v,n;if(p&&view.zoom>=.045){data=p.data;n=PACK;u=clamp(Math.floor((x-i*REG)/STEP)+PAD,0,n-1);v=clamp(Math.floor(((j+1)*REG-y)/STEP)+PAD,0,n-1)}else{data=national.bytes;n=2048;u=clamp(Math.floor((x+EXT)/2e6*n),0,n-1);v=clamp(Math.floor((EXT-y)/2e6*n),0,n-1)}let a=(v*n+u)*4;if(!data[a+2]&&p){data=national.bytes;n=2048;u=clamp(Math.floor((x+EXT)/2e6*n),0,n-1);v=clamp(Math.floor((EXT-y)/2e6*n),0,n-1);a=(v*n+u)*4}return {height:data[a+2]===41||!data[a+2]?0:Math.max(0,data[a]*256+data[a+1]-12000),code:data[a+2],local:!!p&&view.zoom>=.045}}
const common=String.raw`
uniform sampler2D nationalMap, localMap, coastMap,riverMap;
uniform vec2 riverOrigin;uniform float riverSpan,waterTime;
vec3 riverAt(vec2 w){vec2 uv=vec2(w.x-riverOrigin.x,riverOrigin.y-w.y)/riverSpan;if(min(uv.x,uv.y)<0.||max(uv.x,uv.y)>1.)return vec3(0.);return texture2D(riverMap,uv).rgb;}
uniform vec2 atlasOrigin, center;
uniform float localOn, detail, gridOn, gridIso;
vec4 nat(vec2 p){return texture2D(nationalMap,clamp(vec2((p.x+1000000.)/2000000.,(1000000.-p.y)/2000000.),0.,.999999));}
vec4 loc(vec2 p){vec2 tile=floor(p/4096.);vec2 a=tile-atlasOrigin;if(min(a.x,a.y)<0.||max(a.x,a.y)>2.)return vec4(0.);vec2 q=vec2((p.x-tile.x*4096.)/8.+8.,((tile.y+1.)*4096.-p.y)/8.+8.);return texture2D(localMap,(a*528.+floor(q)+.5)/1584.);}
float coastAt(vec2 p){return texture2D(coastMap,clamp(vec2((p.x+1000000.)/2000000.,(1000000.-p.y)/2000000.),0.,1.)).r;}
float code(vec4 s){return floor(s.b*255.+.5);}
float landAt(vec2 p){vec4 a=loc(p);if(localOn>.5&&a.a>.5&&code(a)>.5)return abs(code(a)-41.)<.5?0.:1.;return coastAt(p);}
float h(vec4 s){float k=code(s);return k<.5||abs(k-41.)<.5?0.:max(0.,floor(s.r*255.+.5)*256.+floor(s.g*255.+.5)-12000.);}
vec4 raw(vec2 p){vec4 a=loc(p);return localOn>.5&&a.a>.5&&code(a)>.5?a:nat(p);}
float heightAt(vec2 p){vec4 a=loc(p);float d=localOn>.5&&a.a>.5&&code(a)>.5?8.:976.5625;vec2 origin=d<10.?vec2(4.):vec2(-1000000.+976.5625*.5);vec2 q=floor((p-origin)/d)*d+origin;vec2 f=fract((p-origin)/d);f=f*f*(3.-2.*f);return mix(mix(h(raw(q)),h(raw(q+vec2(d,0.))),f.x),mix(h(raw(q+vec2(0.,d))),h(raw(q+vec2(d,d))),f.x),f.y);}
float hash(vec2 p){return fract(sin(dot(mod(p,4096.),vec2(127.1,311.7)))*43758.5453);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+1.),f.x),f.y);}
`;
const riverSize=512,riverCanvas=document.createElement('canvas');riverCanvas.width=riverCanvas.height=riverSize;const rg=riverCanvas.getContext('2d');const riverTex=new THREE.CanvasTexture(riverCanvas);riverTex.colorSpace=THREE.NoColorSpace;riverTex.flipY=false;riverTex.minFilter=riverTex.magFilter=THREE.LinearFilter;riverTex.generateMipmaps=false;let riverKey='';
const uniforms={waterTime:{value:0},riverMap:{value:riverTex},riverOrigin:{value:new THREE.Vector2()},riverSpan:{value:1},coastMap:{value:coast.t},nationalMap:{value:national.t},localMap:{value:atlas},atlasOrigin:{value:new THREE.Vector2()},center:{value:new THREE.Vector2()},localOn:{value:1},detail:{value:4},gridOn:{value:0},gridIso:{value:1},extent:{value:300},baseHeight:{value:0},vertical:{value:1}};
const material=new THREE.ShaderMaterial({uniforms,side:THREE.DoubleSide,vertexShader:common+String.raw`
uniform float extent,baseHeight,vertical;
varying vec2 world;varying vec3 point;varying vec3 groundNormal;
void main(){world=center+position.xy*extent;float hh=heightAt(world);vec3 rr=riverAt(world);hh-=rr.r*(1.-rr.b*.75)*1.3*smoothstep(.03,.25,detail);float micro=((noise(world/90.)-.5)*5.+(noise(world/24.)-.5)*2.8+(noise(world/9.)-.5)*.8)*smoothstep(.15,1.,detail)*(1.-smoothstep(2.,4.,detail));hh=(hh+micro)*smoothstep(.30,.65,landAt(world));micro=0.;float d=mix(976.5625,32.,step(.5,localOn)*step(.5,loc(world).a));float dx=(heightAt(world+vec2(d,0.))-heightAt(world-vec2(d,0.)))/(2.*d);float dy=(heightAt(world+vec2(0.,d))-heightAt(world-vec2(0.,d)))/(2.*d);groundNormal=normalize(vec3(-dx*vertical,1.,dy*vertical));point=vec3(position.x*extent,(hh-baseHeight+micro)*vertical,-position.y*extent);gl_Position=projectionMatrix*modelViewMatrix*vec4(point,1.);}
`,fragmentShader:common+String.raw`
varying vec2 world;varying vec3 point;varying vec3 groundNormal;
vec3 palette(float c){if(c<.5||abs(c-41.)<.5)return vec3(.55,.53,.34);if(abs(c-25.)<.5)return vec3(.18,.32,.16);if(abs(c-27.)<.5||abs(c-29.)<.5)return vec3(.39,.48,.25);if(abs(c-32.)<.5)return vec3(.58,.54,.43);if(abs(c-34.)<.5)return vec3(.85,.87,.82);if(abs(c-35.)<.5)return vec3(.36,.49,.33);return vec3(.53,.59,.32);}
void main(){if(landAt(world)<.5)discard;vec4 r=raw(world);float c=code(r);vec4 a=loc(world);float d=localOn>.5&&a.a>.5&&code(a)>.5?8.:976.5625;vec2 origin=d<10.?vec2(4.):vec2(-1000000.+976.5625*.5);vec2 warp=world+vec2(noise(world/max(12.,d*.7))-.5,noise((world+vec2(73.,29.))/max(12.,d*.7))-.5)*d*.65;vec2 q=floor((warp-origin)/d)*d+origin,f=fract((warp-origin)/d);f=smoothstep(0.,1.,f);vec3 col=mix(mix(palette(code(raw(q))),palette(code(raw(q+vec2(d,0.)))),f.x),mix(palette(code(raw(q+vec2(0.,d)))),palette(code(raw(q+vec2(d,d)))),f.x),f.y);
vec3 rr=riverAt(world);float forest=1.-smoothstep(.0,.13,length(col-vec3(.18,.32,.16)));float land=1.;float n=(noise(world/230.)-.5)*.09+(noise(world/48.)-.5)*.13+(noise(world/9.)-.5)*.075;float dry=smoothstep(.53,.8,noise(world/38.))*(1.-forest);col=mix(col,vec3(.62,.54,.35),dry*.45);float fine=smoothstep(.25,2.,detail)*(noise(world/1.3)-.5)*.08;float crowns=smoothstep(.12,1.5,detail)*(noise(world/5.)-noise((world+vec2(1.8,-1.8))/5.))*.36*forest;col*=1.-forest*.19*(1.-noise(world/16.));
vec3 normal=normalize(groundNormal);
float steep=1.-normal.y;float stone=smoothstep(.12,.38,steep);float strata=.5+.5*sin(point.y*.55+noise(world/32.)*5.);vec3 rock=mix(vec3(.33,.31,.26),vec3(.68,.65,.56),strata*.55+noise(world/13.)*.35);
float shore=0.;if(detail>.18){float sd=d<10.?16.:d;shore=1.-min(min(landAt(world+vec2(sd,0.)),landAt(world-vec2(sd,0.))),min(landAt(world+vec2(0.,sd)),landAt(world-vec2(0.,sd))));}
float low=1.-smoothstep(4.,15.,heightAt(world));vec3 sand=vec3(.72,.65,.46)+(noise(world/6.)-.5)*.07;col=mix(col,sand,shore*low*(1.-stone)*.78);col=mix(col,rock,max(stone*.92,shore*(1.-low)*.66));crowns*=1.-stone;float light=mix(1.,.45+.78*max(0.,dot(normal,normalize(vec3(-.65,.65,-.4)))),smoothstep(.025,.065,detail));col=(col+land*(n+fine+crowns))*mix(1.,light,land);float wet=rr.g*(1.-rr.r);col=mix(col,vec3(.30,.43,.22),wet*.38);float channel=smoothstep(.18,.9,rr.r);float ripple=sin(world.x*.37+world.y*.63+waterTime*.9+noise(world/7.)*5.);float glint=pow(max(0.,ripple),8.)*.09*smoothstep(.15,1.,detail);vec3 waterColor=mix(vec3(.28,.47,.43),vec3(.12,.29,.35),channel);waterColor+=glint;waterColor=mix(waterColor,vec3(.51,.49,.33),rr.b*.8);col=mix(col,waterColor,smoothstep(.25,.65,rr.r));
if(gridOn>.5){float m=5.;
vec2 gp=mix(world,vec2(world.x+world.y,world.y-world.x)*.70710678118,gridIso);vec2 cell=gp/m;vec2 dist=abs(fract(cell+.5)-.5);vec2 px=max(fwidth(cell),vec2(.00001));float line=1.-min(1.,min(dist.x/px.x,dist.y/px.y)/1.35);
vec2 major=gp/(m*4.);vec2 md=abs(fract(major+.5)-.5)/max(fwidth(major),vec2(.00001));float strong=1.-smoothstep(.55,1.8,min(md.x,md.y));
col=mix(col,vec3(.12,.15,.11),line*.55);col=mix(col,vec3(.98,.94,.76),max(line*.78,strong*.92));}
gl_FragColor=vec4(clamp(col,0.,1.),1.);}
`});
// Sea surface: world-anchored multi-direction waves and synthetic nearshore depth.
const seaMaterial=new THREE.ShaderMaterial({uniforms,vertexShader:common+`
varying vec2 w;uniform float extent;void main(){w=center+position.xy*extent*2.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}
`,fragmentShader:common+`
varying vec2 w;
float nearLand(vec2 p,float d){return max(max(max(landAt(p+vec2(d,0.)),landAt(p-vec2(d,0.))),max(landAt(p+vec2(0.,d)),landAt(p-vec2(0.,d)))),max(max(landAt(p+vec2(d,d)*.7071),landAt(p-vec2(d,d)*.7071)),max(landAt(p+vec2(d,-d)*.7071),landAt(p+vec2(-d,d)*.7071))));}
void main(){
 if(landAt(w)>.5)discard;
 float t=waterTime,close=smoothstep(.04,.65,detail);
 float d=localOn>.5?16.:500.;
 float rim=nearLand(w,d),shelf=max(rim*.95,nearLand(w,d*3.)*.55),outer=max(shelf,nearLand(w,d*7.)*.24);
 float p1=dot(w,vec2(.34,.23))+t*1.35,p2=dot(w,vec2(-.21,.53))+t*.93,p3=dot(w,vec2(.85,-.37))+t*1.8;
 float a=sin(p1+.8*sin(p2*.37)),b=sin(p2+.55*sin(p1*.51)),c=sin(p3);
 vec2 slope=vec2(.34,.23)*cos(p1)*.45+vec2(-.21,.53)*cos(p2)*.24+vec2(.85,-.37)*cos(p3)*.10;
 vec3 N=normalize(vec3(-slope.x,1.,-slope.y));
 vec3 light=normalize(vec3(-.5,.75,.45)),eye=normalize(vec3(0.,.75,.65));
 float spec=pow(max(0.,dot(N,normalize(light+eye))),42.);
 vec3 deep=vec3(.055,.20,.31),shallow=vec3(.19,.57,.53),sand=vec3(.51,.68,.55);
 float caustic=pow(max(0.,sin(p1*1.8)*sin(p2*1.5)),3.)*.14;
 vec3 col=mix(deep,shallow,outer);col=mix(col,sand,rim*.36);
 col+=close*((a*.025+b*.018+c*.008)+spec*.32+caustic*shelf);
 float breaker=pow(max(0.,sin(p1*.65+sin(p2*.2)*1.3)),8.);
 float foam=close*rim*(.10+breaker*.45)*smoothstep(.15,.7,noise(w/5.));
 col=mix(col,vec3(.83,.91,.87),foam);
 gl_FragColor=vec4(clamp(col,0.,1.),1.);
}
`});
const sea=new THREE.Mesh(new THREE.PlaneGeometry(2,2),seaMaterial);sea.rotation.x=-Math.PI/2;sea.frustumCulled=false;scene.add(sea);
const fineGeo=new THREE.PlaneGeometry(2,2,128,128),coarseGeo=new THREE.PlaneGeometry(2,2,64,64);const mesh=new THREE.Mesh(fineGeo,material);mesh.frustumCulled=false;scene.add(mesh);
const treeGeo=new THREE.IcosahedronGeometry(1,1);
const tp=treeGeo.attributes.position;for(let i=0;i<tp.count;i++){const x=tp.getX(i),y=tp.getY(i),z=tp.getZ(i),k=1+.13*Math.sin(x*11+y*7+z*13);tp.setXYZ(i,x*k,y*k,z*k)}treeGeo.computeVertexNormals();
const trunkGeo=new THREE.CylinderGeometry(.11,.20,1,5),trunks=new THREE.InstancedMesh(trunkGeo,new THREE.MeshLambertMaterial({color:0x705238}),1200);
const shrubs=new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1,0),new THREE.MeshLambertMaterial({color:0x657747}),500);
const stones=new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1,0),new THREE.MeshLambertMaterial({color:0x989287}),350);
for(const m of [trunks,shrubs,stones]){m.count=0;m.frustumCulled=false;m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);scene.add(m)}
const trees=new THREE.InstancedMesh(treeGeo,new THREE.MeshLambertMaterial({color:0xffffff}),1200);trees.count=0;trees.frustumCulled=false;trees.instanceMatrix.setUsage(THREE.DynamicDrawUsage);scene.add(trees);
scene.add(new THREE.HemisphereLight(0xe4edcf,0x39452a,1.8));const sun=new THREE.DirectionalLight(0xffe6b6,2.1);sun.position.set(-100,150,-80);scene.add(sun);
const dummy=new THREE.Object3D(),treeColor=new THREE.Color();let treeKey='',treeList=[];
function treeHash(x,y,s){let a=(Math.imul(x,374761393)+Math.imul(y,668265263)+Math.imul(s,1274126177))|0;a=Math.imul(a^(a>>>13),1274126177);return ((a^(a>>>16))>>>0)/4294967296}
function updateTrees(){const z=view.zoom;if(z<.8||!view.tilt){for(const m of [trees,trunks,shrubs,stones])m.count=0;return}
const cell=10,rad=Math.min(210,Math.max(W,H)/z*.85+30),ix=Math.floor(view.x/cell),iy=Math.floor(view.y/cell),key=[ix,iy,Math.ceil(rad/cell),local.size,ai,aj].join(':');
if(key!==treeKey){treeKey=key;treeList=[];const n=Math.ceil(rad/cell);for(let j=-n;j<=n;j++)for(let i=-n;i<=n;i++){const a=ix+i,b=iy+j,x=(a+.15+.7*treeHash(a,b,1))*cell,y=(b+.15+.7*treeHash(a,b,2))*cell,s=read(x,y);if(!s.local||waterAt(x,y)||hydro.at(x,y).river)continue;const d=treeHash(a,b,3),k=treeHash(a,b,4),dist=i*i+j*j;let type=s.code===25&&d>.10?'tree':(s.code===27||s.code===26||s.code===25)&&d>.62?'shrub':s.code===32||d>.95?'stone':'';if(type)treeList.push({x,y,h:s.height,r:1.55+d*1.65,k,dist,type,high:s.height>900,med:s.height<350&&inverse(x,y)[1]<43})}treeList.sort((a,b)=>a.dist-b.dist)}
let i=0,j=0,k=0;const close=z>=1.55;for(const t of treeList){const y=(t.h-uniforms.baseHeight.value)*uniforms.vertical.value,x=t.x-view.x,zz=-(t.y-view.y);
dummy.rotation.set(0,t.k*6.28,0);
if(t.type==='tree'&&i<1200){const height=t.r*(2.5+t.k*.9);dummy.position.set(x,y+height*.68,zz);dummy.scale.set(t.r*(t.high?.68:.82+t.k*.3),height*(t.high?.64:t.med?.36:.48),t.r*(t.high?.68:1));dummy.updateMatrix();trees.setMatrixAt(i,dummy.matrix);treeColor.setHSL(t.high?.29+t.k*.035:t.med?.18+t.k*.055:.22+t.k*.07,.36,.19+t.k*.12);trees.setColorAt(i,treeColor);if(close){dummy.position.set(x,y+height*.32,zz);dummy.scale.set(t.r*.85,height*.64,t.r*.85);dummy.updateMatrix();trunks.setMatrixAt(i,dummy.matrix)}i++}
else if(close&&t.type==='shrub'&&j<500){dummy.position.set(x,y+.55,zz);dummy.scale.set(.7+t.k,.5+t.k*.4,.65+t.k);dummy.updateMatrix();shrubs.setMatrixAt(j++,dummy.matrix)}
else if(close&&t.type==='stone'&&k<350){dummy.position.set(x,y+.3,zz);dummy.scale.set(.6+t.k,.35+t.k*.4,.55+t.k*.5);dummy.updateMatrix();stones.setMatrixAt(k++,dummy.matrix)}}
trees.count=i;trunks.count=close?i:0;shrubs.count=j;stones.count=k;for(const m of [trees,trunks,shrubs,stones])m.instanceMatrix.needsUpdate=true;if(trees.instanceColor)trees.instanceColor.needsUpdate=true;
}
function resize(){W=innerWidth;H=innerHeight;renderer.setSize(W,H,false);syncBuild();dirty=true}
function updateRiver(){const span=Math.max(512,2**Math.ceil(Math.log2(Math.max(W,H)/view.zoom*3))),step=span/4,x=Math.floor(view.x/step)*step-span/2,y=Math.floor(view.y/step)*step+span/2,key=[span,x,y].join(':');if(key===riverKey)return;riverKey=key;uniforms.riverOrigin.value.set(x,y);uniforms.riverSpan.value=span;rg.fillStyle='#000';rg.fillRect(0,0,riverSize,riverSize);rg.lineCap='round';rg.lineJoin='round';const sc=riverSize/span;const lines=hydro.segments.filter(s=>Math.max(s.x,s.u)>=x&&Math.min(s.x,s.u)<=x+span&&Math.max(s.y,s.v)>=y-span&&Math.min(s.y,s.v)<=y);
 const line=(s,a=0,b=1)=>{rg.beginPath();rg.moveTo((s.x+(s.u-s.x)*a-x)*sc,(y-s.y-(s.v-s.y)*a)*sc);rg.lineTo((s.x+(s.u-s.x)*b-x)*sc,(y-s.y-(s.v-s.y)*b)*sc);rg.stroke()};
 for(const s of lines){rg.strokeStyle='#00ff00';rg.lineWidth=Math.max(1,(s.width+36)*sc);line(s)}
 for(const s of lines){rg.strokeStyle='#ffff00';rg.lineWidth=Math.max(.65,s.width*sc);line(s)}
 if(span<=8192)for(const s of lines){if(s.width>18)continue;let a=Math.ceil((s.along+137*s.id-814)/1600);for(;a*1600+786-137*s.id<s.along+s.len;a++){const f=a*1600+800-137*s.id-s.along,lo=Math.max(0,(f-14)/s.len),hi=Math.min(1,(f+14)/s.len);if(hi<=lo)continue;rg.strokeStyle='#ffffff';rg.lineWidth=Math.max(.65,s.width*sc);line(s,lo,hi)}}
 riverTex.needsUpdate=true;}
function projection(){return {yaw:0,pitch:view.tilt&&view.zoom>=.035?Math.PI/4:Math.PI/2-.0001}}
function cameraUpdate(){const z=view.zoom,span=H/z,aspect=W/H,{pitch,yaw}=projection(),base=read(view.x,view.y).height,dist=Math.max(10000,span*3);camera.left=-span*aspect/2;camera.right=span*aspect/2;camera.top=span/2;camera.bottom=-span/2;camera.near=.1;camera.far=dist*2+20000;camera.position.set(Math.sin(yaw)*Math.cos(pitch)*dist,Math.sin(pitch)*dist,Math.cos(yaw)*Math.cos(pitch)*dist);camera.lookAt(0,0,0);camera.updateProjectionMatrix();camera.updateMatrixWorld();mesh.geometry=z<.035?coarseGeo:fineGeo;uniforms.center.value.set(view.x,view.y);uniforms.extent.value=Math.max(Math.max(W,H)/z*1.05,(Math.abs(Math.cos(yaw))*W+Math.abs(Math.sin(yaw))*H/Math.sin(pitch))/(2*z),(Math.abs(Math.sin(yaw))*W+Math.abs(Math.cos(yaw))*H/Math.sin(pitch))/(2*z))+Math.min(1200,span*.4);uniforms.baseHeight.value=base;uniforms.vertical.value=view.tilt&&z>=.035?1.35:0;sea.scale.setScalar(uniforms.extent.value*2);sea.position.y=-base*uniforms.vertical.value-.5;uniforms.detail.value=z;uniforms.localOn.value=z>=.045?1:0;uniforms.gridOn.value=grid&&z>=4?1:0;uniforms.gridIso.value=view.iso?1:0;const i=Math.floor(view.x/REG)-1,j=Math.floor(view.y/REG)-1;if(i!==ai||j!==aj){ai=i;aj=j;atlasDirty=true}if(atlasDirty&&z>=.045)rebuildAtlas();uniforms.atlasOrigin.value.set(ai,aj)}
const occupied=new Set(),buildings=[],buildingRoot=new THREE.Group();scene.add(buildingRoot);
const villager={x:start[0],y:start[1],o:mannequin(THREE)};scene.add(villager.o);
function updateVillager(){const dx=villager.x-view.x,dy=villager.y-view.y;villager.o.visible=view.zoom>=.8&&Math.abs(dx)<W/view.zoom&&Math.abs(dy)<H/view.zoom*2;if(villager.o.visible)villager.o.position.set(dx,(surfaceHeight(villager.x,villager.y)-uniforms.baseHeight.value)*uniforms.vertical.value+.025,-dy);}

let draft=null,ghost=null,dragDraft=false,buildType=null;
function registerBuilding(def,a,b,use='none'){const o=model(THREE,def);const foundation=new THREE.Mesh(new THREE.BoxGeometry(def.w*5*.86,.35,def.h*5*.86),buildingMaterial(THREE,0x705a46,'earth'));foundation.position.y=-.175;o.add(foundation);o.rotation.y=Math.PI/4;buildingRoot.add(o);const [x,y]=toWorld(a+def.w/2,b+def.h/2);buildings.push({id:def.id,a,b,x,y,o,use:uses.some(([id])=>id===use)?use:'none'});for(const [i,j] of cells(def,a,b))occupied.add(i+':'+j)}
try{for(const b of JSON.parse(localStorage.getItem('ver-sacrum-def:buildings:v1')||'[]')){const def=catalog.find(d=>d.id===b.id);if(def&&Number.isSafeInteger(b.a)&&Number.isSafeInteger(b.b)&&!cells(def,b.a,b.b).some(([i,j])=>occupied.has(i+':'+j)))registerBuilding(def,b.a,b.b,b.use)}}catch{}
function removeGhost(){if(ghost){scene.remove(ghost);ghost.traverse(o=>{if(o.geometry)o.geometry.dispose()});for(const m of ghost.userData.materials||[])m.dispose();ghost=null}}
function cancelDraft(){$('build-status').style.color='';$('nature-note').textContent='';$('confirm-build').removeAttribute('aria-invalid');draft=null;buildType=null;removeGhost();$('build-confirm').hidden=true;$('build-status').textContent='Scegli una struttura';}
function chooseBuilding(def){cancelDraft();buildType=def;ghost=model(THREE,def,true);ghost.rotation.y=Math.PI/4;ghost.visible=false;scene.add(ghost);$('build-catalog').hidden=true;$('build-confirm').hidden=false;$('confirm-build').disabled=true;$('build-status').textContent=def.name+' · Tocca la mappa';dirty=true}
function moveDraft(x,y){if(!buildType)return;draft=footprint(buildType,x,y);dirty=true}
const smooth=t=>t*t*(3-2*t);
function groundDEM(x,y){const s=read(x,y),d=s.local&&s.code?8:976.5625,o=d===8?4:-1000000+976.5625*.5,qx=Math.floor((x-o)/d)*d+o,qy=Math.floor((y-o)/d)*d+o,fx=smooth((x-qx)/d),fy=smooth((y-qy)/d);const a=read(qx,qy).height,b=read(qx+d,qy).height,c=read(qx,qy+d).height,e=read(qx+d,qy+d).height;return (a*(1-fx)+b*fx)*(1-fy)+(c*(1-fx)+e*fx)*fy}
function groundVertex(x,y){return waterAt(x,y)?0:groundDEM(x,y)}
function surfaceHeight(x,y){const extent=uniforms.extent.value,n=view.zoom<.035?64:128,step=2*extent/n,x0=view.x-extent,y0=view.y-extent,ix=Math.floor((x-x0)/step),iy=Math.floor((y-y0)/step),qx=x0+ix*step,qy=y0+iy*step,u=(x-qx)/step,v=(y-qy)/step;const a=groundVertex(qx,qy),b=groundVertex(qx+step,qy),c=groundVertex(qx,qy+step),d=groundVertex(qx+step,qy+step);return v<=u?a+(b-a)*u+(d-b)*v:a+(d-c)*u+(c-a)*v}
function buildingElevation(def,a,b){let top=-Infinity;for(let i=0;i<=def.w*2;i++)for(let j=0;j<=def.h*2;j++){const [x,y]=toWorld(a+i/2,b+j/2);top=Math.max(top,surfaceHeight(x,y))}return top}
function updateBuildings(){const base=uniforms.baseHeight.value,v=uniforms.vertical.value,rad=Math.max(W,H)/view.zoom*1.6;for(const b of buildings){b.o.visible=view.zoom>=.2&&Math.abs(b.x-view.x)<rad&&Math.abs(b.y-view.y)<rad;if(b.o.visible)b.o.position.set(b.x-view.x,(buildingElevation(catalog.find(d=>d.id===b.id),b.a,b.b)-base)*v+.08,-(b.y-view.y))}
if(!draft||!ghost||!grid)return;const [x,y]=toWorld(draft.a+buildType.w/2,draft.b+buildType.h/2);ghost.visible=true;ghost.position.set(x-view.x,(buildingElevation(buildType,draft.a,draft.b)-base)*v+.08,-(y-view.y));const reason=validate(buildType,draft.a,draft.b,occupied,inspectAt);$('confirm-build').disabled=false;$('confirm-build').setAttribute('aria-invalid',String(!!reason));$('build-status').textContent=buildType.name+' · '+(reason?'NON EDIFICABILE: '+reason:'Lotto libero — conferma');$('build-status').style.color=reason?'#ffb3a5':'#cde5aa';for(const m of ghost.userData.materials){m.emissive.setHex(reason?0x992222:0x225522);m.emissiveIntensity=.65}}
function addChoice(id,options){const select=$(id);for(const d of options){const o=document.createElement('option');o.value=d.id;o.textContent=d.name;select.append(o)}}
addChoice('build-size',sizes.map(s=>({...s,name:s.name+' · '+s.w*s.h*25+' m²'})));addChoice('build-quality',qualities);addChoice('build-material',wallMaterials);
function currentDefinition(){return genericCatalog.find(d=>d.id==='generic-'+$('build-size').value+'-'+$('build-quality').value+'-'+$('build-material').value)}
$('build-generic').onclick=()=>{const d=currentDefinition();if(d)chooseBuilding(d)};
for(const d of specialCatalog){const b=document.createElement('button');b.textContent=d.name;b.title=d.desc;b.onclick=()=>chooseBuilding(d);$('special-buildings').append(b)}
let managed=null;
function saveBuildings(){try{localStorage.setItem('ver-sacrum-def:buildings:v1',JSON.stringify(buildings.map(({id,a,b,use})=>({id,a,b,use}))))}catch{}}
function closeManage(){managed=null;$('building-manage').hidden=true}
function manageAt(x,y){const [a,b]=toGrid(x,y);const hit=buildings.find(o=>{const d=catalog.find(c=>c.id===o.id);return a>=o.a&&a<o.a+d.w&&b>=o.b&&b<o.b+d.h});if(!hit){closeManage();return}managed=hit;const d=catalog.find(c=>c.id===hit.id);$('manage-title').textContent=d.name;$('manage-area').textContent='Lotto: '+d.w*d.h*25+' m²';$('manage-use').value=hit.use;$('manage-use').disabled=!!d.special;$('manage-use-label').hidden=!!d.special;$('manage-use').hidden=!!d.special;$('building-manage').hidden=false}
for(const [id,name] of uses){const o=document.createElement('option');o.value=id;o.textContent=name;$('manage-use').append(o)}
$('manage-use').onchange=()=>{if(managed){managed.use=$('manage-use').value;saveBuildings()}};
$('manage-close').onclick=closeManage;
$('confirm-build').onclick=()=>{if(!grid||!draft||!buildType)return;const reason=validate(buildType,draft.a,draft.b,occupied,inspectAt);if(reason){$('build-status').textContent='PIAZZAMENTO BLOCCATO: '+reason;$('build-status').style.color='#ffb3a5';$('nature-note').textContent='Costruzione non eseguita: '+reason;return} $('nature-note').textContent='';registerBuilding(buildType,draft.a,draft.b);saveBuildings();cancelDraft();$('build-catalog').hidden=false;$('build-status').textContent='Costruzione completata';dirty=true};
$('cancel-build').onclick=()=>{cancelDraft();$('build-catalog').hidden=false;dirty=true};
function syncBuild(){const allowed=view.zoom>=4;if(grid||!allowed)closeManage();if(!allowed)grid=false;if(!grid&&buildType)cancelDraft();$('build-menu').hidden=!grid;$('build-catalog').hidden=!grid||!!buildType;$('grid').hidden=!allowed;$('iso').hidden=true;view.iso=true;$('grid').setAttribute('aria-pressed',String(grid));$('grid').textContent=grid?'Costruzione ON':'Costruzione';}
function setZoom(z){view.zoom=clamp(z,Math.min(W,H)/1500000,MAX_ZOOM);syncBuild();dirty=true}
function screenPoint(x,y){ptr.set(x/W*2-1,1-y/H*2);ray.setFromCamera(ptr,camera);const o=ray.ray.origin,d=ray.ray.direction;let t=-o.y/d.y;for(let i=0;i<5;i++){const x=view.x+o.x+d.x*t,y=view.y-o.z-d.z*t,h=(surfaceHeight(x,y)-uniforms.baseHeight.value)*uniforms.vertical.value;t=(h-o.y)/d.y}return [view.x+o.x+d.x*t,view.y-o.z-d.z*t]}
function pan(dx,dy){const {yaw,pitch}=projection(),a=dx/view.zoom,b=dy/(view.zoom*Math.sin(pitch)),c=Math.cos(yaw),s=Math.sin(yaw);view.x=clamp(view.x-a*c-b*s,-950000,950000);view.y=clamp(view.y-a*s+b*c,-950000,850000);dirty=true}
function inspectAt(x,y){const river=hydro.at(x,y);const s=read(x,y),d=s.local?16:976.5625,dx=(read(x+d,y).height-read(x-d,y).height)/(2*d),dy=(read(x,y+d).height-read(x,y-d).height)/(2*d),slope=Math.hypot(dx,dy)*100,water=waterAt(x,y),forest=s.code===25,kind=coastType(x,y,s),walk=(!water||river.ford)&&(!river.river||river.ford)&&kind!=='Scogliera'&&kind!=='Dirupo'&&s.height<1500&&slope<35,build=walk&&!river.bank&&!water&&!forest&&s.code!==35&&s.code!==32&&slope<8;const biome=habitat({...s,water},river,inverse(x,y)[1],slope);return {...s,slope,walk,build,forest,water:water||river.river,kind:river.ford?'Guado':river.river?'Fiume':river.bank?'Sponda fluviale':kind,biome,river,resources:resources({...s,water},river,biome)}}
function hud(now){if(now-lastHUD<180)return;lastHUD=now;const [lon,lat]=inverse(view.x,view.y),s=inspectAt(...(selected||[view.x,view.y])),n=85/view.zoom,p=10**Math.floor(Math.log10(n)),m=[1,2,5].map(x=>x*p).filter(x=>x<=n).pop()||p/2;$('coords').textContent=lat.toFixed(5)+'° N · '+lon.toFixed(5)+'° E';$('bar').style.width=m*view.zoom+'px';$('scale').textContent=(m>=1000?m/1000+' km':m+' m')+' · '+(view.tilt?'3D':'Piana')+(grid?(view.iso?' · Griglia diagonale':' · Griglia ortogonale'):'');$('wood').textContent='Legna: '+wood;$('biome').textContent=s.kind||s.biome;$('patch-count').textContent=(s.local?'Mappa statica 64 m':'Mappa nazionale · stima')+' · '+(fps?Math.round(fps)+' FPS (render)':'fermo');$('terrain-result').textContent=inspect?Math.round(s.height)+' m · '+s.slope.toFixed(1)+'% · '+(s.walk?'Percorribile':'Bloccato')+' · '+(s.build?'Edificabile':'Non edificabile')+' · '+(s.resources.join(', ')||'Nessuna risorsa rilevata'):''}
let pointers=new Map(),drag=false,vx=0,vy=0,lastMove=0;
canvas.addEventListener('pointerdown',e=>{canvas.setPointerCapture(e.pointerId);if(!pointers.size){drag=false;vx=vy=0;dragDraft=!!(grid&&buildType&&draft)}pointers.set(e.pointerId,[e.clientX,e.clientY]);lastMove=performance.now()});
canvas.addEventListener('pointermove',e=>{const old=pointers.get(e.pointerId);if(!old)return;const next=[e.clientX,e.clientY],dx=next[0]-old[0],dy=next[1]-old[1],now=performance.now(),dt=Math.max(8,now-lastMove);lastMove=now;if(Math.abs(dx)+Math.abs(dy)>2)drag=true;if(pointers.size===1&&dragDraft){moveDraft(...screenPoint(e.clientX,e.clientY));vx=vy=0}else if(pointers.size===1){pan(dx,dy);vx=.5*vx+.5*dx/dt;vy=.5*vy+.5*dy/dt}else if(pointers.size===2){drag=true;vx=vy=0;const other=[...pointers].find(([id])=>id!==e.pointerId)[1],before=Math.hypot(old[0]-other[0],old[1]-other[1]),after=Math.hypot(next[0]-other[0],next[1]-other[1]);if(before>4)setZoom(view.zoom*after/before);pan(dx/2,dy/2)}pointers.set(e.pointerId,next)});
function end(e){if(!pointers.has(e.pointerId))return;pointers.delete(e.pointerId);if(!pointers.size&&!drag&&e.type==='pointerup'){selected=screenPoint(e.clientX,e.clientY);if(grid&&buildType){moveDraft(...selected)}else if(!grid&&!inspect&&!woodMode&&view.zoom>=4){manageAt(...selected)}else if(woodMode){const s=inspectAt(...selected),id=Math.floor(selected[0]/96)+':'+Math.floor(selected[1]/96),now=Date.now(),old=states[id],left=old?.until>now?old.left:20;if(s.forest&&left>0){wood+=Math.min(left,5);states[id]={left:Math.max(0,left-5),until:now+300000};try{localStorage.setItem('ver-sacrum-def:nature:v3',JSON.stringify({wood,zones:Object.entries(states)}))}catch{}$('nature-note').textContent='+5 legna'}else $('nature-note').textContent='Nessun legno disponibile'}dirty=true}if(performance.now()-lastMove>100||e.type!=='pointerup')vx=vy=0}
for(const type of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(type,end);
canvas.addEventListener('wheel',e=>{e.preventDefault();setZoom(view.zoom*Math.exp(-e.deltaY*.0015))},{passive:false});
$('epoch').onclick=()=>{ancient=!ancient;hydro=makeHydro(ancient?historicalRivers(coast.rivers,forward,inverse):coast.rivers);riverKey='';treeKey='';$('epoch').textContent=ancient?'1000 a.C.':'Oggi';$('epoch').title=ancient?historyNote:'Rete moderna Natural Earth';$('geo-source').textContent=ancient?'1000 a.C. indicativo · Po ricostruito':'Idrografia moderna · Natural Earth';dirty=true};
$('plus').onclick=()=>setZoom(view.zoom*1.7);$('minus').onclick=()=>setZoom(view.zoom/1.7);$('gamezoom').onclick=()=>setZoom(VILLAGE_ZOOM);$('reset').onclick=()=>{view.x=0;view.y=-50000;setZoom(Math.min(W,H)/1350000)};$('forest').onclick=()=>{[view.x,view.y]=start;setZoom(4)};$('iso').onclick=()=>{view.iso=!view.iso;$('iso').textContent=view.iso?'Rombi':'Quadrati';$('iso').setAttribute('aria-pressed',String(view.iso));dirty=true};$('relief').onclick=()=>{view.tilt=!view.tilt;$('relief').setAttribute('aria-pressed',String(view.tilt));dirty=true};
$('grid').onclick=()=>{if(view.zoom<4)return;grid=!grid;if(grid){inspect=false;woodMode=false;$('inspect').setAttribute('aria-pressed','false');$('chop').setAttribute('aria-pressed','false')}syncBuild();dirty=true};$('inspect').onclick=()=>{grid=false;syncBuild();inspect=!inspect;woodMode=false;$('inspect').setAttribute('aria-pressed',String(inspect));$('chop').setAttribute('aria-pressed','false');dirty=true};$('chop').onclick=()=>{grid=false;syncBuild();woodMode=!woodMode;inspect=false;$('chop').setAttribute('aria-pressed',String(woodMode));$('inspect').setAttribute('aria-pressed','false');dirty=true};$('fs').onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}catch{}};
window.VerSacrumTerrain=Object.freeze({at:inspectAt,canBuild:(x,y,w=20,h=20)=>[[0,0],[-w/2,-h/2],[w/2,-h/2],[-w/2,h/2],[w/2,h/2]].every(([a,b])=>inspectAt(x+(view.iso?(a-b)*Math.SQRT1_2:a),y+(view.iso?(a+b)*Math.SQRT1_2:b)).build),segmentWalkable:(ax,ay,bx,by)=>{const n=Math.max(1,Math.ceil(Math.hypot(bx-ax,by-ay)/2.5));if(n>2048)return false;for(let i=0;i<=n;i++){const x=ax+(bx-ax)*i/n,y=ay+(by-ay)*i/n,[a,b]=toGrid(x,y);if(!inspectAt(x,y).walk||occupied.has(Math.floor(a)+':'+Math.floor(b)))return false;}return true}});
window.addEventListener('resize',resize);resize();$('status').hidden=true;$('geo-source').textContent='1000 a.C. indicativo · Po ricostruito';$('epoch').title=historyNote;
let visibleWater=false,lastWaterFrame=0;
function detectWater(){if(view.zoom<.035)return false;const sx=W/view.zoom*.65,sy=H/view.zoom*.95;for(let j=-2;j<=2;j++)for(let i=-2;i<=2;i++){const x=view.x+i*sx/2,y=view.y+j*sy/2;if(waterAt(x,y)||hydro.at(x,y).river)return true}return false}
function loop(now){requestAnimationFrame(loop);const dt=Math.min(32,now-lastFrame||16);lastFrame=now;if(!pointers.size&&Math.hypot(vx,vy)>.03){pan(vx*dt,vy*dt);const decay=Math.exp(-dt/110);vx*=decay;vy*=decay}if(dirty){dirty=false;uniforms.waterTime.value=now/1000;cameraUpdate();updateRiver();updateTrees();updateBuildings();updateVillager();visibleWater=detectWater();renderer.render(scene,camera);fps=lastRender&&now-lastRender<250?fps*.85+.15*1000/Math.max(1,now-lastRender):0;lastRender=now;hud(now)}else if(visibleWater&&now-lastWaterFrame>=1000/24){lastWaterFrame=now;uniforms.waterTime.value=now/1000;renderer.render(scene,camera)}if(!pointers.size)stream()}
requestAnimationFrame(loop);
