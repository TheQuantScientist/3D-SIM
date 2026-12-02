"""Azuma presentation score; all timed accents read the shared film timeline."""

import json
import os
from pathlib import Path

from sfx.score_kit import airy, bed, chords, hz, thud
from sfx.synth import click

HERE = Path(__file__).resolve().parent
TIMELINE = HERE / "timeline.json"
OUT = os.path.join(os.environ.get("TEARDOWN_OUT", "teardown-out"), "azuma-score.wav")
TARGET_LUFS = -14.0
SEED = 23

CHORDS = chords(
    "Dm9:D2 A2 C3 E3 F3/D1",
    "Bbmaj7:Bb1 F2 A2 D3/Bb0",
    "Fmaj7:F2 C3 E3 A3/F1",
    "C6:C2 G2 A2 E3/C1",
)
MOTIF = [(0.5, hz("A4")), (1.5, hz("F4")), (2.5, hz("E4"))]


def score(mix, timeline):
    duration = timeline["duration"]
    beats = timeline["beats"]
    left, right, low, drums = bed(
        duration,
        76,
        CHORDS,
        MOTIF,
        motif_voice="epiano",
        kicks=(0, 2.5),
        snares=(),
        hats=8,
        swing=0.0,
        keys_vel=0.52,
        keys_lp=2800,
    )
    mix.put_stereo(0, left, right, 0.1)
    mix.put(0, low, 0.08)
    mix.put(0, drums, 0.022)
    for beat in beats:
        at = beat["t"]
        mix.put(at, click(1900, 0.035), 0.045)
        mix.put(at, thud(54, 0.08, 0.42), 0.03)
        mix.put(at, airy(1.0, 420, 1050, 0.58), 0.018)
