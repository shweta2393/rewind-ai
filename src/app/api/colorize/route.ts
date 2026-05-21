import { NextRequest, NextResponse } from "next/server";
import { colorizePhoto } from "@/lib/colorize";

export const runtime = "nodejs";
export const maxDuration = 120;

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { imageBase64, mimeType } = body as {
      imageBase64?: string;
      mimeType?: string;
    };

    if (!imageBase64 || !mimeType) {
      return NextResponse.json(
        { error: "imageBase64 and mimeType are required" },
        { status: 400 }
      );
    }

    const { colorized, usedAiColorize } = await colorizePhoto(
      imageBase64,
      mimeType
    );

    return NextResponse.json({ colorized, usedAiColorize });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Colorization failed";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
