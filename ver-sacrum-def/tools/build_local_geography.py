#!/usr/bin/env python3
"""Same-origin high-detail packs for starter terrain; other regions stream on demand."""
import math, json, pathlib, io
from functools import lru_cache
import numpy as np
from PIL import Image
import rasterio
from rasterio.windows import Window
from build_real_geography import get
R=6371008.8
REGION=4096
STEP=8
PAD=8
SIZE=528
OUT=pathlib.Path(__file__).resolve().parents[1]/"data"/"local"
WC="https://esa-worldcover.s3.eu-central-1.amazonaws.com/v200/2021/map/ESA_WorldCover_10m_2021_v200_"
LOOKUP=np.zeros(256,np.uint8)
for k,v in {10:25,20:27,30:26,40:12,50:1,60:32,70:34,80:41,90:35,95:35,100:29}.items(): LOOKUP[k]=v
def forward(lon,lat):
    p,l,p0=map(math.radians,(lat,lon-12.5,42))
    c=math.acos(max(-1,min(1,math.sin(p0)*math.sin(p)+math.cos(p0)*math.cos(p)*math.cos(l))))
    k=c/math.sin(c) if c else 1
    return R*k*math.cos(p)*math.sin(l),R*k*(math.cos(p0)*math.sin(p)-math.sin(p0)*math.cos(p)*math.cos(l))
def coords(i,j):
    t=(np.arange(SIZE)-PAD+.5)*STEP
    x,y=np.meshgrid(i*REGION+t,(j+1)*REGION-t)
    rho=np.hypot(x,y); c=rho/R; p0=math.radians(42)
    lat=np.arcsin(np.cos(c)*math.sin(p0)+y*np.sin(c)*math.cos(p0)/np.maximum(rho,1e-10))
    lon=math.radians(12.5)+np.arctan2(x*np.sin(c),rho*math.cos(p0)*np.cos(c)-y*np.sin(p0)*np.sin(c))
    return np.degrees(lon),np.degrees(lat)
def tag(x,y): return f"{'N' if y>=0 else 'S'}{abs(y):02d}{'E' if x>=0 else 'W'}{abs(x):03d}"
@lru_cache(maxsize=32)
def dem_tile(x,y):
    a=np.asarray(Image.open(io.BytesIO(get(f"https://s3.amazonaws.com/elevation-tiles-prod/terrarium/13/{x}/{y}.png").content)).convert("RGB"),np.float32)
    return a[:,:,0]*256+a[:,:,1]+a[:,:,2]/256-32768
def build(i,j):
    lon,lat=coords(i,j); cls=np.zeros((SIZE,SIZE),np.uint8); elev=np.zeros((SIZE,SIZE),np.float32)
    xi=(np.floor(lon/3)*3).astype(int);yi=(np.floor(lat/3)*3).astype(int)
    for x,y in set(zip(xi.flat,yi.flat)):
        m=(xi==x)&(yi==y);url=WC+tag(x,y)+"_Map.tif"
        with rasterio.Env(GDAL_DISABLE_READDIR_ON_OPEN="EMPTY_DIR",CPL_VSIL_CURL_ALLOWED_EXTENSIONS=".tif",GDAL_HTTP_MAX_RETRY="2",GDAL_HTTP_TIMEOUT="45"):
            with rasterio.open(url) as src:
                ix=np.floor((lon[m]-src.bounds.left)/(src.bounds.right-src.bounds.left)*src.width).astype(int).clip(0,src.width-1)
                iy=np.floor((src.bounds.top-lat[m])/(src.bounds.top-src.bounds.bottom)*src.height).astype(int).clip(0,src.height-1)
                x0,x1,y0,y1=int(ix.min()),int(ix.max())+1,int(iy.min()),int(iy.max())+1
                arr=src.read(1,window=Window(x0,y0,x1-x0,y1-y0))
                cls[m]=LOOKUP[arr[iy-y0,ix-x0]]
    world=256*8192
    px=np.floor((lon+180)/360*world).astype(int)
    py=np.floor((1-np.arcsinh(np.tan(np.radians(lat)))/math.pi)/2*world).astype(int)
    tx,ty=px//256,py//256
    for x,y in set(zip(tx.flat,ty.flat)):
        m=(tx==x)&(ty==y);elev[m]=dem_tile(x,y)[py[m]-y*256,px[m]-x*256]
    if np.mean(cls!=0)<.95 or not np.isfinite(elev).all(): raise ValueError(f"Bad local coverage {i}:{j}")
    h=np.clip(np.rint(elev)+12000,0,65535).astype(np.uint16)
    data=np.stack([(h>>8).astype(np.uint8),(h&255).astype(np.uint8),cls],axis=2)
    Image.fromarray(data).save(OUT/f"r_{i}_{j}.png",optimize=True)
    print("Local pack",i,j,"elev",int(elev.min()),int(elev.max()),"tree",round(np.mean(cls==25),3),flush=True)
def main():
    OUT.mkdir(parents=True,exist_ok=True)
    jobs=set()
    for lon,lat,pad in [(13.45,42.25,1),(11,45,0),(10,46.6,0),(14.25,40.85,0)]:
        x,y=forward(lon,lat);i,j=math.floor(x/REGION),math.floor(y/REGION)
        for a in range(i-pad,i+pad+1):
            for b in range(j-pad,j+pad+1):jobs.add((a,b))
    completed=[]
    for i,j in sorted(jobs):
        try: build(i,j);completed.append([i,j])
        except Exception as e: print("Local pack failed",i,j,str(e)[:400],flush=True)
    x,y=forward(13.45,42.25);start=[math.floor(x/REGION),math.floor(y/REGION)]
    (OUT/"manifest.json").write_text(json.dumps({"region_m":REGION,"step_m":STEP,"padding":PAD,"size":SIZE,"packs":completed,"start":start}))
    if start not in completed:raise RuntimeError("Starter high-resolution pack failed")
    print("Local packs generated:",len(completed),"/",len(jobs),flush=True)
if __name__=="__main__":main()
