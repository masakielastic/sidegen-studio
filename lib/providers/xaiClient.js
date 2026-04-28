import { extractImageReference, extractRevisedPrompt } from "./imageResult.js";

const XAI_IMAGE_GENERATION_URL = "https://api.x.ai/v1/images/generations";

export async function generateXaiImage({ apiKey, model, prompt }) {
  const response = await fetch(XAI_IMAGE_GENERATION_URL, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      model: model.endpointModel,
      prompt
    })
  });

  const payload = await readPayload(response);

  if (!response.ok) {
    throw new Error(extractApiErrorMessage(payload, response.status, "xAI"));
  }

  const imageReference = extractImageReference(payload);

  if (!imageReference) {
    throw new Error("The xAI response did not contain an image URL or base64 image.");
  }

  return {
    imageReference,
    revisedPrompt: extractRevisedPrompt(payload),
    rawResponse: payload,
    endpoint: XAI_IMAGE_GENERATION_URL,
    params: {
      model: model.endpointModel
    }
  };
}

async function readPayload(response) {
  const contentType = response.headers.get("content-type") || "";
  return contentType.includes("application/json") ? response.json() : response.text();
}

function extractApiErrorMessage(payload, status, providerLabel) {
  if (payload && typeof payload === "object") {
    const message =
      payload.error?.message ||
      payload.message ||
      payload.detail ||
      payload.error;

    if (typeof message === "string" && message.trim()) {
      return `${providerLabel} API error (${status}): ${message}`;
    }
  }

  if (typeof payload === "string" && payload.trim()) {
    return `${providerLabel} API error (${status}): ${payload.slice(0, 300)}`;
  }

  return `${providerLabel} API error (${status}).`;
}
