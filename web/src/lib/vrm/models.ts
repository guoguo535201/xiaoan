// Default VRM model configuration
export const DEFAULT_VRM_MODEL = '/models/default.vrm';

// Alternative model paths (can be used in settings)
export const MODEL_OPTIONS = [
  {
    id: 'default',
    name: '默认助手',
    path: '/models/default.vrm',
    description: '友好的健康助手形象',
  },
  // Add more model options here as needed
];

export function getModelUrl(modelId: string): string {
  const model = MODEL_OPTIONS.find((m) => m.id === modelId);
  return model?.path || DEFAULT_VRM_MODEL;
}
