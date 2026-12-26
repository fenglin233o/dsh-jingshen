# 0.5.2 验收与复现

[正式归档与摘要](https://github.com/fenglin233o/dsh-jingshen/releases/tag/v0.5.2) · [仓库许可](LICENSING.md)。隔离目录、临时浏览器身份与合成数据用于测试。下面的对照取自发布前验收。发行调整仅涉及许可、通知、说明、元数据和校验，运行代码未变。

## 基线与判据

- 0.5.1 发布提交 5d6bb812cdb17bf607ff386f50f0f5366b1abc0a。公开 e7ec767f4117cd4af0d1bf523e69db7aebf82879 追加了两份校验资料。原版 npm ci 与构建、打包复现 SHA-256 `ac4e3e51fce7dc40e4f9cd0368681d9c5c78302e1c0a824a1fc96e735e72bd9d`。
- 0.5.2 仅适配官方 0.4.0-rc.1，旧 CLI 只用于迁移起点和验证回退。[变更和保留理由](ARCHITECTURE-0.5.2.md)按实际调用点说明。目标宿主及 33 个直接使用的 DSH 包随 npm 提供的 src 文件共 320 项，与官方标签对应文件逐字节一致。未重新构建整个官方 CLI。
- Linux x64，CPU 配额 4 核，内存上限 16 GiB，无硬件 GPU。Node 26.15.1、npm 12.2.3、SQLite 3.54.1。另用 Node 24.22.3、npm 11.19.1 复跑源码。两组均通过 29 文件 323 个 Vitest 检查和 6 个离线升级检查，四个构建文件相同。0.5.1 基线为 27 文件 303 个检查和 6 个离线检查。

## 安装与运行边界

**建议暂勿部署到公网。** 本次核对的 Harness 0.4.0-rc.1 宿主安装环境有 26 项依赖安全告警，其中 11 项高危、15 项中危。旧宿主 0.3.0-rc.5 的对照环境也有 21 项告警。建议先在本机或受控网络使用，关注上游修复。 这些数字按 2026-12-26 UTC 的 npm audit 已解析安装树统计，包含依赖链，不能直接理解成同样数量的可利用漏洞。宿主环境含同版本 IM、连接器与 Playwright Core 1.66.1。插件单独检查 npm audit --omit=dev 为 0，含开发依赖为 8，市场工具为 0。安装树或公告更新后结果可能不同。

在 0.4.0-rc.1 上完成 10 套共 77 项入口检查。4 个浏览器场景并行运行时出现超时或操作时控件已脱离页面，涉及本机通话、原生 TLS 播放、带前缀的反代通话和根路径反代配对。原包、断言和时限保持不变，串行复测均通过，原因未确定。仅 Linux x64 实跑。未验证真实云模型效果、物理设备、长期运行或公网部署。
- 确认当前主张的可用性、前提、引文、条件冲突、修订、撤回、影响范围和完整历史才可比较性能。检验事务回滚、序号复用、跨连接写入、日志淘汰、检验换主、同名、材料丢失、声明变更和循环。模型响应、MCP 数据和 IM 对端由本地夹具控制。真实 Harness 驱动、工具、审批、设备凭据、WebSocket、浏览器、SQLite 和编解码路径仍需实际运行。没有测试云端推理能力或调用真实 Claude。

## 一次可重跑的内核对照

两个独立进程，分别加载两棵源码树。合成 8,192 条记忆，含 160 层依赖，单任务 5,000 条证据。主题长度 4,000 余字符，点名两个条目。下列单位为毫秒，热读为 25 次中位数，影响范围热读为 5 次中位数。并发为同一进程一起提交 32 次请求，计时包含排队和结果交付。用 2 毫秒间隔定时器测最长回调间隔。旧版同步读，新版服务路径用 Worker。初次召回、完整归档与根依据撤回后的结果摘要逐一相同。

| 测量 | 0.5.1 | 0.5.2 候选 |
| --- | ---: | ---: |
| 空库初始化 | 18.527 | 26.890 |
| 单事务写入 8,192 条 | 129.403 | 351.414 |
| 打开已有库 | 4.291 | 4.956 |
| 本地首次召回 | 167.989 | 66.650 |
| 本地热召回 | 185.115 | 0.061 |
| 还原一项含前提的判断 | 5.762 | 0.026 |
| 任务上下文首次 / 热读 | 33.440 / 28.352 | 33.033 / 0.038 |
| 影响范围首次 / 热读 | 42.615 / 32.196 | 45.918 / 0.176 |
| 首次走服务读取路径，含候选线程启动 | 194.890 | 201.126 |
| 32 次热召回总耗时 / 最长回调间隔 | 6175.711 / 6175.760 | 5.712 / 2.551 |
| 全量归档 / 最长回调间隔 | 498.776 / 498.788 | 388.995 / 4.622 |
| 确认无关项后核对链尾 | 17.017 | 4.696 |
| 撤回根依据并核对链尾 | 7.570 | 2.100 |
| 写后首次服务召回 | 179.011 | 25.844 |
| 进程峰值 RSS，MiB | 245.906 | 254.418 |

额外加入 24,000 层依赖后，旧版触发 RangeError，候选冷读 560.875 毫秒，根依据撤回与复核 109.252 毫秒。此项不计算倍率。大字典单独编译 7.472 毫秒，同一输入逐名 JS 检索和 Wasm 扫描中位时长分别为 84.780 和 0.051 毫秒。这里的收益取决于词典、主题与重复使用程度。长主题、高复用的合成条件不能外推为普通聊天或云模型加速。

日志及索引使本组关闭后的 SQLite 文件由 8,658,944 增至 9,170,944 字节，增加批量写入和部分首次查询成本。峰值包含两组不同进度的压力测试，旧版在深链测试提前结束。这里的“冷”指当前打开的连接还没有该视图，操作系统文件缓存未清空。环境存在波动，耗时不是发布阈值。

## 复测顺序

下文的 DSH_RUNTIME、OLD_RUNTIME、V051、OLD_PACKAGE、PACKAGE、PLAYWRIGHT_CORE、RUN 分别指两套隔离运行目录、已安装依赖的旧版源码、旧包、新包、Playwright Core 入口和新建的实验目录，均用绝对路径。保留每次独立结果。源码树和两个 npm 锁文件用于重建，单个安装包不含完整开发依赖。切勿把生产配置或凭据带入夹具。

```sh
npm ci
npm --prefix marketplace ci
npm run build
npm run check
npm run check:kernel
npm pack --pack-destination "$RUN"
npm run check:licenses -- --installed --archive "$PACKAGE"
npm --prefix marketplace run check
node --import tsx tests/memory-load.ts "$V051"
node --import tsx tests/memory-load.ts
```

重编核对须有 rustc 1.101.0 及 wasm32-unknown-unknown 标准库。普通构建只需本地随附的字节码、清单和源码。官方环境可由随验收材料的对应锁文件用 npm ci 准备。也可以新装以下精确入口，传递依赖有可能改变。

```sh
npm install --prefix "$DSH_RUNTIME" --save-exact @deepseek-ai/dsh@0.4.0-rc.1 @deepseek-ai/dsh-im@0.4.0-rc.1 @deepseek-ai/dsh-im-connector@0.4.0-rc.1 playwright-core@1.66.1
npm install --prefix "$OLD_RUNTIME" --save-exact @deepseek-ai/dsh@0.3.0-rc.5 @deepseek-ai/dsh-im@0.3.0-rc.5 @deepseek-ai/dsh-im-connector@0.3.0-rc.5 playwright-core@1.66.1
export NODE_PATH="$DSH_RUNTIME/node_modules" SPIRIT_APPROVAL_UI_PHONE=1
for suite in default activation approval-ui chat voice open-activity mediation memory world presentation
do
  node tests/runtime-smoke.mjs --runtime "$DSH_RUNTIME" --suite "$suite" --scratch "$RUN/source-$suite"
done
for suite in memory world presentation
do
  node tests/runtime-smoke.mjs --runtime "$DSH_RUNTIME" --suite "$suite" --scratch "$RUN/package-$suite" --archive "$PACKAGE"
done
node tests/profile-upgrade.mjs "$OLD_RUNTIME" "$DSH_RUNTIME" "$OLD_PACKAGE" "$PACKAGE" "$RUN/upgrade"
node tests/load-runtime.mjs "$DSH_RUNTIME" "$PACKAGE" "$RUN/load"
node tests/platform-install.mjs --archive "$PACKAGE" --report "$RUN/platform.json" --save-lock "$RUN/platform-lock.json"
```

实装升级测试从旧 CLI 安装原包开始，建立真实会话、工作区、暂停计划与记忆。完整冷备后换宿主并装新包。纠正、重启、保留新目录，然后按[回退说明](EVOLUTION.md)还原旧目录，验证身份、内容、归属和原计划。另有从 0.4.6 开始的双升级演练。平台安装测试使用 npm 目标选择器和严格 peer 解析，停用安装脚本并检查平台文件头。只有 Linux x64 运行了宿主和内核。其余选择器不能证明在对应机器启动成功。

```sh
for mode in http tls proxy
do
  SPIRIT_DEPLOYMENT=$mode SPIRIT_TEST_PAIRING=1 node tests/voice-harness-browser-smoke.mjs "$DSH_RUNTIME" "$PLAYWRIGHT_CORE" "$RUN/pair-$mode" "$PACKAGE"
done
SPIRIT_DEPLOYMENT=proxy SPIRIT_PROXY_ROOT=1 SPIRIT_TEST_PAIRING=1 node tests/voice-harness-browser-smoke.mjs "$DSH_RUNTIME" "$PLAYWRIGHT_CORE" "$RUN/pair-root" "$PACKAGE"
node tests/voice-harness-browser-smoke.mjs "$DSH_RUNTIME" "$PLAYWRIGHT_CORE" "$RUN/local" "$PACKAGE"
SPIRIT_DEPLOYMENT=proxy node tests/voice-harness-browser-smoke.mjs "$DSH_RUNTIME" "$PLAYWRIGHT_CORE" "$RUN/proxy" "$PACKAGE"
SPIRIT_DEPLOYMENT=tls node tests/voice-harness-browser-smoke.mjs "$DSH_RUNTIME" "$PLAYWRIGHT_CORE" "$RUN/tls" "$PACKAGE"
node --import tsx tests/expression-browser-smoke.mjs "$RUN/expressions"
SPIRIT_VOICE_SMOKE_PLAYWRIGHT="$PLAYWRIGHT_CORE" node tests/voice-playback-browser-smoke.mjs
```

网络测试需要有非回环 IPv4 的隔离环境、Chromium、OpenSSL 和 certutil。代理、受信 CA、时间推进和录制均限测试。表情对照还需本地 v0.4.6 标签。视觉素材与命令见[媒体复测](MEDIA.md)。真实服务计费、物理设备、长期运行、跨公网与不同操作系统仍需另行验证。许可校验检查通知与归档的完整性，无法证明所有贡献的权属、法律可执行性或市场接受度。
