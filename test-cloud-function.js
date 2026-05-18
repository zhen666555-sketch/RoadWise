// 云函数超时配置验证脚本
// 在微信开发者工具的控制台中运行此脚本

console.log('='.repeat(50));
console.log('云函数配置验证工具');
console.log('='.repeat(50));

// 测试云函数是否可达
console.log('\n[测试 1/3] 测试云函数连接...');
wx.cloud.callFunction({
  name: 'api',
  data: { action: 'ping' },
  success: (res) => {
    console.log('✅ 云函数连接成功:', res);
    console.log('响应数据:', res.result);
  },
  fail: (err) => {
    console.error('❌ 云函数连接失败:', err);
  }
});

// 测试简短请求（应该能在3秒内完成）
console.log('\n[测试 2/3] 测试快速响应（简短描述）...');
const startTime = Date.now();
wx.cloud.callFunction({
  name: 'api',
  data: {
    action: 'analyzeTrafficCase',
    messages: [
      { role: 'user', content: '追尾事故' }
    ]
  },
  timeout: 28000,
  success: (res) => {
    const duration = ((Date.now() - startTime) / 1000).toFixed(2);
    console.log(`✅ 测试成功，耗时: ${duration}秒`);
    console.log('响应数据:', res.result);
    
    if (duration < 3) {
      console.log('🎉 响应速度优秀！完全在3秒限制内');
    } else if (duration < 10) {
      console.log('✅ 响应速度良好');
    } else {
      console.log('⚠️  响应较慢，建议进一步优化');
    }
  },
  fail: (err) => {
    const duration = ((Date.now() - startTime) / 1000).toFixed(2);
    console.error(`❌ 测试失败，耗时: ${duration}秒`);
    console.error('错误信息:', err);
    
    if (err.errMsg && err.errMsg.includes('timeout')) {
      if (duration < 5) {
        console.error('⚠️  错误：云函数仍然是3秒超时！');
        console.error('📋 解决方案：');
        console.error('   1. 访问：https://console.cloud.tencent.com/tcb/env/index?envId=wx1ad31ff8ed13f4e3');
        console.error('   2. 云函数 → api → 函数配置');
        console.error('   3. 将"执行超时时间"改为 60秒');
      } else {
        console.error('⚠️  错误：请求超时，但超时时间已延长');
        console.error('建议：进一步优化请求或增加超时时间');
      }
    }
  }
});

// 延迟测试详细请求
setTimeout(() => {
  console.log('\n[测试 3/3] 测试正常请求（详细描述）...');
  const startTime2 = Date.now();
  wx.cloud.callFunction({
    name: 'api',
    data: {
      action: 'analyzeTrafficCase',
      messages: [
        { role: 'user', content: '我在十字路口发生了追尾事故，对方突然急刹车，我来不及反应撞了上去，请问责任如何划分？' }
      ]
    },
    timeout: 28000,
    success: (res) => {
      const duration = ((Date.now() - startTime2) / 1000).toFixed(2);
      console.log(`✅ 详细测试成功，耗时: ${duration}秒`);
      console.log('响应数据:', res.result);
      
      console.log('\n' + '='.repeat(50));
      console.log('🎉 所有测试通过！');
      console.log('='.repeat(50));
      console.log('优化效果：');
      console.log(`  • 响应时间: ${duration}秒`);
      console.log('  • 云函数状态: 正常');
      console.log('  • AI 分析: 正常');
      console.log('='.repeat(50));
    },
    fail: (err) => {
      const duration = ((Date.now() - startTime2) / 1000).toFixed(2);
      console.error(`❌ 详细测试失败，耗时: ${duration}秒`);
      console.error('错误信息:', err);
      
      console.log('\n' + '='.repeat(50));
      console.log('❌ 测试未完全通过');
      console.log('='.repeat(50));
      console.log('建议检查：');
      console.log('  1. 云函数是否已重新部署？');
      console.log('  2. 云端超时配置是否已修改为60秒？');
      console.log('  3. DeepSeek API Key 是否正确？');
      console.log('  4. 网络连接是否正常？');
      console.log('='.repeat(50));
    }
  });
}, 3000);

console.log('\n💡 提示：');
console.log('  - 测试将在 3 秒内自动完成');
console.log('  - 请在控制台中查看详细结果');
console.log('  - 如果测试失败，请按照提示进行修复');
console.log('='.repeat(50));
