"""Apply the isolated offline UI to the final unified Pompon HTML; refresh inline CSP hashes."""
from pathlib import Path
import base64,hashlib,re,sys
tools=Path(__file__).resolve().parent
p=Path(sys.argv[1]) if len(sys.argv)>1 else tools.parent/'docs'/'index.html'
html=p.read_bytes().decode('utf-8')
def replace(old,new):
 global html
 assert html.count(old)==1, 'Unexpected anchor: '+repr(old[:100])
 html=html.replace(old,new,1)
if 'const offlineUi=' in html:
 start=html.index('/* PA-AUD-04: offline availability;')
 end=html.index("const app = document.querySelector('#app');",start)
 html=html[:start]+(tools/'pwa-ui.js').read_text(encoding='utf-8').rstrip()+'\n\n'+html[end:]
if 'const offlineUi=' not in html:
 replace("const app = document.querySelector('#app');",(tools/'pwa-ui.js').read_text(encoding='utf-8').rstrip()+"\n\nconst app = document.querySelector('#app');")
 replace('Sans publicité • Hors connexion • V5 Alpha 1.5.1 TEST','Sans publicité • <span id="offlineStatus" role="status">Vérification hors connexion.</span> • V5 Alpha 1.5.1 TEST <button type="button" class="secondary" id="offlineRetry" hidden>Réessayer le cache</button>')
 replace("  addListener(document.querySelector('#homeBtn'), 'click',","  offlineBadge();\n  addListener(document.querySelector('#homeBtn'), 'click',")
 # Keep this anchor independent of the audio implementation.
 anchor="showStorageNotice();\nif(window.pomponBootReady)window.pomponBootReady();"
 if anchor in html:
  replace(anchor,"showStorageNotice();\ninitOffline();\nif(window.pomponBootReady)window.pomponBootReady();")
 else:
  anchor="render();warmSpeech();showStorageNotice();\n    if(window.pomponBootReady)window.pomponBootReady();"
  replace(anchor,"render();warmSpeech();showStorageNotice();\n    initOffline();\n    if(window.pomponBootReady)window.pomponBootReady();")
 # Smaller retry button without changing the app's visual identity.
 replace('</style></head>','#offlineRetry{margin:8px;display:inline-block}#offlineRetry[hidden]{display:none!important}\n</style></head>')
# The first-run dialog must expose preparation status before the child creates a profile.
if '<p class="world-note" id="offlineSetupNote">' not in html:
 anchor='id="setupGo">Commencer avec Pompon</button></div></div></main>'
 if anchor not in html: anchor='id="setupRestore">Restaurer une sauvegarde (parent)</button></div></div></main>'
 replace(anchor, anchor.replace('</div></div></main>','</div><p class="world-note" id="offlineSetupNote"><span id="offlineStatus" role="status">Vérification hors connexion.</span> <button type="button" class="secondary" id="offlineRetry" hidden>Réessayer le cache</button></p></div></main>'))
 replace("  let selected='girl',selectedSection='ms';","  offlineBadge();\n  let selected='girl',selectedSection='ms';")
m=re.search(r'<meta http-equiv="Content-Security-Policy" content="([^"]+)">',html)
assert m
policy=m.group(1)
for directive in ("worker-src 'self'","child-src 'self'","manifest-src 'self'","media-src 'self'"):
 if not re.search(r'(?:^|;)\s*'+directive.split()[0]+r'\s',policy):policy+='; '+directive
scripts=re.findall(r'<script>(.*?)</script>',html,re.S)
assert len(scripts)==2 and not re.search(r'<script\s+[^>]*>',html)
hashes=' '.join("'sha256-"+base64.b64encode(hashlib.sha256(s.encode('utf-8')).digest()).decode()+"'" for s in scripts)
policy,n=re.subn(r'script-src\s+[^;]+','script-src '+hashes,policy)
assert n==1
html=html[:m.start(1)]+policy+html[m.end(1):]
p.write_bytes(html.encode('utf-8'))
print(p,hashlib.sha256(html.encode('utf-8')).hexdigest())

