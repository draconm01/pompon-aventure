from pathlib import Path
from hashlib import sha256
from zipfile import ZipFile, ZIP_DEFLATED
import os

r=Path(__file__).resolve().parents[1]
de=r/'deliver'
files={p.relative_to(r).as_posix():p for p in (r/'tools').iterdir() if p.is_file()}
files.update({p.relative_to(r).as_posix():p for p in (r/'evidence').iterdir() if p.is_file()})
files.update({x:r/x for x in ('REPRODUCTION.md','app/package.json','app/capacitor.config.json','app/www/index.html')})
files.update({p.name:p for p in de.glob('*.md')})
for parent,dirs,names in os.walk(r/'app/android'):
    dirs[:]=[d for d in dirs if d not in {'build','.gradle','.idea','.git'}]
    for n in names:
        if n.startswith('.') or n in {'local.properties','google-services.json'} or n.endswith(('.jks','.keystore')):
            continue
        p=Path(parent)/n
        key=p.relative_to(r).as_posix()
        if '/src/androidTest/' not in key and '/src/test/' not in key:
            files[key]=p
a=de/'Pompon_Alpha1_5_1_Sources_et_preuves.zip'
sums=[]
with ZipFile(a,'w',ZIP_DEFLATED,compresslevel=9) as z:
    for n,p in sorted(files.items()):
        data=p.read_bytes()
        if n.endswith('.log'):
            data=data.replace(str(r.parent).encode(),b'<espace-de-test>')
        z.writestr(n,data)
        sums.append(sha256(data).hexdigest()+'  '+n)
    z.writestr('SHA256SUMS.txt','\n'.join(sums)+'\n')
with ZipFile(a) as z:
    assert not z.testzip()
    assert len(z.namelist())==len(sums)+1
    assert all(sha256(z.read(line.split('  ',1)[1])).hexdigest()==line.split('  ',1)[0] for line in sums)
    assert 'TOTAL 34/34 contrôles.' in z.read('evidence/chromium.log').decode()
    print(a.name, len(z.namelist()), a.stat().st_size, sha256(a.read_bytes()).hexdigest())
