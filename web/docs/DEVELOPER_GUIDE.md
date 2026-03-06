# 健康助手 - 开发者配置文档

## 技术栈

- **框架**: Next.js 14 (App Router)
- **语言**: TypeScript
- **样式**: Tailwind CSS
- **3D渲染**: Three.js + @pixiv/three-vrm + React Three Fiber
- **状态管理**: Zustand
- **测试**: Jest + Testing Library

## 项目结构

```
web/
├── src/
│   ├── app/                    # Next.js App Router
│   │   ├── page.tsx            # 主页面
│   │   ├── layout.tsx          # 布局
│   │   └── globals.css         # 全局样式
│   ├── components/
│   │   ├── avatar/             # 3D头像组件
│   │   ├── chat/               # 聊天UI组件
│   │   └── controls/           # 控制面板组件
│   ├── features/
│   │   ├── chat-engine/        # 对话引擎
│   │   ├── emotion-engine/     # 情感分析
│   │   ├── voice/              # 语音交互
│   │   └── vision/             # 视觉识别
│   ├── lib/
│   │   ├── llm/                # LLM提供商适配器
│   │   └── vrm/                # VRM模型控制
│   ├── store/                  # Zustand状态管理
│   └── types/                  # TypeScript类型定义
├── public/
│   └── models/                 # VRM模型目录
├── docs/                       # 文档
└── __tests__/                  # 单元测试
```

## 环境配置

### 1. 创建环境文件

复制 `.env.example` 为 `.env.local`：

```bash
cp .env.example .env.local
```

### 2. 环境变量说明

```env
# OpenAI API配置
NEXT_PUBLIC_OPENAI_API_KEY=your-api-key
NEXT_PUBLIC_OPENAI_BASE_URL=https://api.openai.com/v1

# Ollama配置
NEXT_PUBLIC_OLLAMA_BASE_URL=http://localhost:11434

# Eleven Labs TTS配置
NEXT_PUBLIC_ELEVENLABS_API_KEY=your-api-key
```

## 开发命令

```bash
# 安装依赖
npm install

# 开发模式
npm run dev

# 构建生产版本
npm run build

# 运行测试
npm test

# 测试覆盖率
npm run test:coverage

# 代码检查
npm run lint
```

## 模块说明

### Chat Engine (对话引擎)

负责管理对话上下文和LLM交互。

**文件位置**: `src/features/chat-engine/`

```typescript
import { createContext, addMessage, getMessagesForAPI } from '@/features/chat-engine/context';
import { streamChat, getProvider } from '@/features/chat-engine/stream';

// 创建对话上下文
const context = createContext(systemPrompt);

// 添加消息
const newContext = addMessage(context, { role: 'user', content: '你好' });

// 流式对话
await streamChat(messages, config, {
  onToken: (token) => console.log(token),
  onComplete: (text) => console.log('完成:', text),
});
```

### Emotion Engine (情感分析)

分析文本情感并映射到3D表情。

**文件位置**: `src/features/emotion-engine/`

```typescript
import { parseEmotionFromText } from '@/features/emotion-engine/parser';
import { analyzeEmotionByRules } from '@/features/emotion-engine/rules';

// 从LLM标签解析情感
const { emotion, cleanText } = parseEmotionFromText('[happy] 太好了！');

// 基于规则分析情感
const emotion = analyzeEmotionByRules('太好了！很高兴！');
```

### VRM控制

控制3D头像的表情和动画。

**文件位置**: `src/lib/vrm/`

```typescript
import { loadVRM } from '@/lib/vrm/loader';
import { useExpressionController } from '@/lib/vrm/expression';

// 加载VRM模型
const vrm = await loadVRM('/models/default.vrm');

// React Hook - 表情控制
useExpressionController(vrmRef, 'happy');
```

### LLM适配器

支持多种LLM后端。

**文件位置**: `src/lib/llm/`

| 适配器 | 文件 | 说明 |
|--------|------|------|
| Ollama | `ollama.ts` | 本地LLM |
| OpenAI | `openai.ts` | OpenAI API |

**添加新适配器**:

```typescript
import { LLMProvider, LLMConfig, ChatMessage, StreamCallbacks } from './types';

export const newProvider: LLMProvider = {
  async chatStream(messages, config, callbacks) {
    // 实现流式对话
  },

  async chat(messages, config) {
    // 实现普通对话
    return '响应文本';
  },
};
```

## 状态管理

使用Zustand管理全局状态。

**文件位置**: `src/store/chatStore.ts`

```typescript
import { useChatStore } from '@/store/chatStore';

// 在组件中使用
const {
  messages,
  isStreaming,
  sendMessage,
  setMode
} = useChatStore();
```

## 测试

### 运行测试

```bash
# 运行所有测试
npm test

# 监听模式
npm run test:watch

# 覆盖率报告
npm run test:coverage
```

### 测试文件位置

- `src/__tests__/chat-engine/` - 对话引擎测试
- `src/__tests__/emotion-engine/` - 情感分析测试

## 部署

### Vercel部署

1. 连接GitHub仓库
2. 配置环境变量
3. 自动部署

### 自托管

```bash
# 构建
npm run build

# 启动
npm run start
```

## 注意事项

1. **VRM模型**: 确保模型符合VRM 0.x或1.0规范
2. **浏览器兼容**: 推荐Chrome/Edge，语音功能需要HTTPS
3. **Ollama**: 需要启用CORS配置
4. **内存**: 3D渲染需要WebGL支持

## 贡献指南

1. Fork项目
2. 创建功能分支
3. 提交Pull Request

---

如有问题，请提交Issue。
