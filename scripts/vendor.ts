import { bundle } from 'lightningcss';
import { cpSync, mkdirSync, writeFileSync } from 'node:fs';

const destination = 'public/vendor/xenon-design';
mkdirSync(destination, { recursive: true });
for (const name of ['src/styles', 'src/assets', 'NOTICE.md']) {
  cpSync('node_modules/@xenonbrowser/design/' + name, destination + '/' + name.replace('src/', ''), {
    recursive: true,
  });
}

// Keep relative font and artwork URLs anchored in the package's styles directory.
const { code } = bundle({ filename: destination + '/styles/index.css', minify: true });
writeFileSync(destination + '/styles/bundle.css', code);
