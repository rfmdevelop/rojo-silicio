/**
 * Minimal observable UI state (pub/sub). Holds no business rules.
 * @template {Record<string, unknown>} S
 * @param {S} initialState
 */
export function createStore(initialState) {
  let state = { ...initialState };
  /** @type {Set<(state: S, previous: S) => void>} */
  const listeners = new Set();

  return {
    getState: () => state,
    /** @param {Partial<S>} patch */
    setState(patch) {
      const previous = state;
      state = { ...state, ...patch };
      listeners.forEach((listener) => listener(state, previous));
    },
    /**
     * @param {(state: S, previous: S) => void} listener
     * @returns {() => void} Unsubscribe function.
     */
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
  };
}
