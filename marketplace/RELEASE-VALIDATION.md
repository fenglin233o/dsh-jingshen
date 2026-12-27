# 精神 0.5.4 安装包复核

目标为 `@deepseek-ai/dsh@0.4.0-rc.1`，Node.js 范围为 `^24.22.3 || >=26.13.1`。旧版 0.5.1 与宿主 0.3.0-rc.5 仅用于对照或恢复。本文列出复核步骤，实际覆盖范围见[验收记录](../docs/ACCEPTANCE-0.5.4.md)。

1. 从完整检出执行[本地检查和打包](README.md)。日常构建核对随附 Rust 源码与 Wasm 摘要。要从 Rust 源码独立复现，使用 Rust 1.101.0 和 `wasm32-unknown-unknown` 目标运行 `npm run check:kernel`。
2. 运行 `npm run check:licenses -- --archive ./dsh-jingshen-0.5.4.tgz`。核对根 LICENSE、NOTICE、历史 MIT、上游与 Rust 通知、WebRTC 专利文件及包元数据。若有外部签名或发布者另行给定的校验值，另行核对原包。与本地源码一致不能证明来源身份。
3. 按[安装说明](../README.md)创建全新的 Web profile，使用 `dsh plugin --profile jingshen add /绝对路径/dsh-jingshen-0.5.4.tgz`。核对安装前后的入口及 Wasm 摘要、版本和许可。不得在现有 profile 执行重建命令。
4. 进入 Web，复测会话、记忆依据与撤回、通话、审批、表情、授权和设备撤销。对拒用模型路径只用受控替身。升级及回退另用包含完整状态和用户改造的副本演练。保护会话、凭证、个人数据和备份。
5. 标准安装包包含预构建服务端与浏览器入口、源码、计算模块、迁移及恢复脚本、配图和 WebRTC 人声活动检测。宿主、Rust 工具链、语音模型、录音和云端密钥不随包。GitHub Release 只提供源码归档，请按说明在本地打包。通过检查不代表其他市场已经收录。

若 pnpm 提示 profile 下缺少 peer，先比对实际宿主安装的 31 个 peer 包及其范围，再检查 `dsh --profile jingshen --dump-config` 中的组合包映射并实际启动。Harness 会[在运行时解析宿主共享的依赖](https://github.com/deepseek-ai/deepseek-harness/blob/dsh-v0.4.0-rc.1/docs/user/develop/basic/publish.zh.md)。只看 profile 中的包管理器告警无法确认加载是否正常。不要为消除提示盲目重复安装另一套宿主。

## 0.4.0-rc.1 宿主与索引工具来源

安装宿主时固定版本，不能把 `latest` 或 `next` 当成不可变的发行标识。0.5.2 发行时审核对照的是 [dsh-v0.4.0-rc.1 对应提交](https://github.com/deepseek-ai/deepseek-harness/tree/a27af8b2726eccfcbdbffc1c79b5100248bb81bc)。三份 npm 发布归档的 SHA-512 均与注册表 `dist.integrity`、`npm pack` 结果及实际安装锁一致。下表分别列出压缩包本身的 SHA-256、与实际安装目录逐字节相同的文件数，以及其中与标签源码逐字节相同的 `src/` 文件数。

| npm 原包，均为 0.4.0-rc.1 | SHA-256 | 安装目录 | 标签源码 |
| --- | --- | ---: | ---: |
| [@deepseek-ai/dsh](https://registry.npmjs.org/@deepseek-ai/dsh/-/dsh-0.4.0-rc.1.tgz) | `eaf28241648509bf3ad284941bfa80487603cc80f654664f317a8c3d11ead6ce` | 947 | 10 |
| [@deepseek-ai/dsh-plugin-market-index](https://registry.npmjs.org/@deepseek-ai/dsh-plugin-market-index/-/dsh-plugin-market-index-0.4.0-rc.1.tgz) | `de58f079e472f4712bd4e48955f77d8830284ca4a26d1cd18813cb92cd871e11` | 21 | 3 |
| [@deepseek-ai/dsh-package-manifest](https://registry.npmjs.org/@deepseek-ai/dsh-package-manifest/-/dsh-package-manifest-0.4.0-rc.1.tgz) | `bce765bfcfbc739b49417af1c7da23a60d2117addedf41e6704bf8a4aa0d0269` | 18 | 3 |

三包的 LICENSE 均与[宿主 MIT 通知](../LICENSES/Harness-MIT.txt)和该标签原文相同。三份注册表元数据均未提供 `gitHead`。这里验证了归档与安装文件一致，并核对了随附源码，未从源码重建整个宿主，也未验证发布者身份。

## 按目标平台复核安装包

从完整源码目录运行，使用可信的本地标准包。下面的命令不会上传包或调用模型。首次安装会下载宿主依赖，需预留磁盘空间。把报告和安装锁放在源码树之外。

```sh
node tests/platform-install.mjs --archive ./dsh-jingshen-0.5.4.tgz --report ../platform-install.json --save-lock ../platform-install-lock.json
```

脚本把本地归档、精确版本的宿主、IM 和连接器放入独立临时目录。依据同一份 npm 锁，逐个对 Windows x64、macOS arm64、Linux glibc arm64 和 x64 运行 `npm ci`，保留 peer 和可选依赖并启用严格 peer 检查。随后核对实际目录、许可元数据、原生文件头、Wasm 和后台 Worker 摘要。锁记录包的完整性值，换包后应重新生成。已缓存相同依赖时可离线复核同一包。

```sh
node tests/platform-install.mjs --archive ./dsh-jingshen-0.5.4.tgz --lock ../platform-install-lock.json --offline
```

[npm 目标参数](https://docs.npmjs.com/cli/v12/using-npm/config/#os)影响依赖选择，不会模拟目标操作系统。检查全程关闭安装脚本，避免执行异平台程序。仅对匹配当前机器的目标执行本地 Wasm 匹配和只读 SQLite Worker 测试。报告中的 `runtime: null` 表示未执行目标平台代码。此项不能验证桌面端、原生插件的加载或文件权限、终端与子进程辅助程序的安装后处理。真实 Web 启动和授权仍须另按上述 profile 步骤验证。
