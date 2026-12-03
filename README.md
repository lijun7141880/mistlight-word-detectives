# 雾灯镇谜案：失窃的星灯

**Mistlight: The Stolen Star Lamp** — 给 8–11 岁孩子的英语单词悬疑解谜游戏。

雾灯镇的「星灯」昨夜消失，海雾正涌进港口。你是单词侦探社的新人侦探，带着会念单词的萤火虫「小闪」，在灯塔、旧书店、钟表工坊和码头寻找 19 条线索，用英语单词破解机关与证词，最后指认拿走星灯的人。

## 快速开始

```bash
npm install
npm run dev        # 默认 http://127.0.0.1:5173
npm run build      # 类型检查 + 生产构建到 dist/
```

预览服务读取环境变量 `HOST` 与 `PORT`（未设置时使用 `127.0.0.1:5173`）：

```bash
HOST=127.0.0.1 PORT=53123 npm run dev
```

生产构建使用相对资源路径，`dist/index.html` 可直接部署到任意静态目录。

> 发布到公开网址的完整步骤见 **[PUBLISHING.md](PUBLISHING.md)**；GitHub Pages 详细步骤见 **[GITHUB_PAGES.md](GITHUB_PAGES.md)**。

## 直接打开 index.html 为什么是空白？

Vite 产物使用 ES module，浏览器的安全策略禁止从 `file://` 加载模块脚本，控制台会提示 CORS / `origin 'null'`。这不是游戏损坏，**不要双击 index.html**，要用 HTTP 打开：

- 本地：双击项目根目录的 `start-local.cmd`，或运行 `npm run serve:dist`，然后打开 <http://127.0.0.1:4173/>。
- 也可以运行 `npm run preview`（Vite 自带预览）。
- 分享给别人：把 `dist` 文件夹上传到 OhMyGame 发布、Netlify Drop、Vercel、Cloudflare Pages 等静态托管，得到网址；不要只发送 index.html。

导出网页包时，`dist` 里的文件必须保持目录结构（index.html + assets/）。

## 玩法

- **点击场景里发光的数字**调查线索；手机上也点下方的调查点列表。
- 五种题型：拼字母、选词义、听音选词、句子填空、词序组句。
- 答错不扣分、不结束。点「小闪提示」会补一个字母、排除一个错误选项或给出下一个词。
- 每个地点收齐线索后解锁下一处；四处收齐后在码头结案。
- 指认嫌疑人后，用一句英文写下结案陈词，进入结局。

键盘：字母键拼写、`Backspace` 取回、`Enter` 检查、`Esc` 关闭弹层。

## 学习设计

- 28 个小学阶段单词，配有音标、中文释义、emoji、英文例句和中文翻译。
- 每个词会以不同题型复现；选项与相关词也会进入单词手册。
- 单词手册按 Leitner 盒记录掌握度；「复习」按掌握度加权抽最多 8 题，错词优先。
- 单词和例句朗读使用随包发布的 56 段录音（28 个单词 + 28 个例句），不依赖设备语音；缺失片段才回退到 `speechSynthesis`。
- 存档在 `localStorage` 的 `mistlight-case-v1`；「重新调查」会清空案件、证据、单词手册与掌握度，并回到首页。

## 项目结构

```
src/
  main.ts            标题、地图、场景、证据、结案、结局等屏幕流程
  state.ts           存档、单词掌握度、复习队列、地点解锁
  audio.ts           朗读片段播放 + Web Audio 音乐/音效 + TTS 兜底
  style.css          全站视觉系统、响应式布局与动效
  art/scenes.ts      SVG 场景、人物、嫌疑人肖像与图标
  data/words.ts      28 个单词
  data/case.ts       4 个地点、19 条线索、5 种题型、嫌疑人、结局
  data/audioAssets.ts 朗读片段清单（Vite 打包为哈希资源）
  assets/audio/      56 段预生成朗读 WAV（单词 / 例句）
  ui/puzzle.ts       五种题型的作答、判定、提示与键盘操作
  ui/dom.ts          弹层栈、Toast、HTML 转义
canvas/             主设计文档与项目记录（OhMyGame 画布）
scripts/            试玩、布局检查、语音资产生成
```

## 资产来源

- 标题、四个场景、结局插画、三张嫌疑人肖像与全部道具由 `src/art/scenes.ts` 以 SVG 代码绘制，运行时内联。
- 背景音乐与音效由 `src/audio.ts` 用 Web Audio 实时合成。
- 单词与例句朗读是 56 段预生成 WAV（`src/assets/audio/`），由 `scripts/generate-audio.mjs` 调用 Windows SAPI（Microsoft Zira，en-US）离线生成并自动裁剪静音。游戏运行时不调用语音服务；仅当某个片段缺失时才回退到浏览器 `speechSynthesis`。
- 修改 `src/data/words.ts` 后，运行 `npm run generate:audio` 重新生成语音（需要 Windows 与可用的 en-US SAPI 语音）。

设计文档里保留了最初的美术提示词，供以后接入图像服务时参考；当前版本不声称使用了生成图片。画布上的资产记录指向真实源码文件。

## 验证

```bash
npm run check      # tsc --noEmit
npm run build      # tsc --noEmit + vite build
```

可选的无头浏览器检查（需要本机 Chrome；先启动 `npm run dev`，另开终端执行）：

```bash
npm run playtest     # 完整通关：19/19 线索 → 指认 → 结案 → 结局
npm run verify:ui    # 41 项布局/流程断言（360px、持久化、重置、朗读按钮等）
npm run verify:audio # 36 项朗读与输入断言（片段、静音提示、听音、键盘、复习关闭）
```

脚本默认访问 `http://127.0.0.1:5173/`，可用 `PLAYTEST_URL` 指向其他端口；Chrome 路径可用 `CHROME_PATH` 覆盖。

最近一次结果：完整通关成功，19/19 证据，控制台无报错；朗读/输入 36/36，布局/流程 41/41；另走查了复习 8 题与结果页、结案错误指认、结局页按钮；`npm run build` 通过，产物包含 56 段朗读 WAV（约 2.1 MB）。

## 朗读修复记录

- **现象**：点击「读单词 / 读例句」没有声音，按钮也没有反馈。
- **原因**：此前只依赖浏览器 / WebView 的 `speechSynthesis`；设备没有英语语音、被系统策略拦截，或声音开关处于关闭状态时，播放会静默失败。
- **修复**：加入 56 段随包 WAV（单词、例句），用 `HTMLAudioElement` 播放并显示「正在读…」状态；声音关闭时显示「打开声音并朗读」；`speechSynthesis` 仅作为缺失片段的兜底；同时补上 A–D / 1–4 选项键盘操作。
- **航海图听句子**：填空关的「听句子」现在播放完整例句（包含正确单词，与选项一致）。这是可选提示，会直接给出答案；音频 URL 带内容哈希版本，避免浏览器继续播放旧片段。

## 本轮问题修复

- **复习无法关闭**：谜题弹层的 X 和「先离开，等会儿再来」之前只移除了监听器，没有真正关闭弹层。现在所有谜题（复习、调查、结案）的两个关闭入口都能正常关闭并返回原页面。
- **重新调查没有清空单词手册**：现在重置会清空案件、证据、全部单词记录与掌握度，单词手册全部变回问号。
- **重置后停留在原页面**：现在确认重置后统一回到首页，标题页也会在有进度时显示「重新调查」。
- **填空句与单词卡不一致**：map / help / home 三个填空句现在与对应单词卡的例句完全一致，朗读片段已重新生成；map 不会再出现先 This、收集后 The 的变化。

## 已知限制

- 尚未做真实儿童用户的可读性与难度测试。
- 朗读音色来自 Windows SAPI（Microsoft Zira），清晰但略带合成感；不同机器生成的音色可能不同。
- 背景音乐是程序合成的轻氛围循环，未做专业混音。
- 若修改单词或例句文本，需要重新生成语音，否则朗读仍是旧内容。

## 预览启动失败排查（Windows）

若安装依赖时报 `EPERM: operation not permitted, unlink ...@esbuild/win32-x64/esbuild.exe`，通常是仍有 dev server / esbuild 进程占用该文件。先停止所有预览与 dev server，再执行 `npm install`，然后重新启动预览。
