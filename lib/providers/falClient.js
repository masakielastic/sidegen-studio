import { extractImageReference, extractRevisedPrompt } from "./imageResult.js";
import { sleep } from "../utils.js";

const QUEUE_BASE_URL = "https://queue.fal.run";
const MAX_POLLS = 90;
const POLL_INTERVAL_MS = 2_000;

export async function generateFalImage({ apiKey, model, prompt, params, onStatus }) {
  const endpointId = model.endpointId;
  const input = buildFalInput({ model, prompt, params });
  const submitUrl = `${QUEUE_BASE_URL}/${endpointId}`;

  onStatus?.("Submitting to fal.ai queue...");

  const submitResponse = await fetch(submitUrl, {
    method: "POST",
    headers: {
      Authorization: `Key ${apiKey}`,
      "Content-Type": "application/json"
    },
    body: JSON.stringify(input)
  });

  const submitPayload = await readPayload(submitResponse);

  if (!submitResponse.ok) {
    throw new Error(extractApiErrorMessage(submitPayload, submitResponse.status, "fal.ai"));
  }

  const requestId = submitPayload.request_id || submitPayload.requestId;

  if (!requestId) {
    const imageReference = extractImageReference(submitPayload);
    if (imageReference) {
      return {
        imageReference,
        revisedPrompt: extractRevisedPrompt(submitPayload),
        rawResponse: submitPayload,
        endpoint: submitUrl,
        params: input
      };
    }

    throw new Error("fal.ai did not return a request ID or image URL.");
  }

  const statusUrl = submitPayload.status_url || `${QUEUE_BASE_URL}/${endpointId}/requests/${requestId}/status`;
  const responseUrl = submitPayload.response_url || `${QUEUE_BASE_URL}/${endpointId}/requests/${requestId}`;

  const resultPayload = await waitForFalResult({
    apiKey,
    statusUrl,
    responseUrl,
    onStatus
  });

  const responsePayload = resultPayload.response || resultPayload.data || resultPayload;
  const imageReference = extractImageReference(responsePayload);

  if (!imageReference) {
    throw new Error("The fal.ai response did not contain an image URL or base64 image.");
  }

  return {
    imageReference,
    revisedPrompt: extractRevisedPrompt(responsePayload),
    rawResponse: responsePayload,
    endpoint: endpointId,
    params: input
  };
}

function buildFalInput({ model, prompt, params }) {
  const defaults = model.inputDefaults || {};
  const input = {
    ...defaults,
    prompt
  };

  if (params?.aspect_ratio) {
    input.aspect_ratio = params.aspect_ratio;
  }

  if (params?.output_format) {
    input.output_format = params.output_format;
  }

  return input;
}

async function waitForFalResult({ apiKey, statusUrl, responseUrl, onStatus }) {
  for (let index = 0; index < MAX_POLLS; index += 1) {
    const separator = statusUrl.includes("?") ? "&" : "?";
    const statusResponse = await fetch(`${statusUrl}${separator}logs=1`, {
      headers: {
        Authorization: `Key ${apiKey}`
      }
    });
    const statusPayload = await readPayload(statusResponse);

    if (!statusResponse.ok && statusResponse.status !== 202) {
      throw new Error(extractApiErrorMessage(statusPayload, statusResponse.status, "fal.ai queue"));
    }

    const status = statusPayload.status || "UNKNOWN";
    const queuePosition = Number.isInteger(statusPayload.queue_position)
      ? `, position ${statusPayload.queue_position}`
      : "";
    onStatus?.(`fal.ai status: ${status}${queuePosition}`);

    if (status === "COMPLETED") {
      const finalUrl = statusPayload.response_url || responseUrl;
      return fetchFalResult({ apiKey, responseUrl: finalUrl });
    }

    if (status === "FAILED" || status === "ERROR") {
      throw new Error(extractApiErrorMessage(statusPayload, statusResponse.status, "fal.ai queue"));
    }

    await sleep(POLL_INTERVAL_MS);
  }

  throw new Error("Timed out while waiting for fal.ai generation to complete.");
}

async function fetchFalResult({ apiKey, responseUrl }) {
  const response = await fetch(responseUrl, {
    headers: {
      Authorization: `Key ${apiKey}`
    }
  });
  const payload = await readPayload(response);

  if (!response.ok) {
    throw new Error(extractApiErrorMessage(payload, response.status, "fal.ai result"));
  }

  return payload;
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
      payload.error ||
      payload.status;

    if (typeof message === "string" && message.trim()) {
      return `${providerLabel} error (${status}): ${message}`;
    }
  }

  if (typeof payload === "string" && payload.trim()) {
    return `${providerLabel} error (${status}): ${payload.slice(0, 300)}`;
  }

  return `${providerLabel} error (${status}).`;
}
