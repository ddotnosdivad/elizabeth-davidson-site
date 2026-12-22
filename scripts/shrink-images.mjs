// Shrinks oversized photos in src/assets/img in place (same name, same format).
// Usage: node scripts/shrink-images.mjs [--apply] [--min-kb 300]
// Blog photos show at most ~800px wide, so 1600px covers sharp phone/retina screens.
import sharp from 'sharp'; import fs from 'fs'; import path from 'path';
const apply = process.argv.includes('--apply');
const mi = process.argv.indexOf('--min-kb');
const minBytes = (mi > -1 ? Number(process.argv[mi + 1]) : 300) * 1000;
const widthFor = (p) => (/[\\/]blog[\\/]/.test(p) ? 1600 : 1920); // full-width backgrounds keep 1920
const files = [];
(function walk(d) { for (const f of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, f.name); if (f.isDirectory()) walk(p); else if (/\.(webp|jpe?g)$/i.test(f.name)) files.push(p); } })('src/assets/img');
let before = 0, after = 0, n = 0;
for (const p of files) {
  const size = fs.statSync(p).size;
  if (size < minBytes) continue;
  const input = fs.readFileSync(p);
  let img = sharp(input).rotate().resize({ width: widthFor(p), withoutEnlargement: true });
  img = /\.webp$/i.test(p) ? img.webp({ quality: 76, effort: 6 }) : img.jpeg({ quality: 78, mozjpeg: true });
  const out = await img.toBuffer();
  if (out.length > size * 0.85) continue; // not worth a second lossy pass
  n++; before += size; after += out.length;
  console.log(`${(size / 1000).toFixed(0).padStart(5)}k -> ${(out.length / 1000).toFixed(0).padStart(4)}k  ${p}`);
  if (apply) fs.writeFileSync(p, out);
}
console.log(`${n} files, ${(before / 1e6).toFixed(1)} MB -> ${(after / 1e6).toFixed(1)} MB${apply ? '' : ' (dry run, add --apply)'}`);
