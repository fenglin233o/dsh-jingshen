# 仓库许可、版权与分发审核

**全仓许可自 2026-12-26 UTC 公开 main 首次发布生效文本时起适用。** [中英文全文](../LICENSE)与[权利通知](../NOTICE)随仓库和安装包提供。许可名称为《精神非商业源码许可 1.0》 / Jingshen Noncommercial Source License 1.0。本文记录范围与证据，不能代替授权文件或法律意见。

## 对使用者意味着什么

政策按具体活动判断个人和组织的用途，覆盖整个公开仓库的新增且有权许可的表达，包括脚本、测试、文档、源码及构建结果。读者判断一个文件时，应把其中沿用的旧内容、第三方内容和新贡献分开。一个版本号不能决定三者的归属。

| 情形 | 适用规则 |
| --- | --- |
| 个人学习、兴趣项目、自用部署、修改、备份和恢复 | 自然人及组织真正非商业使用免费。支付正常主机或模型服务费本身不改变用途。经授权的自改仍受系统及宿主权限约束。 |
| 学校非商业教学科研、公益组织无偿服务及其他真正非商业活动 | 同样免费。以活动的实际目的和做法判断。授权人员领取正常薪酬本身不影响适用。 |
| 免费分享修改版 | 附全套适用许可及通知，标注修改和日期。混合版本还须满足所含组件各自条款。 |
| 生产经营、收费交付、广告变现、收费托管或其他商业用途 | 禁止。即使打着教育、公益、非营利的名义或尚未盈利，商业活动也不获授权。 |
| Claude 担任主模型、子代理或后台决策者 | 禁止用 Claude 驱动含受保护内容的精神，包括经网关实际调用 Claude。 |
| 让 Claude 读代码、改代码，或将代码用于训练 Claude | 受保护代码不得通过聊天、IDE、检索、代码评审、补丁、链接抓取、训练集或其他途径提供给 Claude。涉及混合内容时应先分离已独立授权的部分。 |
| 单独使用已有 MIT 内容，包括以往项目改动 | 继续按原 MIT 条件行使权利，包括商用。新限制不追溯。须保留相应版权及许可通知。 |

这是参考 [PolyForm Noncommercial 1.0.0](https://polyformproject.org/licenses/noncommercial/1.0.0) 的授权、分发与通知结构独立起草的条款。本许可按实际用途判断自然人及组织的非商业使用，另订 Claude 限制、终止和保留事项。没有授予机构身份豁免或专利许可。请勿使用 PolyForm 名称或 SPDX 标识替代本许可。禁止商用与 [OSI 开源定义第 1、6 条](https://opensource.org/osd) 不相容，应标作**源码公开，非 OSI 开源**。

### Scope in English

The [bilingual license](../LICENSE) applies across this repository from publication of the approved text on the public main branch on 2026-12-26 UTC, subject to section 1. It covers only authorized new expression not previously made available under an independent license. Prior MIT permissions, including commercial use of previously licensed project code, remain intact. Upstream files, previously distributed artwork, third-party components and unconfirmed rights are outside the new claim. [NOTICE](../NOTICE) identifies the relevant components and their terms.

Individuals and organizations may use covered material free of charge for genuinely noncommercial activities, including noncommercial teaching, research and charitable services. Business operations, paid delivery and any other commercial use remain prohibited even under a nonprofit label. Sharing is subject to section 5. The license prohibits Claude from running the plugin and prohibits supplying covered code for Claude to read, modify or train on. A public repository cannot technically prevent access or override independent rights.

## 哪些权利已有证据

| 对象 | 证据和处理 |
| --- | --- |
| 公开历史 | 从首个提交 [a6925ba](https://github.com/fenglin233o/dsh-jingshen/commit/a6925bac6d38d3ba2ccdd9e99a438bc7d11f914f) 到 [e7ec767](https://github.com/fenglin233o/dsh-jingshen/commit/e7ec767f4117cd4af0d1bf523e69db7aebf82879) 共 20 个可达提交，根 package.json 均标 MIT，根 LICENSE 均为同一 Git blob `df5ef0e6d9cf2989975742db0a13ad15050ee89b`。保留[根 MIT 原文](../LICENSES/MIT-legacy.txt)及原标签和归档。历史自有内容也按已授 MIT 权利处理。 |
| 署名和改编 | [0.5.0 NOTICE](https://github.com/fenglin233o/dsh-jingshen/blob/v0.5.0/NOTICE) 与 [0.5.1 NOTICE](https://github.com/fenglin233o/dsh-jingshen/blob/5d6bb812cdb17bf607ff386f50f0f5366b1abc0a/NOTICE) 区分了改编与上游。包作者为 fenglin，历史 MIT 抬头只列 DeepSeek Harness Team。提交身份、署名和仓库控制权无法单独证明版权转让。在可核查的公开资料中未见覆盖所有贡献的权利转让证明。 |
| SuperAgent | 与[固定上游树](https://github.com/deepseek-ai/dsh-superagent-prototype/tree/8c32a9dc5d72c033816c6a8110b37f40cf94fba4)逐个核对 Git blob。本版 `upstream/` 内 87 项中 82 项一致，4 项为[明确记录的适配](../upstream/PROVENANCE.json)，余下 1 项即该清单。相对 0.5.1 新增或调整的是 `src/app/delivery.ts` 类型声明和 `src/app/resources.ts` 事件读取。其余适配为 `src/infra/paths.ts`、`src/deployment.ts`。保留[上游 MIT](../upstream/LICENSE)及通知，含编入 `lib/` 的代码、提示与技能。对该目录不作新限制性权利主张。本版两处接口名称适配随该目录沿用 MIT。 |
| 新增与混合文件 | 以最后已授权公开版本为对照，辨认新增、移动、复制和第三方引入。本版主要新增内容包括 `kernel/names.rs`、`src/` 的增量计算与宿主适配、脚本、文案和新增测试。文件名、diff 新增行数和重压缩产物不证明独创性。来源不明或授权未经确认的部分不纳入新许可。 |
| 素材和云服务 | 旧 NOTICE 记载小肥鱼依据作者提供的参考生成。`media/fish/`、`media/screenshots/`、既有 SVG 图形和 Chromium 扩展已存在于历史版。未见足以证明参考图、生成图、截图内第三方界面或标识专属权利的材料。维持已有有效授权，不主张可对其追加限制。本版 18 个媒体文件及截图清单与 v0.5.1 逐字节相同，没有新增第三方图像、录音或模型。以往的发布记录并不证明独占权或提供额外授权。Breeze 音色、语音、视觉和模型服务受各自条款约束，不随代码授权。 |

原 [MIT 许可](https://opensource.org/license/mit) 的通知义务继续适用。改编与许可范围的法律复核可参照[《中华人民共和国著作权法》第十三、二十六、二十九条](https://ipc.court.gov.cn/zh-cn/news/view-6244.html)和[《计算机软件保护条例》](https://xzfg.moj.gov.cn/front/law/detail?LawID=914)。跨境发行、生成内容的权利归属、模型限制、格式条款和免责效力应由相关法域的专业律师核查。不得将本次文件核查视为对可执行性或完整权属的保证。

## 随包与外部组件

- 服务端把部分 SuperAgent 代码编进入口。[构建配置](../tsdown.config.ts)将 Harness、`proper-lockfile` 和 `zod` 留给外部解析。客户端从宿主加载 React 与 JSX 运行时。构建产物中的项目代码和他人代码保持各自许可。Harness [0.4.0-rc.1](https://github.com/deepseek-ai/deepseek-harness/releases/tag/dsh-v0.4.0-rc.1) 的[原始 MIT 通知](../LICENSES/Harness-MIT.txt)署名为 DeepSeek，与 SuperAgent 署名不同。
- [WebRTC / libfvad](../media/voice/vad/NOTICE) 的 `fvad.js`、`fvad.wasm` 和 `LICENSE` 已与 [@echogarden/fvad-wasm 0.2.0 原包](https://registry.npmjs.org/@echogarden/fvad-wasm/-/fvad-wasm-0.2.0.tgz)逐字节核对。保留 BSD-3-Clause、[libfvad 通知](../media/voice/vad/LICENSE-libfvad)和[独立专利授权](../media/voice/vad/PATENTS)，二进制分发也须附带。
- [Rust 计算模块](../kernel/build.json)使用 1.101.0 工具链的 `wasm32-unknown-unknown` 目标。源码直接使用标准库，无项目外部 crate 依赖。编译仍可能带入 `std`、`core`、`alloc`、`compiler_builtins` 等代码。保留 [Rust MIT](../LICENSES/Rust-MIT.txt)、[Apache-2.0](../LICENSES/Rust-Apache-2.0.txt)、[Unicode](../LICENSES/Rust-Unicode-3.0.txt)、[compiler-builtins 与 LLVM 例外](../LICENSES/Rust-compiler-builtins.txt)、[libm](../LICENSES/Rust-libm.txt)。工具链自带库名与 [library/Cargo.lock](https://github.com/rust-lang/rust/blob/1.101.0/library/Cargo.lock) 匹配出 13 个注册表依赖。分别按锁内 SHA-256 校验原包并附上其 [MIT 选项及署名](../LICENSES/Rust-wasm-dependencies.txt)。这是目标库的保守清单，链接优化后未必全部进入 Wasm。编译器与 LLVM 本身不随包分发。
- 插件和市场工具的两个锁文件记录各 npm 包的版本、完整性及独立许可。两个插件直接依赖、所有宿主 peer 与 React 为 MIT，TypeScript 为 Apache-2.0。传递或可选项还包括 ISC、BSD、0BSD、BlueOak-1.0.0 及 MPL-2.0，例如开发依赖 lightningcss。宿主独立安装树还含 LGPL 组件，如部分平台的 sharp/libvips。安装包不嵌入 `node_modules`、Node、SQLite 运行库或宿主。若今后改为打包宿主、内联依赖或预装运行环境，应重新核查每一组件的通知、源码提供及再分发义务。

## 生效与独立权利

[本次发行](https://github.com/fenglin233o/dsh-jingshen/releases/tag/v0.5.2)对应的公开 main 提交首次载明 EFFECTIVE 与生效日期。以实际公开与标注日期中较晚者为准。后续沿用本许可的版本适用同一范围。历史标签和归档保留，继续适用当时的授权。承接后续贡献时须区分新增表达与独立授权材料，不能依据署名或提交行为推定权利转让。

GitHub 发行不代表 npm 发布或第三方市场收录。已有目录可能跟随默认分支。分发、自动化审查或缓存前应确认相关平台条款和使用方式相容，见[市场说明](../marketplace/README.md)。

公开托管无法保证代码不被复制、读取或训练。[GitHub 服务条款 D 和 J](https://docs.github.com/en/site-policy/github-terms/github-terms-of-service)涉及平台许可、查看、派生仓库和 AI 数据使用，应结合实际账户协议复查。仓库条款不能单方面抹去另行有效取得的权利。应用只能对可识别的模型路径作拒用提示，无法验证所有网关真实后端或控制外部工具。应核实编辑器、机器人、托管、审查和数据处理配置，避免主动把受保护代码交给 Claude。

## 本地复核

在完整源码检出中执行。末项要求系统有 tar，文件路径换为实际待核包。

```sh
npm ci
npm ci --prefix marketplace --ignore-scripts
npm run check:licenses -- --installed
npm run check --prefix marketplace
npm pack --ignore-scripts
npm run check:licenses -- --archive ./dsh-jingshen-0.5.2.tgz
```

[脚本](../scripts/check-licenses.mjs)核对根字段、旧 MIT 和第三方文件摘要，并列出锁文件许可分布。`--installed` 将实际安装的版本和许可字段与锁文件比对，允许本平台未安装的可选包。`--archive` 对照标准包中许可、通知、计算模块和根元数据，仅读取指定文件。脚本不判断原创性、合同效力、人工批准或全部链接来源。npm 自定义许可使用 [SEE LICENSE IN LICENSE](https://docs.npmjs.com/cli/v11/configuring-npm/package-json/#license) 指向包根全文。

可另从 [GitHub 公开树接口](https://api.github.com/repos/deepseek-ai/dsh-superagent-prototype/git/trees/8c32a9dc5d72c033816c6a8110b37f40cf94fba4?recursive=1)保存固定快照的完整 JSON，再离线核验每个随附上游文件。脚本校验快照标识、完整性标志及清单，对文本统一换行后计算 Git blob 标识，将差异与 `upstream/PROVENANCE.json` 核对。清单本身是项目添加的文件，不参与上游比对。

```sh
npm run check:licenses -- --upstream-tree /实际路径/upstream-tree.json
```
