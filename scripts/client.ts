import { build } from 'vite';

// A single entry keeps the interactive preview independent of the hosted catalog.
export async function buildClient(watch = false) {
  const output = await build({
    configFile: false,
    envDir: false,
    publicDir: false,
    define: { 'process.env.NODE_ENV': JSON.stringify('production') },
    build: {
      watch: watch ? {} : null,
      outDir: 'dist/client',
      cssCodeSplit: false,
      modulePreload: false,
      rolldownOptions: {
        input: 'src/client/browse.js',
        output: { entryFileNames: 'browse.js', assetFileNames: '[name][extname]' },
      },
    },
  });
  if ('on' in output) {
    // Wait for Vite's first write before letting the demo serve the app.
    await new Promise<void>((resolve, reject) => {
      output.on('event', (event) => {
        if (event.code === 'END') resolve();
        if (event.code === 'ERROR') reject(event.error);
      });
    });
  }
}
if (import.meta.main) await buildClient();
