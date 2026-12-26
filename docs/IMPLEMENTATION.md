# 0.5.1 历史实现与验证

0.5.2 的宿主、架构和命令见 [0.5.2 架构](ARCHITECTURE-0.5.2.md)与[版本验收](ACCEPTANCE-0.5.2.md)。以下保留旧版实测记录。

本包为 `dsh-jingshen` 0.5.1，唯一目标宿主为 DeepSeek Harness **0.3.0-rc.5**。已验证 Linux 本机、非回环直连、原生 TLS 与带路径前缀的 HTTPS 代理。见[部署边界](DEPLOYMENT.md)。0.2.0 在 rc.3 上的记录作为升级基线保留在 [0.2.0 验证档案](https://github.com/fenglin233o/dsh-jingshen/blob/v0.2.0/docs/verification.json)。

## Web 入口

`src/web-access.ts` 统一管理宿主登录、来源核验和撤销。`src/http.ts` 与 `src/vision.ts` 的前缀分别注册，采用相同的本人检查。`src/fish-assets.ts` 对每个资源的登录身份另做检查。`src/web-client.ts` 根据当前页面目录为 UI、通话、视觉与资源定位。`remote.models` 用于宿主的原生模型目录。授权设置以及原生敏感操作仍需通过原有策略和审批。登录链接、配对凭据和证书均由宿主管理，精神不保存这些凭据。

## SuperAgent 基底与改造范围

上游为 [`deepseek-ai/dsh-superagent-prototype`](https://github.com/deepseek-ai/dsh-superagent-prototype)，提交 `8c32a9dc5d72c033816c6a8110b37f40cf94fba4`。包内 `upstream/` 携带必要源码和资源，可独立构建，不依赖父目录仓库。`upstream/PROVENANCE.json` 列明文件、来源与三处兼容改动；没有挂载 GitHub、飞书监听器或上游团队管理界面。

| 部件 | 在本包中的作用 |
| --- | --- |
| 上游 Engine、Ticket、Mandate、Assignment | 持续事项、范围、授权和执行生命周期 |
| `practice.ts`、`world.ts` | 由实际来源约束的编排、回忆选择、自改验证条件和宿主当前可用中介，详见[做法](FORMATION.md) |
| `scripts/evolve.mjs`、`scripts/state-schema.mjs` | [双层迁移](EVOLUTION.md)、状态版本、脱离插件的恢复 |
| `expression-*.ts`、`fish-social.tsx` | 社交动作传送、可见播放与[回执](EXPRESSIONS.md) |
| 上游 Store、Effects | SQLite 事务、提交后投递、可恢复执行队列 |
| `recollection.ts`、`practice.ts` | 按根据再生记忆，识别条件与反例，反查受影响的判断，检验实际调用 |
| `service.ts`、`experience.ts` | 本人请求与自主发起的区别、经历、记忆、反思、具体事项的继续与结果 |
| `harness-bridge.ts` | rc.5 原生会话分页、带来源的消息投递、去重、模型与思考强度选择 |
| `autonomy.ts`、`opportunity-turn.ts` | 持续意向、有来源的观察和再访、无指定问题的开放机会、过期投递与实际回合核对 |
| `continuity.ts` | 跨会话共享的现行做法、版本冲突、与原生回合关联的公开经历 |
| `delegation.ts` | 官方子代理的真实运行、来源、委派归属和授权撤回 |
| `control.ts`、`index.ts` | 本人控制、真实权限预设、原生工具注册、撤销与并发控制 |
| `self-change.ts` | 候选源码、检查点、真实命令验证、应用与回退 |
| `activation.ts`、`scripts/run.mjs` | 独立监督进程、明确的激活请求、加载回执与失败记录 |
| `mediation.ts` | 在原生流发布前作出表达决定，把已交付内容与原生消息编号关联 |
| `conversation.ts` | 主通讯记录、本人输入去重、跨会话发言、工作状态与社交表情 |
| `client.tsx`、`spirit-ui.tsx`、`fish.tsx` | 工作画幅入口、通讯窗、通话中的小肥鱼和原生聊天来源提示 |
| `voice-*.ts(x)`、`vision*.ts(x)` | 同一主会话中的可打断语音、所选模型的原生图像调用和本人明确授权的播放控制 |
| `breeze-voice.ts`、`voice-providers.ts` | 由宿主解析 Breeze 凭据，仅向 Breeze 请求朗读已交付的回复，并支持仅字幕 |
| `media-route.ts`、`cloud-audio.ts` | 核实主会话路由、官方转写注册及凭据。分开处理所选 Astra 的 PCM 音频和独立转写 |

保留上游任务引擎的机械可靠性，不把其状态机解释成精神发展的阶段。模型可直接工作、交谈、记忆和反思；结构化形态、检验与修订是可选的表达工具，不是每次完成工作必须通过的仪式。

## 运行中的区别与约束

**请求来源。** 本人请求只能来自当前回合实际的 `user/message`，并排除插件转达来源。自主发起明确记录 `self`、理由和当时持续授权。跨会话发言通过原生收件箱 API 标记为 `spirit`；不调用会冒充本人新输入的 prompt 接口。检索网页、文件和其他会话提供材料，不自动取得本人身份。

**会话与权限。** 模型和思考强度通过会话自己的选择接口持久化；不更改宿主全局默认值。敏感操作询问与完全访问真实对应宿主权限预设。权限、暂停、恢复的变化带有修订号；等待确认或异步操作期间失效的授权不能在稍后继续使用。选择器只显示「精神」，预设 ID 为 `dsh-jingshen`。历史预设 ID `dsh-spirit` 与 `dsh-personal-spirit` 都会接回同一原生会话并保存当前预设标识。主会话按其持久身份参加中介。其他会话按各自的预设及实际参与范围运行。

**经验与记忆。** 工作记忆可以主动形成，保留真实工具调用来源，默认不标为本人确认。本人可接纳、拒绝、纠正、遗忘；替换保留沿革。可选结构化检验要求判断与材料对应、修订说明旧内容的去向、尺度变化说明具体依据。这些结构不能证明语义正确，更不能替模型证明其发展具有哲学必然性。

**主动活动。** 未解决意向、实际观察和模型选择的再考虑条件提供机会。完全访问下，空闲的主会话还可以得到无指定问题的机会。默认相隔至少 15 分钟，可配置或关闭。模型可以保持安静，同一实例也可在其他精神会话修订当前做法。发送、收到、作出判断、完成事项分别记录；`jingshen_decide` 必须回应准确的机会与投递标识。重启不会把已经接收但尚未判断的后台输入自动再发一遍；明确重试会获得新的投递标识。持续意向可以跨任务继续，任务结束不会把以后需要考虑的事情丢在失效的执行会话里。

**自身改造。** 验证通过不等于文件已应用，文件已应用不等于运行版本已加载，版本已加载也不等于行为改善。候选和源目录摘要、检查点、检查命令实际退出结果、应用日志与激活回执分别保存。独立启动器只响应明确请求，并在关闭旧进程前、关闭后及新插件就绪时核对来源。源码操作与激活共用锁；启动失败不无限重启。每次候选保存独立恢复脚本，可在插件无法加载时使用。

**通话数据。** 每个通话经同源检查，使用和当前模型、服务及用户选择绑定的授权。开麦还要获得单次授权标识。录音送到界面上明确标注的云端接收方。原话交给主会话，声音观察单列。关麦或换模型会撤销在途输入。已交付回复按输出授权选择 Breeze 或字幕。[接收方与留存](MEDIA.md)

**运行边界。** 原生文件、命令、网络工具继续执行宿主自己的检查；完全访问不会创造系统管理员或其他账户权限。应用层状态与记录也不能防范拥有同一文件写权限的主体恶意篡改。源码检查点只支持普通文件，不包含依赖目录和 Git 数据，应用是逐文件原子写入，不能当作整个目录的原子事务。恢复时不会自动覆盖后来出现的冲突改动，也不会按一个可能复用的 PID 擅自接管遗留锁。

## 验证方法

`npm run check` 运行严格 TypeScript 检查、Vitest 测试以及宿主 ESM / 浏览器 CJS 构建。测试使用实际 SQLite、上游 Engine/Store/Effects、本机 HTTP 服务、临时文件系统与实际子进程，覆盖持久化、请求来源、授权撤回、事务回滚、自身改造、激活及面板行为。

另有 `tests/runtime-smoke.mjs`，在隔离的 `DSH_HOME`、状态目录和安装副本里启动**官方 Harness 0.3.0-rc.5**，注册只用于测试的确定性本地模型适配器。它通过实际 agent 循环、原生工具执行器、确认机制和 shell 工具执行检查，不以直接调用插件函数代替宿主集成。可重现命令：

```sh
npm run build
npm install --prefix /绝对路径/临时运行环境 --save-exact @deepseek-ai/dsh@0.3.0-rc.5 @deepseek-ai/dsh-im@0.3.0-rc.5 @deepseek-ai/dsh-im-connector@0.3.0-rc.5
node tests/runtime-smoke.mjs --runtime /绝对路径/临时运行环境 --scratch /绝对路径/空测试目录
node tests/runtime-smoke.mjs --runtime /绝对路径/临时运行环境 --suite open-activity --scratch /绝对路径/开放机会测试目录
node tests/runtime-smoke.mjs --runtime /绝对路径/临时运行环境 --suite chat --scratch /绝对路径/通讯测试目录
node tests/runtime-smoke.mjs --runtime /绝对路径/临时运行环境 --suite mediation --scratch /绝对路径/中介测试目录
node tests/runtime-smoke.mjs --runtime /绝对路径/临时运行环境 --suite voice --scratch /绝对路径/语音打断测试目录
node tests/runtime-smoke.mjs --runtime /绝对路径/临时运行环境 --suite activation --scratch /绝对路径/监督激活测试目录
node tests/runtime-smoke.mjs --runtime /绝对路径/临时运行环境 --suite memory --scratch /绝对路径/通讯窗记忆测试目录
node tests/runtime-smoke.mjs --runtime /绝对路径/临时运行环境 --suite world --scratch /绝对路径/连接器测试目录
node tests/runtime-smoke.mjs --runtime /绝对路径/临时运行环境 --suite presentation --scratch /绝对路径/表情测试目录
node tests/runtime-smoke.mjs --runtime /绝对路径/临时运行环境 --suite presentation --archive /绝对路径/dsh-jingshen-0.5.1.tgz --scratch /绝对路径/安装测试目录
```

`memory`、`world` 和 `presentation` 可加同样的 `--archive` 参数，使用官方 CLI 实装归档。通讯窗和表情测试使用 Playwright 及 Chromium。记忆对照与局限见[判断如何变化](MEMORY.md)。

审批测试需在可加载 Playwright 与 Chromium 的环境设置 `SPIRIT_APPROVAL_UI_PHONE=1` 后运行 `--suite approval-ui`，在通话界面操作 rc.5 真实审批。打包安装、受控云端协议及连续视频的复测命令见[通话与视觉](MEDIA.md)。

其中对延迟持久化的竞争条件检查明确使用时间故障注入：先完成原生真实写入，再延迟一次完成通知，以验证随后到来的本人控制不会被旧回调覆盖。测试适配器只产生预设的协议消息，不访问模型服务、不消耗模型账号额度，也不代表真实模型的理解或判断。

## 验证结果

本次见 [0.5.1 实际验收](ACCEPTANCE.md)。0.4.6 的历史结果见[旧版记录](verification-0.4.6.json)。0.4.5 的自主表达和跨会话交付见[上版验收记录](verification-0.4.5.json)。
