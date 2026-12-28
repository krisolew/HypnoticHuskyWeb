import { readFileSync } from 'node:fs';
import { defineConfig } from 'vite';
import { site } from './site.config.js';
import { copy } from './src/copy/en.js';
import { describeRelease } from './src/release.js';
import { stillStyles } from './src/scene/stills.js';

// SITE_URL builds the site for another address, for example to test it at the root of a domain.
const url = process.env.SITE_URL ?? site.url;
// SITE_RELEASE replaces parts of the release, for the tests of the download.
const release = describeRelease({ ...site, release: { ...site.release, ...JSON.parse(process.env.SITE_RELEASE ?? '{}') } });

const escape = text => text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('"', '&quot;');
const withRelease = text => text.replace(/\{(\w+)\}/g, (all, key) => release[key] ?? all);

// Puts the copy, the data of the release and the places of the still dogs into the pages while building, so that they
// can be read without JavaScript. {{hero.title}} stands for copy.hero.title. What is between <!-- if published --> and
// <!-- end --> is there only for a published release, with <!-- else --> as usual.
const fillIn = {
  name: 'fill-in',
  transformIndexHtml: {
    order: 'pre',
    handler(html) {
      const values = { ...copy, site: { url }, release, still: stillStyles(JSON.parse(readFileSync('src/dog/scene.json', 'utf8'))) };
      return html
        .replace(/<!-- if published -->(.*?)(?:<!-- else -->(.*?))?<!-- end -->/gs, (_, yes, no = '') => (release.published ? yes : no))
        .replace(/\{\{([\w.]+)\}\}/g, (_, key) => {
          const text = key.split('.').reduce((part, name) => part?.[name], values);
          if (typeof text !== 'string') throw new Error(`There is no text for "${key}"`);
          return escape(withRelease(text));
        });
    },
  },
};

// As plain text, because browsers show that instead of downloading it.
const notices = {
  name: 'notices',
  generateBundle() {
    this.emitFile({ type: 'asset', fileName: 'THIRD_PARTY_NOTICES.txt', source: readFileSync('THIRD_PARTY_NOTICES.md', 'utf8') });
  },
};

export default defineConfig({
  base: new URL(url).pathname,
  plugins: [fillIn, notices],
  build: { target: 'es2022', assetsInlineLimit: 0, rollupOptions: { input: ['index.html', 'licence.html'] } },
});
