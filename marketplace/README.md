# 精神 · 发行与市场收录

**[精神 0.5.5 · DSH RC.2 兼容版](https://github.com/fenglin233o/dsh-jingshen/releases/tag/v0.5.5-dsh-rc.2)** 适配官方 0.4.0-rc.2。使用 0.4.0-rc.1 请取[原版 v0.5.5](https://github.com/fenglin233o/dsh-jingshen/releases/tag/v0.5.5)。GitHub 公开提供源码，未发布 npm，未提交市场。见[更新说明](release-notes.md)和[验证范围](../docs/ACCEPTANCE-0.5.5.md)。

**[0.5.2](https://github.com/fenglin233o/dsh-jingshen/releases/tag/v0.5.2) 已在 GitHub 发布，未发布 npm、未提交市场、未生成公开索引。** 目标为 DeepSeek Harness `0.4.0-rc.1`。已发布的 [0.5.1](https://github.com/fenglin233o/dsh-jingshen/releases/tag/v0.5.1) 使用 `0.3.0-rc.5`。旧版本调研、收录历史和当时的命令可查[0.5.1 发行记录](https://github.com/fenglin233o/dsh-jingshen/blob/e7ec767f4117cd4af0d1bf523e69db7aebf82879/marketplace/README.md)。

## 先判断渠道能否承载新许可

[仓库许可](../LICENSE)适用于有权许可的新增表达。个人及组织真正非商业使用免费。禁止商用，包括以非营利名义经营、收费交付。禁止 Claude 驱动，禁止将受保护代码交由 Claude 读取、修改或用于训练 Claude。源码公开，非 OSI 开源。历史 MIT 权利和第三方许可保留。[权利边界与批准流程](../docs/LICENSING.md) · [第三方通知](../NOTICE)

| 渠道 | 本次核查 | 发行前必须确认 |
| --- | --- | --- |
| Harness 原生索引 | [0.4.0-rc.2 格式 1](https://github.com/deepseek-ai/deepseek-harness/blob/dsh-v0.4.0-rc.2/packages/util/plugin-market-index/src/types.ts)采用 npm 精确版本或固定 Git 提交，没有独立的许可字段。索引会丢弃不认识的成员。 | 将政策写入包根 LICENSE、NOTICE、README 与双语描述。使用官方解析器验证描述没有丢失，并核对实际安装来源。 |
| [awesome-dsh-plugin](https://github.com/awesome-dsh-plugin/awesome-dsh-plugin/blob/main/contributing.md) / dshmarket | [已有目录项](https://github.com/awesome-dsh-plugin/awesome-dsh-plugin/blob/main/data/plugins/fenglin233o__dsh-jingshen.yml)指向仓库，含维护者的历史 HTTP 警示。贡献指南要求维护者看源码。未找到明确接受本定制许可的承诺。 | 仓库来源可能随 main 变化。先核实是否会自动调用 Claude 评审、缓存或再分发，确认允许非商业限制。附上本次身份检查和撤权证据，请维护者重审警示。未经审核不得自行宣称目录已更新。 |
| [开放插件市场](https://github.com/polang233/dsh-plugin-index/blob/5fcf4e7dabc7efce60505fc18583137ba52c432f/.github/CONTRIBUTING.md) | 要求公开源码、明确的 license 字段和 LICENSE 文件，以及已发布 npm 包或可安装的固定提交。指南未要求只用 MIT。Release 附件不能单独作为其安装来源。 | 仍需确认审查、镜像和商业使用政策是否相容。 |
| GitHub / npm | 已有 GitHub 仓库。npm 自定义许可按[包元数据约定](https://docs.npmjs.com/cli/v11/configuring-npm/package-json/#license)填 `SEE LICENSE IN LICENSE`，全文随包。 | 先复查托管平台的独立授权、自动化处理、账户权限和分发条件。正确的字段语法不代表平台同意限制。 |

如渠道要求 OSI 开源、无条件商用、额外的再许可或将源码送 Claude 审查，本许可与该流程不相容。可向维护者说明条件并核实其他合法审查方式。若无法兼容，暂停该渠道的新版本分发，保持旧授权版本的记录。不得把定制许可误标为 MIT、PolyForm 或任一标准 SPDX 许可。

## 发行包的离线检查

从完整源码检出的根目录运行。首次安装依赖可能需要联网，校验器本身默认不查远端。

```sh
npm ci
npm ci --prefix marketplace --ignore-scripts
npm run check
npm run check:licenses -- --installed
npm run check --prefix marketplace
npm pack --ignore-scripts
npm run check:licenses -- --archive ./dsh-jingshen-0.5.5.tgz
```

市场子目录是独立的私有工具包。`check-release.mjs` 核对真实的 npm 打包清单、版本、宿主要求、入口、补丁、通知、双语文案和 `@deepseek-ai/dsh-plugin-market-index@0.4.0-rc.2` 解析结果。输出的 `ready` 表示包与索引的结构检查通过。草案还会输出 `approvedForDistribution: false`。安装与使用须另按[安装包复核](RELEASE-VALIDATION.md)执行。

处于 `DRAFT` 时，`prepare-submission.mjs` 与 `build-index.mjs` 在生成投稿文件及访问发布来源之前停止。它们只读取本地标记，不能验证授权真伪或阻止其他工具手工发布。GitHub 发行不会自动授权 npm 发布或向其他市场投稿。

## 后续发行维护

1. 获得权利人批准并核对首次公开生效的提交和时间。同步更新两个 locale 的展示文本、版本和 NOTICE。根包继续使用真实的 `dsh-jingshen`、署名 fenglin 与[公开仓](https://github.com/fenglin233o/dsh-jingshen)。
2. 另获发行批准后，核对精确来源。Git 须提供 40 位公开提交、实际可用的构建产物和许可文件。npm 须有已公开的精确版本和原始 tarball。仅使用可供用户核对的公开地址。
3. `build-index.mjs` 可用 `--source git --repository URL --commit SHA` 或 `--source npm --tarball PATH`，两者都要提供 `--output PATH`。它会读取对应公开来源，对照版本、许可、入口、双语描述与资源并记录证据。用 `verify-index.mjs --file PATH` 核对本地索引，或以 `--url HTTPS_URL` 核对真实托管文件，随后用全新 profile 完成实际安装。
4. 只有目标社区已确认兼容才使用 `prepare-submission.mjs`。它从 `submission.config.json` 和双语描述生成本地 YAML、PR 与 Issue 草稿，不替使用者发送。复核描述、历史 HTTP 警示、实际安全验证、版本及来源后，另行决定是否投稿。
