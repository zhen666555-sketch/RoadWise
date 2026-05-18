// pages/chatBot/chatBot.js
// AI聊天页面逻辑文件
Page({
  /**
   * 页面的初始数据
   */
  data: {
    chatMode: "bot", // bot 表示使用agent，model 表示使用大模型
    showBotAvatar: true, // 是否在对话框左侧显示头像
    messages: [], // 聊天消息列表
    inputValue: '', // 输入框内容
    isLoading: false, // 是否正在加载
    scrollIntoView: '', // 滚动到指定消息
    showSubmitBtn: false, // 是否显示提交按钮
    
    // 法律分析结果
    analysisResult: {
      show: false,
      caseAnalysis: '',      // 案件分析
      responsibility: '',    // 责任划分
      penalty: '',           // 参考判罚
      law: '',               // 法律条例
      suggestion: '',        // 专业建议
      disclaimer: ''         // 免责声明
    },
    
    // DeepSeek API 配置
    deepseek: {
      apiKey: 'sk-2964f23effab4bce92083a37ab769555',
      model: 'deepseek-chat'
    }
  },

  /**
   * 生命周期函数--监听页面加载
   */
  onLoad(options) {
    // 检查云环境是否可用
    this.checkCloudEnv();
    
    // 初始化时添加欢迎消息
    const welcomeMessage = {
      role: 'ai',
      content: '您好！我是知行法鉴AI助手小只，请详细描述您的交通事故情况，包括时间、地点、车辆类型、事故经过等，我将为您提供专业的法律分析和建议。',
      timestamp: this.formatTime(new Date())
    };
    
    this.setData({
      messages: [welcomeMessage],
      showSubmitBtn: false
    });
    
    // 初始化欢迎消息的逐字显示
    this.startTypingEffect(0, welcomeMessage.content);
  },

  /**
   * 检查云环境是否可用
   */
  checkCloudEnv() {
    wx.cloud.callFunction({
      name: 'api',
      data: { action: 'ping' },
      success: (res) => {
        console.log('云环境可用', res);
      },
      fail: (err) => {
        console.error('云环境不可用:', err);
        wx.showToast({
          title: '云服务暂时不可用',
          icon: 'none'
        });
      }
    });
  },

  /**
   * 生命周期函数--监听页面初次渲染完成
   */
  onReady() {},

  // 格式化时间显示
  formatTime(date) {
    const hours = date.getHours().toString().padStart(2, '0');
    const minutes = date.getMinutes().toString().padStart(2, '0');
    return `${hours}:${minutes}`;
  },

  // 处理输入框内容变化
  onInput(e) {
    const value = e.detail.value;
    this.setData({
      inputValue: value,
      showSubmitBtn: this.data.isLoading ? false : (value.trim().length > 0 || this.data.messages.some(msg => msg.role === 'user'))
    });
  },

  // 上传图片功能
  onUploadImage() {
    // 如果正在加载中，则不允许上传
    if (this.data.isLoading) return;
    
    wx.chooseMedia({
      count: 1,
      mediaType: ['image'],
      sourceType: ['album', 'camera'],
      success: (res) => {
        const tempFilePath = res.tempFiles[0].tempFilePath;
        const cloudPath = `uploads/${Date.now()}-${Math.floor(Math.random() * 1000)}.jpg`;

        wx.showLoading({ title: '上传中...' });
        
        wx.cloud.uploadFile({
          cloudPath: cloudPath,
          filePath: tempFilePath,
          success: (uploadRes) => {
            const fileID = uploadRes.fileID;
            // 将图片添加到消息中
            const imageMessage = {
              role: 'user',
              content: '[图片]',
              image: fileID,
              timestamp: this.formatTime(new Date())
            };
            
            this.setData({
              messages: [...this.data.messages, imageMessage],
              showSubmitBtn: true // 有用户消息后显示提交按钮
            });
            
            wx.hideLoading();
            wx.showToast({
              title: '图片上传成功',
              icon: 'success'
            });
          },
          fail: (err) => {
            console.error('文件上传失败', err);
            wx.hideLoading();
            wx.showToast({
              title: '文件上传失败',
              icon: 'none'
            });
          }
        });
      },
      fail: (err) => {
        console.error('选择文件失败', err);
        wx.showToast({
          title: '选择文件失败',
          icon: 'none'
        });
      }
    });
  },

  // 测试功能 - 填充示例内容
  onTestFunction() {
    const demo = '测试：我在十字路口发生了追尾事故，对方突然急刹车，我来不及反应撞了上去。';
    this.setData({ 
      inputValue: demo,
      showSubmitBtn: true
    });
  },

  // 提交消息进行AI分析
  onSubmit() {
    // 检查是否可以提交
    const hasInput = this.data.inputValue.trim().length > 0;
    const hasUserMessages = this.data.messages.some(msg => msg.role === 'user');
    
    if (!hasInput && !hasUserMessages) {
      wx.showToast({ title: '请输入内容', icon: 'none' });
      return;
    }
    
    if (this.data.isLoading) return;
    
    // 如果有输入内容，则添加到消息中
    if (hasInput) {
      const userMessage = { 
        role: 'user', 
        content: this.data.inputValue.trim(),
        timestamp: this.formatTime(new Date())
      };
      
      this.setData({
        messages: [...this.data.messages, userMessage],
        inputValue: '',
        isLoading: true,
        showSubmitBtn: false, // 提交时隐藏按钮
        scrollIntoView: `msg-${this.data.messages.length}`
      });
    } else {
      // 没有新输入，但有用户消息，直接分析
      this.setData({
        isLoading: true,
        showSubmitBtn: false // 提交时隐藏按钮
      });
    }
    
    // 构建消息列表发送给云函数
    // 只发送用户的消息，不需要过滤
    const userMessages = this.data.messages
      .filter(msg => msg.role === 'user')
      .map(msg => ({
        role: 'user',
        content: msg.content
      }));
    
    // 获取最后一张图片（如果有的话）
    const imageMessages = this.data.messages.filter(msg => msg.image);
    const lastImage = imageMessages.length > 0 ? imageMessages[imageMessages.length - 1].image : null;
    
    console.log('发送给云函数的数据:', {
      action: 'analyzeTrafficCase',
      messages: userMessages,
      imageUrl: lastImage
    });
    
    // 调用云函数进行分析
    wx.cloud.callFunction({
      name: 'api',
      data: {
        action: 'analyzeTrafficCase',
        messages: userMessages,
        imageUrl: lastImage
      },
      timeout: 28000, // 设置28秒超时，给云函数留出处理时间
      success: (res) => {
        console.log('云函数调用成功:', res);
        if (res.result && res.result.success) {
          const aiContent = res.result.data.analysis || 'AI回复内容';
          const analysisData = res.result.data.parsed || {};
          
          // 将分析结果附加到AI消息上
          const aiMessage = { 
            role: 'ai', 
            content: aiContent,
            timestamp: this.formatTime(new Date()),
            analysis: analysisData // 添加分析数据
          };
          
          // 添加消息到列表
          const newMessages = [...this.data.messages, aiMessage];
          this.setData({
            messages: newMessages,
            isLoading: false,
            showSubmitBtn: true,
            scrollIntoView: `msg-${newMessages.length - 1}`
          });
          
          // 开始逐字显示效果
          this.startTypingEffect(newMessages.length - 1, aiContent);
        } else {
          console.error('云函数返回错误:', res.result);
          // 如果有降级数据，使用降级数据
          if (res.result && res.result.fallback) {
            this.showFallbackResponse(res.result);
          } else {
            this.offlineMockReply();
          }
        }
      },
      fail: (err) => {
        console.error('云函数调用失败:', err);
        // 显示友好的错误提示
        let errorMsg = 'AI分析失败，请稍后重试';
        if (err.errMsg && err.errMsg.includes('timeout')) {
          errorMsg = 'AI分析超时，请简化描述后重试';
        } else if (err.errMsg && err.errMsg.includes('network')) {
          errorMsg = '网络连接失败，请检查网络后重试';
        }
        
        wx.showToast({
          title: errorMsg,
          icon: 'none',
          duration: 3000
        });
        
        this.offlineMockReply();
      }
    });
  },

  /**
   * 逐字显示效果 - 模拟打字机效果
   * @param {number} messageIndex - 消息在列表中的索引
   * @param {string} fullContent - 完整的消息内容
   */
  startTypingEffect(messageIndex, fullContent) {
    let currentIndex = 0;
    const typingSpeed = 30; // 每个字符的显示间隔（毫秒）
    
    const typeNextChar = () => {
      if (currentIndex <= fullContent.length) {
        const displayContent = fullContent.substring(0, currentIndex);
        
        // 更新对应消息的显示内容
        const updatedMessages = [...this.data.messages];
        updatedMessages[messageIndex] = {
          ...updatedMessages[messageIndex],
          displayContent: displayContent
        };
        
        this.setData({
          messages: updatedMessages
        });
        
        currentIndex++;
        
        // 继续下一个字符
        setTimeout(typeNextChar, typingSpeed);
      }
    };
    
    // 开始逐字显示
    typeNextChar();
  },

  /**
   * 生命周期函数--监听页面显示
   */
  onShow() {},

  /**
   * 生命周期函数--监听页面隐藏
   */
  onHide() {},

  /**
   * 生命周期函数--监听页面卸载
   */
  onUnload() {},

  /**
   * 页面相关事件处理函数--监听用户下拉动作
   */
  onPullDownRefresh() {},

  /**
   * 页面上拉触底事件的处理函数
   */
  onReachBottom() {},

  /**
   * 用户点击右上角分享
   */
  onShareAppMessage() {},

  // 离线模式下的模拟回复
  offlineMockReply() {
    const mock = '您好！我是知行法鉴AI助手，请详细描述您的交通事故情况，包括时间、地点、车辆类型、事故经过等，我将为您提供专业的法律分析和建议。\n\n【AI离线模式】这是模拟的交通事故分析，仅供体验。判罚与法律请以官方为准。\n\n案件分析：根据您描述的情况，这是一起典型的追尾事故。\n\n责任划分：根据《道路交通安全法》相关规定，后车应与前车保持安全距离，未保持安全距离导致追尾的，后车承担主要责任。\n\n参考判罚：可能会面临罚款200元，记3分的处罚。\n\n相关法律条例：《道路交通安全法》第四十三条规定，同车道行驶的机动车，后车应当与前车保持足以采取紧急制动措施的安全距离。\n\n专业建议：建议保留现场照片、行车记录仪视频等证据，配合交警处理。';
    
    const analysisData = {
      caseAnalysis: '根据您描述的情况，这是一起典型的追尾事故。',
      responsibility: '根据《道路交通安全法》相关规定，后车应与前车保持安全距离，未保持安全距离导致追尾的，后车承担主要责任。',
      penalty: '可能会面临罚款200元，记3分的处罚。',
      law: '《道路交通安全法》第四十三条规定，同车道行驶的机动车，后车应当与前车保持足以采取紧急制动措施的安全距离。',
      suggestion: '建议保留现场照片、行车记录仪视频等证据，配合交警处理。',
      disclaimer: '此分析仅供参考，具体判罚以交警部门认定和法院判决为准。建议咨询专业律师获取更详细的法律意见。'
    };
    
    const aiMessage = { 
      role: 'ai', 
      content: mock,
      timestamp: this.formatTime(new Date()),
      analysis: analysisData // 添加分析数据
    };
    
    // 添加消息到列表
    const newMessages = [...this.data.messages, aiMessage];
    this.setData({
      messages: newMessages,
      isLoading: false,
      showSubmitBtn: true,
      scrollIntoView: `msg-${newMessages.length - 1}`
    });
    
    // 开始逐字显示效果
    this.startTypingEffect(newMessages.length - 1, mock);
  },

  // 显示降级响应（当API调用失败时的备用方案）
  showFallbackResponse(result) {
    const fallback = result.fallback;
    const aiMessage = { 
      role: 'ai', 
      content: fallback.analysis,
      timestamp: this.formatTime(new Date()),
      analysis: fallback.parsed // 添加分析数据
    };
    
    // 添加消息到列表
    const newMessages = [...this.data.messages, aiMessage];
    this.setData({
      messages: newMessages,
      isLoading: false,
      showSubmitBtn: true,
      scrollIntoView: `msg-${newMessages.length - 1}`
    });
    
    // 开始逐字显示效果
    this.startTypingEffect(newMessages.length - 1, fallback.analysis);
    
    // 显示错误提示
    wx.showToast({
      title: result.error || 'AI服务暂时不可用',
      icon: 'none',
      duration: 3000
    });
  },

  // 滚动到顶部
  scrollToTop() {
    this.setData({
      scrollIntoView: 'msg-0'
    });
  },

  // 滚动到分析结果
  scrollToAnalysis() {
    this.setData({
      scrollIntoView: 'analysis-result'
    });
  },

  // 清空聊天记录
  onClearChat() {
    wx.showModal({
      title: '确认清空',
      content: '确定要清空所有聊天记录吗？',
      success: (res) => {
        if (res.confirm) {
          const welcomeMessage = {
            role: 'ai',
            content: '您好！我是知行法鉴AI助手，请详细描述您的交通事故情况，包括时间、地点、车辆类型、事故经过等，我将为您提供专业的法律分析和建议。',
            timestamp: this.formatTime(new Date())
          };
          
          this.setData({
            messages: [welcomeMessage],
            showSubmitBtn: false
          });
          
          // 初始化欢迎消息的逐字显示
          this.startTypingEffect(0, welcomeMessage.content);
        }
      }
    });
  }
});