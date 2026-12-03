# 发布到公开网页：完整步骤

游戏是纯静态网页，发布只需要把构建产物 `dist/` 放到任意静态托管上。存档在玩家浏览器本地，不需要服务器、数据库或 API。

---

## 一、发布前检查

在项目根目录依次执行：

```bash
npm install          # 首次或依赖变动后
npm run check        # 类型检查
npm run build        # 生成 dist/
```

确认：

- `dist/index.html` 存在；
- `dist/assets/` 中有 CSS、JS 和 56 个 `.wav` 朗读文件；
- 用本地 HTTP 服务打开能正常玩：

```bash
npm run serve:dist
# 浏览器打开 http://127.0.0.1:4173/
```

不要直接双击 `dist/index.html`。浏览器会因 `file://` 的 CORS 策略阻止模块脚本，页面会空白，这是正常的安全限制。

### 建议的验收

用**无痕窗口**打开本地地址，走一遍：

1. 开始调查 → 接受委托 → 地图；
2. 进入灯塔，点击第 5 个调查点，点「听句子」；
3. 打开单词手册，点「读单词 / 读例句」；
4. 刷新页面，确认进度保留；
5. 用手机宽度（约 390px）确认没有横向滚动。

---

## 二、方式 A：OhMyGame 内置发布（推荐）

适合当前项目，发布和更新最省事。

1. 确认已登录 OhMyGame。
2. 打开项目，确保编辑器里的预览能正常运行。
3. 点击右上角的 **发布 / Publish** 入口（不同版本可能在项目菜单或预览工具栏里）。
4. 发布目标选择 **Web / 网页**。
5. 填写展示名称（例如「雾灯镇谜案」），封面可留空或上传截图。
6. 确认发布。OhMyGame 会自动执行 `npm run build`，上传 `dist/`。
7. 等待完成，复制生成的公开网址；用无痕窗口打开验收。

说明：

- 不需要手动上传文件，也不需要保持 dev server 开着。
- 以后修改内容后，重新 `npm run build` 并再次发布即可。
- 若发布过程报依赖或 `esbuild.exe` 被占用：先停止预览/dev server，执行 `npm ci`，再重新发布。
- 如果界面里找不到发布入口：检查账号登录状态、项目设置里的 Web 发布开关，或改用方式 B。

---

## 三、方式 B：Netlify Drop（最快的外部托管）

适合没有内置发布、或想把 `dist` 直接交给别人托管。

1. 本机执行 `npm run build`。
2. 打开 <https://app.netlify.com/drop>。
3. 把整个 **`dist` 文件夹**拖进页面（不是只拖 `index.html`，也不要把 `assets` 拆开）。
4. 等待上传和部署完成，会得到一个 `https://随机名称.netlify.app` 的网址。
5. 建议注册/登录 Netlify 并认领站点，避免临时站点过期。
6. 在 **Site configuration → Change site name** 改成喜欢的名称，例如 `mistlight-game.netlify.app`。
7. 用无痕窗口打开验收。

免费额度足够这个游戏。WAV 音频会以正确 MIME 类型提供，无需额外配置。

---

## 四、方式 C：其他静态托管

### Vercel

1. 把项目推到 GitHub / GitLab。
2. Vercel → **Add New Project** → 导入仓库。
3. Framework 选 Vite；Build Command 填 `npm run build`；Output Directory 填 `dist`。
4. Deploy，得到 `https://项目名.vercel.app`。

### Cloudflare Pages

1. 连接 Git 仓库。
2. Build command：`npm run build`；Build output directory：`dist`。
3. 保存并部署，得到 `https://项目名.pages.dev`。

### GitHub Pages

完整图文步骤见 **[GITHUB_PAGES.md](GITHUB_PAGES.md)**。仓库已包含 `.github/workflows/deploy.yml`，推送到 `main` 后会自动构建并部署。

简要流程：

1. 在 GitHub 新建 Public 仓库；
2. 本地 `git init`、提交并推送到 `main`；
3. 仓库 **Settings → Pages → Source** 选择 **GitHub Actions**；
4. 在 Actions 里运行 `Deploy to GitHub Pages`；
5. 得到 `https://用户名.github.io/仓库名/`。

项目已使用 `base: './'` 和相对资源路径，放在子路径下也能正常加载。

---

## 五、自定义域名（可选）

以 Netlify / Vercel / Cloudflare 为例：

1. 在托管平台的 **Domains** 里添加你的域名（如 `game.example.com`）。
2. 按平台提示到域名服务商添加 CNAME 或 A 记录。
3. 等待 DNS 生效，平台会自动签发 HTTPS 证书。
4. 用 `https://` 打开验收。

注意：`http` 与 `https`、`www` 与裸域名属于不同来源，`localStorage` 存档不互通。发布后固定使用一个正式地址。

---

## 六、发布后验收清单

用无痕窗口打开公开网址：

- [ ] 标题页正常显示，没有空白；
- [ ] 开始调查 → 地图 → 进入灯塔；
- [ ] 点击第 5 个调查点，听句子正常；
- [ ] 单词手册中读单词、读例句正常；
- [ ] 刷新后进度保留；
- [ ] 手机宽度下没有横向滚动；
- [ ] DevTools Console 没有红色报错；
- [ ] Network 中 `.wav` 请求为 200，`Content-Type: audio/wav`。

---

## 七、更新已发布的游戏

1. 修改代码 / 文本。
2. 如果改了单词或例句，运行 `npm run generate:audio` 重新生成语音。
3. `npm run check && npm run build`。
4. 重新发布或重新上传 `dist/`。

构建产物的文件名带内容哈希，音频 URL 还带内容版本参数，玩家不会一直听到旧缓存。

---

## 八、常见问题

**打开 index.html 是空白**

使用了 `file://`。用 `npm run serve:dist`、`npm run preview`，或发布后的 `https://` 地址打开。不要直接双击。

**页面 404 / 样式丢失**

上传时只传了 `index.html`，或把 `assets/` 放错了层级。必须保持：

```text
dist/
  index.html
  assets/
    index-xxxx.js
    index-xxxx.css
    *.wav
```

**听不到声音**

- 浏览器要求先有点击操作，再播放音频；点一下「读单词 / 听句子」即可。
- 检查右上角声音开关；关闭时游戏会提示「打开声音并朗读」。
- 系统/浏览器音量、静音标签页也要检查。

**玩家进度丢失**

进度保存在当前浏览器的 `localStorage`，按网址隔离。清理浏览器数据、换设备、换成 `www` 或不同域名都会看不到原进度。目前没有云存档。

**首屏加载慢**

首次加载 JS/CSS + 语音文件约 2–3 MB；单词音频是按需加载，第一次点朗读可能有一瞬间延迟。正常网络下无需优化。

**OhMyGame 发布失败且提示 esbuild / EPERM**

通常是 dev server 仍占用 `node_modules/@esbuild/.../esbuild.exe`。停止预览和所有 dev server，运行 `npm ci`，再重新发布。

---

## 九、这个项目发布的边界

- 纯静态、无后端，适合公开分享。
- 无账号系统、无排行榜、无云存档；每个玩家的进度只在自己的浏览器里。
- 若以后需要跨设备存档或排行榜，需要接入 OhMyGame 的云存档 / 排行榜 SDK，再重新发布。
