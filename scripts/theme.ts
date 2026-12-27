import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';

// Fourthwall accepts inline CSS in its header editor. Pull the design values from the same release as the catalog.
const tokens = readFileSync('public/vendor/xenon-design/styles/tokens.css', 'utf8');
const names =
  /--xn-(?:brand-[a-z0-9-]+|marketing-(?:top-cap|field|heading-gradient|heading-shadow|stars-size|footer-gradient)|font-(?:display|sans)|tracking-tighter|radius-pill|radius-md|container-max):[^;]+;/g;
const variables = tokens.slice(0, tokens.indexOf('/* theme-block:app-light:start */')).match(names)?.join('\n');
const theme = readFileSync('public/vendor/xenon-design/styles/themes.css', 'utf8');
const marketing = theme.split('theme-block:marketing-dark:start')[1]?.split('theme-block:marketing-dark:end')[0];
const accentText = marketing?.match(/--xn-color-accent-text: #[a-f0-9]{6};/)?.[0];
const value = (key: string) => tokens.match(new RegExp('--xn-brand-' + key + ':\\s*(#[a-f0-9]{6})'))?.[1];
const surface = value('indigo-900'),
  ice = value('ice');
if (!variables || !accentText || !surface || !ice) throw new Error('Missing marketing tokens');
const rgb = ice
  .slice(1)
  .match(/../g)!
  .map((v) => Number.parseInt(v, 16))
  .join(',');
const output = readFileSync('fourthwall/header.html', 'utf8')
  .replace('/* XENON_TOKENS */', variables + '\n' + accentText)
  .replace('XENON_SURFACE', surface)
  .replace('XENON_ICE_RGB', rgb);
if (output.length > 30000 || output.includes('XENON_')) throw new Error('Invalid Fourthwall header');
mkdirSync('dist', { recursive: true });
writeFileSync('dist/header.html', output);
