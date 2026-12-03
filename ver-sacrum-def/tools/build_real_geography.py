#!/usr/bin/env python3
"""Build a lightweight, georeferenced Italy raster for Ver Sacrum DEF.
Sources: ESA WorldCover 2021 and Mapzen/Tilezen terrain tiles.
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

def worldcover(lon,lat):
    """Read decimated categorical COG tiles directly from ESA's public S3.
    Output uses internal classes: 25=tree cover (not necessarily mixed forest).
    Missing ocean-only tiles are permitted; missing Italian land is not.
    """
    import rasterio
    from rasterio.enums import Resampling
    base="https://esa-worldcover.s3.eu-central-1.amazonaws.com"
    prefix="v200/2021/map/ESA_WorldCover_10m_2021_v200_"
    # Restrict downloads to the real map's source bounds, plus one tile at edges.
    needed=(lon>=3)&(lon<=22)&(lat>=33)&(lat<=50)
    li=(np.floor(lon/3)*3).astype(np.int16)
    la=(np.floor(lat/3)*3).astype(np.int16)
    keys=sorted(set(zip(li[needed].tolist(),la[needed].tolist())))
    def tag(x,y):
        return f"{'N' if y>=0 else 'S'}{abs(y):02d}{'E' if x>=0 else 'W'}{abs(x):03d}"
    lookup=np.zeros(256,np.uint8)
    for k,v in {10:25,20:27,30:26,40:12,50:1,60:32,70:34,80:41,90:35,95:35,100:29}.items(): lookup[k]=v
    result=np.zeros((N,N),np.uint8)
    def tile(key):
        x,y=key; name=prefix+tag(x,y)+"_Map.tif"; url=base+"/"+name
        # Public bucket listing disambiguates absent ocean tiles from a failed request.
        head=requests.head(url,timeout=(15,35))
        if head.status_code==404: return key,None
        if head.status_code==403:
            # S3 may return 403 for absent keys when bucket listing is disabled.
            print("Unavailable tile; coverage QA will detect any land gaps:",name,flush=True)
            return key,None
        head.raise_for_status()
        opts={"GDAL_DISABLE_READDIR_ON_OPEN":"EMPTY_DIR","CPL_VSIL_CURL_ALLOWED_EXTENSIONS":".tif","GDAL_HTTP_MAX_RETRY":"2","GDAL_HTTP_RETRY_DELAY":"1","GDAL_HTTP_TIMEOUT":"60"}
        try:
            with rasterio.Env(**opts):
                with rasterio.open(url) as src:
                    if src.crs.to_epsg()!=4326: raise ValueError("Unexpected WorldCover projection")
                    arr=src.read(1,out_shape=(768,768),resampling=Resampling.nearest)
                    bounds=tuple(src.bounds)
        except Exception as exc:
            print("COG read fallback:",name,str(exc)[:180],flush=True)
            with rasterio.io.MemoryFile(get(url).content) as mem:
                with mem.open() as src:
                    arr=src.read(1,out_shape=(768,768),resampling=Resampling.nearest)
                    bounds=tuple(src.bounds)
        return key,(arr,bounds)
    with ThreadPoolExecutor(max_workers=4) as pool:
        for (x,y),data in pool.map(tile,keys):
            m=(li==x)&(la==y)&needed
            if data is None:
                print("No WorldCover tile:",tag(x,y),flush=True);continue
            arr,(west,south,east,north)=data
            ix=np.clip(((lon[m]-west)/(east-west)*arr.shape[1]).astype(np.int32),0,arr.shape[1]-1)
            iy=np.clip(((north-lat[m])/(north-south)*arr.shape[0]).astype(np.int32),0,arr.shape[0]-1)
            result[m]=lookup[arr[iy,ix]]
            print("WorldCover:",tag(x,y),flush=True)
    from PIL import ImageDraw
    geography=json.loads((OUT/"italia-physical.json").read_text())
    land=Image.new("1",(N,N)); painter=ImageDraw.Draw(land)
    def ring(r):
        return [((x+EXT)*N/(2*EXT),(EXT-y)*N/(2*EXT)) for x,y in r]
    for poly in geography["land"]:
        if poly:
            painter.polygon(ring(poly[0]),fill=1)
            for hole in poly[1:]: painter.polygon(ring(hole),fill=0)
    for poly in geography["lakes"]:
        if poly: painter.polygon(ring(poly[0]),fill=0)
    italy=(lon>=7)&(lon<=18.7)&(lat>=36.5)&(lat<=47.2)&np.asarray(land,dtype=bool)
    if np.count_nonzero(result[italy]) / max(1,np.count_nonzero(italy)) < .80:
        raise ValueError("Insufficient WorldCover data in Italy bounds")
    if np.mean(result[italy]==25)<.08:
        raise ValueError("Forest coverage missing")
    print("WorldCover Italy bounds known:",np.mean(result[italy]!=0),"tree cover:",np.mean(result[italy]==25),flush=True)
    return result,"ESA WorldCover 2021 v200 via AWS"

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
    shade=np.clip((dy-dx)*1.25,-.42,.42)
    color*=1+shade[:,:,None]
    color[(cls==41)]=[66,109,120]
    return np.clip(color,0,255).astype(np.uint8)

def main():
    lon,lat=coordinates()
    dem=elevation(lon,lat)
    cls,host=worldcover(lon,lat)
    enc=np.clip(np.rint(dem)+12000,0,65535).astype(np.uint16)
    data=np.stack([(enc>>8).astype(np.uint8),(enc&255).astype(np.uint8),cls],axis=2)
    # Verify a real lowland and Alpine highland using geographic nearest sample.
    def at(lon0,lat0):
        i=np.argmin((lon-lon0)**2+(lat-lat0)**2)
        return float(dem.flat[i]),int(cls.flat[i])
    alpine=at(10.0,46.6); po=at(11.0,45.0); print("QA Alps:",alpine,"Po plain:",po,flush=True)
    if alpine[0]<1200 or po[0]>300 or po[1]==0: raise ValueError("Geographic control points failed")
    OUT.mkdir(exist_ok=True)
    Image.fromarray(data).save(OUT/"geography-data.png",optimize=True)
    Image.fromarray(render(dem,cls)).save(OUT/"geography-render.png",optimize=True)
    meta={"version":1,"size":N,"extent_m":[-EXT,-EXT,EXT,EXT],"pixel_m":2*EXT/N,"projection":"Spherical AEQD, 12.5E 42N R=6371008.8","height_offset":12000,"forest_classes":[23,24,25],"land_cover":"ESA WorldCover 2021 v200 (tree cover; no species distinction)","elevation":"Mapzen/Tilezen Terrain Tiles, AWS Open Data, zoom 8","land_cover_service":host,"attribution":"© ESA WorldCover project 2021 / Contains modified Copernicus Sentinel data (2021) processed by ESA WorldCover consortium; CC BY 4.0; https://doi.org/10.5281/zenodo.7254221","note":"Modern measured geography, simplified for ancient gameplay; not a historical vegetation reconstruction."}
    (OUT/"geography-meta.json").write_text(json.dumps(meta,indent=2)+"\n")
    print("Generated real terrain assets",flush=True)

if __name__=="__main__":
    main()
