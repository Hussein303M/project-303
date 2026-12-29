# project-303

A five-minute interactive experience. Built with Vite and plain JavaScript; the
artwork, sky and soundtrack are all generated in code.

```
npm install
npm run dev            # open it locally (and on a phone on the same Wi-Fi)
npm run placeholders   # what is still waiting for your words
npm run build          # makes the finished site in dist/
npm test               # plays through every scene in Safari's engine and Chrome
```

**All the words live in [src/content.js](src/content.js).** Anything in
`[square brackets]` is a placeholder. To jump to a scene while editing, add
`?scene=lucia` (or `beginning`, `wedding`, `garden`, `lanterns`, `finale`) to the address.

To use your own songs, put them in `public/music` and set the paths under
`music.tracks` in the same file.

| Folder | What is in it |
| --- | --- |
| `src/scenes` | one file per scene |
| `src/lib` | sky, particles, soundtrack, artwork, helpers |
| `src/styles` | shared styles and one block per scene |
