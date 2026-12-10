export async function createEvaluatorModelAccessKey() {
  const secret = process.env["EVALUATOR_MODEL_KEY"];
  if (!secret) return null;

  const digest = new Uint8Array(
    await crypto.subtle.digest("SHA-256", new TextEncoder().encode(secret)),
  );
  let binary = "";
  for (const byte of digest) binary += String.fromCharCode(byte);
  return btoa(binary);
}