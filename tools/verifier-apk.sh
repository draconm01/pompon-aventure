#!/usr/bin/env bash
set -euo pipefail
apk=$(realpath "${1:?Indiquer l’APK Alpha 1.5.1 à vérifier}")
old=$(realpath "${2:?Indiquer l’APK Alpha 1.4 connue}")
root=$(cd -- "$(dirname -- "$0")/.." && pwd)
build="${ANDROID_HOME:?Renseigner ANDROID_HOME}/build-tools/35.0.0"
apksigner="$build/apksigner"
"$build/aapt" dump badging "$apk" | sed -n "1,5p"
"$build/aapt" dump permissions "$apk"
"$apksigner" verify --verbose --print-certs "$apk"
"$build/zipalign" -c -P 16 4 "$apk"
python3 - "$apk" "$old" "$root" <<'PY'
from base64 import b64encode
from hashlib import sha256
from pathlib import Path
import re,sys,zipfile
apk,old,root=map(Path,sys.argv[1:])
def pin(path,sha):
    assert sha256(path.read_bytes()).hexdigest()==sha
    print(path.name,path.stat().st_size,sha)
pin(old,'55d6d4c9f426267dc3db504695df2055a565858838840a4f7103ed3272a54c89')
pin(apk,'3f4f6777e79a980efb168e8211f700b2692e509ec11c07b864f48fabebc1a2be')
pin(root/'app/www/index.html','608c7c250933e194f1fe24330454b0d3252a97e67f9df10cae7f5c279fb36106')
with zipfile.ZipFile(old) as z,zipfile.ZipFile(apk) as u:
    assert not u.testzip()
    assert z.read('assets/public/index.html')==(root/'tools/alpha14.html').read_bytes()
    assets=[n for n in z.namelist() if n.startswith('assets/public/assets/') and n.endswith('_reference_v1.png')]
    assert len(assets)==4 and all(n not in u.namelist() for n in assets)
    for n in assets:
        assert n.split('/')[-1] not in z.read('assets/public/index.html').decode()
    print('Quatre planches absentes du candidat ; total compressé :',sum(z.getinfo(n).compress_size for n in assets))
    html=u.read('assets/public/index.html').decode()
    assert html.encode()==(root/'app/www/index.html').read_bytes()
    scripts=re.findall(r'<script>(.*?)</script>',html,re.S)
    assert len(scripts)==2 and all(b64encode(sha256(s.encode()).digest()).decode() in html for s in scripts)
    print('Exact HTML embarqué et deux empreintes CSP vérifiés.')
PY
