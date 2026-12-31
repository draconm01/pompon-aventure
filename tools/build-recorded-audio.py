#!/usr/bin/env python3
"""Build a static reviewed French corpus into MP3 assets without network TTS."""
import argparse, hashlib, io, json, math, re, subprocess, wave
from pathlib import Path
from array import array
from importlib.metadata import version
from piper_tts import PiperVoice, SynthesisConfig
from piper_tts.config import PiperConfig
import onnxruntime, lameenc, miniaudio

MODEL_SHA="b1d946fd68d0347155fa59bce0a018924abbef3c1561181db45ca463d83963ef"
CONFIG_SHA="df814aa3dfedd00510a07144442cc0a220ff21e43d03c3b078444fc0be68fc37"
MODEL_REF="cf910fb59f1d79ab3b625a63993a108751c6c25d"
ID=re.compile(r"[A-Za-z0-9][A-Za-z0-9_-]{0,95}\Z")
def digest(data): return hashlib.sha256(data).hexdigest()
def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--model",type=Path,required=True)
    parser.add_argument("--corpus",type=Path,required=True)
    parser.add_argument("--out",type=Path,required=True)
    args=parser.parse_args()
    if digest(args.model.read_bytes())!=MODEL_SHA or digest(Path(str(args.model)+".json").read_bytes())!=CONFIG_SHA:
        raise SystemExit("Unexpected model/config hash; use the documented pinned voice.")
    raw=args.corpus.read_bytes()
    corpus=json.loads(raw.decode("utf-8-sig"))
    assert isinstance(corpus,list) and corpus,"Corpus must be a nonempty array"
    ids=set()
    for entry in corpus:
        name=entry["id"]
        assert isinstance(name,str) and ID.fullmatch(name) and name not in ids,f"Bad or duplicate ID: {name}"
        ids.add(name)
        for field in ("text","spokenText"):
            if field in entry: assert isinstance(entry[field],str) and entry[field].strip() and len(entry[field])<=3000,(name,field)
        assert "text" in entry
    args.out.mkdir(parents=True,exist_ok=True)
    manifest_path=args.out/"audio-build-manifest.json"
    old={}
    if manifest_path.exists():
        existing=json.loads(manifest_path.read_text(encoding="utf-8"))
        if existing.get("modelSha256")==MODEL_SHA and existing.get("encoding")=="MP3 mono 22050 Hz 48 kb/s":
            old={x["id"]:x for x in existing["clips"]}
    options=onnxruntime.SessionOptions()
    options.intra_op_num_threads=2
    options.inter_op_num_threads=1
    options.add_session_config_entry("session.intra_op.allow_spinning","0")
    voice=PiperVoice(config=PiperConfig.from_dict(json.loads(Path(str(args.model)+".json").read_text(encoding="utf-8"))),session=onnxruntime.InferenceSession(str(args.model),sess_options=options,providers=["CPUExecutionProvider"]))

    config=SynthesisConfig(length_scale=1.12,volume=0.88,noise_scale=0.5,noise_w_scale=0.333,sentence_silence=0.20)
    clips=[]
    def save_checkpoint(entries):
        manifest={"format":"pompon-audio-build-v1","generator":"Piper TTS "+version("piper-tts"),"model":"fr_FR-siwis-medium","modelRevision":MODEL_REF,"modelSha256":MODEL_SHA,"configSha256":CONFIG_SHA,"corpusSha256":digest(raw),"encoding":"MP3 mono 22050 Hz 48 kb/s","clips":entries}
        temp=manifest_path.with_suffix(".tmp")
        temp.write_text(json.dumps(manifest,ensure_ascii=False,indent=2)+"\n",encoding="utf-8")
        temp.replace(manifest_path)
    for i,entry in enumerate(corpus,1):
        key=entry["id"]; spoken=entry.get("spokenText",entry["text"])
        target=args.out/(key+".mp3")
        speed=1.55 if entry.get("role")=="syllable" else 1.12
        signature=digest(json.dumps({"text":spoken,"model":MODEL_SHA,"speed":speed,"volume":0.88},ensure_ascii=False,sort_keys=True).encode())
        cached=old.get(key)
        if cached and cached.get("inputSha256")==signature and target.is_file() and digest(target.read_bytes())==cached.get("sha256"):
            result=dict(cached); result["text"]=entry["text"]; result["role"]=entry.get("role","voice")
            clips.append(result); continue
        wav=io.BytesIO()
        clip_config=config if speed==1.12 else SynthesisConfig(length_scale=speed,volume=0.88,noise_scale=0.5,noise_w_scale=0.333,sentence_silence=0.20)
        with wave.open(wav,"wb") as w: voice.synthesize_wav(spoken,w,syn_config=clip_config)
        payload=wav.getvalue()
        with wave.open(io.BytesIO(payload),"rb") as w:
            assert w.getnchannels()==1 and w.getsampwidth()==2,key
            duration=w.getnframes()/w.getframerate()
            samples=array("h",w.readframes(w.getnframes()))
        speech_duration=duration
        assert speech_duration>=0.055 and speech_duration<=180 and len(samples)>0,(key,speech_duration)
        rms=math.sqrt(sum(v*v for v in samples)/len(samples))
        assert rms>100 and max(map(abs,samples))<32768,(key,rms)
        if duration<0.20:
            pad=round(22050*(0.20-duration)/2)
            samples=array("h",[0])*pad+samples+array("h",[0])*pad
            duration=len(samples)/22050
        tmp=args.out/(key+".tmp.mp3")
        encoder=lameenc.Encoder()
        encoder.set_bit_rate(48)
        encoder.set_in_sample_rate(22050)
        encoder.set_out_sample_rate(22050)
        encoder.set_channels(1)
        encoder.set_quality(3)
        encoded=bytes(encoder.encode(samples.tobytes())+encoder.flush())
        assert len(encoded)>500,(key,len(encoded))
        decoded=miniaudio.decode(encoded,nchannels=1,sample_rate=22050)
        assert abs(len(decoded.samples)/22050-duration)<0.25,(key,duration,len(decoded.samples))
        tmp.write_bytes(encoded)
        tmp.replace(target)
        data=target.read_bytes()
        result={"id":key,"text":entry["text"],"spokenText":spoken,"role":entry.get("role","voice"),"file":target.name,"inputSha256":signature,"sha256":digest(data),"bytes":len(data),"durationSec":round(duration,3),"speechDurationSec":round(speech_duration,3),"rms":round(rms,1)}
        clips.append(result)
        if i%20==0 or i==len(corpus):
            save_checkpoint(list({**old,**{c["id"]:c for c in clips}}.values()))
            print(f"{i}/{len(corpus)} clips, {sum(c['bytes'] for c in clips)} bytes",flush=True)
    manifest={"format":"pompon-audio-build-v1","generator":"Piper TTS "+version("piper-tts"),"model":"fr_FR-siwis-medium","modelRevision":MODEL_REF,"modelSha256":MODEL_SHA,"configSha256":CONFIG_SHA,"corpusSha256":digest(raw),"encoding":"MP3 mono 22050 Hz 48 kb/s","clips":clips}
    temp=manifest_path.with_suffix(".tmp")
    temp.write_text(json.dumps(manifest,ensure_ascii=False,indent=2)+"\n",encoding="utf-8")
    temp.replace(manifest_path)
    print(f"PASS: {len(clips)} clips; {sum(c['bytes'] for c in clips)} bytes; {sum(c['durationSec'] for c in clips):.1f} seconds")
if __name__=="__main__": main()
