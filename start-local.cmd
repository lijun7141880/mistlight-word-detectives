@echo off
chcp 65001 >nul
cd /d "%~dp0"
if not exist "dist\index.html" (
  echo 未找到 dist\index.html，请先运行 npm run build。
  pause
  exit /b 1
)
echo 正在启动本地预览，请不要关闭这个窗口...
node scripts\serve-dist.mjs --open
pause
