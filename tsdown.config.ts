import { readFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { defineConfig } from 'tsdown'
const packageName = String(JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf8')).name)
const raw = { name: 'raw', resolveId: (source: string, importer?: string) => source.endsWith('?raw') && importer ? resolve(dirname(importer), source) : undefined,
  load: (id: string) => id.endsWith('?raw') ? { code: `export default ${JSON.stringify(readFileSync(id.slice(0, -4), 'utf8'))}`, moduleType: 'js' as const } : undefined }
export default defineConfig([
  { entry: { index: 'src/index.ts' }, outDir: 'lib', format: 'esm', fixedExtension: false, platform: 'node', target: 'es2024', minify: true, dts: true,
    clean: true, deps: { neverBundle: [/^@deepseek-ai\//, 'zod', 'proper-lockfile'] } },
  { entry: { 'history-worker': 'src/history-worker.ts' }, outDir: 'lib', format: 'esm', fixedExtension: false, platform: 'node',
    target: 'es2024', minify: true, dts: false, clean: false, deps: { neverBundle: ['zod'] } },
  { entry: { client: 'src/client.tsx' }, outDir: 'lib', format: 'cjs', platform: 'neutral', inputOptions: { platform: 'browser' }, minify: true, dts: false, clean: false, plugins: [raw],
    deps: { neverBundle: ['react', 'react/jsx-runtime', 'react-dom'] },
    outputOptions: { entryFileNames: 'client.js', banner: `window.__ModuleLoader__.load({ id: ${JSON.stringify(packageName)}, factory: (require) => {`,
      footer: 'return module.exports; } });', intro: 'var module = { exports: {} }; var exports = module.exports;' } },
])
