import { describe, expect, it } from "vitest";

import {
  canRetryExplicitly,
  planAfterAttempt,
  planFlush,
  saveAttemptPolicy,
  shouldWarnBeforeUnload,
} from "@/shared/page/savePolicy";

describe("saveAttemptPolicy", () => {
  it("stops automatic retries on an invalid document while keeping it dirty", () => {
    const policy = saveAttemptPolicy({
      status: "invalid",
      errors: ["theme.themeId: premium required"],
    });

    expect(policy).toEqual({
      dirty: true,
      saveState: "invalid",
      autoRetry: false,
      redirectTo: null,
    });
    expect(canRetryExplicitly("invalid")).toBe(false);
  });

  it("keeps the automatic retry for transient save errors", () => {
    const policy = saveAttemptPolicy({ status: "error" });

    expect(policy).toEqual({
      dirty: true,
      saveState: "error",
      autoRetry: true,
      redirectTo: null,
    });
    expect(canRetryExplicitly("error")).toBe(true);
  });

  it("does not retry conflicts and redirects expired sessions", () => {
    expect(saveAttemptPolicy({ status: "conflict" })).toEqual({
      dirty: false,
      saveState: "conflict",
      autoRetry: false,
      redirectTo: null,
    });
    expect(saveAttemptPolicy({ status: "unauthenticated" })).toEqual({
      dirty: false,
      saveState: null,
      autoRetry: false,
      redirectTo: "/login",
    });
    expect(saveAttemptPolicy({ status: "saved", revision: 3 })).toEqual({
      dirty: false,
      saveState: "saved",
      autoRetry: false,
      redirectTo: null,
    });
  });
});

describe("planFlush", () => {
  it("sends when dirty, queues while a request is in flight and stays idle when clean", () => {
    expect(planFlush({ dirty: false, inFlight: false })).toBe("idle");
    expect(planFlush({ dirty: false, inFlight: true })).toBe("idle");
    expect(planFlush({ dirty: true, inFlight: false })).toBe("send");
    expect(planFlush({ dirty: true, inFlight: true })).toBe("queue");
  });

  it("never leaves dirty edits without a scheduled or in-flight save", () => {
    expect(planFlush({ dirty: true, inFlight: false })).not.toBe("idle");
    expect(planFlush({ dirty: true, inFlight: true })).not.toBe("idle");
  });
});

describe("planAfterAttempt", () => {
  it("settles as saved when nothing changed during the request", () => {
    expect(
      planAfterAttempt(saveAttemptPolicy({ status: "saved", revision: 4 }), {
        changedDuringFlight: false,
        pending: false,
      }),
    ).toEqual({
      dirty: false,
      saveState: "saved",
      followUp: "none",
    });
  });

  it("schedules a debounced pass for edits made during a successful save", () => {
    expect(
      planAfterAttempt(saveAttemptPolicy({ status: "saved", revision: 4 }), {
        changedDuringFlight: true,
        pending: false,
      }),
    ).toEqual({
      dirty: true,
      saveState: "saving",
      followUp: "debounced",
    });
  });

  it("starts the queued pass immediately after the in-flight save settles", () => {
    expect(
      planAfterAttempt(saveAttemptPolicy({ status: "saved", revision: 4 }), {
        changedDuringFlight: true,
        pending: true,
      }),
    ).toEqual({
      dirty: true,
      saveState: "saving",
      followUp: "immediate",
    });
  });

  it("keeps retrying transient errors, immediately when a pass was queued", () => {
    const policy = saveAttemptPolicy({ status: "error" });

    expect(
      planAfterAttempt(policy, {
        changedDuringFlight: false,
        pending: false,
      }),
    ).toEqual({
      dirty: true,
      saveState: "error",
      followUp: "debounced",
    });
    expect(
      planAfterAttempt(policy, {
        changedDuringFlight: true,
        pending: true,
      }),
    ).toEqual({
      dirty: true,
      saveState: "error",
      followUp: "immediate",
    });
  });

  it("keeps invalid documents dirty and stops auto-retry even when a pass was queued", () => {
    const policy = saveAttemptPolicy({
      status: "invalid",
      errors: ["widgets.card-17.products.0.url: must be an http(s) URL"],
    });

    for (const pending of [false, true]) {
      expect(
        planAfterAttempt(policy, {
          changedDuringFlight: pending,
          pending,
        }),
      ).toEqual({
        dirty: true,
        saveState: "invalid",
        followUp: "none",
      });
    }
  });

  it("drops dirty edits on conflict and unauthenticated results", () => {
    expect(
      planAfterAttempt(saveAttemptPolicy({ status: "conflict" }), {
        changedDuringFlight: true,
        pending: true,
      }),
    ).toEqual({
      dirty: false,
      saveState: "conflict",
      followUp: "none",
    });
    expect(
      planAfterAttempt(saveAttemptPolicy({ status: "unauthenticated" }), {
        changedDuringFlight: false,
        pending: false,
      }),
    ).toEqual({
      dirty: false,
      saveState: null,
      followUp: "none",
    });
  });
});

describe("shouldWarnBeforeUnload", () => {
  it("warns while edits are unsaved and stops once saved", () => {
    expect(shouldWarnBeforeUnload(false, "saved")).toBe(false);
    expect(shouldWarnBeforeUnload(true, "saved")).toBe(true);

    for (const saveState of [
      "saving",
      "error",
      "invalid",
      "conflict",
    ] as const) {
      expect(shouldWarnBeforeUnload(false, saveState)).toBe(true);
    }
  });
});
