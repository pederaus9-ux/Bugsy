# Sunny Acres 3D · Summer Fair

[Play a fresh farm](https://htmlpreview.github.io/?https://github.com/pederaus9-ux/Bugsy/blob/sunny-farmstead-play/farm3d/preview/index.html) · [Compare the scenes](https://htmlpreview.github.io/?https://github.com/pederaus9-ux/Bugsy/blob/sunny-farmstead-play/farm3d/preview/review/index.html) · [Review the latest checks](https://github.com/pederaus9-ux/Bugsy/pull/122/checks)

Use your phone in landscape. The link opens a new guest farm in an isolated frame. The first download includes the meshes, maps, farm and authored hands. Reloading or closing the tab clears the visit. No real farm data or login is needed. The third-party preview page and GitHub serve public files. The player checks the farm file against the embedded digest before loading it.

To keep a guest farm across sessions, open the **Sunny-Acres-offline-preview** artifact on the build page, extract the ZIP and open **Sunny-Acres-after.html**. GitHub may require sign-in to download the archive. Save support on file URLs depends on the browser. Keep the same file and browser profile.

## Things to try

- **Journal → Tour** lets you walk through the new places in the sample farm. Step forward or back, then tap **Explore here** to keep that viewpoint. Closing the tour restores your starting view. There are up to 14 stops including the stable, fold, dairy, hen cottage, pet beds, barn, six workshops and farm stand.
- **Butterfly trail** opens three illustrated stops. Pick the matching wing pattern three times at each stop. You can try again at any time. A full set unlocks a five-ribbon flight over your own farm. Tap as each gold ring closes over the ribbon. Reduced motion removes the timing requirement.
- **Journal → Fair** shows which activities unlock pennants, lights, a balloon parade and the flight. Tap a ribbon to visit its reward. The decorations and the pin can be hidden independently.
- **Journal → Baskets** lets you pin a crop. Follow the marker to the earliest ripening plot or choose a seed for an empty bed. Pick all three crops in a basket to earn a metal star for the barn. Three full baskets turn it gold. Nothing is removed from inventory.
- **Journal → Quests** pins one of your existing daily tasks. Rewards are still claimed in the game's original panel. The original walk, edit, photo and storage controls remain in Menu and Barn & shop.
- **Journal → Skies** changes the lighting for a visit. Choose **Use farm weather** to return to the existing farm's settings. These lenses have no effect on growing time, weather bonuses or season points.
- **Menu → Settings → Graphics** includes Maximum. Start on Auto if you're unsure how your device handles the full shadows and contact shading.

## Photographic targets

The following links lead to third-party photos and source pages. None of the photos are shipped with the game. The models remain original and use the existing animal rigs, station locations and pathways. The tour uses each active building's position.

| Subject | Detail to compare |
| --- | --- |
| [Timber stable](https://www.barnyard.com/blog/saratoga-barn/luxurious-horse-barn) | Look for the loft proportions, exposed oak and light from the cupolas. |
| [Wisconsin dairy](https://www.wisconsinhistory.org/Records/Property/HI68186) | Compare the fieldstone base, painted boards and vented gables. |
| [Hill farm](https://www.expedia.com/magazine/england-filming-locations-psych-drama) | Look at the stone courses and the pale mortar in changing light. |
| [Garden coop](https://www.pinterest.com/pin/chicken-coop-color-ideas--211174976993677/) | Look for sage trim, window boxes and the clear approach. |
| [Provençal bakery](https://www.tripadvisor.be/Restaurant_Review-g1237104-d4481288-Reviews-Banette_Boulangerie-Sault_Vaucluse_Provence_Alpes_Cote_d_Azur.html) | Compare the depth of the awning and display along the street. |
| [Holstein](https://commons.wikimedia.org/wiki/File%3APrim%27Holstein_head.jpg) | The broad nose, cheek profile and change from hair to soft muzzle. |
| [Bay horse](https://commons.wikimedia.org/wiki/File%3AHead_of_a_bay_Horse%28112158%29.jpg) | The long face, eye position and taper from jaw to nose. |
| [Suffolk sheep](https://commons.wikimedia.org/wiki/File%3ASuffolk_closeup_Flanders.jpg) | The dark clean face against a rumpled cream fleece. |
| [Orpington hen](https://commons.wikimedia.org/wiki/File%3ABuff_Orpington.JPG) | The curve of the chest, overlapping feathers and upright comb. |
| [Golden retriever](https://commons.wikimedia.org/wiki/File%3AGolden_Retriever_standing_Tucker.jpg) | The line of the back, ear length and fringe on the tail. |
| [Tabby](https://commons.wikimedia.org/wiki/File%3ATabby_cat_portrait.jpg) | The fine forehead markings, nose and light around the eyes. |
| [Field workwear](https://www.carbonnurture.com/home-1) | The hat brim, weight of the bib and folds in a working shirt. |

## Build and review

The [candidate workflow](../../../.github/workflows/sunny-visual-proof.yml) generates both copies from the same protected source. The v94 runtime, Firebase, service worker, pen layout code and 2D game are unchanged. No assigned amendment or new cache number is used.

The portable test changes graphics presets, checks authored hand meshes and feeding, and saves a disposable crop. The service worker and upgrade journeys run in their own loopback profiles. The separate fair journey plays all three stops, checks a wrong answer and an early exit, completes the ride, compares the farm and camera before and after, earns physical rewards, and checks offline restoration. All game execution runs under the repository's isolated runner.

The mill, flowers, swallows, festival props, cards, specimens and icons were authored for this edition. The wing stamps are stylized for matching. The earlier [art and license notes](README.md#art-references-and-rights) cover the scanned materials and base models. No new external art files, external fonts or audio are loaded.

The [earlier comparison](review/README.md) is archived. See the pull request for the current measurements, one-tap browser test and image sheets. These checks use emulation and software WebGL. A physical phone, live account, live update and production deployment remain outside this review.
