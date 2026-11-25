import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';

// index.html loads only the Material Symbols listed in icon_names. A name missing from that list
// renders as its plain text (e.g. "MOVIE") instead of the icon, so every name used in src/ must be listed.
const root = path.resolve(__dirname, '../..');
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const loaded = new Set(html.match(/icon_names=([a-z_,]+)/)[1].split(','));

const files = (dir) =>
  fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) return files(p);
    return /\.(jsx?|mjs)$/.test(e.name) && !e.name.includes('.test.') ? [p] : [];
  });

const used = new Set();
for (const file of files(path.join(root, 'src'))) {
  const src = fs.readFileSync(file, 'utf8');
  // icon: 'name' in data and tab lists
  for (const m of src.matchAll(/\bicon(?:Name)?:\s*'([a-z_]+)'/g)) used.add(m[1]);
  // <span className="icon" ...>name</span> written directly in a component
  for (const m of src.matchAll(/className="icon"[^>]*>\s*([a-z_]+)\s*</g)) used.add(m[1]);
  // <ImagePlaceholder icon="name" ...>
  for (const m of src.matchAll(/\bicon="([a-z_]+)"/g)) used.add(m[1]);
}

describe('icon font subset', () => {
  it('finds icon names to check', () => {
    expect(used.size).toBeGreaterThan(10);
  });

  it.each([...used].sort())('loads the "%s" icon', (name) => {
    expect(loaded.has(name)).toBe(true);
  });

  it('keeps icon_names sorted A–Z', () => {
    const names = html.match(/icon_names=([a-z_,]+)/)[1].split(',');
    expect(names).toEqual([...names].sort());
  });
});
