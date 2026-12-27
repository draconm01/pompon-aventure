from pathlib import Path
import hashlib, base64, re, json, zipfile, subprocess, sys
root=Path(__file__).resolve().parents[1]
ref=root.parent/'pompon_tablette_reference/extracted/POMPON'
apk=root.parent/'pompon_tablette_reference/Pompon_Aventure_V5_Alpha1_5_1_TEST.apk'
base=(ref/'app/www/index.html').read_bytes()
new=(root/'app/www/index.html').read_bytes()
css=(root/'tools/tablette.css').read_bytes()
checks=[]
def verify(label,ok):
  assert ok,label
  checks.append({'id':label,'result':'PASS'})
verify('APK de référence authentifiée',hashlib.sha256(apk.read_bytes()).hexdigest()=='3f4f6777e79a980efb168e8211f700b2692e509ec11c07b864f48fabebc1a2be')
verify('HTML de référence authentifié',hashlib.sha256(base).hexdigest()=='608c7c250933e194f1fe24330454b0d3252a97e67f9df10cae7f5c279fb36106')
with zipfile.ZipFile(apk) as z: verify('HTML de référence exactement embarqué',z.read('assets/public/index.html')==base)
verify('Seule insertion CSS',new.replace(b'\n'+css,b'',1)==base)
verify('HTML Android et Web identiques',(root/'app/android/app/src/main/assets/public/index.html').read_bytes()==new)
script=lambda b:re.findall(b'<script>(.*?)</script>',b,re.S)
verify('Deux scripts JavaScript exactement identiques',len(script(new))==2 and script(new)==script(base))
verify('CSP inchangée et scripts authentifiés',all(base64.b64encode(hashlib.sha256(s).digest()) in new for s in script(new)) and re.search(b'Content-Security-Policy" content="([^"]+)',new)[1]==re.search(b'Content-Security-Policy" content="([^"]+)',base)[1])
verify('Deux media queries dédiées tablette',all(b'min-height: 480px' in x for x in re.findall(b'@media[^\{]+',css)) and css.count(b'@media')==2)
verify('Aucune URL ni ressource ajoutée',b'url(' not in css and b'@import' not in css)
verify('Géométrie de tracé non modifiée',b'.trace-wrap' not in css and b'.trace-canvas' not in css and b'.trace-model' not in css)
ref_files={str(x.relative_to(ref/'app')):x.read_bytes() for x in (ref/'app').rglob('*') if x.is_file()}
cand_files={str(x.relative_to(root/'app')):x.read_bytes() for x in (root/'app').rglob('*') if x.is_file()}
verify('Arborescence de l’application inchangée',set(ref_files)==set(cand_files))
verify('Seuls les deux HTML changent',{x for x in ref_files if ref_files[x]!=cand_files[x]}=={'www/index.html','android/app/src/main/assets/public/index.html'})
report={'reference_apk_sha256':hashlib.sha256(apk.read_bytes()).hexdigest(),'reference_html_sha256':hashlib.sha256(base).hexdigest(),'candidat_html_sha256':hashlib.sha256(new).hexdigest(),'checks':checks,'counts':{'PASS':len(checks),'FAIL':0}}
(root/'RESULTATS_STATIQUES_TABLETTE.json').write_text(json.dumps(report,indent=2,ensure_ascii=False)+'\n')
print(json.dumps(report,ensure_ascii=False))
