export const PROVIDERS = Object.freeze({
  xai: {
    id: "xai",
    label: "xAI direct",
    apiKeyLabel: "xAI API key",
    apiKeyPlaceholder: "xai-..."
  },
  fal: {
    id: "fal",
    label: "fal.ai",
    apiKeyLabel: "fal.ai API key",
    apiKeyPlaceholder: "fal..."
  }
});

export const BUILT_IN_MODELS = Object.freeze([
  {
    id: "xai:grok-imagine-image",
    provider: "xai",
    label: "Grok Imagine Image",
    endpointModel: "grok-imagine-image",
    endpoint: "https://api.x.ai/v1/images/generations",
    mode: "text-to-image",
    status: "stable"
  },
  {
    id: "xai:grok-imagine-image-quality",
    provider: "xai",
    label: "Grok Imagine Image Quality",
    endpointModel: "grok-imagine-image-quality",
    endpoint: "https://api.x.ai/v1/images/generations",
    mode: "text-to-image",
    status: "stable"
  },
  {
    id: "fal:openai/gpt-image-2",
    provider: "fal",
    label: "GPT Image 2",
    endpointId: "openai/gpt-image-2",
    mode: "text-to-image",
    status: "beta",
    inputDefaults: {
      num_images: 1,
      output_format: "png"
    }
  },
  {
    id: "fal:fal-ai/nano-banana-pro",
    provider: "fal",
    label: "Nano Banana Pro",
    endpointId: "fal-ai/nano-banana-pro",
    mode: "text-to-image",
    status: "stable",
    inputDefaults: {
      num_images: 1,
      output_format: "png"
    }
  },
  {
    id: "fal:fal-ai/nano-banana-2",
    provider: "fal",
    label: "Nano Banana 2",
    endpointId: "fal-ai/nano-banana-2",
    mode: "text-to-image",
    status: "stable",
    inputDefaults: {
      num_images: 1,
      output_format: "png"
    }
  },
  {
    id: "fal:xai/grok-imagine-image",
    provider: "fal",
    label: "Grok Imagine Image",
    endpointId: "xai/grok-imagine-image",
    mode: "text-to-image",
    status: "stable",
    inputDefaults: {
      num_images: 1,
      output_format: "png"
    }
  },
  {
    id: "fal:xai/grok-imagine-image/quality/text-to-image",
    provider: "fal",
    label: "Grok Imagine Quality",
    endpointId: "xai/grok-imagine-image/quality/text-to-image",
    mode: "text-to-image",
    status: "stable",
    inputDefaults: {
      num_images: 1,
      output_format: "png"
    }
  }
]);

export function normalizeCustomFalModel({ endpointId, label }) {
  const normalizedEndpoint = String(endpointId || "").trim();
  const normalizedLabel = String(label || "").trim() || normalizedEndpoint;

  return {
    id: `custom:fal:${normalizedEndpoint}`,
    provider: "fal",
    label: normalizedLabel,
    endpointId: normalizedEndpoint,
    mode: "text-to-image",
    status: "custom",
    custom: true,
    inputDefaults: {
      num_images: 1,
      output_format: "png"
    }
  };
}

export function mergeModels(builtInModels, customModels) {
  const modelMap = new Map();

  for (const model of builtInModels) {
    modelMap.set(model.id, model);
  }

  for (const model of customModels) {
    modelMap.set(model.id, model);
  }

  return Array.from(modelMap.values()).filter((model) => model.enabled !== false);
}

export function modelsForProvider(models, provider) {
  return models.filter((model) => model.provider === provider);
}

export function modelDisplayName(model) {
  const providerLabel = PROVIDERS[model.provider]?.label || model.provider;
  return `${providerLabel} / ${model.label}`;
}
