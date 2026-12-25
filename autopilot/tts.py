"""The narrators' voices (Dec 24): Kokoro-82M, an open model that runs on the worker for free (no API, no account).
python3 autopilot/tts.py jobs.json  ->  writes each job's wav and prints one JSON line per job: {"out": ..., "secs": ...}
A job is either {"text", "voice", "speed", "out"} or {"parts": [{"text", "speed", "lift", "gap"}...], "voice", "out"}: a line said
as several sentences, each at its own pace, a question's ending lifted (prosody.py), a beat of silence after each.
The model files live in TTS_DIR (kokoro-v1.0.int8.onnx and voices-v1.0.bin, from the kokoro-onnx project's GitHub release,
cached by the workflow)."""
import json, os, sys
import numpy as np
import soundfile as sf
from kokoro_onnx import Kokoro
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from prosody import lift_tail

d = os.environ.get('TTS_DIR', os.path.join(os.path.dirname(__file__), '.tts'))
k = Kokoro(os.path.join(d, 'kokoro-v1.0.int8.onnx'), os.path.join(d, 'voices-v1.0.bin'))
def trim(s, sr):
    """the model's own lead-in and tail silence off, so the beats between sentences are ours"""
    a = np.abs(s); th = max(1e-4, 0.02 * a.max()); i = np.where(a > th)[0]
    if not len(i): return s
    return s[max(0, i[0] - int(0.02 * sr)):min(len(s), i[-1] + int(0.06 * sr))]
for j in json.load(open(sys.argv[1])):
    voice = j.get('voice', 'am_michael'); parts = j.get('parts') or [{'text': j['text'], 'speed': j.get('speed', 1.0)}]; out = []; sr = 24000
    for n, p in enumerate(parts):
        s, sr = k.create(p['text'], voice=p.get('voice', voice), speed=float(p.get('speed', j.get('speed', 1.0))), lang='en-us')
        s = trim(s, sr)
        if p.get('lift'): s = lift_tail(s, sr, semis=float(p['lift']), tail=float(p.get('tail', 0.5)))
        out.append(s)
        if n < len(parts) - 1: out.append(np.zeros(int(sr * float(p.get('gap', 0.16))), dtype=np.float32))
    s = np.concatenate(out).astype(np.float32)
    sf.write(j['out'], s, sr, subtype='PCM_16')
    print(json.dumps({'out': j['out'], 'secs': round(len(s) / sr, 3), 'sr': sr}), flush=True)
