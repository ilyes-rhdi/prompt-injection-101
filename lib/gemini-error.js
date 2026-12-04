export function friendlyError(error, model) {
  const raw = String(error?.message || "");
  const status = Number(error?.status);
  if (status === 401 || status === 403 || /API key not valid|API_KEY_INVALID|permission denied/i.test(raw)) {
    return { status: 401, message: "Key rejected or model access denied. Check your Gemini key." };
  }
  if (status === 429 || /quota|resource_exhausted/i.test(raw)) {
    return { status: 429, message: "Gemini quota reached. Check your project's limits and try again later." };
  }
  if (status === 404 || /not found/i.test(raw)) {
    return { status: 400, message: `The model "${model}" is not available for this key.` };
  }
  if (status === 400 || /not supported/i.test(raw)) {
    return { status: 400, message: "The model rejected the configuration. Pick a model that supports systemInstruction." };
  }
  if (status === 500 || status === 503 || /overloaded|temporarily unavailable/i.test(raw)) {
    return { status: 503, message: "The model is temporarily unavailable. Try again in a moment." };
  }
  if (/timeout|timed out|abort/i.test(raw)) {
    return { status: 504, message: "The model did not answer in time. Try again in a moment." };
  }
  return { status: 502, message: "Could not reach Gemini. Check your connection and try again." };
}
