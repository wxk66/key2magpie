<div align="center">

# 轻量的一键导入脚本

### 一键将 New API / SUB2 API Key 导入 MAGPIE

一个轻量 Tampermonkey 用户脚本。在 Key 列表的每一行添加「添加到 Magpie」按钮，点击后将该行的 API Key 和 `/v1` 地址带入 Magpie 确认导入。

![轻量单文件](https://img.shields.io/badge/轻量-单文件-20a779)
![Tampermonkey](https://img.shields.io/badge/Tampermonkey-用户脚本-00485B?logo=tampermonkey)
![依赖](https://img.shields.io/badge/依赖-零依赖-4c1)

</div>

## 特点

- **轻量单文件**：一个 `.user.js` 文件，无构建步骤、无额外依赖。
- **逐行导入**：按钮出现在对应 API Key 的行或卡片中，方便选择要导入的 Key。
- **识别完整密钥**：页面遮罩 Key 时，尝试调用该行原有的复制按钮获取完整内容；无法确认完整值时停止导入。
- **预填供应商**：将供应商名称、当前站点的 `/v1` 地址和 Key 交给 Magpie。
- **本机确认**：由 Magpie 展示导入确认界面，确认后才添加供应商。
- **无外部请求**：脚本不把 Key 发送到第三方服务器，也不保存 Key。

## 安装

1. 安装 Tampermonkey 浏览器扩展。
2. 打开 [`add-to-magpie.user.js`](./add-to-magpie.user.js)，复制全部内容。
3. 在 Tampermonkey 中新建脚本并粘贴保存。
4. 打开 New API 或 Sub2API 的 API Key 页面，找到目标 Key 行中的「添加到 Magpie」按钮。

脚本版本：`1.2.0`。更新时用新版脚本内容覆盖旧脚本，保存后刷新页面。

## 使用

点击目标 Key 所在行的「添加到 Magpie」。脚本会读取该行中的完整 Key；如果页面只显示遮罩值，会尝试点按同一行的「复制 / Copy」按钮并捕获其复制内容。确认拿到完整 Key 后，脚本打开 Magpie 的导入确认界面。

如果按钮提示「请先用原按钮复制完整 Key」，说明页面没有向脚本提供完整密钥。请在网站中使用其显示或复制功能后再操作。脚本不会把遮罩字符或截断内容传给 Magpie。

## 隐私与安全

API Key 会作为 `magpie://import` 链接参数交给本机已注册的 Magpie 应用。浏览器可能会询问是否打开该应用。请在 Magpie 确认界面核对供应商名称和 Base URL，再决定是否保存。

用户脚本的匹配范围是 HTTP/HTTPS 页面，以兼容使用自定义域名部署的站点；脚本只在检测到 Key 页面后添加按钮。脚本源码不包含网络请求或密钥存储逻辑。

## 兼容范围

当前按常见 API Key 列表结构、`sk-` 密钥前缀和 `/v1` OpenAI 兼容地址处理。不同站点版本可能调整页面结构或复制按钮行为；若页面没有显示按钮，或复制功能只返回遮罩值，需要针对该站点适配。

## 参考

- [Magpie 导入链接文档](https://usemagpie.ai/docs/import)
- [Sub2API 项目](https://v4.gh-proxy.org/https://github.com/Wei-Shaw/sub2api)
- [New API 项目](https://v4.gh-proxy.org/https://github.com/QuantumNous/new-api)
