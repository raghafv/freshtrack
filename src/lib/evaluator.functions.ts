import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { EVALUATOR_EMAIL } from "@/lib/evaluator";

async function sha(s: string) {
  return new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s)));
}

/** Evaluator passcode gate: returns a one-time sign-in token for the shared demo account. */
export const evaluatorSignIn = createServerFn({ method: "POST" })
  .inputValidator((d: { code: string }) => ({ code: String(d?.code ?? "").trim().slice(0, 64) }))
  .handler(async ({ data }) => {
   // New:
const input = data.code.toLowerCase();
const envCode = (process.env["EVALUATOR_CODE"] || "").toLowerCase();
const allowed = envCode.split(",").map((s) => s.trim()).filter(Boolean);
if (allowed.length === 0 || !allowed.includes(input)) return { ok: false as const };

    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { buildEvaluatorDemoRows } = await import("@/lib/evaluator-demo.server");

    let link = await supabaseAdmin.auth.admin.generateLink({ type: "magiclink", email: EVALUATOR_EMAIL });
    if (link.error) {
      await supabaseAdmin.auth.admin.createUser({
        email: EVALUATOR_EMAIL,
        email_confirm: true,
        password: crypto.randomUUID() + crypto.randomUUID(),
        user_metadata: { full_name: "Capstone Evaluator" },
      });
      link = await supabaseAdmin.auth.admin.generateLink({ type: "magiclink", email: EVALUATOR_EMAIL });
    }
    if (link.error || !link.data.user) throw new Error("Evaluator access unavailable");
    const userId = link.data.user.id;

    await supabaseAdmin.from("pantry_items").delete().eq("user_id", userId).eq("source", "demo");
    await supabaseAdmin.from("pantry_items").insert(buildEvaluatorDemoRows(userId));

    return { ok: true as const, tokenHash: link.data.properties.hashed_token };
  });

/** Passcode check for evaluator features; protected showcase data returns only after validation. */
export const evaluatorVerify = createServerFn({ method: "POST" })
  .inputValidator((d: { code: string }) => ({ code: String(d?.code ?? "").trim().slice(0, 64) }))
  .handler(async ({ data }) => {
    const input = data.code.toLowerCase();
    const envCode = (process.env["EVALUATOR_CODE"] || "").toLowerCase();
    const allowed = envCode.split(",").map((s) => s.trim()).filter(Boolean);
    if (allowed.length === 0 || !allowed.includes(input)) return { ok: false as const };

    const { createEvaluatorModelAccessKey } = await import("@/lib/evaluator-model.server");
    const modelKey = await createEvaluatorModelAccessKey();
    if (!modelKey) return { ok: false as const };
    const { getEvaluatorShowcaseContent } = await import("@/lib/evaluator-showcase.server");
    return { ok: true as const, modelKey, showcase: getEvaluatorShowcaseContent() };
  });

/** Supplies the model key only to the authenticated evaluator account. */
export const evaluatorModelAccess = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const email = context.claims["email"];
    if (typeof email !== "string" || email.toLowerCase() !== EVALUATOR_EMAIL) {
      return { ok: false as const };
    }

    const { createEvaluatorModelAccessKey } = await import("@/lib/evaluator-model.server");
    const modelKey = await createEvaluatorModelAccessKey();
    if (!modelKey) return { ok: false as const };
    const { getEvaluatorShowcaseContent } = await import("@/lib/evaluator-showcase.server");
    return { ok: true as const, modelKey, showcase: getEvaluatorShowcaseContent() };
  });

/** Load or clear sample pantry rows only after server-side evaluator authorization. */
export const updateEvaluatorDemoPantry = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: { action?: string; code?: string }) => {
    const action = data?.action;
    if (action !== "load" && action !== "clear") throw new Error("Invalid demo action");
    return { action, code: String(data?.code ?? "").trim().slice(0, 64) };
  })
  .handler(async ({ data, context }) => {
    const email = context.claims["email"];
    const isEvaluatorAccount = typeof email === "string" && email.toLowerCase() === EVALUATOR_EMAIL;
    const input = data.code.toLowerCase();
    const allowed = (process.env["EVALUATOR_CODE"] || "")
      .split(",")
      .map((value) => value.trim().toLowerCase())
      .filter(Boolean);
    if (!isEvaluatorAccount && !allowed.includes(input)) {
      throw new Error("Evaluator access required.");
    }

    if (data.action === "clear") {
      const { error } = await context.supabase
        .from("pantry_items")
        .delete()
        .eq("user_id", context.userId)
        .eq("source", "demo");
      if (error) throw new Error("Could not clear the demo pantry.");
      return { ok: true as const };
    }

    const { error: clearError } = await context.supabase
      .from("pantry_items")
      .delete()
      .eq("user_id", context.userId)
      .eq("source", "demo");
    if (clearError) throw new Error("Could not clear the demo pantry.");

    const { buildEvaluatorDemoRows } = await import("@/lib/evaluator-demo.server");
    const { error: insertError } = await context.supabase
      .from("pantry_items")
      .insert(buildEvaluatorDemoRows(context.userId));
    if (insertError) throw new Error("Could not load the demo pantry.");
    return { ok: true as const };
  });
