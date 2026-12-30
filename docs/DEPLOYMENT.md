# 从电脑或另一台设备进入精神

适用 `dsh-jingshen@0.5.5` 与官方 `@deepseek-ai/dsh@0.4.0-rc.2` 的 Web profile。先按[安装步骤](../README.md)准备独立的 `jingshen` profile。已有实例先读[升级与回退](EVOLUTION.md)。以下四个例子任选一个，替换示例 IP、域名、端口和证书路径。指定的 IP 必须属于运行 Harness 的机器。

**建议暂勿部署到公网。** 在独立目录仅安装官方宿主 `@deepseek-ai/dsh@0.4.0-rc.2` 后，2026-12-30 UTC 的 `npm audit --omit=dev` 报告 21 项依赖告警，含 6 项高危、15 项中危。统计计入受影响的依赖链。请在本机或受控网络使用，按实际锁文件复核。

## 本机使用

```sh
dsh --profile jingshen --no-open
```

打开终端打印的私密登录链接，进入小肥鱼。无需域名、反向代理或证书。若通过独立监督进程启动，把本页相应命令放在 `node scripts/run.mjs --state-dir "$JINGSHEN_STATE_DIR" --` 后面。

## 在受控网络上直连

```sh
dsh --profile jingshen --host 192.168.1.20 --port 3080 --no-open
```

把访问范围限制到你控制的设备和网络。这个例子用明文 HTTP，网络上可能泄露登录链接、会话和聊天内容。不要把该端口直接公开到互联网。浏览器通常会在非回环 HTTP 下禁用麦克风、相机和屏幕采集。要使用这些功能，请改用 HTTPS。不会自动调取服务器的麦克风或摄像头。

## 用自己的域名直接提供 HTTPS

让 DNS 指向可达的地址，在防火墙和必要的网络转发中只开放选定的 TLS 端口。为该域名准备有效的完整证书链和配套的无口令 PEM 私钥，限制读取权限，放在项目与可发布的目录之外。

```sh
dsh --profile jingshen --host 192.168.1.20 --port 8443 \
  --trusted-host assistant.example.org:8443 \
  --public-url https://assistant.example.org:8443/ \
  --tls-cert /secure/fullchain.pem --tls-key /secure/privkey.pem --no-open
```

直接在 Harness 上终止 TLS。浏览器看到的主机名必须包含在证书中。证书由部署者签发、续期并在更换后重启监听器。rc.1 启动时加载证书，加载失败会阻止启动。标准 HTTPS 端口 443 的浏览器通常省略端口，信任条目要与实际 authority 对应。按官方规则，未写端口的 `--trusted-host` 会匹配该主机名的任意端口。仅声明所需地址。

## 继续使用 HTTPS 反向代理

```sh
dsh --profile jingshen --host 127.0.0.1 --port 3080 \
  --trusted-host assistant.example.org --public-url https://assistant.example.org/ui/ --no-open
```

代理对外提供 HTTPS，监听器只让代理和本机访问。挂在根路径时把 `/ui/` 替换成 `/`。带前缀时按[官方公开部署说明](https://github.com/deepseek-ai/deepseek-harness/blob/dsh-v0.4.0-rc.2/docs/user/guide/public-deployments.zh.md)配置。

1. 将 `/ui` 重定向到 `/ui/`，保留查询参数。启动令牌在 `/ui/` 兑换。已登录的浏览器也可以访问 `/ui/index.html`。
2. 向监听器转发前仅剥离挂载前缀，保留原始 `Host`、`Origin` 和查询参数。转发 WebSocket 升级所需的 `Upgrade` 和 `Connection`。允许长轮询、流式语音、上传和及时断开，禁用相应的缓冲和共享缓存。
3. 将服务端签发的主机专属 Cookie 的 `Path=/` 收窄到 `Path=/ui/`。明文后端经 HTTPS 代理发出时补 `Secure`，保留原有安全属性。避免同源托管不受信任的其他应用。路径前缀无法隔离同源脚本。
4. 不记录登录链接、会话 Cookie、通话参数、请求正文或上传的媒体。信任名单不能用转发头替代。封锁绕过代理的公网后端端口。

## 登录、配对、撤销

- 使用终端私密链接登录首台设备。已登录设备在账号菜单的「设置 → 远程连接」里可复制登录链接。持有链接的人可以重新登录，切勿放到截图、工单或公开消息中。
- 另一台设备可直接打开不含令牌的入口，点「申请配对」。在第一台设备核对两边的配对码并批准。拒绝不认识的申请。批准后该浏览器拥有本人完整权限，包括批准其他设备和更改精神权限。请勿把配对当作访客分享。
- 在「远程连接」找到目标设备，选择「退出登录」并确认。设备退出后，原会话不能再访问精神。该设备的通话和画面授权随登录结束。其他有效登录保持独立。过期的凭据需要重新登录。
- 启动链接可重复使用，退出一个设备不会作废链接。链接泄露时先限制网络访问，重启服务换掉启动链接，并单独核查、撤销可疑设备。签名登录可以跨重启保留。撤销不能收回此前导出的副本、已交给模型的内容或已完成的操作。仍在执行的任务用管理面板停止。详见[官方远程连接](https://github.com/deepseek-ai/deepseek-harness/blob/dsh-v0.4.0-rc.2/packages/client/remote-connection/README.zh.md)。

## 权限边界与故障定位

`--host` 决定监听地址，`--public-url` 公告浏览器入口，`--trusted-host` 增加允许的访问地址。TLS 验证服务器身份并保护传输。用户身份由宿主登录确定。

所有精神接口均要求 [WebServer](https://github.com/deepseek-ai/deepseek-harness/blob/dsh-v0.4.0-rc.2/packages/host/webserver/src/index.ts) 认证。宿主先做[来源检查与登录验证](https://github.com/deepseek-ai/deepseek-harness/blob/dsh-v0.4.0-rc.2/packages/client/connection/src/rpc-host.ts)。[插件](../src/web-access.ts)只接收存活的 owner Peer，核对浏览器同源信息和接口标记。上传后和持续传输中通过宿主重新确认原登录。静态鱼图和人声检测资源也受本人身份限制。客户端从[当前文档目录](../src/web-client.ts)解析接口和素材，拒绝跨源基址与接口重定向。

宿主 Remote Access 管理原生 RPC 的授权。某一项 RPC 的许可、事件订阅能力或可信域名均不授予精神的本人 HTTP 权限。模型选择、凭据设置、审批、修改源码和激活仍遵守现有宿主、平台、工具和本人策略。外部网页、视觉内容和 IM 消息不能充当授权。选择「完全访问」也不能取消平台的限制。自带 Chromium 视频控制扩展保留原来的本机匹配范围。

遇到 401 先查登录是否有效和 Cookie 作用域。遇到 403 核对访问地址、端口、协议、原始 Host 和 Origin 以及登录身份。页面打开但收不到审批时检查 WebSocket 升级。能通话但不能开麦时先查浏览器安全上下文、站点授权及模型配置。不要通过关闭证书校验、伪造请求头或匿名开放接口排障。
