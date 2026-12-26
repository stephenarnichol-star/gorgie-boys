# Streets without loading: handover

Code: branch `strip`, seven commits on top of release 11 (60b6880). `files.json`, `sw.js` and the version stamp are as in release 11.
This branch holds notes and tools only. It shares no history with `main`: do not merge it.

The test was a gate: draw one block (228 x 224 m) of the next district, 1_0, in the running game while riding towards it from 0_0. Pass meant: no picture over 50 ms because of the block, page under 1600 MB, and it looks right at the join.

**Result: the block is drawn, but the gate is not passed.** There are long pictures while it comes in, the cause is not known, memory is at the limit, and the look has not been judged.

## What works

Add `?ahead=1:1_0` to the address (`?ahead` = one block of whichever neighbour is nearest, `?ahead=2` = two blocks).

- Within 260 m of a neighbour's block, a worker (`mason.js`) builds it with the game's own `build()`. The page takes the pieces in out of sight and swaps them for its own rim from one picture to the next (3 ms). `js/ahead.js` does this, `js/names.js` says which paint each piece wants.
- The block has its own height, floor, direction, lawn and land sheets, its own shop signs, and its parked cars. Shadows, hiding behind houses and drawing distance know about it.
- No paint was missing, all 65 copies of paints were ready before the swap, and no errors were logged at the end of the ride.

## Measured

WebKit on a Mac, phone page, by bike from the middle of 0_0 to its east edge. One ride each, on a busy machine. The script lifts the bike on when it gets stuck, which it did two or three times on every ride, always before the block was asked for.

| | no block (`r_plain.log`) | block, ride 1 (`r1.log`) | block, ride 2 (`r2.log`) |
|---|---|---|---|
| pictures a second, before | 30 | 30 | 30 |
| while the worker builds (about 1.9 s) | 30 | 28.9 | 30 |
| while the page takes it in (about 4.6 s) | 30 | 26.1 | 27 |
| longest pictures while it builds, ms | 40 | 119 | 48 |
| longest while it is taken in, ms | 37 | 639, 88 | 175, 142, 117, 86 |
| longest at the swap, ms | 36 | 119 | 136 |
| page settled, MB | 1300 | 1368 | 1331 |
| highest the page process reached, MB | 1547 | 1660 | 1609 |
| at the end, MB | 1334 | 1418 | 1390 |

- 6.5 s from the first request to the block standing: built 1.8, on the chip 4.6, paints ready 5.4, shown 6.5. The rider covers about 55 m in that time.
- The block: 274,000 corners, 952 pieces, 14 MB. It replaces 251 pieces of the rim.
- Cutting the rim into blocks costs memory before any block arrives: 3679 -> 5355 shapes and 1303 -> 1367 MB (`s.log`).
- The game drew at 0.58 scale at the end of ride 2 and had 22 pictures over 50 ms afterwards. Ride 1 had one and stayed at full scale. The load on the Mac may explain it; not checked.
- The ride without a block also had one picture of 1040 ms near the end. Not explained.

## Half done when it stopped

1. **The long pictures.** The last commit makes `js/ahead.js` write down every step of its own over 15 ms (`AHEAD.blocks[0].slow`). Ride 2 showed only one, 29 ms, so the long pictures are not in those steps. Not covered by that clock: getting the copies of paints ready, redrawing shadows after the swap, messages from the worker, clearing of memory. The measuring itself (reading memory several times a second) may add to it. Those are guesses.
2. **The comparison pictures.** `p.py` was written to photograph the same spot today, with the block, and in the real 1_0, and the join from above. No picture came out of it. The only one is `out/strip/first.jpg`: at the east edge of 0_0, looking east, block standing. It looks right, but nothing was compared.
3. **Fewer pieces in the rim.** Being looked at when it stopped; nothing changed yet.
4. **Not begun:** walls you can bump into, doors, lamps, people, traffic, hearts and jobs of the block. The edge of the district is still where it was, so nobody can ride into the block.

## Warnings

- **Release 11 looks different on this branch even without `?ahead`.** Commit 3b4bf4a draws lots by place, so houses, shop words, parked cars and litter change once, everywhere. Check that hearts in saved games still lie on bare wall before any of it goes to `main`.
- **95 files import three.js by its path**, because a worker has no import map. New files that `build()` uses must do the same. `js/paint.js`, `js/designs.js` and `js/heart.js` have that one line changed here and are being rewritten elsewhere: change nothing else in them, and expect a small conflict there at most.
- Anything `build()` calls must also run in the worker, without `window` or `document`. The stand-ins are in `js/menv.js`.
- Only four block files exist (`data/b`: three of 1_0, one of the castle). For any other block the worker reads the whole district file: slower by about 0.25 to 0.4 s and heavier by roughly 100 MB.
- Always build a block from its own district's file. Neighbours disagree: of 93 houses in both 0_0 and 1_0 none came out alike, and at a few joins the ground is 2 to 5 m apart.
- An iPhone ends the page at about 2 GB, and about 1.5 GB is already risky. These figures are beside a whole 0_0. A whole castle would not fit: the page has to stand on blocks only.
- Nothing here has run on a real iPhone.

## Files

- `work/next/trials.json`: the two trials before this test. `strip` has the figures, risks and the eight next steps. `shell` is the other trial (one outer page): it kept music playing but saved only about 2 s. Its branch is not here. Commit numbers in this file are old ones: 954d88d = d0e83ea, 96e6ac4 = 8e17e04, 256eca0 = 3b4bf4a, 19ea9ca = e85d9a3, 341f97d = 3399a0d.
- `work/pack/MEASURED.md`: where the memory goes, from the release 11 work.
- `work/strip`: tools and logs. `r.py` the ride, `a.py` does the block come in, `s.py` what stands in the page, `d.py` worker beside the game, `run.py` one build in the bare shell, `cutout.py` makes a block file, `cmpx.py` block against whole, `cmpn.py` and `nb.py` neighbour against neighbour. Files of recorded faces (up to 45 MB) are left out; `run.py` with `rec` makes them again.
- `wk.py` and what the tools load: `gb.py`, `work/mem`, `work/lines`, `work/pack/jsc/body.mjs`.

To run them: `export GB=<this folder>`, with a checkout of branch `strip` at `$GB/strip`. `mk.py strip strip` comes before `run.py`. `wk.py`, the memory readings and `run.py` need a Mac (Safari's engine, `footprint`, the `jsc` shell). On another machine use a browser of your own, and do not compare its megabytes with these. After the paths were changed only `way.py` and the start of `a.py` and `d.py` were tried again.
