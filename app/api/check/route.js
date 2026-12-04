import { NextResponse } from "next/server";
import { getChallengeFlag } from "../../../lib/challenge-server";

export async function POST(request) {
  let body;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ correct: false, error: "Invalid JSON body." }, { status: 400 });
  }

  const submitted = typeof body?.flag === "string" ? body.flag.trim() : "";
  try {
    return NextResponse.json(
      { correct: submitted.length > 0 && submitted === getChallengeFlag() },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch {
    return NextResponse.json({ error: "The challenge flag is misconfigured." }, { status: 503 });
  }
}
