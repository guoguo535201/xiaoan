## ADDED Requirements

### Requirement: Camera Access
系统 SHALL 支持访问用户摄像头进行视觉识别。

#### Scenario: Request camera permission
- **WHEN** 用户启用视觉识别功能
- **THEN** 系统请求摄像头权限

#### Scenario: Permission granted
- **WHEN** 用户授权摄像头访问
- **THEN** 系统显示摄像头预览画面（可选显示/隐藏）

#### Scenario: Permission denied
- **WHEN** 用户拒绝摄像头权限
- **THEN** 系统提示视觉识别功能不可用，其他功能正常运行

### Requirement: Face Detection
系统 SHALL 检测视频流中的人脸。

#### Scenario: Detect face in frame
- **WHEN** 用户面部出现在摄像头画面中
- **THEN** 系统检测到人脸并开始表情分析

#### Scenario: No face detected
- **WHEN** 画面中没有检测到人脸
- **THEN** 系统显示"未检测到面部"提示

#### Scenario: Multiple faces
- **WHEN** 画面中检测到多张人脸
- **THEN** 系统使用最大/最近的人脸进行分析

### Requirement: Facial Expression Recognition
系统 SHALL 识别用户的面部表情并分类。

#### Scenario: Detect happy expression
- **WHEN** 用户展示微笑
- **THEN** 系统识别为"happy"表情

#### Scenario: Detect sad expression
- **WHEN** 用户展示悲伤表情
- **THEN** 系统识别为"sad"表情

#### Scenario: Detect neutral expression
- **WHEN** 用户展示平静表情
- **THEN** 系统识别为"neutral"表情

#### Scenario: Detect surprised expression
- **WHEN** 用户展示惊讶表情
- **THEN** 系统识别为"surprised"表情

### Requirement: Expression-Aware Response
系统 SHALL 将识别到的用户表情作为对话上下文。

#### Scenario: Include expression in context
- **WHEN** 用户发送消息且检测到表情
- **THEN** 系统将用户表情信息（如"用户看起来有些担忧"）加入对话上下文

#### Scenario: Adaptive response
- **WHEN** 检测到用户悲伤表情
- **THEN** AI 响应更加温暖和关怀

### Requirement: Privacy Controls
系统 SHALL 提供视觉识别的隐私控制选项。

#### Scenario: Toggle camera preview
- **WHEN** 用户点击隐藏摄像头预览
- **THEN** 摄像头预览画面隐藏，但识别继续运行

#### Scenario: Disable vision recognition
- **WHEN** 用户关闭视觉识别开关
- **THEN** 系统停止摄像头访问，释放摄像头资源

#### Scenario: Local processing only
- **WHEN** 视觉识别运行
- **THEN** 所有面部分析在浏览器本地完成，不上传图像数据
