import subprocess, os, sys, numpy as np, soundfile as sf
from kokoro_onnx import Kokoro
k = Kokoro('kokoro.int8.onnx', 'voices.bin')
OUT = '/mnt/user-data/outputs/kulaydoscope/public/assets/voice'; os.makedirs(OUT, exist_ok=True); os.makedirs('raw', exist_ok=True)
V = 'am_michael'
# id: (text, speed, pitch, echo)   pitch>1 = more excited; echo = stadium reverb amount 0..2
L = {
 'k1': ('First kill!', 1.00, 1.00, 0), 'k2': ('Double kill!', 1.08, 1.02, 0), 'k3': ('Triple kill!', 1.12, 1.04, 1),
 'k4': ('Quadra... kill!', 1.15, 1.06, 1), 'k5': ('Bravo!', 1.05, 1.03, 1), 'k6': ('Great!', 1.05, 1.04, 1),
 'k7': ('Ex-cel-lent!', 1.0, 1.05, 1), 'k8': ('What... the?!', 0.9, 1.07, 2), 'k9': ('Oh... my... God!', 0.85, 1.05, 2),
 'k10': ('Nothing... can stop me... now!', 0.9, 0.97, 2),
 'a1': ('Yeah!', 1.1, 1.06, 1), 'a2': ('Whoa!', 1.1, 1.08, 1), 'a3': ('Unbelievable!', 1.0, 1.05, 1), 'a4': ("Let's go!", 1.1, 1.06, 1), 'a5': ('Oh yeah!', 1.0, 1.04, 1),
 'n3': ('Three!', 1.0, 1.0, 0), 'n2': ('Two!', 1.0, 1.02, 0), 'n1': ('One!', 1.0, 1.04, 0), 'go': ('Fight!', 1.05, 1.06, 2),
 'kaos': ('Kaos... time!', 0.95, 0.98, 2), 'storm': ('Ink storm incoming!', 1.05, 1.0, 1), 'sudden': ('Sudden... death!', 0.9, 0.96, 2),
 'win1': ('Mango wins!', 1.0, 1.04, 2), 'win2': ('Ube wins!', 1.0, 1.04, 2), 'draw': ("It's a draw!", 1.0, 1.0, 1), 'shutdown': ('Shut down!', 1.05, 1.05, 1),
}
for i, (txt, sp, pitch, echo) in L.items():
    s, sr = k.create(txt, voice=V, speed=sp, lang='en-us'); sf.write(f'raw/{i}.wav', s, sr)
    f = 'asetrate=%d,aresample=24000,atempo=%.4f' % (int(sr * pitch), 1 / pitch)
    f += ',highpass=f=90,equalizer=f=3000:t=q:w=1:g=4,acompressor=threshold=-20dB:ratio=4:attack=5:release=80'
    if echo == 1: f += ',aecho=0.8:0.6:45:0.25'
    if echo == 2: f += ',aecho=0.8:0.7:70|140:0.3|0.18'
    f += ',loudnorm=I=-15:TP=-1.5:LRA=7,apad=pad_dur=0.05'
    subprocess.run(['ffmpeg','-y','-loglevel','error','-i',f'raw/{i}.wav','-af',f,'-ac','1','-ar','24000','-b:a','64k',f'{OUT}/{i}.mp3'],check=True)
    print(i, round(len(s)/sr, 2), 's', flush=True)
# synthesized crowd + horn layers
def ff(args, out): subprocess.run(['ffmpeg','-y','-loglevel','error']+args+['-ac','1','-ar','24000','-b:a','64k',f'{OUT}/{out}.mp3'],check=True)
ff(['-f','lavfi','-i','anoisesrc=d=2.2:c=pink:a=0.9','-af','bandpass=f=900:w=1400,tremolo=f=11:d=0.5,afade=t=in:d=0.5,afade=t=out:st=1.4:d=0.8,volume=2.2'],'crowd_cheer')
ff(['-f','lavfi','-i','anoisesrc=d=1.0:c=white:a=0.9','-af','bandpass=f=1800:w=1800,afade=t=in:d=0.7,afade=t=out:st=0.7:d=0.3,volume=1.6'],'crowd_gasp')
ff(['-f','lavfi','-i','sine=f=466:d=0.9','-f','lavfi','-i','sine=f=587:d=0.9','-f','lavfi','-i','sine=f=698:d=0.9','-filter_complex','[0][1][2]amix=inputs=3,tremolo=f=22:d=0.35,volume=3,afade=t=out:st=0.6:d=0.3,lowpass=f=3500'],'airhorn')
print('DONE', flush=True)
