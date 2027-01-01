import { createHash } from 'node:crypto';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { defineConfig, type Plugin } from 'vite';

/**
 * Publishes the app as one HTML file, so "Download app" and the offline copy are always complete,
 * and stamps the service worker with a hash of everything published.
 */
function singleFile(): Plugin {
  return {
    name: 'single-file',
    enforce: 'post',
    generateBundle(_, bundle) {
      const page = bundle['index.html'];
      const worker = bundle['sw.js'];
      if (page?.type !== 'asset' || worker?.type !== 'chunk') this.error('index.html or sw.js is missing');
      let html = String(page.source);
      const inline = (tag: RegExp, content: string) => {
        if (!tag.test(html)) this.error(`No tag in index.html matches ${tag}`);
        html = html.replace(tag, () => content);
      };
      for (const file of Object.values(bundle)) {
        if (file === page || file === worker) continue;
        const name = file.fileName.replaceAll('.', '\\.');
        if (file.type === 'chunk') {
          const code = file.code.replace(/<\/script/gi, '<\\/script');
          inline(new RegExp(`<script[^>]*${name}[^>]*></script>`), `<script type="module">\n${code}</script>`);
        } else if (name.endsWith('css')) {
          inline(new RegExp(`<link[^>]*${name}[^>]*>`), `<style>\n${file.source}</style>`);
        } else this.error(`${file.fileName} would not be available offline`);
        delete bundle[file.fileName];
      }
      page.source = html;

      const hash = createHash('sha256').update(html).update(worker.code);
      const files = readdirSync('public', { recursive: true, withFileTypes: true }).filter((f) => f.isFile());
      for (const path of files.map((f) => join(f.parentPath, f.name)).sort()) hash.update(readFileSync(path));
      worker.code = worker.code.replace('BUILD_HASH', hash.digest('hex').slice(0, 16));
    },
  };
}

export default defineConfig({
  base: './',
  plugins: [singleFile()],
  json: { stringify: false },
  build: {
    target: 'es2022',
    // The font goes inside the page, so it works offline.
    assetsInlineLimit: 100_000,
    // Readable output: the tests run the published file itself, and compression makes the size difference small.
    minify: false,
    cssMinify: false,
    modulePreload: { polyfill: false },
    rolldownOptions: {
      input: { index: 'index.html', sw: 'src/service-worker.ts' },
      output: { entryFileNames: (chunk) => (chunk.name === 'sw' ? 'sw.js' : 'assets/[name]-[hash].js') },
    },
  },
});
