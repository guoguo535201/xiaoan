## ADDED Requirements

### Requirement: Multi-LLM Backend Support
系统 SHALL 支持多种 LLM 后端，允许用户选择本地或云端模型。

#### Scenario: Connect to Ollama
- **WHEN** 用户选择 Ollama 作为 AI 后端
- **THEN** 系统连接到本地 Ollama 服务（默认 http://localhost:11434）

#### Scenario: Connect to OpenAI API
- **WHEN** 用户配置 OpenAI API Key
- **THEN** 系统使用 OpenAI API 进行对话

#### Scenario: Handle connection failure
- **WHEN** 无法连接到所选 LLM 后端
- **THEN** 系统显示连接错误并建议检查配置

### Requirement: Conversation Context Management
系统 SHALL 维护对话上下文，确保连贯的多轮对话。

#### Scenario: Maintain conversation history
- **WHEN** 用户发送新消息
- **THEN** 系统将历史消息作为上下文发送给 LLM

#### Scenario: Limit context window
- **WHEN** 对话历史超过 LLM 上下文窗口限制
- **THEN** 系统自动截断最早的消息，保留最近的对话

#### Scenario: Clear conversation
- **WHEN** 用户点击"新对话"按钮
- **THEN** 系统清除当前对话历史，开始新的会话

### Requirement: Health Scenario Prompts
系统 SHALL 提供针对不同健康场景优化的系统提示词。

#### Scenario: Mental health support mode
- **WHEN** 用户选择"心理咨询"模式
- **THEN** 系统使用关怀、共情的提示词，引导温暖的对话风格

#### Scenario: Health consultation mode
- **WHEN** 用户选择"健康问诊"模式
- **THEN** 系统使用专业、严谨的提示词，提供健康建议

#### Scenario: Rehabilitation guidance mode
- **WHEN** 用户选择"康复指导"模式
- **THEN** 系统使用鼓励、积极的提示词，支持康复训练

#### Scenario: Health education mode
- **WHEN** 用户选择"健康教育"模式
- **THEN** 系统使用通俗、易懂的提示词，讲解健康知识

### Requirement: Streaming Response
系统 SHALL 支持流式输出，实现打字机效果的响应显示。

#### Scenario: Stream response tokens
- **WHEN** LLM 开始生成响应
- **THEN** 系统逐字显示响应内容，不等待完整响应

#### Scenario: Show thinking indicator
- **WHEN** 等待 LLM 首个 token
- **THEN** 系统显示"正在思考..."动画

#### Scenario: Handle stream interruption
- **WHEN** 用户在响应生成过程中发送新消息
- **THEN** 系统中止当前响应并处理新消息

### Requirement: Safety Guardrails
系统 SHALL 实施安全防护，避免提供有害的医疗建议。

#### Scenario: Medical disclaimer
- **WHEN** 用户询问严重症状或紧急情况
- **THEN** 系统在回复中包含就医建议，提醒寻求专业医疗帮助

#### Scenario: No diagnosis claims
- **WHEN** LLM 生成诊断性声明
- **THEN** 系统添加免责声明，说明这不构成医疗诊断
