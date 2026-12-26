# Less memory: what was measured (branch pack, from e7dc280)

All in Safari's own engine (wk.py) on the phone page (`?test&lite&touch`), or in the bare jsc shell. The Mac was shared by eight, so times swing by a third or more; the megabytes hardly do.
"arrays" is where typed arrays live, "gfx" what the chip was given, "malloc" everything else: the 16 KB blocks of the object heap, code, the browser's own things.
"Settled" is nine seconds after the page is ready, "peak" the most the page ever held.

## a. How much of the object heap is dead at the castle

Very little. e7dc280 settled at 1682 MB: arrays 197, gfx 864, malloc 535; peak 2303. Four forced full collections (gc.py) gave back about 20 MB.
But it is nearly empty all the same:

- heap census of the settled page: 687,000 things alive, in 35,171 blocks of 16 KB = 576 MB of blocks. That IS the malloc figure.
- in the shell, after the build and a full sweep: 262 MB of blocks hold 77 MB of live things. 7,690 blocks (126 MB) are less than a tenth full. The worst are the small plain
  lists: 410,846 of them, 6.6 MB, strewn over 65 MB of blocks.
- who is in the blocks (a block counts for each owner): the scene's meshes 5541 (alone in 2846), W.segs 4871 (alone 2096), W.pots 1558, W.rail 981, map.B 813.
- a block goes back only when it is quite empty, so freeing things here and there gives nothing. Moving the kept lists together and slimming 8885 meshes gave 15 of 505 MB: not worth it.

What does help: collecting OFTEN while the build runs. The browser waits until its heap has doubled; late in the build that is every 400 MB, and what survives is strewn through all of it.
Asked four times as often (js/bricks.js, sweepUp) the shell's footprint after the castle went from 501 to 419 MB and its peak from 1389 to 1121; in the browser, same tree, with and without:
build stage 1733 -> 1479 MB, four seconds after ready 1619 -> 1525. It costs about 3.6 s of processor time in 36 (shell, three runs each), most of it on other cores.
What cures it for good is the plan's stage 2: a build in a worker that ends takes all its half-empty blocks with it.

## b. Who owns the buffers and the largest pictures at the castle

Buffers, e7dc280: 341 MB in 21,436 (the 23,924 in seam.md were an older build).

| owner | MB | |
|---|---|---|
| civic1wall | 107.6 | 397 shapes, 5.04 million corners, 27 MB of it lists of faces |
| wall | 73.3 | 605 shapes |
| kit (windows, doors, shopfronts) | 51.0 | 24.5 now: indexed |
| glass | 20.7 | |
| paint | 10.0 | |
| kerb, line, pave, wet, bronze, sootdcope, setts | 7.1, 5.9, 5.8, 4.9, 4.1, 4.0, 4.0 | |

What a buffer costs on top (6000 of each made in an empty page): up to 1 KB each about 1 KB in the page and 2 KB in the chip's own process; from 5 KB on it is rounded up to whole 16 KB pages
(2000 of 20 KB = 40 MB asked, 63 MB taken). 6000 vertex arrays: 6 MB in the page, 32 MB in the chip's process. So one buffer for a piece where there were two is worth about 8 KB each.

Pictures: 327 MB in 250, texture arrays 54 MB in 4, other targets 18.

| picture | MB on the chip |
|---|---|
| 59 of 512x512, colour | 82 |
| sheet of all shop boards 2560x4032 | 54.9, now 49.0 (2560x3600) |
| wall layers | 20.9 + 20.9 + 7 + 5.6 |
| 16 names sprayed by the others (two pictures each) | 33, and another 25 as arrays |
| 18 of 512x512, plain numbers | 25 |
| cars, 8 of 1024x512 | 22 |
| two of 1368x1172 | 12.8 |
| shadows | 12.6 |

Typed arrays still held when settled, 64 KB and more: 169 MB before, 95 now, 70 once the sprayed names have folded.
Canvases still held: 32 MB (cab 9.5, bus 10.4, the map's 3.0, street signs 2.6, cars 2.1).

## c. Can build() run by itself in a module worker?

Yes. A worker with nothing but js/ and stand-ins for window and document, in an empty page:

| | castle | 0_0 |
|---|---|---|
| build | 26.0 s | 16.7 s |
| corners, pieces | 10,809,740 / 2190 | 4,448,653 / 1908 |
| arrays handed over | 20,634 = 303 MB | 21,005 = 142 MB |
| peak | 1407 MB | 984 MB |
| after handing over | 959 MB | 679 MB |
| worker gone | 354 MB (arrays 311, malloc 21) | 193 MB (37 once the arrays are gone) |

So the 500 MB of half-empty blocks do go with the worker, and what is left is nearly all arrays. What it needs: 'three' by its path (a worker has no import map); stand-ins for
window, document and the shadow set-up (csm); OffscreenCanvas and ImageBitmap work as they are. To hand over besides: 107 to 120 pictures (89 to 92 ImageBitmap, 15 to 19 OffscreenCanvas).
The peak of the page with the old district still up would be the thing to look at first in stage 2: a worker's 1407 MB beside a running game does not fit an iPhone; 0_0's 984 hardly does.

# Stage 1, before and after

One tree, one evening, run in turn; "before" is the same tree with `?oldpack`, which builds the same thing as e7dc280 (0_0 on the phone: 1912 packed pieces, 8823 other shapes and all batches alike to the bit).
The way of work/mem/q.py: ready, nine seconds, kinds of memory, highest ever. Branch pack, the state of the last commit.

| | settled before | settled after | peak before | peak after | loadMs before | after |
|---|---|---|---|---|---|---|
| castle | 1699 | **1470** | 2629 | **1714** | 29.4 s | 28.1 s |
| 3_-3 | 1848 | **1362** | 2275 | **1576** | 22.9 s | 23.6 s |
| 3_-2 | 2194 | **1463** | 2700 | **1796** | 31.8 s | 29.2 s |
| 0_0 | 1342 | **1245** | 1651 | **1416** | 17.0 s | 16.6 s |

arrays / gfx / malloc: castle 195/877/565 -> 166/816/426, 3_-3 476/711/577 -> 139/675/452, 3_-2 469/869/775 -> 150/824/430, 0_0 162/619/463 -> 124/594/426.
The old way swings a good deal from run to run (castle: settled 1641 to 1699, peak 2197, 2300, 2329, 2629; 3_-2 in the notes of release 9: 1609 / 2022), because it hangs on when the browser happens
to collect. The new way swings less (castle peak 1714 and 1763 in two runs).

Where the peak was and is, castle, highest in each step (p1.py, footprint every 40 ms):

| step | before | after |
|---|---|---|
| castle and civic pieces | 1878 | 1143 to 1240 |
| the town laid out and packed | 1992, 2144 | 1536 |
| cars, names, people, tram | 2114 | 1395 |
| programs | **2300** | 1332 |
| pictures and pieces to the chip | 1901 | **1761** |
| first five seconds of play | 2065 | 1735 |

What is left at the top is the handing over itself: 300 MB of pieces and 130 MB of pictures are on their way to the chip while the page still holds part of them.

# What did it

1. Every piece packed as soon as it is finished, into two-byte numbers, from pages and one bench that are used again (js/bricks.js). The shell's peak at the castle 2069 -> 1100, 0_0 1106 -> 860 to 915.
2. Memory given back at once (`transfer`) after packing and after upload, not at the next sweep.
3. Sweeping four times as often while the district is built, and again before the programs, between the pieces and behind the title.
4. Programs made an eighth of the paints at a time: their text is cut and joined some thirty times each, and all those copies lay about at once (peak of that step 1789 -> 1332).
5. One buffer a piece in place of two (2190 fewer); windows, doors and shopfronts with a list of faces (51 -> 24.5 MB).
6. Boards of shops more than 25 m from anywhere you can walk at half size (54.9 -> 49 MB); batches of small things nobody can come near enough to see left out (1112 of 6023 at the castle, 963 of 7346 in 0_0).
7. Sprayed names that are dry are folded (1.5 MB -> 0.1 to 0.3 each) and leave the chip beyond 240 m (25.5 -> 3.7 MB of arrays with seventeen of them).

# In play (3_-2, the heaviest, new way)

Four seconds after ready 1667 MB; walked by thumb and stood at fourteen places in turn: 1527 MB, peak 1753, 30 pictures a second, the longest 42 ms, no errors.
From the door by touch (Start, New game) in Gorgie: up in 17.8 s, 30 pictures a second, no errors.
