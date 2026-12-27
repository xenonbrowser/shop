import { cpSync, mkdirSync } from 'node:fs';

const destination = 'public/vendor/xenon-design';
mkdirSync(destination, { recursive: true });
for (const name of ['src/styles', 'src/assets', 'NOTICE.md']) {
  cpSync('node_modules/@xenonbrowser/design/' + name, destination + '/' + name.replace('src/', ''), {
    recursive: true,
  });
}
