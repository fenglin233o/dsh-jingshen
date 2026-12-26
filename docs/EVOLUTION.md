# 先演练，再决定是否迁移

0.5 的升级入口是管理员在宿主外独立运行的 `scripts/evolve.mjs`。普通模型调用没有切换整个安装的工具。只在已获授权的离线目录操作。本文的示例路径均为实验目录。

## 从 0.5.1 到 0.5.2

目标是官方 0.4.0-rc.1。先停机，复制独立的旧宿主依赖树、插件目录、整个 `DSH_HOME`（含 profile、会话、工作区、计划和凭据）、外部状态目录、个人改造和相关启动配置。在权限受控的隔离副本试装。旧版 0.5.1 使用 0.3.0-rc.5。不要让两个进程同时操作一份数据。目录内的绝对路径、符号链接、外部工作区与外部收件渠道要分别检查，避免演练继续访问生产数据。

目标宿主会迁移工作区与计划存储。以实装演练为例，v2 迁至 v3，新会话目标从目录变为工作区标识。授权后用对应宿主的 `dsh plugin --profile jingshen add /绝对路径/dsh-jingshen-0.5.2.tgz` 替换同一 profile 内的包。检查登录、工作区、计划、原始记录、下游记忆、权限和重启。回退时先停机，另存升级后的所有目录，再成套换回原宿主、插件、配置、家目录与状态目录并核对。单独降级 npm 包会把旧程序指向新版格式。升级后新增的资料留在另存副本，不能自动并回。证据与命令见[版本验收](ACCEPTANCE-0.5.2.md)。


## 从 0.5.0 到 0.5.1

继续使用官方 0.3.0-rc.5，保留既有 `DSH_HOME`、`stateDir`、个人改造和启动方式。此补丁不改记忆数据格式。先停止写入并制作独立备份，在副本试装，确认旧会话、记忆依据和纠正历史、实践、意向与权限仍在。已有 profile 禁止重新套用默认配置。按原分发方式更新插件，再重启宿主并刷新浏览器，以免继续使用旧的绝对路径客户端。

只用本机时无需改变监听地址。切换域名、端口、路径或 TLS 后，按[部署说明](DEPLOYMENT.md)重新核对登录、配对、审批、退出和采集授权。浏览器权限与 Cookie 受来源及路径限制。证书、私钥和代理配置在升级树外单独管理，演练请用隔离凭据和临时证书。不要把正式实例的凭据拿到测试域名。回退时恢复原启动参数、包和匹配的状态副本，旧版的本机限制随之恢复。

## 从何处起步

对宿主和插件各准备三棵实际目录树。

| 目录 | 内容 |
| --- | --- |
| baseline | 与当前实例最初安装布局相同的官方旧版副本。保留发行版本、提交或包来源和已核验的树摘要 |
| live | 已经发生个人改造、实际加载的实例目录 |
| upstream | 已备齐依赖和构建产物的上游新版本，或明确标注来源的开发候选 |

另备完整 `DSH_HOME` 和**原路径**的精神 `stateDir`。前者包含 profile、会话、附件、服务设置和可能存在的凭据。后者包括 SQLite、检查点、工作目录、改造与激活历史。备份、候选、试验和回退副本均按敏感数据保管，不能进入 Git、外发报告或共享介质。另行备份系统凭据库、外接数据库和目录外依赖。工具按链接本身保存符号链接，不遍历外部目标。需要保留目标时应事先带入受控安装或单独备份。

目录必须为互不嵌套、无符号链接的绝对根目录。使用独立安装树，避免直接切换系统全局软件目录、Git 工作树或容器挂载点。切换依赖同一父目录内的原子重命名及足够空间。备份、候选、测试、安装预备目录和旧目录会同时存在。当前核验平台为 Linux 普通文件系统，保留内容、目录、权限位和链接目标。所有者、ACL、扩展属性、硬链接关系及设备文件需要另行处理。若原实例使用这些特性，应先保留系统级快照。

停止宿主、监督器、相关后台任务和写入者，核对自改日志和锁。运行目录内的锁只能发现已知活动。外部写入者和进程是否退出仍需管理员核实。不要强删锁来升级。未完成的源码应用应先按原版本恢复规程处理。

## 计划和依据

```json
{
  "authority": "管理员仅授权在隔离副本演练",
  "home": "/lab/instance/home",
  "state": "/lab/instance/state",
  "harness": {
    "baseline": "/lab/official/dsh-old",
    "live": "/lab/instance/harness",
    "upstream": "/lab/official/dsh-new",
    "baselineRef": "npm @deepseek-ai/dsh@0.2.2-rc.5",
    "upstreamRef": "npm @deepseek-ai/dsh@0.4.0-rc.1",
    "versionFile": "node_modules/@deepseek-ai/dsh/package.json"
  },
  "spirit": {
    "baseline": "/lab/official/spirit-old",
    "live": "/lab/instance/spirit",
    "upstream": "/lab/build/spirit-new",
    "baselineRef": "v0.4.6",
    "upstreamRef": "0.5.2 local candidate",
    "ports": "/lab/reviewed/spirit",
    "decisions": []
  }
}
```

`versionFile` 默认为根下的 `package.json`。同一层三棵树采用同一相对路径，包名分别为 `@deepseek-ai/dsh` 和 `dsh-jingshen`。只升级一层时另一层仍须参加兼容检查，可提供相同官方版本的两个独立副本。已知树摘要通过 `baselineDigest` 和 `upstreamDigest` 固定。未给摘要时会记录本次实测指纹。来源标签由管理员提供，不能仅凭标签证明制品来自官方。下一次更新要保留这一轮**原始上游树**作为新基线，候选安装和本地重写留作实例变更。

```sh
node scripts/evolve.mjs stage /lab/plan.json /lab/run-1
node scripts/evolve.mjs status /lab/run-1
```

`stage` 在全新目录里备份四棵树，记录版本、输入树摘要、逐项差异和来源。能与当前字节和目标对应的已应用改造会带上原始理由、旧局限及检查次数。状态仅在候选里升级。未知版本、SQLite 损坏、根目录重叠或重复目标会阻止继续。

### 旧记忆怎样延续

打开实例与离线演练共用 `scripts/state-schema.mjs`。精神在自己的 `spirit_meta` 里分别记录实践与记忆的版本。两项变更在同一事务中完成，不改引擎的版本号。演练清单中 `migration.from`、`migration.to` 记录实践版本，`migration.memory` 记录记忆版本。

| 原实例 | 实践版本 | 记忆版本 | 可以从旧库确定的内容 |
| --- | --- | --- | --- |
| 0.4.6 | 0 → 1 | 0 → 1 | 保留原始记忆、判断和修订记录。缺少实践引用时不补写联系 |
| 已有实践的早期 0.5.0 候选 | 1 → 1 | 0 → 1 | 保留实践对具体记忆的引用、材料编号、原始步骤和执行历史 |
| 已完成迁移的实例 | 1 → 1 | 1 → 1 | 继续读取后来形成的根据和实测结果，不重复转写 |

没有版本标记时按 0 处理。首次迁移不改写 `spirit_memory` 的原文、来源、状态和历史。它在 `spirit_meaning` 中为每条未遗忘的原记录保留已知根据。旧实践的 `recall` 表示明确依赖的旧记录，`materials` 与原步骤的 `materialId` 合并去重。其他记录保留原来的任务判断、证据与修订引用。名称留空，同名、相同文字或同一会话都不足以证明存在依赖。旧实践曾经成功也无法反推出它检验了哪个判断，故不补造 `spirit_encounter` 中的检验结果。

启动后以当前依据判定哪些内容还能采用。例如，目录只在发布日更新，本人纠正了“每天更新”，依赖原说法的判断就不能照旧采用。另一条同文记录若有独立根据，不受这次纠正影响。旧提议仍待接纳，已经撤回的意向不会因迁移重新生效，未决执行不能自动重放。原始会话和外来材料也不会通过迁移成为操作授权。

在通讯窗打开「管理精神」→「记忆」。可以查找记录、查看依据和适用条件，在「来源与变更记录」中核对原记录和实际材料编号。本人确认与当前可用性分开显示。「纠正」会保存一条本人写下的新记录，须把仍适用的条件写进内容。旧判断可从修订记录回看。「撤回此条」停止采用，仍可查看历史。「遗忘此条」经确认后移除这条记忆的内容、来源引用及其对应的根据和检验记录。会话、任务、其他独立记录和升级备份不会同步清除。回退到旧快照会恢复快照时的内容，重新启用前需核对升级期间发生的纠正、撤回和遗忘。

### 处理两层安装树的冲突

读取 `manifest.json` 的 releases 和 conflicts。只要仍有未决项，状态为 blocked，退出码为 2。修订计划并另建新目录，原记录保持不变。需要审查的项给出 path、reason、constraint、effect、fit 和 disposition。实际内容与上游逐字且权限一致时可自动归入 superseded。其余按以下方式处理。

- **preserve** 只在上游未改变该路径时允许。可保留本地新增、修改或有意删除。
- **superseded** 用 `replacement` 指出新版中实际接手旧作用的文件，随后按原约束检查结果。
- **reimplement** 由管理员把经审查的完整新实现置于该层 `ports` 下的 `output` 相对路径。可以迁到新目录，不能隐式执行合并脚本。
- **needs-port** 表示旧路径已被上游移除，改变仍有用时要找到新落点。**manual** 保留尚未判明的冲突。二者都不能应用。

例如旧版在启动时写本地加载标识，新版调整了入口。对入口及它引用的本地模块各给一项决定。其中入口可写成

```json
{
  "path": "lib/index.js",
  "reason": "重启后需要分辨实际加载的安装",
  "constraint": "保留上游初始化和停止路径",
  "effect": "只向隔离目录写入本次进程的加载标识",
  "fit": "新入口需要引用已迁移的本地模块",
  "disposition": "reimplement",
  "output": "lib/index.js"
}
```

## 验证、切换和独立恢复

验证命令只取自管理员在命令行提供的程序和参数。在另一个试验副本运行。工作目录下有 harness、spirit、state、home，环境中的 `DSH_HOME`、`JINGSHEN_STATE_DIR` 与 `SPIRIT_STATE_DIR` 指向副本。原 profile、符号链接、记忆或脚本中的绝对路径仍可能指向外部。试验目录没有提供系统沙箱，运行前要核对路径、隔离网络及账号，检查脚本不能访问真实实例。检查时至少覆盖候选入口、改造实际行为、宿主兼容、旧数据可读与取消状态。工具只记录命令和输出的摘要与退出码。命令退出为零并不能证明测试充分。

```sh
node scripts/evolve.mjs stage /lab/reviewed-plan.json /lab/run-2
node scripts/evolve.mjs verify /lab/run-2 -- node /lab/check-candidate.mjs
node scripts/evolve.mjs status /lab/run-2
```

只有核对验证依据、确认停机且本人对这些目录另有明确切换授权时才运行下一条。`approval` 是绑定验证与输入的摘要，不授予权限。切换前后检查各目录内容和备份，任何实际变更都需要重新检查。

```sh
node scripts/evolve.mjs apply /lab/run-2 --offline "$APPROVED_DIGEST"
```

`applied` 仅指四个目录已切换，运行状态为 `restart-required`。从原路径启动，核对新进程加载、关联 profile、原会话、意向、工具、历史和已迁移的改造。重检路径变化涉及的检查约束以及更名、变更或断开的连接器。验证成功后仍保留旧目录到独立验收结束。不得直接改旧副本。

四个目录的切换是有日志的多次重命名。若过程退出，先停止一切关联进程，核实 `.operation` 记录的进程已经退出并检查阶段，才可移走确已遗留的锁。独立恢复脚本只需 Node，无须当前插件、宿主或其依赖。回退先检查全部旧目录的指纹，保留新版运行期间产生的数据到同级 `.post-<id>` 目录，再恢复旧目录。新写入不会自动合进旧版数据库。需人工核实新版期间已发生的外部效果，避免重做。

```sh
node /lab/run-2/recover.mjs rollback /lab/run-2 --offline "$APPROVED_DIGEST"
node /lab/run-2/recover.mjs restore /lab/run-2 /lab/separate-copy
```

`restore` 只从备份恢复到全新的独立目录，校验摘要，适合旧目录已被改写时先救出原始数据。再次启动仍要核对所有绝对路径和引用，不直接启动未隔离的拷贝。

## 复现

运行 `npm run test:evolution` 检查双层删除、替代、重写、冲突、校验、漂移、回退和独立恢复。下列命令使用已安装配套 pnpm 的开发机，在独立目录运行**实际**发行包。指定一个尚不存在的实验目录，预留至少 9 GB。旧插件用归档解出的源码和原构建产物，不安装旧视觉模型。测试启动本地协议提供方，不连接真实账号。

```sh
npm install --prefix /lab/old --save-exact @deepseek-ai/dsh@0.2.2-rc.5
npm install --prefix /lab/new --save-exact @deepseek-ai/dsh@0.4.0-rc.1
mkdir /lab/v046
git archive v0.4.6 | tar -x -C /lab/v046
npm ci
npm run build
mkdir /lab/new-spirit
tar -xzf /lab/dsh-jingshen-0.5.2.tgz -C /lab/new-spirit
node tests/evolution-runtime.mjs /lab/old /lab/new /lab/v046 /lab/isolated-run /lab/new-spirit/package
```

也可在干净的 0.4.6 源码树运行 `npm pack --ignore-scripts`，以旧包解压后的 `package` 目录替代示例中的 `/lab/v046`。

该用例在 CLI 与插件入口植入独立的加载标识，按新版结构重新落实两个标识。它在旧版通过原生工具和面板接口形成记忆、本人纠正、提议、拒绝、遗忘、保留的意向与已取消意向。在新版本逐条比对旧内容和来源，核对意向历史，检查新目录不再带有旧识别模型和加载器。随后用两条同文记录对照纠正依据后的变化，最后以独立脚本回退并实际重启旧版，核实旧记录和旧文件随原安装一同恢复。

可在运行上述测试前设置 `SPIRIT_EVOLUTION_BROWSER=1`，改由真实 Chromium 打开升级后的通讯窗，在桌面宽度纠正旧记忆，再在手机宽度撤回、取消遗忘并确认遗忘。默认使用开发环境可解析的 `playwright-core` 和 `/usr/bin/chromium`。可用 `SPIRIT_PLAYWRIGHT` 和 `CHROMIUM` 指定本地路径。仅分享 `report.json`。其余目录包括带凭据的完整临时配置、原始状态和会话。
