# IT Park Portal

One website for the Saylani IT parks: a homepage and all three 3D tours under a single address.

**Open it:** https://tour.hubitstudio.com/

| Address | What opens |
| --- | --- |
| `/` | Homepage with all IT parks |
| `/it-park-01` | Ibn-e-Adam IT Park, 3D tour |
| `/it-park-02` | Naya Nazimabad IT Park, 3D tour |
| `/it-park-03` | Zaitoon Ashraf IT Park, 3D tour |
| `/it-park-01/#2f-auditorium` | A tour, straight at one room (the id is in the tour's `tour-data.js`) |

## Commands

| Command | What it does |
| --- | --- |
| `npm run build` | Makes the finished website in `dist/` and checks it |
| `npm run preview` | Shows it at http://localhost:4321 |
| `npm run visuals` | Makes the homepage's pictures and films of the buildings again (first time: `npm install`) |

Building needs only Node.js 20 or newer, nothing to install. The tours are taken from the folders next to this one (`local` in `parks.config.mjs`); the website itself uses their published versions on GitHub.

## How it works

The tours are plain websites (HTML, CSS, JavaScript, their own WebGL viewer and 3D building; no framework, no libraries). The versions of the engine differ, so they are **not** merged into one program. Each tour stays complete in its own folder:

```
ibn adam tour/docs ──────────┐
NAYA NAZIMABAD tour/docs ────┼── npm run build ──> dist/            one website, any host
ZAITOON ASHRAF IT PARK/docs ─┤                     ├── index.html        homepage
                             │                     ├── assets/           the portal's own files
src/ (homepage, layer) ──────┘                     ├── it-park-01/       tour 1, unchanged
                                                   ├── it-park-02/       tour 2, unchanged
                                                   └── it-park-03/       tour 3, unchanged
```

- **Nothing of a tour is changed.** All files are copied byte for byte. Only the copy of `index.html` gets a layer from `src/shell/`: loading screen, "Main Portal" button, error messages. The tour projects are only read. `npm run check` proves it after every build.
- **No conflicts.** Every tour is its own page, so styles, scripts and names cannot meet.
- **Only what is needed is loaded.** The homepage runs no live 3D and loads no tour file. A tour's program (about 0.5 MB) is fetched when somebody points at its card, its photos when they enter.
- **Memory.** Leaving a tour gives its graphics memory back at once.

## Changing something

- **Texts, names, rooms on the homepage, address:** `parks.config.mjs`. Numbers such as "56 places" are read from the tours.
- **A tour:** change it in its own project as always, run its `node build-web.mjs` and push it. The website takes the new version over by itself, usually within half an hour ([DEPLOY.md](DEPLOY.md)). For the local preview: `npm run build` here.
- **A building in a tour looks different now:** also run `npm run visuals` before the build.
- **Zaitoon Ashraf on the homepage** is made from a given picture of the building, not from the tour's 3D model: `tools/pictures/it-park-03.webp` (cut out, transparent background). `tools/picture.mjs` lays it over two walls in the same evening scene as the other parks. For a new picture, replace the file, set its lines in `tools/picture.mjs` and run `npm run visuals it-park-03`.
- **One more park:** add it in `parks.config.mjs`, its camera in `SHOTS` in `tools/visuals.mjs`, run `npm run visuals it-park-04`, put its room pictures into `src/img`, and give its card a place in the grid (`.cards` in `src/css/portal.css`).
- **Design of the homepage:** `src/css/portal.css`, `src/js/portal.js`, `src/pages.mjs`.

Going online: see [DEPLOY.md](DEPLOY.md).
