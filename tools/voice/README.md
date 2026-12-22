# Regenerating the announcer clips
The clips in public/assets/voice were generated offline with Kokoro (Apache-2.0) via kokoro-onnx, then processed with ffmpeg.
    python3 -m venv v && . v/bin/activate && pip install kokoro-onnx soundfile numpy
    # model + voices from https://github.com/thewh1teagle/kokoro-onnx/releases (model-files-v1.0): kokoro-v1.0.int8.onnx -> kokoro.int8.onnx, voices-v1.0.bin -> voices.bin
    python gen_voice.py     # needs ffmpeg; edit the L table for wording, speed, pitch and echo per line
Each line has its own pacing (pauses via "..."), pitch lift and stadium echo. The crowd, gasp and airhorn layers are mixed in by the game at play time, scaled by kill-streak tier.
