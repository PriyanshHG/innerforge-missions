/**
 * Packages the production build into one self-contained HTML file that runs
 * straight from disk (double-click) with no server required.
 *
 * Usage: npm run build:single
 */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const dist = join(root, 'dist');
const html = readFileSync(join(dist, 'index.html'), 'utf8');

const scriptMatch = html.match(/<script type="module"[^>]*src="([^"]+)"[^>]*><\/script>/);
const styleMatch = html.match(/<link rel="stylesheet"[^>]*href="([^"]+)"[^>]*>/);
if (!scriptMatch || !styleMatch) {
  throw new Error('Could not find the built script or stylesheet in dist/index.html. Run the build first.');
}

const readAsset = (url) => readFileSync(join(dist, url.replace(/^\//, '')), 'utf8');
const js = readAsset(scriptMatch[1]).replace(/<\/script/gi, '<\\/script');
const css = readAsset(styleMatch[1]).replace(/<\/style/gi, '<\\/style');

let favicon = '';
try {
  const svg = readFileSync(join(root, 'public', 'favicon.svg'), 'utf8');
  favicon = `<link rel="icon" type="image/svg+xml" href="data:image/svg+xml,${encodeURIComponent(svg)}" />`;
} catch {
  // The favicon is optional.
}

let output = html
  .replace(styleMatch[0], () => `<style>\n${css}\n</style>`)
  .replace(scriptMatch[0], () => `<script type="module">\n${js}\n</script>`)
  .replace(/<link rel="modulepreload"[^>]*>\s*/g, '')
  .replace(/<link rel="manifest"[^>]*>\s*/g, '')
  .replace(/<link rel="icon"[^>]*>\s*/g, '')
  .replace(/<link rel="apple-touch-icon"[^>]*>\s*/g, '')
  .replace(/<script id="vite-plugin-pwa:register-sw"[^>]*><\/script>\s*/g, '');

if (favicon) output = output.replace('</title>', `</title>\n    ${favicon}`);

// Inline the header brand mark so the standalone file works from disk too.
// Vite keeps the public path as a JS string (`src:"/icon-192.png"`), so match
// both the attribute and the JS-object form.
try {
  const mark = readFileSync(join(root, 'public', 'icon-192.png'));
  const dataUri = `data:image/png;base64,${mark.toString('base64')}`;
  output = output
    .replace(/src="\.?\/icon-192\.png"/g, () => `src="${dataUri}"`)
    .replace(/src:"\.?\/icon-192\.png"/g, () => `src:"${dataUri}"`);
} catch {
  // The brand mark is optional.
}

const outDir = join(root, 'release');
mkdirSync(outDir, { recursive: true });
const outFile = join(outDir, 'innerforge-missions.html');
writeFileSync(outFile, output, 'utf8');
const kb = Math.round(Buffer.byteLength(output, 'utf8') / 1024);
console.log(`Standalone InnerForge Missions written to ${outFile} (${kb} KB)`);
