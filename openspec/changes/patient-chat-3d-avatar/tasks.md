## 1. 项目初始化

- [x] 1.1 创建 Next.js 14 项目，配置 TypeScript、ESLint、Tailwind CSS
- [x] 1.2 安装核心依赖：three、@pixiv/three-vrm、@react-three/fiber、@react-three/drei
- [x] 1.3 安装状态管理依赖：zustand
- [x] 1.4 安装 AI/语音依赖：openai、@xenova/transformers
- [x] 1.5 安装视觉识别依赖：face-api.js
- [x] 1.6 创建项目目录结构（components、features、lib、store、types）
- [x] 1.7 配置环境变量模板（.env.example）

## 2. 3D Avatar 模块

- [x] 2.1 创建 VRM 模型加载器（lib/vrm/loader.ts）
- [x] 2.2 实现 VRM 渲染组件（components/avatar/VRMAvatar.tsx）
- [x] 2.3 实现 BlendShape 表情控制器（lib/vrm/expression.ts）
- [x] 2.4 添加表情映射配置（happy、sad、concerned、encouraging、thoughtful）
- [x] 2.5 实现口型同步控制器（lib/vrm/lipSync.ts）
- [x] 2.6 实现待机动画（呼吸、眨眼）
- [x] 2.7 实现相机控制（缩放、旋转）
- [x] 2.8 添加模型加载进度条
- [x] 2.9 添加默认 VRM 模型资源

## 3. Chat Engine 模块

- [x] 3.1 创建 LLM 抽象接口（lib/llm/types.ts）
- [x] 3.2 实现 Ollama 适配器（lib/llm/ollama.ts）
- [x] 3.3 实现 OpenAI API 适配器（lib/llm/openai.ts）
- [x] 3.4 实现对话上下文管理（features/chat-engine/context.ts）
- [x] 3.5 实现流式响应处理（features/chat-engine/stream.ts）
- [x] 3.6 创建健康场景系统提示词（心理咨询、健康问诊、康复指导、健康教育）
- [x] 3.7 实现安全防护（医疗免责声明）
- [x] 3.8 创建 chat-engine Zustand store

## 4. Emotion Engine 模块

- [x] 4.1 创建情感类型定义（types/emotion.ts）
- [x] 4.2 实现情感标签解析器（features/emotion-engine/parser.ts）
- [x] 4.3 实现规则匹配情感分析（features/emotion-engine/rules.ts）
- [x] 4.4 实现情感强度计算
- [x] 4.5 实现情感到表情的映射
- [x] 4.6 添加 LLM 情感标签提示词
- [x] 4.7 创建 emotion-engine Zustand store

## 5. Voice Interaction 模块

- [x] 5.1 实现 Web Speech API 语音识别（features/voice/webSpeechSTT.ts）
- [x] 5.2 实现 Whisper 语音识别适配器（features/voice/whisperSTT.ts）
- [x] 5.3 实现语音活动检测（VAD）
- [x] 5.4 实现 Web Speech API TTS（features/voice/webSpeechTTS.ts）
- [x] 5.5 实现 Eleven Labs TTS 适配器（features/voice/elevenLabsTTS.ts）
- [x] 5.6 实现 OpenAI TTS 适配器（features/voice/openaiTTS.ts）
- [x] 5.7 实现语音设置管理（语速、音调、音色选择）
- [x] 5.8 创建 voice Zustand store
- [x] 5.9 实现麦克风权限请求流程

## 6. Vision Recognition 模块

- [x] 6.1 加载 face-api.js 模型
- [x] 6.2 实现摄像头访问和预览（features/vision/camera.ts）
- [x] 6.3 实现人脸检测（features/vision/faceDetection.ts）
- [x] 6.4 实现表情识别（features/vision/expressionRecognition.ts）
- [x] 6.5 实现用户表情到上下文的转换
- [x] 6.6 实现隐私控制（开关、预览隐藏）
- [x] 6.7 创建 vision Zustand store

## 7. Chat UI 组件

- [x] 7.1 创建消息气泡组件（components/chat/MessageBubble.tsx）
- [x] 7.2 创建消息列表组件（components/chat/MessageList.tsx）
- [x] 7.3 创建文字输入组件（components/chat/TextInput.tsx）
- [x] 7.4 创建语音输入按钮（components/chat/VoiceInputButton.tsx）
- [x] 7.5 创建模式选择器（components/chat/ModeSelector.tsx）
- [x] 7.6 创建设置面板（components/controls/SettingsPanel.tsx）
- [x] 7.7 实现 LLM 设置界面
- [x] 7.8 实现语音设置界面
- [x] 7.9 实现头像设置界面
- [x] 7.10 创建加载状态组件（Spinner、进度条、思考动画）

## 8. 页面集成

- [x] 8.1 创建主页面布局（app/page.tsx）
- [x] 8.2 实现桌面端布局（左侧头像、右侧聊天）
- [x] 8.3 实现平板端布局
- [x] 8.4 实现移动端布局（上方头像、下方聊天）
- [x] 8.5 集成所有模块到主页面
- [x] 8.6 实现首次加载流程（模型加载、权限请求）

## 9. 测试与优化

- [x] 9.1 编写 chat-engine 单元测试
- [x] 9.2 编写 emotion-engine 单元测试
- [ ] 9.3 测试不同 LLM 后端连接
- [ ] 9.4 测试语音识别和合成
- [ ] 9.5 测试 3D 模型加载和表情切换
- [ ] 9.6 性能优化：3D 渲染、模型加载
- [ ] 9.7 浏览器兼容性测试

## 10. 文档与部署

- [x] 10.1 编写用户使用指南
- [x] 10.2 编写开发者配置文档
- [x] 10.3 配置生产环境构建
- [ ] 10.4 部署到 Vercel 或其他平台
