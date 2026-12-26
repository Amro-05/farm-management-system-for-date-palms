# Palm mapping

These one-off scripts found each palm in the satellite photo. They made `public/palms.json` and `public/farms.json`.
The app doesn't need them. They're here so the mapping can be checked or done again, for example after new planting.

They need Python 3 with numpy, scipy, scikit-image, matplotlib and Pillow.
Run them one after another in an empty scratch folder, not in the repository:

| Step | Script | Makes |
| --- | --- | --- |
| 1 | `make_mosaic.py` | `both_z18.png`: one zoom-18 satellite picture of both farms. Tiles are cached in `tile-cache/` |
| 2 | `detect.py` | `peaks.npy`, `dark.npy`: the dark spots (palm crowns), and `det_f1.png`, `det_f2.png` to look at |
| 3 | `lattice.py` | Prints the spacing and angle between neighbouring palms (a check only) |
| 4 | `fit.py` | `fit.json`: the straight planting grid of each farm |
| 5 | `occ.py` | Updates `fit.json` with which grid spots have a palm, skipping the pond; draws `fit_f1.png`, `fit_f2.png` |
| 6 | `make_palms.py` | `palms.json`: one record per grid spot, with `gap: 1` where no palm was seen |
| 7 | `make_farms.py` | `farms.json`: farm names, map pins, outlines, grid and label positions |

`mos.py` holds the tile download and joining code used in step 1.

The farm outlines and grid sizes are written into the scripts, in the picture's pixels, for these two farms.
In December 2026 the steps gave files identical to the ones in `public/`.
Esri updates its satellite photo from time to time, so a later run can differ.
Compare the results before copying them into `public/`.
