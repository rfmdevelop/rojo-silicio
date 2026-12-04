/** Real clock. Tests replace it with a fixed one (ARQUITECTURA §5.3). */
export function createSystemClock() {
  return { now: () => new Date() };
}
