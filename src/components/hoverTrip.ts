import { useSyncExternalStore } from "react";

// The Trip pointed at, in the list beside the map or on the map itself: the
// two are apart on a computer (see TripsView), so they share it here.
let current: string | null = null;
const listeners = new Set<() => void>();

export function setHoverTrip(id: string | null) {
  if (current === id) return;
  current = id;
  for (const listener of listeners) listener();
}

export function useHoverTrip(): string | null {
  return useSyncExternalStore(
    (change) => {
      listeners.add(change);
      return () => listeners.delete(change);
    },
    () => current,
    () => null,
  );
}
