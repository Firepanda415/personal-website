"""Stream frames to the website encoder and check the delivered media."""
import json
from pathlib import Path
import subprocess
import sys

import numpy as np

FFMPEG = Path(sys.executable).with_name("ffmpeg")
PROBE = FFMPEG.with_name("ffprobe")


def check(video, shots, width, fps):
    info = json.loads(subprocess.check_output([PROBE, "-v", "error", "-show_streams", "-show_format",
                                              "-of", "json", video]))
    picture, voice = info["streams"]
    assert (picture["width"], picture["height"]) == (width, width*9//16)
    assert (picture["codec_name"], picture["pix_fmt"], voice["codec_name"]) == ("h264", "yuv420p", "aac")
    assert picture["avg_frame_rate"] == f"{fps}/1"
    seconds = int(shots[-1]["end"])
    assert shots[-1]["end"] == seconds
    assert int(picture["nb_frames"]) == seconds*fps
    for track in (picture, voice, info["format"]):
        if abs(float(track["duration"]) - seconds) > .001:
            raise ValueError(f"{video}: expected {seconds}s, got {track['duration']}s")
    pcm = subprocess.check_output([FFMPEG, "-v", "error", "-xerror", "-i", video,
                                   "-vn", "-ac", "1", "-ar", "8000", "-f", "f32le", "-"])
    audio = np.frombuffer(pcm, dtype=np.float32)
    for shot in shots:
        for start, end, text in shot["lines"]:
            samples = audio[int(start*8000):int(end*8000)]
            if not len(samples) or np.mean(samples**2) < 1e-4:
                raise ValueError(f"Missing speech at {start:.2f}s for {text}")
    return f"{seconds//60}:{seconds%60:02d}"


def encode(folder, target, frames, shots, width, fps):
    target.parent.mkdir(parents=True, exist_ok=True)
    movie = folder / "encode.mp4"
    cmd = [FFMPEG, "-nostdin", "-y", "-loglevel", "error", "-f", "rawvideo",
           "-pix_fmt", "bgr0", "-s", f"{width}x{width*9//16}", "-r", str(fps), "-i", "-",
           "-i", folder / "voice.wav", "-c:v", "libx264", "-threads", "3",
           "-preset", "fast", "-crf", "19", "-tune", "animation", "-pix_fmt", "yuv420p",
           # loudnorm can extend the final block to a tenth of a second.
           "-af", f"loudnorm=I=-16:TP=-1.5:LRA=11,atrim=end={shots[-1]['end']}", "-c:a", "aac", "-b:a", "128k",
           "-ar", "48000", "-movflags", "+faststart", movie]
    with subprocess.Popen(cmd, stdin=subprocess.PIPE) as proc:
        for frame in frames:
            proc.stdin.write(frame.surface.get_data())
    if proc.returncode:
        raise subprocess.CalledProcessError(proc.returncode, cmd)
    duration = check(movie, shots, width, fps)
    movie.replace(target)
    print(f"{target.name}   {duration}   {target.stat().st_size/1e6:.1f} MB")
