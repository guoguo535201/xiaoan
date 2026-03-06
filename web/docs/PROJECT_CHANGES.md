# 小安 - 抑郁症支持助手 项目修改文档

## 项目概述

基于 Next.js + React Three Fiber 构建的 3D 虚拟助手应用，专注于抑郁症患者的心理支持和康复陪伴。

---

## 一、核心功能模块

### 1. 3D 虚拟头像系统

#### 文件位置
- `/src/components/avatar/VRMAvatar.tsx` - VRM 头像组件
- `/src/lib/vrm/loader.ts` - VRM 模型加载器
- `/src/lib/vrm/expression.ts` - 表情控制器
- `/src/lib/vrm/lipSync.ts` - 口型同步
- `/src/lib/vrm/idleAnimation.ts` - 待机动画
- `/src/store/avatarStore.ts` - 头像状态管理

#### 功能特性
- 支持 VRM 0.x 和 VRM 1.0 格式
- 自动检测模型可用的表情和口型
- 平滑的表情过渡动画
- 基于语音的口型同步
- 自然的待机动画（眨眼、呼吸）
- 模型朝向自动校正（面向用户）

#### 关键修改
```typescript
// loader.ts - 修复模型朝向
vrm.scene.rotation.y = Math.PI; // VRM 0.x 模型默认背向，需要旋转180度

// lipSync.ts - 使用 ref 避免闭包问题
const isSpeakingRef = useRef(isSpeaking);
useEffect(() => {
  isSpeakingRef.current = isSpeaking;
  // 说话结束时立即关闭嘴巴
  if (wasSpeak && !isSpeaking) {
    // 强制关闭所有口型表情
  }
}, [isSpeaking]);
```

---

### 2. 面部捕捉系统（摄像头表情驱动）

#### 文件位置
- `/src/components/avatar/FaceCapture.tsx` - 面部捕捉组件
- `/src/features/vision/faceDetection.ts` - 人脸检测
- `/src/features/vision/expressionRecognition.ts` - 表情识别
- `/src/features/vision/camera.ts` - 摄像头管理
- `/src/features/vision/store.ts` - 视觉状态管理
- `/src/features/vision/faceApiLoader.ts` - face-api.js 模型加载
- `/public/models/face-api/` - 人脸检测模型文件

#### 功能特性
- 实时检测用户面部表情（7种：开心、悲伤、生气、惊讶、恐惧、厌恶、平静）
- 用户表情驱动 3D 头像
- 表情信息作为上下文传递给 AI（帮助 AI 理解用户真实情绪）
- 超时保护和错误处理

#### 表情映射
| 用户表情 | 头像表情 |
|---------|---------|
| happy | happy |
| sad | sad |
| angry | angry |
| surprised | surprised |
| fearful | concerned |
| disgusted | sad |
| neutral | neutral |

#### 使用方式
1. 点击头部相机图标开启
2. 允许摄像头权限
3. 等待模型加载
4. 面对摄像头，头像会同步你的表情

---

### 3. 语音系统

#### 3.1 语音识别 (STT)

##### 文件位置
- `/src/features/voice/webSpeechSTT.ts` - 浏览器原生语音识别
- `/src/features/voice/whisperSTT.ts` - 本地 Whisper 模型

##### 支持的引擎
| 引擎 | 说明 | 网络需求 |
|------|------|---------|
| 浏览器原生 | Web Speech API | 需要网络 |
| Whisper | 本地模型 | 离线可用 |

#### 3.2 语音合成 (TTS)

##### 文件位置
- `/src/features/voice/store.ts` - 语音状态管理
- `/src/features/voice/webSpeechTTS.ts` - 浏览器原生 TTS
- `/src/features/voice/edgeTTS.ts` - AI 语音客户端
- `/src/app/api/tts/edge/route.ts` - TTS API 路由
- `/src/app/api/tts/bytedance/route.ts` - 火山引擎 TTS API

##### 支持的引擎
| 引擎 | 说明 | 延迟 |
|------|------|------|
| 火山引擎语音 | 字节跳动 AI 语音 | 1-3秒 |
| AI语音 (LY API) | OpenAI 兼容 TTS | 1-5秒 |
| 浏览器原生 | Web Speech API | 即时 |

##### 火山引擎语音角色
- `zh_female_yuanqinvyou_moon_bigtts` - 元气女友（推荐）
- `zh_female_sajiaonvyou_moon_bigtts` - 甜美女生
- `zh_female_tianxinxiaomei_emo_v2_mars_bigtts` - 甜心小美

##### TTS API 超时机制
```typescript
// 5秒超时，超时后自动回退到浏览器语音
const TTS_TIMEOUT = 5000;
const controller = new AbortController();
setTimeout(() => controller.abort(), TTS_TIMEOUT);
```

---

### 4. AI 对话系统

#### 文件位置
- `/src/features/chat-engine/prompts.ts` - 系统提示词
- `/src/features/chat-engine/stream.ts` - 流式对话
- `/src/features/chat-engine/context.ts` - 对话上下文
- `/src/features/chat-engine/safety.ts` - 安全检查
- `/src/store/chatStore.ts` - 对话状态管理

#### 支持的后端
| 后端 | 说明 |
|------|------|
| LY API | OpenAI 兼容 API（推荐）|
| Hitales | 公司大模型 |
| OpenAI | OpenAI 官方 API |
| Demo | 演示模式（离线）|

#### LY API 配置
```typescript
baseUrl: 'https://lyapi.com/v1'
apiKey: 'sk-DQD0T1qcgE18Go4ZHBbrOhMa5IwhDDJryLATXRSRfUHrtp63'
model: 'gpt-4o-mini'
```

---

### 5. 健康模式系统

#### 两种模式对比

| 方面 | 抑郁支持 | 康复陪伴 |
|------|---------|---------|
| **ID** | mental-health | rehabilitation |
| **图标** | 💙 爱心 | ⭐ 星星 |
| **主题色** | 蓝紫色 | 绿色 |
| **定位** | 情绪最低落时的陪伴 | 康复路上的积极伙伴 |
| **语气** | 轻柔、不追问 | 温暖有活力 |
| **重点** | 情感支持优先 | 发现亮点，放大进步 |

#### 抑郁支持模式

**欢迎语**：
> 我是你的心灵陪伴者。在你最难过的时候，我会在这里静静地陪着你。不需要坚强，你可以说任何想说的话。

**快捷操作**：
- 今天心情很低落
- 感觉很累很疲惫
- 睡不着很焦虑
- 想找人说说话

**AI 回复风格**：
- "我听到你了。这种感觉一定很不容易承受。"
- "不需要坚强，在我这里，你可以脆弱。"
- "今天能起来和我说话，这本身就很了不起。"

#### 康复陪伴模式

**欢迎语**：
> 我是你的康复搭档小安！很高兴看到你。今天我们一起记录进步、庆祝每一个小小的胜利吧！

**快捷操作**：
- 分享今天的小成就
- 今天状态还不错
- 遇到了一些困难
- 想定个小目标

**AI 回复风格**：
- "哇，你今天出门散步了！这是很棒的进步呢！"
- "要不要一起定个小目标？"
- "一周前你还说很难起床，现在已经能规律作息了，这就是进步！"

---

### 6. 情感系统

#### 文件位置
- `/src/features/emotion-engine/parser.ts` - 情感解析
- `/src/types/emotion.ts` - 情感类型定义

#### 情感标签
AI 回复开头使用情感标签驱动头像表情：
```
[happy] - 开心、积极
[sad] - 悲伤、遗憾
[concerned] - 担忧、关心
[encouraging] - 鼓励、支持
[thoughtful] - 思考、认真
[neutral] - 平静、中立
```

#### 用户表情感知
当开启面部捕捉时，用户表情会作为上下文传递给 AI：
```
[用户表情: 悲伤]
我没事
```
AI 会优先考虑表情传达的情绪，提供更贴心的回应。

---

### 7. 危机干预

#### 触发条件
- 自我伤害的想法
- 对生活失去希望
- 感到极度绝望
- 提到想要结束一切

#### 响应方式
1. 首先表达关心和理解
2. 温和地询问安全状况
3. 提供危机热线：
   - 全国心理援助热线：400-161-9995
   - 北京心理危机研究与干预中心：010-82951332
4. 鼓励联系信任的人或专业人士

---

## 二、UI 组件

### 主要组件
| 组件 | 位置 | 功能 |
|------|------|------|
| MessageList | `/src/components/chat/MessageList.tsx` | 消息列表、欢迎界面 |
| TextInput | `/src/components/chat/TextInput.tsx` | 文本输入 |
| VoiceInputButton | `/src/components/chat/VoiceInputButton.tsx` | 语音输入按钮 |
| ModeSelector | `/src/components/chat/ModeSelector.tsx` | 模式选择器 |
| SettingsPanel | `/src/components/controls/SettingsPanel.tsx` | 设置面板 |
| FaceCapture | `/src/components/avatar/FaceCapture.tsx` | 面部捕捉预览 |

### 设置面板

#### AI 模型设置
- 后端选择（LY API / Hitales / OpenAI / Demo）
- 模型名称
- API 地址
- API Key
- Temperature

#### 语音设置
- 语音识别引擎（浏览器原生 / Whisper）
- 语音合成引擎（火山引擎 / AI语音 / 浏览器原生）
- 语音角色选择
- 语速调节

#### 头像设置
- 预设模型选择
- 自定义 VRM 上传

---

## 三、配置文件修改

### next.config.mjs
```javascript
// 处理 face-api.js 的 node 依赖
if (!isServer) {
  config.resolve.fallback = {
    ...config.resolve.fallback,
    fs: false,
    encoding: false,
    'node-fetch': false,
  };
}
```

### 依赖包
```json
{
  "face-api.js": "^0.22.2",
  "@pixiv/three-vrm": "^3.x",
  "three": "^0.160.x",
  "@react-three/fiber": "^8.x",
  "@react-three/drei": "^9.x",
  "zustand": "^4.x"
}
```

---

## 四、公共资源

### /public/models/
- `default.vrm` - 默认 3D 头像模型
- `face-api/` - 人脸检测模型
  - `tiny_face_detector_model-*` - 轻量人脸检测
  - `face_expression_model-*` - 表情识别
  - `face_landmark_68_model-*` - 68点人脸关键点

---

## 五、状态管理

### Zustand Stores

| Store | 文件 | 用途 |
|-------|------|------|
| chatStore | `/src/store/chatStore.ts` | 对话状态 |
| avatarStore | `/src/store/avatarStore.ts` | 头像状态 |
| voiceStore | `/src/features/voice/store.ts` | 语音状态 |
| visionStore | `/src/features/vision/store.ts` | 视觉状态 |

### 持久化
使用 `zustand/middleware` 的 `persist` 中间件，数据存储在 localStorage。

---

## 六、API 路由

| 路由 | 方法 | 功能 |
|------|------|------|
| `/api/tts/edge` | POST | LY API TTS |
| `/api/tts/bytedance` | POST | 火山引擎 TTS |
| `/api/hitales` | POST | Hitales 大模型代理 |

---

## 七、已知问题与解决方案

### 1. 口型不闭合
**问题**：说话结束后嘴巴还在动
**解决**：使用 `useRef` 跟踪 `isSpeaking` 状态，避免 `useFrame` 闭包问题

### 2. TTS 延迟
**问题**：AI 回复后很久才有语音
**解决**：添加 5 秒超时，超时后自动回退到浏览器语音

### 3. 模型朝向
**问题**：VRM 模型背对用户
**解决**：加载时旋转 180 度 `vrm.scene.rotation.y = Math.PI`

### 4. face-api.js 构建错误
**问题**：`fs` 和 `encoding` 模块找不到
**解决**：在 next.config.mjs 中配置 fallback

---

## 八、使用说明

### 启动项目
```bash
cd /Users/guodefeng/IdeaProjects/xiaoan/web
npm run dev
```

### 访问地址
http://localhost:3000

### 功能入口
- **模式切换**：页面顶部下拉菜单
- **面部捕捉**：顶部相机图标（紫色）
- **语音播报**：顶部喇叭图标（蓝色）
- **新对话**：顶部刷新图标
- **设置**：顶部齿轮图标

---

## 九、后续优化建议

1. **流式 TTS**：边生成边播放，减少等待
2. **情绪追踪**：记录用户情绪变化趋势
3. **个性化**：根据用户偏好调整 AI 回复风格
4. **多语言**：支持更多语言
5. **离线模式**：完全本地化的 LLM + TTS + STT

---

*文档生成时间：2026-02-24*
