#!/usr/bin/env python3
"""Frozen 64 m sampled world, generated at build time, never in the browser."""
import json, math, pathlib, io
from functools import lru_cache
from concurrent.futures import ThreadPoolExecutor
import numpy as np
from PIL import Image, ImageDraw
import rasterio
from rasterio.enums import Resampling
from build_real_geography import get
from build_local_geography import forward, tag, LOOKUP
OUT=pathlib.Path(__file__).resolve().parents[1]/"data"/"world64"
REG=32768; STEP=64; PAD=2; N=516; R=6371008.8
@lru_cache(maxsize=32)
def cover(x,y):
    url="https://esa-worldcover.s3.eu-central-1.amazonaws.com/v200/2021/map/ESA_WorldCover_10m_2021_v200_"+tag(x,y)+"_Map.tif"
    with rasterio.Env(GDAL_DISABLE_READDIR_ON_OPEN="EMPTY_DIR",CPL_VSIL_CURL_ALLOWED_EXTENSIONS=".tif",GDAL_HTTP_MAX_RETRY="2",GDAL_HTTP_TIMEOUT="45"):
        with rasterio.open(url) as src:
            return src.read(1,out_shape=(5120,5120),resampling=Resampling.nearest),tuple(src.bounds)
@lru_cache(maxsize=256)
def dem(x,y):
    a=np.asarray(Image.open(io.BytesIO(get(f"https://s3.amazonaws.com/elevation-tiles-prod/terrarium/11/{x}/{y}.png").content)).convert("RGB"),np.float32)
    return a[:,:,0]*256+a[:,:,1]+a[:,:,2]/256-32768
def build(i,j):
    t=(np.arange(N)-PAD+.5)*STEP
    x,y=np.meshgrid(i*REG+t,(j+1)*REG-t);rho=np.hypot(x,y);c=rho/R;p=math.radians(42)
    lat=np.degrees(np.arcsin(np.cos(c)*math.sin(p)+y*np.sin(c)*math.cos(p)/np.maximum(rho,1e-10)))
    lon=12.5+np.degrees(np.arctan2(x*np.sin(c),rho*math.cos(p)*np.cos(c)-y*np.sin(p)*np.sin(c)))
    cls=np.zeros((N,N),np.uint8);elev=np.zeros((N,N),np.float32)
    xi=(np.floor(lon/3)*3).astype(int);yi=(np.floor(lat/3)*3).astype(int)
    for a,b in set(zip(xi.flat,yi.flat)):
        m=(xi==a)&(yi==b)
        try: arr,(w,s,e,n)=cover(a,b)
        except Exception as exc:
            print("Cover unavailable",a,b,str(exc)[:120],flush=True);continue
        ix=np.floor((lon[m]-w)/(e-w)*arr.shape[1]).astype(int).clip(0,arr.shape[1]-1)
        iy=np.floor((n-lat[m])/(n-s)*arr.shape[0]).astype(int).clip(0,arr.shape[0]-1)
        cls[m]=LOOKUP[arr[iy,ix]]
    world=256*2048;px=np.floor((lon+180)/360*world).astype(int);py=np.floor((1-np.arcsinh(np.tan(np.radians(lat)))/math.pi)/2*world).astype(int)
    tx,ty=px//256,py//256
    for a,b in set(zip(tx.flat,ty.flat)):
        m=(tx==a)&(ty==b);elev[m]=dem(a,b)[py[m]-b*256,px[m]-a*256]
    h=np.clip(np.rint(elev)+12000,0,65535).astype(np.uint16)
    data=np.stack([(h>>8).astype(np.uint8),(h&255).astype(np.uint8),cls],axis=2)
    Image.fromarray(data).save(OUT/f"w_{i}_{j}.png",compress_level=6)
def main():
    OUT.mkdir(parents=True,exist_ok=True)
    # Land polygons select tiles; restrict to Italian geographic envelope with surrounding land.
    geo=json.loads((OUT.parent/"italia-physical.json").read_text())
    size=128;mask=Image.new("1",(size,size));draw=ImageDraw.Draw(mask)
    def ring(r):return [(x/REG+64,64-y/REG) for x,y in r]
    for poly in geo["land"]:
        if poly:
            draw.polygon(ring(poly[0]),fill=1)
    # Conservative projected bounds covering peninsula, islands and northern border.
    jobs=[(i,j) for i in range(-19,20) for j in range(-21,20) if mask.getpixel((i+64,63-j))]
    sx,sy=forward(13.45,42.25)
    jobs.sort(key=lambda t:(t[0]-sx/REG)**2+(t[1]-sy/REG)**2)
    done=[]
    for i,j in jobs:
        path=OUT/f"w_{i}_{j}.png"
        try:
            if not path.exists():build(i,j)
            with Image.open(path) as im:
                if im.size!=(N,N):raise ValueError("Invalid tile size")
            done.append([i,j])
        except Exception as e:print("Tile failed",i,j,str(e)[:160],flush=True)
        if len(done)%20==0:print("World64",len(done),"/",len(jobs),flush=True)
    (OUT/"manifest.json").write_text(json.dumps({"step_m":STEP,"region_m":REG,"padding":PAD,"size":N,"packs":done,"requested":len(jobs),"source":"ESA WorldCover 2021; Mapzen DEM z11; modern geography sampled at 64 m"}))
    print("World64 complete",len(done),"/",len(jobs),"bytes",sum(p.stat().st_size for p in OUT.glob("*.png")),flush=True)
if __name__=="__main__":main()
