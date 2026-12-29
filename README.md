# HypnoticHuskyWeb

The landing page of HypnoticHusky, a Windows app in which an illustrated husky lives on the desktop. A static site:
Vite, plain JavaScript and CSS, GSAP with ScrollTrigger. No cookies, no analytics, no requests to other servers.

## Develop

Needs Node.js 22 or later.

```
npm install
npm run dev
npm run lint
npm run build         # into dist/
npm run preview       # serves dist/
npx playwright install   # once, the browsers for the tests
npm test              # tests dist/, so build first
```

| Path | Content |
|---|---|
| `site.config.js` | Address of the site, repository, and the release that is offered |
| `src/copy/en.js`, `pl.js` | All words, in English and Polish. Both need the same texts, and a test checks that |
| `src/dog` | The live dog, ported from the app. See `SOURCE.md` there |
| `src/scene` | Camera, snow, spiral, places of the dogs that do not move |
| `src/sections` | What moves in each section |
| `scripts/images.js` | Converts the pictures of the app. Needs the app's folder and only reads it |
| `scripts/shots.js`, `poses.js`, `social.js` | Pictures for checking the page, and the social preview |

The pages are filled in while building (`vite.config.js`), so the text and the download link work without JavaScript.
The Polish pages are the same two files, built once more under `pl/`. The switch in the header is a plain link.
The class `moves` on `<html>` switches the pinned, moving version on. Without it, or with reduced motion, the same content
is a plain page.

## Address

`url` in `site.config.js` is the only place. The base path, the canonical links and the Open Graph links follow from it.
To move to a domain of your own:

1. Set `url`, for example to `https://example.org/`.
2. Enter the domain in the settings of GitHub Pages, and set up its DNS as described there.
3. Build and deploy again.

`SITE_URL=https://example.org/ npm run build` tries another address without changing the file.

## Publish

`.github/workflows/deploy.yml` builds `main` and deploys it to GitHub Pages, once Pages is enabled with "GitHub Actions" as
its source. [RELEASING.md](RELEASING.md) describes how to offer a new version of the app.

## Licence

All rights reserved, see [LICENSE](LICENSE). Others' work is listed in [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).
