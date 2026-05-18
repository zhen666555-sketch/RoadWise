// DeepSeek API 调用模块
const https = require('https')

// DeepSeek API 配置参数
const DEEPSEEK_CONFIG = {
  apiKey: 'sk-7bc6e3134076453d8b1593c84576cae5',
  baseUrl: 'https://api.deepseek.com/v1',
  model: 'deepseek-chat',
  timeout: 20000, // 20秒超时，适配云函数3秒限制时需要快速响应
  maxTokens: 800, // 大幅减少token以加快响应（原2000）
  temperature: 0.3 // 降低随机性提高速度
}

/**
 * 调用 DeepSeek API - 核心AI接口调用函数
 * @param {Array} messages - 消息列表，包含系统提示和用户消息
 * @returns {Promise<string>} - API 返回的内容
 */
function callDeepSeekAPI(messages) {
  return new Promise((resolve, reject) => {
    // 优化：极简配置以获得最快响应
    const postData = JSON.stringify({
      model: DEEPSEEK_CONFIG.model,
      messages: messages,
      temperature: DEEPSEEK_CONFIG.temperature,
      max_tokens: DEEPSEEK_CONFIG.maxTokens,
      stream: false
    })

    // HTTPS请求配置
    const options = {
      hostname: 'api.deepseek.com',
      port: 443,
      path: '/v1/chat/completions',
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${DEEPSEEK_CONFIG.apiKey}`,
        'Content-Length': Buffer.byteLength(postData)
      },
      timeout: DEEPSEEK_CONFIG.timeout
    }

    // 发起HTTPS请求
    const req = https.request(options, (res) => {
      let data = ''

      // 接收数据块
      res.on('data', (chunk) => {
        data += chunk
      })

      // 请求完成处理
      res.on('end', () => {
        try {
          console.log('DeepSeek API 响应状态码:', res.statusCode)
          console.log('DeepSeek API 响应头:', res.headers)
          
          const response = JSON.parse(data)
          
          // 处理API返回的错误
          if (response.error) {
            console.error('DeepSeek API 错误:', response.error)
            
            // 处理特定的错误类型
            const errorMessage = response.error.message || JSON.stringify(response.error)
            const errorCode = response.error.code || 'unknown'
            
            // 创建包含错误类型的错误对象
            const error = new Error(errorMessage)
            error.code = errorCode
            error.type = response.error.type || 'unknown_error'
            
            // 特殊处理余额不足的情况
            if (errorMessage.includes('Insufficient Balance') || errorCode === 'insufficient_balance') {
              error.isBalanceError = true
            }
            
            reject(error)
            return
          }

          // 处理正常响应
          if (response.choices && response.choices.length > 0) {
            resolve(response.choices[0].message.content)
          } else {
            console.error('DeepSeek API 返回格式异常:', response)
            reject(new Error('DeepSeek API 返回格式异常'))
          }
        } catch (parseError) {
          console.error('解析 DeepSeek API 响应失败:', parseError)
          console.error('原始响应数据:', data)
          reject(new Error(`解析 DeepSeek API 响应失败: ${parseError.message}`))
        }
      })
    })

    // 网络错误处理
    req.on('error', (error) => {
      console.error('DeepSeek API 请求失败:', error)
      const err = new Error(`DeepSeek API 请求失败: ${error.message}`)
      err.isNetworkError = true
      reject(err)
    })

    // 设置超时（使用配置的超时时间）
    req.setTimeout(DEEPSEEK_CONFIG.timeout, () => {
      console.error('DeepSeek API 请求超时')
      req.destroy()
      const err = new Error('DeepSeek API 请求超时（20秒）')
      err.isTimeout = true
      reject(err)
    })

    req.write(postData)
    req.end()
  })
}

// 导出函数供其他模块使用
module.exports = {
  callDeepSeekAPI
}