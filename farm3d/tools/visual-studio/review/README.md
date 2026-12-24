# Sunny Acres 3D · Visual comparison

[Download the standalone review build](https://github.com/pederaus9-ux/Bugsy/actions/runs/51627462957/artifacts/17785590896) · [Build and test run](https://github.com/pederaus9-ux/Bugsy/actions/runs/51627462957) · [Raw measurements](measurements.json)

Extract the ZIP and open **Sunny-Acres-after.html** in a WebGL 2 browser. Use **Menu → Settings → Graphics → Maximum** for the showcase preset. The game starts on Auto. The review build uses a synthetic farm with separate local storage. It cannot sync to Firebase. GitHub may ask you to sign in to download an artifact.

The build and screenshots come from [df23fba5](https://github.com/pederaus9-ux/Bugsy/commit/df23fba529628ee536f26e101b851751afb64459). Full sizes are available in the [original screenshots](https://github.com/pederaus9-ux/Bugsy/actions/runs/51627462957/artifacts/17785136772) and [revised screenshots](https://github.com/pederaus9-ux/Bugsy/actions/runs/51627462957/artifacts/17783739682). The archive retention dates are 2027-01-23 for the main comparison and 2027-02-22 for the portable file. The plates below stay in the repository.

## Matched views

Each plate reads from left to right, then down. The comparison uses matching camera marks, time, trial farm and seed. Overhead and the interface use High. The revised close-ups, seasons and walk shots use Maximum. For portraits only, the harness moves the selected animal onto a clear lane, then restores its transform. The rest of the game keeps its original placements.

### Farm, crops and livestock

Overhead and barn, planting beds and working clothes, Holstein and bay horse.

| Original | Revised |
|:--|:--|
| ![Original Farm, crops and livestock](_plates/before-0.jpg) | ![Revised Farm, crops and livestock](_plates/after-0.jpg) |

### Animals and camera views

Ewe and hen, retriever and tabby, third-person walk and first-person GLB hands.

| Original | Revised |
|:--|:--|
| ![Original Animals and camera views](_plates/before-1.jpg) | ![Revised Animals and camera views](_plates/after-1.jpg) |

### Seasons, weather and lighting

Spring morning and autumn sunset, summer rain and winter snow, night and clear noon.

| Original | Revised |
|:--|:--|
| ![Original Seasons, weather and lighting](_plates/before-2.jpg) | ![Revised Seasons, weather and lighting](_plates/after-2.jpg) |

### Portraits

Farmer and dog, cat and hen, cow and horse. The ewe is on the next plate.

| Original | Revised |
|:--|:--|
| ![Original Portraits](_plates/before-3.jpg) | ![Revised Portraits](_plates/after-3.jpg) |

### Buildings, pens and interface

Farm approach and animal yards, workshops and ewe, full interface and matching canvas.

| Original | Revised |
|:--|:--|
| ![Original Buildings, pens and interface](_plates/before-4.jpg) | ![Revised Buildings, pens and interface](_plates/after-4.jpg) |

### Construction, water and trees

Silo and water trough, mill and summer tree, winter tree and harvest light.

| Original | Revised |
|:--|:--|
| ![Original Construction, water and trees](_plates/before-5.jpg) | ![Revised Construction, water and trees](_plates/after-5.jpg) |

## Mobile touch emulation

The 740 × 360 Chromium run covers the two-corner HUD, first-person idle and stride, offline reload and the graphics selector. The original live motion system lowers arms below the neutral camera while at rest. The comparison pose above samples the native hand clip directly. The screenshot grid uses the portable build. Touch opens the menus and switches the preset. A keyboard step exercises movement while the GLB is visible.

![Mobile preview controls and authored hands](_plates/mobile.jpg)

## Rendering cost

| 960 × 540 | Draw calls | Triangles | Median ms | Slowest ms |
|:---|---:|---:|---:|---:|
| Original High | 713 | 1,138,341 | 1880.3 | 1887.4 |
| Battery saver | 813 | 833,164 | 1564.1 | 1618.0 |
| Balanced | 819 | 1,117,992 | 1721.5 | 1749.4 |
| High | 834 | 1,492,487 | 2224.6 | 2241.9 |
| Maximum | 833 | 2,152,176 | 2662.1 | 2674.1 |

These are synchronized renders from one hosted runner using Ubuntu 22.04, Chromium and SwiftShader on GitHub Actions. Each mode uses two warm-up frames and eight samples with GPU readback. Measurements include the scene and composer and exclude the ordinary game loop. The slowest column is the largest of the eight observations. The figures here include both visible triangles and renderer passes.

The installed Auto run recorded 12 animation-frame intervals in each view. Overhead had a median of 566.7 ms and ranged from 16.7 to 616.6 ms. First person had a median of 516.6 ms and ranged from 16.6 to 1050.0 ms. Intervals measure timing between browser callbacks and can include uneven scheduling or queued rendering. SwiftShader was too slow for interactive play. These results cannot predict a phone’s GPU, sustained frame rate, heat or battery use.

## Save and offline checks

* [Portable file](https://github.com/pederaus9-ux/Bugsy/actions/runs/51627462957/artifacts/17784982115) ran disconnected, switched Maximum on and off through the touch UI, loaded 4 skinned hand meshes and restored its guest save.

* [Installed preview](https://github.com/pederaus9-ux/Bugsy/actions/runs/51627462957/artifacts/17784864703) loaded 4 skinned meshes and walked 1.70 m in the first-person test. A disconnected reload preserved the comparison fields.

* [Installed update](https://github.com/pederaus9-ux/Bugsy/actions/runs/51627462957/artifacts/17785172297) used original and revised visuals on the same disposable origin. The test required the replacement worker to activate, delete the old private cache, cache the new art and restore the changed scene offline.

The tests checked coins, corn inventory, the newly planted plot, cow count and pen placement following a harvest, planting and save. The detached test edition has no real account. Original production saves, device updates, thermal limits, live Firebase synchronization and production visual acceptance remain outside this evidence.

## Art review

The before and after comparison exposed a depth sign error in clothing and facial surfaces, an over-bright porch light, exposed bird feather edges and oversized animal eyes. The revised plates include those corrections. The result still has stylized faces, simplified close-up fur and rigid transitions at some limb joints. The original locomotion and foot-contact solvers remain in use. A passing render test does not guarantee perfect contacts throughout every action. The water study uses the existing trough and drinking surfaces. There is no change to the farm footprint.
