import {gestureAction,stickVector,miniPoint} from './mobile-input.mjs?v=040';
import * as EG from './early-game.mjs?v=066';
import {mannequin,animateMannequin} from './gaia-mannequin.mjs?v=039';
import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js';
import {makeHydro,habitat,resources} from './gaia-ecology.mjs?v=018';
import {historicalRivers,historyNote} from './gaia-history.mjs?v=020';
import {catalog as baseCatalog,earlyGenericCatalog as genericCatalog,specialCatalog,housingDefinition,totemDefinition,validateTotem,earlySizes as sizes,qualities,wallMaterials,toGrid,toWorld,footprint,cells,validateLevelled,foundationProfile,foundationLayout,FOUNDATION_RULES,model,buildingMaterial} from './gaia-buildings.mjs?v=049';
const catalog=[...baseCatalog.filter(d=>!d.generic),...genericCatalog,totemDefinition];
const $=id=>document.getElementById(id),EXT=1e6,REG=4096,PACK=528,PAD=8,AT=PACK*3,STEP=8;
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),R=6371008.8;
function forward(lon,lat){const p=lat*Math.PI/180,l=(lon-12.5)*Math.PI/180,p0=42*Math.PI/180,c=Math.acos(clamp(Math.sin(p0)*Math.sin(p)+Math.cos(p0)*Math.cos(p)*Math.cos(l),-1,1)),k=c<1e-8?1:c/Math.sin(c);return [R*k*Math.cos(p)*Math.sin(l),R*k*(Math.cos(p0)*Math.sin(p)-Math.sin(p0)*Math.cos(p)*Math.cos(l))]}
function inverse(x,y){const r=Math.hypot(x,y),c=r/R,p0=42*Math.PI/180;if(r<1)return [12.5,42];return [12.5+Math.atan2(x*Math.sin(c),r*Math.cos(p0)*Math.cos(c)-y*Math.sin(p0)*Math.sin(c))*180/Math.PI,Math.asin(Math.cos(c)*Math.sin(p0)+y*Math.sin(c)*Math.cos(p0)/r)*180/Math.PI]}
const canvas=$('map'),renderer=new THREE.WebGLRenderer({canvas,antialias:false,powerPreference:'high-performance'});
renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.5));renderer.setClearColor(0x426d78);
const scene=new THREE.Scene(),camera=new THREE.OrthographicCamera(),ray=new THREE.Raycaster(),ptr=new THREE.Vector2();
const VILLAGE_ZOOM=16,MAX_ZOOM=32;
const start=forward(13.45,42.25),view={x:start[0],y:start[1],zoom:VILLAGE_ZOOM,tilt:true,iso:true};
let W=1,H=1,dirty=true,lastFrame=0,fps=0,lastHUD=0,lastRender=0,grid=false,inspect=false,selected=null;
const coast=await loadCoast(),national=await loadNational(),atlasData=new Uint8Array(AT*AT*4),atlas=new THREE.DataTexture(atlasData,AT,AT);
let ancient=true,hydro=makeHydro(historicalRivers(coast.rivers,forward,inverse));
atlas.minFilter=atlas.magFilter=THREE.NearestFilter;atlas.generateMipmaps=false;atlas.colorSpace=THREE.NoColorSpace;atlas.needsUpdate=true;
let gameplaySampling=false;
const local=new Map(),failed=new Map(),pending=new Map();let ai=0,aj=0,atlasDirty=true,workerBusy=false,terrainRevision=0;
const worker=new Worker('./gaia-data-worker.js?v=029');
worker.onmessage=e=>{workerBusy=false;const p=e.data;pending.delete(p.id);if(p.error){failed.set(p.id,Date.now()+60000);while(failed.size>64)failed.delete(failed.keys().next().value)}else{local.set(p.id,p);terrainRevision++;while(local.size>18)local.delete(local.keys().next().value);atlasDirty=true;treeKey=''}dirty=true;stream()};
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
function read(x,y){const i=Math.floor(x/REG),j=Math.floor(y/REG),p=local.get(i+':'+j);let data,u,v,n;if(p&&(view.zoom>=.045||gameplaySampling)){data=p.data;n=PACK;u=clamp(Math.floor((x-i*REG)/STEP)+PAD,0,n-1);v=clamp(Math.floor(((j+1)*REG-y)/STEP)+PAD,0,n-1)}else{data=national.bytes;n=2048;u=clamp(Math.floor((x+EXT)/2e6*n),0,n-1);v=clamp(Math.floor((EXT-y)/2e6*n),0,n-1)}let a=(v*n+u)*4;if(!data[a+2]&&p){data=national.bytes;n=2048;u=clamp(Math.floor((x+EXT)/2e6*n),0,n-1);v=clamp(Math.floor((EXT-y)/2e6*n),0,n-1);a=(v*n+u)*4}return {height:data[a+2]===41||!data[a+2]?0:Math.max(0,data[a]*256+data[a+1]-12000),code:data[a+2],local:!!p&&(view.zoom>=.045||gameplaySampling)}}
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
if(gridOn>.5){float m=gridOn>1.5?2.5:5.;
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
function cameraUpdate(){const z=view.zoom,span=H/z,aspect=W/H,{pitch,yaw}=projection(),base=read(view.x,view.y).height,dist=Math.max(10000,span*3);camera.left=-span*aspect/2;camera.right=span*aspect/2;camera.top=span/2;camera.bottom=-span/2;camera.near=.1;camera.far=dist*2+20000;camera.position.set(Math.sin(yaw)*Math.cos(pitch)*dist,Math.sin(pitch)*dist,Math.cos(yaw)*Math.cos(pitch)*dist);camera.lookAt(0,0,0);camera.updateProjectionMatrix();camera.updateMatrixWorld();mesh.geometry=z<.035?coarseGeo:fineGeo;uniforms.center.value.set(view.x,view.y);uniforms.extent.value=Math.max(Math.max(W,H)/z*1.05,(Math.abs(Math.cos(yaw))*W+Math.abs(Math.sin(yaw))*H/Math.sin(pitch))/(2*z),(Math.abs(Math.sin(yaw))*W+Math.abs(Math.cos(yaw))*H/Math.sin(pitch))/(2*z))+Math.min(1200,span*.4);uniforms.baseHeight.value=base;uniforms.vertical.value=view.tilt&&z>=.035?1.35:0;sea.scale.setScalar(uniforms.extent.value*2);sea.position.y=-base*uniforms.vertical.value-.5;uniforms.detail.value=z;uniforms.localOn.value=z>=.045?1:0;uniforms.gridOn.value=grid&&z>=4?(buildType?.micro?2:1):0;uniforms.gridIso.value=view.iso?1:0;const i=Math.floor(view.x/REG)-1,j=Math.floor(view.y/REG)-1;if(i!==ai||j!==aj){ai=i;aj=j;atlasDirty=true}if(atlasDirty&&z>=.045)rebuildAtlas();uniforms.atlasOrigin.value.set(ai,aj)}
// The simulation is independent of Three.js; views are disposable.
let game=null,selection=EG.emptySelection(),draft=null,ghost=null,buildType=null,builderId=null,chooser=false;
const unitViews=new Map(),buildingViews=new Map(),buildingRoot=new THREE.Group(),unitRoot=new THREE.Group();
scene.add(buildingRoot,unitRoot);
const occupied=new Set();
function constructionLots(){const lots=new Set(occupied);for(const f of game?.fields??[])for(const [i,j] of cells({w:1,h:1},f.a,f.b,.5))lots.add(i+':'+j);return lots}
const definition=b=>catalog.find(d=>d.id===b.catalogId);
function gameTerrain(x,y){gameplaySampling=true;try{return inspectAt(x,y)}finally{gameplaySampling=false}}
function lotContains(def,a,b,x,y){const [i,j]=toGrid(x,y);return i>=a&&i<a+def.w&&j>=b&&j<b+def.h}
function reserveSet(){occupied.clear();for(const b of game?.buildings||[])for(const [i,j] of cells(definition(b),b.a,b.b,.5))occupied.add(i+':'+j)}
function walkAt(x,y,extra=null){
 const t=gameTerrain(x,y),[a,b]=toGrid(x,y);
 if(!t.code||!t.walk||extra&&lotContains(extra.def,extra.a,extra.b,x,y))return false;
 if(!occupied.has(Math.floor(a*2)/2+':'+Math.floor(b*2)/2))return true;
 // Completed plaza remains reserved for construction but walkable around the post.
 const v=game?.village;
 return !!v&&a>=v.centerA-1&&a<v.centerA+1&&b>=v.centerB-1&&b<v.centerB+1&&Math.hypot(a-v.centerA,b-v.centerB)*5>=.8;
}
function segmentAt(ax,ay,bx,by,extra=null){
 const n=Math.max(1,Math.ceil(Math.hypot(bx-ax,by-ay)/.75));if(n>2048)return false;
 for(let i=0;i<=n;i++)if(!walkAt(ax+(bx-ax)*i/n,ay+(by-ay)*i/n,extra))return false;
 return true;
}
function accessPoints(b){
 const d=definition(b),a=b.a,c=b.b;
 // Distinct approach slots, one every 1.25 m. Sites expose their full perimeter.
 const slots=n=>Array.from({length:Math.max(1,Math.floor(n*4))},(_,i)=>(i+.5)/4);
 const front=slots(d.w).map(i=>[a+i,c-.25]);
 const sides=[...slots(d.h).flatMap(j=>[[a-.25,c+j],[a+d.w+.25,c+j]]),...slots(d.w).map(i=>[a+i,c+d.h+.25])];
 return [...front,...(b.status==='site'||EG.isHousing(b)||EG.isTotem(b)?sides:[])].map(([i,j])=>{const [x,y]=toWorld(i,j);return {x,y}});
}
// Road topology is local and derived from buildings and the current walkable terrain.
// Rebuild only on relevant changes; do not mutate geography or serialize geometry.
let villageTrails=[],trailKey='',trailRevision=0,trailBins=new Map();
const trailBinSize=4;
function trailWalk(x,y){const t=gameTerrain(x,y);return t.local&&t.walk&&!t.water&&walkAt(x,y)}
function trailSegment(ax,ay,bx,by){const n=Math.max(1,Math.ceil(Math.hypot(bx-ax,by-ay)/.75));for(let i=0;i<=n;i++)if(!trailWalk(ax+(bx-ax)*i/n,ay+(by-ay)*i/n))return false;return true}
function isDirtPath(x,y){
 const v=game?.village;if(!v)return false;
 const [a,b]=toGrid(x,y);
 if(a>=v.centerA-1&&a<v.centerA+1&&b>=v.centerB-1&&b<v.centerB+1)return Math.hypot(a-v.centerA,b-v.centerB)*5>=.8;
 const segs=trailBins.get(Math.floor(x/trailBinSize)+':'+Math.floor(y/trailBinSize));if(!segs)return false;
 return segs.some(([p,q])=>{const dx=q.x-p.x,dy=q.y-p.y,d=dx*dx+dy*dy,t=d?clamp(((x-p.x)*dx+(y-p.y)*dy)/d,0,1):0;return Math.hypot(x-p.x-t*dx,y-p.y-t*dy)<=EG.CONFIG.pathHalfWidth})
}
function refreshTrails(){
 const v=game?.village,key=v?[game.seed,v.totemId,v.centerA,v.centerB,terrainRevision,ancient,game.buildings.map(b=>[b.id,b.a,b.b,b.status].join(':')).join('|'),game.depots?.filter(d=>d.warehouse).map(d=>[d.id,d.x,d.y,EG.depotFootprint(d)].join(':')).join('|')].join(';'):'none';
 if(key===trailKey)return false;trailKey=key;
 villageTrails=EG.makeVillagePaths(game,world);trailBins=new Map();const r=EG.CONFIG.pathHalfWidth;
 for(const t of villageTrails)for(let i=1;i<t.points.length;i++){const p=t.points[i-1],q=t.points[i];for(let x=Math.floor((Math.min(p.x,q.x)-r)/trailBinSize);x<=Math.floor((Math.max(p.x,q.x)+r)/trailBinSize);x++)for(let y=Math.floor((Math.min(p.y,q.y)-r)/trailBinSize);y<=Math.floor((Math.max(p.y,q.y)+r)/trailBinSize);y++){const k=x+':'+y;if(!trailBins.has(k))trailBins.set(k,[]);trailBins.get(k).push([p,q])}}
 trailRevision++;dirty=true;return true;
}
function marineAccess(x,y,shoreOnly=false){
 const t=gameTerrain(x,y);if(!t.local||!t.walk||t.water||t.height>20||t.river.river)return false;
 const limit=shoreOnly?24:64;for(let r=8;r<=limit;r+=8)for(let i=0;i<8;i++){const a=i*Math.PI/4,X=x+Math.cos(a)*r,Y=y+Math.sin(a)*r,s=gameTerrain(X,Y);if(s.local&&s.water&&!s.river.river&&!coastLand(X,Y))return true}
 return false;
}
const world={
 trails:()=>villageTrails,road:isDirtPath,trailWalk,trailSegment,
 walk:(x,y)=>walkAt(x,y),segment:(a,b,c,d)=>segmentAt(a,b,c,d),
 forest:(x,y)=>{const t=gameTerrain(x,y);return !!t.code&&t.forest&&t.walk},
 stone:(x,y)=>{const t=gameTerrain(x,y);return !!t.local&&t.walk&&!t.water&&t.resources.includes('pietra')},
 fiber:(x,y)=>{const t=gameTerrain(x,y);return !!t.local&&t.walk&&!t.water&&t.resources.includes('fibre')},
 wild:(x,y)=>{const t=gameTerrain(x,y);return !!t.local&&t.walk&&!t.water&&t.resources.includes('cibo')},
 seed:(x,y)=>{const t=gameTerrain(x,y);return !!t.local&&t.walk&&!t.water&&['Prateria','Macchia'].includes(t.biome)&&t.resources.includes('cibo')},
 fieldAllowed:(a,b)=>{const lots=constructionLots();for(const [i,j] of cells({w:1,h:1},a,b,.5))if(lots.has(i+':'+j))return false;for(let i=0;i<=4;i++)for(let j=0;j<=4;j++){const [x,y]=toWorld(a+i/4,b+j/4),t=gameTerrain(x,y);if(!t.local||!t.build||t.forest||t.water||t.slope>12)return false}return !game.depots.some(d=>{const [i,j]=toGrid(d.x,d.y),dx=i-Math.max(a,Math.min(a+1,i)),dy=j-Math.max(b,Math.min(b+1,j));return Math.hypot(dx,dy)*5<=EG.depotFootprint(d)})},
 sea:(x,y)=>{const t=gameTerrain(x,y);return t.local&&t.water&&!t.river.river&&!coastLand(x,y)},
 shore:(x,y)=>{const t=gameTerrain(x,y);return t.local&&t.walk&&!t.water&&!t.river.river&&t.height<8&&t.slope<12&&walkAt(x,y)},
 fish:(x,y)=>marineAccess(x,y),shell:(x,y)=>marineAccess(x,y,true),
 faunaHabitat:(x,y)=>{const t=gameTerrain(x,y);if(!t.local)return undefined;if(!t.walk||t.water||game?.buildings.some(b=>{const [X,Y]=toWorld(b.a+.5,b.b+.5);return Math.hypot(X-x,Y-y)<15}))return null;if(t.biome==='Bosco montano'||t.biome==='Bosco collinare')return 'deer';if(t.biome==='Bosco mediterraneo'||t.biome==='Macchia'||t.biome==='Zona ripariale')return 'boar';return null},
 access:accessPoints,validate:(d,a,b)=>d.totem?validateTotem(d,a,b,constructionLots(),gameTerrain,.5):validateLevelled(d,a,b,constructionLots(),gameTerrain,foundationTerrainHeight,.5),
 unitOnLot:(g,d,a,b)=>g.units.some(u=>!u.inside&&lotContains(d,a,b,u.x,u.y)),
 depotOnLot:(g,d,a,b)=>(g.depots||[]).some(p=>{// Collection points and covered warehouses both reserve a circular pad.
 const [i,j]=toGrid(p.x,p.y),dx=i-Math.max(a,Math.min(a+d.w,i)),dy=j-Math.max(b,Math.min(b+d.h,j));return Math.hypot(dx,dy)*5<=EG.depotFootprint(p)}),
 depotAllowed:(x,y)=>{const t=gameTerrain(x,y),[a,b]=toGrid(x,y);return t.local&&t.walk&&!t.water&&!constructionLots().has(Math.floor(a*2)/2+':'+Math.floor(b*2)/2)&&!(game?.fields??[]).some(f=>{const dx=a-Math.max(f.a,Math.min(f.a+1,a)),dy=b-Math.max(f.b,Math.min(f.b+1,b));return Math.hypot(dx,dy)*5<=EG.CONFIG.depotRadius})},
 warehouseAllowed:(d,radius=EG.depotFootprint(d))=>{if(game.depots.some(o=>o!==d&&Math.hypot(o.x-d.x,o.y-d.y)<EG.depotFootprint(o)+radius))return false;const [a,b]=toGrid(d.x,d.y);if((game.fields??[]).some(f=>Math.hypot(a-Math.max(f.a,Math.min(f.a+1,a)),b-Math.max(f.b,Math.min(f.b+1,b)))*5<=radius))return false;for(let dx=-radius;dx<=radius;dx+=.5)for(let dy=-radius;dy<=radius;dy+=.5){if(Math.hypot(dx,dy)>radius)continue;const x=d.x+dx,y=d.y+dy,t=gameTerrain(x,y);if(!t.local||!t.build||!walkAt(x,y))return false}return true},
 withLot:(def,a,b)=>({...world,walk:(x,y)=>walkAt(x,y,{def,a,b}),segment:(x,y,X,Y)=>segmentAt(x,y,X,Y,{def,a,b})})
};
function disposeObject(o){o.traverse(v=>{v.geometry?.dispose();if(v.material){for(const m of Array.isArray(v.material)?v.material:[v.material])m.dispose()}});o.removeFromParent()}
function makeUnitView(u){
 const root=new THREE.Group(),body=mannequin(THREE),ring=new THREE.Mesh(new THREE.RingGeometry(.52,.63,24),new THREE.MeshBasicMaterial({color:0xc2e08a,side:THREE.DoubleSide}));ring.rotation.x=-Math.PI/2;ring.position.y=.045;const boat=new THREE.Group(),hull=new THREE.Mesh(new THREE.SphereGeometry(1,12,8),new THREE.MeshLambertMaterial({color:0x735137}));hull.scale.set(.65,.24,1.5);hull.position.y=.12;boat.add(hull);const deck=new THREE.Mesh(new THREE.BoxGeometry(.8,.10,1.85),new THREE.MeshLambertMaterial({color:0xb68b56}));deck.position.y=.24;boat.add(deck);boat.visible=false;root.add(body,ring,boat);unitRoot.add(root);unitViews.set(u.id,{root,body,ring,boat,lastX:u.x,lastY:u.y,phase:0,mode:null,lastPoseTime:0,transitionUntil:0});return unitViews.get(u.id)
}
// Animation is purely visual: phase advances by metres actually travelled, not by frame count.
const outdoorRest=u=>u.resting&&!u.inside&&u.order?.type!=='rest';
// Simple local animal placeholders; no additional national-scale meshes.
const faunaViews=new Map();
function makeFaunaView(a){
 const root=new THREE.Group(),mat=new THREE.MeshLambertMaterial({color:a.kind==='deer'?0x95764e:0x5c5140}),dark=new THREE.MeshLambertMaterial({color:0x493a2a});
 for(let j=0;j<a.count;j++){
  const group=new THREE.Group(),theta=j*2.39996323,r=j?1.05*Math.sqrt(j):0;
  group.position.set(Math.cos(theta)*r,0,Math.sin(theta)*r);
  const add=(g,m,x,y,z)=>{const o=new THREE.Mesh(g,m);o.position.set(x,y,z);group.add(o);return o};
  const deer=a.kind==='deer',leg=deer?.65:.33,body=deer?.40:.36;
  const trunk=add(new THREE.SphereGeometry(1,8,6),mat,0,leg+body*.5,0);trunk.scale.set(.32,body,.66);
  const head=add(new THREE.SphereGeometry(.24,8,6),mat,0,leg+body+(deer?.3:0),-.63);head.scale.set(.72,1,1.3);
  for(const x of [-.21,.21])for(const z of [-.37,.37])add(new THREE.CylinderGeometry(.055,.065,leg,5),dark,x,leg*.5,z);
  for(const x of [-.13,.13]){const ear=add(new THREE.ConeGeometry(.075,.20,5),mat,x,head.position.y+.20,-.61);ear.rotation.z=x<0?.45:-.45}
  if(deer)for(const x of [-.14,.14]){const antler=add(new THREE.CylinderGeometry(.018,.035,.28,5),dark,x,head.position.y+.32,-.59);antler.rotation.z=x<0?.6:-.6}
  root.add(group);
 }
 scene.add(root);return {root,count:a.count};
}
function updateFaunaView(){
 const visible=(game?.fauna||[]).filter(a=>a.count&&Math.hypot(a.x-view.x,a.y-view.y)<Math.max(W,H)/view.zoom*1.6&&view.zoom>=.8),ids=new Set(visible.map(a=>a.id));
 for(const [id,m] of faunaViews)if(!ids.has(id)){disposeObject(m.root);faunaViews.delete(id)}
 for(const a of visible){let m=faunaViews.get(a.id);if(m&&m.count!==a.count){disposeObject(m.root);faunaViews.delete(a.id);m=null}if(!m){m=makeFaunaView(a);faunaViews.set(a.id,m)}
  m.root.position.set(a.x-view.x,(surfaceHeight(a.x,a.y)-uniforms.baseHeight.value)*uniforms.vertical.value+.025,-(a.y-view.y));m.root.rotation.y=Math.atan2(Math.cos(a.angle),-Math.sin(a.angle));
 }
}
function updateVillager(now){
 const ids=new Set((game?.units||[]).map(u=>u.id));
 for(const [id,v] of unitViews)if(!ids.has(id)){disposeObject(v.root);unitViews.delete(id)}
 for(const u of game?.units||[]){
  const v=unitViews.get(u.id)||makeUnitView(u),dx=u.x-view.x,dy=u.y-view.y;
  const travelled=Math.hypot(u.x-v.lastX,u.y-v.lastY);v.lastX=u.x;v.lastY=u.y;
  const wasVisible=v.root.visible;
  v.root.visible=!u.inside&&view.zoom>=.8&&Math.abs(dx)<W/view.zoom&&Math.abs(dy)<H/view.zoom*2;
  v.ring.visible=selection.units.includes(u.id);
  if(!v.root.visible){v.mode=null;continue}
  const ground=u.voyage&&world.sea(u.x,u.y)?0:surfaceHeight(u.x,u.y),vertical=uniforms.vertical.value;
  v.root.position.set(dx,(ground-uniforms.baseHeight.value)*vertical+.025,-dy);
  v.boat.visible=!!u.voyage;v.body.position.y=u.voyage?.phase==='sea'?.35:0;v.ring.scale.setScalar(u.voyage?2:1);
  const p=u.voyage?.path?.[0]??u.order?.path?.[0],moving=!!p&&Math.hypot(p.x-u.x,p.y-u.y)>.001;
  if(moving){v.body.rotation.y=Math.atan2(p.x-u.x,-(p.y-u.y));v.phase=(v.phase+travelled*Math.PI*2/1.35)%(Math.PI*2)}
  v.boat.rotation.y=v.body.rotation.y;
  const mode=u.voyage?'idle':outdoorRest(u)?'sleep':moving?'walk':!u.resting&&['gather','build','housing','warehouse','practice','hunt','plant','harvest'].includes(u.order?.type)?'work':'idle';
  const elapsed=Math.max(0,Math.min(100,now-v.lastPoseTime||16));v.lastPoseTime=now;
  if(mode!==v.mode){v.transitionUntil=v.mode===null||!wasVisible?0:now+280;v.mode=mode;if(mode==='idle')v.phase=0;}
  let slope={tilt:0,offset:0};
  if(mode==='sleep'){
   // Fit the lying body to the local rendered terrain without changing gameplay coordinates.
   const yaw=v.body.rotation.y,sx=Math.sin(yaw),sy=-Math.cos(yaw),r=.8;
   const feet=surfaceHeight(u.x+sx*r,u.y+sy*r),head=surfaceHeight(u.x-sx*r,u.y-sy*r);
   slope.tilt=Math.atan2((head-feet)*vertical,2*r);
   slope.offset=Math.max(0,((head+feet)*.5-ground)*vertical);
  }
  const blending=now<v.transitionUntil,blend=blending?1-Math.exp(-elapsed/65):1;
  animateMannequin(v.body,mode,mode==='work'?now*.007:v.phase,slope,blend);
  if(blending&&$('start-game').hidden)dirty=true;
 }
}

// A stone prism extends below the lowest sampled ground; a thin cap meets the floor.
function attachFoundation(root,def,preview=false){
 const r=FOUNDATION_RULES,w=def.w*5*.94,d=def.h*5*.94;
 const mat=buildingMaterial(THREE,0x8c8981,'stone',preview);
 const prism=new THREE.Mesh(new THREE.BoxGeometry(w,1,d),mat);
 const cap=new THREE.Mesh(new THREE.BoxGeometry(w,r.cap,d),mat);
 cap.position.y=-r.cap/2;root.add(prism,cap);root.userData.foundation=prism;
 if(preview)root.userData.materials.push(mat);
}
function positionOnFoundation(root,def,a,b,x,y){
 if(def.totem){
  const base=surfaceHeight(x,y),v=uniforms.vertical.value,c=Math.SQRT1_2;
  root.position.set(x-view.x,(base-uniforms.baseHeight.value)*v+.035,-(y-view.y));
  root.traverse(o=>{if(!o.userData.totemGround)return;const pos=o.geometry.attributes.position;for(let i=0;i<pos.count;i++){const X=pos.getX(i),Z=pos.getZ(i);pos.setY(i,(surfaceHeight(x+(X+Z)*c,y+(X-Z)*c)-base)*v)}pos.needsUpdate=true;o.geometry.computeVertexNormals();o.geometry.computeBoundingSphere()});return;
 }
 const profile=foundationProfile(def,a,b,surfaceHeight);if(!profile)return;
 const v=uniforms.vertical.value,layout=foundationLayout(profile,v);
 root.position.set(x-view.x,(layout.top-uniforms.baseHeight.value)*v+FOUNDATION_RULES.clearance,-(y-view.y));
 const prism=root.userData.foundation;if(prism){prism.scale.y=layout.depth;prism.position.y=layout.center;}
}
function foundationTerrainHeight(x,y){gameplaySampling=true;try{return groundDEM(x,y)}finally{gameplaySampling=false}}
function makeBuildingView(b){
 const d=definition(b),root=new THREE.Group();
 if(d.totem){const frame=model(THREE,d,b.status==='site');if(b.status==='site')for(const m of frame.userData.materials){m.opacity=.45;m.depthWrite=false}root.add(frame)}else if(b.status==='site'){
  const base=new THREE.Mesh(new THREE.BoxGeometry(d.w*5*.87,.18,d.h*5*.87),buildingMaterial(THREE,0x80674d,'earth'));base.position.y=.09;root.add(base);
  for(const x of [-d.w*2,d.w*2])for(const z of [-d.h*2,d.h*2]){const stake=new THREE.Mesh(new THREE.BoxGeometry(.13,.9,.13),buildingMaterial(THREE,0x6e533c,'wood'));stake.position.set(x,.45,z);root.add(stake)}
  const frame=model(THREE,d,true,b.huts);frame.traverse(o=>{if(o.material){o.material.opacity=.24;o.material.depthWrite=false}});root.add(frame);
 }else{
  root.add(model(THREE,d,false,b.huts));

 }
 if(!d.totem)attachFoundation(root,d);root.rotation.y=Math.PI/4;root.userData.buildingId=b.id;buildingRoot.add(root);
 const v={root,status:b.status,huts:b.huts?.join(',')};buildingViews.set(b.id,v);return v;
}
function removeGhost(){if(ghost){disposeObject(ghost);ghost=null}}
let depotPlacement=false,fiberPlacement=false,foodPlacement=null,farmPlacement=false,nauticalPlacement=null;
function cancelDraft(){nauticalPlacement=null;depotPlacement=false;fiberPlacement=false;foodPlacement=null;farmPlacement=false;draft=null;buildType=null;builderId=null;chooser=false;grid=false;removeGhost();$('build-menu').hidden=true;$('build-confirm').hidden=true;dirty=true}
const selectedCrew=()=>game?.units.filter(u=>selection.units.includes(u.id)&&EG.availableWorker(u)&&!EG.busyBuilder(u))||[];
const selectedBuilder=()=>selectedCrew().find(EG.canBuild)||null;
function openChooser(){const u=selectedBuilder();if(!EG.canBuild(u)||EG.busyBuilder(u))return;cancelDraft();$('build-totem').hidden=!game.logistics;$('build-totem').disabled=EG.hasTotem(game);chooser=true;builderId=u.id;$('build-menu').hidden=false;$('build-catalog').hidden=false;$('build-status').textContent='Scegli una struttura · '+selectedCrew().length+' giovani disponibili';$('build-confirm').hidden=true;updateChoice();renderPanel(true)}
function chooseBuilding(def){
 if(!def)return;
 const u=selectedBuilder();if(!chooser||!EG.canBuild(u)||u.id!==builderId)return;
 removeGhost();buildType=def;draft=null;grid=true;ghost=model(THREE,def,true);if(!def.totem)attachFoundation(ghost,def,true);if(EG.buildCost(def)===null)for(const m of ghost.userData.materials){m.opacity=.92;m.depthWrite=true;}ghost.rotation.y=Math.PI/4;ghost.visible=false;scene.add(ghost);$('build-catalog').hidden=true;$('build-confirm').hidden=false;$('confirm-build').disabled=true;$('build-status').textContent=def.name+' · Tocca la mappa'+(EG.buildCost(def)===null?' · solo anteprima':'');$('confirm-build').textContent=EG.buildCost(def)===null?'Solo anteprima':'✓ Piazza edificio';if(view.zoom<4)setZoom(VILLAGE_ZOOM);dirty=true;
}
function moveDraft(x,y){if(!buildType)return;draft=footprint(buildType,x,y);dirty=true}
const smooth=t=>t*t*(3-2*t);
function groundDEM(x,y){const s=read(x,y),d=s.local&&s.code?8:976.5625,o=d===8?4:-1000000+976.5625*.5,qx=Math.floor((x-o)/d)*d+o,qy=Math.floor((y-o)/d)*d+o,fx=smooth((x-qx)/d),fy=smooth((y-qy)/d);const a=read(qx,qy).height,b=read(qx+d,qy).height,c=read(qx,qy+d).height,e=read(qx+d,qy+d).height;return (a*(1-fx)+b*fx)*(1-fy)+(c*(1-fx)+e*fx)*fy}
function groundVertex(x,y){return waterAt(x,y)?0:groundDEM(x,y)}
function surfaceHeight(x,y){const extent=uniforms.extent.value,n=view.zoom<.035?64:128,step=2*extent/n,x0=view.x-extent,y0=view.y-extent,ix=Math.floor((x-x0)/step),iy=Math.floor((y-y0)/step),qx=x0+ix*step,qy=y0+iy*step,u=(x-qx)/step,v=(y-qy)/step;const a=groundVertex(qx,qy),b=groundVertex(qx+step,qy),c=groundVertex(qx,qy+step),d=groundVertex(qx+step,qy+step);return v<=u?a+(b-a)*u+(d-b)*v:a+(d-c)*u+(c-a)*v}
function buildingElevation(def,a,b){return foundationProfile(def,a,b,surfaceHeight)?.max??0}
const depotViews=new Map();
function updateDepots(){
 const depots=game?.depots||[],ids=new Set(depots.map(d=>d.id));
 for(const [id,m] of depotViews)if(!ids.has(id)){disposeObject(m.root);depotViews.delete(id)}
 for(const d of depots){let m=depotViews.get(d.id);if(!m){const root=new THREE.Group(),pad=new THREE.Mesh(new THREE.RingGeometry(1.65,2,24),new THREE.MeshBasicMaterial({color:0xc9ae75,side:THREE.DoubleSide}));pad.rotation.x=-Math.PI/2;pad.position.y=.07;root.add(pad);const pile=new THREE.Mesh(new THREE.BoxGeometry(1.25,.25,1.1),new THREE.MeshLambertMaterial({color:0x85603c}));pile.position.x=-.58;root.add(pile);const stone=new THREE.Mesh(new THREE.DodecahedronGeometry(.55,0),new THREE.MeshLambertMaterial({color:0x858580}));stone.position.set(.62,.42,0);root.add(stone);scene.add(root);m={root,pile,pad,stone,shelter:null,shelterState:''};depotViews.set(d.id,m)}const v=uniforms.vertical.value;m.root.visible=view.zoom>=.8&&Math.abs(d.x-view.x)<W/view.zoom&&Math.abs(d.y-view.y)<H/view.zoom*2;m.root.position.set(d.x-view.x,(surfaceHeight(d.x,d.y)-uniforms.baseHeight.value)*v+.03,-(d.y-view.y));const tier=EG.depotTier(d),state=d.warehouse?'complete:'+tier:d.upgradeJob?'site':'';if(m.shelterState!==state){if(m.shelter)disposeObject(m.shelter);m.shelter=null;m.shelterState=state;if(state){const group=new THREE.Group(),wood=buildingMaterial(THREE,0x765437,'wood',state==='site'),roof=buildingMaterial(THREE,0xa18b55,'straw',state==='site'),height=1.75+Math.max(0,tier-1)*.65;for(const x of [-1.22,1.22])for(const z of [-1.22,1.22]){const post=new THREE.Mesh(new THREE.CylinderGeometry(.075,.095,height,6),wood);post.position.set(x,height/2,z);group.add(post)}for(let i=1;i<tier;i++){const shelf=new THREE.Mesh(new THREE.BoxGeometry(2.45,.12,2.45),wood);shelf.position.y=1.1+(i-1)*.65;group.add(shelf)}const top=new THREE.Mesh(new THREE.ConeGeometry(1.75,.65,4),roof);top.rotation.y=Math.PI/4;top.position.y=height+.325;group.add(top);m.root.add(group);m.shelter=group}}m.pad.scale.setScalar(EG.depotFootprint(d)/EG.CONFIG.depotRadius);if(m.shelter){const r=(d.warehouse?d.footprintRadius??2:d.upgradeJob?.radius??2)/2;m.shelter.scale.set(r,1,r)}m.stone.visible=(d.stone??0)>0;m.stone.scale.y=Math.min(2.5,Math.max(1,(d.stone??0)/4));m.stone.position.y=.42*m.stone.scale.y;m.pile.visible=d.wood>0;m.pile.scale.y=Math.min(5,Math.max(1,d.wood/4));m.pile.position.y=.125*m.pile.scale.y;m.pad.material.color.setHex(selection.depot===d.id?0xc2e08a:EG.depotWeight(d)>=EG.depotCapacity(d)?0xd58548:0xc9ae75)}
}
const trailRoot=new THREE.Group();scene.add(trailRoot);
let trailMesh=null,trailMeshRevision=-1,trailSurfaceKey='',trailOrigin={x:0,y:0};
function updateTrailView(){
 if(trailMeshRevision!==trailRevision){
  if(trailMesh){disposeObject(trailMesh);trailMesh=null}trailMeshRevision=trailRevision;trailSurfaceKey='';
  if(villageTrails.length){
   const [x,y]=toWorld(game.village.centerA,game.village.centerB);trailOrigin={x,y};const pos=[],w=EG.CONFIG.pathHalfWidth;
   for(const trail of villageTrails)for(let i=1;i<trail.points.length;i++){
    const a=trail.points[i-1],b=trail.points[i],d=Math.hypot(b.x-a.x,b.y-a.y);if(d<1e-8)continue;
    const nx=-(b.y-a.y)/d*w,ny=(b.x-a.x)/d*w,n=Math.max(1,Math.ceil(d/.5));
    const point=(f,k)=>[a.x+(b.x-a.x)*f+nx*k-x,0,-(a.y+(b.y-a.y)*f+ny*k-y)];
    for(let j=0;j<n;j++){const l=point(j/n,-1),r=point(j/n,1),L=point((j+1)/n,-1),R=point((j+1)/n,1);pos.push(...l,...r,...L,...r,...R,...L)}
   }
   const geom=new THREE.BufferGeometry();geom.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
   trailMesh=new THREE.Mesh(geom,new THREE.MeshBasicMaterial({color:0x9b835b,side:THREE.DoubleSide,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1}));trailMesh.frustumCulled=false;trailRoot.add(trailMesh);
  }
 }
 if(!trailMesh)return;
 const rad=Math.max(W,H)/view.zoom*2+100;trailRoot.visible=view.zoom>=.2&&Math.abs(trailOrigin.x-view.x)<rad&&Math.abs(trailOrigin.y-view.y)<rad;
 if(!trailRoot.visible)return;
 trailRoot.position.set(trailOrigin.x-view.x,0,-(trailOrigin.y-view.y));
 const key=[view.x,view.y,view.zoom,view.tilt,W,H,terrainRevision,ancient].join(':');if(key===trailSurfaceKey)return;trailSurfaceKey=key;
 const p=trailMesh.geometry.attributes.position,base=uniforms.baseHeight.value,v=uniforms.vertical.value;
 for(let i=0;i<p.count;i++)p.setY(i,(surfaceHeight(trailOrigin.x+p.getX(i),trailOrigin.y-p.getZ(i))-base)*v+.045);p.needsUpdate=true;
}
// Fields reserve construction space but remain walkable. Render rows following terrain.
const fieldViews=new Map();
function updateFieldView(){
 const fields=(game?.fields??[]).filter(f=>Math.hypot(f.x-view.x,f.y-view.y)<Math.max(W,H)/view.zoom*1.6&&view.zoom>=.2),ids=new Set(fields.map(f=>f.id));
 for(const [id,m] of fieldViews)if(!ids.has(id)){disposeObject(m.root);fieldViews.delete(id)}
 for(const f of fields){
  let m=fieldViews.get(f.id);if(!m){const root=new THREE.Group(),pos=[],add=(a,b)=>{const [x,y]=toWorld(a,b);pos.push(x-f.x,0,-(y-f.y))};
   for(let i=0;i<8;i++)for(let j=0;j<8;j++){const a=f.a+i/8,b=f.b+j/8,s=1/8;add(a,b);add(a+s,b);add(a,b+s);add(a+s,b);add(a+s,b+s);add(a,b+s)}
   const geom=new THREE.BufferGeometry();geom.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
   const ground=new THREE.Mesh(geom,new THREE.MeshBasicMaterial({color:0x836745,side:THREE.DoubleSide,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1}));root.add(ground);
   const rows=new THREE.Group(),mat=new THREE.MeshLambertMaterial({color:0x6f9347});for(let i=0;i<5;i++)for(let j=0;j<5;j++){const [x,y]=toWorld(f.a+.12+i*.19,f.b+.12+j*.19),o=new THREE.Mesh(new THREE.ConeGeometry(.12,.45,4),mat);o.position.set(x-f.x,.22,-(y-f.y));rows.add(o)}root.add(rows);scene.add(root);m={root,ground,rows,mat};fieldViews.set(f.id,m)}
  m.root.position.set(f.x-view.x,0,-(f.y-view.y));const base=uniforms.baseHeight.value,v=uniforms.vertical.value,p=m.ground.geometry.attributes.position;
  const surfaceKey=[base,v,terrainRevision,ancient,view.zoom].join(':');if(m.surfaceKey!==surfaceKey){m.surfaceKey=surfaceKey;for(let i=0;i<p.count;i++)p.setY(i,(surfaceHeight(f.x+p.getX(i),f.y-p.getZ(i))-base)*v+.035);p.needsUpdate=true;for(const o of m.rows.children)o.userData.groundY=(surfaceHeight(f.x+o.position.x,f.y-o.position.z)-base)*v}
  m.rows.visible=f.stage==='growing'||f.stage==='ripe';m.mat.color.setHex(f.stage==='ripe'?0xc1ab52:0x72954b);const size=f.stage==='ripe'?1:Math.max(.15,f.growth/EG.CONFIG.growSeconds);for(const o of m.rows.children){o.scale.y=size;o.position.y=o.userData.groundY+.23*size}
  m.ground.material.color.setHex(selection.field===f.id?0xbfa278:0x836745);
 }
}
function updateBuildings(){
 updateDepots();updateTrailView();updateFieldView();
 const base=uniforms.baseHeight.value,v=uniforms.vertical.value,rad=Math.max(W,H)/view.zoom*1.6,ids=new Set((game?.buildings||[]).map(b=>b.id));
 for(const [id,o] of buildingViews)if(!ids.has(id)){disposeObject(o.root);buildingViews.delete(id)}
 for(const b of game?.buildings||[]){
  const d=definition(b),[x,y]=toWorld(b.a+d.w/2,b.b+d.h/2);
  let o=buildingViews.get(b.id);if(o&&(o.status!==b.status||o.huts!==b.huts?.join(','))){disposeObject(o.root);buildingViews.delete(b.id);o=null}
  o=o||makeBuildingView(b);o.root.visible=view.zoom>=.2&&Math.abs(x-view.x)<rad&&Math.abs(y-view.y)<rad;
  if(o.root.visible)positionOnFoundation(o.root,d,b.a,b.b,x,y);
 }
 if(!draft||!ghost||!grid)return;
 const [x,y]=toWorld(draft.a+buildType.w/2,draft.b+buildType.h/2);
 ghost.visible=true;positionOnFoundation(ghost,buildType,draft.a,draft.b,x,y);
 const previewOnly=EG.buildCost(buildType)===null;const reason=previewOnly?world.validate(buildType,draft.a,draft.b):EG.constructionReason(game,selectedBuilder(),buildType,draft.a,draft.b,world);
 const profile=foundationProfile(buildType,draft.a,draft.b,foundationTerrainHeight);
 $('confirm-build').disabled=previewOnly;$('confirm-build').setAttribute('aria-invalid',String(!previewOnly&&!!reason));
 $('build-status').textContent=previewOnly?buildType.name+' · Solo anteprima, nessuna costruzione'+(reason?' · '+reason:''):reason?'NON EDIFICABILE: '+reason:'Lotto libero · '+EG.buildCost(buildType)+' legna · dislivello '+(profile?.relief??0).toFixed(2)+' m · conferma';
 $('build-status').style.color=reason?'#ffb3a5':'#cde5aa';
 for(const m of ghost.userData.materials){m.emissive.setHex(previewOnly?0x000000:reason?0x992222:0x225522);m.emissiveIntensity=previewOnly?0:.65}
}
function addChoice(id,options){const select=$(id);for(const d of options){const o=document.createElement('option');o.value=d.id;o.textContent=d.name;select.append(o)}}
addChoice('build-size',sizes.map(s=>({...s,name:s.name+' · '+s.w*s.h*25+' m²'})));$('build-size').value='small';addChoice('build-quality',qualities);addChoice('build-material',wallMaterials);
$('build-material').value='timber';
function currentDefinition(){return genericCatalog.find(d=>d.id==='generic-'+$('build-size').value+'-'+$('build-quality').value+'-'+$('build-material').value)}
function updateChoice(){const d=currentDefinition(),cost=EG.buildCost(d),attrs=EG.structuralStats(d);$('build-choice-note').textContent=(cost===null?'Solo anteprima: costruzione non ancora disponibile':cost+' legna · '+EG.buildSeconds(d.id)+' s di lavoro')+(attrs?' · Solidità '+attrs.solidity+' · Difesa '+attrs.defense+' · HP max '+attrs.maxHp:'');$('build-generic').disabled=false;$('build-generic').textContent=cost===null?'Visualizza modello':'Scegli edificio'}
for(const id of ['build-size','build-quality','build-material'])$(id).onchange=updateChoice;
$('build-generic').onclick=()=>chooseBuilding(currentDefinition());
$('build-housing').onclick=()=>chooseBuilding(housingDefinition);
$('build-totem').onclick=()=>{if(game?.logistics&&!EG.hasTotem(game))chooseBuilding(totemDefinition)};
for(const d of [...catalog.filter(d=>!d.generic&&!d.special&&!d.housing&&!d.totem),...specialCatalog]){const b=document.createElement('button');b.textContent=d.name+' · non disponibile';b.disabled=true;b.title='Materiali e tecniche non ancora implementati';$('special-buildings').append(b)}
$('confirm-build').onclick=()=>{
 if(!game||!grid||!draft||!buildType||EG.buildCost(buildType)===null||selectedBuilder()?.id!==builderId)return;
 const reason=EG.startBuildGroup(game,selectedCrew(),buildType,draft.a,draft.b,world);
 if(reason){$('build-status').textContent='PIAZZAMENTO BLOCCATO: '+reason;$('build-status').style.color='#ffb3a5';notice(reason);return}
 reserveSet();cancelDraft();saveGame();renderPanel(true);notice('Cantiere riservato. La squadra si avvicina.');dirty=true;
};
$('cancel-build').onclick=()=>{cancelDraft();renderPanel(true)};
function syncBuild(){if(view.zoom<4&&grid)cancelDraft();view.iso=true}
function setZoom(z){view.zoom=clamp(z,Math.min(W,H)/1500000,MAX_ZOOM);syncBuild();dirty=true}
function screenPoint(x,y){ptr.set(x/W*2-1,1-y/H*2);ray.setFromCamera(ptr,camera);const o=ray.ray.origin,d=ray.ray.direction;let t=-o.y/d.y;for(let i=0;i<5;i++){const x=view.x+o.x+d.x*t,y=view.y-o.z-d.z*t,h=(surfaceHeight(x,y)-uniforms.baseHeight.value)*uniforms.vertical.value;t=(h-o.y)/d.y}return [view.x+o.x+d.x*t,view.y-o.z-d.z*t]}
function pan(dx,dy){const {yaw,pitch}=projection(),a=dx/view.zoom,b=dy/(view.zoom*Math.sin(pitch)),c=Math.cos(yaw),s=Math.sin(yaw);view.x=clamp(view.x-a*c-b*s,-950000,950000);view.y=clamp(view.y-a*s+b*c,-950000,850000);dirty=true}
function inspectAt(x,y){const river=hydro.at(x,y);const s=read(x,y),d=s.local?16:976.5625,dx=(read(x+d,y).height-read(x-d,y).height)/(2*d),dy=(read(x,y+d).height-read(x,y-d).height)/(2*d),slope=Math.hypot(dx,dy)*100,water=waterAt(x,y),forest=s.code===25,kind=coastType(x,y,s),walk=(!water||river.ford)&&(!river.river||river.ford)&&kind!=='Scogliera'&&kind!=='Dirupo'&&s.height<1500&&slope<35,build=walk&&!river.bank&&!water&&!forest&&s.code!==35&&s.code!==32&&slope<FOUNDATION_RULES.maxSlope;const biome=habitat({...s,water},river,inverse(x,y)[1],slope);return {...s,slope,walk,build,forest,water:water||river.river,kind:river.ford?'Guado':river.river?'Fiume':river.bank?'Sponda fluviale':kind,biome,river,resources:resources({...s,water},river,biome)}}
function hud(now){if(now-lastHUD<180)return;lastHUD=now;
 if(!$('info').hidden){const [lon,lat]=inverse(view.x,view.y),s=inspectAt(...(selected||[view.x,view.y])),n=85/view.zoom,p=10**Math.floor(Math.log10(n)),m=[1,2,5].map(x=>x*p).filter(x=>x<=n).pop()||p/2;
 $('coords').textContent=lat.toFixed(5)+'° N · '+lon.toFixed(5)+'° E';$('bar').style.width=m*view.zoom+'px';$('scale').textContent=(m>=1000?m/1000+' km':m+' m')+' · '+(view.tilt?'3D':'Piana');
 $('biome').textContent=s.kind||s.biome;$('patch-count').textContent=(s.local?'Mappa statica 64 m':'Mappa nazionale · stima')+' · '+(fps?Math.round(fps)+' FPS (render)':'fermo');
 $('terrain-result').textContent=Math.round(s.height)+' m · '+s.slope.toFixed(1)+'% · '+(s.walk?'Percorribile':'Bloccato')+' · '+(s.build?'Edificabile':'Non edificabile')+' · '+(s.resources.join(', ')||'Nessuna risorsa rilevata');
 }
 renderPanel();
}
let panelSignature='',toastTimer=0;
function notice(message){$('early-toast').textContent=message;$('early-toast').hidden=!message;clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('early-toast').hidden=true,3600)}
function button(parent,label,fn,disabled=false){const b=document.createElement('button');b.textContent=label;b.disabled=disabled;b.onclick=fn;parent.append(b);return b}
function line(parent,text){const p=document.createElement('div');p.textContent=text;parent.append(p);return p}
function deselect(){selection=EG.emptySelection();cancelDraft();renderPanel(true);dirty=true}
function changeSelection(s){selection=s;cancelDraft();renderPanel(true);dirty=true}
function staminaBar(parent,u){
 const wrap=document.createElement('div'),label=document.createElement('span'),track=document.createElement('progress');
 wrap.className='stamina-row';label.textContent='Stamina '+Math.ceil(u.stamina)+'/'+u.stats.STA;
 track.max=Math.max(1,u.stats.STA);track.value=u.stamina;track.setAttribute('aria-label','Stamina residua');
 wrap.append(label,track);parent.append(wrap);
}
const housingPicks=new Map();
function renderPanel(force=false){
 const panel=$('early-panel'),body=$('early-body');
 const units=(game?.units||[]).filter(u=>selection.units.includes(u.id)&&!u.inside),b=game?.buildings.find(b=>b.id===selection.building),depot=game?.depots?.find(d=>d.id===selection.depot),field=game?.fields?.find(f=>f.id===selection.field);
 if(selection.units.length!==units.length)selection.units=units.map(u=>u.id);
 if(selection.building&&!b)selection.building=null;
 if(!units.length&&!b&&!depot&&!field){panel.hidden=true;panelSignature='';return}
 panel.hidden=chooser;
 const complex=b?EG.housingComplex(game,b):null;
 const distribution=b&&EG.isTotem(b)?EG.distributionSummary(game):null,foodView=distribution??(b&&game.foodDistributionEnabled?EG.foodDemand(game,b):null);
 const civic=EG.civicSummary(game),civicView=b&&EG.isTotem(b)&&civic?[civic.rate,Math.ceil(civic.cooldown),civic.members,civic.available,civic.reserve,civic.nextTribute,EG.villageDepots(game).map(d=>[d.id,d.reserveFood])]:null;
 const sig=JSON.stringify([nauticalPlacement,game.units.map(u=>[u.id,u.home,u.voyage?.phase,u.voyage?.fishing,u.voyage?.returning,!!u.voyage?.path.length]),foodView,civicView,field&&[field.id,field.stage,Math.floor(field.growth),Math.floor(field.progress*100),field.food,field.seeds,field.workerId,game.units.map(u=>[u.id,EG.availableWorker(u),EG.busyBuilder(u),u.tools])],farmPlacement,complex&&[complex.tiles.map(t=>[t.id,t.huts]),complex.inhabitants.map(u=>[u.id,u.inside,u.resting,Math.ceil(u.stamina),u.pausedOrder?.type])],units.map(u=>[u.id,u.stats,u.skills,u.hp,Math.ceil(u.stamina),EG.activity(u),u.pausedOrder?.type,u.pausedOrder?.remaining,u.gatherStop,u.carriedWood,u.carriedStone,u.carriedFiber,u.tools,u.carriedFood,u.carriedSeed,Math.floor(u.hunger??0),u.foodCourier,u.autoRations]),b&&[b.id,b.status,Math.floor(b.progress*100),b.occupants.map(id=>{const u=game.units.find(v=>v.id===id);return [id,Math.ceil(u?.stamina||0),u?.resting,u?.pausedOrder?.type,Math.floor(u?.hunger??0)]}),b.managerId,EG.constructionCrew(b).map(id=>{const u=game.units.find(v=>v.id===id);return [id,EG.activity(u)]}),b.huts,b.housingJob&&[b.housingJob.slot,b.housingJob.level,Math.floor(b.housingJob.progress*100),EG.constructionCrew(b.housingJob)],EG.isHousing(b)?game.units.filter(u=>EG.availableWorker(u)&&!EG.busyBuilder(u)).map(u=>u.id):null],game.wood,chooser,depotPlacement,fiberPlacement,foodPlacement,b?.food,b?.function,b?.craftJob&&[b.craftJob.item,b.craftJob.wood,b.craftJob.stone,b.craftJob.fiber,Math.floor(b.craftJob.progress*100)],b?.craftQueue,b?.tools,b?.craftHaulerId,(b?.craftJob||b?.tools||depot)?game.units.map(u=>[u.id,u.skills.craft,EG.availableWorker(u),EG.busyBuilder(u),EG.carriedWeight(u)]):null,depot&&[depot.id,depot.wood,depot.stone,depot.fiber,depot.food,depot.seed,depot.tools,depot.reserveFood,depot.warehouse,depot.warehouseTier,depot.upgradeJob&&[depot.upgradeJob.targetTier,depot.upgradeJob.builderId,Math.floor(depot.upgradeJob.progress*100)],game.units.filter(u=>EG.canBuild(u)&&!EG.busyBuilder(u)).map(u=>u.id)],b?.materials,b?.housingJob?.materials,game.village?.name,game.village?.buildingIds,trailRevision,EG.hasTotem(game)]);
 if(!force&&sig===panelSignature)return;panelSignature=sig;body.replaceChildren();
 $('early-title').textContent=field?'Campo '+field.id:depot?EG.DEPOT_NAMES[EG.depotTier(depot)]+' '+depot.id:units.length>1?units.length+' giovani selezionati':units.length===1?units[0].name:b.id+' · '+definition(b).name;
 if(field){
  line(body,({empty:'Libero per nuova semina',planting:'Semina '+Math.floor(field.progress*100)+'%',growing:'Crescita '+Math.floor(field.growth/EG.CONFIG.growSeconds*100)+'%',ripe:'Maturo'}[field.stage]));
  if(field.stage==='ripe')line(body,'Da raccogliere: '+field.food+' razioni · '+field.seeds+' sementi');
  const worker=game.units.find(u=>u.id===field.workerId);if(worker){line(body,'Addetto: '+worker.name+' · '+EG.activity(worker));button(body,'Sospendi lavoro',()=>{EG.stopOrder(game,worker);saveGame();renderPanel(true);dirty=true})}
  else if(['empty','planting','ripe'].includes(field.stage)){const harvest=field.stage==='ripe';for(const u of game.units.filter(u=>EG.availableWorker(u)&&!EG.busyBuilder(u)&&EG.toolCount(u,harvest?'baskets':'farming')))button(body,(harvest?'Raccogli con ':'Semina con ')+u.name,()=>{const reason=harvest?EG.harvestField(game,u,field,world):EG.plantField(game,u,field.a,field.b,world);notice(reason||'Lavoro agricolo assegnato');saveGame();renderPanel(true);dirty=true})}
  return;
 }
 if(game.logistics){line(body,game.village?'Villaggio: '+game.village.name:EG.hasTotem(game)?'Fondazione in corso':'Villaggio non ancora fondato');if(depot){line(body,'Legna depositata: '+depot.wood);line(body,'Pietra depositata: '+(depot.stone??0));line(body,'Fibre depositate: '+(depot.fiber??0));if(game.foodEnabled){line(body,'Cibo disponibile: '+(depot.food??0)+' razioni');if(depot.reserveFood)line(body,'Riserva del villaggio: '+depot.reserveFood+' razioni · gestiscila dal totem');line(body,'Sementi depositate: '+(depot.seed??0));if(depot.food>0)for(const u of game.units.filter(u=>EG.availableWorker(u)&&!EG.busyBuilder(u)&&EG.carriedWeight(u)<EG.carryingCapacity(u)))button(body,'Preleva razioni · '+u.name,()=>{notice(EG.requestRation(game,u,depot,world)||'Prelievo razioni assegnato');saveGame();renderPanel(true);dirty=true})}
 for(const [id,r] of Object.entries(EG.RECIPES)){const n=EG.toolCount(depot,id);if(!n)continue;line(body,r.name+': '+n);for(const u of game.units.filter(u=>EG.availableWorker(u)&&!EG.busyBuilder(u)&&EG.carryingCapacity(u)-EG.carriedWeight(u)>=r.weight))button(body,'Consegna a '+u.name+' · '+r.name,()=>{notice(EG.requestTool(game,u,depot,id,world)||'Prelievo assegnato');saveGame();renderPanel(true);dirty=true})}
 if(depot.wood>0)for(const u of game.units.filter(u=>EG.availableWorker(u)&&!EG.busyBuilder(u)&&!EG.isArtisan(u)))button(body,'Pratica artigianale · '+u.name,()=>{notice(EG.practiceCraft(game,u,depot,world)||'Pratica assegnata');saveGame();renderPanel(true);dirty=true});if(EG.villageWarehouses(game).includes(depot))line(body,'Magazzino del villaggio '+game.village.name);const used=EG.depotWeight(depot),capacity=EG.depotCapacity(depot);line(body,EG.DEPOT_NAMES[EG.depotTier(depot)]+' · '+used+'/'+capacity+' kg');const gauge=document.createElement('progress');gauge.max=capacity;gauge.value=Math.min(used,capacity);gauge.setAttribute('aria-label','Riempimento del deposito');gauge.style.width='100%';body.append(gauge);line(body,used>capacity?'Scorta eccedente: '+(used-capacity)+' kg · conservata integralmente':used===capacity?'Deposito pieno · attesa spazio o altro deposito':'Spazio disponibile: '+(capacity-used)+' kg');
 line(body,'Ingombro riservato: raggio '+EG.depotFootprint(depot)+' m');const upgrade=EG.warehouseUpgrade(depot);if(upgrade){
  const job=depot.upgradeJob;
  if(job){line(body,'Costruzione '+EG.DEPOT_NAMES[job.targetTier??1]+' · '+Math.floor(job.progress*100)+'% · '+(job.builderId?'costruttore assegnato':'sospeso'));line(body,'Materiali riservati: '+job.wood+' legna · '+job.stone+' pietra');
   const u=game.units.find(u=>u.id===job.builderId);if(u)button(body,'Sospendi lavori magazzino',()=>{EG.stopOrder(game,u);saveGame();renderPanel(true);dirty=true});
   button(body,'Annulla magazzino e recupera materiali',()=>{if(!confirm('Annullare il cantiere del magazzino?'))return;EG.cancelWarehouse(game,depot);saveGame();renderPanel(true);dirty=true});
  }else line(body,'Evoluzione a '+EG.DEPOT_NAMES[upgrade.tier]+': '+upgrade.wood+' legna · '+upgrade.stone+' pietra · '+upgrade.seconds+' s di lavoro (provvisori)');
  if(!job?.builderId)for(const u of game.units.filter(u=>EG.canBuild(u)&&!EG.busyBuilder(u)))button(body,(job?'Riprendi con ':depot.warehouse?'Amplia con ':'Costruisci con ')+u.name,()=>{const reason=EG.startWarehouse(game,u,depot,world);notice(reason||'Lavori magazzino assegnati');saveGame();renderPanel(true);dirty=true},!!EG.warehouseReason(game,u,depot,world));
 }
 line(body,'Seleziona un giovane con carico e ordina il deposito qui.');return}if(units.length&&!units.some(u=>u.voyage)){button(body,depotPlacement?'Annulla designazione':'Designa punto di raccolta',()=>{fiberPlacement=false;foodPlacement=null;farmPlacement=false;depotPlacement=!depotPlacement;notice(depotPlacement?'Tocca un terreno libero per designare il punto':'Designazione annullata');renderPanel(true)});if(depotPlacement)line(body,'Tocca il terreno e conferma il punto.');button(body,fiberPlacement?'Annulla raccolta fibre':'Raccogli fibre',()=>{depotPlacement=false;foodPlacement=null;farmPlacement=false;fiberPlacement=!fiberPlacement;notice(fiberPlacement?'Tocca una zona con fibre (macchia, prateria o riva)':'Raccolta fibre annullata');renderPanel(true)});if(game.foodEnabled)for(const [id,label] of [['wild','Raccogli piante selvatiche'],['seed','Raccogli sementi selvatiche'],['shell','Raccogli molluschi'],['fish','Pesca costiera (reti e barca)']])button(body,foodPlacement===id?'Annulla '+label:label,()=>{depotPlacement=false;fiberPlacement=false;farmPlacement=false;foodPlacement=foodPlacement===id?null:id;notice(foodPlacement?'Tocca una zona adatta alla raccolta':'Ordine annullato');renderPanel(true)});if(game.foodEnabled&&units.some(u=>EG.availableWorker(u)&&!EG.busyBuilder(u)&&EG.toolCount(u,'farming')))button(body,farmPlacement?'Annulla campo':'Semina nuovo campo',()=>{depotPlacement=false;fiberPlacement=false;foodPlacement=null;farmPlacement=!farmPlacement;notice(farmPlacement?'Tocca un terreno libero per un campo 5×5 m':'Semina annullata');renderPanel(true)});if(game.foodEnabled)line(body,'Per cacciare: equipaggia armi da caccia e impartisci un ordine sul branco.');if(!game.depots.length)line(body,'Prima della raccolta designa un punto a terra.')}}else line(body,'Legna del gruppo: '+game.wood);
 if(units.length===1){
  const u=units[0];line(body,'ID '+u.id+' · '+EG.activity(u));
  const redraw=()=>{saveGame();renderPanel(true);dirty=true};
  const chooseSea=mode=>{cancelDraft();nauticalPlacement=mode;notice(mode==='launch'?'Avvicinati alla spiaggia e tocca il mare entro 16 m':mode==='fish'?'Tocca una zona marina per pescare':'Tocca il mare per assegnare la rotta');renderPanel(true)};
  if(u.home)line(body,'Residenza assegnata: '+u.home);
  if(u.voyage){
   staminaBar(body,u);line(body,'Carico '+EG.carriedWeight(u)+'/'+EG.carryingCapacity(u)+' kg · cibo '+EG.carriedFood(u));
   line(body,'Ritorno alla riva di varo prima di depositare le attrezzature o il pescato.');
   if(u.voyage.phase==='sea'){button(body,'Naviga',()=>chooseSea('sail'));button(body,'Pesca in mare',()=>chooseSea('fish'),!EG.toolCount(u,'nets'));button(body,'Rientra e sbarca',()=>{notice(EG.returnBoat(game,u,world)||'Rientro assegnato');redraw()});button(body,'Ferma barca',()=>{EG.stopOrder(game,u);redraw()})}
   return;
  }
  if(game.foodEnabled&&EG.toolCount(u,'boats')&&EG.availableWorker(u))button(body,'Vara barca dalla spiaggia',()=>chooseSea('launch'));
  line(body,'Forza '+u.stats.STR+' · Intelligenza '+u.stats.INT+' · STA max '+u.stats.STA+(game.logistics?' · Agilità '+u.stats.AGI:''));staminaBar(body,u);
  if(game.logistics){line(body,'Carico: '+EG.carriedWeight(u)+'/'+EG.carryingCapacity(u)+' kg · legna '+EG.carriedWood(u)+' · pietra '+EG.carriedStone(u)+' · fibre '+EG.carriedFiber(u)+(game.foodEnabled?' · cibo '+EG.carriedFood(u)+' · sementi '+EG.carriedSeed(u):''));if(game.foodEnabled){line(body,'Fame '+Math.floor(u.hunger)+'/100 · consumo fisico di razioni');if(game.foodDistributionEnabled){line(body,'Rifornimento personale: '+(u.autoRations===false?'manuale':'automatico quando libero'));button(body,u.autoRations===false?'Attiva prelievo automatico':'Disattiva prelievo automatico',()=>{EG.setAutoRations(game,u,u.autoRations===false);saveGame();renderPanel(true);dirty=true});line(body,u.foodCourier?'Incarico: distribuzione alimentare quando libero':'Nessun incarico alimentare ricorrente');button(body,u.foodCourier?'Rimuovi incarico alimentare':'Assegna distribuzione alimentare',()=>{EG.setFoodCourier(game,u,!u.foodCourier);saveGame();renderPanel(true);dirty=true})}}for(const [id,r] of Object.entries(EG.RECIPES))if(EG.toolCount(u,id))line(body,r.name+': '+EG.toolCount(u,id));line(body,EG.isArtisan(u)?'Specializzazione: Artigiano':'Artigianato: pratica al deposito fino a '+EG.formatSkill(EG.CONFIG.craftMin));line(body,'Velocità attuale: '+EG.unitSpeed(u).toFixed(2)+' m/s · '+Math.round(EG.loadFraction(u)*100)+'% carico (su terreno normale)')}
  if(u.order?.type==='gather')line(body,game.logistics?'Raccolta e deposito automatici · carico individuale':'Raccolta continuativa · '+EG.CONFIG.gatherSeconds+' s per ciclo, fino a '+EG.CONFIG.gatherAmount+' legna · zona esaurita interrompe l’ordine');
  if(u.pausedOrder)line(body,u.pausedOrder.type==='gather'?'Raccolta sospesa durante il riposo · ciclo al '+Math.floor((1-u.pausedOrder.remaining/EG.CONFIG.gatherSeconds)*100)+'%':'Lavoro sospeso durante il riposo');
  line(body,'HP '+u.hp+'/'+u.maxHp+' · Total Level '+EG.formatSkill(EG.totalLevel(u)));
  for(const [key,label] of Object.entries(EG.SKILLS))if(u.skills[key]!==undefined)line(body,label+': '+EG.formatSkill(u.skills[key]));
  line(body,classicControls?'Tocca terreno, bosco, roccia, cantiere o edificio per impartire un ordine.':'MOD + tocco (destro): movimento, raccolta, costruzione o ingresso.');
  if(EG.canBuild(u)&&!EG.busyBuilder(u))button(body,'Costruisci',openChooser);
  else if(u.resting)line(body,'Stamina esaurita: recupero in corso.');else if(!EG.canBuild(u))line(body,'Costruzione: soglia provvisoria 3,00');
 }else if(units.length>1){for(const u of units)line(body,u.name+' · '+EG.activity(u)+' · STA '+Math.ceil(u.stamina)+'/'+u.stats.STA+(game.logistics?' · carico '+EG.carriedWeight(u)+'/'+EG.carryingCapacity(u):''));if(selectedBuilder())button(body,'Costruisci con il gruppo ('+selectedCrew().length+')',openChooser)}
 if(units.some(u=>u.pausedOrder||u.order&&!u.resting))button(body,game.foodDistributionEnabled?'Ferma ordini e automazioni alimentari':'Ferma ordini selezionati',()=>{for(const u of units){EG.stopOrder(game,u);if(game.foodDistributionEnabled){EG.setFoodCourier(game,u,false);EG.setAutoRations(game,u,false)}}reserveSet();saveGame();renderPanel(true);dirty=true});
 if(b){
  const d=definition(b);line(body,d.w*d.h*25+' m² · '+(b.status==='site'?'Cantiere '+Math.floor(b.progress*100)+'%':'Completato'));const attrs=EG.structuralStats(d);if(attrs)line(body,'Solidità '+attrs.solidity+' · Difesa '+attrs.defense+' · HP max '+attrs.maxHp+' (provvisori)');const prestige=EG.prestigeStats(d.id);if(prestige)line(body,'Prestigio: '+qualities.find(q=>q.id===prestige.quality)?.name+' · capacità laboratorio '+prestige.stock+' kg');
  if(b.status==='site'){if(game.logistics)line(body,'Materiali consegnati: '+b.materials+'/'+b.cost+' legna · '+(b.materials<b.cost?'Approvvigionamento':'Costruzione'));const crew=EG.constructionCrew(b);line(body,'Costruttori assegnati: '+crew.length);for(const id of crew){const u=game.units.find(v=>v.id===id);if(!u)continue;line(body,u.name+' · '+EG.activity(u));button(body,'Rimuovi '+u.name,()=>{EG.stopOrder(game,u);saveGame();renderPanel(true);dirty=true})}if(!crew.length)line(body,'Cantiere sospeso. Seleziona un giovane o un gruppo e impartisci un ordine sul cantiere.');button(body,game.logistics?'Annulla cantiere (materiali a terra)':'Annulla cantiere (rimborsa legna)',()=>{if(!confirm(game.logistics?'Eliminare il cantiere? I materiali consegnati restano a terra.':'Eliminare il cantiere e rimborsare la legna?'))return;EG.cancelSite(game,b);reserveSet();deselect();saveGame();dirty=true});}
  if(EG.isTotem(b)){
   line(body,'Totem neutro · nessuna funzione religiosa attiva');
   if(b.status==='complete'&&game.village){const v=game.village;line(body,'Centro di '+v.name);line(body,'Area del villaggio: 20×20 tile · 100×100 m');line(body,'Costruzioni del villaggio: '+(Math.max(0,v.buildingIds.length-1)+EG.villageWarehouses(game).length));line(body,'Sentieri collegati: '+villageTrails.length+'/'+(Math.max(0,v.buildingIds.length-1)+EG.villageWarehouses(game).length)+' · velocità +25% (provvisoria)');button(body,'Assegna / modifica nome',()=>{const name=prompt('Nome del villaggio (max 48 caratteri)',v.name);if(name===null)return;if(!EG.renameVillage(game,name)){notice('Nome non valido');return}saveGame();renderPanel(true);dirty=true});
    if(civic){
     line(body,'Amministrazione del villaggio (prototipo)');
     if(distribution){line(body,'Distribuzione alimentare · '+distribution.stock+' razioni disponibili · '+distribution.need+' da rifornire');line(body,'Trasportatori incaricati: '+distribution.couriers.length);for(const c of distribution.couriers)line(body,c.name+' · '+c.activity);for(const d of distribution.buildings)line(body,d.id+' · '+d.food+'/'+d.target+' razioni · '+(d.assigned?'consegna assegnata':d.need?'da rifornire':'rifornito'));line(body,'Assegna o rimuovi i trasportatori dalla scheda del giovane. Le riserve del tributo restano escluse.');}
     line(body,'Lealtà media: '+(civic.loyalty===null?'—':civic.loyalty+'/100')+' · '+civic.members.length+' abitanti');
     for(const m of civic.members)line(body,m.name+' · '+m.loyalty+'/100');
     line(body,'Tributo in natura: '+civic.rate+'% delle razioni disponibili nei depositi del villaggio');
     for(const rate of EG.TRIBUTE_RATES)button(body,rate===0?'Nessun tributo':'Imposta '+rate+'%',()=>{EG.setTributeRate(game,rate);saveGame();renderPanel(true);dirty=true},rate===civic.rate);
     line(body,'Razioni disponibili '+civic.available+' · Riserva '+civic.reserve);
     line(body,civic.cooldown>0?'Prossima riscossione tra '+Math.ceil(civic.cooldown)+' s':'Tributo riscuotibile: '+civic.nextTribute+' razioni');
     button(body,'Riscuoti tributo',()=>{if(!confirm('Accantonare il tributo in natura nei depositi del villaggio?'))return;const r=EG.collectTribute(game);notice(r.reason||'Riserva alimentare +'+r.amount);saveGame();renderPanel(true);dirty=true},!civic.rate||civic.cooldown>0||!civic.nextTribute);
     for(const d of EG.villageDepots(game).filter(d=>d.reserveFood>0))button(body,'Libera '+d.reserveFood+' razioni · '+d.id,()=>{const n=EG.releaseTribute(game,d);notice(n+' razioni di nuovo disponibili');saveGame();renderPanel(true);dirty=true});
     line(body,'Riserva mantenuta fisicamente nello stesso deposito. Lealtà influenzata da fame e tributo recente; nessuna penalità automatica.');
    }
   }
   return;
  }
  if(game.village?.buildingIds.includes(b.id))line(body,'Associato al villaggio '+game.village.name);
  if(game.foodEnabled&&b.status==='complete'){line(body,'Razioni interne: '+(b.food??0));if(game.foodDistributionEnabled){const d=EG.foodDemand(game,b);line(body,d.residents+' presenti · obiettivo automatico '+d.target+' razioni · mancanti '+d.need)}for(const u of game.units.filter(u=>EG.availableWorker(u)&&!EG.busyBuilder(u)))button(body,'Consegna cibo con '+u.name,()=>{notice(EG.deliverRations(game,u,b,world)||'Consegna assegnata');saveGame();renderPanel(true);dirty=true})}
  if(EG.isHousing(b)){
   line(body,'Residenziale · '+b.huts.filter(n=>n>0).length+'/4 capanne');
   if(complex){line(body,'Complesso residenziale '+complex.id+' · '+complex.tiles.length+' tile · '+complex.inhabitants.length+'/'+complex.capacity+' abitanti');line(body,'Disponibili '+complex.available.length+' · In riposo '+complex.resting.length);line(body,'Amplia costruendo un lotto residenziale adiacente sul lato.');for(const u of complex.available)button(body,'Attiva '+u.name+' per il lavoro',()=>{if(!EG.activateResident(game,u,world)){notice('Nessuna uscita libera');return}changeSelection({units:[u.id],building:null});saveGame();dirty=true});}
   if(b.status==='complete'){
    if(game.logistics){const homes=EG.homeResidents(game,b);line(body,'Residenze assegnate: '+homes.length+'/'+EG.housingCapacity(b)+' · priorità di riposo, non letto esclusivo');for(const u of homes)button(body,'Revoca residenza — '+u.name,()=>{EG.assignHome(game,u,null);saveGame();renderPanel(true)});if(homes.length<EG.housingCapacity(b))for(const u of game.units.filter(u=>u.home!==b.id))button(body,'Assegna residenza a '+u.name,()=>{if(!EG.assignHome(game,u,b))notice('Capienza esaurita');saveGame();renderPanel(true)})}
    const builders=game.units.filter(u=>EG.availableWorker(u)&&!EG.busyBuilder(u));
    const qualified=builders.filter(EG.canBuild);let picks=housingPicks.get(b.id);if(!picks){picks=new Set(qualified[0]?[qualified[0].id]:[]);housingPicks.set(b.id,picks)}
    for(const id of picks)if(!builders.some(u=>u.id===id))picks.delete(id);
    if(game.logistics&&b.housingJob)line(body,'Materiali consegnati: '+b.housingJob.materials+'/'+b.housingJob.cost+' legna');
    if(!b.housingJob){
     line(body,'Squadra per il lotto (almeno un costruttore qualificato)');
     for(const u of builders){const label=document.createElement('label'),check=document.createElement('input');check.type='checkbox';check.checked=picks.has(u.id);check.onchange=()=>{if(check.checked)picks.add(u.id);else picks.delete(u.id);renderPanel(true)};label.append(check,document.createTextNode(' '+u.name+(EG.canBuild(u)?' · qualificato':' · aiutante')));body.append(label)}
    }else{
     const crew=EG.constructionCrew(b.housingJob);line(body,'Squadra lavori: '+crew.length+(crew.length?'':' · sospesi'));
     for(const id of crew){const u=game.units.find(v=>v.id===id);if(!u)continue;line(body,u.name+' · '+EG.activity(u));button(body,'Rimuovi '+u.name,()=>{EG.stopOrder(game,u);saveGame();renderPanel(true);dirty=true})}
     for(const u of builders)button(body,'Aggiungi '+u.name+' ai lavori',()=>{if(!EG.assistHousing(game,b,[u],world))notice('Accesso non raggiungibile');saveGame();renderPanel(true);dirty=true});
    }
    for(let i=0;i<4;i++){
     const level=b.huts[i],job=b.housingJob?.slot===i?b.housingJob:null;
     line(body,'Spazio '+(i+1)+' · '+(level?'Capanna livello '+level:'Libero')+(job?' · Lavori '+Math.floor(job.progress*100)+'%':''));
     if(level<EG.CONFIG.hutMaxLevel&&!b.housingJob)button(body,(level?'Migliora al livello '+(level+1):'Costruisci capanna')+' · '+EG.hutCost(level+1)+' legna',()=>{
      const reason=EG.startHousingGroup(game,builders.filter(v=>picks.has(v.id)),b,i,world);
      if(reason)notice(reason);else{saveGame();renderPanel(true);dirty=true;notice('Lavori residenziali assegnati')}
     },!qualified.some(u=>picks.has(u.id))||(!game.logistics&&game.wood<EG.hutCost(level+1)));
    }
    if(b.housingJob)button(body,'Annulla lavori residenziali',()=>{if(!confirm('Annullare il lavoro e recuperare i materiali?'))return;EG.cancelHousing(game,b);saveGame();renderPanel(true);dirty=true});
   }
   line(body,'Occupanti: '+b.occupants.length+'/'+(b.status==='complete'?EG.housingCapacity(b):0));
  }else{
   line(body,'Funzione: '+(b.function==='craft'?'Laboratorio artigianale':'neutra'));line(body,'Gestore: '+(b.managerId?game.units.find(u=>u.id===b.managerId)?.name:'nessuno'));
   line(body,'Occupanti: '+b.occupants.length);
   if(game.logistics&&b.status==='complete'){
    const job=b.craftJob,stock=Object.keys(b.tools??{}),hasWorkshop=b.function==='craft'||job||stock.length||b.craftHaulerId;
    if(hasWorkshop){
     line(body,'Deposito interno: '+EG.craftStockWeight(b)+'/'+EG.craftStockCapacity(b)+' kg (provvisori)');
     for(const id of stock)line(body,EG.RECIPES[id].name+' pronti: '+EG.toolCount(b,id));
     if(b.function==='craft')for(const [id,r] of Object.entries(EG.RECIPES))button(body,'Accoda '+r.name+' · '+r.wood+' L / '+r.stone+' P / '+r.fiber+' F',()=>{notice(EG.startCraft(game,b,id)||'Ordine accodato');saveGame();renderPanel(true);dirty=true},(b.craftQueue?.length??0)+(job?1:0)>=EG.CONFIG.craftQueueMax);
     if(job){const r=EG.RECIPES[job.item];line(body,'In lavorazione: '+r.name+' · '+Math.floor(job.progress*100)+'%');
      line(body,'Consegne: '+job.wood+'/'+r.wood+' legna · '+job.stone+'/'+r.stone+' pietra · '+job.fiber+'/'+r.fiber+' fibre');
      if(b.function!=='craft')line(body,'Produzione sospesa: gestore non presente.');
      else if(EG.craftStockWeight(b)+r.weight>EG.craftStockCapacity(b))line(body,'Deposito interno pieno: produzione in attesa di ritiro.');
      button(body,'Annulla lavorazione corrente',()=>{if(!confirm('Annullare e recuperare le materie consegnate?'))return;EG.cancelCraft(game,b);saveGame();renderPanel(true);dirty=true});
     }
     if(b.craftQueue?.length){line(body,'Ordini in attesa: '+b.craftQueue.length);for(const [i,id] of b.craftQueue.entries())button(body,'Rimuovi '+(i+1)+' · '+EG.RECIPES[id].name,()=>{EG.removeCraftOrder(b,i);saveGame();renderPanel(true);dirty=true})}
     const hauler=game.units.find(u=>u.id===b.craftHaulerId);
     if(hauler){line(body,'Trasportatore: '+hauler.name+' · '+EG.activity(hauler));button(body,'Rimuovi trasportatore',()=>{EG.stopOrder(game,hauler);saveGame();renderPanel(true);dirty=true})}
     else if(job||stock.length){const mode=document.createElement('select');mode.setAttribute('aria-label','Tipo trasporto laboratorio');for(const [id,label] of [['both','Input e prodotti'],['inputs','Solo approvvigionamento'],['outputs','Solo ritiro prodotti']]){const opt=document.createElement('option');opt.value=id;opt.textContent=label;mode.append(opt)}body.append(mode);for(const u of game.units.filter(u=>EG.availableWorker(u)&&!EG.busyBuilder(u)))button(body,'Assegna trasporto a '+u.name,()=>{notice(EG.assignCraftHauler(game,b,u,world,mode.value)||'Trasporto assegnato');saveGame();renderPanel(true);dirty=true});
      const manager=game.units.find(u=>u.id===b.managerId);if(manager&&stock.length)button(body,'Consegna prodotti con il gestore',()=>{notice(EG.selfDeliverCraft(game,b,manager,world)||'Consegna assegnata al gestore');saveGame();renderPanel(true);dirty=true});
     }
    }else line(body,'Assegna un artigiano presente come gestore per specializzare il laboratorio.');
   }
  }
  for(const id of b.occupants){
   const u=game.units.find(u=>u.id===id);if(!u)continue;line(body,u.name+' · '+EG.activity(u)+(game.foodEnabled?' · fame '+Math.floor(u.hunger):''));staminaBar(body,u);
   button(body,'Fai uscire '+u.name,()=>{if(!EG.exitBuilding(game,u,b,world))notice('Nessun punto di uscita libero');saveGame();renderPanel(true);dirty=true},u.resting);
   if(u.pausedOrder)button(body,'Annulla lavoro sospeso',()=>{EG.stopOrder(game,u);reserveSet();saveGame();renderPanel(true);dirty=true});
   if(!EG.isHousing(b)&&b.managerId!==id)button(body,'Assegna gestione a '+u.name,()=>{EG.setManager(game,b,id);saveGame();renderPanel(true)});
  }
  if(b.managerId)button(body,'Revoca gestione',()=>{EG.setManager(game,b,null);saveGame();renderPanel(true)});
 }
}
$('early-close').onclick=deselect;
function projectUnit(u){const v=new THREE.Vector3(u.x-view.x,(surfaceHeight(u.x,u.y)-uniforms.baseHeight.value)*uniforms.vertical.value+(outdoorRest(u)?.18:.85),-(u.y-view.y)).project(camera);return [(v.x+1)*W/2,(1-v.y)*H/2]}
function pickTarget(sx,sy,x,y){
 let hit=null,best=Infinity;
 if(view.zoom>=.8)for(const u of game?.units||[]){if(u.inside||!unitViews.get(u.id)?.root.visible)continue;const [px,py]=projectUnit(u),d=Math.hypot(sx-px,sy-py);if(Math.abs(sx-px)<=Math.max(9,view.zoom*(outdoorRest(u)?.9:.4))&&Math.abs(sy-py)<=Math.max(10,view.zoom*.85)&&d<best){hit=u;best=d}}
 if(hit)return {kind:'unit',id:hit.id,x:hit.x,y:hit.y};
 const animal=game?.fauna?.find(a=>a.count&&faunaViews.has(a.id)&&Math.hypot(a.x-x,a.y-y)<=2.8);if(animal&&view.zoom>=.8)return {kind:'animal',id:animal.id,x,y};
 const field=game?.fields?.find(f=>lotContains({w:1,h:1},f.a,f.b,x,y));if(field&&view.zoom>=.8)return {kind:'field',id:field.id,x,y};
 const depot=game?.depots?.find(d=>Math.hypot(d.x-x,d.y-y)<=EG.depotFootprint(d));if(depot&&view.zoom>=.8)return {kind:'depot',id:depot.id,x,y};
 const objects=[...buildingViews.values()].map(v=>v.root).filter(o=>o.visible);
 ptr.set(sx/W*2-1,1-sy/H*2);ray.setFromCamera(ptr,camera);
 const hits=ray.intersectObjects(objects,true);
 if(hits.length){let o=hits[0].object;while(o&&!o.userData.buildingId)o=o.parent;if(o)return {kind:'building',id:o.userData.buildingId,x,y}}
 const b=game?.buildings.find(b=>lotContains(definition(b),b.a,b.b,x,y));if(b)return {kind:'building',id:b.id,x,y};
 return {kind:world.forest(x,y)?'forest':game.logistics&&world.stone(x,y)?'stone':'ground',x,y};
}
function mapTap(sx,sy,action){
 if(!game||!$('start-game').hidden)return;
 if(action==='clear'){deselect();return}
 const [x,y]=screenPoint(sx,sy);selected=[x,y];
 if(nauticalPlacement){const u=game.units.find(u=>selection.units.includes(u.id)),mode=nauticalPlacement;if(!u)return;const reason=mode==='launch'?EG.launchBoat(game,u,{x,y},world):EG.sailBoat(game,u,{x,y},world,mode==='fish');notice(reason||'Ordine nautico assegnato');if(!reason)nauticalPlacement=null;saveGame();renderPanel(true);dirty=true;return}
 if(grid&&buildType){if(action==='place-tap')moveDraft(x,y);return}
 if(chooser)return;
 if(farmPlacement){const [i,j]=toGrid(x,y),a=Math.floor(i),b=Math.floor(j),u=game.units.find(u=>selection.units.includes(u.id)&&EG.availableWorker(u)&&!EG.busyBuilder(u)&&EG.toolCount(u,'farming'));if(!u){notice('Serve un giovane con attrezzi agricoli');return}if(!confirm('Seminare qui un campo di 5×5 metri?'))return;const reason=EG.plantField(game,u,a,b,world);notice(reason||'Semina assegnata');if(!reason)farmPlacement=false;saveGame();renderPanel(true);dirty=true;return}
 if(foodPlacement){if(!world[foodPlacement](x,y)){notice('Risorsa non disponibile in questo punto');return}if(!game.depots.length){notice('Designa prima un punto di raccolta');return}const kind=foodPlacement;foodPlacement=null;notice(EG.execute(game,{type:'gather',units:[...selection.units],target:{kind,x,y}},world));saveGame();renderPanel(true);dirty=true;return}
 if(fiberPlacement){if(!world.fiber(x,y)){notice('Nessuna fibra raggiungibile qui');return}if(!game.depots.length){notice('Designa prima un punto di raccolta');return}fiberPlacement=false;notice(EG.execute(game,{type:'gather',units:[...selection.units],target:{kind:'fiber',x,y}},world));saveGame();renderPanel(true);dirty=true;return}
 if(depotPlacement){if(action==='order')return;if(!confirm('Designare qui un punto di raccolta a terra?'))return;const reason=EG.createDepot(game,game.units.filter(u=>selection.units.includes(u.id)),{x,y},world);if(reason){notice(reason);return}depotPlacement=false;saveGame();renderPanel(true);dirty=true;notice('Punto di raccolta designato');return}
 let target=pickTarget(sx,sy,x,y);
 if(action==='select'){
  if(target.kind==='unit')changeSelection({units:[target.id],building:null});
  else if(target.kind==='building')changeSelection({units:[],building:target.id});
  else if(target.kind==='depot')changeSelection({units:[],building:null,depot:target.id});
  else if(target.kind==='field')changeSelection({units:[],building:null,field:target.id});
  else if(target.kind==='animal'){const a=game.fauna.find(a=>a.id===target.id);deselect();notice((a.kind==='deer'?'Cervi':'Cinghiali')+' · '+a.count+' animali')}
  else deselect();
  return;
 }
 if(action==='order'&&!selection.units.length){deselect();return}
 if(selection.units.length&&target.kind==='building'&&game.buildings.some(b=>b.id===target.id&&EG.isTotem(b)&&b.status==='complete')){
  if(!world.walk(x,y)){notice('Il palo centrale del totem è un ostacolo.');return}target={kind:'ground',x,y};
 }
 if(action==='context-tap'&&!selection.units.length&&target.kind==='depot'){changeSelection({units:[],building:null,depot:target.id});return}
 if(action==='context-tap'&&target.kind==='unit'){changeSelection({units:[target.id],building:null});return}
 if(game.logistics&&['forest','stone'].includes(target.kind)&&selection.units.length&&!game.depots.length){notice('Designa prima un punto di raccolta');return}
 const result=EG.dispatch(game,selection,target);
 if(result.command){notice(EG.execute(game,result.command,world));reserveSet();saveGame();renderPanel(true)}
 else changeSelection(result.selection);
 dirty=true;
}
let pointers=new Map(),drag=false,vx=0,vy=0,lastMove=0,gesture=null,modPointer=null;
const mod=$('mod');
function setMod(active){mod.setAttribute('aria-pressed',String(active));if(!active)modPointer=null}
mod.addEventListener('pointerdown',e=>{if(modPointer!==null)return;modPointer=e.pointerId;mod.setPointerCapture(e.pointerId);setMod(true);e.preventDefault()});
for(const type of ['pointerup','pointercancel','lostpointercapture'])mod.addEventListener(type,e=>{if(e.pointerId===modPointer)setMod(false)});
function resetGesture(){pointers.clear();gesture=null;drag=false;vx=vy=0;$('selection-box').hidden=true}
addEventListener('blur',()=>{setMod(false);stopStick();resetGesture()});
document.addEventListener('visibilitychange',()=>{if(document.hidden){setMod(false);stopStick();resetGesture();saveGame()}});
canvas.addEventListener('contextmenu',e=>e.preventDefault());
canvas.addEventListener('pointerdown',e=>{
 if(e.button!==0&&e.button!==2)return;canvas.setPointerCapture(e.pointerId);
 if(!pointers.size){drag=false;vx=vy=0;gesture={legacy:classicControls,modified:e.button===2||modPointer!==null,start:[e.clientX,e.clientY],draft:grid&&!!buildType};}
 else {drag=true;gesture.modified=false;gesture.draft=false;gesture.pinch=true;$('selection-box').hidden=true}
 pointers.set(e.pointerId,[e.clientX,e.clientY]);lastMove=performance.now();e.preventDefault();
});
canvas.addEventListener('pointermove',e=>{
 const old=pointers.get(e.pointerId);if(!old||!gesture)return;
 const next=[e.clientX,e.clientY],dx=next[0]-old[0],dy=next[1]-old[1],now=performance.now(),dt=Math.max(8,now-lastMove);lastMove=now;
 if(Math.hypot(next[0]-gesture.start[0],next[1]-gesture.start[1])>8){if(!drag&&modPointer!==null)gesture.modified=true;drag=true}
 if(pointers.size===2){drag=true;vx=vy=0;const other=[...pointers].find(([id])=>id!==e.pointerId)[1],before=Math.hypot(old[0]-other[0],old[1]-other[1]),after=Math.hypot(next[0]-other[0],next[1]-other[1]);if(before>4)setZoom(view.zoom*after/before);pan(dx/2,dy/2)}
 else if(drag){
  const action=gestureAction({...gesture,drag:true});
  if(action==='box'){const b=$('selection-box'),[x,y]=gesture.start;b.hidden=false;Object.assign(b.style,{left:Math.min(x,next[0])+'px',top:Math.min(y,next[1])+'px',width:Math.abs(next[0]-x)+'px',height:Math.abs(next[1]-y)+'px'})}
  else if(action==='place-drag')moveDraft(...screenPoint(...next));
  else if(action==='pan'){pan(dx,dy);vx=.5*vx+.5*dx/dt;vy=.5*vy+.5*dy/dt}
 }
 pointers.set(e.pointerId,next);
});
function end(e){
 if(!pointers.has(e.pointerId))return;pointers.delete(e.pointerId);
 if(e.type!=='pointerup'){resetGesture();return}
 if(pointers.size)return;
 if(gesture&&game&&$('start-game').hidden){
  if(!drag&&modPointer!==null)gesture.modified=true;
  const action=gestureAction({...gesture,drag});
  if(action==='box'){changeSelection(view.zoom>=.8?EG.selectBox(game,projectUnit,[...gesture.start,e.clientX,e.clientY]):EG.emptySelection());vx=vy=0}
  else if(!drag&&action!=='none')mapTap(e.clientX,e.clientY,action);
 }
 $('selection-box').hidden=true;gesture=null;
 if(performance.now()-lastMove>100)vx=vy=0;
}
for(const type of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(type,end);
canvas.addEventListener('wheel',e=>{e.preventDefault();setZoom(view.zoom*Math.exp(-e.deltaY*.0015))},{passive:false});

// Native navigation: no simulated mouse drags or WebGL readback are needed.
let classicControls=false;try{classicControls=localStorage.getItem('vs-controls')==='legacy'}catch{}
const stick=$('joystick'),thumb=$('stick-thumb'),dock=$('mobile-dock'),mini=$('mini-map'),ctxMini=mini.getContext('2d');
let stickId=null,stickVelocity={x:0,y:0},miniFactor=1,miniCenter={x:0,y:0},miniDrag=null,miniDirty=true,miniLast='',miniLastDraw=0;
const miniExtent=2*EXT;
const miniSource=document.createElement('canvas');miniSource.width=miniSource.height=512;
const miniCtx=miniSource.getContext('2d'),image=miniCtx.createImageData(512,512);
const colors={1:[150,137,123],12:[157,155,103],25:[68,103,63],26:[129,145,85],27:[157,151,95],29:[145,130,97],32:[145,143,133],35:[93,139,112],41:[37,70,91]};
for(let y=0;y<512;y++)for(let x=0;x<512;x++){const i=((y*4+2)*2048+x*4+2)*4,k=(y*512+x)*4,c=colors[national.bytes[i+2]]||[39,70,88];image.data.set([...c,255],k)}
miniCtx.putImageData(image,0,0);
function syncControls(){
 $('control-mode').textContent=classicControls?'Comandi: Ver Sacrum':'Comandi: Seven Kingdom';
 $('control-mode').setAttribute('aria-pressed',String(classicControls));
 $('mod').title=classicControls?'MOD + trascina: selezione multipla; MOD + tocco: deseleziona':'MOD + tocco: ordine; MOD + trascina: sposta visuale';
 $('control-help').textContent=classicControls?'Tocco: seleziona / ordina · MOD: gruppo / deseleziona':'Tocco: seleziona · MOD + tocco: ordine · trascina: gruppo';
}
$('control-mode').onclick=()=>{classicControls=!classicControls;try{localStorage.setItem('vs-controls',classicControls?'legacy':'seven')}catch{}resetGesture();setMod(false);syncControls();renderPanel(true)};
function stopStick(){stickId=null;stickVelocity={x:0,y:0};thumb.style.transform='';stick.classList.remove('active')}
function stickMove(e){const r=stick.getBoundingClientRect(),dx=e.clientX-r.left-r.width/2,dy=e.clientY-r.top-r.height/2;stickVelocity=stickVector(dx,dy,r.width/2);const d=Math.hypot(dx,dy),scale=d?Math.min(1,r.width*.31/d):0;thumb.style.transform='translate('+dx*scale+'px,'+dy*scale+'px)';}
stick.addEventListener('pointerdown',e=>{if(stickId!==null||!$('start-game').hidden)return;stickId=e.pointerId;stick.setPointerCapture(e.pointerId);vx=vy=0;stick.classList.add('active');stickMove(e);e.preventDefault()});
stick.addEventListener('pointermove',e=>{if(e.pointerId===stickId){stickMove(e);e.preventDefault()}});
for(const event of ['pointerup','pointercancel','lostpointercapture'])stick.addEventListener(event,e=>{if(e.pointerId===stickId)stopStick()});
$('dock-toggle').onclick=()=>{dock.hidden=!dock.hidden;$('dock-toggle').setAttribute('aria-expanded',String(!dock.hidden));if(dock.hidden){stopStick();setMod(false)}};
function clampMini(){const h=miniExtent/(2*miniFactor);miniCenter.x=clamp(miniCenter.x,-EXT+h,EXT-h);miniCenter.y=clamp(miniCenter.y,-EXT+h,EXT-h)}
function zoomMini(n){miniFactor=clamp(n,1,4);miniCenter={x:view.x,y:view.y};clampMini();$('mini-level').textContent=miniFactor+'×';$('mini-minus').disabled=miniFactor===1;$('mini-plus').disabled=miniFactor===4;miniDirty=true}
$('mini-plus').onclick=()=>zoomMini(miniFactor+.5);$('mini-minus').onclick=()=>zoomMini(miniFactor-.5);
$('mini-toggle').onclick=()=>{const p=$('mini-panel');p.hidden=!p.hidden;$('mini-toggle').setAttribute('aria-expanded',String(!p.hidden));miniDirty=true};
function miniUV(e){const r=mini.getBoundingClientRect();return {u:clamp((e.clientX-r.left)/r.width,0,1),v:clamp((e.clientY-r.top)/r.height,0,1)}}
mini.addEventListener('pointerdown',e=>{if(miniDrag)return;mini.setPointerCapture(e.pointerId);miniDrag={id:e.pointerId,x:e.clientX,y:e.clientY,center:{...miniCenter},moved:false};e.preventDefault()});
mini.addEventListener('pointermove',e=>{if(miniDrag?.id!==e.pointerId)return;const r=mini.getBoundingClientRect(),dx=e.clientX-miniDrag.x,dy=e.clientY-miniDrag.y;if(Math.hypot(dx,dy)>6)miniDrag.moved=true;if(miniDrag.moved){miniCenter={x:miniDrag.center.x-dx/r.width*miniExtent/miniFactor,y:miniDrag.center.y+dy/r.height*miniExtent/miniFactor};clampMini();miniDirty=true}e.preventDefault()});
for(const event of ['pointerup','pointercancel','lostpointercapture'])mini.addEventListener(event,e=>{if(miniDrag?.id!==e.pointerId)return;if(event==='pointerup'&&!miniDrag.moved){const {u,v}=miniUV(e),p=miniPoint(u,v,miniCenter,miniExtent,miniFactor);view.x=clamp(p.x,-950000,950000);view.y=clamp(p.y,-950000,850000);vx=vy=0;dirty=true;}miniDrag=null;miniDirty=true});
function drawMini(now){if($('mini-panel').hidden||!$('start-game').hidden)return;const sig=[view.x,view.y,view.zoom,miniFactor,miniCenter.x,miniCenter.y,...(game?.units||[]).flatMap(u=>[Math.round(u.x/200),Math.round(u.y/200)])].join(':');if(!miniDirty&&sig===miniLast||now-miniLastDraw<100)return;miniLastDraw=now;miniLast=sig;miniDirty=false;
 const extent=miniExtent/miniFactor,px=x=>(x-miniCenter.x+extent/2)/extent*mini.width,py=y=>(miniCenter.y+extent/2-y)/extent*mini.height;
 ctxMini.drawImage(miniSource,(miniCenter.x+EXT-extent/2)/miniExtent*512,(EXT-miniCenter.y-extent/2)/miniExtent*512,512/miniFactor,512/miniFactor,0,0,mini.width,mini.height);
 ctxMini.fillStyle='#f0cb79';for(const u of game?.units||[]){ctxMini.fillRect(px(u.x)-1,py(u.y)-1,3,3)}
 const w=Math.max(5,W/view.zoom/extent*mini.width),h=Math.max(5,H/view.zoom/extent*mini.height);ctxMini.strokeStyle='#fff7c5';ctxMini.lineWidth=1.5;ctxMini.strokeRect(px(view.x)-w/2,py(view.y)-h/2,w,h);
}
syncControls();zoomMini(1);
let lastSave=0,savePending=false;
const LOGISTICS_SAVE_KEY='ver-sacrum-def:logistics:v1';
function saveGame(){if(!game)return;try{localStorage.setItem(game.logistics?LOGISTICS_SAVE_KEY:EG.SAVE_KEY,EG.encode(game));$('storage-warning').hidden=true;lastSave=performance.now();savePending=false}catch(e){$('storage-warning').textContent='Salvataggio non riuscito: '+e.message;$('storage-warning').hidden=false}}
function centerGroup(){if(!game){setZoom(VILLAGE_ZOOM);return}const u=game.units.find(u=>selection.units.includes(u.id)&&!u.inside)||game.units.find(u=>!u.inside)||game.units[0];view.x=u.x;view.y=u.y;setZoom(VILLAGE_ZOOM)}
function loadSession(g){game=g;if(g.logistics){EG.enableFood(g);EG.enableGovernance(g);EG.enableStorage(g);EG.enableFoodDistribution(g)}housingPicks.clear();trailKey='';deselect();reserveSet();refreshTrails();$('start-game').hidden=true;centerGroup();saveGame();dirty=true;if(!g.logistics)notice('Partita precedente: modalità scorta comune legacy. Nuova partita per la logistica fisica.');else notice('Seleziona un giovane e designa un punto di raccolta.')}
function syncResumeButtons(){try{$('resume-game').disabled=!game?.logistics&&!localStorage.getItem(LOGISTICS_SAVE_KEY);$('resume-legacy').disabled=!(game&&!game.logistics)&&!localStorage.getItem(EG.SAVE_KEY)}catch{$('resume-game').disabled=!game?.logistics;$('resume-legacy').disabled=!(game&&!game.logistics)}}
function showMenu(){stopStick();setMod(false);resetGesture();cancelDraft();saveGame();$('start-game').hidden=false;syncResumeButtons();renderPanel(true)}
$('game-menu').onclick=showMenu;
function resumeMode(logistics){try{if(game&&!!game.logistics===logistics){$('start-game').hidden=true;renderPanel(true);dirty=true;return}const g=EG.decode(localStorage.getItem(logistics?LOGISTICS_SAVE_KEY:EG.SAVE_KEY),catalog);if(!!g.logistics!==logistics)throw Error('Modalità del salvataggio non corrispondente');saveGame();loadSession(g)}catch(e){$('session-note').textContent=e.message+' · Il salvataggio non è stato sovrascritto.'}}
$('resume-game').onclick=()=>resumeMode(true);$('resume-legacy').onclick=()=>resumeMode(false);
// Find a viable starter from the existing geography, not a fixed mountain coordinate.
// National raster is used only to shortlist nearby packs; detailed terrain verifies each candidate.
function starterCandidates(){
 const n=2048,step=2*EXT/n,bytes=national.bytes,ix=Math.floor((start[0]+EXT)/step),iy=Math.floor((EXT-start[1])/step),out=[];
 const at=(i,j)=>{if(i<0||j<0||i>=n||j>=n)return {code:0,height:0};const k=(j*n+i)*4;return {code:bytes[k+2],height:Math.max(0,bytes[k]*256+bytes[k+1]-12000)}};
 for(let j=iy-64;j<=iy+64;j++)for(let i=ix-64;i<=ix+64;i++){
  const t=at(i,j);if(![12,26,27,29].includes(t.code)||t.height>=1250)continue;
  const x=-EXT+(i+.5)*step,y=EXT-(j+.5)*step;if(!coastLand(x,y))continue;
  const slope=Math.hypot(at(i+1,j).height-at(i-1,j).height,at(i,j+1).height-at(i,j-1).height)/(2*step);if(slope>.16)continue;
  let forest=Infinity;for(let b=-3;b<=3;b++)for(let a=-3;a<=3;a++)if(at(i+a,j+b).code===25)forest=Math.min(forest,Math.hypot(a,b));
  if(!Number.isFinite(forest))continue;
  out.push({x,y,score:Math.hypot(x-start[0],y-start[1])+forest*1600+slope*10000+t.height*.8,key:Math.floor(x/REG)+':'+Math.floor(y/REG)});
 }
 out.sort((a,b)=>a.score-b.score);
 const seen=new Set(),result=[];for(const p of out){if(seen.has(p.key))continue;seen.add(p.key);result.push(p);if(result.length>=8)break}return result;
}
function findSpawnOrigin(origin,seed){
 const def=genericCatalog.find(d=>d.id==='generic-small-basic-timber'),empty=new Set();
 const walk=(x,y)=>{const t=gameTerrain(x,y);return !!t.code&&t.walk&&!t.water&&t.code!==1};
 const segment=(ax,ay,bx,by)=>{const n=Math.max(1,Math.ceil(Math.hypot(bx-ax,by-ay)/2));for(let i=0;i<=n;i++)if(!walk(ax+(bx-ax)*i/n,ay+(by-ay)*i/n))return false;return true};
 const candidate=(x,y)=>{
  const t=gameTerrain(x,y);if(!t.code||!t.local||t.code===1||!t.build)return null;
  const f=footprint(def,x,y);if(validateLevelled(def,f.a,f.b,empty,gameTerrain,foundationTerrainHeight))return null;
  // Require a reachable wooded point within the prototype order radius.
  for(const radius of [16,32,48,64,80,96])for(let i=0;i<16;i++){
   const a=i*Math.PI/8,fx=x+Math.cos(a)*radius,fy=y+Math.sin(a)*radius,s=gameTerrain(fx,fy);
   if(!s.local||!s.forest||!s.walk||s.water||!segment(x,y,fx,fy))continue;
   try{const g=EG.createGame(seed,{x,y},gameTerrain,EG.CONFIG.count,true);if(g.units.every(u=>Math.hypot(u.x-x,u.y-y)<12))return g}catch{}
  }
  return null;
 };
 for(let r=0;r<=1536;r+=32){const n=r===0?1:Math.min(128,Math.ceil(2*Math.PI*r/32));for(let i=0;i<n;i++){
  const a=i*Math.PI*2/n,g=candidate(origin.x+Math.cos(a)*r,origin.y+Math.sin(a)*r);if(g)return g
 }}
 return null;
}
async function prepareTerrain(origin){
 view.x=origin.x;view.y=origin.y;setZoom(VILLAGE_ZOOM);stream();
 const key=Math.floor(view.x/REG)+':'+Math.floor(view.y/REG);
 for(let i=0;i<100&&!local.has(key)&&!streamDisabled&&!(failed.get(key)>Date.now());i++)await new Promise(r=>setTimeout(r,100));
 return local.has(key);
}
$('new-game').onclick=async()=>{const btn=$('new-game');btn.disabled=true;$('resume-game').disabled=true;$('resume-legacy').disabled=true;try{
 let hasSave=!!game?.logistics;try{hasSave=hasSave||!!localStorage.getItem(LOGISTICS_SAVE_KEY)}catch{}
 if(hasSave&&!confirm('Iniziare una nuova partita logistica? Il salvataggio logistico corrente verrà sostituito. Le partite precedenti restano separate.'))return;
 const seed=crypto.getRandomValues(new Uint32Array(1))[0],candidates=starterCandidates();
 if(!candidates.length)throw Error('Nessuna zona iniziale individuata nei dati geografici');
 for(let i=0;i<candidates.length;i++){
  $('session-note').textContent='Ricerca di terreno e bosco raggiungibile ('+(i+1)+'/'+candidates.length+')…';
  if(!await prepareTerrain(candidates[i]))continue;
  const g=findSpawnOrigin(candidates[i],seed);
  if(g){loadSession(g);return}
  await new Promise(r=>setTimeout(r,0));
 }
 throw Error('Nessun terreno iniziale verificato. Riprova Nuova partita dopo il caricamento dei dati locali.');
 }catch(e){$('session-note').textContent=e.message}finally{btn.disabled=false;syncResumeButtons()}};
addEventListener('pagehide',saveGame);
$('epoch').onclick=()=>{ancient=!ancient;hydro=makeHydro(ancient?historicalRivers(coast.rivers,forward,inverse):coast.rivers);riverKey='';treeKey='';$('epoch').textContent=ancient?'1000 a.C.':'Oggi';$('epoch').title=ancient?historyNote:'Rete moderna Natural Earth';$('geo-source').textContent=ancient?'1000 a.C. indicativo · Po ricostruito':'Idrografia moderna · Natural Earth';dirty=true};
$('plus').onclick=()=>setZoom(view.zoom*1.7);$('minus').onclick=()=>setZoom(view.zoom/1.7);$('gamezoom').onclick=centerGroup;$('reset').onclick=()=>{view.x=0;view.y=-50000;setZoom(Math.min(W,H)/1350000)};
$('relief').onclick=()=>{view.tilt=!view.tilt;$('relief').setAttribute('aria-pressed',String(view.tilt));dirty=true};
$('inspect').onclick=()=>{const show=$('info').hidden;$('info').hidden=!show;$('source').hidden=!show;$('inspect').setAttribute('aria-pressed',String(show));dirty=true};
$('fs').onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}catch{}};
window.VerSacrumTerrain=Object.freeze({at:inspectAt,canBuild:(x,y,w=20,h=20)=>[[0,0],[-w/2,-h/2],[w/2,-h/2],[-w/2,h/2],[w/2,h/2]].every(([a,b])=>inspectAt(x+(view.iso?(a-b)*Math.SQRT1_2:a),y+(view.iso?(a+b)*Math.SQRT1_2:b)).build),segmentWalkable:(ax,ay,bx,by)=>{const n=Math.max(1,Math.ceil(Math.hypot(bx-ax,by-ay)/2.5));if(n>2048)return false;for(let i=0;i<=n;i++){const x=ax+(bx-ax)*i/n,y=ay+(by-ay)*i/n,[a,b]=toGrid(x,y);if(!walkAt(x,y))return false;}return true}});
window.addEventListener('resize',resize);resize();$('status').hidden=true;showMenu();$('geo-source').textContent='1000 a.C. indicativo · Po ricostruito';$('epoch').title=historyNote;
let visibleWater=false,lastWaterFrame=0,cameraSignature='',simTime=0;
function detectWater(){if(view.zoom<.035)return false;const sx=W/view.zoom*.65,sy=H/view.zoom*.95;for(let j=-2;j<=2;j++)for(let i=-2;i<=2;i++){const x=view.x+i*sx/2,y=view.y+j*sy/2;if(waterAt(x,y)||hydro.at(x,y).river)return true}return false}
function loop(now){requestAnimationFrame(loop);const dt=Math.min(100,now-lastFrame||16);lastFrame=now;if(game&&$('start-game').hidden){simTime+=dt/1000;if(simTime>=.05){refreshTrails();const before=game.buildings.length;const sim=EG.tick(game,simTime,world);simTime=0;if(game.buildings.length!==before)reserveSet();refreshTrails();if(sim.changed){dirty=true;savePending=true}for(const event of sim.events)notice(event);if(savePending&&now-lastSave>=1000)saveGame();}}else simTime=0;if(stickId!==null&&$('start-game').hidden){pan(-stickVelocity.x*dt*.36,-stickVelocity.y*dt*.36)}drawMini(now);if(!pointers.size&&stickId===null&&Math.hypot(vx,vy)>.03){pan(vx*dt,vy*dt);const decay=Math.exp(-dt/110);vx*=decay;vy*=decay}if(dirty){dirty=false;uniforms.waterTime.value=now/1000;const signature=[view.x,view.y,view.zoom,view.tilt,grid,buildType?.micro,W,H,ancient].join(':');if(signature!==cameraSignature||(atlasDirty&&view.zoom>=.045)){cameraSignature=signature;cameraUpdate();updateRiver();updateTrees();visibleWater=detectWater()}updateBuildings();updateVillager(now);updateFaunaView();renderer.render(scene,camera);fps=lastRender&&now-lastRender<250?fps*.85+.15*1000/Math.max(1,now-lastRender):0;lastRender=now;hud(now)}else if(visibleWater&&now-lastWaterFrame>=1000/24){lastWaterFrame=now;uniforms.waterTime.value=now/1000;renderer.render(scene,camera)}if(!pointers.size)stream()}
requestAnimationFrame(loop);
// Read-only diagnostics for explicit automated browser verification; never enabled in normal play.
if(new URLSearchParams(location.search).get('earlyTest')==='1'){
 window.VerSacrumEarlyTest=Object.freeze({
  snapshot:()=>game?JSON.parse(EG.encode(game)):null,
  selection:()=>JSON.parse(JSON.stringify(selection)),
  projectUnit:id=>{const u=game?.units.find(u=>u.id===id&&!u.inside);return u?projectUnit(u):null},
  projectBuilding:id=>{const b=game?.buildings.find(b=>b.id===id);if(!b)return null;const d=definition(b),[x,y]=toWorld(b.a+d.w/2,b.b+d.h/2);const v=new THREE.Vector3(x-view.x,(buildingElevation(d,b.a,b.b)-uniforms.baseHeight.value)*uniforms.vertical.value+1,-(y-view.y)).project(camera);return [(v.x+1)*W/2,(1-v.y)*H/2]},
  projectDepot:id=>{const d=game?.depots.find(d=>d.id===id);if(!d)return null;const v=new THREE.Vector3(d.x-view.x,(surfaceHeight(d.x,d.y)-uniforms.baseHeight.value)*uniforms.vertical.value+.1,-(d.y-view.y)).project(camera);return [(v.x+1)*W/2,(1-v.y)*H/2]},
  view:()=>({x:view.x,y:view.y,zoom:view.zoom,fps,localPacks:local.size}),
  candidate:kind=>{
   if(!game)return null;const u=selectedBuilder()||game.units.find(v=>selection.units.includes(v.id)&&!v.inside);if(!u)return null;
   const samples=[];
   for(let sy=35;sy<H-30;sy+=12)for(let sx=35;sx<W-35;sx+=12){
    if(document.elementFromPoint(sx,sy)!==canvas)continue;
    const [x,y]=screenPoint(sx,sy);if(!Number.isFinite(x)||!Number.isFinite(y))continue;
    const d=Math.hypot(x-u.x,y-u.y);if(d>EG.CONFIG.maxDistance-4||d<2)continue;
    samples.push({sx,sy,x,y,d});
   }
   samples.sort((a,b)=>a.d-b.d);let attempts=0;
   for(const p of samples){
    if(kind==='build'||kind==='badLot'){
     if(!buildType)continue;const f=footprint(buildType,p.x,p.y),reason=EG.constructionReason(game,u,buildType,f.a,f.b,world);
     if(kind==='badLot'&&reason)return {...p,reason};
     if(kind==='build'&&!reason){
      // Test-only preference: when founding the village, keep the existing ground depot inside the 20x20 area.
      if(buildType.totem&&game.depots.length){const d=game.depots[0];if(Math.abs(p.x-d.x)>44||Math.abs(p.y-d.y)>44)continue}
      if(++attempts>40)break;const lot={catalogId:buildType.id,a:f.a,b:f.b,status:'site'};if(EG.approach(u,accessPoints(lot),world.withLot(buildType,f.a,f.b)))return p}
    }else if(['fiber','wild','seed','stone'].includes(kind)&&world[kind](p.x,p.y)&&EG.route(u,p,world.walk,world.segment)){return p}
    else{
     const target=pickTarget(p.sx,p.sy,p.x,p.y);
     if(kind==='gather'&&target.kind==='forest'&&EG.zoneLeft(game,EG.zoneKey(p.x,p.y),Date.now())>0||kind==='move'&&target.kind==='ground'&&world.walk(p.x,p.y)){
      if(++attempts>40)break;if(EG.route(u,p,world.walk,world.segment))return p
     }
    }
   }
   return null;
  }
 });
}

