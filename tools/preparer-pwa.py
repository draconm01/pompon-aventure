"""Build the exact, deterministic service-worker cache inventory after integrating all local assets."""
from pathlib import Path
import hashlib,json,sys,re
tools=Path(__file__).resolve().parent
docs=Path(sys.argv[1]).resolve() if len(sys.argv)>1 else tools.parent/'docs'
template=(tools/'pwa-sw-template.js').read_bytes().decode('utf-8')
assert template.count('@@MANIFEST@@')==1
runtime_dirs={'audio','assets','icons'}
runtime_root_ext={'.html','.css','.js','.json','.webmanifest','.svg','.png','.jpg','.jpeg','.gif','.webp','.ico','.woff','.woff2','.ttf','.mp3','.wav','.ogg','.opus','.aac','.m4a','.flac'}
generated={'sw.js','offline-manifest.json'}
entries=[]
ignored=[]
for p in sorted(docs.rglob('*')):
 if not p.is_file():continue
 assert not p.is_symlink(),'Symlink non permis'
 rel=p.relative_to(docs).as_posix()
 parts=p.relative_to(docs).parts
 if rel in generated:continue
 if parts[0] in runtime_dirs or (len(parts)==1 and p.suffix.lower() in runtime_root_ext):
  assert not any(c in rel for c in '#?%\\'), 'Chemin runtime ambigu : '+rel
  raw=p.read_bytes()
  entries.append({'path':rel,'bytes':len(raw),'sha256':hashlib.sha256(raw).hexdigest()})
 else:ignored.append(rel)
names={e['path'] for e in entries}
assert {'index.html','manifest.webmanifest','icons/pompon-192.png','icons/pompon-512.png'}<=names
# Embed only the pack's count and exact byte size; no network fetch is needed for an informed decision.
index=docs/'index.html'
html=index.read_bytes().decode('utf-8')
html=re.sub(r'<meta name="pompon-offline-pack" content="\d+:\d+">','',html)
assert html.count('</head>')==1
other=sum(e['bytes'] for e in entries if e['path']!='index.html')
estimated=other+len(html.encode('utf-8'))
for _ in range(10):
 candidate=html.replace('</head>',f'<meta name="pompon-offline-pack" content="{len(entries)}:{estimated}"></head>')
 raw=candidate.encode('utf-8')
 exact=other+len(raw)
 if estimated==exact:break
 estimated=exact
else:raise AssertionError('Taille pack non stabilisée')
index.write_bytes(raw)
entry=next(e for e in entries if e['path']=='index.html')
entry.update(bytes=len(raw),sha256=hashlib.sha256(raw).hexdigest())
assert estimated==sum(e['bytes'] for e in entries)
# Audio corpus is optional before the separate audio integration, every included runtime asset is exact.
payload={'schema':1,'entries':entries}
canonical=json.dumps(payload,ensure_ascii=True,separators=(',',':'),sort_keys=True).encode()
version=hashlib.sha256(template.encode()+b'\0'+canonical).hexdigest()
manifest={'schema':1,'version':version,'entries':entries}
(docs/'offline-manifest.json').write_bytes((json.dumps({**manifest,'ignoredNonRuntime':ignored},ensure_ascii=False,indent=2)+'\n').encode('utf-8'))
(docs/'sw.js').write_bytes(template.replace('@@MANIFEST@@',json.dumps(manifest,ensure_ascii=True,separators=(',',':'))).encode('utf-8'))
print(f'Offline version {version}; {len(entries)} resources; {sum(e["bytes"] for e in entries)} bytes; ignored {ignored}')

