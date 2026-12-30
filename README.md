# project-303

A 3D bouquet grown from light. Gold and blush dust drifts out of the dark, settles
into petals, and blooms one flower at a time into a hand-tied bouquet. Then a few words write themselves in light.
Its colours (`C` in `src/plants.js`) are the heart's and the eye's; the git tag `pastel-bouquet` keeps the pink and white one.

```
npm install
npm run dev       # open it here, or on a phone on the same Wi-Fi
npm run build     # finished site in dist/
npm run deploy    # publish to GitHub Pages
npm test          # photograph the film on iPhone (Safari engine) and desktop
node tests/flowers.mjs   # close-up portraits of each flower as it opens
```

- **The opening line** and **the words beside the bouquet**: `src/words.js`
- **The glowing dust** the flowers form from: `src/bouquet.js`
- **The heart** the bouquet turns into (shape, colours, beat): `src/heart.js`. The words under it: `src/words.js`
- **The eye** at the end (shape, colours, lashes): `src/eye.js`. The way into it, and its glances and blinks: `fly` and `look` in `src/main.js`
- **The sound**: `src/sound.js`. The song goes in a `public` folder; its file name and which seconds to play are in `SONG` in `src/words.js`, next to the letter at the end (`LETTER`; how it writes and scrolls: `src/letter.js`)
- **Which flowers, where, and what colours:** `src/plants.js` (also `BEATS`, the timing)
- **Camera and sequence:** the timeline in `src/main.js`
- Petal shapes and light: `src/glsl.js`. Ribbon, handwriting, petals in the air: their own files.

Add `?t=30` to the address to freeze second 30, or `?speed=2` to play faster.
Drag to look around the bouquet at any time.
