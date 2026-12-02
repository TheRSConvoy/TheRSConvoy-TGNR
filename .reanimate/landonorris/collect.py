from pathlib import Path
from concurrent.futures import ThreadPoolExecutor
from urllib.parse import urlsplit, unquote, quote
from html import unescape
import re, subprocess, hashlib, json

base='https://landonorris.com'
work=Path('.reanimate/landonorris')
hosts=['cdn.prod.website-files.com','assets.website-files.com','d3e54v103j8qbb.cloudfront.net','lando.itsoffbrand.io','assets.itsoffbrand.io']
pattern=re.compile(r'https://(?:'+ '|'.join(re.escape(h) for h in hosts)+r')/[^\s"\x27<>()`,\\]+')
todo=set()
def path_for(url):
    link=urlsplit(url)
    parts=link.path.strip('/').split('/')
    if any(p in ('.','..') for p in parts):raise ValueError(url)
    return Path('assets')/link.hostname/Path(*[quote(unquote(p),safe='-_.+@,%') for p in parts])
def grab(url,path):
    path.parent.mkdir(parents=True,exist_ok=True)
    if path.exists() and path.stat().st_size:return True
    part=path.with_suffix(path.suffix+'.part')
    r=subprocess.run(['curl.exe','-fgLsS','--retry','2','--max-time','60',url,'-o',str(part)],capture_output=True)
    if r.returncode:
        part.unlink(missing_ok=True)
        return False
    part.replace(path)
    return True
def local(m):
    url=unescape(m[0])
    todo.add(url)
    return '/'+quote(path_for(url).as_posix(),safe='/+@-_,.')
def clean(s):
    s=re.sub(r'<!--.*?-->','',s,flags=re.S)
    s=re.sub(r'<script\b[^>]*>.*?</script>',lambda m:'' if any(t in m[0] for t in ('google_tags_first_party','googletagmanager.com','gtag(', 'src="/avljl')) else m[0],s,flags=re.S)
    return s
routes={'/'}
done=set()
while routes-done:
    route=sorted(routes-done)[0];done.add(route)
    src=work/('home.html' if route=='/' else route.strip('/').replace('/','_')+'.html')
    if not grab(base+route,src):raise RuntimeError(route)
    s=clean(src.read_text('utf8'))
    for href in re.findall(r'href="(/[^"#?]*)',s):
        if re.fullmatch(r'/[a-zA-Z0-9/_-]*',href) and not href.startswith('//'): routes.add(href.rstrip('/') or '/')
    dest=Path('.'+route)/'index.html';dest.parent.mkdir(parents=True,exist_ok=True)
    dest.write_text(pattern.sub(local,s),'utf8')
print('Pages',sorted(done),flush=True)
runtime=(work/'runtime.js').read_text('utf8')
gl='https://lando.itsoffbrand.io/gl'
for p in re.findall(r'vQ\+["`](/[^"`]+)["`]',runtime):
    if not p.endswith('/'):
        for ext in ('webp','ktx2'):todo.add(gl+p.replace('${iQ}',ext))
for p in ['draco/draco_decoder.wasm','draco/draco_wasm_wrapper.js','draco/draco_decoder.js','basis/basis_transcoder.wasm','basis/basis_transcoder.js']:todo.add(gl+'/'+p)
for p in ('signature','btn-ui','circuits','reef','phrases','ln4','mob-landscape'):todo.add('https://assets.itsoffbrand.io/lando/rive/'+p+'.riv')
todo.add('https://lando.itsoffbrand.io/rive/page-transition.riv')
wasm='https://unpkg.com/@rive-app/canvas-lite@2.26.4/rive.wasm'
todo.add(wasm)
missing=[]
def batch(urls):
    print('Resources',len(urls),flush=True)
    with ThreadPoolExecutor(12) as pool:
        for url,ok in zip(urls,pool.map(lambda u:grab(u,path_for(u)),urls)):
            if not ok:missing.append(url)
batch(sorted(todo))
other=set(todo)
for url in list(todo):
    p=path_for(url)
    if p.suffix=='.css' and p.exists():
        raw=p.read_text('utf8')
        p.write_text(pattern.sub(local,raw),'utf8')
batch(sorted(todo-other))
for page in Path('.').glob('**/index.html'):
    if 'assets' not in page.parts and '.reanimate' not in page.parts:
        t=page.read_text('utf8')
        t=re.sub(r'(<link\b[^>]*rel="stylesheet"[^>]*?) integrity="[^"]+"',r'\1',t)
        page.write_text(t,'utf8')
for remote in (gl,'https://assets.itsoffbrand.io/lando/rive/','https://lando.itsoffbrand.io/rive/'):
    runtime=runtime.replace(remote,'/assets/'+remote.split('://')[1])
runtime=re.sub(r'"https://unpkg.com/"\.concat\((\w+)\.name,"@"\)\.concat\(\1\.version,"/rive.wasm"\)',repr('/'+path_for(wasm).as_posix()),runtime)
path_for('https://lando.itsoffbrand.io/dev-js/lando-by-OFF+BRAND.05.js').write_text(runtime,'utf8')
(work/'missing.json').write_text(json.dumps(missing,indent=2))
print('Failed',len(missing),missing[:12],flush=True)
