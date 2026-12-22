import { copyFile, mkdir, access } from 'node:fs/promises';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = process.env.FALLOUT76_DIR || fileURLToPath(new URL('../fallout-76-character-planner/', import.meta.url));
const dest = new URL('./tools/fallout76/', import.meta.url);
const files = ['index.html','mark.svg','app.js','model.js','effects.js','catalog.js','style.css'];
await access(resolve(root, 'LICENSE'));
for (const name of files) await access(resolve(root, 'web', name));
await mkdir(dest, {recursive:true});
for (const name of files) await copyFile(resolve(root, 'web', name), new URL(name, dest));
await copyFile(resolve(root, 'LICENSE'), new URL('LICENSE', dest));
