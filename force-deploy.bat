@echo off
chcp 65001 >nul
echo ================================================
echo    强制更新云函数超时配置
echo ================================================
echo.

echo [重要提示]
echo 此脚本将指导您完成云函数配置的强制更新
echo.

echo [当前问题]
echo 云函数超时时间仍为 3 秒，需要修改为 60 秒
echo.

echo [解决方案]
echo ----------------------------------------
echo 方案 A：通过微信开发者工具部署（推荐）
echo   1. 打开微信开发者工具
echo   2. 右键 cloudfunctions\api 文件夹
echo   3. 选择 "删除云端文件"
echo   4. 确认删除
echo   5. 再次右键 cloudfunctions\api 文件夹
echo   6. 选择 "上传并部署：云端安装依赖"
echo   7. 等待部署完成
echo.
echo 方案 B：通过控制台配置（最有效）
echo   1. 已为您打开控制台
echo   2. 云函数 → api → 函数配置 → 编辑
echo   3. 执行超时时间：3 → 60
echo   4. 保存
echo ----------------------------------------

echo.
echo 按任意键打开控制台...
pause >nul
start https://console.cloud.tencent.com/tcb/scf/index?envId=wx1ad31ff8ed13f4e3

echo.
echo ================================================
echo 配置修改完成后，请运行测试脚本验证
echo ================================================
pause
