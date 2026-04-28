import { saveGenerationDownloads } from "./lib/downloads.js";
import { addPromptHistoryItem, loadPromptHistory } from "./lib/history.js";
import {
  BUILT_IN_MODELS,
  PROVIDERS,
  mergeModels,
  modelDisplayName,
  modelsForProvider,
  normalizeCustomFalModel
} from "./lib/modelCatalog.js";
import { generateImage } from "./lib/providers/index.js";
import {
  getApiKey,
  getCustomFalModels,
  getSelectedModelByProvider,
  getSelectedProvider,
  saveApiKey,
  saveCustomFalModels,
  saveSelectedModel,
  saveSelectedProvider
} from "./lib/storage.js";
import {
  formatReadableLocalTime,
  safeErrorMessage,
  truncateText
} from "./lib/utils.js";

const elements = {
  providerSelect: document.querySelector("#providerSelect"),
  apiKeyInput: document.querySelector("#apiKeyInput"),
  apiKeyLabel: document.querySelector("#apiKeyLabel"),
  saveApiKeyButton: document.querySelector("#saveApiKeyButton"),
  apiKeyState: document.querySelector("#apiKeyState"),
  modelSelect: document.querySelector("#modelSelect"),
  modelStatus: document.querySelector("#modelStatus"),
  promptInput: document.querySelector("#promptInput"),
  falOptions: document.querySelector("#falOptions"),
  aspectRatioSelect: document.querySelector("#aspectRatioSelect"),
  outputFormatSelect: document.querySelector("#outputFormatSelect"),
  generateButton: document.querySelector("#generateButton"),
  runningIndicator: document.querySelector("#runningIndicator"),
  messageArea: document.querySelector("#messageArea"),
  previewEmpty: document.querySelector("#previewEmpty"),
  imagePreview: document.querySelector("#imagePreview"),
  latestFilename: document.querySelector("#latestFilename"),
  customModelIdInput: document.querySelector("#customModelIdInput"),
  customModelLabelInput: document.querySelector("#customModelLabelInput"),
  addCustomModelButton: document.querySelector("#addCustomModelButton"),
  customModelsList: document.querySelector("#customModelsList"),
  historyList: document.querySelector("#historyList")
};

let models = [];
let customFalModels = [];
let selectedProvider = "xai";
let savedApiKey = "";
let isGenerating = false;

init();

async function init() {
  bindEvents();

  customFalModels = await getCustomFalModels();
  models = mergeModels(BUILT_IN_MODELS, customFalModels);
  selectedProvider = await getSelectedProvider("xai");
  elements.providerSelect.value = PROVIDERS[selectedProvider] ? selectedProvider : "xai";
  selectedProvider = elements.providerSelect.value;

  await refreshProviderState();
  renderCustomModels();
  await renderHistory();
}

function bindEvents() {
  elements.providerSelect.addEventListener("change", handleProviderChange);
  elements.saveApiKeyButton.addEventListener("click", handleSaveApiKey);
  elements.modelSelect.addEventListener("change", () => {
    saveSelectedModel(selectedProvider, elements.modelSelect.value);
    updateModelStatus();
  });
  elements.generateButton.addEventListener("click", handleGenerate);
  elements.addCustomModelButton.addEventListener("click", handleAddCustomModel);
  elements.promptInput.addEventListener("input", clearMessage);
  elements.apiKeyInput.addEventListener("input", clearMessage);
}

async function handleProviderChange() {
  selectedProvider = elements.providerSelect.value;
  await saveSelectedProvider(selectedProvider);
  await refreshProviderState();
  clearMessage();
}

async function refreshProviderState(preferredModelId = "") {
  const provider = PROVIDERS[selectedProvider];
  elements.apiKeyLabel.textContent = provider.apiKeyLabel;
  elements.apiKeyInput.placeholder = provider.apiKeyPlaceholder;
  elements.falOptions.classList.toggle("hidden", selectedProvider !== "fal");

  savedApiKey = await getApiKey(selectedProvider);
  updateApiKeyState();
  await renderModelOptions(preferredModelId);
}

async function renderModelOptions(preferredModelId = "") {
  const selectedByProvider = await getSelectedModelByProvider();
  const providerModels = modelsForProvider(models, selectedProvider);
  const selectedModelId =
    preferredModelId ||
    selectedByProvider[selectedProvider] ||
    providerModels[0]?.id ||
    "";

  elements.modelSelect.textContent = "";

  for (const model of providerModels) {
    const option = document.createElement("option");
    option.value = model.id;
    option.textContent = modelDisplayName(model);
    elements.modelSelect.append(option);
  }

  if (providerModels.some((model) => model.id === selectedModelId)) {
    elements.modelSelect.value = selectedModelId;
  }

  await saveSelectedModel(selectedProvider, elements.modelSelect.value);
  updateModelStatus();
}

async function handleSaveApiKey() {
  const nextApiKey = elements.apiKeyInput.value.trim();

  if (!nextApiKey) {
    showMessage("Enter an API key before saving.", "error");
    return;
  }

  await saveApiKey(selectedProvider, nextApiKey);
  savedApiKey = nextApiKey;
  elements.apiKeyInput.value = "";
  updateApiKeyState();
  showMessage(`${PROVIDERS[selectedProvider].label} API key saved locally.`, "success");
}

async function handleGenerate() {
  if (isGenerating) return;

  const apiKey = elements.apiKeyInput.value.trim() || savedApiKey;
  const prompt = elements.promptInput.value.trim();
  const model = getSelectedModel();

  if (!apiKey) {
    showMessage("API key is required. Save it first or enter it above.", "error");
    return;
  }

  if (!prompt) {
    showMessage("Prompt is required.", "error");
    return;
  }

  if (!model) {
    showMessage("Choose a supported model.", "error");
    return;
  }

  const params = collectParams(model);

  setGenerating(true);
  clearMessage();
  updateRunningStatus("Generating image...");

  try {
    if (apiKey !== savedApiKey) {
      await saveApiKey(selectedProvider, apiKey);
      savedApiKey = apiKey;
      elements.apiKeyInput.value = "";
      updateApiKeyState();
    }

    await saveSelectedModel(selectedProvider, model.id);

    const result = await generateImage({
      apiKey,
      model,
      prompt,
      params,
      onStatus: updateRunningStatus
    });

    const downloads = await saveGenerationDownloads({
      imageReference: result.imageReference,
      providerLabel: PROVIDERS[model.provider].label,
      modelLabel: model.label,
      modelId: model.id,
      endpoint: result.endpoint,
      params: result.params,
      prompt,
      revisedPrompt: result.revisedPrompt
    });

    showPreview(result.imageReference, downloads.imageFileName);
    await addPromptHistoryItem({
      prompt,
      provider: model.provider,
      modelId: model.id,
      modelLabel: modelDisplayName(model),
      params
    });
    await renderHistory();
    showMessage(
      `Generated and saved ${downloads.imageFileName} with ${downloads.markdownFileName}.`,
      "success"
    );
  } catch (error) {
    showMessage(safeErrorMessage(error), "error");
  } finally {
    setGenerating(false);
  }
}

async function handleAddCustomModel() {
  const endpointId = elements.customModelIdInput.value.trim();
  const label = elements.customModelLabelInput.value.trim();

  if (!endpointId) {
    showMessage("Enter a fal.ai endpoint ID to add a custom model.", "error");
    return;
  }

  if (!endpointId.includes("/")) {
    showMessage("fal.ai endpoint ID should look like owner/model-name.", "error");
    return;
  }

  const nextModel = normalizeCustomFalModel({ endpointId, label });
  const withoutDuplicate = customFalModels.filter((model) => model.id !== nextModel.id);
  customFalModels = [nextModel, ...withoutDuplicate];
  await saveCustomFalModels(customFalModels);

  models = mergeModels(BUILT_IN_MODELS, customFalModels);
  elements.customModelIdInput.value = "";
  elements.customModelLabelInput.value = "";
  renderCustomModels();

  if (selectedProvider !== "fal") {
    selectedProvider = "fal";
    elements.providerSelect.value = "fal";
    await saveSelectedProvider("fal");
  }

  await refreshProviderState(nextModel.id);
  showMessage(`Added custom fal.ai model: ${nextModel.endpointId}.`, "success");
}

function getSelectedModel() {
  return models.find((model) => model.id === elements.modelSelect.value);
}

function collectParams(model) {
  if (model.provider !== "fal") return {};

  const params = {};
  if (elements.aspectRatioSelect.value) {
    params.aspect_ratio = elements.aspectRatioSelect.value;
  }
  if (elements.outputFormatSelect.value) {
    params.output_format = elements.outputFormatSelect.value;
  }

  return params;
}

function updateApiKeyState() {
  if (savedApiKey) {
    elements.apiKeyState.textContent = "Saved";
    elements.apiKeyState.classList.add("saved");
  } else {
    elements.apiKeyState.textContent = "Not saved";
    elements.apiKeyState.classList.remove("saved");
  }
}

function updateModelStatus() {
  const model = getSelectedModel();
  elements.modelStatus.textContent = model?.status ? model.status : "";
}

function setGenerating(nextValue) {
  isGenerating = nextValue;
  elements.generateButton.disabled = nextValue;
  elements.saveApiKeyButton.disabled = nextValue;
  elements.providerSelect.disabled = nextValue;
  elements.modelSelect.disabled = nextValue;
  elements.promptInput.disabled = nextValue;
  elements.apiKeyInput.disabled = nextValue;
  elements.addCustomModelButton.disabled = nextValue;
  elements.runningIndicator.classList.toggle("hidden", !nextValue);
}

function updateRunningStatus(message) {
  elements.runningIndicator.textContent = message;
}

function showPreview(imageReference, imageFileName) {
  elements.imagePreview.src = imageReference;
  elements.imagePreview.classList.remove("hidden");
  elements.previewEmpty.classList.add("hidden");
  elements.latestFilename.textContent = imageFileName;
}

function renderCustomModels() {
  elements.customModelsList.textContent = "";

  if (customFalModels.length === 0) {
    return;
  }

  const fragment = document.createDocumentFragment();

  for (const model of customFalModels) {
    const item = document.createElement("article");
    item.className = "custom-model-item";

    const name = document.createElement("div");
    name.className = "custom-model-name";
    name.textContent = model.label;

    const meta = document.createElement("div");
    meta.className = "custom-model-meta";
    meta.textContent = model.endpointId;

    const actions = document.createElement("div");
    actions.className = "custom-model-actions";

    const removeButton = document.createElement("button");
    removeButton.type = "button";
    removeButton.textContent = "Remove";
    removeButton.addEventListener("click", async () => {
      customFalModels = customFalModels.filter((customModel) => customModel.id !== model.id);
      await saveCustomFalModels(customFalModels);
      models = mergeModels(BUILT_IN_MODELS, customFalModels);
      renderCustomModels();
      await refreshProviderState();
      showMessage(`Removed custom model: ${model.endpointId}.`, "success");
    });

    actions.append(removeButton);
    item.append(name, meta, actions);
    fragment.append(item);
  }

  elements.customModelsList.append(fragment);
}

async function renderHistory() {
  const history = await loadPromptHistory();
  elements.historyList.textContent = "";

  if (history.length === 0) {
    const empty = document.createElement("div");
    empty.className = "history-empty";
    empty.textContent = "No prompts yet.";
    elements.historyList.append(empty);
    return;
  }

  const fragment = document.createDocumentFragment();

  for (const item of history) {
    fragment.append(createHistoryItem(item));
  }

  elements.historyList.append(fragment);
}

function createHistoryItem(item) {
  const wrapper = document.createElement("article");
  wrapper.className = "history-item";

  const meta = document.createElement("div");
  meta.className = "history-meta";
  const createdAt = item.createdAt
    ? formatReadableLocalTime(new Date(item.createdAt))
    : "Unknown time";
  meta.textContent = `${createdAt} / ${item.modelLabel || item.modelId || "unknown model"}`;

  const prompt = document.createElement("div");
  prompt.className = "history-prompt";
  prompt.title = item.prompt || "";
  prompt.textContent = truncateText(item.prompt || "", 220);

  const actions = document.createElement("div");
  actions.className = "history-actions";

  const reuseButton = document.createElement("button");
  reuseButton.type = "button";
  reuseButton.textContent = "Reuse";
  reuseButton.addEventListener("click", async () => {
    const model = models.find((candidate) => candidate.id === item.modelId);
    if (model) {
      selectedProvider = model.provider;
      elements.providerSelect.value = model.provider;
      await saveSelectedProvider(model.provider);
      await refreshProviderState(model.id);
    }
    elements.promptInput.value = item.prompt || "";
    applyHistoryParams(item.params || {});
    elements.promptInput.focus();
    clearMessage();
  });

  actions.append(reuseButton);
  wrapper.append(meta, prompt, actions);
  return wrapper;
}

function applyHistoryParams(params) {
  elements.aspectRatioSelect.value = params.aspect_ratio || "";
  elements.outputFormatSelect.value = params.output_format || "";
}

function showMessage(message, type) {
  elements.messageArea.textContent = message;
  elements.messageArea.className = `message ${type}`;
}

function clearMessage() {
  elements.messageArea.textContent = "";
  elements.messageArea.className = "message hidden";
}
