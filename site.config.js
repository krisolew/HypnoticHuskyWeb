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
    version: '2.4.1',
    date: '2026-12-30',
    bytes: 151109209,
    sha256: 'a40cc66c6c3e653c8b1fbfa5c3ca36a815eb4ad1df3e6dfc820e05c9d3321182',
  },
};
