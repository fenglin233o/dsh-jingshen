// The normal JS build verifies the committed artifact without requiring rustup.
// Changing the Rust source requires an explicit rebuild, also checked offline.
import { spawnSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { readFileSync, writeFileSync, mkdtempSync, unlinkSync, rmdirSync } from 'node:fs'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { fileURLToPath } from 'node:url'
import assert from 'node:assert/strict'

const cwd = fileURLToPath(new URL('../kernel/', import.meta.url))
const sha = bytes => createHash('sha256').update(bytes).digest('hex')
const source = readFileSync(join(cwd, 'names.rs'))
const output = join(cwd, 'names.wasm'), manifest = join(cwd, 'build.json')
const compiler = '1.101.0', target = 'wasm32-unknown-unknown'
const args = ['names.rs', '--edition=2024', '--target', target, '--crate-type=cdylib',
  '-Copt-level=3', '-Cpanic=abort', '-Cstrip=symbols', '-Clto=fat', '-Ccodegen-units=1', '-Clink-arg=--max-memory=134217728']
function run(args) {
  const result = spawnSync('rustc', args, { cwd, encoding: 'utf8' })
  assert.equal(result.status, 0, result.stderr || String(result.error))
  return result.stdout
}
function attest(bytes) {
  const kernel = new WebAssembly.Module(bytes)
  assert.deepEqual(WebAssembly.Module.imports(kernel), [])
  const api = new WebAssembly.Instance(kernel).exports
  for (const name of ['reserve', 'compile', 'scan', 'results']) assert.equal(typeof api[name], 'function')
  assert(api.memory instanceof WebAssembly.Memory)
  return { compiler, args, source: sha(source), wasm: sha(bytes), bytes: bytes.length }
}
if (process.argv.includes('--check') || process.argv.includes('--verify')) {
  assert.deepEqual(attest(readFileSync(output)), JSON.parse(readFileSync(manifest)), 'Kernel changed. Check the source and run npm run build:kernel.')
}
if (!process.argv.includes('--check')) {
  assert.equal(run(['--version']).split(' ')[1], compiler, 'Use rustc ' + compiler + ' with target ' + target)
  const temp = mkdtempSync(join(tmpdir(), 'jingshen-build-'))
  const artifact = join(temp, 'names.wasm')
  try {
    run([...args, '-o', artifact])
    const bytes = readFileSync(artifact), info = attest(bytes)
    if (process.argv.includes('--verify')) assert.equal(info.wasm, sha(readFileSync(output)))
    else {
      writeFileSync(output, bytes)
      writeFileSync(manifest, JSON.stringify(info, null, 2) + '\n')
    }
    console.log(info)
  } finally {
    try { unlinkSync(artifact) } catch {}
    rmdirSync(temp)
  }
}
