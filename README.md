# AI Image Side Panel

Chrome Manifest V3 extension for generating images from a Side Panel with both xAI direct and fal.ai providers.

## Providers and Models

xAI direct:

- `grok-imagine-image`
- `grok-imagine-image-pro`

fal.ai:

- `openai/gpt-image-2`
- `fal-ai/nano-banana-pro`
- `fal-ai/nano-banana-2`
- `xai/grok-imagine-image`

`grok-imagine-image-pro` is only available through xAI direct in this extension.

## Manual Model Additions

fal.ai models can be added from the Side Panel by entering an endpoint ID such as:

```text
owner/model-name
```

The extension stores custom fal.ai models in `chrome.storage.local` under `customFalModels`. Developers can also add built-in models by editing `lib/modelCatalog.js`.

## Files

- `manifest.json`: Manifest V3 declaration, permissions, host permissions, and CSP.
- `background.js`: Opens the Side Panel from the extension action button.
- `sidepanel.html`: Side Panel UI.
- `sidepanel.css`: Vanilla CSS.
- `sidepanel.js`: UI state, validation, generation flow, preview, history, and custom model management.
- `lib/modelCatalog.js`: Built-in providers and model catalog.
- `lib/providers/xaiClient.js`: xAI direct image generation client.
- `lib/providers/falClient.js`: fal.ai queue client.
- `lib/downloads.js`: Image and Markdown downloads.
- `lib/history.js`: Latest-first prompt history capped at 20 items.
- `lib/storage.js`: `chrome.storage.local` helpers.

## Install

1. Open `chrome://extensions`.
2. Enable `Developer mode`.
3. Click `Load unpacked`.
4. Select this folder:
   `/Users/masakielastic/Documents/Codex/2026-04-26/chrome-manifest-v3-xai-grok-imagine/multi-provider-image-chrome-extension`
5. Click the extension action button to open the Side Panel.

## Local Check

1. Choose `xAI direct` or `fal.ai`.
2. Save the selected provider's API key.
3. Select a model.
4. Enter a prompt.
5. Click `Generate`.
6. Confirm that:
   - The generated image appears in the Side Panel preview.
   - The image is saved in Chrome Downloads.
   - A Markdown file with the same base filename is also saved.
   - The prompt appears in history and can be reused.

Downloaded files use local time in `YYYYMMDD-HHmmss` format:

- `20260427-132455.png`
- `20260427-132455.md`

If multiple generations happen in the same second, the extension appends `-1`, `-2`, and so on.
