# 精神 0.5.0 安装包复核

宿主为 `@deepseek-ai/dsh@0.3.0-rc.5`，Node.js 使用 `^24.22.3 || >=26.13.1`。在独立 profile 验收。

从源码执行 `npm ci`、`npm run check`，然后执行 `npm ci --prefix marketplace` 和 `npm run check --prefix marketplace`。后者使用宿主对应的市场索引解析器，检查包名、宿主范围、模块标识、入口、锁文件、构建产物及 npm 模拟打包清单。只有实际安装后进入 Web 并检查行为，才能判断运行结果。

标准包包含预构建的服务端和 Web 端、源码、迁移及恢复脚本、小肥鱼素材和 WebRTC 人声活动检测。打包检查拒绝本地语音资源、推理模型和录音。云端凭据与测试用的宿主环境都不在包内。通过官方 CLI 在新 profile 添加 `.tgz`，对照安装前后的入口摘要，复测通话、审批、表情和撤权。单独解包用于双层升级与回退演练。

见[本次验收](../docs/ACCEPTANCE.md)、[安装复测](../docs/IMPLEMENTATION.md)、[历史实例迁移](../docs/EVOLUTION.md)和[视觉隐私](../docs/MEDIA.md)。不得把离线检查报告当作发布许可。
