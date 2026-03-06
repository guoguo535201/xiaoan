import { LLMProvider, ChatMessage, LLMConfig, StreamCallbacks } from './types';

// 根据关键词匹配的智能回复
const KEYWORD_RESPONSES: Array<{
  keywords: string[];
  responses: string[];
}> = [
  // 问候类
  {
    keywords: ['你好', '您好', '嗨', 'hi', 'hello', '早上好', '下午好', '晚上好'],
    responses: [
      '[happy] 您好！我是小安，您的健康助手。很高兴见到您！今天有什么我可以帮您的吗？无论是健康咨询、心理疏导还是康复指导，我都会尽力帮助您。',
      '[happy] 您好呀！欢迎来到健康咨询。我是小安，随时准备为您服务。请问您今天想聊些什么呢？',
      '[encouraging] 您好！见到您真好。我是您的健康小助手小安，有任何健康方面的问题都可以问我哦！',
    ],
  },
  // 身体不适类
  {
    keywords: ['头痛', '头疼', '偏头痛'],
    responses: [
      '[concerned] 头痛确实让人很不舒服。请问您的头痛是持续性的还是间歇性的？疼痛的位置在哪里？是否伴有恶心、怕光等症状？\n\n一般来说，轻度头痛可以尝试：\n1. 保持充足的休息和睡眠\n2. 适当按摩太阳穴和后颈\n3. 保持室内空气流通\n4. 避免长时间看屏幕\n\n如果头痛剧烈或持续超过24小时，建议及时就医检查。',
      '[thoughtful] 了解到您有头痛的困扰，我很关心您的状况。头痛的原因有很多，比如睡眠不足、压力过大、用眼过度等。\n\n建议您先观察一下：\n- 头痛发作的时间规律\n- 是否与特定活动有关\n- 疼痛的性质（跳痛、胀痛、刺痛）\n\n您最近的作息怎么样？压力大吗？',
    ],
  },
  {
    keywords: ['失眠', '睡不着', '睡眠', '入睡困难', '早醒'],
    responses: [
      '[concerned] 失眠的滋味确实不好受，我理解您的困扰。良好的睡眠对健康非常重要。\n\n这里有一些改善睡眠的建议：\n1. **固定作息**：每天同一时间睡觉和起床\n2. **睡前放松**：可以泡泡脚、听轻音乐\n3. **避免刺激**：睡前2小时不看手机、不喝咖啡茶\n4. **适度运动**：白天进行适量运动，但睡前3小时避免剧烈运动\n5. **营造环境**：保持卧室安静、黑暗、凉爽\n\n您的失眠是入睡困难还是容易早醒呢？持续多长时间了？',
      '[thoughtful] 睡眠问题是现代人常见的困扰。我想先了解一下您的情况：\n\n- 您一般几点上床？几点能睡着？\n- 夜里会醒来吗？\n- 白天精神状态怎么样？\n\n了解这些能帮我给您更有针对性的建议。同时，如果失眠超过一个月且严重影响生活，建议考虑就医。',
    ],
  },
  {
    keywords: ['胃痛', '胃疼', '胃不舒服', '消化不良', '胃胀'],
    responses: [
      '[concerned] 胃部不适一定让您很难受。请问您的不适是在饭前还是饭后加重？有没有反酸、恶心的症状？\n\n对于胃部不适，建议您：\n1. 饮食要规律，少食多餐\n2. 避免辛辣、油腻、过冷过热的食物\n3. 吃饭细嚼慢咽，不要暴饮暴食\n4. 保持心情愉快，避免过度紧张\n5. 可以喝些温热的小米粥养胃\n\n如果症状持续或加重，建议去医院做个胃镜检查。',
    ],
  },
  {
    keywords: ['感冒', '发烧', '发热', '咳嗽', '流鼻涕', '鼻塞'],
    responses: [
      '[concerned] 感冒虽然常见，但也要注意休息和护理。\n\n居家护理建议：\n1. **多休息**：保证充足睡眠，让身体恢复\n2. **多喝水**：温开水、姜汤都可以\n3. **清淡饮食**：多吃蔬菜水果，补充维生素C\n4. **保持通风**：房间要适当通风\n5. **注意保暖**：避免再次受凉\n\n如果体温超过38.5°C或症状超过一周不见好转，建议及时就医。您现在体温多少？',
    ],
  },
  // 情绪类
  {
    keywords: ['焦虑', '紧张', '担心', '害怕', '恐惧'],
    responses: [
      '[encouraging] 感谢您愿意与我分享这些。焦虑是一种很常见的情绪，每个人都会经历。能告诉我是什么让您感到焦虑吗？\n\n在我们继续聊之前，这里有一些简单的放松技巧：\n1. **深呼吸**：慢慢吸气4秒，屏住4秒，呼气4秒\n2. **肌肉放松**：从脚趾到头顶，逐步放松每个部位\n3. **转移注意力**：做一些您喜欢的事情\n\n记住，您不是一个人在面对这些。我在这里陪伴您。',
      '[thoughtful] 我能感受到您现在的不安。焦虑的情绪虽然让人不舒服，但它其实是在提醒我们关注某些事情。\n\n您愿意告诉我，最近有什么特别让您担心的事情吗？把它说出来，有时候能帮助我们更清楚地看待问题。',
    ],
  },
  {
    keywords: ['压力', '压力大', '累', '疲惫', '精疲力竭'],
    responses: [
      '[encouraging] 听起来您最近承受了不少压力。在这个快节奏的社会，感到疲惫是很正常的，您已经做得很好了。\n\n适当的压力管理很重要：\n1. **学会说不**：不要承担超出能力的事情\n2. **合理安排**：把大任务分解成小步骤\n3. **适度休息**：工作45分钟休息10分钟\n4. **运动放松**：散步、瑜伽都是不错的选择\n5. **倾诉交流**：和朋友家人聊聊天\n\n您觉得压力主要来自哪方面呢？工作还是生活？',
    ],
  },
  {
    keywords: ['难过', '伤心', '悲伤', '哭', '不开心', '郁闷'],
    responses: [
      '[sad] 我能感受到您现在的心情。有时候，难过是需要被允许的，不用强迫自己立刻开心起来。\n\n您愿意告诉我发生了什么吗？把心里的感受说出来，可能会好一些。我在这里认真听着。',
      '[encouraging] 谢谢您信任我，愿意分享您的感受。每个人都有低落的时候，这不代表您软弱，反而说明您是一个有感情的人。\n\n我想陪您聊聊，是什么让您感到难过呢？',
    ],
  },
  // 饮食营养类
  {
    keywords: ['吃什么', '饮食', '营养', '减肥', '瘦身'],
    responses: [
      '[happy] 健康饮食是保持身体健康的基础！\n\n这里有一些通用的饮食建议：\n1. **均衡搭配**：每餐包含蛋白质、碳水化合物、蔬菜\n2. **控制份量**：吃到七分饱就好\n3. **多吃蔬果**：每天至少5份蔬菜水果\n4. **少油少盐**：烹饪方式以蒸、煮为主\n5. **定时进餐**：三餐规律，避免暴饮暴食\n\n您是有特定的饮食目标吗？比如控制体重或者改善某些健康问题？',
    ],
  },
  // 运动类
  {
    keywords: ['运动', '锻炼', '健身', '跑步'],
    responses: [
      '[happy] 运动是保持健康的好方法！适量运动可以增强体质、改善心情。\n\n运动建议：\n1. **循序渐进**：刚开始不要运动过量\n2. **选择喜欢的**：跑步、游泳、瑜伽、跳舞都可以\n3. **保持规律**：每周3-5次，每次30分钟以上\n4. **热身放松**：运动前热身，运动后拉伸\n5. **注意安全**：如有不适及时停止\n\n您平时喜欢什么运动呢？',
    ],
  },
];

// 通用回复（当没有匹配到关键词时使用）
const GENERAL_RESPONSES: Record<string, string[]> = {
  'mental-health': [
    '[encouraging] 感谢您愿意与我分享。我能感受到您在认真思考自己的状况，这是很好的自我觉察。请继续告诉我更多，我在认真倾听。',
    '[thoughtful] 我理解您的感受。生活中确实会遇到各种挑战和困惑，这些情绪都是正常的。让我们一起来探讨一下，您觉得是什么让您有这样的想法呢？',
    '[happy] 很高兴您愿意和我聊这些。保持开放的心态来面对问题是非常好的态度。我会尽力帮助您，您还有什么想分享的吗？',
    '[encouraging] 每个人都会有需要倾诉的时候，您来找我聊天是一个积极的选择。不管是什么困扰您，我们可以一起慢慢探讨。',
  ],
  'rehabilitation': [
    '[encouraging] 康复是一个循序渐进的过程，您做得很好！坚持就是胜利。\n\n今天感觉怎么样？我们可以根据您的状态调整练习强度。记住，不要急于求成，按照自己的节奏来。',
    '[happy] 很高兴看到您积极进行康复锻炼！每一点进步都值得肯定。\n\n康复期间要注意：\n1. 量力而行，不要勉强\n2. 保持积极乐观的心态\n3. 按时进行康复训练\n4. 有任何不适及时告诉我',
    '[thoughtful] 康复需要耐心和毅力，您能坚持到现在已经很棒了。我们一起来看看今天可以做些什么来帮助您更好地恢复。',
  ],
};

export class DemoProvider implements LLMProvider {
  private findMatchingResponse(userMessage: string): string | null {
    const lowerMessage = userMessage.toLowerCase();

    for (const item of KEYWORD_RESPONSES) {
      if (item.keywords.some(keyword => lowerMessage.includes(keyword.toLowerCase()))) {
        return item.responses[Math.floor(Math.random() * item.responses.length)];
      }
    }

    return null;
  }

  private getRandomResponse(mode: string): string {
    const responses = GENERAL_RESPONSES[mode] || GENERAL_RESPONSES['mental-health'];
    return responses[Math.floor(Math.random() * responses.length)];
  }

  async chat(
    messages: ChatMessage[],
    config: LLMConfig,
    callbacks?: StreamCallbacks
  ): Promise<string> {
    await new Promise((resolve) => setTimeout(resolve, 500));

    const userMessage = this.getLastUserMessage(messages);
    const mode = this.detectMode(messages);

    // 首先尝试关键词匹配
    let response = userMessage ? this.findMatchingResponse(userMessage) : null;

    // 如果没有匹配到，使用通用回复
    if (!response) {
      response = this.getRandomResponse(mode);
    }

    callbacks?.onComplete?.(response);
    return response;
  }

  async chatStream(
    messages: ChatMessage[],
    config: LLMConfig,
    callbacks: StreamCallbacks
  ): Promise<void> {
    const userMessage = this.getLastUserMessage(messages);
    const mode = this.detectMode(messages);

    // 首先尝试关键词匹配
    let response = userMessage ? this.findMatchingResponse(userMessage) : null;

    // 如果没有匹配到，使用通用回复
    if (!response) {
      response = this.getRandomResponse(mode);
    }

    // 模拟打字效果，按词语输出而不是按字符
    const segments = this.splitIntoSegments(response);
    let fullText = '';

    for (const segment of segments) {
      await new Promise((resolve) => setTimeout(resolve, 20 + Math.random() * 30));
      fullText += segment;
      callbacks.onToken?.(segment);
    }

    callbacks.onComplete?.(fullText);
  }

  private getLastUserMessage(messages: ChatMessage[]): string | null {
    for (let i = messages.length - 1; i >= 0; i--) {
      if (messages[i].role === 'user') {
        return messages[i].content;
      }
    }
    return null;
  }

  private splitIntoSegments(text: string): string[] {
    // 按标点和换行分割，保持更自然的输出节奏
    const segments: string[] = [];
    let current = '';

    for (let i = 0; i < text.length; i++) {
      current += text[i];
      // 在标点符号、换行、或每3-5个字符后分割
      if (/[，。！？、：\n]/.test(text[i]) || (current.length >= 3 && Math.random() > 0.7)) {
        segments.push(current);
        current = '';
      }
    }

    if (current) {
      segments.push(current);
    }

    return segments;
  }

  private detectMode(messages: ChatMessage[]): string {
    const systemMessage = messages.find((m) => m.role === 'system');
    if (!systemMessage) return 'mental-health';

    if (systemMessage.content.includes('心理')) return 'mental-health';
    if (systemMessage.content.includes('康复')) return 'rehabilitation';

    return 'mental-health';
  }

  async isAvailable(): Promise<boolean> {
    return true;
  }

  async listModels(): Promise<string[]> {
    return ['demo-model'];
  }
}

export const demoProvider = new DemoProvider();
