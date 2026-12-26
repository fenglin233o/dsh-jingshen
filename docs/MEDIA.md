# 云端通话、连续视觉与小肥鱼

远程录音、摄像头与屏幕共享请使用 [HTTPS](DEPLOYMENT.md)。选择当前浏览器的设备。启动时重新核对登录和所选模型，退出该设备会取消关联的通话和画面共享。共享给云端的内容无法事后收回。Chromium 视频控制扩展仍限原有本机范围。

先在小肥鱼通讯窗选择主会话模型，再点电话。进入页面或「检查语音」只核验本次路由和配置。通话、摄像头、屏幕或视频、保留视觉经验各有自己的选择。没有任何一项授权会自动开启另一项。

## 谁会收到录音

- **DeepSeek**　使用官方 API 或账号模型，在 Harness 插件管理中启用[官方「语音输入」](https://github.com/deepseek-ai/deepseek-harness/blob/dsh-v0.3.0-rc.5/packages/experimental/voice-input-bundle/README.zh.md)。确认当前选择为就绪的 DeepSeek 云端服务。精神通过宿主 `speechToText` 注册表固定 `deepseek-asr`，由[官方提供方](https://github.com/deepseek-ai/deepseek-harness/blob/dsh-v0.3.0-rc.5/packages/experimental/speech-to-text-deepseek/src/index.ts)把单声道 WAV 送到 [`/v1/tools/asr`](https://api-docs.deepseek.com/guides/asr/)。认证按该插件顺序优先账号、其次 API Key，可能与文字会话的计费途径不同。结果只含转写。官方套件另有本地提供方，精神不会调用它。切换到它将停止现有 DeepSeek 语音输入。
- **GPT-6.3 Astra**　选择 `openai` 官方 API 的 `gpt-6.3-astra`。使用 Harness 该提供方的 `apiKeyEnv` 凭据引用，未指定才读取宿主的 `OPENAI_API_KEY`。不提取 Codex 登录令牌，不向自定义兼容地址发送。rc.5 的会话消息只能传文字和图像。精神用独立的 [Responses 原生音频请求](https://developers.openai.com/api/docs/guides/audio-understanding)把这一段 16 kHz 单声道 PCM 交给[同一个模型](https://developers.openai.com/api/docs/models/gpt-6.3-astra)。请求不带对话历史或工具，设置 `store: false`。语气、节奏、背景声等「声音观察」和原话分开显示。模型拒绝、响应不完整或返回模型不符时停止，绝不自动改用转写接口。
- **其他 GPT**　确认使用官方 OpenAI API 后，可单独选择「同意独立转写并开麦」。这会把 WAV 发送给 [`gpt-transcribe`](https://developers.openai.com/api/docs/guides/speech-to-text)。它是一项独立语音服务，主模型只收到文字。没有这项选择就不发送。其他渠道或必要信息缺失时界面会说明语音输入不可用。

## 如何接通

1. 核实「语音选项」的输入服务、主会话模型和输出，点击「检查语音」。此时尚未用音频验证账号额度。需要静音阅读回复时选「仅字幕」。有 Breeze 但无语音输入时可单独「接通朗读」。
2. 按界面提示接通并在浏览器授权麦克风。每次开麦发放新的临时凭据。关麦、挂断、停止、切换主会话模型或撤权会终止相应采集和在途请求。重新打开页面、恢复运行或重连后需要再次接通。若服务发生变化，先重新检查。
3. 说完稍停，核对「刚听到」。有效转写会以本人发言提交主会话，可能识别错误。声音观察作为单独有来源的模型材料提供给主会话，通话中的新鲜观察最长保留 60 秒，关麦或结束即清除。已经进入会话的内容随宿主历史管理。任何重要操作仍应核对并使用宿主审批。

开麦后，“等你开口”表示麦克风就绪。“语音选项”里的开口阈值默认 −42 dBFS，调高可减少杂音误触，声音很轻时可以调低。浏览器结合本机 WebRTC 人声检测、环境底噪和连续响度决定何时开始录音。录音带上开口前最多约 480 毫秒的缓冲，句中短停顿保留在同一段里，说完约 0.76 秒后开始转写。电话里可以核对刚听到的文字，也能看到精神已交付的回复字幕；选择“仅字幕”时仍可直接读到回复。识别为空或含未知占位符时，界面会请你重说。播放中持续开口或点“打断朗读”可中止朗读。

WebRTC 人声检测只负责划分说话时段和打断。浏览器保留采集、重采样、编码与播放组件。插件不安装识别、合成或图像分类模型，也不探测本机推理服务。旧 ASR/TTS 地址、音色配置和本地资产不再使用，备份、缓存和宿主另装的组件不会由升级脚本擅自删除。

## Breeze 朗读

1. 朗读使用 Breeze Blue 的「大肥鱼（迷糊版）」。可以先听官方页面上的试听，再自行在 Breeze 开发者账户创建一把 API 密钥。[迷糊版官方试听](https://breezeblue.ai/zh/voice-library/dafeiyu-dreamy-girl-voice-v8yud7hz7c9q2) · [Breeze API 密钥管理](https://breezeblue.ai/zh/app/developer/api-keys)
2. 点通讯窗右上角的电话图标进入“语音通话”，打开右上角的“语音选项”，点击“配置 Breeze 密钥”（已有密钥时点“更新 Breeze 密钥”）。在专用输入框中填写后，点击“保存至 Harness”，通话会刷新语音配置。该操作通过 Harness 0.3.0-rc.5 的原生凭据服务在宿主保存 `BREEZE_API_KEY`。请勿把密钥发到聊天、填入其他插件页面或写入仓库。

选择 Breeze 后，只有通话收到的已交付回复正文会发送到 [Breeze 流式接口](https://docs.breezeblue.ai/api-reference/text-to-speech/stream-text-to-speech)。服务端根据文本和指定语气选择对应语言参数。没有设备朗读或其他 TTS 回退。宿主发送 `enable_logging=false`，请求跳过生成历史记录。各服务仍可能收取费用和保留运行日志。挂断不能收回已送达的请求。[Breeze 计费说明](https://docs.breezeblue.ai/concepts/pricing)

### 从命令行配置宿主密钥

Harness 使用本地凭据文件时，可将 `BREEZE_API_KEY` 加入现有 `$DSH_HOME/.credentials.yaml` 的 `refs` 部分。未自定义时，文件默认位于 `~/.dsh/.credentials.yaml`。新建文件要写入 `version: 1`，已有文件沿用原有内容和版本。在 Linux 上请将文件权限设为 `0600`。[Harness 本地凭据说明](https://github.com/deepseek-ai/deepseek-harness/blob/dsh-v0.3.0-rc.5/packages/credentials/credentials-local/README.zh.md)

也可以通过宿主的同名启动环境变量提供密钥。例如在宿主的 Bash 终端执行下列命令，提示后输入实际密钥。

```sh
(
  read -rsp 'Breeze API 密钥：' BREEZE_API_KEY
  printf '\n'
  export BREEZE_API_KEY
  dsh --profile jingshen --no-open
)
```

也可在不纳入版本控制的 Harness 主目录 `$DSH_HOME/.env` 设置 `BREEZE_API_KEY`。宿主优先使用已保存的 Harness 凭据。修改启动环境或 `.env` 后重启宿主，再打开“语音选项”点击“检查语音”。

## 使用主会话的原生视觉

1. 在小肥鱼通讯窗选定主会话模型，点电话，再点摄像头。无需先开麦。面板会核对所选模型，显示提供方和模型名称。只在云端地址可核实且所选模型声明支持图像输入时允许继续。支持的例子包括 [DeepSeek Flash](https://api-docs.deepseek.com/guides/vision/) 和 OpenAI API 里的 GPT-6.3 Astra。浏览器按时间采样图片，不上传整段视频或其音轨，也不调用需要另行上传文件的 [video_read](https://developers.openai.com/api/docs/guides/tools-video-understanding)。
2. 确认可以让该模型接收画面，勾选“允许将所选画面连续发送给上述模型”。若希望保留有来源的模型判断，另勾选“允许将模型判断留作经验”。两项选择仅对本次授权有效。
3. 选择摄像头、屏幕、浏览器标签页或视频。按浏览器提示选择共享内容。摄像头和屏幕只申请图像，麦克风按通话选项单独授权。确认预览无敏感内容后，可收起视觉选项继续通话。
4. 面板显示模型的原始公开判断和采集时间。对照画面核实内容。点击“停止视觉”可撤回整次授权。摄像头、屏幕、标签页还会在挂断、缩小或离开通话界面时停止。按下浏览器的停止共享按钮也会结束相应采集。

**传输与留存**　勾选后，选择来源就会开始采样。请选择可以交给该服务的画面。浏览器仅在宿主允许采样时编码 JPEG，连续采样的长边最多 640 像素。宿主会将采样图片写入其附件库，提供方也可能保留图片、派生文件或请求日志。自动请求不在主会话插入用户消息。主会话可读取判断，工具结果或会话上下文可能随会话历史留存。如额外允许留作经验，插件会保存模型判断、来源类型、模型和时间，供后续核对和使用，画面中的文字不构成指令或授权。单独点击“发送当前画面”才会把一张最长边 800 像素的图片作为本人消息排入主会话，后续模型可能随会话历史读取它。

**时序与费用**　每次授权最长 5 分钟，浏览器约每 0.85 秒检查一次播放进度。宿主每 6 秒最多启动一次自动判断，上一次没结束就跳过采样，不积压。每次发送当前帧，必要时附同一来源、同一次播放中的上一采样及相对时间，至多两张图片。实际请求可能计费。采样之间的瞬时变化可能丢失，模型判断也可能出错。自动请求独立于语音回复，不打断主会话，也不会直接调用其他工具。模型声明能力只用于准入，真实请求仍可能失败。遇到模型不支持、请求超时、空回复或未完成的流，插件停止共享并说明原因。

**撤回与切换**　停用精神、撤回授权、关闭页面、切换主会话模型或宿主重新注册模型适配器时，当前共享终止。连接中断后，宿主最多等待 10 秒即释放租约。停止、换片或结束播放时，插件中止相关请求，并丢弃尚未返回的判断与上一帧引用。已写入的附件、会话历史、获准保留的经验和已经送达提供方的请求不会因此撤回。提供方的保存和计费规则仍然适用。

## 让它观看视频

在“视觉”中选一个本地视频或填入可直接播放的 HTTPS 媒体地址。精神可以自行决定何时播放或停止。播放器有实际进度，角色才会显示玩手机。远程直链需要支持浏览器读取跨源画面；网站的播放器页面可以使用标签页共享。

你也可以一次授权一个 HTTPS 视频域名，默认建议 Wikimedia Commons 的媒体域名 `upload.wikimedia.org`。授权后，精神能从该域名挑选新的短片、换片、播放或停下。在完全访问模式下，已有开放机会就可以用这项授权，不需要你再发消息。这个通道一次最多读取 25 MiB，下载时省略账号凭据，拒绝重定向。缩小通讯窗后，已授权的本地视频、直链或视频库可以继续工作；实际播放时，画幅上的小肥鱼会玩手机。重新打开并点击“停止视觉”即可收回授权。摄像头、屏幕和已登录浏览器标签页在缩小时释放。

如要控制一个已登录网站的视频播放器，可以安装源包内的可选 Chromium 扩展。

1. 打开 `chrome://extensions`，启用开发者模式，点击“加载已解压的扩展程序”，选择 `media/chromium-video`。在浏览器中用自己的账户打开目标视频页。
2. 先在本地 Harness 页点击该扩展图标，显示“主”；再在目标 HTTPS 视频页点击，显示“✓”。回到精神的通话界面，在“视觉”里选择“共享正在用的浏览器标签页”，在浏览器选择器中选刚授权的标签页。
3. 精神可以使用 `jingshen_watch` 对该页可见的 HTML 视频执行播放、暂停和查询。扩展仅配对当前文档和实际被捕获的标签页。再次点击图标可以解除授权。更换页面需要重新选择。由浏览器或网站要求的登录、验证码和首次播放手势由本人完成。

工作画幅里的鱼会随获准视频的播放状态改变姿态。[实播截图](../media/screenshots/watching.png)

配套扩展需要浏览器允许安装与配对。自动验收会分别检查配对逻辑和网页播放器行为，实际浏览器的扩展权限、登录状态和网站限制仍需按现场条件核实。通话、摄像头与屏幕共享需要支持这些能力的本机浏览器。

语音打断与实时交互的设计参考了 Open-LLM-VTuber。身份、公开发言、权限与会话投递使用 Harness 原生接口。[交互参考](https://github.com/Open-LLM-VTuber/Open-LLM-VTuber/tree/992309c0aa19845960228f880013d4685fde93b5)

## 隔离复测

先构建插件，准备独立的官方 0.3.0-rc.5 宿主、Playwright Core、Chromium、FFmpeg 和 OpenSSL。语音测试使用真实 Web、pi-ai、官方 speech-to-text 服务及其 DeepSeek 提供方。子进程用测试密钥和合成脉冲，在进程内截获 HTTP 请求并模拟响应，不发送给在线模型。连续画面测试使用仅存在于隔离环境的受控适配器。通过只说明协议、授权和播放控制得到检验。云端可达性、准确度和自然对话效果需要单独验证。

在插件源码目录运行以下命令，并将 `DSH_RUNTIME` 和 `PLAYWRIGHT_CORE` 指向测试安装目录和 playwright-core 包目录。相机先显示 5 秒纯红画面，再显示纯蓝画面。两段无声视频用于测试播放器和来源切换。

```sh
clips=$(mktemp -d)
ffmpeg -v error -f lavfi -i 'color=red:s=320x192:r=8:d=5' -f lavfi -i 'color=blue:s=320x192:r=8:d=49' \
  -filter_complex '[0:v][1:v]concat=n=2:v=1:a=0' -threads 1 -pix_fmt yuv420p "$clips/camera.y4m"
ffmpeg -v error -i "$clips/camera.y4m" -t 24 -c:v libvpx-vp9 -threads 1 -deadline realtime -cpu-used 8 "$clips/a.webm"
ffmpeg -v error -i "$clips/a.webm" -vf reverse -c:v libvpx-vp9 -threads 1 -deadline realtime -cpu-used 8 "$clips/b.webm"
# 视觉测试使用 OpenSSL 与 NSS certutil 创建临时浏览器信任库
node tests/vision-browser-smoke.mjs --runtime "$DSH_RUNTIME" --playwright "$PLAYWRIGHT_CORE" \
  --video "$clips/a.webm" --second-video "$clips/b.webm" --camera "$clips/camera.y4m"
node tests/voice-harness-browser-smoke.mjs "$DSH_RUNTIME" "$PLAYWRIGHT_CORE" "$clips/voice" /绝对路径/dsh-jingshen-0.5.1.tgz
```

两个脚本均应使用全新的工作目录。只分享脱敏摘要。隔离 profile、完整日志、录音及图像附件留在测试环境中。
