# How this profile works

`config.json` holds every word, link and number. `fetch.mjs` reads the dependency files of my public repositories, `render.mjs` draws the cards and writes the main `README.md`, `check.mjs` stops anything that would break on GitHub.

```sh
npm ci
npm run build     # fetch, render, check
npm run preview   # http://localhost:4173, with a theme switch
```

| To change | Edit |
| --- | --- |
| Text, links, results | `config.json` |
| A project card | `sections[].cards[]` in `config.json`; `figure` picks an illustration in `lib/cards.mjs` |
| Tools or repositories in the grid | `stack` in `config.json`; new public repositories appear by themselves |
| Colours | `THEMES` in `lib/svg.mjs` |
| Portrait | `npm run portrait -- cutout.png` (transparent background), then adjust `px`, `py`, `pw` in `lib/hero.mjs` |

The workflow runs daily and after each push to `profile/`. It commits only when a card changes. GitHub pauses scheduled workflows after 60 days without repository activity; press "Enable workflow" in the Actions tab to resume.

Fonts: Mona Sans and JetBrains Mono, both under the SIL Open Font License 1.1, embedded as subsets.
