import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export interface VRMModelOption {
  id: string;
  name: string;
  path: string;
  description: string;
  thumbnail?: string;
}

interface AvatarState {
  // Selected model
  selectedModelId: string;
  customModelUrl: string | null;

  // Available models
  availableModels: VRMModelOption[];

  // Actions
  setSelectedModel: (modelId: string) => void;
  setCustomModelUrl: (url: string | null) => void;
  addCustomModel: (model: VRMModelOption) => void;
  removeCustomModel: (modelId: string) => void;

  // Computed
  getCurrentModelUrl: () => string;
}

// Default built-in models
const DEFAULT_MODELS: VRMModelOption[] = [
  {
    id: 'default',
    name: '默认助手',
    path: '/models/default.vrm',
    description: '友好的健康助手形象',
  },
  {
    id: 'three-vrm-sample',
    name: 'Three-VRM 示例',
    path: 'https://pixiv.github.io/three-vrm/packages/three-vrm/examples/models/VRM1_Constraint_Twist_Sample.vrm',
    description: '官方示例模型（在线）',
  },
];

export const useAvatarStore = create<AvatarState>()(
  persist(
    (set, get) => ({
      selectedModelId: 'default',
      customModelUrl: null,
      availableModels: DEFAULT_MODELS,

      setSelectedModel: (modelId) => {
        set({ selectedModelId: modelId, customModelUrl: null });
      },

      setCustomModelUrl: (url) => {
        set({ customModelUrl: url, selectedModelId: 'custom' });
      },

      addCustomModel: (model) => {
        set((state) => ({
          availableModels: [...state.availableModels.filter(m => m.id !== model.id), model],
        }));
      },

      removeCustomModel: (modelId) => {
        set((state) => ({
          availableModels: state.availableModels.filter(m => m.id !== modelId),
          selectedModelId: state.selectedModelId === modelId ? 'default' : state.selectedModelId,
        }));
      },

      getCurrentModelUrl: () => {
        const state = get();

        // If custom URL is set, use it
        if (state.customModelUrl) {
          return state.customModelUrl;
        }

        // Find selected model
        const model = state.availableModels.find(m => m.id === state.selectedModelId);
        const url = model?.path || '/models/default.vrm';
        console.log('getCurrentModelUrl:', url, 'selectedId:', state.selectedModelId);
        return url;
      },
    }),
    {
      name: 'avatar-store',
      version: 2, // 增加版本号重置localStorage
      partialize: (state) => ({
        selectedModelId: state.selectedModelId,
        customModelUrl: state.customModelUrl,
      }),
      migrate: () => {
        // Reset to defaults on version change
        return {
          selectedModelId: 'default',
          customModelUrl: null,
        };
      },
    }
  )
);
