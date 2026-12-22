import type { SaveResult } from "./pageApi";

export type SaveState = "saved" | "saving" | "error" | "conflict" | "invalid";

export type SaveAttempt = SaveResult | { status: "error" };

export type SaveAttemptPolicy = {
  dirty: boolean;
  saveState: SaveState | null;
  autoRetry: boolean;
  redirectTo: string | null;
};

export function saveAttemptPolicy(attempt: SaveAttempt): SaveAttemptPolicy {
  switch (attempt.status) {
    case "saved":
      return {
        dirty: false,
        saveState: "saved",
        autoRetry: false,
        redirectTo: null,
      };
    case "unauthenticated":
      return {
        dirty: false,
        saveState: null,
        autoRetry: false,
        redirectTo: "/login",
      };
    case "conflict":
      return {
        dirty: false,
        saveState: "conflict",
        autoRetry: false,
        redirectTo: null,
      };
    case "invalid":
      return {
        dirty: true,
        saveState: "invalid",
        autoRetry: false,
        redirectTo: null,
      };
    case "error":
      return {
        dirty: true,
        saveState: "error",
        autoRetry: true,
        redirectTo: null,
      };
  }
}

export function canRetryExplicitly(saveState: SaveState): boolean {
  return saveState === "error" || saveState === "invalid";
}

export type FlushPlan = "idle" | "queue" | "send";

export function planFlush(state: {
  dirty: boolean;
  inFlight: boolean;
}): FlushPlan {
  if (!state.dirty) {
    return "idle";
  }

  return state.inFlight ? "queue" : "send";
}

export type SaveFollowUp = "immediate" | "debounced" | "none";

export type SaveSettlePlan = {
  dirty: boolean;
  saveState: SaveState | null;
  followUp: SaveFollowUp;
};

export function planAfterAttempt(
  policy: SaveAttemptPolicy,
  state: { changedDuringFlight: boolean; pending: boolean },
): SaveSettlePlan {
  if (policy.saveState === "saved") {
    if (!state.changedDuringFlight) {
      return {
        dirty: false,
        saveState: "saved",
        followUp: "none",
      };
    }

    return {
      dirty: true,
      saveState: "saving",
      followUp: state.pending ? "immediate" : "debounced",
    };
  }

  if (policy.saveState === "error") {
    return {
      dirty: true,
      saveState: "error",
      followUp: state.pending ? "immediate" : "debounced",
    };
  }

  return {
    dirty: policy.dirty,
    saveState: policy.saveState,
    followUp: "none",
  };
}

export function shouldWarnBeforeUnload(
  dirty: boolean,
  saveState: SaveState,
): boolean {
  return (
    dirty ||
    saveState === "saving" ||
    saveState === "error" ||
    saveState === "invalid" ||
    saveState === "conflict"
  );
}
