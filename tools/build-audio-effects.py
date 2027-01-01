import math, struct, wave
from pathlib import Path
root=Path('docs/audio')
RATE=16000
def tone(f,d,t,shape):
    x=2*math.pi*f*t
    val=math.sin(x) if shape=='sine' else (2*(f*t-math.floor(f*t+.5)) if shape=='sawtooth' else 2/math.pi*math.asin(math.sin(x)))
    return val*math.exp(-6*t/d)*min(1,t/.005)*min(1,max(0,(d-t)/.008))
def make(path,seq,shape='sine'):
    n=int(RATE*(max(x+d for f,d,x in seq)+.03))
    frames=[]
    for i in range(n):
        t=i/RATE
        v=sum(tone(f,d,t-x,shape) for f,d,x in seq if x<=t<x+d)*.65
        frames.append(struct.pack('<h',int(max(-1,min(1,v))*32767)))
    with wave.open(str(root/path),'wb') as w:w.setparams((1,2,RATE,0,'NONE','not compressed'));w.writeframes(b''.join(frames))
effects={'tap':[(520,.08,0)],'success':[(523,.18,0),(659,.18,.12),(784,.26,.24)],'error':[(233,.16,0),(185,.24,.17)],'retry':[(392,.16,0),(349,.22,.13)],'pair':[(659,.12,0),(880,.22,.11)],'star':[(523,.15,0),(659,.15,.1),(784,.15,.2),(1047,.34,.3)],'calm':[(392,.5,0),(330,.7,.38)]}
for k,v in effects.items():make('fx-'+k+'.wav',v,'sawtooth' if k=='error' else 'triangle' if k=='retry' else 'sine')
for f in [261.63,293.66,329.63,349.23,392,440,493.88]:
    for d in [.75,1.8]:make(('note-'+str(f)+'-'+str(d)).replace('.','_')+'.wav',[(f,d,0)])
# Bruit de fond doux (6 s) pour « Écoute dans le bruit » : aucun son externe, aucun clip parole.
import random
def make_noise(path, seconds=6.0):
    rng = random.Random(12345)
    n = int(RATE * seconds)
    frames = []
    last = 0.0
    for i in range(n):
        white = rng.uniform(-1, 1)
        last = last * 0.96 + white * 0.04
        env = min(1, i / (RATE * 0.15), (n - i - 1) / (RATE * 0.15))
        frames.append(struct.pack('<h', int(max(-1, min(1, last * 3.2 * env * 0.5)) * 32767)))
    with wave.open(str(root / path), 'wb') as w:
        w.setparams((1, 2, RATE, 0, 'NONE', 'not compressed')); w.writeframes(b''.join(frames))
make_noise('noise-doux.wav')
