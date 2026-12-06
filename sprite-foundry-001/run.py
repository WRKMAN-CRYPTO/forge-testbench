import sys, subprocess, pathlib, time, hashlib, json, random, html
from PIL import Image, ImageDraw
ROOT=pathlib.Path(__file__).resolve().parent
OUT=ROOT/'out'; OUT.mkdir(exist_ok=True)
def checkout(name,url,sha):
    p=ROOT/'upstream'/name
    if not p.exists():
        p.parent.mkdir(exist_ok=True)
        subprocess.run(['git','clone',url,str(p)],check=True)
    subprocess.run(['git','-C',str(p),'checkout','--detach',sha],check=True)
    return p
b=checkout('bitcraft','https://github.com/izag8216/bitcraft.git','12f23dc323c42760a8e9eebd30efc4a5e10cf42e')
p=checkout('PixelSkill','https://github.com/Shanghaitech-DataTech/PixelSkill.git','eadc7a1bf318a3b49b9c1bbab02c146c372b17b4')
sys.path[:0]=[str(b/'src'),str(p/'skills/astra-pixel-art/scripts')]
from bitcraft.sprite.generator import generate_sprite
from astra_pixelart.canvas import Canvas
SUBJECTS=['knight','dragon','slime','sword','tree','spell']
def commands(subject,seed):
    r=random.Random(seed)
    a=r.choice(['#7598b8','#8f9bb3','#b6a181'])
    g=r.choice(['#448c56','#72a647','#267d75'])
    ink='#202535'; hi='#e5ecf2'
    if subject=='knight':
        return [('rect',(9,14,14,11,ink)),('rect',(11,14,10,10,a)),('rect',(10,25,5,5,ink)),('rect',(17,25,5,5,ink)),('rect',(9,3,14,12,ink)),('rect',(11,5,10,8,a)),('rect',(11,9,10,3,ink)),('rect',(5,15,4,10,a)),('rect',(24,9,3,19,hi))]
    if subject=='dragon':
        return [('poly',([(15,19),(2,3),(4,20),(12,24),(27,29),(23,22)],ink)),('poly',([(13,19),(4,6),(6,19),(13,22)],'#ae4b53')),('ellipse',(18,20,7,6,ink)),('ellipse',(18,19,5,4,g)),('rect',(20,7,9,10,ink)),('rect',(21,9,7,6,g)),('rect',(25,11,2,2,hi)),('poly',([(21,8),(21,3),(25,8)],hi))]
    if subject=='slime':
        return [('ellipse',(16,21,13,8,ink)),('ellipse',(16,20,11,6,g)),('ellipse',(12,17,4,2,hi)),('rect',(11,21,2,3,ink)),('rect',(21,21,2,3,ink))]
    if subject=='sword':
        return [('poly',([(25,2),(28,5),(15,22),(10,17)],ink)),('poly',([(25,4),(26,6),(14,19),(12,17)],hi)),('line',(7,14,18,25,'#d4a14d')),('line',(6,15,17,26,'#d4a14d')),('poly',([(10,19),(13,22),(6,29),(3,26)],ink)),('line',(6,26,11,21,'#a57b43'))]
    if subject=='tree':
        return [('rect',(13,16,7,14,ink)),('rect',(15,17,3,12,'#96683f')),('ellipse',(16,12,13,11,ink)),('ellipse',(16,11,11,9,g)),('ellipse',(10,8,4,4,'#8bbd72')),('ellipse',(22,15,4,3,'#315e45'))]
    return [('poly',([(16,1),(19,10),(29,6),(24,15),(31,21),(21,22),(16,31),(12,23),(2,26),(8,16),(2,8),(12,10)],'#3552a5')),('ellipse',(16,16,8,8,'#67c6ee')),('ellipse',(16,16,4,4,hi))]
def draw(engine,subject,seed):
    if engine=='PixelSkill':
        c=Canvas(32,32)
        for name,args in commands(subject,seed): getattr(c,name)(*args)
        w,h,rgba=c.to_rgba()
        return Image.frombytes('RGBA',(w,h),bytes(rgba))
    im=Image.new('RGBA',(32,32)); d=ImageDraw.Draw(im)
    for name,args in commands(subject,seed):
        if name=='rect':
            x,y,w,h,color=args; d.rectangle((x,y,x+w-1,y+h-1),fill=color)
        elif name=='ellipse':
            x,y,rx,ry,color=args; d.ellipse((x-rx,y-ry,x+rx,y+ry),fill=color)
        elif name=='poly': d.polygon(args[0],fill=args[1])
        else: d.line(args[:4],fill=args[4])
    return im
rows=[]
for engine in ['Bitcraft','PixelSkill','WRKMAN control']:
    for subject in SUBJECTS:
        for seed in [42,43,44]:
            row=dict(engine=engine,subject=subject,seed=seed)
            path=OUT/f'{engine.replace(" ","-")}-{subject}-{seed}.png'
            try:
                start=time.perf_counter()
                if engine=='Bitcraft':
                    if subject not in ['knight','slime','sword','tree']:
                        row['status']='unsupported'; rows.append(row); continue
                    generate_sprite(template=subject,seed=seed,size=32,output=str(path))
                    with Image.open(path) as src: im=src.convert('RGBA').resize((32,32),Image.Resampling.NEAREST)
                else: im=draw(engine,subject,seed)
                im.save(path)
                row.update(status='ok',file=path.name,ms=round((time.perf_counter()-start)*1000,3),hash=hashlib.sha256(im.tobytes()).hexdigest(),opaque=sum(px[3]>0 for px in im.getdata()),colors=len(set(px for px in im.getdata() if px[3]>0)))
            except Exception as e: row.update(status='error',error=str(e))
            rows.append(row)
(OUT/'results.json').write_text(json.dumps(rows,indent=2))
s=['<!doctype html><meta charset=utf-8><meta name=viewport content="width=device-width,initial-scale=1"><title>Sprite Foundry</title><style>body{background:#151923;color:#eee;font:16px system-ui;padding:16px}section{display:flex;flex-wrap:wrap;gap:12px}article{background:#252c39;padding:12px;border-radius:8px;width:140px}img{width:128px;height:128px;image-rendering:pixelated;background:repeating-conic-gradient(#3d4350 0% 25%,#303642 0% 50%) 0/16px 16px}small{display:block}</style><h1>Sprite Foundry 001</h1><p>Static sprites. Same geometry for PixelSkill and WRKMAN control; human judgment required. Times include PNG encoding, not setup. Bitcraft additionally includes its native upscale and normalization.</p>']
for engine in ['Bitcraft','PixelSkill','WRKMAN control']:
    s.append('<h2>'+engine+'</h2><section>')
    for r in rows:
        if r['engine']!=engine: continue
        s.append('<article>'+r['subject']+' / '+str(r['seed']))
        if r['status']=='ok': s.append('<img src="'+r['file']+'"><small>'+str(r['ms'])+' ms · '+str(r['colors'])+' colors · '+str(r['opaque'])+' pixels</small>')
        else: s.append('<p>'+html.escape(r.get('error',r['status']))+'</p>')
        s.append('</article>')
    s.append('</section>')
(OUT/'index.html').write_text(''.join(s))
print(json.dumps({k:sum(r['status']==k for r in rows) for k in ['ok','unsupported','error']}))
