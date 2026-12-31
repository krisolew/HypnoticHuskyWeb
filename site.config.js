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
    version: '2.8.1',
    date: '2026-12-31',
    bytes: 156686273,
    sha256: 'c0fb6909a80ba7ab9612c39532fd3e7e6e2aeae574379da28d77da27b1345b9a',
  },
};
