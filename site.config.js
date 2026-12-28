// Everything that depends on where the site lives and on what can be downloaded.
export const site = {
  product: 'HypnoticHusky',

  // The public address, with a slash at the end. The base path of all links follows from it.
  url: 'https://krisolew.github.io/HypnoticHuskyWeb/',

  // The public repository of this website. The installer is an asset of its releases.
  repository: 'https://github.com/krisolew/HypnoticHuskyWeb',

  // RELEASING.md says how to fill this in. Until published is true, the page says "coming soon" and has no link.
  release: {
    published: false,
    version: '2.0.0',
    date: null, // for example '2027-01-31'
    bytes: 151160541,
    sha256: 'df2221938ccac2bf68c7b58724fe33ff2a2b52ab785f54d4807355049852a124',
  },
};
