#!/usr/bin/env node
import { readFile } from 'node:fs/promises';
import { spawnSync } from 'node:child_process';
import { parseArgs } from 'node:util';
import { parseMarketIndex } from '@deepseek-ai/dsh-plugin-market-index';
import { checkLicenses, licenseFiles } from '../scripts/check-licenses.mjs';
import { packageRoot, packageFile, jsonFile, registry, localizedDisplay, entryFor, indexFor } from './lib.mjs';

const { values } = parseArgs({ options: { online: { type: 'boolean', default: false } }, strict: true });
const errors = [];
const warnings = [];
const check = (condition, message) => { if (!condition) errors.push(message); };
try {
  const manifest = await jsonFile(packageFile('package.json'));
  const license = checkLicenses();
  if (license.status === 'DRAFT') warnings.push('Draft license. This checks package contents and index syntax only. No public distribution approved.');
  check(manifest.private !== true, 'personal/package.json must not be private.');
  check(manifest.name !== 'dsh-spirit', 'The public npm name dsh-spirit belongs to another project. Choose the actual publishing name first.');
  check(manifest.engines?.dsh === '0.4.0-rc.2', 'This release targets Harness 0.4.0-rc.2.');
  for (const [name, version] of Object.entries({ ...manifest.peerDependencies, ...manifest.devDependencies })) {
    if (name.startsWith('@deepseek-ai/dsh-')) check(version === manifest.engines.dsh, name + ' must match the target Harness release.');
  }
  const parser = JSON.parse(await readFile(new URL(import.meta.resolve('@deepseek-ai/dsh-plugin-market-index/package.json')), 'utf8'));
  check(parser.version === manifest.engines?.dsh, 'Use the corresponding Harness market parser.');
  check(manifest.engines?.node === '^24.22.3 || >=26.13.1', 'Expected the tested Node.js ^24.22.3 || >=26.13.1 requirement.');
  check(Array.isArray(manifest.keywords) && manifest.keywords.includes('dsh-plugin'), 'Add search keywords, including dsh-plugin.');
  check(!!manifest.repository, 'A real public source repository is required for the planned community submissions.');
  if (!manifest.author) warnings.push('No public author name is set; omit the field until the owner chooses it.');
  if (!manifest.homepage) warnings.push('No homepage is set.');
  if (manifest.publishConfig?.access !== 'public') warnings.push('Set publishConfig.access=public before a scoped npm release.');
  const patchPaths = manifest.dsh?.bundle?.patch;
  const patches = Array.isArray(patchPaths) ? patchPaths : [patchPaths];
  check(patches.length > 0 && patches.every(path => typeof path === 'string'), 'dsh.bundle.patch must name its packaged patch file(s).');
  const patchText = (await Promise.all(patches.filter(path => typeof path === 'string').map(path => readFile(packageFile(path), 'utf8')))).join('\n');
  const quotedName = manifest.name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  check(new RegExp(`name:\\s*["']?${quotedName}["']?\\s*(?:$|#)`, 'm').test(patchText), 'Bundle host plugin name must resolve the final package name. Preserve logical preset IDs separately.');
  const client = await readFile(packageFile('lib/client.js'), 'utf8');
  const moduleId = /__ModuleLoader__\.load\(\{\s*id:\s*(["'`])([^"'`]+)\1/.exec(client)?.[2];
  check(moduleId === manifest.name, 'Built client ModuleLoader id must match the final package name; update tsdown.config.ts and rebuild.');
  const buildConfig = await readFile(packageFile('tsdown.config.ts'), 'utf8');
  check(manifest.name === 'dsh-spirit' || !buildConfig.includes('id: "dsh-spirit"'), 'tsdown.config.ts still hardcodes the previous client package identity.');
  const paths = await readFile(packageFile('upstream/src/infra/paths.ts'), 'utf8');
  check(manifest.name === 'dsh-spirit' || !/name\s*===\s*['"]dsh-spirit['"]/.test(paths) || paths.includes(manifest.name), 'Upstream asset-root detection still recognizes only dsh-spirit; adapt it to the final package identity.');
  const lock = await jsonFile(packageFile('package-lock.json'));
  check(lock.name === manifest.name && lock.packages?.['']?.name === manifest.name, 'package-lock.json must use the final package name.');
  check(lock.version === manifest.version && lock.packages?.['']?.version === manifest.version, 'package-lock.json must match the package version.');
  for (const lang of ['en', 'zh']) {
    check(typeof manifest.exports?.[`./locale/${lang}.json`] === 'string', `Export ./locale/${lang}.json so reference generators can read the title and description.`);
  }
  const pack = spawnSync(process.platform === 'win32' ? 'npm.cmd' : 'npm', ['pack', '--dry-run', '--json', '--ignore-scripts'], {
    cwd: packageRoot, encoding: 'utf8', timeout: 60000, shell: process.platform === 'win32',
    env: { ...process.env, npm_config_update_notifier: 'false' },
  });
  check(pack.status === 0, 'npm pack --dry-run --json --ignore-scripts failed.');
  let packSummary;
  if (pack.status === 0) {
    const output = JSON.parse(pack.stdout);
    const packed = Array.isArray(output) ? output[0] : output[manifest.name];
    if (packed?.name !== manifest.name || packed.version !== manifest.version || !Array.isArray(packed.files)) {
      throw new Error('Unexpected npm pack result for the requested package and version.');
    }
    const names = new Set(packed.files.map(file => file.path));
    packSummary = { name: packed.name, version: packed.version, files: names.size, unpackedSize: packed.unpackedSize };
    const required = ['lib/index.js', 'lib/client.js', 'lib/history-worker.js', 'README.md', 'scripts/run.mjs', 'scripts/spirit-recover.mjs', 'scripts/evolve.mjs', 'scripts/state-schema.mjs', 'src/vision-model.ts', 'src/recollection.ts', 'src/practice.ts', 'docs/MEMORY.md', 'docs/verification.json', 'docs/EVOLUTION.md', ...patches.filter(path => typeof path === 'string').map(path => path.replace(/^\.\//, ''))];
    required.push('src/cloud-audio.ts', 'src/media-route.ts', 'src/breeze-voice.ts',
      'src/history-worker.ts', 'src/model-policy.ts', 'src/projection.ts', 'scripts/check-licenses.mjs', 'scripts/build-kernel.mjs', 'tests/platform-install.mjs', 'kernel/names.rs', 'kernel/names.wasm', 'kernel/build.json',
      ...licenseFiles);
    for (const name of names) {
      check(!/(?:^|\/)(?:local-speech|character-voice|voice\/local|node_modules)(?:\/|$)|\.(?:onnx|tflite|gguf|safetensors|data|mp3|wav)$/i.test(name),
        'Unexpected local model, voice recording or inference dependency: ' + name);
    }
    check(!Object.keys({ ...manifest.dependencies, ...manifest.devDependencies }).some(name => /onnx|mediapipe/.test(name)), 'Local inference dependency');
    for (const lang of ['en', 'zh']) {
      const path = manifest.exports?.[`./locale/${lang}.json`];
      if (typeof path === 'string') required.push(path.replace(/^\.\//, ''));
    }
    for (const path of required) check(names.has(path), `Missing from npm package: ${path}`);
    for (const name of names) {
      check(!/(^|\/)(?:AGENTS\.md|vision-worker\.ts|vision-assets|.*\.tflite|.*session.*\.jsonl(?:\.zstd)?)$/.test(name), 'Unexpected source or private file: ' + name);
      check(!/(^|\/)(\.env(?:\..*)?|\.npmrc|id_rsa|id_ed25519|personal\.sqlite(?:-.*)?|credentials?\.json)$/.test(name), `Unexpected local state or credential file in package: ${name}`);
    }
  }
  const display = await localizedDisplay(manifest, path => readFile(packageFile(path)));
  check(display.title.en === '精神' && display.title.zh === '精神', 'Both marketplace locales must use the name 精神.');
  for (const lang of ['zh', 'en']) {
    const description = display.description?.[lang] ?? '';
    check(description.includes('Claude') && /非商业|noncommercial/i.test(description), 'Missing policy summary in ' + lang);
    check((lang === 'en' ? /individuals and organizations/i : /个人及组织/).test(description), 'Missing noncommercial users in ' + lang);
    check(/草案|draft/i.test(description) === (license.status === 'DRAFT'), 'License status mismatch in ' + lang);
  }
  // In-memory schema check only: timestamp zero is never written as a release index.
  const index = parseMarketIndex(indexFor(entryFor(manifest, display, {
    version: manifest.version, publishTimestamp: 0,
    source: { type: 'npm', registry }, engines: { dsh: manifest.engines?.dsh },
  })), 'https://validation.invalid/index.json');
  for (const lang of ['zh', 'en']) {
    check(index.plugins[0]?.description?.[lang] === display.description[lang], 'Index dropped license summary in ' + lang);
  }
  let publicNpm;
  if (values.online) {
    const response = await fetch(`${registry}${encodeURIComponent(manifest.name)}`, { redirect: 'error', signal: AbortSignal.timeout(30000) });
    check(response.status === 200 || response.status === 404, `Registry lookup failed with HTTP ${response.status}.`);
    if (response.status === 200) {
      const packument = await response.json();
      publicNpm = { exists: true, latest: packument['dist-tags']?.latest, maintainers: packument.maintainers?.map(owner => owner.name), versionAlreadyPublished: !!packument.versions?.[manifest.version] };
      check(!publicNpm.versionAlreadyPublished, `${manifest.name}@${manifest.version} already exists and cannot be republished.`);
      warnings.push('The name already exists. This read-only check does not prove publisher ownership.');
    } else if (response.status === 404) {
      publicNpm = { exists: false };
      warnings.push('HTTP 404 is an availability observation, not a reservation or a guarantee that npm will accept the name.');
    }
  }
  console.log(JSON.stringify({ ready: errors.length === 0, scope: 'package-and-index-validation', license,
    ...(license.status === 'DRAFT' && { approvedForDistribution: false }), parser: parser.version,
    package: `${manifest.name}@${manifest.version}`, pack: packSummary, publicNpm, errors, warnings }, null, 2));
  process.exitCode = errors.length ? 1 : 0;
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
