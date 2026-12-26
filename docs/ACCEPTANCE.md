# 精神 0.5.1 验收

基线是 [0.5.0 发布后的公开 main](https://github.com/fenglin233o/dsh-jingshen/commit/4102c32b20bbfa3ac076ebb8ef85321f700e8759)。本轮只改部署与鉴权路径。使用 Linux、Node 26.15.1、npm 12.2.3、Playwright 1.66.1、Chromium 156.0.8078.79 与[官方 Harness 0.3.0-rc.5](https://github.com/deepseek-ai/deepseek-harness/releases/tag/dsh-v0.3.0-rc.5)。各测试使用独立的 Web profile、临时状态目录和合成材料。

## 用户入口与反例

| 场景 | 实际检查 |
| --- | --- |
| 本机直开 | 官方启动链接、小肥鱼、本人纠正记忆、重启后使用和遗忘、工具与原生审批、表情、音视频 |
| 非回环 HTTP | 在私有网络地址监听，独立浏览器申请配对，第一台核对配对码并批准。切换主模型后再切回，暂停、恢复、纠正并导出记忆，收发表情回执。浏览器安全上下文为假，不能采集 |
| 原生 TLS | 临时域名指到非回环网卡。宿主直接加载证书。受信的独立 Chromium 配置验证服务器。另一台设备单独配对。真实审批拒绝时工作区不存在，允许一次后创建。开麦、开摄像头后远程退出该设备 |
| HTTPS 反代 | 独立的 TLS 代理监听非回环地址，后端仅监听回环。挂载 `/lab/ui/`，保留 Host、Origin 和 WebSocket 升级，改写 Cookie 路径。核对入口、审批与全部插件路径，实测通话流、图片、表情、VAD 和设备退出 |

[自动化浏览器检查](../tests/deployment-browser.mjs)使用两个独立登录。另一有效本人登录拿到测试中的通话编号和共享令牌也不能复用，返回 403。远程退出后确认原设备的采集结束，第一台仍可用。对 21 条读写请求分别检查未登录、访客、已退出及过期的结果。未登录、已退出和过期返回 401，已认证的非本人返回 403。另测错误 Host、跨站来源、协议不符、缺标记与伪造转发头。拒绝请求后权限仍为「询问」。

浏览器登录、申请配对、批准、会话签发、退出和过期判定均由官方宿主执行。访客为测试插件通过宿主注册的非本人身份，只用于拒绝对照。为验证签名有效期，推进隔离测试进程的时钟 31 天，检查未结束的表情读取也会失效。没有等待自然过期或修改系统时间。域名解析只在测试进程内生效，临时 CA 只装在其独立浏览器配置内，未关闭证书校验。

## 已有实例

在用 0.5.0 归档生成的隔离 profile 和状态目录副本上直接用官方 CLI 添加新版包，保留原有配置。重启两次后，从登录链接进入小肥鱼的「管理精神 → 记忆」。数据库完整性检查通过，逐行核对 17 条记忆、16 条意义记录、24 条材料、3 条遭遇记录、4 项实践、11 次执行、1 项意向和 2 条意向历史，八张表保持原内容。面板两次均显示 16 条当前记录。保留原来的本人权限选择。

另从 0.4.6 和旧宿主执行[双层离线迁移](EVOLUTION.md)。归档复核记录与旧版本独立保留。测试材料均为合成内容。

## 复现

按[实现与复测](IMPLEMENTATION.md)准备宿主和构建好的安装包。下列测试需要 Linux、Chromium、Playwright Core、OpenSSL 和 NSS `certutil`。只在隔离私有网络运行，测试会短暂在私有网卡上监听。`OUT` 指向空的临时目录。`RUNTIME` 指含官方宿主 `node_modules` 的目录，`PLAYWRIGHT_CORE` 与 `PACKAGE` 分别为模块入口和安装包的绝对路径。

```sh
for mode in http tls proxy; do
  SPIRIT_DEPLOYMENT="$mode" SPIRIT_TEST_PAIRING=1 \
    node tests/voice-harness-browser-smoke.mjs "$RUNTIME" "$PLAYWRIGHT_CORE" "$OUT/$mode" "$PACKAGE"
done
SPIRIT_DEPLOYMENT=proxy node tests/voice-harness-browser-smoke.mjs \
  "$RUNTIME" "$PLAYWRIGHT_CORE" "$OUT/media" "$PACKAGE"
```

[源码复测摘要](verification.json)记录各组检查。[发布归档记录](https://github.com/fenglin233o/dsh-jingshen/blob/main/release/0.5.1/verification-0.5.1.json)记录归档、安装和复测结果。[0.5.0 验收](ACCEPTANCE-0.5.0.md)保留此前的具体记忆对照。

本轮另在 Node 24.22.3 上复核兼容性。未绑定真实公网域名，未申请或续期证书，未测试其他代理软件的默认配置、物理移动设备、真实账户或收费推理。云端接口使用实际序列化与本地受控响应。未部署到现有实例。
