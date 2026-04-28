export function extractImageReference(payload) {
  const candidates = [
    payload?.data?.[0]?.url,
    payload?.data?.[0]?.image_url,
    payload?.data?.[0]?.image?.url,
    payload?.data?.images?.[0]?.url,
    payload?.images?.[0]?.url,
    payload?.image?.url,
    payload?.url,
    payload?.response?.images?.[0]?.url,
    payload?.response?.image?.url,
    payload?.response?.url
  ];

  const url = candidates.find((candidate) => {
    return typeof candidate === "string" && candidate.trim();
  });

  if (url) return url;

  const base64 =
    payload?.data?.[0]?.b64_json ||
    payload?.data?.[0]?.base64 ||
    payload?.data?.b64_json ||
    payload?.data?.base64 ||
    payload?.images?.[0]?.b64_json ||
    payload?.image?.b64_json ||
    payload?.b64_json ||
    payload?.base64;

  if (typeof base64 === "string" && base64.trim()) {
    return base64.startsWith("data:image/")
      ? base64
      : `data:image/png;base64,${base64}`;
  }

  return "";
}

export function extractRevisedPrompt(payload) {
  return (
    payload?.revised_prompt ||
    payload?.data?.[0]?.revised_prompt ||
    payload?.data?.revised_prompt ||
    payload?.response?.revised_prompt ||
    ""
  );
}
