// What the pages say about the installer, from the data in site.config.js.
export function describeRelease({ product, repository, release }, locale) {
  const { published, version, date, bytes, sha256 } = release;
  if (!/^\d+\.\d+\.\d+$/.test(version)) throw new Error('site.config.js: the version must look like 2.0.0');
  if (published && !/^\d{4}-\d\d-\d\d$/.test(date ?? '')) throw new Error('site.config.js: a published release needs a date like 2027-01-31');
  if (published && !(bytes > 0)) throw new Error('site.config.js: a published release needs its size in bytes');
  if (published && !/^[\da-f]{64}$/i.test(sha256 ?? '')) throw new Error('site.config.js: a published release needs its SHA-256');
  const file = `${product}-Setup-${version}.exe`;
  return {
    published: published === true,
    file,
    version,
    url: `${repository}/releases/download/v${version}/${file}`,
    size: bytes ? `${Math.round(bytes / 1e6)} MB` : '',
    date: date ? new Date(`${date}T00:00:00Z`).toLocaleDateString(locale, { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }) : '',
    isoDate: date ?? '',
    sha256: sha256?.toLowerCase() ?? '',
  };
}
