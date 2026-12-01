const path = require('path');
const { generateSW } = require('workbox-build');

const buildDirectory = path.resolve(__dirname, '../build');

generateSW({
  globDirectory: buildDirectory,
  globPatterns: [
    'index.html',
    'manifest.json',
    'favicon.ico',
    'logo*.png',
    'static/**/*.{js,css}',
    'sounds/*.wav',
  ],
  swDest: path.join(buildDirectory, 'service-worker.js'),
  directoryIndex: 'index.html',
  clientsClaim: true,
  inlineWorkboxRuntime: true,
}).then(({ count, warnings }) => {
  if (warnings.length) {
    throw new Error(warnings.join('\n'));
  }
  console.log(`Prepared ${count} files for offline use.`);
}).catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
