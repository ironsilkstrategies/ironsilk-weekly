"""The narrators' voices (Dec 24): Kokoro-82M, an open model that runs on the worker for free (no API, no account).
python3 autopilot/tts.py jobs.json  ->  writes each job's wav and prints one JSON line per job: {"out": ..., "secs": ...}
jobs: [{"text": ..., "voice": "am_michael", "speed": 1.0, "out": "/tmp/x.wav"}]. The model files live in TTS_DIR
(kokoro-v1.0.int8.onnx and voices-v1.0.bin, from the kokoro-onnx project's GitHub release, cached by the workflow)."""
import json, os, sys
import soundfile as sf
from kokoro_onnx import Kokoro

d = os.environ.get('TTS_DIR', os.path.join(os.path.dirname(__file__), '.tts'))
k = Kokoro(os.path.join(d, 'kokoro-v1.0.int8.onnx'), os.path.join(d, 'voices-v1.0.bin'))
for j in json.load(open(sys.argv[1])):
    s, sr = k.create(j['text'], voice=j.get('voice', 'am_michael'), speed=float(j.get('speed', 1.0)), lang='en-us')
    sf.write(j['out'], s, sr, subtype='PCM_16')
    print(json.dumps({'out': j['out'], 'secs': round(len(s) / sr, 3), 'sr': sr}), flush=True)
