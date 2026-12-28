# Research explainers

Each film has a `narration.py` script and a `scene.py` storyboard. [Sources and calculations](SOURCES.md) maps the shots to paper figures, numerical inputs and software versions. The website serves the encoded films and posters from `explainers/` on the About and Projects pages.

## Render

From the website root, use the animation environment. It contains Python 3.12, Cairo for vector drawing, Pillow for IBM Plex text, Typst for equations, Kokoro for speech, and FFmpeg for encoding and verification.

```sh
conda env create -f animations/environment.yml
conda activate personal-website-animations
cd animations
python render.py qflow --sheets
python render.py qflow --preview
python render.py qflow
```

The first synthesis needs the [Kokoro-82M](https://huggingface.co/hexgrad/Kokoro-82M) model and its English language resources. The bundled IBM Plex Sans faces use the [SIL Open Font License](fonts/OFL.txt).

- `--sheets` writes a poster and a frame from each spoken cue, grouped by shot, to `build/films/<id>/`. Check small labels, units, the data origin and the subtitle area.
- `--preview` writes a 960 × 540, 15 fps movie and poster under `build/films/preview/`.
- The full render replaces the corresponding MP4 and JPEG in `../explainers/`. The film is 1920 × 1080 at 30 fps, H.264 with AAC audio. Only the silent hold after the last cue is adjusted to finish at a whole second. Copy the printed duration to the corresponding entry in `../data.mjs`. Run the website tests and build in the website environment described in [the root README](../README.md).

To rebuild the series in one process, run `python render.py nwqlib lchs qflow downfolding gcim deeponet bayesian`. Pass `--sheets` to the same command for a visual review. Render each ID only once at a time because its jobs share a cache.

## Edit a shot

A key in `SCRIPT` maps to spoken sentences. Use a string for identical speech and captions or a pair of strings for a caption and its pronunciation. Each sentence gets an individual recording. The render reuses takes when their spoken text, voice and speed match. To force a fresh take, remove its WAV from `build/films/<id>/`.

Each matching entry of `SHOTS` gives the headline, on-screen source and drawing function. The drawing function receives a `Frame` and a `Beat`. The clock follows the recorded sentence onsets. For example, `b(1, 2)` moves smoothly from 0 to 1 during the second sentence. Use `b.linear(1, 2)` for linear motion or `b.seconds` for elapsed shot time. Frames use 1600 × 900 design coordinates. Keep art between y = 200 and y = 735. Captions are part of each frame.

`finish.py` checks the two streams, dimensions, frame rate, end times and the presence of speech under each caption before installing the movie. `python -m unittest test_films` exercises the data and drawing code without synthesizing audio. The checked-in datasets suffice for rendering.
