import { createHash } from 'node:crypto';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import react from '@vitejs/plugin-react';
import { defineConfig, type Plugin } from 'vite';

const PUBLIC_DIR = join(import.meta.dirname, 'public');

function filesIn(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    return statSync(path).isDirectory() ? filesIn(path) : [path];
  });
}

/**
 * Emits sw.js with the list of every built and public file to cache, and a
 * version that changes whenever any of them does (PLAN.md §6, Phase 4).
 */
function serviceWorker(): Plugin {
  return {
    name: 'zwds-service-worker',
    apply: 'build',
    generateBundle(_options, bundle) {
      const hash = createHash('sha256');
      const built = Object.values(bundle)
        .map((f) => {
          hash.update(f.fileName);
          hash.update(f.type === 'chunk' ? f.code : f.source);
          return f.fileName;
        })
        .filter((name) => !name.endsWith('.map'));
      const publicFiles = filesIn(PUBLIC_DIR).map((path) => {
        const name = relative(PUBLIC_DIR, path).split('\\').join('/');
        hash.update(name);
        hash.update(readFileSync(path));
        return name;
      });
      // './' and './index.html' are the same page; both are cached so the shell is
      // available offline from the first visit on.
      const precache = [
        ...new Set([
          './',
          './index.html',
          ...[...built, ...publicFiles].sort().map((n) => `./${n}`),
        ]),
      ];
      const source = readFileSync(join(import.meta.dirname, 'sw', 'sw.js'), 'utf8')
        .replace('__PRECACHE__;', `${JSON.stringify(precache, null, 2)};`)
        .replace('${__VERSION__}', hash.digest('hex').slice(0, 12));
      this.emitFile({ type: 'asset', fileName: 'sw.js', source });
    },
  };
}

export default defineConfig({
  // GitHub Pages serves the app under /fortune-telling/; the deploy job sets
  // BASE_PATH. Everything else (development, tests) uses the site root.
  base: process.env.BASE_PATH ?? '/',
  plugins: [react(), serviceWorker()],
  build: {
    rolldownOptions: {
      output: {
        // Libraries change rarely; keeping them apart means an app update does not
        // make returning visitors download them again.
        codeSplitting: {
          groups: [
            { name: 'react', test: /node_modules[\\/](react|react-dom|scheduler)[\\/]/ },
            { name: 'calendar', test: /node_modules[\\/]lunar-typescript[\\/]/ },
          ],
        },
      },
    },
  },
});
