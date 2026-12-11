const fs = require('node:fs');
const path = require('node:path');
const sharp = require('sharp');

async function main() {
  const root = path.resolve(__dirname, '..');
  const source = path.join(root, 'icons', 'icon-512.svg');
  const resources = path.join(root, 'android', 'app', 'src', 'main', 'res');

  if (!fs.existsSync(source) || !fs.existsSync(resources)) {
    throw new Error('Range Ops icon or generated Android resources were not found.');
  }

  const densities = {
    'mipmap-mdpi': 48,
    'mipmap-hdpi': 72,
    'mipmap-xhdpi': 96,
    'mipmap-xxhdpi': 144,
    'mipmap-xxxhdpi': 192
  };

  // Use density-specific PNGs so Android uses the Range Ops artwork rather
  // than Capacitor's starter icon. Remove adaptive XMLs that would override them.
  fs.rmSync(path.join(resources, 'mipmap-anydpi-v26'), { recursive: true, force: true });

  for (const [folder, size] of Object.entries(densities)) {
    const destination = path.join(resources, folder);
    fs.mkdirSync(destination, { recursive: true });

    for (const name of ['ic_launcher.png', 'ic_launcher_round.png']) {
      await sharp(source)
        .resize(size, size, { fit: 'contain' })
        .png()
        .toFile(path.join(destination, name));
    }
  }

  console.log('Range Ops Android launcher icons generated.');
}

main().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
