import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { defineConfig, normalizePath } from 'vite';
import { site } from './site.config.js';
import { copy as en } from './src/copy/en.js';
import { copy as pl } from './src/copy/pl.js';
import { describeRelease } from './src/release.js';
import { stillStyles } from './src/scene/stills.js';

// SITE_URL builds the site for another address, for example to test it at the root of a domain.
const url = process.env.SITE_URL ?? site.url;
// SITE_RELEASE replaces parts of the release, for the tests of the download.
const offered = { ...site, release: { ...site.release, ...JSON.parse(process.env.SITE_RELEASE ?? '{}') } };

const pages = ['index.html', 'licence.html'];
const polish = pages.map(page => ({ source: page, path: `pl/${page}`, id: normalizePath(resolve(`pl/${page}`)) }));

const escape = text => text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('"', '&quot;');
const withRelease = (text, release) => text.replace(/\{(\w+)\}/g, (all, key) => release[key] ?? all);

// Puts the copy, the data of the release and the places of the still dogs into the pages while building, so that they
// can be read without JavaScript. {{hero.title}} stands for copy.hero.title. What is between <!-- if published --> and
// <!-- end --> is there only for a published release, with <!-- else --> as usual.
const fillIn = {
  name: 'fill-in',
  transformIndexHtml: {
    order: 'pre',
    handler(html, { path }) {
      const copy = path.startsWith('/pl/') ? pl : en;
      const release = describeRelease(offered, copy.locale);
      const folder = copy === pl ? 'pl/' : '';
      const page = {
        folder,
        url: url + folder + (path.endsWith('licence.html') ? 'licence.html' : ''),
        isEnglish: String(copy === en),
        isPolish: String(copy === pl),
      };
      const values = { ...copy, site: { url }, page, release, still: stillStyles(JSON.parse(readFileSync('src/dog/scene.json', 'utf8'))) };
      return html
        .replace(/<!-- if published -->(.*?)(?:<!-- else -->(.*?))?<!-- end -->/gs, (_, yes, no = '') => (release.published ? yes : no))
        .replace(/\{\{([\w.]+)\}\}/g, (_, key) => {
          const text = key.split('.').reduce((part, name) => part?.[name], values);
          if (typeof text !== 'string') throw new Error(`There is no text for "${key}"`);
          return escape(withRelease(text, release));
        });
    },
  },
};

// The Polish pages have no files of their own: they are the same pages under pl/, filled with the other words.
const polishPages = {
  name: 'polish-pages',
  resolveId: id => polish.find(page => page.id === normalizePath(resolve(id)))?.id,
  load(id) {
    const page = polish.find(page => page.id === id);
    if (page) return readFileSync(page.source, 'utf8');
  },
  configureServer(server) {
    server.middlewares.use(async (request, response, next) => {
      const path = request.url.split('?')[0].slice(server.config.base.length).replace(/\/$/, '/index.html');
      const page = polish.find(page => page.path === path);
      if (!page) return next();
      try {
        const html = await server.transformIndexHtml(`/${page.path}`, readFileSync(page.source, 'utf8'));
        response.setHeader('Content-Type', 'text/html');
        response.end(html);
      } catch (error) {
        next(error);
      }
    });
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
  plugins: [polishPages, fillIn, notices],
  build: { target: 'es2022', assetsInlineLimit: 0, rollupOptions: { input: [...pages, ...polish.map(page => page.id)] } },
});
