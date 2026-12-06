"""Скачивает фото упражнений из free-exercise-db (Unlicense) и сжимает в webp 360px.
Результат: android/build/stage/www/ex/<id>_0.webp, <id>_1.webp
Запуск: python3 tools/fetch_images.py  (нужен Pillow)"""
import json, os, io, urllib.request, concurrent.futures as cf
from PIL import Image
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT=os.path.join(ROOT,'android','build','img','ex'); os.makedirs(OUT,exist_ok=True)
CACHE=os.path.expanduser('~/.cache/exim')
import gzip
_p=os.path.join(ROOT,'data','exercises_src.json')
d=json.load(gzip.open(_p+'.gz','rt',encoding='utf-8') if os.path.exists(_p+'.gz') else open(_p,encoding='utf-8'))
B='https://raw.githubusercontent.com/yuhonas/free-exercise-db/main/exercises/'
def job(a):
    eid,k,p=a; o=os.path.join(OUT,f'{eid}_{k}.webp')
    if os.path.exists(o): return 1
    c=os.path.join(CACHE,f'{eid}_{k}.jpg')
    try:
        raw=open(c,'rb').read() if os.path.exists(c) else urllib.request.urlopen(B+p,timeout=30).read()
        im=Image.open(io.BytesIO(raw)).convert('RGB'); w=360; h=round(im.height*w/im.width)
        im.resize((w,h),Image.LANCZOS).save(o,'WEBP',quality=50,method=6); return 1
    except Exception as e: print('ERR',eid,e); return 0
jobs=[(x['id'],k,p) for x in d for k,p in enumerate(x['images'][:2])]
with cf.ThreadPoolExecutor(4) as ex: r=list(ex.map(job,jobs))
print(sum(r),'/',len(r))
