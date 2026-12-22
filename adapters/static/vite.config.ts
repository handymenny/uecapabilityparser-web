import { staticAdapter } from '@builder.io/qwik-city/adapters/static/vite';
import { extendConfig } from '@builder.io/qwik-city/vite';
import baseConfig from '../../vite.config';
import { loadEnv, type Plugin } from 'vite';
import { readdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

const OUT_DIR = 'dist';

/**
 * Since 1.15.0 Qwik City client-side navigation again replaces the target URL
 * with the href of the prerendered q-data.json, which has no query string, so
 * links like /view/?id=42 lose the id. An empty href resolves to the target URL
 * itself, so the query string is kept.
 * See https://github.com/QwikDev/qwik/issues/6753
 */
function keepQueryOnNavigation(): Plugin {
  return {
    name: 'keep-query-on-navigation',
    closeBundle: {
      // Run after the static adapter has generated the pages
      sequential: true,
      order: 'post',
      async handler() {
        const files = await readdir(OUT_DIR, { recursive: true });
        const dataFiles = files.filter((f) => f.endsWith('q-data.json'));
        if (dataFiles.length === 0) {
          throw new Error(`No q-data.json found in ${OUT_DIR}`);
        }

        for (const file of dataFiles) {
          const path = join(OUT_DIR, file);
          const data = JSON.parse(await readFile(path, 'utf8'));
          // Qwik serializes references as base 36 indexes of _objs
          const root = data._objs?.[parseInt(data._entry, 36)];
          const hrefIndex = parseInt(root?.href, 36);
          // view/q-data.json -> /view/
          const pathname =
            '/' + file.replaceAll('\\', '/').slice(0, -'q-data.json'.length);
          // Fail the build if a Qwik upgrade changes the format
          if (data._objs?.[hrefIndex] !== pathname) {
            throw new Error(`Unexpected q-data.json format in ${path}`);
          }
          data._objs[hrefIndex] = '';
          await writeFile(path, JSON.stringify(data));
        }
      },
    },
  };
}

export default extendConfig(baseConfig, ({mode}) => {
  const env = loadEnv(mode, process.cwd(), "");
  return {
    build: {
      ssr: true,
      rollupOptions: {
        input: ['@qwik-city-plan'],
      },
    },
    plugins: [
      staticAdapter({
        origin: env.PUBLIC_ORIGIN_URL,
      }),
      keepQueryOnNavigation(),
    ],
  };
});
