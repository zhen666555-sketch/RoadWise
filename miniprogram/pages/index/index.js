// pages/index/index.js
// 首页页面逻辑文件
Page({
  // 页面数据
  data: {
  },
  
  // 跳转到AI聊天页面
  goChatBot: function () {
    wx.navigateTo({
      url: "/pages/chatBot/chatBot",
    });
  },
});