/* Gaia Engine geographic loader: transfer measured data, never paint CPU textures. */
importScripts("./terrain-worker.js?v=010");
self.onmessage=async e=>{
 const {i,j,id}=e.data;
 try{const p=await measuredRegion(i,j);const data=new Uint8ClampedArray(p.pixels);self.postMessage({id,i,j,source:p.source,data},[data.buffer])}
 catch(error){self.postMessage({id,i,j,error:String(error)})}
};
