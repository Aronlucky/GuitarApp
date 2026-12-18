# Real guitar recordings (CC0)

The guitar folders contain single-note recordings released under CC0 1.0. No songs or riffs are bundled.

- **steel/**: Meta Steel Guitar v1.0.0, recorded individually by string. Source: https://github.com/facebookincubator/Meta-open-sound/tree/meta-steel-guitar-v1.0.0/systems/instruments/meta-steel-guitar
- **nylon/**: Meta Nylon Guitar v1.0.0, recorded individually by string, fingerstyle and firm picked layers. Source: https://github.com/facebookincubator/Meta-open-sound/tree/meta-nylon-guitar-v1.0.0/systems/instruments/meta-nylon-guitar
- **electric/**: FreePats FSBS Electric Guitar Clean #1, small bridge-pickup WAV collection v2026-08-07 (recorded Fender guitar). Source: https://freepats.zenvoid.org/ElectricGuitar/clean-electric-guitar.html

The original CC0 license texts are included in LICENSE-Meta.txt and LICENSE-FreePats.txt.

For each acoustic string, the app retains every third fret from 0 through 18 in the upstream OGG format without re-encoding. Steel uses Vel02/Vel03 and 42 additional Vel01 recordings; nylon uses Vel01Finger/Vel03Pick and 42 additional Vel02Pick recordings. The lighter recordings are used by the optional live-strumming mode. File names are string index (0=low E), MIDI note and layer (0/1, or 2 for the light pick). Electric WAVs retain the first four seconds, with a short tail fade; the names are root MIDI notes. The compact electric bank has only one velocity layer, so the live mode shapes attack dynamics and brightness instead of claiming to use extra recorded takes. Adjacent notes are produced by transposing the nearest sample, preserving exact pitch intervals. The app decodes samples before playback and has a procedural fallback if a browser cannot read a format or a sample is unavailable.

## Acoustic drums and electric bass (CC0 1.0)

- **rhythm/kit.flac** contains 42 hits from [Virtuosity Drums](https://github.com/sfzinstruments/virtuosity_drums/tree/9f04cf9a734527edfbb0a4eee1f674e45bbf71bc), Versilian Studios and Karoryfer Samples, performed by Austin McMahon. Kick and snare use a blend of close and mid mics. Hats and crashes use overheads, toms use mid, tambourine uses close. Source license in rhythm/LICENSE-Virtuosity.txt.
- **rhythm/finger.flac** and **rhythm/pick.flac** contain 12 notes each, E1 through D♯2, from [FreePats Bass Guitar YR](https://freepats.zenvoid.org/ElectricGuitar/clean-electric-bass.html), Yamaha RBX recorded by Andrea Biasior, version 2019-09-30. Source license in rhythm/LICENSE-BassYR.txt.

The three files are gap-separated mono banks at 44.1 kHz. Individual recordings were trimmed, gain adjusted and faded, with a 27 Hz high-pass on bass. See sample-bank.js for frame ranges. Repeated bass notes alternate with adjacent recordings shifted back to the intended pitch. The original source paths for drum hits are in rhythm/sources.txt.
