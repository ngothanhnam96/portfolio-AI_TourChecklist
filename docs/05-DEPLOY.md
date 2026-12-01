# 05 — Deploy

## Local

```bash
npm start                 # http://127.0.0.1:5341
PORT=5349 npm start       # anywhere in the 5341–5349 range
```

`scripts/serve.mjs` is a zero-dependency static server. ES modules do not load from `file://`, so the
tool has to be served over http even though it never talks to a network at runtime. There is no
install step, because there is nothing to install.

## Tests

```bash
npm test                  # node --test, 81 tests, no dependencies
```

## GitHub Pages

`.github/workflows/pages.yml` runs the tests, then copies `index.html`, `styles.css`, `favicon.svg`
and `src/` into `_site` and publishes it. Nothing is compiled and nothing is minified: the deployed
files are the files in the repository.

The deploy is **gated on the tests** — the `Test before publishing` step runs before the site is
assembled, so a red suite cannot reach Pages.

Enable Pages once, under **Settings → Pages → Source → GitHub Actions**. The site lands at
`https://ngothanhnam96.github.io/portfolio-AI_TourChecklist/`.

## CI

`.github/workflows/ci.yml` syntax-checks every module and runs the suite on Node 20, 22 and 24 for
every push and pull request. `engines` in `package.json` declares `node >=20`.

Note that CI checks syntax and behaviour only. **It does not check the docs**, so a dataset that
grows past the count quoted in the README will not fail anything — the figures in `README.md` and
`docs/` are maintained by hand.

## Embedding the engine elsewhere

Copy `src/core` and import `index.js`. It has no dependencies, no DOM access and no globals, so it
runs in Node, in a browser, in a worker and in an edge runtime unchanged:

```js
import { generateBrief, toMarkdown } from "./src/core/index.js";

const brief = generateBrief({ dest: "kyoto-jp", days: 4, who: "couple" });
console.log(toMarkdown(brief));
```

`docs/06-API.md` is the contract. Two seams are worth knowing about before you build on it:

- `applyRules(facts, rules)` takes the rule set as an argument, so you can extend or replace the
  built-in 89 with plain data.
- `generateBrief` resolves an unknown `dest` by coordinate, so a caller that only has a latitude and
  longitude still gets a brief, with `brief.match` saying how far it had to go.

## Receiving a hand-off

The companion tool links in with the slug contract:

```
https://ngothanhnam96.github.io/portfolio-AI_TourChecklist/?dest=<slug>&lat=<lat>&lon=<lon>
```

`parseLink` is forgiving by design — unknown values are dropped and reported rather than rejected —
so a partner tool sending a slug this dataset has never heard of still produces a usable brief from
the coordinate. If you change the slug form, both repositories have to change together.

## Checks before publishing

- `npm test` passes.
- The chooser, a brief, print mode and the 560px layout all render.
- A search for `fetch(`, `XMLHttpRequest` and dynamic `import(` across `src/` turns up nothing: the
  no-network claim on the screen has to stay true.
- `DATASET_AS_OF` still reflects when the dataset was actually last reviewed. Every indicative figure
  on screen is stamped with it, so a stale date is a false claim rather than a cosmetic slip.
- The destination and rule counts quoted in `README.md` and `docs/01-SPEC.md` still match the source.
