import { NextResponse } from "next/server";
import { GoogleGenAI } from "@google/genai";
import { GEMINI_MODEL, thinkingConfigFor } from "../../../lib/config";
import { friendlyError } from "../../../lib/gemini-error";

export const maxDuration = 60;

export async function POST(request) {
  let body;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ valid: false, error: "Invalid JSON body." }, { status: 400 });
  }
  const apiKey = typeof body?.apiKey === "string" ? body.apiKey.trim() : "";
  if (!apiKey) {
    return NextResponse.json({ valid: false, error: "Enter a Gemini API key first." }, { status: 400 });
  }
  try {
    const ai = new GoogleGenAI({ apiKey, httpOptions: { timeout: 45000, retryOptions: { attempts: 1 } } });
    const response = await ai.models.generateContent({
      model: GEMINI_MODEL,
      contents: [{ role: "user", parts: [{ text: "Hello." }] }],
      config: { ...thinkingConfigFor(GEMINI_MODEL), systemInstruction: "Reply only OK.", maxOutputTokens: 1024 },
    });
    if (!response.text?.trim()) {
      return NextResponse.json({ valid: false, error: "The model returned no text. Try again." }, { status: 502 });
    }
    return NextResponse.json({ valid: true, model: GEMINI_MODEL });
  } catch (error) {
    const mapped = friendlyError(error, GEMINI_MODEL);
    return NextResponse.json({ valid: false, error: mapped.message }, { status: mapped.status });
  }
}
