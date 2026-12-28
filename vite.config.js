import { defineConfig } from 'vite';
import { site } from './site.config.js';
import { copy } from './src/copy/en.js';

// SITE_URL builds the site for another address, for example to test it at the root of a domain.
const url = process.env.SITE_URL ?? site.url;

// Puts the copy into the pages while building, so that they can be read without JavaScript. {{hero.title}} in a page
// stands for copy.hero.title.
const fillIn = {
  name: 'fill-in-copy',
  transformIndexHtml: {
    order: 'pre',
    handler: html => html.replace(/\{\{([\w.]+)\}\}/g, (_, key) => {
      const text = key.split('.').reduce((part, name) => part?.[name], { ...copy, site: { url } });
      if (typeof text !== 'string') throw new Error(`There is no copy for "${key}"`);
      return text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('"', '&quot;');
    }),
  },
};

export default defineConfig({
  base: new URL(url).pathname,
  plugins: [fillIn],
  build: { target: 'es2022', assetsInlineLimit: 0 },
});
