import {defineConfig} from 'vite';
import {svelte} from '@sveltejs/vite-plugin-svelte';

export default defineConfig({
  plugins: [svelte()],
  /* relative paths, so the build works under /little-virtual-library/ on GitHub Pages */
  base: './',
  /* keep the stylesheet as written: minifiers can drop or merge vendor prefixes */
  build: {cssMinify: false}
});
