# project-303

A 3D bouquet woven out of words. Tiny "I love you"s fly in, become petals, and
bloom one flower at a time into a hand-tied bouquet. Then a letter arrives.

```
npm install
npm run dev       # open it here, or on a phone on the same Wi-Fi
npm run build     # finished site in dist/
npm run deploy    # publish to GitHub Pages
npm test          # photograph the film on iPhone (Safari engine) and desktop
node tests/flowers.mjs   # close-up portraits of each flower as it opens
```

- **Words** in the petals, and the message in the letter: `src/words.js`
- **Which flowers, where, and what colours:** `src/plants.js` (also `BEATS`, the timing)
- **Camera and sequence:** the timeline in `src/main.js`
- Petal shapes and light: `src/glsl.js`. Ribbon, letter, petals in the air: their own files.

Add `?t=30` to the address to freeze second 30, or `?speed=2` to play faster.
Drag to look around the bouquet at any time.
