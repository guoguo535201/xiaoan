## ADDED Requirements

### Requirement: Message Display
系统 SHALL 以对话气泡形式展示聊天消息。

#### Scenario: Display user message
- **WHEN** 用户发送消息
- **THEN** 消息以右对齐气泡显示在聊天区域

#### Scenario: Display AI message
- **WHEN** AI 生成响应
- **THEN** 消息以左对齐气泡显示在聊天区域

#### Scenario: Auto-scroll to latest
- **WHEN** 新消息到达
- **THEN** 聊天区域自动滚动到最新消息

#### Scenario: Streaming message display
- **WHEN** AI 响应正在流式生成
- **THEN** 消息内容逐字显示，显示打字光标动画

### Requirement: Text Input
系统 SHALL 提供文字输入区域。

#### Scenario: Type message
- **WHEN** 用户在输入框输入文字
- **THEN** 输入框显示输入内容

#### Scenario: Send message
- **WHEN** 用户按下回车键或点击发送按钮
- **THEN** 系统发送消息并清空输入框

#### Scenario: Multi-line input
- **WHEN** 用户按 Shift+Enter
- **THEN** 输入框换行，不发送消息

#### Scenario: Input validation
- **WHEN** 输入框为空
- **THEN** 发送按钮禁用

### Requirement: Quick Actions
系统 SHALL 提供常用操作的快捷按钮。

#### Scenario: Voice input button
- **WHEN** 用户点击麦克风图标
- **THEN** 启动语音输入模式

#### Scenario: New conversation button
- **WHEN** 用户点击"新对话"按钮
- **THEN** 清除聊天历史，开始新会话

#### Scenario: Mode selection
- **WHEN** 用户点击模式选择器
- **THEN** 显示模式列表（心理咨询、健康问诊、康复指导、健康教育）

### Requirement: Settings Panel
系统 SHALL 提供设置面板配置各项参数。

#### Scenario: Open settings
- **WHEN** 用户点击设置图标
- **THEN** 显示设置面板

#### Scenario: LLM settings
- **WHEN** 用户进入 LLM 设置
- **THEN** 可配置后端类型、API Key、模型名称

#### Scenario: Voice settings
- **WHEN** 用户进入语音设置
- **THEN** 可配置 STT/TTS 引擎、语速、音调

#### Scenario: Avatar settings
- **WHEN** 用户进入头像设置
- **THEN** 可选择/上传 VRM 模型

### Requirement: Responsive Layout
系统 SHALL 支持不同屏幕尺寸的自适应布局。

#### Scenario: Desktop layout
- **WHEN** 屏幕宽度 >= 1024px
- **THEN** 左侧显示 3D 头像，右侧显示聊天界面

#### Scenario: Tablet layout
- **WHEN** 屏幕宽度在 768px-1023px
- **THEN** 3D 头像缩小，聊天界面占据更多空间

#### Scenario: Mobile layout
- **WHEN** 屏幕宽度 < 768px
- **THEN** 3D 头像显示在顶部，聊天界面显示在下方

### Requirement: Loading States
系统 SHALL 显示各种加载状态。

#### Scenario: Initial loading
- **WHEN** 应用首次加载
- **THEN** 显示应用 logo 和加载进度

#### Scenario: AI thinking
- **WHEN** 等待 AI 响应
- **THEN** 显示"正在思考..."动画和 3D 角色思考表情

#### Scenario: Voice processing
- **WHEN** 语音正在处理
- **THEN** 显示音波动画指示器
