// Offline checks shared by source, archive and marketplace validation.
// Status markers describe a document. They cannot prove rights or approval.
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { join, relative, resolve, sep } from 'node:path'
import { parseArgs } from 'node:util'

const root = resolve(import.meta.dirname, '..')
const read = file => readFileSync(join(root, file))
const json = file => JSON.parse(read(file))
const legacy = '6d66f91815b720e18cfb2b3552043a0359236aec9a1a6917787900546f6ce550'
const notices = {
  'LICENSES/MIT-legacy.txt': legacy,
  'upstream/LICENSE': legacy,
  'LICENSES/Harness-MIT.txt': 'ebb4f09972aee8608be255debaf78451a68e95c290f55c240dec2ecfa16ea6be',
  'LICENSES/Rust-Apache-2.0.txt': '62c7a1e35f56406896d7aa7ca52d0cc0d272ac022b5d2796e7d6905db8a3636a',
  'LICENSES/Rust-MIT.txt': 'b71bd43a069ca0641a9ecfe585ca7b3c53b5cc1608f8b68321168698e28b5ea1',
  'LICENSES/Rust-compiler-builtins.txt': 'ab6eec6caf0fa5775e411c7a8bc6a45c4ef2956b0980b157ab74fc5cd62a928b',
  'LICENSES/Rust-libm.txt': '3823dda7cf046602f4b4e77ec8e227863dc4736037cc85bb33d9f19febe16bb7',
  'LICENSES/Rust-Unicode-3.0.txt': 'f5062c9a188d81dfe66b56db4182dcf9e4b17c0d9b0d311a8e20b3a1b075c443',
  'LICENSES/Rust-wasm-dependencies.txt': 'a968569f4e5ae9a005dcc146c2a6cceab820052fdd5663a5fa2c78ba2be2cf40',
  'media/voice/vad/LICENSE': '7248ba5228172e152b8004ad624232444d3d3f591080a99cdbd2bf0d4383365c',
  'media/voice/vad/LICENSE-libfvad': '78b16d4e803975e0c5d826339c607d0676192a40e2c510c10b2cb4ab4cde416a',
  'media/voice/vad/NOTICE': '4307dd3bf21ab821241f3a0974b58ac98a4f2f52bf6d79d8bbd9c931846fac17',
  'media/voice/vad/PATENTS': '01462e2068d1a04c2274f3389773014c14ed9bc3446b28303543bd3e3c064145',
  'media/voice/vad/fvad.js': '418edaf7ac18a92a59586a339a7aadcbca67718f64029d8ea739f2b6cc007539',
  'media/voice/vad/fvad.wasm': 'f81d42b107a2198a3aa0f8ae4f27a8b7a2cc4218896adae5ff82012178eff727',
}
export const licenseFiles = [
  'LICENSE', 'NOTICE', 'docs/LICENSING.md', 'upstream/PROVENANCE.json', ...Object.keys(notices),
]

export function checkLicenses({ forPublication = false } = {}) {
  const pkg = json('package.json')
  assert.equal(pkg.license, 'SEE LICENSE IN LICENSE', 'Root manifest must point to the custom license')
  if (existsSync(join(root, 'package-lock.json'))) {
    assert.equal(json('package-lock.json').packages[''].license, pkg.license, 'Lockfile license differs')
  }
  const terms = read('LICENSE').toString().replaceAll('\r\n', '\n')
  const marker = key => {
    const lines = terms.split('\n').filter(line => line.startsWith(key + ':'))
    assert.equal(lines.length, 1, 'Missing or ambiguous ' + key)
    return lines[0].slice(key.length + 1).trim()
  }
  const status = marker('Policy-Status'), date = marker('Policy-Date')
  assert.equal(terms.includes('精神非商业源码许可 1.0') &&
    terms.includes('Jingshen Noncommercial Source License 1.0'), true, 'Unexpected policy title')
  const prose = terms.replace(/\s+/g, ' ')
  for (const phrase of ['授予自然人及组织', '学校的非商业教学和研究', '收费交付', '以非营利、',
    '不得让 Claude 运行', '向 Claude 提供受保护代码供其读取', '不得将其用于',
    'grants individuals and organizations', 'genuinely noncommercial purposes', 'paid delivery',
    'a nonprofit, educational or charitable label remains prohibited',
    'must not have Claude run', 'must not provide covered code to Claude', 'not use that code to train']) {
    assert(prose.includes(phrase), 'Review changed license scope: ' + phrase)
  }
  assert(pkg.description.includes('个人及组织') && pkg.description.includes('禁止商用'), 'Review package policy summary')
  for (const name of ['README.md', 'NOTICE', 'docs/LICENSING.md', 'marketplace/release-notes.md']) {
    const text = read(name).toString()
    assert(text.includes('精神非商业源码许可 1.0') && /(?:自然人|个人)[及和]组织/.test(text)
      && text.includes('收费交付') && text.includes('Claude'), 'Review scope in ' + name)
  }
  for (const [lang, phrase] of [['zh', '个人及组织'], ['en', 'individuals and organizations']]) {
    const summary = json('marketplace/locale/' + lang + '.json').meta.description
    assert(summary.includes(phrase) && summary.includes('Claude'), 'Review marketplace summary in ' + lang)
  }
  if (status === 'DRAFT') {
    assert.equal(date, 'NONE', 'A draft has no effective date')
    assert(!forPublication, 'DRAFT license. Publication materials are disabled pending review.')
  } else {
    assert.equal(status, 'EFFECTIVE', 'Unknown license status')
    assert.match(date, /^\d{4}-\d{2}-\d{2}$/)
    assert.equal(new Date(date).toISOString().slice(0, 10), date, 'Invalid policy date')
    if (forPublication) {
      assert(Date.parse(date) <= Date.now(), 'License date is still in the future')
    }
    const notice = read('NOTICE').toString()
    assert(notice.includes(date) && !notice.includes('DRAFT'), 'Check NOTICE effective date and status')
    assert(!/审核稿|Draft for review|activate this draft/.test(terms), 'Draft notice remains')
    const descriptions = [pkg.description, ...['en', 'zh'].map(lang => json('marketplace/locale/' + lang + '.json').meta.description)]
    for (const text of descriptions) assert(!/草案|draft/i.test(text), 'Draft package description remains')
  }
  for (const path of licenseFiles) {
    const bytes = read(path)
    assert(bytes.length > 0, 'Empty ' + path)
    if (notices[path]) {
      const content = path.endsWith('.wasm') ? bytes : bytes.toString().replaceAll('\r\n', '\n')
      assert.equal(createHash('sha256').update(content).digest('hex'), notices[path], 'Review changed ' + path)
    }
  }
  assert.equal(json('upstream/PROVENANCE.json').commit, '8c32a9dc5d72c033816c6a8110b37f40cf94fba4')
  assert.equal(json('kernel/build.json').compiler, '1.101.0', 'Review notices for the new Rust toolchain')
  return { status, date, manifest: pkg.license, files: licenseFiles.length }
}

// Report lock entries, including optional packages for platforms other than this one.
// --installed also verifies the actual versions and license fields after npm ci.
function dependencies(prefix, installed) {
  const lock = prefix + 'package-lock.json'
  if (!installed && !existsSync(join(root, lock))) return { checked: false, reason: 'lockfile not present' }
  const { packages } = json(lock)
  const locked = {}, present = {}
  for (const [path, record] of Object.entries(packages)) {
    if (!path) continue
    assert(typeof record.license === 'string' && record.license, 'Review missing license for ' + path)
    locked[record.license] = (locked[record.license] ?? 0) + 1
    if (!installed) continue
    const manifest = prefix + path + '/package.json'
    if (record.optional && !existsSync(join(root, manifest))) continue
    const actual = json(manifest)
    assert.equal(actual.version, record.version, 'Installed version differs for ' + path)
    assert.equal(actual.license, record.license, 'Installed license differs for ' + path)
    present[record.license] = (present[record.license] ?? 0) + 1
  }
  return { locked, ...(installed && { present }) }
}

// Read only fixed members. No extraction, network call or lifecycle hook.
function checkArchive(archive) {
  const files = [...licenseFiles, 'kernel/build.json', 'kernel/names.rs', 'kernel/names.wasm',
    'README.md', 'marketplace/README.md', 'marketplace/release-notes.md',
    'marketplace/locale/en.json', 'marketplace/locale/zh.json', 'scripts/check-licenses.mjs']
  for (const path of [...files, 'package.json']) {
    const result = spawnSync('tar', ['-xOzf', resolve(archive), 'package/' + path], { timeout: 30000 })
    assert.equal(result.status, 0, 'Check tar availability and archive member ' + path)
    if (path === 'package.json') {
      const pkg = JSON.parse(result.stdout)
      const local = json(path)
      for (const key of ['name', 'version', 'license', 'description']) assert.equal(pkg[key], local[key], 'Archive differs in ' + key)
    } else assert(result.stdout.equals(read(path)), 'Archive differs in ' + path)
  }
  return { matchingFiles: files.length, manifestChecked: true }
}

// Optional independent comparison with a GitHub recursive Git tree response.
// Use the upstream paths for lookup only, never as input file paths.
function checkUpstream(treeFile) {
  const tree = JSON.parse(readFileSync(treeFile))
  const provenance = json('upstream/PROVENANCE.json')
  assert.equal(tree.sha, provenance.commit, 'Wrong upstream snapshot')
  assert.equal(tree.truncated, false, 'Incomplete upstream tree')
  const blobs = new Map(tree.tree.filter(item => item.type === 'blob').map(item => [item.path, item.sha]))
  const dir = join(root, 'upstream')
  const paths = readdirSync(dir, { recursive: true, withFileTypes: true })
    .filter(item => item.isFile())
    .map(item => relative(dir, join(item.parentPath, item.name)).split(sep).join('/'))
    .filter(path => path !== 'PROVENANCE.json')
  assert.deepEqual(paths.filter(path => path.startsWith('src/')).sort(), [...provenance.files].sort())
  const changes = []
  for (const path of paths) {
    assert(blobs.has(path), 'No upstream source for ' + path)
    const bytes = Buffer.from(read('upstream/' + path).toString().replaceAll('\r\n', '\n'))
    const oid = createHash('sha1').update('blob ' + bytes.length + '\0').update(bytes).digest('hex')
    if (blobs.get(path) !== oid) changes.push(path)
  }
  assert.deepEqual(changes.sort(), Object.keys(provenance.changes).sort(), 'Undocumented or obsolete upstream changes')
  return { commit: tree.sha, unchanged: paths.length - changes.length, changes }
}

if (import.meta.main) {
  try {
    const { values } = parseArgs({ options: {
      publication: { type: 'boolean' }, archive: { type: 'string' }, installed: { type: 'boolean' }, 'upstream-tree': { type: 'string' },
    } })
    console.log(JSON.stringify({
      policy: checkLicenses({ forPublication: values.publication }),
      package: dependencies('', values.installed),
      marketplace: dependencies('marketplace/', values.installed),
      ...(values.archive && { archive: checkArchive(values.archive) }),
      ...(values['upstream-tree'] && { upstream: checkUpstream(values['upstream-tree']) }),
    }, null, 2))
  } catch (error) {
    console.error(error.message)
    process.exitCode = 1
  }
}
