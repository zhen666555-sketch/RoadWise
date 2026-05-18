// app.js

App({
  onLaunch: function () {
    if (!wx.cloud) {
      console.error("请使用 2.2.3 或以上的基础库以使用云能力");
    } else {
      // 尝试初始化云开发，如果环境不存在则使用默认环境
      try {
        wx.cloud.init({
          // 不指定env，使用默认环境
          traceUser: true,
        });
        console.log('云开发初始化成功');
        this.globalData.cloudEnvReady = true;
      } catch (error) {
        console.error('云开发初始化失败:', error);
        // 即使云开发初始化失败，也继续运行应用
        this.globalData.cloudEnvReady = false;
      }
    }
  },
  
  // 全局数据
  globalData: {
    cloudEnvReady: false,
    useOfflineMode: false
  },
  
  // 检查云环境是否可用
  checkCloudEnv() {
    return new Promise((resolve) => {
      if (!this.globalData.cloudEnvReady) {
        console.log('云开发环境未初始化');
        resolve(false);
        return;
      }
      
      wx.cloud.callFunction({
        name: 'api',
        data: { action: 'ping' },
        success: () => {
          console.log('云环境可用');
          this.globalData.cloudEnvReady = true;
          this.globalData.useOfflineMode = false;
          resolve(true);
        },
        fail: (err) => {
          console.log('云环境不可用，使用离线模式:', err);
          this.globalData.cloudEnvReady = false;
          this.globalData.useOfflineMode = true;
          resolve(false);
        }
      });
    });
  }
});