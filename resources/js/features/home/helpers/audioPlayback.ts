type PlaybackListener = (cardId: string) => void;

const listeners = new Set<PlaybackListener>();

/** Announce that the player owning `cardId` started playing so the other players pause. */
export function announcePlayback(cardId: string): void {
  for (const listener of Array.from(listeners)) {
    listener(cardId);
  }
}

export function subscribeToPlayback(listener: PlaybackListener): () => void {
  listeners.add(listener);

  return () => {
    listeners.delete(listener);
  };
}
