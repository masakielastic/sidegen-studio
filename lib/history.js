import { getPromptHistory, savePromptHistory } from "./storage.js";

const MAX_HISTORY_ITEMS = 20;

export async function addPromptHistoryItem({ prompt, provider, modelId, modelLabel, params }) {
  const normalizedPrompt = prompt.trim();
  const current = await getPromptHistory();

  const withoutDuplicate = current.filter((item) => {
    return (
      item.prompt !== normalizedPrompt ||
      item.provider !== provider ||
      item.modelId !== modelId
    );
  });

  const next = [
    {
      id: crypto.randomUUID(),
      prompt: normalizedPrompt,
      provider,
      modelId,
      modelLabel,
      params: params || {},
      createdAt: new Date().toISOString()
    },
    ...withoutDuplicate
  ].slice(0, MAX_HISTORY_ITEMS);

  await savePromptHistory(next);
  return next;
}

export async function loadPromptHistory() {
  return getPromptHistory();
}
