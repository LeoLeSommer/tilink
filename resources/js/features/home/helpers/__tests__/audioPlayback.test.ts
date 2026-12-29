import { afterEach, describe, expect, it, vi } from "vitest";

import {
  announcePlayback,
  subscribeToPlayback,
} from "@/features/home/helpers/audioPlayback";

const unsubscriptions: Array<() => void> = [];

afterEach(() => {
  while (unsubscriptions.length > 0) {
    unsubscriptions.pop()?.();
  }
});

describe("audioPlayback", () => {
  it("notifies every registered player with the card that started playing", () => {
    const first = vi.fn();
    const second = vi.fn();
    unsubscriptions.push(
      subscribeToPlayback(first),
      subscribeToPlayback(second),
    );

    announcePlayback("card-1");

    expect(first).toHaveBeenCalledWith("card-1");
    expect(second).toHaveBeenCalledWith("card-1");
  });

  it("stops notifying a player after it unsubscribes", () => {
    const listener = vi.fn();
    const unsubscribe = subscribeToPlayback(listener);
    unsubscribe();

    announcePlayback("card-2");

    expect(listener).not.toHaveBeenCalled();
  });

  it("keeps notifying the remaining players when one unsubscribes", () => {
    const cancelled = vi.fn();
    const active = vi.fn();
    const unsubscribe = subscribeToPlayback(cancelled);
    unsubscriptions.push(unsubscribe, subscribeToPlayback(active));
    unsubscribe();

    announcePlayback("card-3");

    expect(cancelled).not.toHaveBeenCalled();
    expect(active).toHaveBeenCalledWith("card-3");
  });
});
