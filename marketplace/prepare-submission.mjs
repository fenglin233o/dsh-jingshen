#!/usr/bin/env node
import { mkdir, writeFile, readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { parseArgs } from 'node:util';
import { checkLicenses } from '../scripts/check-licenses.mjs';
import { toolsRoot, packageFile, localizedDisplay, jsonFile, requireValue, githubRepository, directoryPath } from './lib.mjs';

try {
  const { values } = parseArgs({ options: {
    config: { type: 'string', default: resolve(toolsRoot, 'submission.config.json') },
    output: { type: 'string', default: resolve(toolsRoot, 'out/submission') },
  }, strict: true });
  checkLicenses({ forPublication: true });
  const config = await jsonFile(values.config);
  requireValue(config.repository && config.branch, 'Fill repository and branch in submission.config.json with the actual public project; no files were generated.');
  const repo = githubRepository(config.repository);
  const path = directoryPath(config.packagePath ?? '');
  requireValue(typeof config.branch === 'string' && config.branch.trim() === config.branch && config.branch.length > 0, 'Set the actual default branch.');
  const manifest = await jsonFile(packageFile('package.json'));
  requireValue(manifest.name !== 'dsh-spirit', 'Resolve the public package-name collision before preparing a submission.');
  if (config.commit) requireValue(/^[0-9a-f]{40}$/.test(config.commit), 'commit must be a full lowercase SHA.');
  if (config.releaseTarball) {
    const tarball = new URL(config.releaseTarball);
    requireValue(tarball.origin === 'https://github.com' && !tarball.search && !tarball.hash && !tarball.username && !tarball.password
      && tarball.pathname.startsWith(`/${repo.owner}/${repo.repo}/releases/download/`) && tarball.pathname.endsWith('.tgz'),
    'releaseTarball must be a version-pinned HTTPS .tgz asset under this GitHub repository.');
  }
  const displayName = `${repo.owner}/${repo.repo}${path ? `#${manifest.name.split('/').at(-1)}` : ''}`;
  const url = path ? `${repo.url}/tree/${encodeURIComponent(config.branch)}/${path}` : repo.url;
  const filename = `${repo.owner}__${repo.repo}${path ? `--${path.replaceAll('/', '-')}` : ''}.yml`;
  const { description } = await localizedDisplay(manifest, path => readFile(packageFile(path)));
  const { en, zh } = description;
  requireValue(en && zh && !/draft|草案/i.test(en + zh), 'Supply both approved policy descriptions.');
  // Keep the catalog's security concern visible for a fresh maintainer review.
  const catalogEn = en + ' Earlier versions were flagged for missing HTTP access checks. Review host authentication before deployment.';
  const catalogZh = zh + ' 旧版曾因 HTTP 准入检查被警示。部署前请核实宿主认证。';
  const yaml = [`url: ${JSON.stringify(url)}`, `name: ${JSON.stringify(displayName)}`, 'category: agi', 'description:',
    `  en: ${JSON.stringify(catalogEn)}`, `  zh: ${JSON.stringify(catalogZh)}`,
    ...(config.releaseTarball ? [`tarball: ${JSON.stringify(config.releaseTarball)}`] : []), ''].join('\n');
  await mkdir(values.output, { recursive: true });
  await writeFile(resolve(values.output, filename), yaml);
  const source = config.releaseTarball ? `Prebuilt release artifact: ${config.releaseTarball}` : `Package: ${manifest.name}@${manifest.version}`;
  await writeFile(resolve(values.output, 'awesome-pr.md'), `Updates the existing listing for 精神 (dsh-jingshen). Please review the custom source-available license, legacy rights and restrictions in LICENSE and NOTICE. The current catalog warning concerns HTTP authentication. Please recheck the target version before accepting the proposed wording. Do not send protected code to Claude for review.\n\nThis PR updates only data/plugins/${filename}.\n\n${url}\n\n${source}\n`);
  const gitLine = config.commit ? `固定提交：${config.commit}\n包目录：${path || '仓库根目录'}\n` : '';
  await writeFile(resolve(values.output, 'open-market-issue.md'), `### 插件地址 / Plugin link

${url}

包：${manifest.name}@${manifest.version}
${gitLine}
### 简短说明 / Summary

${zh}

${en}

### 补充信息 / Additional details

- Harness ${manifest.engines.dsh}，Node.js ${manifest.engines.node}。
- ${manifest.license}。自定义源码公开许可，非 OSI 开源。请先确认收录、审查、镜像和分发方式符合许可。请勿将受保护代码交给 Claude 审查。
- 旧版曾有 HTTP 准入警示，请复核本版本的宿主身份验证、设备撤权及部署条件。
- 见包内 LICENSE、NOTICE、docs/LICENSING.md 及对应版本的验收记录。

开放插件市场需要已发布的 npm 包或含构建产物的固定公开提交。此文件为未发送的本地草稿。
`);
  console.log(JSON.stringify({ output: resolve(values.output), awesomeEntry: `data/plugins/${filename}`,
    targets: ['https://github.com/awesome-dsh-plugin/awesome-dsh-plugin', 'https://github.com/polang233/dsh-plugin-index/issues/new?template=plugin-add.yml'],
    publicSourceVerified: false, sent: false }, null, 2));
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
