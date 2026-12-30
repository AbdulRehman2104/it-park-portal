# IT Park Portal

One website for the Saylani IT parks: a homepage and both 3D tours under a single address.

**Open it:** https://tour.hubitstudio.com/

| Address | What opens |
| --- | --- |
| `/` | Homepage with both IT parks |
| `/it-park-01` | Ibn-e-Adam IT Park, 3D tour |
| `/it-park-02` | Naya Nazimabad IT Park, 3D tour |
| `/it-park-01/#2f-auditorium` | A tour, straight at one room (the id is in the tour's `tour-data.js`) |

## Commands

| Command | What it does |
| --- | --- |
| `npm run build` | Makes the finished website in `dist/` and checks it |
| `npm run preview` | Shows it at http://localhost:4321 |
| `npm run visuals` | Makes the homepage's pictures and films of the buildings again (first time: `npm install`) |

Building needs only Node.js 20 or newer, nothing to install. The tours are taken from the folders next to this one (`local` in `parks.config.mjs`); the website itself uses their published versions on GitHub.

## How it works

Both tours are plain websites (HTML, CSS, JavaScript, their own WebGL viewer and 3D building; no framework, no libraries). The two versions of the engine differ, so they are **not** merged into one program. Each tour stays complete in its own folder:

```
ibn adam tour/docs ───────┐
                          ├── npm run build ──> dist/            one website, any host
NAYA NAZIMABAD tour/docs ─┤                     ├── index.html        homepage
                          │                     ├── assets/           the portal's own files
src/ (homepage, layer) ───┘                     ├── it-park-01/       tour 1, unchanged
                                                └── it-park-02/       tour 2, unchanged
```

- **Nothing of a tour is changed.** All files are copied byte for byte. Only the copy of `index.html` gets a layer from `src/shell/`: loading screen, "Main Portal" button, error messages. The tour projects are only read. `npm run check` proves it after every build.
- **No conflicts.** Every tour is its own page, so styles, scripts and names cannot meet.
- **Only what is needed is loaded.** The homepage runs no live 3D and loads no tour file. A tour's program (about 0.5 MB) is fetched when somebody points at its card, its photos when they enter.
- **Memory.** Leaving a tour gives its graphics memory back at once.

## Changing something

- **Texts, names, rooms on the homepage, address:** `parks.config.mjs`. Numbers such as "56 places" are read from the tours.
- **A tour:** change it in its own project as always, run its `node build-web.mjs` and push it. The website takes the new version over by itself, usually within half an hour ([DEPLOY.md](DEPLOY.md)). For the local preview: `npm run build` here.
- **A building in a tour looks different now:** also run `npm run visuals` before the build.
- **Design of the homepage:** `src/css/portal.css`, `src/js/portal.js`, `src/pages.mjs`.

Going online: see [DEPLOY.md](DEPLOY.md).
