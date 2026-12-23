import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Loader2, Presentation } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { updateEvaluatorDemoPantry } from "@/lib/evaluator.functions";
import { useAuth } from "@/lib/auth";
import { useEvaluatorAccess } from "@/lib/evaluator";

export function DemoModeCard() {
  const { user } = useAuth();
  const { evaluatorCode } = useEvaluatorAccess();
  const qc = useQueryClient();
  const updateDemo = useServerFn(updateEvaluatorDemoPantry);
  const [busy, setBusy] = useState<"load" | "clear" | null>(null);

  async function clear() {
    await updateDemo({ data: { action: "clear", code: evaluatorCode ?? "" } });
    toast.success("Demo pantry cleared");
  }

  async function load() {
    if (!user) return;
    setBusy("load");
    try {
      await updateDemo({ data: { action: "load", code: evaluatorCode ?? "" } });
      toast.success("Demo pantry loaded - check Home and Recipes");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not load demo");
    } finally {
      setBusy(null);
      qc.invalidateQueries();
    }
  }

  async function onClear() {
    setBusy("clear");
    try { await clear(); } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not clear demo");
    } finally { setBusy(null); qc.invalidateQueries(); }
  }

  return (
    <section className="surface-card mb-4 p-5">
      <div className="mb-2 flex items-center gap-2">
        <Presentation className="h-4 w-4 text-primary" />
        <h2 className="text-base font-semibold">Evaluator demo mode</h2>
      </div>
      <p className="mb-4 text-sm text-muted-foreground">
        Fills your pantry with a sample Indian kitchen - one expired, two expiring soon and four
        staples - so the health score, alerts and recipes light up instantly. Clearing removes only
        these sample items.
      </p>
      <div className="grid grid-cols-2 gap-2">
        <Button className="press rounded-2xl" disabled={!!busy} onClick={load}>
          {busy === "load" && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
          Load demo
        </Button>
        <Button variant="outline" className="press rounded-2xl" disabled={!!busy} onClick={onClear}>
          {busy === "clear" && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
          Clear demo
        </Button>
      </div>
    </section>
  );
}
