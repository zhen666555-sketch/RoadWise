// 云函数入口文件
const cloud = require('wx-server-sdk')

// 添加错误处理和日志记录
try {
  cloud.init()
  console.log('云开发初始化成功')
} catch (error) {
  console.error('云开发初始化失败:', error)
  throw error
}

// 引入 DeepSeek API 调用函数
const { callDeepSeekAPI } = require('./deepseek')

// 云函数主入口
exports.main = async (event, context) => {
  const { action, messages, imageUrl } = event
  
  try {
    console.log('收到请求:', { action, messagesCount: messages?.length, hasImageUrl: !!imageUrl })
    
    switch (action) {
      case 'analyzeTrafficCase':
        return await analyzeTrafficCase(messages, imageUrl)
      case 'ping':
        return {
          success: true,
          data: 'pong'
        }
      default:
        return {
          success: false,
          error: '未知的操作类型'
        }
    }
  } catch (error) {
    console.error('API调用错误:', error)
    return {
      success: false,
      error: error.message || '服务器内部错误'
    }
  }
}

// 分析交通案件 - 核心业务逻辑
async function analyzeTrafficCase(messages, imageUrl) {
  try {
    // 极简提示词，减少token消耗，加快响应
    const systemPrompt = `你是交通法律顾问。简洁回复，格式：
**案件分析：**[分析]
**责任划分：**[责任]
**参考判罚：**[判罚]
**法律条例：**[法条]
**建议：**[建议]
**免责：**仅供参考，以交警认定为准。`

    // 构建消息列表 - 只取最后1条用户消息
    const apiMessages = [
      { role: 'system', content: systemPrompt }
    ]
    
    // 只取最后1条用户消息，极大缩短上下文
    const lastMessage = messages[messages.length - 1]
    if (lastMessage && lastMessage.role === 'user' && lastMessage.content) {
      apiMessages.push({
        role: 'user',
        content: lastMessage.content
      })
    }

    // 如果有图片，添加到消息中
    if (imageUrl) {
      apiMessages.push({
        role: 'user',
        content: `分析图片：${imageUrl}`
      })
    }

    console.log('发送给DeepSeek API的消息数:', apiMessages.length)

    // 调用 DeepSeek API
    const response = await callDeepSeekAPI(apiMessages)
    
    console.log('DeepSeek API 返回成功')
    
    // 解析回复内容
    const analysis = parseTrafficAnalysis(response)
    
    return {
      success: true,
      data: {
        analysis: response,
        parsed: analysis
      }
    }
  } catch (error) {
    console.error('交通案件分析错误:', error)
    
    // 处理余额不足的情况
    if (error.isBalanceError || error.message.includes('Insufficient Balance')) {
      return {
        success: false,
        error: 'API余额不足',
        errorType: 'BALANCE_ERROR',
        fallback: getFallbackAnalysis(messages)
      }
    }
    
    // 处理超时错误
    if (error.isTimeout) {
      return {
        success: false,
        error: 'AI分析超时，请稍后重试',
        errorType: 'TIMEOUT_ERROR',
        fallback: getFallbackAnalysis(messages)
      }
    }
    
    // 处理网络错误
    if (error.isNetworkError) {
      return {
        success: false,
        error: '网络连接失败，请检查网络',
        errorType: 'NETWORK_ERROR',
        fallback: getFallbackAnalysis(messages)
      }
    }
    
    return {
      success: false,
      error: '案件分析失败，请稍后重试: ' + error.message,
      errorType: 'API_ERROR',
      fallback: getFallbackAnalysis(messages)
    }
  }
}

// 获取降级分析结果（当API无法调用时）- 容错机制
function getFallbackAnalysis(messages) {
  const userMessage = messages.find(msg => msg.role === 'user' && msg.content)
  const description = userMessage ? userMessage.content : '交通事故'
  
  return {
    analysis: `**系统提示：**
AI服务暂时不可用，为您提供通用建议。

**建议：**

1. **立即拨打110报警**：等待交警到场处理，获取正式的事故认定书。

2. **保留证据**：
   - 拍摄现场照片（多角度）
   - 记录目击者信息
   - 保存相关视频记录（行车记录仪、监控等）

3. **及时就医**：如有人员受伤，先呼叫120急救，并保留医疗记录。

4. **咨询专业律师**：对于复杂或重大事故，建议联系专业交通事故律师进行咨询。

5. **联系保险公司**：尽快通知您的车险公司，启动理赔程序。

**相关法律参考：**
- 《中华人民共和国道路交通安全法》
- 《道路交通事故处理程序规定》
- 《道路交通安全违法行为处理程序规定》

**免责声明：**
此信息仅为一般性建议，不构成法律意见。具体责任划分和处理结果以交警部门认定和法院判决为准。`,
    parsed: {
      caseAnalysis: 'AI服务暂时不可用',
      responsibility: '请等待交警部门认定',
      penalty: '以官方认定为准',
      law: '《道路交通安全法》等相关法律法规',
      suggestion: '请参考上方建议，并咨询专业律师',
      disclaimer: '此信息仅为一般性建议，不构成法律意见'
    }
  }
}

// 解析交通分析结果 - 结构化处理AI返回内容
function parseTrafficAnalysis(content) {
  const analysis = {
    caseAnalysis: '',      // 案件分析
    responsibility: '',    // 责任划分
    penalty: '',           // 参考判罚
    law: '',               // 法律条例
    suggestion: '',        // 专业建议
    disclaimer: ''         // 免责声明
  }

  // 提取案件分析
  const caseMatch = content.match(/\*\*案件分析：\*\*\s*([\s\S]*?)(?=\*\*|$)/)
  if (caseMatch) {
    analysis.caseAnalysis = caseMatch[1].trim()
  }

  // 提取责任划分
  const responsibilityMatch = content.match(/\*\*责任划分：\*\*\s*([\s\S]*?)(?=\*\*|$)/)
  if (responsibilityMatch) {
    analysis.responsibility = responsibilityMatch[1].trim()
  }

  // 提取参考判罚
  const penaltyMatch = content.match(/\*\*参考判罚：\*\*\s*([\s\S]*?)(?=\*\*|$)/)
  if (penaltyMatch) {
    analysis.penalty = penaltyMatch[1].trim()
  }

  // 提取相关法律条例
  const lawMatch = content.match(/\*\*相关法律条例：\*\*\s*([\s\S]*?)(?=\*\*|$)/)
  if (lawMatch) {
    analysis.law = lawMatch[1].trim()
  }

  // 提取专业建议
  const suggestionMatch = content.match(/\*\*专业建议：\*\*\s*([\s\S]*?)(?=\*\*|$)/)
  if (suggestionMatch) {
    analysis.suggestion = suggestionMatch[1].trim()
  }

  // 提取免责声明
  const disclaimerMatch = content.match(/\*\*免责声明：\*\*\s*([\s\S]*?)$/)
  if (disclaimerMatch) {
    analysis.disclaimer = disclaimerMatch[1].trim()
  }

  return analysis
}