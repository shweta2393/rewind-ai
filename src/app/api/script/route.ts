import { NextRequest, NextResponse } from "next/server";
import { generateNarrationScript } from "@/lib/gemini";

export const runtime = "nodejs";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { imageBase64, mimeType, answers } = body as {
      imageBase64?: string;
      mimeType?: string;
      answers?: { question: string; answer: string }[];
    };

    if (!imageBase64 || !mimeType || !answers?.length) {
      return NextResponse.json(
        { error: "imageBase64, mimeType, and answers are required" },
        { status: 400 }
      );
    }

    const script = await generateNarrationScript(imageBase64, mimeType, answers);
    return NextResponse.json({ script });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Script generation failed";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
