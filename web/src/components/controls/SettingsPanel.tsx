'use client';

import { useState, useRef } from 'react';
import { useChatStore } from '@/store/chatStore';
import { useVoiceStore } from '@/features/voice/store';
import { useAvatarStore } from '@/store/avatarStore';

interface SettingsPanelProps {
  isOpen: boolean;
  onClose: () => void;
}

type SettingsTab = 'llm' | 'voice' | 'avatar';

export function SettingsPanel({ isOpen, onClose }: SettingsPanelProps) {
  const [activeTab, setActiveTab] = useState<SettingsTab>('llm');

  if (!isOpen) return null;

  return (
    <>
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black/50 z-40"
        onClick={onClose}
      />

      {/* Panel */}
      <div className="fixed right-0 top-0 h-full w-full max-w-md bg-white shadow-xl z-50 overflow-hidden flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b">
          <h2 className="text-lg font-semibold">设置</h2>
          <button
            onClick={onClose}
            className="p-2 hover:bg-gray-100 rounded-lg"
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              viewBox="0 0 24 24"
              fill="currentColor"
              className="w-5 h-5"
            >
              <path
                fillRule="evenodd"
                d="M5.47 5.47a.75.75 0 011.06 0L12 10.94l5.47-5.47a.75.75 0 111.06 1.06L13.06 12l5.47 5.47a.75.75 0 11-1.06 1.06L12 13.06l-5.47 5.47a.75.75 0 01-1.06-1.06L10.94 12 5.47 6.53a.75.75 0 010-1.06z"
                clipRule="evenodd"
              />
            </svg>
          </button>
        </div>

        {/* Tabs */}
        <div className="flex border-b">
          {(['llm', 'voice', 'avatar'] as const).map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`flex-1 py-3 text-sm font-medium transition-colors ${
                activeTab === tab
                  ? 'text-blue-600 border-b-2 border-blue-600'
                  : 'text-gray-500 hover:text-gray-700'
              }`}
            >
              {tab === 'llm' && 'AI 模型'}
              {tab === 'voice' && '语音'}
              {tab === 'avatar' && '头像'}
            </button>
          ))}
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-4">
          {activeTab === 'llm' && <LLMSettings />}
          {activeTab === 'voice' && <VoiceSettings />}
          {activeTab === 'avatar' && <AvatarSettings />}
        </div>
      </div>
    </>
  );
}

function LLMSettings() {
  const { llmConfig, setLLMConfig } = useChatStore();

  // 切换后端时自动设置默认值
  const handleBackendChange = (backend: string) => {
    const newConfig: Partial<typeof llmConfig> = {
      backend: backend as 'openai' | 'demo' | 'hitales' | 'lyapi'
    };

    if (backend === 'lyapi') {
      newConfig.baseUrl = 'https://lyapi.com/v1';
      newConfig.apiKey = 'sk-DQD0T1qcgE18Go4ZHBbrOhMa5IwhDDJryLATXRSRfUHrtp63';
      newConfig.model = 'gpt-4o-mini';
    }

    setLLMConfig(newConfig);
  };

  return (
    <div className="space-y-6">
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-2">
          AI 后端
        </label>
        <select
          value={llmConfig.backend}
          onChange={(e) => handleBackendChange(e.target.value)}
          className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
        >
          <option value="lyapi">LY API (推荐)</option>
          <option value="hitales">Hitales 大模型 (公司)</option>
          <option value="openai">OpenAI API</option>
          <option value="demo">演示模式 (离线)</option>
        </select>
      </div>

      {(llmConfig.backend === 'lyapi' || llmConfig.backend === 'openai') && (
        <>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              模型名称
            </label>
            <input
              type="text"
              value={llmConfig.model}
              onChange={(e) => setLLMConfig({ model: e.target.value })}
              placeholder="gpt-4o-mini"
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              API 地址
            </label>
            <input
              type="text"
              value={llmConfig.baseUrl || ''}
              onChange={(e) => setLLMConfig({ baseUrl: e.target.value })}
              placeholder={llmConfig.backend === 'lyapi' ? 'https://lyapi.com/v1' : 'https://api.openai.com/v1'}
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              API Key
            </label>
            <input
              type="password"
              value={llmConfig.apiKey || ''}
              onChange={(e) => setLLMConfig({ apiKey: e.target.value })}
              placeholder="sk-..."
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
        </>
      )}

      {llmConfig.backend === 'hitales' && (
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            API 地址
          </label>
          <input
            type="text"
            value={llmConfig.baseUrl || '/api/hitales'}
            onChange={(e) => setLLMConfig({ baseUrl: e.target.value })}
            placeholder="/api/hitales"
            className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
          <p className="text-xs text-gray-500 mt-1">
            使用公司大模型服务
          </p>
        </div>
      )}

      {llmConfig.backend === 'demo' && (
        <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-3">
          <p className="text-sm text-yellow-800">
            演示模式使用预设回复，不连接任何 AI 服务。适合离线测试界面。
          </p>
        </div>
      )}

      {llmConfig.backend !== 'demo' && (
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            温度 (Temperature): {llmConfig.temperature?.toFixed(1)}
          </label>
          <input
            type="range"
            min="0"
            max="1"
            step="0.1"
            value={llmConfig.temperature || 0.7}
            onChange={(e) => setLLMConfig({ temperature: parseFloat(e.target.value) })}
            className="w-full"
          />
        </div>
      )}
    </div>
  );
}

function VoiceSettings() {
  const voiceStore = useVoiceStore();

  // 火山引擎 TTS 语音选项
  const bytedanceTTSVoices = {
    'zh_female_yuanqinvyou_moon_bigtts': '元气女友（推荐）',
    'zh_female_sajiaonvyou_moon_bigtts': '甜美女生',
    'zh_female_tianxinxiaomei_emo_v2_mars_bigtts': '甜心小美',
  };

  // AI语音（LY API）语音选项
  const edgeTTSVoices = {
    'zh-CN-XiaoxiaoNeural': '晓晓（女，温柔）',
    'zh-CN-XiaoyiNeural': '晓依（女，活泼）',
    'zh-CN-XiaohanNeural': '晓涵（女，知性）',
    'zh-CN-XiaomengNeural': '晓梦（女，甜美）',
    'zh-CN-YunxiNeural': '云希（男，青年）',
    'zh-CN-YunjianNeural': '云健（男，播音）',
    'zh-CN-YunyangNeural': '云扬（男，新闻）',
  };

  return (
    <div className="space-y-6">
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-2">
          语音识别引擎
        </label>
        <select
          value={voiceStore.sttEngine}
          onChange={(e) => voiceStore.setSettings({ sttEngine: e.target.value as 'web-speech' | 'whisper' })}
          className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
        >
          <option value="web-speech">浏览器原生</option>
          <option value="whisper">Whisper (本地)</option>
        </select>
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-2">
          语音合成引擎
        </label>
        <select
          value={voiceStore.ttsEngine}
          onChange={(e) => voiceStore.setSettings({ ttsEngine: e.target.value as 'bytedance-tts' | 'edge-tts' })}
          className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
        >
          <option value="bytedance-tts">火山引擎语音（推荐）</option>
          <option value="edge-tts">AI语音（LY API）</option>
        </select>
      </div>

      {voiceStore.ttsEngine === 'bytedance-tts' && (
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            语音角色
          </label>
          <select
            value={voiceStore.bytedanceTTSVoice || 'zh_female_yuanqinvyou_moon_bigtts'}
            onChange={(e) => voiceStore.setSettings({ bytedanceTTSVoice: e.target.value })}
            className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            {Object.entries(bytedanceTTSVoices).map(([value, label]) => (
              <option key={value} value={value}>{label}</option>
            ))}
          </select>
        </div>
      )}

      {voiceStore.ttsEngine === 'edge-tts' && (
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            语音角色
          </label>
          <select
            value={voiceStore.edgeTTSVoice || 'zh-CN-XiaoxiaoNeural'}
            onChange={(e) => voiceStore.setSettings({ edgeTTSVoice: e.target.value })}
            className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            {Object.entries(edgeTTSVoices).map(([value, label]) => (
              <option key={value} value={value}>{label}</option>
            ))}
          </select>
        </div>
      )}

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-2">
          语速: {voiceStore.ttsRate.toFixed(1)}x
        </label>
        <input
          type="range"
          min="0.5"
          max="2"
          step="0.1"
          value={voiceStore.ttsRate}
          onChange={(e) => voiceStore.setSettings({ ttsRate: parseFloat(e.target.value) })}
          className="w-full"
        />
      </div>

      {voiceStore.ttsEngine === 'bytedance-tts' && (
        <div className="bg-purple-50 border border-purple-200 rounded-lg p-3">
          <p className="text-sm text-purple-800">
            <strong>火山引擎语音</strong> - 字节跳动 AI 语音技术，"元气女友"语音特别适合心理支持场景，自然亲切。
          </p>
        </div>
      )}

      {voiceStore.ttsEngine === 'edge-tts' && (
        <div className="bg-amber-50 border border-amber-200 rounded-lg p-3">
          <p className="text-sm text-amber-800">
            <strong>AI语音</strong> - 效果自然，需要网络请求，可能有延迟。超时会自动切换到浏览器语音。
          </p>
        </div>
      )}
    </div>
  );
}

function AvatarSettings() {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const avatarStore = useAvatarStore();
  const [uploadedFileName, setUploadedFileName] = useState<string | null>(null);

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file && file.name.endsWith('.vrm')) {
      // Create a local URL for the uploaded file
      const url = URL.createObjectURL(file);
      avatarStore.setCustomModelUrl(url);
      setUploadedFileName(file.name);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    const file = e.dataTransfer.files?.[0];
    if (file && file.name.endsWith('.vrm')) {
      const url = URL.createObjectURL(file);
      avatarStore.setCustomModelUrl(url);
      setUploadedFileName(file.name);
    }
  };

  return (
    <div className="space-y-6">
      {/* Model Selection */}
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-2">
          选择模型
        </label>
        <div className="space-y-2">
          {avatarStore.availableModels.map((model) => (
            <button
              key={model.id}
              onClick={() => avatarStore.setSelectedModel(model.id)}
              className={`w-full text-left p-3 rounded-lg border transition-colors ${
                avatarStore.selectedModelId === model.id && !avatarStore.customModelUrl
                  ? 'border-blue-500 bg-blue-50'
                  : 'border-gray-200 hover:border-gray-300'
              }`}
            >
              <div className="font-medium text-sm">{model.name}</div>
              <div className="text-xs text-gray-500">{model.description}</div>
            </button>
          ))}
        </div>
      </div>

      {/* Custom Upload */}
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-2">
          上传自定义模型
        </label>
        <div
          onClick={() => fileInputRef.current?.click()}
          onDrop={handleDrop}
          onDragOver={(e) => e.preventDefault()}
          className={`border-2 border-dashed rounded-lg p-6 text-center cursor-pointer transition-colors ${
            avatarStore.customModelUrl
              ? 'border-blue-500 bg-blue-50'
              : 'border-gray-300 hover:border-gray-400'
          }`}
        >
          {avatarStore.customModelUrl ? (
            <div>
              <p className="text-sm text-blue-600 font-medium">
                已上传: {uploadedFileName || '自定义模型'}
              </p>
              <p className="text-xs text-gray-500 mt-1">点击更换</p>
            </div>
          ) : (
            <p className="text-gray-500 text-sm">
              将 VRM 文件拖放到此处
              <br />
              或点击选择文件
            </p>
          )}
          <input
            ref={fileInputRef}
            type="file"
            accept=".vrm"
            onChange={handleFileSelect}
            className="hidden"
          />
        </div>
      </div>

      {/* Clear Custom Model Button */}
      {avatarStore.customModelUrl && (
        <button
          onClick={() => {
            avatarStore.setSelectedModel('default');
            setUploadedFileName(null);
          }}
          className="w-full py-2 text-sm text-red-600 hover:text-red-700"
        >
          清除自定义模型
        </button>
      )}

      <div className="bg-gray-50 rounded-lg p-3">
        <p className="text-xs text-gray-500">
          支持 VRM 0.x 和 VRM 1.0 格式。
          <br />
          可从{' '}
          <a
            href="https://hub.vroid.com"
            target="_blank"
            rel="noopener noreferrer"
            className="text-blue-500 hover:underline"
          >
            VRoid Hub
          </a>{' '}
          下载免费模型。
        </p>
      </div>
    </div>
  );
}

export default SettingsPanel;
