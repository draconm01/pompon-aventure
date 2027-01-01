#!/usr/bin/env python3
"""Verify the frozen generated clips, then synchronize all three product trees.

Existing identical files are left untouched to avoid rewriting thousands of
small files on Windows; any added or modified file is copied and checked.
"""
import filecmp, hashlib, json, shutil, subprocess, sys
from pathlib import Path
root=Path(__file__).resolve().parent.parent
docs=root/'docs'; audio=docs/'audio'
src=Path(sys.argv[1]).resolve()
def sha(p): return hashlib.sha256(p.read_bytes()).hexdigest()
def copy_if_changed(source,destination):
    destination.parent.mkdir(parents=True,exist_ok=True)
    if destination.is_file() and destination.stat().st_size==source.stat().st_size and filecmp.cmp(source,destination,shallow=False):
        return False
    shutil.copyfile(source,destination)
    assert sha(destination)==sha(source),destination
    return True
manifest=json.loads((src/'audio-build-manifest.json').read_text(encoding='utf-8'))
corpus=json.loads((audio/'corpus.json').read_text(encoding='utf-8'))
assert manifest['corpusSha256']==sha(audio/'corpus.json'),"Generated corpus does not match product"
clips=manifest['clips']
assert len(clips)==len(corpus)==len({r['id'] for r in corpus})==len({r['id'] for r in clips}),"Incomplete or duplicate corpus"
lookup={r['id']:r for r in clips}
wanted=set()
for entry in corpus:
    clip=lookup[entry['id']]; fname=entry['id']+'.mp3'
    assert clip['file']==fname and clip['text']==entry['text'] and clip['role']==entry['role'] and clip['spokenText']==entry.get('spokenText',entry['text']),entry['id']
    assert Path(fname).name==fname
    srcfile=src/fname
    assert srcfile.stat().st_size==clip['bytes'] and sha(srcfile)==clip['sha256'],fname
    wanted.add(fname)
# Refuse to silently remove anything already present in the product directory.
assert not {p.name for p in audio.glob('*.mp3')}-wanted,"Unexpected product audio; investigate before replacing"
for fname in sorted(wanted): copy_if_changed(src/fname,audio/fname)
copy_if_changed(src/'audio-build-manifest.json',audio/'audio-build-manifest.json')
subprocess.run([sys.executable,str(root/'tools/preparer-pwa.py'),str(docs)],check=True)
paths=['index.html','sw.js','manifest.webmanifest','offline-manifest.json']
paths += [p.relative_to(docs).as_posix() for group in ('audio','icons') for p in sorted((docs/group).rglob('*')) if p.is_file()]
targets=[root/'app/www',root/'app/android/app/src/main/assets/public']
for target in targets:
    for rel in paths:
        copy_if_changed(docs/rel,target/rel)
for target in [docs,*targets]:
    assert set(p.name for p in (target/'audio').glob('*.mp3'))==wanted
print('SYNC_OK clips',len(clips),'WAV',len(list(audio.glob('*.wav'))),'bytes',sum(r['bytes'] for r in clips),'HTML_SHA',sha(docs/'index.html'))
