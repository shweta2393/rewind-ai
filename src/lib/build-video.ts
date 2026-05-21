/**
 * Assembles memory journal video in the browser with ffmpeg.wasm (free).
 */

import { FFmpeg } from "@ffmpeg/ffmpeg";
import { fetchFile, toBlobURL } from "@ffmpeg/util";

let ffmpegInstance: FFmpeg | null = null;

async function getFfmpeg(): Promise<FFmpeg> {
  if (ffmpegInstance?.loaded) return ffmpegInstance;

  const ffmpeg = new FFmpeg();
  const baseURL = "https://unpkg.com/@ffmpeg/core@0.12.6/dist/esm";
  await ffmpeg.load({
    coreURL: await toBlobURL(`${baseURL}/ffmpeg-core.js`, "text/javascript"),
    wasmURL: await toBlobURL(`${baseURL}/ffmpeg-core.wasm`, "application/wasm"),
  });

  ffmpegInstance = ffmpeg;
  return ffmpeg;
}

export async function buildMemoryVideo(
  imageDataUrl: string,
  audioBlob: Blob,
  onProgress?: (pct: number) => void
): Promise<Blob> {
  const ffmpeg = await getFfmpeg();

  ffmpeg.on("progress", ({ progress }) => {
    onProgress?.(Math.round((progress ?? 0) * 100));
  });

  const imageBytes = await fetchFile(imageDataUrl);
  const audioBytes = await fetchFile(audioBlob);

  await ffmpeg.writeFile("photo.jpg", imageBytes);
  await ffmpeg.writeFile("narration.mp3", audioBytes);

  // Ken Burns zoom on still + narration (~30s max from audio length)
  await ffmpeg.exec([
    "-loop",
    "1",
    "-i",
    "photo.jpg",
    "-i",
    "narration.mp3",
    "-filter_complex",
    "[0:v]scale=1920:1080:force_original_aspect_ratio=decrease,pad=1920:1080:(ow-iw)/2:(oh-ih)/2,format=yuv420p,zoompan=z='min(zoom+0.0004,1.08)':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':d=1:s=1920x1080:fps=24[v]",
    "-map",
    "[v]",
    "-map",
    "1:a",
    "-c:v",
    "libx264",
    "-tune",
    "stillimage",
    "-c:a",
    "aac",
    "-b:a",
    "192k",
    "-pix_fmt",
    "yuv420p",
    "-shortest",
    "-movflags",
    "+faststart",
    "memory.mp4",
  ]);

  const data = await ffmpeg.readFile("memory.mp4");
  const bytes =
    typeof data === "string"
      ? new TextEncoder().encode(data)
      : new Uint8Array(data);

  return new Blob([bytes], { type: "video/mp4" });
}
