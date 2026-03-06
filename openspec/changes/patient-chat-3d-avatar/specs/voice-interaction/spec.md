## ADDED Requirements

### Requirement: Speech Recognition Input
系统 SHALL 支持通过麦克风接收用户语音输入并转换为文字。

#### Scenario: Start voice input
- **WHEN** 用户点击麦克风按钮或按住快捷键
- **THEN** 系统开始录音并显示录音状态指示器

#### Scenario: Stop and transcribe
- **WHEN** 用户释放麦克风按钮或停止说话
- **THEN** 系统停止录音并将语音转换为文字显示在输入框

#### Scenario: Request microphone permission
- **WHEN** 首次使用语音输入
- **THEN** 系统请求麦克风权限，权限被拒绝时显示引导提示

#### Scenario: Voice activity detection
- **WHEN** 用户开始说话
- **THEN** 系统自动检测语音活动，过滤静音片段

### Requirement: Speech Recognition Engine Selection
系统 SHALL 支持多种语音识别引擎。

#### Scenario: Use Web Speech API
- **WHEN** 用户选择"浏览器原生"识别
- **THEN** 系统使用 Web Speech API 进行语音识别

#### Scenario: Use Whisper
- **WHEN** 用户选择"Whisper"识别
- **THEN** 系统使用 Transformers.js 加载 Whisper 模型进行本地识别

#### Scenario: Whisper model loading
- **WHEN** 首次使用 Whisper
- **THEN** 系统下载模型并显示加载进度（约 100MB）

### Requirement: Text-to-Speech Output
系统 SHALL 支持将 AI 响应转换为语音并播放。

#### Scenario: Auto-play response
- **WHEN** AI 生成响应且语音输出已启用
- **THEN** 系统自动播放响应的语音

#### Scenario: Manual playback
- **WHEN** 用户点击消息旁的播放按钮
- **THEN** 系统播放该消息的语音

#### Scenario: Stop playback
- **WHEN** 用户点击停止按钮或发送新消息
- **THEN** 系统立即停止语音播放

### Requirement: TTS Engine Selection
系统 SHALL 支持多种语音合成引擎。

#### Scenario: Use Web Speech API TTS
- **WHEN** 用户选择"浏览器原生"语音
- **THEN** 系统使用浏览器内置 TTS 引擎

#### Scenario: Use Eleven Labs
- **WHEN** 用户配置 Eleven Labs API Key
- **THEN** 系统使用 Eleven Labs API 生成更自然的语音

#### Scenario: Use OpenAI TTS
- **WHEN** 用户配置 OpenAI API 且选择 OpenAI 语音
- **THEN** 系统使用 OpenAI TTS API 生成语音

### Requirement: Voice Settings
系统 SHALL 允许用户自定义语音设置。

#### Scenario: Adjust speech rate
- **WHEN** 用户调整语速滑块
- **THEN** TTS 输出按照设定的速度播放

#### Scenario: Adjust voice pitch
- **WHEN** 用户调整音调滑块
- **THEN** TTS 输出按照设定的音调播放

#### Scenario: Select voice
- **WHEN** 用户从语音列表选择
- **THEN** TTS 使用所选语音进行输出
