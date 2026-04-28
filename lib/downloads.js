import { getDownloadStamp, saveDownloadStamp } from "./storage.js";
import {
  buildPromptMarkdown,
  extensionFromImageReference,
  formatLocalTimestamp,
  formatReadableLocalTime
} from "./utils.js";

export async function saveGenerationDownloads({
  imageReference,
  providerLabel,
  modelLabel,
  modelId,
  endpoint,
  params,
  prompt,
  revisedPrompt
}) {
  const baseName = await nextDownloadBaseName();
  const imageExtension = extensionFromImageReference(imageReference);
  const imageFileName = `${baseName}.${imageExtension}`;
  const markdownFileName = `${baseName}.md`;

  const imageDownloadId = await downloadImage(imageReference, imageFileName);
  const markdown = buildPromptMarkdown({
    generatedAt: formatReadableLocalTime(new Date()),
    providerLabel,
    modelLabel,
    modelId,
    endpoint,
    imageFileName,
    params,
    prompt,
    revisedPrompt
  });
  const markdownDownloadId = await downloadMarkdown(markdown, markdownFileName);

  return {
    baseName,
    imageFileName,
    markdownFileName,
    imageDownloadId,
    markdownDownloadId
  };
}

async function nextDownloadBaseName() {
  const timestamp = formatLocalTimestamp(new Date());
  const lastStamp = await getDownloadStamp();
  const nextCounter = lastStamp?.timestamp === timestamp ? lastStamp.counter + 1 : 0;

  await saveDownloadStamp({
    timestamp,
    counter: nextCounter
  });

  return nextCounter === 0 ? timestamp : `${timestamp}-${nextCounter}`;
}

async function downloadImage(imageReference, filename) {
  return chrome.downloads.download({
    url: imageReference,
    filename,
    conflictAction: "uniquify",
    saveAs: false
  });
}

async function downloadMarkdown(markdown, filename) {
  const blob = new Blob([markdown], {
    type: "text/markdown;charset=utf-8"
  });
  const objectUrl = URL.createObjectURL(blob);

  try {
    return await chrome.downloads.download({
      url: objectUrl,
      filename,
      conflictAction: "uniquify",
      saveAs: false
    });
  } finally {
    setTimeout(() => URL.revokeObjectURL(objectUrl), 60_000);
  }
}
