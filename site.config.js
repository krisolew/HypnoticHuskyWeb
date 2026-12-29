// Everything that depends on where the site lives and on what can be downloaded.
export const site = {
  product: 'HypnoticHusky',

  // The public address, with a slash at the end. The base path of all links follows from it.
  url: 'https://krisolew.github.io/HypnoticHuskyWeb/',

  // The public repository of this website. The installer is an asset of its releases.
  repository: 'https://github.com/krisolew/HypnoticHuskyWeb',

  // RELEASING.md says how to fill this in. Until published is true, the page says "coming soon" and has no link.
  release: {
    published: true,
    version: '2.2.0',
    date: '2026-12-29',
    bytes: 151167311,
    sha256: 'd3012dcac693ff1d7cf9dd00f08e12c094fe8628af091507632b6afc9c5b9977',
  },
};
