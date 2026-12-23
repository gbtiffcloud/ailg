# Harbor City

A mobile-first property trading board game in a single self-contained `index.html`.
No build step, no dependencies, no external assets — open the file or load the page and play.

Play: <https://gbtiffcloud.github.io/ailg/games/harbor-city/>

## What it is

A Monopoly-style board game with original property names, places and art. Four to six
players, human or computer, share one device.

- Roll, buy, build houses and hotels, mortgage, trade, and settle rent.
- Turn-based play with animated token movement around a 40-square ring.
- Sound effects and a looping music track are synthesised at runtime with the Web Audio
  API, so there are no audio files to download and it works offline.

## Building

There is nothing to build. `index.html` is the source and the artifact.

To work on it, edit `index.html` and open it in a browser. The whole game — markup,
stylesheet, and script — lives in that one file so it can be opened from a phone download
folder (`content://` URI) with no server.

## Verification

The game is exercised headlessly with a DOM and Web Audio stub before each change:

- board label fitting, token positioning, and tile grid sizing
- house/hotel accounting and the even-build rule
- animation and sound effect coverage for money, GO, jail, cards and turn changes
- doubles re-roll handling
- full CPU-only games through to bankruptcy, plus human-turn games
- AudioContext resilience: suspended and closed contexts must resume and keep producing sound

## Notes

Untested on desktop browsers by design: the layout is mobile-first portrait, and the touch
gestures (deck swiping in the deeds sheet) are the primary interaction.
