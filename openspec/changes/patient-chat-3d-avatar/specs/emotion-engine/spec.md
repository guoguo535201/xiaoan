## ADDED Requirements

### Requirement: Response Emotion Detection
系统 SHALL 分析 AI 响应中的情感并输出情绪标签。

#### Scenario: Parse emotion tags from LLM
- **WHEN** LLM 响应包含情感标签（如 `[happy]`、`[sad]`）
- **THEN** 系统提取标签并触发对应的表情变化

#### Scenario: Infer emotion from content
- **WHEN** LLM 响应不包含显式情感标签
- **THEN** 系统使用规则匹配分析文本情感（关键词、语气词）

#### Scenario: Default neutral emotion
- **WHEN** 无法确定响应情感
- **THEN** 系统使用中性情感作为默认值

### Requirement: Emotion Categories
系统 SHALL 支持多种情感类别以驱动不同表情。

#### Scenario: Happy emotion
- **WHEN** 检测到积极、开心的内容
- **THEN** 系统输出 "happy" 情绪，驱动微笑表情

#### Scenario: Sad emotion
- **WHEN** 检测到悲伤、遗憾的内容
- **THEN** 系统输出 "sad" 情绪，驱动忧伤表情

#### Scenario: Concerned emotion
- **WHEN** 检测到担忧、关心的内容
- **THEN** 系统输出 "concerned" 情绪，驱动关切表情

#### Scenario: Encouraging emotion
- **WHEN** 检测到鼓励、支持的内容
- **THEN** 系统输出 "encouraging" 情绪，驱动温暖微笑

#### Scenario: Thoughtful emotion
- **WHEN** 检测到思考、解释的内容
- **THEN** 系统输出 "thoughtful" 情绪，驱动认真表情

### Requirement: Emotion Intensity
系统 SHALL 支持情感强度级别，实现更细腻的表情变化。

#### Scenario: Low intensity emotion
- **WHEN** 情感表达较弱（如"还不错"）
- **THEN** 系统输出低强度情绪，表情变化幅度较小

#### Scenario: High intensity emotion
- **WHEN** 情感表达强烈（如"太棒了！"）
- **THEN** 系统输出高强度情绪，表情变化幅度较大

### Requirement: Emotion Transition
系统 SHALL 支持情感之间的平滑过渡。

#### Scenario: Smooth expression transition
- **WHEN** 情感从一种切换到另一种
- **THEN** 表情在 0.3-0.5 秒内平滑过渡，避免突兀变化

#### Scenario: Maintain emotion during pause
- **WHEN** AI 正在生成响应
- **THEN** 角色保持当前表情直到新情感输出

### Requirement: LLM Emotion Prompting
系统 SHALL 引导 LLM 在响应中包含情感标签。

#### Scenario: System prompt includes emotion instruction
- **WHEN** 发送消息给 LLM
- **THEN** 系统提示词包含"请在响应开头使用情感标签"的指令

#### Scenario: Supported emotion tags
- **WHEN** LLM 生成响应
- **THEN** LLM 可使用 [happy]、[sad]、[concerned]、[encouraging]、[thoughtful]、[neutral] 标签
