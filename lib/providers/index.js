import { generateFalImage } from "./falClient.js";
import { generateXaiImage } from "./xaiClient.js";

export async function generateImage({ apiKey, model, prompt, params, onStatus }) {
  if (model.provider === "xai") {
    return generateXaiImage({ apiKey, model, prompt });
  }

  if (model.provider === "fal") {
    return generateFalImage({ apiKey, model, prompt, params, onStatus });
  }

  throw new Error(`Unsupported provider: ${model.provider}`);
}
