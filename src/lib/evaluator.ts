/** Shared evaluator helpers (safe for browser and server). */

export const EVALUATOR_EMAIL = "evaluator@fresh-track.in";

/** localStorage key that marks an unlocked evaluator session. */
export const EVALUATOR_FLAG = "freshtrack.evaluator";
const EVALUATOR_MODEL_ACCESS_KEY = "freshtrack.evaluator.model-access";

export function isEvaluatorUser(email?: string | null) {
  return Boolean(email) && email!.toLowerCase() === EVALUATOR_EMAIL;
}

export function isEvaluatorSession() {
  try {
    return (
      localStorage.getItem(EVALUATOR_FLAG) === "1" &&
      Boolean(localStorage.getItem(EVALUATOR_MODEL_ACCESS_KEY))
    );
  } catch {
    return false;
  }
}

export function getStoredEvaluatorModelKey() {
  try {
    return localStorage.getItem(EVALUATOR_MODEL_ACCESS_KEY);
  } catch {
    return null;
  }
}

export function markEvaluatorSession(modelKey: string) {
  try {
    localStorage.setItem(EVALUATOR_FLAG, "1");
    localStorage.setItem(EVALUATOR_MODEL_ACCESS_KEY, modelKey);
  } catch {
    /* private browsing - ignore */
  }
}

export function clearEvaluatorSession() {
  try {
    localStorage.removeItem(EVALUATOR_FLAG);
    localStorage.removeItem(EVALUATOR_MODEL_ACCESS_KEY);
  } catch {
    /* ignore */
  }
}
