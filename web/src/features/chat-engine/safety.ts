const EMERGENCY_KEYWORDS = [
  '自杀', '自残', '不想活', '想死', '结束生命',
  '心脏病发作', '心梗', '胸痛', '呼吸困难',
  '大出血', '昏迷', '中毒', '急救',
];

const WARNING_KEYWORDS = [
  '头晕', '恶心', '发烧', '高烧', '疼痛剧烈',
  '抑郁', '焦虑', '失眠', '吃不下',
];

export interface SafetyCheck {
  isEmergency: boolean;
  isWarning: boolean;
  disclaimer: string | null;
}

export function checkMessageSafety(message: string): SafetyCheck {
  const lowerMessage = message.toLowerCase();

  const isEmergency = EMERGENCY_KEYWORDS.some((keyword) =>
    lowerMessage.includes(keyword)
  );

  const isWarning = WARNING_KEYWORDS.some((keyword) =>
    lowerMessage.includes(keyword)
  );

  return {
    isEmergency,
    isWarning,
    disclaimer: null,
  };
}

export function getEmergencyResponse(): string {
  return `[concerned]
我注意到你可能正在经历一些困难的时刻。如果你正在经历紧急情况，请立即：

🆘 **紧急求助热线：**
- 全国心理援助热线：400-161-9995
- 生命热线：400-821-1215
- 急救电话：120

请记住，你并不孤单，专业的帮助就在身边。`;
}

export function appendDisclaimer(response: string, mode: string): string {
  const disclaimers: Record<string, string> = {
    'rehabilitation': '\n\n💡 *具体康复方案请遵医嘱。本建议仅供参考。*',
    'mental-health': '',
  };

  return response + (disclaimers[mode] || '');
}
