"""Fast source checks. Run with python -m unittest test_films in animations/."""
from importlib import import_module
from pathlib import Path
from tempfile import TemporaryDirectory
import unittest
from unittest.mock import patch

import numpy as np

from render import VIDEOS, caption, frame, poster
from tts import RATE, synthesize


class Storyboards(unittest.TestCase):
    def test_every_spoken_line_draws(self):
        # A synthetic clock exercises the actual shot functions and typesetting
        # without downloading the voice model or rebuilding the site.
        for name in VIDEOS:
            with self.subTest(name=name):
                scene = import_module(f"{name}.scene")
                script = import_module(f"{name}.narration").SCRIPT
                self.assertEqual(list(scene.SHOTS), list(script))
                self.assertEqual(poster(scene).size, (960, 540))
                for key, sentences in script.items():
                    lines = []
                    for i, sentence in enumerate(sentences):
                        text = sentence if isinstance(sentence, str) else sentence[0]
                        self.assertEqual(" ".join(caption(text)), text)
                        lines.append((i+.2, i+.9, text))
                    shot = dict(key=key, start=0, end=len(lines)+.2, lines=lines)
                    for i in range(len(lines)):
                        result = frame(scene, [shot], 0, i+.84, 320)
                        self.assertEqual(result.surface.get_height(), 180)

    def test_rounding_changes_only_the_final_silence(self):
        # Straddle a half second with identical speech onsets.
        for ms, duration in [(759, 2), (761, 3)]:
            wave = np.full(ms * RATE // 1000, .5, dtype=np.float32)
            with TemporaryDirectory(dir=Path(__file__).parent) as folder:
                with patch("tts._speak", return_value=wave):
                    shot, = synthesize({"last": ["Final cue"]}, Path(folder))
                start, end, _ = shot["lines"][0]
                self.assertAlmostEqual(start, .48)
                self.assertAlmostEqual(end-start, ms/1000)
                self.assertEqual(shot["end"], duration)
                self.assertGreater(shot["end"]-end, .75)

    def test_quickstart_distances(self):
        from nwqlib.scene import ERROR, FINE_ERROR, REF
        np.testing.assert_allclose(REF[-1], [.96082565, -.00484022], atol=5e-9)
        # The quickstart prints the solution vectors to eight decimal places.
        self.assertAlmostEqual(ERROR, .00082147203295, delta=8e-9)
        self.assertAlmostEqual(FINE_ERROR, .00005326045599, delta=8e-9)

    def test_sampling_and_traced_endpoints(self):
        from qflow.scene import DATA, STEPS
        covered = set()
        for occ, vir, seen, new in STEPS:
            self.assertEqual((len(set(occ)), len(set(vir))), (3, 3))
            self.assertTrue(new)
            self.assertEqual(seen, covered)
            self.assertTrue(new.isdisjoint(seen))
            covered |= new
        self.assertEqual(len(covered), 60)
        self.assertAlmostEqual(DATA["weighted"][-1], -100.0887, delta=.002)
        self.assertAlmostEqual(DATA["mean"][-1], -100.2078, delta=.002)

    def test_rotation_norm_and_joint_probabilities(self):
        from deeponet.scene import amplitudes
        for position in np.linspace(0, 5, 41):
            v = amplitudes(position)
            self.assertAlmostEqual(float(v @ v), 1)
            p0, p1 = (v+.5)**2/4, (v-.5)**2/4
            self.assertAlmostEqual(float((p0+p1).sum()), 1)
            np.testing.assert_allclose(p0-p1, v/2)

    def test_gcim_stopping_points(self):
        from gcim.scene import DATA
        self.assertAlmostEqual(DATA["adapt_gcim"][36], 9.57e-8, delta=5e-11)
        self.assertAlmostEqual(DATA["adapt_vqe"][83], 1.15e-6, delta=5e-9)

    def test_lchs_comparisons(self):
        from lchs.scene import CASES, C
        self.assertEqual(len(C), 32)
        self.assertEqual(len(CASES), 10)
        for case, digital, hybrid, p, q in CASES:
            self.assertLess(hybrid, digital, case)
            self.assertTrue(0 < q < p <= 100, case)


if __name__ == "__main__":
    unittest.main()
