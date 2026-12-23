import { useState } from "react";
import { Lock } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { evaluatorVerify } from "@/lib/evaluator.functions";
import { useEvaluatorAccess } from "@/lib/evaluator";

/** Small passcode box that requests evaluator access from the server. */
export function EvaluatorUnlock({ onUnlocked }: { onUnlocked?: (modelKey: string) => void }) {
  const { setModelKey, setShowcase, setEvaluatorCode } = useEvaluatorAccess();
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!code.trim()) return;
    setBusy(true);
    try {
      const res = await evaluatorVerify({ data: { code } });
      if (!res.ok) {
        toast.error("That code didn't work.");
        return;
      }
      setModelKey(res.modelKey);
      setShowcase(res.showcase);
      setEvaluatorCode(code.trim());
      toast.success("Evaluator features unlocked.");
      setCode("");
      onUnlocked?.(res.modelKey);
    } catch {
      toast.error("Couldn't check the code. Try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="flex gap-2">
      <Input
        type="password"
        value={code}
        onChange={(e) => setCode(e.target.value)}
        placeholder="Evaluator code"
        aria-label="Evaluator code"
        autoComplete="off"
      />
      <Button type="submit" disabled={busy || !code.trim()}>
        <Lock className="mr-1 h-4 w-4" />
        {busy ? "Checking" : "Unlock"}
      </Button>
    </form>
  );
}
