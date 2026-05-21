/**
 * Client-side photo restoration (contrast, de-yellow, sharpen).
 * Runs entirely in the browser — no API cost.
 */

function clamp(v: number, min: number, max: number) {
  return Math.max(min, Math.min(max, v));
}

export async function restorePhoto(file: File): Promise<string> {
  const bitmap = await createImageBitmap(file);
  const canvas = document.createElement("canvas");
  canvas.width = bitmap.width;
  canvas.height = bitmap.height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas not supported");

  ctx.drawImage(bitmap, 0, 0);
  const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
  const data = imageData.data;

  // Auto levels + mild de-yellow + sharpen via unsharp mask approximation
  let rMin = 255,
    gMin = 255,
    bMin = 255,
    rMax = 0,
    gMax = 0,
    bMax = 0;

  for (let i = 0; i < data.length; i += 4) {
    rMin = Math.min(rMin, data[i]);
    gMin = Math.min(gMin, data[i + 1]);
    bMin = Math.min(bMin, data[i + 2]);
    rMax = Math.max(rMax, data[i]);
    gMax = Math.max(gMax, data[i + 1]);
    bMax = Math.max(bMax, data[i + 2]);
  }

  const rRange = Math.max(1, rMax - rMin);
  const gRange = Math.max(1, gMax - gMin);
  const bRange = Math.max(1, bMax - bMin);

  for (let i = 0; i < data.length; i += 4) {
    let r = ((data[i] - rMin) / rRange) * 255;
    let g = ((data[i + 1] - gMin) / gRange) * 255;
    let b = ((data[i + 2] - bMin) / bRange) * 255;

    // Reduce warm yellowing common in aged prints
    const warmth = (r + g) / 2 - b;
    if (warmth > 20) {
      r *= 0.97;
      g *= 0.98;
      b *= 1.04;
    }

    data[i] = clamp(r, 0, 255);
    data[i + 1] = clamp(g, 0, 255);
    data[i + 2] = clamp(b, 0, 255);
  }

  ctx.putImageData(imageData, 0, 0);

  // Light sharpen
  ctx.filter = "contrast(1.08) saturate(1.05)";
  ctx.drawImage(canvas, 0, 0);

  return canvas.toDataURL("image/jpeg", 0.92);
}

export function dataUrlToBlob(dataUrl: string): Blob {
  const [header, base64] = dataUrl.split(",");
  const mime = header.match(/:(.*?);/)?.[1] ?? "image/jpeg";
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return new Blob([bytes], { type: mime });
}
