@echo off
chcp 65001 >nul
echo ================================================
echo    知行法鉴 - 云函数快速部署脚本
echo ================================================
echo.

echo [1/4] 检查项目目录...
cd /d "%~dp0"
if not exist "cloudfunctions\api\index.js" (
    echo ❌ 错误：找不到云函数目录，请确认脚本位于项目根目录
    pause
    exit /b 1
)
echo ✅ 项目目录正确

echo.
echo [2/4] 检查配置文件...
if exist "cloudfunctions\api\config.json" (
    echo ✅ 找到 config.json 配置文件
) else (
    echo ⚠️  警告：config.json 不存在，将在云端使用默认配置
)

if exist "cloudbaserc.json" (
    echo ✅ 找到 cloudbaserc.json 配置文件
) else (
    echo ❌ 错误：cloudbaserc.json 不存在
    pause
    exit /b 1
)

echo.
echo [3/4] 显示优化摘要...
echo ----------------------------------------
echo 优化项目：
echo   • API Key: 已修复
echo   • max_tokens: 2000 → 800
echo   • temperature: 0.7 → 0.3
echo   • 消息历史: 全部 → 最后1条
echo   • 提示词: 极简化
echo   • 超时设置: 20秒（API）/ 60秒（云函数）
echo ----------------------------------------

echo.
echo [4/4] 部署说明
echo ================================================
echo 请按照以下步骤完成部署：
echo.
echo 方式一：微信开发者工具（推荐）
echo   1. 打开微信开发者工具
echo   2. 右键点击 cloudfunctions/api 文件夹
echo   3. 选择"上传并部署：云端安装依赖"
echo   4. 等待部署完成（约1-2分钟）
echo.
echo 方式二：修改云函数超时配置（重要！）
echo   1. 访问：https://console.cloud.tencent.com/tcb
echo   2. 选择环境：wx1ad31ff8ed13f4e3
echo   3. 云函数 → api → 函数配置 → 编辑
echo   4. 将"执行超时时间"改为 60秒
echo   5. 保存配置
echo.
echo ⚠️  注意：如果不修改云端超时配置，仍会出现3秒超时！
echo ================================================

echo.
echo 是否打开腾讯云开发控制台？(Y/N)
set /p open_console=
if /i "%open_console%"=="Y" (
    start https://console.cloud.tencent.com/tcb/env/index?envId=wx1ad31ff8ed13f4e3
    echo ✅ 已打开控制台，请按照上述步骤修改超时配置
)

echo.
echo 是否查看详细修复指南？(Y/N)
set /p open_guide=
if /i "%open_guide%"=="Y" (
    if exist "云函数超时修复指南.md" (
        start "" "云函数超时修复指南.md"
    ) else (
        echo ⚠️  找不到修复指南文件
    )
)

echo.
echo ================================================
echo 部署准备完成！
echo 请在微信开发者工具中完成上传部署操作
echo ================================================
pause
