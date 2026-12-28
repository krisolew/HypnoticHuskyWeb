// Chromium without a window draws WebGL on the processor, which is too slow for several pages at once.
export const GRAPHICS = process.platform === 'win32' ? ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] : [];
