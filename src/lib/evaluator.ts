import { createContext, createElement, useContext, useState, type ReactNode } from "react";

export const EVALUATOR_EMAIL = "evaluator@fresh-track.in";

export function isEvaluatorUser(email?: string | null) {
  return email?.toLowerCase() === EVALUATOR_EMAIL;
}

interface EvaluatorAccessValue {
  modelKey: string | null;
  setModelKey: (modelKey: string | null) => void;
}

const EvaluatorAccessContext = createContext<EvaluatorAccessValue | null>(null);

export function EvaluatorAccessProvider({ children }: { children: ReactNode }) {
  const [modelKey, setModelKey] = useState<string | null>(null);
  return createElement(
    EvaluatorAccessContext.Provider,
    { value: { modelKey, setModelKey } },
    children,
  );
}

export function useEvaluatorAccess() {
  const access = useContext(EvaluatorAccessContext);
  if (!access) throw new Error("Evaluator access provider is missing");
  return access;
}
