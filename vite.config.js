import {createHash} from 'node:crypto';
import {readdirSync, readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {defineConfig} from 'vite';
import {svelte} from '@sveltejs/vite-plugin-svelte';

/* Writes dist/sw.js with the list of files to keep offline, and a version that changes when any of them does. */
function offline() {
  return {
    name: 'offline',
    apply: 'build',
    enforce: 'post',
    generateBundle(options, bundle) {
      const hash = createHash('sha256');
      const files = [];
      for (const [name, out] of Object.entries(bundle)) {
        files.push(name);
        hash.update(name).update(out.type === 'chunk' ? out.code : out.source);
      }
      for (const name of readdirSync('public')) {
        files.push(name);
        hash.update(name).update(readFileSync('public/' + name));
      }
      const source = readFileSync('src/sw.js', 'utf8');
      hash.update(source);
      this.emitFile({type: 'asset', fileName: 'sw.js', source: source
        .replace("'__VERSION__'", JSON.stringify(hash.digest('hex').slice(0, 12)))
        .replace('__FILES__', JSON.stringify(files.sort().map(f => './' + f)))});
    }
  };
}

export default defineConfig(({mode}) => ({
  plugins: [svelte(), offline()],
  /* "fake" is for the sync tests only: a stand-in for Firebase, built apart from the real site */
  resolve: mode === 'fake' ? {alias: [{find: /^\.\/firebase\.js$/, replacement: fileURLToPath(new URL('tests/fake-firebase.js', import.meta.url))}]} : {},
  /* relative paths, so the build works under /little-virtual-library/ on GitHub Pages */
  base: './',
  /* keep the stylesheet as written: minifiers can drop or merge vendor prefixes */
  build: {cssMinify: false, outDir: mode === 'fake' ? 'dist-fake' : 'dist'}
}));
