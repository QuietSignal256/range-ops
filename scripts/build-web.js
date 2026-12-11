const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const output = path.join(root, 'www');

const files = [
  'index.html',
  'styles.css',
  'drill-library.css',
  'timer-styles.css',
  'training-center.css',
  'qualification-manager.css',
  'app.js',
  'qualifications.js',
  'drills.js',
  'drill-library.js',
  'stage-timer.js',
  'shot-timer.js',
  'training-center.js',
  'manifest.webmanifest',
  'service-worker.js'
];

const directories = ['icons', 'assets', 'resources'];

fs.rmSync(output, { recursive: true, force: true });
fs.mkdirSync(output, { recursive: true });

for (const file of files) {
  const source = path.join(root, file);
  if (!fs.existsSync(source)) {
    throw new Error(`Required Range Ops file is missing: ${file}`);
  }
  fs.copyFileSync(source, path.join(output, file));
}

for (const directory of directories) {
  const source = path.join(root, directory);
  if (!fs.existsSync(source)) {
    throw new Error(`Required Range Ops directory is missing: ${directory}`);
  }
  fs.cpSync(source, path.join(output, directory), { recursive: true });
}

console.log('Range Ops web files copied to www/.');
