/* Static geographic data only. Expand 64m source into the existing 8m render buffer.
 * Interpolation does NOT imply 8m measured accuracy. No external geographic API.
 */
const cache=new Map();
async function tile(i,j){
 const key=i+':'+j;if(cache.has(key))return cache.get(key);
 const promise=(async()=>{const r=await fetch('./data/world64/w_'+i+'_'+j+'.png');if(!r.ok)throw Error('Static geography HTTP '+r.status);const bmp=await createImageBitmap(await r.blob(),{colorSpaceConversion:'none'});if(bmp.width!==516||bmp.height!==516){bmp.close();throw Error('Bad world64 tile')}const c=new OffscreenCanvas(516,516),g=c.getContext('2d',{willReadFrequently:true});g.drawImage(bmp,0,0);bmp.close();return g.getImageData(0,0,516,516).data})();
 cache.set(key,promise);promise.catch(()=>cache.delete(key));while(cache.size>8)cache.delete(cache.keys().next().value);return promise;
}
const height=(a,k)=>a[k]*256+a[k+1];
self.onmessage=async e=>{const {i,j,id}=e.data;try{
 const wi=Math.floor(i/8),wj=Math.floor(j/8),a=await tile(wi,wj),data=new Uint8ClampedArray(528*528*4);
 for(let y=0;y<528;y++)for(let x=0;x<528;x++){
 const wx=i*4096+(x-8+.5)*8,wy=(j+1)*4096-(y-8+.5)*8;
 const u=(wx-wi*32768)/64+1.5,v=((wj+1)*32768-wy)/64+1.5;
 const ix=Math.floor(u),iy=Math.floor(v),fx=u-ix,fy=v-iy,k=(iy*516+ix)*4;
 const q=(Math.round(v)*516+Math.round(u))*4,p=(y*528+x)*4;
 const h=Math.round((height(a,k)*(1-fx)+height(a,k+4)*fx)*(1-fy)+(height(a,k+516*4)*(1-fx)+height(a,k+516*4+4)*fx)*fy);
 data[p]=h>>8;data[p+1]=h&255;data[p+2]=a[q+2];data[p+3]=255;
 }self.postMessage({id,i,j,source:'static64',data},[data.buffer]);
 }catch(error){self.postMessage({id,i,j,error:String(error)})}};
