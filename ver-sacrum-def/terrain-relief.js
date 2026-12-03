/* Continuous screen-space relief mesh. The planar map is a single texture,
 * not individually displaced chunks. Height does not change game terrain rules. */
(function(){
"use strict";
const N=40,clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
function smooth(a,b,v){const t=clamp((v-a)/(b-a),0,1);return t*t*(3-2*t)}
function hash(x,y){let a=(Math.imul(x|0,374761393)+Math.imul(y|0,668265263))|0;a=Math.imul(a^(a>>>13),1274126177);return ((a^(a>>>16))>>>0)/4294967296}
function noise(x,y,size){let i=Math.floor(x/size),j=Math.floor(y/size),u=x/size-i,v=y/size-j;u=u*u*(3-2*u);v=v*v*(3-2*v);return (hash(i,j)*(1-u)+hash(i+1,j)*u)*(1-v)+(hash(i,j+1)*(1-u)+hash(i+1,j+1)*u)*v}
function mesh(v,sample,n=N){
 const w=v.W,h=v.H,z=v.zoom,f=v.factor,side=n+1,heights=new Float32Array(side*side),ys=new Float32Array(side*side),light=new Float32Array(side*side);
 const strength=smooth(.025,.065,z),cs=sample(v.cx,v.cy),center=cs?.code===41?0:cs?.height||0;
 for(let j=0;j<=n;j++)for(let i=0;i<=n;i++){const x=v.cx+(i/n-.5)*w/z,y=v.cy-(j/n-.5)*h/(z*f),s=sample(x,y),a=j*side+i;
 const water=s?.code===41||!s?.code,local=smooth(.18,1,z);
 const micro=water?0:local*((noise(x,y,34)-.5)*3.2+(noise(x+71,y-33,11)-.5)*1.25);
 heights[a]=(s?.code===41?0:Number.isFinite(s?.height)?s.height:center)+micro}
 for(let j=0;j<=n;j++)for(let i=0;i<=n;i++){const a=j*side+i,x=i/n,y=j/n,edge=smooth(0,.15,Math.min(y,1-y)),dx=(heights[j*side+Math.min(n,i+1)]-heights[j*side+Math.max(0,i-1)])/(Math.max(1,Math.min(n,i+1)-Math.max(0,i-1))*w/n/z),dy=(heights[Math.max(0,j-1)*side+i]-heights[Math.min(n,j+1)*side+i])/(Math.max(1,Math.min(n,j+1)-Math.max(0,j-1))*h/n/z/f);
 const displacement=clamp((heights[a]-center)*z*.48,-h*.19,h*.19)*edge*strength;
 ys[a]=y-displacement/h;
 const norm=Math.hypot(dx,dy,1);light[a]=1+clamp(((.55*dx-.60*dy+.58)/norm-.58)*.48,-.26,.22)*strength;
 }
 // Prevent foldovers while keeping the perimeter attached to the background.
 for(let i=0;i<=n;i++){ys[i]=0;ys[n*side+i]=1;for(let j=1;j<n;j++){const a=j*side+i;ys[a]=clamp(ys[a],ys[a-side]+.18/n,1-(n-j)*.18/n)}for(let j=n-1;j>0;j--){const a=j*side+i;ys[a]=Math.min(ys[a],ys[a+side]-.18/n)}}
 return {ys,light,n,W:w,H:h};
}
function projectY(m,x,y){if(!m)return y;const {n,W,H,ys}=m,u=clamp(x/W*n,0,n),v=clamp(y/H*n,0,n),i=Math.min(n-1,Math.floor(u)),j=Math.min(n-1,Math.floor(v)),fx=u-i,fy=v-j,a=j*(n+1)+i;
 // Same diagonal as the GPU's two triangles per cell.
 const q=fx+fy<=1?ys[a]+fx*(ys[a+1]-ys[a])+fy*(ys[a+n+1]-ys[a]):ys[a+n+2]+(1-fx)*(ys[a+n+1]-ys[a+n+2])+(1-fy)*(ys[a+1]-ys[a+n+2]);return q*H}
function unprojectY(m,x,y){if(!m)return y;let a=0,b=m.H;for(let i=0;i<18;i++){let c=(a+b)/2;if(projectY(m,x,c)<y)a=c;else b=c}return (a+b)/2}
function create(){
 let c,gl,program,vertex,index,texture,count,position,uv,shade,failed=false,last=null;
 try{
 c=document.createElement("canvas");gl=c.getContext("webgl",{alpha:false,antialias:false,preserveDrawingBuffer:true,powerPreference:"low-power"});
 if(!gl)throw Error("WebGL unavailable");
 const compile=(type,src)=>{const s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));return s};
 program=gl.createProgram();gl.attachShader(program,compile(gl.VERTEX_SHADER,"attribute vec2 p;attribute vec2 t;attribute float l;varying vec2 uv;varying float lit;void main(){gl_Position=vec4(p,0.,1.);uv=t;lit=l;}"));gl.attachShader(program,compile(gl.FRAGMENT_SHADER,"precision mediump float;uniform sampler2D map;varying vec2 uv;varying float lit;void main(){vec4 c=texture2D(map,uv);gl_FragColor=vec4(clamp(c.rgb*lit,0.,1.),1.);}"));gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
 position=gl.getAttribLocation(program,"p");uv=gl.getAttribLocation(program,"t");shade=gl.getAttribLocation(program,"l");vertex=gl.createBuffer();index=gl.createBuffer();texture=gl.createTexture();
 const ids=[];for(let j=0;j<N;j++)for(let i=0;i<N;i++){const a=j*(N+1)+i,b=a+1,d=a+N+1,e=d+1;ids.push(a,b,d,b,e,d)}count=ids.length;gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,index);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(ids),gl.STATIC_DRAW);
 c.addEventListener("webglcontextlost",e=>{e.preventDefault();failed=true;last=null});
 }catch(e){failed=true;console.warn("Relief renderer unavailable",e)}
 function apply(source,target,v,sample){last=null;if(failed||v.zoom<.035||source.width<2||source.height<2)return false;
 try{const m=mesh(v,sample),data=new Float32Array((N+1)*(N+1)*5);for(let j=0;j<=N;j++)for(let i=0;i<=N;i++){const k=j*(N+1)+i,a=k*5;data[a]=2*i/N-1;data[a+1]=1-2*m.ys[k];data[a+2]=i/N;data[a+3]=j/N;data[a+4]=m.light[k]}
 if(c.width!==source.width||c.height!==source.height){c.width=source.width;c.height=source.height}
 gl.viewport(0,0,c.width,c.height);gl.useProgram(program);gl.bindBuffer(gl.ARRAY_BUFFER,vertex);gl.bufferData(gl.ARRAY_BUFFER,data,gl.DYNAMIC_DRAW);
 for(const [a,n,o] of [[position,2,0],[uv,2,8],[shade,1,16]]){gl.enableVertexAttribArray(a);gl.vertexAttribPointer(a,n,gl.FLOAT,false,20,o)}
 gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,texture);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,source);
 gl.uniform1i(gl.getUniformLocation(program,"map"),0);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,index);gl.drawElements(gl.TRIANGLES,count,gl.UNSIGNED_SHORT,0);
 target.save();target.setTransform(1,0,0,1,0,0);target.drawImage(c,0,0);target.restore();last=m;return true
 }catch(e){console.warn("Relief frame fallback",e);failed=true;return false}}
 return {apply,clear:()=>{last=null},unproject:(x,y)=>unprojectY(last,x,y),available:()=>!failed};
}
window.VerSacrumRelief=Object.freeze({create,mesh,projectY,unprojectY});
})();
