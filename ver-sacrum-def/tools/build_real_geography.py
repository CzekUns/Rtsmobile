#!/usr/bin/env python3
"""Build a lightweight, georeferenced Italy raster for Ver Sacrum DEF.
Sources: Copernicus/EEA CORINE 2018 and Mapzen/Tilezen terrain tiles.
No fictional forest boundaries or elevation samples are inserted.
"""
import io, math, json, pathlib
from concurrent.futures import ThreadPoolExecutor
import numpy as np
from PIL import Image
import requests
from requests.adapters import HTTPAdapter
from urllib3.util.retry import Retry

N=2048
EXT=1_000_000
R=6371008.8
OUT=pathlib.Path(__file__).resolve().parents[1]/"data"
PALETTE="e6004d ff0000 cc4df2 cc0000 e6cccc e6cce6 a600cc a64d00 ff4dff ffa6ff ffe6ff ffffa8 ffff00 e6e600 e68000 f2a64d e6a600 e6e64d ffe6a6 ffe64d e6cc4d f2cca6 80ff00 00a600 4dff00 ccf24d a6ff80 a6e64d a6f200 e6e6e6 cccccc ccffcc 000000 a6e6cc a6a6ff 4d4dff ccccff e6e6ff a6a6e6 00ccf2 80f2e6 00ffa6 a6ffe6 e6f2ff".split()

def get(url,params=None):
    with requests.Session() as s:
        s.mount("https://",HTTPAdapter(max_retries=Retry(total=2,backoff_factor=.6,status_forcelist=[429,500,502,503,504])))
        r=s.get(url,params=params,timeout=(15,100))
        r.raise_for_status()
        return r

def coordinates():
    a=(np.arange(N,dtype=np.float64)+.5)*(2*EXT/N)-EXT
    x,y=np.meshgrid(a,-a)
    rho=np.hypot(x,y); c=rho/R; p0=math.radians(42)
    lat=np.arcsin(np.cos(c)*math.sin(p0)+y*np.sin(c)*math.cos(p0)/np.maximum(rho,1e-10))
    lon=math.radians(12.5)+np.arctan2(x*np.sin(c),rho*math.cos(p0)*np.cos(c)-y*math.sin(p0)*np.sin(c))
    return np.degrees(lon),np.degrees(lat)

def elevation(lon,lat):
    z=8; world=256*(2**z)
    px=(lon+180)/360*world
    py=(1-np.arcsinh(np.tan(np.radians(lat)))/math.pi)/2*world
    ix=np.floor(px).astype(np.int32); iy=np.floor(py).astype(np.int32)
    tx0,tx1=ix.min()//256,ix.max()//256
    ty0,ty1=iy.min()//256,iy.max()//256
    keys=[(x,y) for y in range(ty0,ty1+1) for x in range(tx0,tx1+1)]
    mosaic=np.empty(((ty1-ty0+1)*256,(tx1-tx0+1)*256),np.float32)
    def tile(k):
        x,y=k
        url=f"https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png"
        a=np.array(Image.open(io.BytesIO(get(url).content)).convert("RGB"),np.float32)
        if a.shape!=(256,256,3): raise ValueError(f"Bad terrain tile {k}")
        return k,a[:,:,0]*256+a[:,:,1]+a[:,:,2]/256-32768
    with ThreadPoolExecutor(max_workers=8) as pool:
        for (x,y),a in pool.map(tile,keys):
            mosaic[(y-ty0)*256:(y-ty0+1)*256,(x-tx0)*256:(x-tx0+1)*256]=a
    dem=mosaic[iy-ty0*256,ix-tx0*256]
    if dem.max()<2500 or dem.min()>=0: raise ValueError("Unexpected DEM range")
    print("DEM tiles:",len(keys),"range:",float(dem.min()),float(dem.max()),flush=True)
    return dem

def corine(lon,lat):
    mx=np.radians(lon)*6378137
    my=np.arcsinh(np.tan(np.radians(lat)))*6378137
    cx=(mx.max()+mx.min())/2; cy=(my.max()+my.min())/2
    half=max(np.ptp(mx),np.ptp(my))/2+10000
    bbox=[cx-half,cy-half,cx+half,cy+half]
    palette=np.array([[int(h[i:i+2],16) for i in (0,2,4)] for h in PALETTE],np.int32)
    hosts=["copernicus.discomap.eea.europa.eu","image.discomap.eea.europa.eu","noise.discomap.eea.europa.eu"]
    errors=[]
    for host in hosts:
        try:
            root=f"https://{host}/arcgis/rest/services/Corine/CLC2018_WM/MapServer"
            params={"bbox":",".join(map(str,bbox)),"bboxSR":3857,"imageSR":3857,"size":"3072,3072","format":"png32","transparent":"true","layers":"show:1","f":"json","dpi":96}
            meta=get(root+"/export",params).json()
            if "href" not in meta or "extent" not in meta: raise ValueError(str(meta)[:300])
            ext=meta["extent"]
            image=np.asarray(Image.open(io.BytesIO(get(meta["href"]).content)).convert("RGBA"))
            h,w=image.shape[:2]
            ix=np.clip(((mx-ext["xmin"])/(ext["xmax"]-ext["xmin"])*w).astype(np.int32),0,w-1)
            iy=np.clip(((ext["ymax"]-my)/(ext["ymax"]-ext["ymin"])*h).astype(np.int32),0,h-1)
            data=image[iy,ix]
            rgb=data[:,:,:3].astype(np.int32)
            best=np.full((N,N),2**30,np.int32); cls=np.zeros((N,N),np.uint8)
            for k,col in enumerate(palette,1):
                d=((rgb-col)**2).sum(axis=2)
                m=d<best
                best[m]=d[m];cls[m]=k
            cls[(data[:,:,3]<128)|(best>36)]=0
            valid=(cls>0)&(cls<40); forest=(cls>=23)&(cls<=25)
            if valid.mean()<.12 or forest.mean()<.025 or forest.sum()/max(valid.sum(),1)>.75:
                raise ValueError(f"Unexpected CLC coverage valid={valid.mean():.3f}, forest={forest.mean():.3f}")
            print("CLC host",host,"valid land",valid.mean(),"forest",forest.mean(),flush=True)
            return cls,host
        except Exception as e:
            errors.append(f"{host}: {e}")
    raise RuntimeError("CLC export failed: "+"; ".join(errors))

def render(dem,cls):
    e=np.maximum(0,dem)
    color=np.zeros((N,N,3),np.float32)
    color[:]=[155,160,103]
    hill=np.clip((e-200)/1000,0,1)
    color=color*(1-hill[:,:,None])+np.array([136,136,105])*hill[:,:,None]
    rock=np.clip((e-1500)/1300,0,1)
    color=color*(1-rock[:,:,None])+np.array([155,150,137])*rock[:,:,None]
    for codes,c in [([23],[54,94,49]),([24],[42,77,52]),([25],[49,85,47]),([27,28,29],[102,131,72]),([26],[147,156,103]),([30],[190,179,134]),([31,32],[150,145,128]),([34],[223,227,222]),([35,36,37,38,39],[102,137,111]),([40,41,42,43,44],[66,109,120])]:
        color[np.isin(cls,codes)]=c
    # Modern built-up and farm classes are natural ground in this ancient setting;
    # no contemporary roads or settlements are drawn.
    dy,dx=np.gradient(e,2*EXT/N)
    shade=np.clip((dy-dx)*.72,-.34,.34)
    color*=1+shade[:,:,None]
    return np.clip(color,0,255).astype(np.uint8)

def main():
    lon,lat=coordinates()
    dem=elevation(lon,lat)
    cls,host=corine(lon,lat)
    enc=np.clip(np.rint(dem)+12000,0,65535).astype(np.uint16)
    data=np.stack([(enc>>8).astype(np.uint8),(enc&255).astype(np.uint8),cls],axis=2)
    OUT.mkdir(exist_ok=True)
    Image.fromarray(data).save(OUT/"geography-data.png",optimize=True)
    Image.fromarray(render(dem,cls)).save(OUT/"geography-render.png",optimize=True)
    meta={"version":1,"size":N,"extent_m":[-EXT,-EXT,EXT,EXT],"pixel_m":2*EXT/N,"projection":"Spherical AEQD, 12.5E 42N R=6371008.8","height_offset":12000,"forest_classes":[23,24,25],"land_cover":"Copernicus Land Monitoring Service CORINE Land Cover 2018 (EEA)","elevation":"Mapzen/Tilezen Terrain Tiles, AWS Open Data, zoom 8","clc_service":host,"note":"Modern measured geography, simplified for ancient gameplay; not a historical vegetation reconstruction."}
    (OUT/"geography-meta.json").write_text(json.dumps(meta,indent=2)+"\n")
    print("Generated real terrain assets",flush=True)

if __name__=="__main__":
    main()
