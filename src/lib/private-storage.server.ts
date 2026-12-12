import { supabaseAdmin } from "@/integrations/supabase/client.server";

const ALLOWED_IMAGE_TYPES = new Set(["image/jpeg", "image/png", "image/webp", "image/gif"]);
const EXTENSION_TYPES: Record<string, string> = {
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
  gif: "image/gif",
};

export async function getPrivateImageDataUrl(
  bucket: "pantry-images" | "support-images",
  path: string,
): Promise<string> {
  const { data, error } = await supabaseAdmin.storage.from(bucket).download(path);
  if (error || !data) throw new Error("Image unavailable");

  const declaredType = data.type.toLowerCase().split(";")[0] ?? "";
  const extension = path.split(".").pop()?.toLowerCase() ?? "";
  const contentType = ALLOWED_IMAGE_TYPES.has(declaredType)
    ? declaredType
    : EXTENSION_TYPES[extension];
  if (!contentType) throw new Error("Unsupported image type");

  const bytes = new Uint8Array(await data.arrayBuffer());
  let binary = "";
  const chunkSize = 0x8000;
  for (let offset = 0; offset < bytes.length; offset += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(offset, offset + chunkSize));
  }
  return `data:${contentType};base64,${btoa(binary)}`;
}