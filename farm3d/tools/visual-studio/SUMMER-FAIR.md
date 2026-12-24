# Sunny Acres 3D · Summer Fair

[Play one visit](https://htmlpreview.github.io/?https://github.com/pederaus9-ux/Bugsy/blob/sunny-almanac-play/farm3d/preview/index.html) · [Review the build checks](https://github.com/pederaus9-ux/Bugsy/actions/runs/51639184198)

Use your phone in landscape. The link opens a new guest farm in an isolated frame. The first download includes the meshes, maps, farm and authored hands. Reloading or closing the tab clears the visit. No real farm data or login is needed. The third-party preview page and GitHub serve public files. The player checks the farm file against the embedded digest before loading it.

To keep a guest farm across sessions, open the **Sunny-Acres-offline-preview** artifact on the build page, extract the ZIP and open **Sunny-Acres-after.html**. GitHub may require sign-in to download the archive. Save support on file URLs depends on the browser. Keep the same file and browser profile.

## Things to try

- **Butterfly trail** opens three illustrated stops. Pick the matching wing pattern three times at each stop. You can try again at any time. A full set unlocks a five-ribbon flight over your own farm. Tap as each gold ring closes over the ribbon. Reduced motion removes the timing requirement.
- **Journal → Fair** shows which activities unlock pennants, lights, a balloon parade and the flight. Tap a ribbon to visit its reward. The decorations and the pin can be hidden independently.
- **Journal → Baskets** lets you pin a crop. Follow the marker to the earliest ripening plot or choose a seed for an empty bed. Pick all three crops in a basket to earn a metal star for the barn. Three full baskets turn it gold. Nothing is removed from inventory.
- **Journal → Quests** pins one of your existing daily tasks. Rewards are still claimed in the game's original panel. The original walk, edit, photo and storage controls remain in Menu and Barn & shop.
- **Journal → Skies** changes the lighting for a visit. Choose **Use farm weather** to return to the existing farm's settings. These lenses have no effect on growing time, weather bonuses or season points.
- **Menu → Settings → Graphics** includes Maximum. Start on Auto if you're unsure how your device handles the full shadows and contact shading.

## Build and review

The [candidate workflow](../../../.github/workflows/sunny-visual-proof.yml) generates both copies from the same protected source. The v94 runtime, Firebase, service worker, pen layout code and 2D game are unchanged. No assigned amendment or new cache number is used.

The portable test changes graphics presets, checks authored hand meshes and feeding, and saves a disposable crop. The service worker and upgrade journeys run in their own loopback profiles. The separate fair journey plays all three stops, checks a wrong answer and an early exit, completes the ride, compares the farm and camera before and after, earns physical rewards, and checks offline restoration. All game execution runs under the repository's isolated runner.

The mill, flowers, swallows, festival props, cards, specimens and icons were authored for this edition. The wing stamps are stylized for matching. The earlier [art and license notes](README.md#art-references-and-rights) cover the scanned materials and base models. No new external art files, external fonts or audio are loaded.

The [earlier comparison](review/README.md) is archived. See the pull request for the current measurements, one-tap browser test and image sheets. These checks use emulation and software WebGL. A physical phone, live account, live update and production deployment remain outside this review.
