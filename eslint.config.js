const readonly = names => Object.fromEntries(names.map(name => [name, 'readonly']));
const shared = readonly(['console', 'setTimeout', 'clearTimeout', 'URL', 'performance', 'fetch']);
const node = readonly(['process']);
const browser = readonly(['window', 'document', 'requestAnimationFrame', 'cancelAnimationFrame', 'createImageBitmap', 'matchMedia', 'IntersectionObserver', 'CanvasRenderingContext2D', 'getComputedStyle', 'navigator', 'HTMLCanvasElement']);

export default [
  { ignores: ['dist/', 'node_modules/', 'test-results/', 'playwright-report/'] },
  {
    files: ['**/*.js'],
    languageOptions: { ecmaVersion: 'latest', sourceType: 'module', globals: shared },
    rules: {
      'no-undef': 'error',
      'no-unused-vars': ['error', { argsIgnorePattern: '^_', caughtErrors: 'none' }],
      'prefer-const': 'error',
      eqeqeq: 'error',
    },
  },
  { files: ['*.js', 'scripts/**', 'tests/**'], languageOptions: { globals: node } },
  { files: ['src/**', 'tests/**', 'scripts/shots.js', 'scripts/poses.js', 'scripts/social.js'], languageOptions: { globals: browser } },
];
