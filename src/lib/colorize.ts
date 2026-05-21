import { Client, handle_file } from "@gradio/client";

const DEOLDIFY_SPACES = [
  "akhaliq/deoldify",
  "ali-ghamdan/deoldify",
  "jantic/DeOldify",
] as const;

async function tryColorizeSpace(
  spaceId: string,
  imageBlob: Blob,
  hfToken?: string
): Promise<string | null> {
  try {
    const app = await Client.connect(
      spaceId,
      hfToken ? { token: hfToken as `hf_${string}` } : undefined
    );

    const apiInfo = await app.view_api();
    const endpoints = Object.keys(apiInfo.named_endpoints ?? {});
    const predictPath =
      endpoints.find((e) => /color|predict|image/i.test(e)) ?? endpoints[0];
    if (!predictPath) return null;

    const fileRef = handle_file(imageBlob);
    const result = await app.predict(predictPath, { image: fileRef });

    const output = Array.isArray(result.data) ? result.data[0] : result.data;
    if (typeof output === "string" && output.startsWith("http")) {
      const res = await fetch(output);
      const buf = await res.arrayBuffer();
      const b64 = Buffer.from(buf).toString("base64");
      const mime = res.headers.get("content-type") ?? "image/jpeg";
      return `data:${mime};base64,${b64}`;
    }
    if (typeof output === "object" && output && "url" in output) {
      const url = (output as { url: string }).url;
      const res = await fetch(url);
      const buf = await res.arrayBuffer();
      const b64 = Buffer.from(buf).toString("base64");
      const mime = res.headers.get("content-type") ?? "image/jpeg";
      return `data:${mime};base64,${b64}`;
    }
    return null;
  } catch {
    return null;
  }
}

export async function colorizePhoto(
  imageBase64: string,
  mimeType: string
): Promise<{ colorized: string; usedAiColorize: boolean }> {
  const buffer = Buffer.from(imageBase64, "base64");
  const blob = new Blob([buffer], { type: mimeType });
  const hfToken = process.env.HF_TOKEN;

  for (const space of DEOLDIFY_SPACES) {
    const result = await tryColorizeSpace(space, blob, hfToken);
    if (result) {
      return { colorized: result, usedAiColorize: true };
    }
  }

  // Fallback: return restored image (still free; user sees enhanced photo)
  return {
    colorized: `data:${mimeType};base64,${imageBase64}`,
    usedAiColorize: false,
  };
}
