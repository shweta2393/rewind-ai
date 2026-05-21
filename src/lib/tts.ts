import { Communicate } from "edge-tts-universal";

/** Warm, clear voice for seniors — free via Microsoft Edge TTS */
const VOICE = "en-US-JennyNeural";

export async function synthesizeNarration(text: string): Promise<Buffer> {
  const communicate = new Communicate(text, {
    voice: VOICE,
    rate: "-8%",
    pitch: "-2Hz",
  });

  const chunks: Buffer[] = [];
  for await (const chunk of communicate.stream()) {
    if (chunk.type === "audio" && chunk.data) {
      chunks.push(Buffer.from(chunk.data));
    }
  }

  if (chunks.length === 0) {
    throw new Error("No audio received from TTS");
  }

  return Buffer.concat(chunks);
}
