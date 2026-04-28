export const STORAGE_KEYS = Object.freeze({
  apiKeys: "apiKeys",
  selectedProvider: "selectedProvider",
  selectedModelByProvider: "selectedModelByProvider",
  promptHistory: "promptHistory",
  downloadStamp: "downloadStamp",
  customFalModels: "customFalModels"
});

export async function getApiKeys() {
  const result = await chrome.storage.local.get(STORAGE_KEYS.apiKeys);
  return result[STORAGE_KEYS.apiKeys] || {};
}

export async function getApiKey(provider) {
  const apiKeys = await getApiKeys();
  return apiKeys[provider] || "";
}

export async function saveApiKey(provider, apiKey) {
  const apiKeys = await getApiKeys();
  await chrome.storage.local.set({
    [STORAGE_KEYS.apiKeys]: {
      ...apiKeys,
      [provider]: apiKey
    }
  });
}

export async function getSelectedProvider(defaultProvider = "xai") {
  const result = await chrome.storage.local.get(STORAGE_KEYS.selectedProvider);
  return result[STORAGE_KEYS.selectedProvider] || defaultProvider;
}

export async function saveSelectedProvider(provider) {
  await chrome.storage.local.set({
    [STORAGE_KEYS.selectedProvider]: provider
  });
}

export async function getSelectedModelByProvider() {
  const result = await chrome.storage.local.get(STORAGE_KEYS.selectedModelByProvider);
  return result[STORAGE_KEYS.selectedModelByProvider] || {};
}

export async function saveSelectedModel(provider, modelId) {
  const current = await getSelectedModelByProvider();
  await chrome.storage.local.set({
    [STORAGE_KEYS.selectedModelByProvider]: {
      ...current,
      [provider]: modelId
    }
  });
}

export async function getPromptHistory() {
  const result = await chrome.storage.local.get(STORAGE_KEYS.promptHistory);
  return Array.isArray(result[STORAGE_KEYS.promptHistory])
    ? result[STORAGE_KEYS.promptHistory]
    : [];
}

export async function savePromptHistory(history) {
  await chrome.storage.local.set({
    [STORAGE_KEYS.promptHistory]: history
  });
}

export async function getDownloadStamp() {
  const result = await chrome.storage.local.get(STORAGE_KEYS.downloadStamp);
  return result[STORAGE_KEYS.downloadStamp] || null;
}

export async function saveDownloadStamp(stamp) {
  await chrome.storage.local.set({
    [STORAGE_KEYS.downloadStamp]: stamp
  });
}

export async function getCustomFalModels() {
  const result = await chrome.storage.local.get(STORAGE_KEYS.customFalModels);
  return Array.isArray(result[STORAGE_KEYS.customFalModels])
    ? result[STORAGE_KEYS.customFalModels]
    : [];
}

export async function saveCustomFalModels(models) {
  await chrome.storage.local.set({
    [STORAGE_KEYS.customFalModels]: models
  });
}
