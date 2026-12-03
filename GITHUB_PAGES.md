# 发布到 GitHub Pages：详细步骤

本项目已包含 GitHub Actions 工作流 [.github/workflows/deploy.yml](.github/workflows/deploy.yml)，推送到 GitHub 后会自动构建 `dist/` 并部署到 Pages。你只需要准备账号、仓库和一次推送。

最终地址：

```text
https://<你的用户名>.github.io/<仓库名>/
```

如果仓库名是 `<用户名>.github.io`，则地址是 `https://<用户名>.github.io/`。

> GitHub Pages 对 **公开仓库** 免费；私有仓库使用 Pages 需要 GitHub Pro/Team 等付费方案。公开仓库的 Actions 额度也足够这个项目。

---

## 一、准备工作

需要：

- GitHub 账号：<https://github.com/>
- 本机已安装 Git：命令行执行 `git --version` 能看到版本号
- 项目能在本地构建：

```bash
npm install
npm run check
npm run build
```

确认 `dist/index.html` 存在。`dist/` 不会被提交（`.gitignore` 已忽略），GitHub Actions 会在云端重新构建。

---

## 二、创建 GitHub 仓库

1. 登录 GitHub，右上角 **+** → **New repository**。
2. Repository name 填例如 `mistlight-word-detectives`。
3. 选择 **Public**（公开仓库才能免费使用 Pages）。
4. **不要**勾选 “Add a README file / Add .gitignore / Choose a license”，避免和本地文件冲突。
5. 点击 **Create repository**。
6. 复制页面上的仓库地址，例如：

```text
https://github.com/你的用户名/mistlight-word-detectives.git
```

---

## 三、把本地项目推送到 GitHub

在**项目根目录**（包含 `package.json` 的目录）打开终端。

### 1. 初始化并提交

```bash
git init
git add .
git commit -m "feat: Mistlight word detective game"
git branch -M main
```

如果 Git 提示需要配置身份：

```bash
git config user.name "你的名字"
git config user.email "你的邮箱"
```

### 2. 关联远程仓库

```bash
git remote add origin https://github.com/你的用户名/mistlight-word-detectives.git
```

### 3. 推送

```bash
git push -u origin main
```

第一次推送会要求登录：

- **最简单**：安装 Git for Windows 时自带 Git Credential Manager，推送会弹出浏览器登录 GitHub，授权即可。
- **使用 Token**：GitHub → Settings → Developer settings → Personal access tokens → 生成有 `repo` 权限的 token，在密码提示处粘贴 token（不是 GitHub 登录密码）。
- **使用 SSH**：把本机公钥添加到 GitHub → Settings → SSH and GPG keys，然后把远程地址改成 `git@github.com:你的用户名/仓库名.git`。

推送成功后刷新 GitHub 仓库页面，应能看到 `src/`、`package.json`、`public`（如有）、`README.md` 和 `.github/workflows/deploy.yml`。

> `node_modules/`、`dist/`、`playtest-shots/` 不会上传，这是正常的；构建在 GitHub 上进行。

---

## 三·补充：不想敲命令？用 GitHub Desktop

如果你不熟悉终端，可以用 GitHub 官方图形客户端完成同样的推送：

1. 下载安装 **GitHub Desktop**：<https://desktop.github.com/>，登录 GitHub 账号。
2. 菜单 **File → Add local repository**，选择本项目根目录（包含 `package.json` 的文件夹）。
3. 如果提示 “This directory does not appear to be a Git repository”，点击 **create a repository**：
   - Name 填 `mistlight-word-detectives`；
   - 不勾选 “Initialize with README”；
   - Git ignore 选 **None**（项目已有自己的 `.gitignore`）；
   - License 选 **None**；
   - 点击 **Create Repository**。
4. 左侧会列出所有变更文件。左下角 Summary 填 `feat: Mistlight word detective game`，点击 **Commit to main**。
5. 顶部点击 **Publish repository**：
   - 取消勾选 **Keep this code private**（公开仓库才能免费使用 Pages）；
   - 点击 **Publish Repository**。
6. 推送完成后，按下面的“开启 GitHub Pages”继续。

---

## 四、开启 GitHub Pages

> 建议先开启 Pages，再推送代码；如果已经推送且 Actions 失败，按本节开启 Pages 后在 Actions 里重新运行工作流即可。

1. 打开仓库页面 → **Settings**（顶部菜单）。
2. 左侧选择 **Pages**。
3. 在 **Build and deployment** 下，把 **Source** 改成 **GitHub Actions**。
4. 如果页面提示选择模板，不用选；本仓库已经带有工作流。
5. 回到仓库顶部的 **Actions** 标签：
   - 应该能看到 `Deploy to GitHub Pages` 工作流正在运行（推送触发的）；
   - 如果没有自动运行，点进工作流 → **Run workflow** → 选择 `main` → 运行。
6. 等待 `build` 和 `deploy` 两个 job 都变成绿色勾。
7. 在 **Actions → Deploy to GitHub Pages** 的部署 job 里，或 **Settings → Pages** 顶部，能看到公开网址：

```text
https://你的用户名.github.io/仓库名/
```

8. 打开网址验收。

第一次部署可能需要 1–3 分钟；之后每次推送 `main` 会自动更新。

---

## 五、验证发布结果

用**无痕窗口**打开公开网址：

- 标题页正常显示，没有空白；
- 能进入地图、灯塔和第五关；
- 第 5 关「听句子」正常；
- 单词手册「读单词 / 读例句」正常；
- 刷新后进度保留；
- 手机宽度无横向滚动；
- DevTools → Console 没有红色报错；
- DevTools → Network 中 `.wav` 请求是 200，类型 `audio/wav`。

如果页面空白，先看 Actions 是否成功，再看浏览器 Console 的具体报错。

---

## 六、更新已发布的游戏

修改代码或文案后：

```bash
npm run check
npm run build
git add .
git commit -m "update: ..."
git push
```

如果修改了 `src/data/words.ts` 里的单词或例句，先重新生成语音：

```bash
npm run generate:audio
npm run check
npm run build
```

推送后 GitHub Actions 会自动重新构建并部署，网址不变。构建产物的 JS/CSS 带哈希，音频 URL 带内容版本，玩家不会一直拿到旧资源。

---

## 七、自定义域名（可选）

1. 仓库 **Settings → Pages → Custom domain**，填入例如 `game.example.com`。
2. 到域名服务商添加 DNS：
   - 子域名：添加 CNAME，指向 `你的用户名.github.io`；
   - 裸域名：添加四条 A 记录，指向：
     - `185.199.108.153`
     - `185.199.109.153`
     - `185.199.110.153`
     - `185.199.111.153`
3. 等待 DNS 生效（可能几分钟到几小时）。
4. 回到 Pages 勾选 **Enforce HTTPS**。
5. 用新域名打开验收。

注意：`http` / `https`、`www` / 裸域名是不同来源，`localStorage` 存档不互通；固定使用一个正式地址。

---

## 八、备选：手动发布 dist 到 gh-pages 分支

如果不想用 Actions，也可以手动发布：

```bash
npm run build
npx gh-pages -d dist
```

或者在本地把 `dist` 强制推送到分支：

```bash
git subtree push --prefix dist origin gh-pages
```

然后在 **Settings → Pages → Source** 选择 **Deploy from a branch**，分支选 `gh-pages`，目录选 `/ (root)`。

这种方式每次更新都要手动构建和推送，不如 Actions 方便，但适合一次性发布。

---

## 九、常见问题

**Actions 失败：npm ci 报 lockfile 不一致**

在本地执行 `npm install`，提交更新后的 `package-lock.json`，再推送。

**Actions 失败：tsc 报错**

本地先运行 `npm run check`，修复类型错误后再推送。

**页面 404**

- 确认 Settings → Pages → Source 是 **GitHub Actions**；
- 确认 Actions 的 deploy job 成功；
- 确认访问地址包含仓库名（项目站点），不要漏掉末尾斜杠。

**页面空白 / 资源 404**

- 确认 Actions 上传的是 `dist/`，而不是仓库根目录；
- 本项目 `vite.config.mjs` 使用 `base: './'`，不需要改成 `/仓库名/`；如果以后改了 base，请改回相对路径。

**私有仓库无法使用 Pages**

GitHub Pages 对私有仓库需要付费方案。把仓库改为 Public，或升级账号。

**音频没有声音**

- 浏览器要求点击后才能播放；点一下「读单词 / 听句子」。
- 检查页面右上角声音开关。
- 检查 Actions 构建产物中是否包含 56 个 `.wav`（`dist/assets/`）。

**玩家进度丢失**

进度保存在当前浏览器的 `localStorage`，按网址隔离。无痕模式、清理浏览器数据、换设备或换域名都不会保留。当前没有云存档。

**想改仓库名**

改名后 Pages 地址会变成新仓库名；旧地址可能失效，需重新分享。GitHub 会自动更新 Actions 配置，无需改代码。

---

## 十、发布检查清单

- [ ] 仓库是 Public（或账号支持私有 Pages）
- [ ] `.github/workflows/deploy.yml` 已推送
- [ ] Settings → Pages → Source = GitHub Actions
- [ ] Actions 的 build 和 deploy 都成功
- [ ] 公开网址无痕打开正常
- [ ] 第 5 关听句子正常
- [ ] 刷新后进度保留
- [ ] 手机宽度无横向滚动
- [ ] Console 无报错
